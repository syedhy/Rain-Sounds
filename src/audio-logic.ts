import { environment , Cache , launchCommand , LaunchType } from "@raycast/api";
import { spawn , exec } from "child_process";
import path from "path";
import os from "os";
import fs from "fs";

export const cache = new Cache();
const lockPath = path.join(os.tmpdir() , "raycast_ambiance.lock");

export function playSound(fileName: string , soundName: string) {
  if (os.platform() === "darwin") {
    exec("killall afplay");
  }

  const runId = Date.now().toString();
  fs.writeFileSync(lockPath , runId);
  cache.set("playing" , soundName);
  
  const vol = parseInt(cache.get("volume") || "100" , 10) / 100;
  const audioPath = path.join(environment.assetsPath , fileName);

  const loopScript = `while [ "$(cat '${lockPath}')" = "${runId}" ]; do afplay -v ${vol} "${audioPath}"; done`;
  const child = spawn("sh" , ["-c" , loopScript] , { detached: true , stdio: "ignore" });
  child.unref();
  
  // Automatically trigger the menu bar icon to show
  launchCommand({ name: "menu-bar" , type: LaunchType.Background }).catch(console.error);
}

export function stopSound() {
  cache.set("playing" , "Stopped");
  if (fs.existsSync(lockPath)) fs.writeFileSync(lockPath , "STOPPED");
  exec("killall afplay");
  launchCommand({ name: "menu-bar" , type: LaunchType.Background }).catch(console.error);
}

export function toggleSound(fileName: string , soundName: string) {
  if (cache.get("playing") === soundName) stopSound();
  else playSound(fileName , soundName);
}

export function setVolume(level: number) {
  const clamped = Math.max(0 , Math.min(100 , level));
  cache.set("volume" , clamped.toString());
  const playing = cache.get("playing");
  if (playing && playing !== "Stopped") {
    playSound(playing === "Rain" ? "rain.wav" : "fire.wav" , playing);
  }
}
