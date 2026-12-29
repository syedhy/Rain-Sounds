import { Action, ActionPanel, Color, Form, Icon, Keyboard, List, showToast, Toast, useNavigation } from "@raycast/api";
import { showFailureToast, usePromise } from "@raycast/utils";
import { getState, percent, setVolume, stepVolume, VOLUMES } from "./audio-logic";
import { getSoundEmoji, volumeBar } from "./sound-emojis";
import { findSound } from "./sounds";

const decreaseShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd"], key: "-" },
  Windows: { modifiers: ["ctrl"], key: "-" },
};

const increaseShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd"], key: "=" },
  Windows: { modifiers: ["ctrl"], key: "=" },
};

function CustomVolumeForm({
  initialValue,
  onSave,
}: {
  initialValue: number;
  onSave: (volume: number) => Promise<void>;
}) {
  const { pop } = useNavigation();

  async function handleSubmit(values: { volumeLevel: string }) {
    const level = parseInt(values.volumeLevel, 10);
    if (isNaN(level) || level < 5 || level > 100) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Enter a number from 5 to 100",
      });
      return;
    }
    try {
      await onSave(level / 100);
      await showToast({ style: Toast.Style.Success, title: `Volume set to ${level}%` });
      pop();
    } catch (e) {
      await showFailureToast(e, { title: "Rain Sounds" });
    }
  }

  return (
    <Form
      navigationTitle="Set Volume"
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Apply Volume" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="volumeLevel"
        title="Volume (5–100%)"
        defaultValue={String(Math.round(initialValue * 100))}
        placeholder="e.g. 60"
        autoFocus
      />
    </Form>
  );
}

export default function Command() {
  const { data: state, isLoading, revalidate } = usePromise(async () => getState());
  const { push } = useNavigation();

  const volume = state?.volume ?? 0.75;
  const playingSound = state?.playingId && state.pid ? findSound(state.playingId) : undefined;

  async function apply(label: string, fn: () => Promise<void>) {
    const toast = await showToast({ style: Toast.Style.Animated, title: label });
    try {
      await fn();
      toast.style = Toast.Style.Success;
      toast.title = label;
    } catch (e) {
      toast.hide();
      await showFailureToast(e, { title: "Rain Sounds" });
    } finally {
      revalidate();
    }
  }

  const navigationTitle = playingSound
    ? `Volume — ${getSoundEmoji(playingSound.id)} ${playingSound.label} (${percent(volume)})`
    : `Volume — ${percent(volume)}`;

  return (
    <List isLoading={isLoading} navigationTitle={navigationTitle} searchBarPlaceholder="Choose a volume level…">
      <List.Section title="Current Volume" subtitle={volumeBar(volume)}>
        <List.Item
          title={playingSound ? `${playingSound.label} Volume` : "Volume"}
          subtitle={volumeBar(volume)}
          icon={playingSound ? getSoundEmoji(playingSound.id) : "🎚️"}
          accessories={[{ tag: { value: percent(volume), color: Color.Blue } }]}
          actions={
            <ActionPanel>
              <Action
                title="Increase (+5%)"
                icon={Icon.SpeakerUp}
                shortcut={increaseShortcut}
                onAction={() => {
                  const next = stepVolume(volume, 1);
                  if (next !== volume) apply(`Volume ${percent(next)}`, () => setVolume(next));
                }}
              />
              <Action
                title="Decrease (-5%)"
                icon={Icon.SpeakerDown}
                shortcut={decreaseShortcut}
                onAction={() => {
                  const next = stepVolume(volume, -1);
                  if (next !== volume) apply(`Volume ${percent(next)}`, () => setVolume(next));
                }}
              />
              <Action
                title="Set Custom Volume…"
                icon={Icon.Pencil}
                onAction={() =>
                  push(
                    <CustomVolumeForm
                      initialValue={volume}
                      onSave={async (v) => {
                        await setVolume(v);
                        revalidate();
                      }}
                    />,
                  )
                }
              />
            </ActionPanel>
          }
        />
      </List.Section>

      <List.Section title="Quick Levels">
        {VOLUMES.map((v) => (
          <List.Item
            key={v}
            title={percent(v)}
            subtitle={volumeBar(v)}
            icon={v === volume ? { source: Icon.Checkmark, tintColor: Color.Green } : Icon.SpeakerOn}
            accessories={v === volume ? [{ tag: { value: "Active", color: Color.Green } }] : undefined}
            actions={
              <ActionPanel>
                <Action
                  title={`Set Volume to ${percent(v)}`}
                  icon={Icon.SpeakerOn}
                  onAction={() => apply(`Volume ${percent(v)}`, () => setVolume(v))}
                />
                <Action
                  title="Set Custom Volume…"
                  icon={Icon.Pencil}
                  onAction={() =>
                    push(
                      <CustomVolumeForm
                        initialValue={volume}
                        onSave={async (level) => {
                          await setVolume(level);
                          revalidate();
                        }}
                      />,
                    )
                  }
                />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
    </List>
  );
}
