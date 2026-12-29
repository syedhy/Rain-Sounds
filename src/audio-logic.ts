import { environment, getPreferenceValues, launchCommand, LaunchType } from "@raycast/api";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { BASE_URL, findSound, Sound } from "./sounds";

export type MixSound = { volume: number; pid?: number };
export type Mix = {
  master: number;
  sounds: Record<string, MixSound>;
  playbackGeneration?: number;
  soundGenerations?: Record<string, number>;
};
export type MixInput = { soundId: string; volume: number }[];

const stateFile = path.join(environment.supportPath, "mix.json");
const loudnessFile = path.join(environment.supportPath, "loudness.json");
const lockDir = path.join(environment.supportPath, "mix.lock");
const cacheDir = path.join(environment.supportPath, "sounds");
const LOCK_STALE_MS = 10_000;
const LOCK_TIMEOUT_MS = 5_000;

export const VOLUMES = [0.1, 0.25, 0.5, 0.75, 1];
export const DEFAULT_VOLUME = 0.75;

const MIN_VOLUME = 0.05;
const VOLUME_STEP = 0.05;

// Matches our normalized built-in Rain & Fire base loops (-25.9 LUFS).
const TARGET_LUFS = -26.0;
const MIN_GAIN = 0.15;
const MAX_GAIN = 2.2;

// Fallback gain calibration for measured remote tracks if ffmpeg isn't available.
const FALLBACK_GAIN: Record<string, number> = {
  "rain-on-window": 0.33,
  "heavy-rain": 0.47,
  thunder: 0.58,
  cafe: 0.71,
  "brown-noise": 0.87,
  "light-rain": 1.64,
  waves: 1.97,
  campfire: 2.2,
};

export function clampVolume(volume: number): number {
  if (!Number.isFinite(volume)) return DEFAULT_VOLUME;
  return Math.min(1, Math.max(MIN_VOLUME, Math.round(volume * 100) / 100));
}

export function percent(volume: number): string {
  return `${Math.round(volume * 100)}%`;
}

export function defaultVolume(): number {
  const prefs = getPreferenceValues<Preferences>();
  const parsed = Number(prefs.defaultVolume);
  return Number.isFinite(parsed) && parsed > 0 ? clampVolume(parsed / 100) : DEFAULT_VOLUME;
}

export function accentLayersEnabled(): boolean {
  const prefs = getPreferenceValues<Preferences>();
  return prefs.enableAccentLayers !== false;
}

export function stepVolume(current: number, direction: 1 | -1): number {
  const min = MIN_VOLUME;
  const max = 1;
  if (direction === 1) {
    if (current >= max) return current;
    return Math.min(max, Math.round((current + VOLUME_STEP) * 100) / 100);
  }
  if (current <= min) return current;
  return Math.max(min, Math.round((current - VOLUME_STEP) * 100) / 100);
}

