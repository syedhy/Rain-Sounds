import { Color, getPreferenceValues, Icon, Keyboard, launchCommand, LaunchType, MenuBarExtra } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { useState } from "react";
import { adjustVolume, getState, percent, setVolume, stopSound, toggleSound, VOLUMES } from "./audio-logic";
import { getFavorites } from "./favorites";
import { getSoundEmoji } from "./sound-emojis";
import { findSound, FIRE_SOUND_ID, RAIN_SOUND_ID } from "./sounds";

function open(name: string) {
  return launchCommand({ name, type: LaunchType.UserInitiated });
}

export default function Command() {
  const [state, setState] = useState(() => getState());
  const favorites = getFavorites();
  const { showMenuBarIcon } = getPreferenceValues<Preferences.MenuBar>();

  const playingSound = state.playingId && state.pid ? findSound(state.playingId) : undefined;

  // Hide the menu bar icon completely when disabled or when nothing is playing.
  if (!showMenuBarIcon || !playingSound) {
    return null;
  }

  async function act(fn: () => unknown) {
    try {
      await fn();
      setState(getState());
    } catch (e) {
      await showFailureToast(e, { title: "Rain Sounds" });
    }
  }

  const quickSwitchIds = [RAIN_SOUND_ID, FIRE_SOUND_ID, ...favorites];

  return (
    <MenuBarExtra
      icon={{ source: "menubar-icon.png", tintColor: Color.PrimaryText }}
      tooltip={`Rain Sounds — ${playingSound.label} (${percent(state.volume)})`}
    >
      <MenuBarExtra.Item
        title={`${getSoundEmoji(playingSound.id)} Playing: ${playingSound.label}`}
        subtitle={percent(state.volume)}
      />

      <MenuBarExtra.Section title="Volume">
        <MenuBarExtra.Item
          title="Volume Up (+10%)"
          icon={Icon.SpeakerUp}
          onAction={() => act(() => adjustVolume(0.1))}
        />
        <MenuBarExtra.Item
          title="Volume Down (-10%)"
          icon={Icon.SpeakerDown}
          onAction={() => act(() => adjustVolume(-0.1))}
        />
        <MenuBarExtra.Submenu title={`Set Volume · ${percent(state.volume)}`} icon={Icon.SpeakerOn}>
          {VOLUMES.map((v) => (
            <MenuBarExtra.Item
              key={v}
              title={percent(v)}
              icon={v === state.volume ? Icon.Checkmark : undefined}
              onAction={() => act(() => setVolume(v))}
            />
          ))}
        </MenuBarExtra.Submenu>
      </MenuBarExtra.Section>

      <MenuBarExtra.Section title="Switch Sound">
        {quickSwitchIds.map((id) => {
          const sound = findSound(id);
          if (!sound) return null;
          const active = state.playingId === id;
          return (
            <MenuBarExtra.Item
              key={id}
              title={`${active ? "✓ " : ""}${getSoundEmoji(id)} ${sound.label}`}
              onAction={() => act(() => toggleSound(id))}
            />
          );
        })}
      </MenuBarExtra.Section>

      <MenuBarExtra.Section>
        <MenuBarExtra.Item
          title="Select Sound…"
          icon={Icon.Music}
          shortcut={Keyboard.Shortcut.Common.Open}
          onAction={() => open("select-sound")}
        />
        <MenuBarExtra.Item title="Set Volume…" icon={Icon.SpeakerHigh} onAction={() => open("set-volume")} />
        <MenuBarExtra.Item
          title="Stop Sounds"
          icon={Icon.Stop}
          shortcut={Keyboard.Shortcut.Common.RemoveAll}
          onAction={() => act(stopSound)}
        />
      </MenuBarExtra.Section>
    </MenuBarExtra>
  );
}
