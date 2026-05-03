import { List , ActionPanel , Action } from "@raycast/api";
import { playSound , stopSound } from "./audio-logic";

export default function Command() {
  return (
    <List>
      <List.Item
        title="Rain"
        actions={
          <ActionPanel>
            <Action title="Play Rain" onAction={async () => await playSound("rain.wav" , "Rain")} />
          </ActionPanel>
        }
      />
      <List.Item
        title="Fire"
        actions={
          <ActionPanel>
            <Action title="Play Fire" onAction={async () => await playSound("fire.wav" , "Fire")} />
          </ActionPanel>
        }
      />
      <List.Item
        title="Stop All Sounds"
        actions={
          <ActionPanel>
            <Action title="Stop" onAction={async () => await stopSound()} />
          </ActionPanel>
        }
      />
    </List>
  );
}
