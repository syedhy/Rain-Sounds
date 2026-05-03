import { MenuBarExtra , getPreferenceValues } from "@raycast/api";
import { cache , stopSound , toggleSound } from "./audio-logic";

interface Preferences {
  showMenuBarIcon: boolean;
}

export default function MenuCommand() {
  const preferences = getPreferenceValues<Preferences>();
  const playing = cache.get("playing") || "Stopped";

  if (!preferences.showMenuBarIcon || playing === "Stopped") {
    return null;
  }

  return (
    <MenuBarExtra icon="menu-icon@template.png">
      <MenuBarExtra.Item title={`Now Playing: ${playing}`} />
      <MenuBarExtra.Separator />
      <MenuBarExtra.Item title="Rain" onAction={() => toggleSound("rain_base.wav" , "Rain")} />
      <MenuBarExtra.Item title="Fire" onAction={() => toggleSound("fire_base.wav" , "Fire")} />
      <MenuBarExtra.Item title="Stop" onAction={() => stopSound()} />
    </MenuBarExtra>
  );
}
