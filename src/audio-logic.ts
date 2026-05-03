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
  } else if (os.platform() === "win32") {
    exec("taskkill /IM powershell.exe /F");
  }

  const runId = Date.now().toString();
  fs.writeFileSync(lockPath , runId);
  
  cache.set("playing" , soundName);
  
  const currentVolume = parseInt(cache.get("volume") || "100" , 10);
  const afplayVolume = currentVolume / 100;

  const audioPath = path.join(environment.assetsPath , fileName);
  const platform = os.platform();

  if (platform === "darwin") {
    const loopScript = `while [ "$(cat '${lockPath}')" = "${runId}" ]; do afplay -v ${afplayVolume} "${audioPath}"; done`;
    
    const child = spawn("sh" , ["-c" , loopScript] , {
      detached: true ,
      stdio: "ignore"
    });
    child.unref();
  } else if (platform === "win32") {
    const psCommand = `$player = New-Object System.Media.SoundPlayer '${audioPath}'; $player.PlayLooping(); Start-Sleep -Seconds 86400`;
    const child = spawn("powershell" , ["-WindowStyle" , "Hidden" , "-Command" , psCommand] , {
      detached: true ,
      stdio: "ignore"
    });
    child.unref();
  }
  
  launchCommand({ name: "menu-bar" , type: LaunchType.Background }).catch(console.error);
}

export function stopSound() {
  cache.set("playing" , "Stopped");
  
  if (fs.existsSync(lockPath)) {
    fs.writeFileSync(lockPath , "STOPPED");
  }
  
  if (os.platform() === "darwin") {
    exec("killall afplay");
  } else if (os.platform() === "win32") {
    exec("taskkill /IM powershell.exe /F");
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
  const clampedLevel = Math.max(0 , Math.min(100 , level));
  cache.set("volume" , clampedLevel.toString());
  
  const playing = cache.get("playing");
  if (playing && playing !== "Stopped") {
    const file = playing === "Rain" ? "rain.wav" : "fire.wav";
    playSound(file , playing);
  }
}
