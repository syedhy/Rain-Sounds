import {
  Action,
  ActionPanel,
  Color,
  Form,
  Icon,
  Keyboard,
  List,
  showToast,
  Toast,
  useNavigation,
} from "@raycast/api";
import { showFailureToast, usePromise } from "@raycast/utils";
import { getMix, percent, setMaster, setVolume, stepVolume, stop, VOLUMES } from "./audio-logic";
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
  title,
  initialValue,
  onSave,
}: {
  title: string;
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
      await showToast({ style: Toast.Style.Success, title: `${title} set to ${level}%` });
      pop();
    } catch (e) {
      await showFailureToast(e, { title: "Rain Sounds" });
    }
  }

  return (
    <Form
      navigationTitle={title}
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
  const { data: mix, isLoading, revalidate } = usePromise(async () => getMix());
  const { push } = useNavigation();

  const master = mix?.master ?? 1;
  const entries = mix ? Object.entries(mix.sounds).filter(([, entry]) => !!entry.pid) : [];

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

  return (
    <List isLoading={isLoading} navigationTitle={`Volume — Master ${percent(master)}`} searchBarPlaceholder="Adjust volume…">
      <List.Section title="Master Volume" subtitle={volumeBar(master)}>
        <List.Item
          title="Master Volume"
          subtitle="Scales all active sounds"
          icon="🎚️"
          accessories={[{ tag: { value: percent(master), color: Color.Blue } }]}
          actions={
            <ActionPanel>
              <Action
                title="Increase (+5%)"
                icon={Icon.SpeakerUp}
                shortcut={increaseShortcut}
                onAction={() => {
                  const next = stepVolume(master, 1);
                  if (next !== master) apply(`Master ${percent(next)}`, () => setMaster(next));
                }}
              />
              <Action
                title="Decrease (-5%)"
                icon={Icon.SpeakerDown}
                shortcut={decreaseShortcut}
                onAction={() => {
                  const next = stepVolume(master, -1);
                  if (next !== master) apply(`Master ${percent(next)}`, () => setMaster(next));
                }}
              />
              <Action
                title="Set Custom Volume…"
                icon={Icon.Pencil}
                onAction={() =>
                  push(
                    <CustomVolumeForm
                      title="Master Volume"
                      initialValue={master}
                      onSave={async (v) => {
                        await setMaster(v);
                        revalidate();
                      }}
                    />,
                  )
                }
              />
              <ActionPanel.Section title="Quick Levels">
                {VOLUMES.map((v) => (
                  <Action
                    key={v}
                    title={`Set to ${percent(v)}`}
                    icon={v === master ? Icon.Checkmark : undefined}
                    onAction={() => apply(`Master ${percent(v)}`, () => setMaster(v))}
                  />
                ))}
              </ActionPanel.Section>
            </ActionPanel>
          }
        />
        {VOLUMES.map((v) => (
          <List.Item
            key={v}
            title={percent(v)}
            subtitle={volumeBar(v)}
            icon={v === master ? { source: Icon.Checkmark, tintColor: Color.Green } : Icon.SpeakerOn}
            accessories={v === master ? [{ tag: { value: "Active", color: Color.Green } }] : undefined}
            actions={
              <ActionPanel>
                <Action
                  title={`Set Master Volume to ${percent(v)}`}
                  icon={Icon.SpeakerOn}
                  onAction={() => apply(`Master ${percent(v)}`, () => setMaster(v))}
                />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>

      {entries.length > 0 && (
        <List.Section title="Playing Sounds">
          {entries.map(([id, entry]) => {
            const sound = findSound(id);
            const label = sound?.label ?? id;
            return (
              <List.Item
                key={id}
                title={label}
                subtitle={volumeBar(entry.volume)}
                icon={getSoundEmoji(id)}
                accessories={[
                  {
                    tag: {
                      value: `● ${percent(entry.volume)}`,
                      color: Color.Green,
                    },
                  },
                ]}
                actions={
                  <ActionPanel>
                    <Action
                      title="Decrease (-5%)"
                      icon={Icon.SpeakerDown}
                      shortcut={decreaseShortcut}
                      onAction={() => {
                        const next = stepVolume(entry.volume, -1);
                        if (next !== entry.volume) apply(`${label} ${percent(next)}`, () => setVolume(id, next));
                      }}
                    />
                    <Action
                      title="Increase (+5%)"
                      icon={Icon.SpeakerUp}
                      shortcut={increaseShortcut}
                      onAction={() => {
                        const next = stepVolume(entry.volume, 1);
                        if (next !== entry.volume) apply(`${label} ${percent(next)}`, () => setVolume(id, next));
                      }}
                    />
                    <Action
                      title="Set Custom Volume…"
                      icon={Icon.Pencil}
                      onAction={() =>
                        push(
                          <CustomVolumeForm
                            title={label}
                            initialValue={entry.volume}
                            onSave={async (v) => {
                              await setVolume(id, v);
                              revalidate();
                            }}
                          />,
                        )
                      }
                    />
                    <ActionPanel.Submenu title="Set Level" icon={Icon.SpeakerOn}>
                      {VOLUMES.map((v) => (
                        <Action
                          key={v}
                          title={percent(v)}
                          icon={v === entry.volume ? Icon.Checkmark : undefined}
                          onAction={() => apply(`${label} ${percent(v)}`, () => setVolume(id, v))}
                        />
                      ))}
                    </ActionPanel.Submenu>
                    <Action
                      title="Stop Sound"
                      icon={Icon.Stop}
                      style={Action.Style.Destructive}
                      onAction={() => apply(`Stopped ${label}`, async () => stop(id))}
                    />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      )}
    </List>
  );
}
