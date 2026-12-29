import { Color, getPreferenceValues, Icon, Keyboard, launchCommand, LaunchType, MenuBarExtra } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { useState } from "react";
import {
  adjustMaster,
  getMix,
  percent,
  playingCount,
  setMaster,
  setVolume,
  stepVolume,
  stop,
  stopAll,
  toggleSound,
  VOLUMES,
} from "./audio-logic";
import { getFavorites } from "./favorites";
import { getSoundEmoji } from "./sound-emojis";
import { findSound, FIRE_SOUND_ID, RAIN_SOUND_ID } from "./sounds";

function open(name: string) {
  return launchCommand({ name, type: LaunchType.UserInitiated });
}

export default function Command() {
  const [mix, setMix] = useState(() => getMix());
  const favorites = getFavorites();
  const { showMenuBarIcon, showMenuBarCount } = getPreferenceValues<Preferences.MenuBar>();

  const entries = Object.entries(mix.sounds).filter(([, entry]) => !!entry.pid);
  const playing = playingCount(mix);

  // Hide the menu bar icon completely when disabled or when nothing is playing.
  if (!showMenuBarIcon || playing === 0) {
    return null;
  }

  async function act(fn: () => unknown) {
    try {
      await fn();
      setMix(getMix());
    } catch (e) {
      await showFailureToast(e, { title: "Rain Sounds" });
    }
  }

  const quickToggleIds = [RAIN_SOUND_ID, FIRE_SOUND_ID, ...favorites];

  return (
    <MenuBarExtra
      icon={{ source: "menubar-icon.png", tintColor: Color.PrimaryText }}
      title={showMenuBarCount ? String(playing) : undefined}
      tooltip={`Rain Sounds — ${playing} sound${playing === 1 ? "" : "s"} playing`}
    >
      <MenuBarExtra.Section title="Playing">
        {entries.map(([id, entry]) => {
          const label = findSound(id)?.label ?? id;
          return (
            <MenuBarExtra.Submenu key={id} title={`${getSoundEmoji(id)} ${label} · ${percent(entry.volume)}`}>
              <MenuBarExtra.Item
                title="Increase Volume (+5%)"
                icon={Icon.SpeakerUp}
                onAction={() => act(() => setVolume(id, stepVolume(entry.volume, 1)))}
              />
              <MenuBarExtra.Item
                title="Decrease Volume (-5%)"
                icon={Icon.SpeakerDown}
                onAction={() => act(() => setVolume(id, stepVolume(entry.volume, -1)))}
              />
              <MenuBarExtra.Section title="Volume">
                {VOLUMES.map((v) => (
                  <MenuBarExtra.Item
                    key={v}
                    title={percent(v)}
                    icon={v === entry.volume ? Icon.Checkmark : undefined}
                    onAction={() => act(() => setVolume(id, v))}
                  />
                ))}
              </MenuBarExtra.Section>
              <MenuBarExtra.Section>
                <MenuBarExtra.Item title="Stop Sound" icon={Icon.Stop} onAction={() => act(() => stop(id))} />
              </MenuBarExtra.Section>
            </MenuBarExtra.Submenu>
          );
        })}
        <MenuBarExtra.Submenu title={`Master Volume · ${percent(mix.master)}`} icon={Icon.SpeakerOn}>
          <MenuBarExtra.Item
            title="Volume Up (+10%)"
            icon={Icon.SpeakerUp}
            onAction={() => act(() => adjustMaster(0.1))}
          />
          <MenuBarExtra.Item
            title="Volume Down (-10%)"
            icon={Icon.SpeakerDown}
            onAction={() => act(() => adjustMaster(-0.1))}
          />
          <MenuBarExtra.Section>
            {VOLUMES.map((v) => (
              <MenuBarExtra.Item
                key={v}
                title={percent(v)}
                icon={v === mix.master ? Icon.Checkmark : undefined}
                onAction={() => act(() => setMaster(v))}
              />
            ))}
          </MenuBarExtra.Section>
        </MenuBarExtra.Submenu>
      </MenuBarExtra.Section>

      <MenuBarExtra.Section title="Quick Toggle">
        {quickToggleIds.map((id) => {
          const sound = findSound(id);
          if (!sound) return null;
          const active = !!mix.sounds[id]?.pid;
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
          onAction={() => act(stopAll)}
        />
      </MenuBarExtra.Section>
    </MenuBarExtra>
  );
}
