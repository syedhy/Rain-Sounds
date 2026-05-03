import { stopSound } from "./audio-logic";
import { showToast , Toast , closeMainWindow} from "@raycast/api";

export default async function Command() {
  stopSound();
  await closeMainWindow();
  await showToast({ style: Toast.Style.Success , title: "Stopped All Sounds" });
}
