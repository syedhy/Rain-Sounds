import { environment , Cache , launchCommand , LaunchType } from "@raycast/api";
import { spawn , execSync } from "child_process";
import path from "path";
import os from "os";
import fs from "fs";

export const cache = new Cache();
const lockPath = path.join(os.tmpdir() , "raycast_ambiance.lock");

export function playSound(fileName: string , soundName: string) {
  // 1. Write the new ID to completely invalidate old scripts instantly
  const runId = Date.now().toString();
  fs.writeFileSync(lockPath , runId);

  // 2. Purge existing audio streams and wait 200ms for OS cleanup
  if (os.platform() === "darwin") {
    try {
      execSync("killall afplay");
      execSync("sleep 0.2");
    } catch {
      // Ignore if nothing was playing
    }
  }

  cache.set("playing" , soundName);
  
  // 3. Bulletproof Volume parsing to prevent NaN crashes
  let volNum = parseInt(cache.get("volume") || "100" , 10);
  if (isNaN(volNum) || volNum <= 0) volNum = 100;
  const finalVol = volNum / 100;

  const audioPath = path.join(environment.assetsPath , fileName);

  // LAYER 1: Base Loop
  const loopScript = `
    while [ "$(cat '${lockPath}')" = "${runId}" ]; do
      afplay -v ${finalVol} "${audioPath}"
    done
  `;
  const child = spawn("bash" , ["-c" , loopScript] , { detached: true , stdio: "ignore" });
  child.unref();

  // LAYER 2: Stochastic Effects
  let effects: string[] = [];
  if (soundName === "Rain") {
    effects = ["rain_thunder_1.wav" , "rain_thunder_2.wav" , "rain_heavy.wav"];
  } else if (soundName === "Fire") {
    effects = ["fire_crackle_1.wav" , "fire_crackle_2.wav" , "fire_pop.wav"];
  }

  if (effects.length > 0) {
    const bashArray = effects.map(f => `"${f}"`).join(" ");
    const effectVol = (finalVol * 0.8).toFixed(2); 

    const stochasticScript = `
      EFFECTS=(${bashArray})
      while [ "$(cat '${lockPath}')" = "${runId}" ]; do
        sleep $((RANDOM % 20 + 10))
        
        if [ "$(cat '${lockPath}')" != "${runId}" ]; then break; fi
        
        RAND_INDEX=$((RANDOM % \${#EFFECTS[@]}))
        EFFECT=\${EFFECTS[$RAND_INDEX]}
        
        afplay -v ${effectVol} "${environment.assetsPath}/$EFFECT" &
      done
    `;

    const effectChild = spawn("bash" , ["-c" , stochasticScript] , { detached: true , stdio: "ignore" });
    effectChild.unref();
  }
  
  launchCommand({ name: "menu-bar" , type: LaunchType.Background }).catch(console.error);
}

export function stopSound() {
  cache.set("playing" , "Stopped");
  
  if (fs.existsSync(lockPath)) {
    fs.writeFileSync(lockPath , "STOPPED");
  }
  
  try {
    execSync("killall afplay");
  } catch {
    // Ignore error
  }
  
  launchCommand({ name: "menu-bar" , type: LaunchType.Background }).catch(console.error);
}

export function toggleSound(fileName: string , soundName: string) {
  if (cache.get("playing") === soundName) {
    stopSound();
  } else {
    playSound(fileName , soundName);
  }
}

export function setVolume(level: number) {
  const clamped = Math.max(0 , Math.min(100 , level));
  cache.set("volume" , clamped.toString());
  const playing = cache.get("playing");
  
  if (playing && playing !== "Stopped") {
    playSound(playing === "Rain" ? "rain_base.wav" : "fire_base.wav" , playing);
  }
}
