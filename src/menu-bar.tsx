import { MenuBarExtra, getPreferenceValues } from "@raycast/api";
import { toggleSound, stopSound, cache } from "./audio-logic";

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
      <MenuBarExtra.Item title={`Currently: ${playing}`} />
      <MenuBarExtra.Separator />
      <MenuBarExtra.Item title="Rain" onAction={() => toggleSound("rain.wav", "Rain")} />
      <MenuBarExtra.Item title="Fire" onAction={() => toggleSound("fire.wav", "Fire")} />
      <MenuBarExtra.Item title="Stop" onAction={() => stopSound()} />
    </MenuBarExtra>
  );
}