function requireSound(id: string): Sound {
  const sound = findSound(id);
  if (!sound) throw new Error(`Unknown sound: ${id}`);
  return sound;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asPid(value: unknown): number | undefined {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : undefined;
}

function processCommands(pids: number[]): Map<number, string> {
  const commands = new Map<number, string>();
  if (pids.length === 0) return commands;
  let output: string;
  try {
    output = execFileSync("/bin/ps", ["-ww", "-o", "pid=,command=", "-p", pids.join(",")], { encoding: "utf8" });
  } catch (error) {
    output = String((error as { stdout?: unknown }).stdout ?? "");
  }
  for (const line of output.split("\n")) {
    const match = /^\s*(\d+)\s(.*)$/.exec(line);
    if (match) commands.set(Number(match[1]), match[2]);
  }
  return commands;
}

function soundMarker(id: string): string {
  return `rainsounds:${id}:`;
}

function ownsProcess(pid: number, marker: string, commands = processCommands([pid])): boolean {
  const command = commands.get(pid);
  if (command === undefined) return false;
  return command.includes(marker);
}

function killGroup(pid: number) {
  for (const target of [-pid, pid]) {
    try {
      process.kill(target, "SIGTERM");
    } catch {
      continue;
    }
  }
}

function findFfmpeg(): string | undefined {
  const candidates = ["/opt/homebrew/bin/ffmpeg", "/usr/local/bin/ffmpeg", "ffmpeg"];
  for (const bin of candidates) {
    if (bin.startsWith("/") && fs.existsSync(bin)) return bin;
    if (!bin.startsWith("/")) {
      try {
        execFileSync("/usr/bin/which", [bin], { stdio: "ignore" });
        return bin;
      } catch {
        continue;
      }
    }
  }
  return undefined;
}

function readLoudnessCache(): Record<string, number> {
  try {
    const raw = JSON.parse(fs.readFileSync(loudnessFile, "utf8"));
    return isRecord(raw) ? (raw as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function writeLoudnessCache(cache: Record<string, number>) {
  try {
    fs.mkdirSync(environment.supportPath, { recursive: true });
    const tmp = `${loudnessFile}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(cache));
    fs.renameSync(tmp, loudnessFile);
  } catch {
    // Non-fatal; playback continues with default gain.
  }
}

function getSoundGain(sound: Sound, file: string): number {
  if (sound.kind === "local") return 1;

  const cache = readLoudnessCache();
  const cached = cache[sound.id];
  if (typeof cached === "number" && Number.isFinite(cached) && cached >= MIN_GAIN && cached <= MAX_GAIN) {
    return cached;
  }

  const ffmpeg = findFfmpeg();
  if (ffmpeg && fs.existsSync(file)) {
    try {
      let stderr = "";
      try {
        execFileSync(ffmpeg, ["-i", file, "-af", "ebur128=framelog=quiet", "-f", "null", "-"], {
          encoding: "utf8",
          stdio: ["ignore", "ignore", "pipe"],
          timeout: 15_000,
        });
      } catch (err) {
        stderr = String((err as { stderr?: unknown }).stderr ?? "");
      }
      if (!stderr) {
        const res = execFileSync("/bin/sh", ["-c", `"$1" -i "$2" -af ebur128=framelog=quiet -f null - 2>&1`, "sh", ffmpeg, file], {
          encoding: "utf8",
          timeout: 15_000,
        });
        stderr = res;
      }
      const matches = [...stderr.matchAll(/I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/g)];
      const last = matches[matches.length - 1];
      if (last) {
        const lufs = Number(last[1]);
        if (Number.isFinite(lufs) && lufs < -1 && lufs > -70) {
          const rawGain = 10 ** ((TARGET_LUFS - lufs) / 20);
          const gain = Math.round(Math.min(MAX_GAIN, Math.max(MIN_GAIN, rawGain)) * 100) / 100;
          cache[sound.id] = gain;
          writeLoudnessCache(cache);
          return gain;
        }
      }
    } catch {
      // Fall back to curated defaults if measurement fails.
    }
  }

  return FALLBACK_GAIN[sound.id] ?? 1;
}

function parseMix(raw: unknown): Mix {
  const mix: Mix = { master: 1, sounds: {} };
  if (!isRecord(raw)) return mix;
  if (typeof raw.master === "number") mix.master = clampVolume(raw.master);
  if (isRecord(raw.sounds)) {
    for (const [id, entry] of Object.entries(raw.sounds)) {
      if (!findSound(id) || !isRecord(entry) || typeof entry.volume !== "number") continue;
      mix.sounds[id] = { volume: clampVolume(entry.volume), pid: asPid(entry.pid) };
    }
  }
  if (typeof raw.playbackGeneration === "number") mix.playbackGeneration = raw.playbackGeneration;
  if (isRecord(raw.soundGenerations)) {
    mix.soundGenerations = {};
    for (const [id, generation] of Object.entries(raw.soundGenerations)) {
      if (findSound(id) && typeof generation === "number" && Number.isSafeInteger(generation)) {
        mix.soundGenerations[id] = generation;
      }
    }
  }
  return mix;
}

function readMix(): Mix {
  try {
    return parseMix(JSON.parse(fs.readFileSync(stateFile, "utf8")));
  } catch {
    return parseMix(undefined);
  }
}

function writeMix(mix: Mix) {
  const tmp = `${stateFile}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(mix));
  fs.renameSync(tmp, stateFile);
}

const sleepCell = new Int32Array(new SharedArrayBuffer(4));

function isStaleLock(): boolean {
  try {
    return Date.now() - fs.statSync(lockDir).mtimeMs > LOCK_STALE_MS;
  } catch {
    return false;
  }
}

function withLock<T>(fn: () => T): T {
  fs.mkdirSync(environment.supportPath, { recursive: true });
  const deadline = Date.now() + LOCK_TIMEOUT_MS;
  for (;;) {
    try {
      fs.mkdirSync(lockDir);
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      if (isStaleLock()) fs.rmSync(lockDir, { recursive: true, force: true });
      else if (Date.now() > deadline) throw new Error("Rain Sounds is busy. Try again.");
      else Atomics.wait(sleepCell, 0, 0, 20);
    }
  }
  try {
    return fn();
  } finally {
    fs.rmSync(lockDir, { recursive: true, force: true });
  }
}

function stopActiveSounds(mix: Mix): number {
  let stopped = 0;
  for (const entry of Object.values(mix.sounds)) {
    if (!entry.pid) continue;
    killGroup(entry.pid);
    delete entry.pid;
    stopped++;
  }
  return stopped;
}

function reconcile(mix: Mix): boolean {
  let changed = false;
  const commands = processCommands(Object.values(mix.sounds).flatMap((entry) => (entry.pid ? [entry.pid] : [])));
  for (const [id, entry] of Object.entries(mix.sounds)) {
    if (entry.pid && !ownsProcess(entry.pid, soundMarker(id), commands)) {
      delete entry.pid;
      changed = true;
    }
  }
  return changed;
}

export function getMix(): Mix {
  return withLock(() => {
    const mix = readMix();
    if (reconcile(mix)) writeMix(mix);
    return mix;
  });
}

function updateMix<T>(update: (mix: Mix) => T, playbackGeneration?: number): T {
  return withLock(() => {
    const mix = readMix();
    const reconciled = reconcile(mix);
    if (playbackGeneration !== undefined && playbackGeneration !== (mix.playbackGeneration ?? 0)) {
      if (reconciled) writeMix(mix);
      throw new Error("Playback was cancelled while loading sounds");
    }
    const result = update(mix);
    writeMix(mix);
    return result;
  });
}

export function refreshMenuBar() {
  launchCommand({ name: "menu-bar", type: LaunchType.Background }).catch(() => undefined);
}

export function playingCount(mix: Mix): number {
  return Object.values(mix.sounds).filter((s) => s.pid).length;
}

export function soundGeneration(mix: Mix, id: string): number {
  return mix.soundGenerations?.[id] ?? 0;
}

function remoteLocalFile(sound: Extract<Sound, { kind: "remote" }>): string {
  return path.join(cacheDir, sound.path.replace(/^\/sounds\//, ""));
}

export function localFilePath(sound: Sound): string {
  if (sound.kind === "local") {
    return path.join(environment.assetsPath, sound.baseFile);
  }
  return remoteLocalFile(sound);
}

export function isCached(sound: Sound): boolean {
  return fs.existsSync(localFilePath(sound));
}

export async function ensureDownloaded(sound: Sound): Promise<string> {
  if (sound.kind === "local") {
    return path.join(environment.assetsPath, sound.baseFile);
  }
  const file = remoteLocalFile(sound);
  if (!fs.existsSync(file)) {
    const res = await fetch(BASE_URL + sound.path);
    if (!res.ok) throw new Error(`Failed to download ${sound.label} (${res.status})`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.part`;
    fs.writeFileSync(tmp, Buffer.from(await res.arrayBuffer()));
    fs.renameSync(tmp, file);
  }
  // Measure & cache loudness outside mix.lock so playback stays instant & evenly balanced.
  getSoundGain(sound, file);
  return file;
}

async function ensureAllDownloaded(ids: string[]): Promise<Record<string, string>> {
  const files = await Promise.all(ids.map((id) => ensureDownloaded(requireSound(id))));
  return Object.fromEntries(ids.map((id, i) => [id, files[i]]));
}

const SIMPLE_LOOP_SCRIPT = `
trap 'trap - EXIT INT TERM; kill 0 2>/dev/null || true' EXIT INT TERM
VOL="$1"
FILE="$2"
while :; do
  /usr/bin/afplay -v "$VOL" "$FILE" || exit 1
done
`;

const LAYERED_LOOP_SCRIPT = `
trap 'trap - EXIT INT TERM; kill 0 2>/dev/null || true' EXIT INT TERM
BASE_VOL="$1"
EFFECT_VOL="$2"
BASE_FILE="$3"
shift 4
EFFECTS=("$@")

(
  while :; do
    /usr/bin/afplay -v "$BASE_VOL" "$BASE_FILE" || exit 1
  done
) &

if [ "\${#EFFECTS[@]}" -gt 0 ]; then
  while :; do
    sleep $((RANDOM % 18 + 10))
    RAND_INDEX=$((RANDOM % \${#EFFECTS[@]}))
    EFFECT="\${EFFECTS[$RAND_INDEX]}"
    /usr/bin/afplay -v "$EFFECT_VOL" "$EFFECT" &
  done
else
  wait
fi
`;

function spawnSoundProcess(sound: Sound, file: string, effectiveVolume: number) {
  const marker = `${soundMarker(sound.id)}${Date.now()}`;
  const gain = getSoundGain(sound, file);
  const baseVol = Math.max(0.01, Math.round(effectiveVolume * gain * 100) / 100);

  if (sound.kind === "local" && sound.effects && sound.effects.length > 0 && accentLayersEnabled()) {
    const ratio = sound.effectVolumeRatio ?? 0.62;
    const effectVol = Math.max(0.01, Math.round(baseVol * ratio * 100) / 100);
    const effectPaths = sound.effects.map((f) => path.join(environment.assetsPath, f));
    return spawn(
      "/bin/bash",
      ["-c", LAYERED_LOOP_SCRIPT, "bash", String(baseVol), String(effectVol), file, marker, ...effectPaths],
      { detached: true, stdio: "ignore" },
    );
  }

  return spawn("/bin/sh", ["-c", SIMPLE_LOOP_SCRIPT, "sh", String(baseVol), file, marker], {
    detached: true,
    stdio: "ignore",
  });
}

function start(mix: Mix, id: string, file: string) {
  const sound = requireSound(id);
  const entry = mix.sounds[id];
  if (entry.pid) killGroup(entry.pid);
  const child = spawnSoundProcess(sound, file, entry.volume * mix.master);
  child.unref();
  if (!child.pid) throw new Error(`Could not start ${sound.label}`);
  entry.pid = child.pid;
}

export async function play(id: string, volume?: number, before = getMix()) {
  const file = await ensureDownloaded(requireSound(id));
  updateMix((mix) => {
    if (soundGeneration(mix, id) !== soundGeneration(before, id)) {
      throw new Error("Playback was cancelled by Stop");
    }
    mix.sounds[id] = {
      ...mix.sounds[id],
      volume: clampVolume(volume ?? mix.sounds[id]?.volume ?? defaultVolume()),
    };
    start(mix, id, file);
  }, before.playbackGeneration ?? 0);
  refreshMenuBar();
}

export function stop(id: string) {
  updateMix((mix) => {
    if (findSound(id)) {
      (mix.soundGenerations ??= {})[id] = soundGeneration(mix, id) + 1;
    }
    const entry = mix.sounds[id];
    if (!entry) return;
    if (entry.pid) killGroup(entry.pid);
    delete mix.sounds[id];
  });
  refreshMenuBar();
}

export async function toggleSound(id: string): Promise<"started" | "stopped"> {
  const mix = getMix();
  const entry = mix.sounds[id];
  if (entry?.pid) {
    stop(id);
    return "stopped";
  }
  await play(id, entry?.volume, mix);
  return "started";
}

export function stopAll(): number {
  const count = updateMix((mix) => {
    mix.playbackGeneration = (mix.playbackGeneration ?? 0) + 1;
    stopActiveSounds(mix);
    const total = Object.keys(mix.sounds).length;
    mix.sounds = {};
    return total;
  });
  refreshMenuBar();
  return count;
}

export async function adjustMaster(delta: number): Promise<{ volume: number; changed: boolean }> {
  const current = getMix().master;
  const next = clampVolume(current + delta);
  if (next === current) return { volume: current, changed: false };
  await setMaster(next);
  return { volume: next, changed: true };
}

export async function setVolume(id: string, volume: number) {
  const file = await ensureDownloaded(requireSound(id));
  updateMix((mix) => {
    const entry = mix.sounds[id];
    if (!entry) return;
    entry.volume = clampVolume(volume);
    if (entry.pid) start(mix, id, file);
  });
  refreshMenuBar();
}

export async function setMaster(volume: number) {
  const before = getMix();
  const files = await ensureAllDownloaded(Object.keys(before.sounds).filter((id) => before.sounds[id].pid));
  updateMix((mix) => {
    mix.master = clampVolume(volume);
    for (const id of Object.keys(files)) {
      if (mix.sounds[id]?.pid) start(mix, id, files[id]);
    }
  });
  refreshMenuBar();
}

export async function loadMix(sounds: MixInput, master?: number) {
  const valid = sounds.filter((s) => findSound(s.soundId));
  if (valid.length === 0) throw new Error("No playable sounds selected");
  const before = getMix();
  const files = await ensureAllDownloaded(valid.map((s) => s.soundId));
  updateMix((mix) => {
    const remaining = valid.filter(({ soundId }) => soundGeneration(mix, soundId) === soundGeneration(before, soundId));
    if (!remaining.length) throw new Error("Playback was cancelled by Stop");
    stopActiveSounds(mix);
    if (master !== undefined) mix.master = clampVolume(master);
    mix.sounds = Object.fromEntries(remaining.map((s) => [s.soundId, { volume: clampVolume(s.volume) }]));
    for (const s of remaining) start(mix, s.soundId, files[s.soundId]);
  }, before.playbackGeneration ?? 0);
  refreshMenuBar();
}
