import { showHUD } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { adjustVolume, percent } from "./audio-logic";

export default async function Command() {
  try {
    const { volume, changed } = await adjustVolume(-0.1);
    await showHUD(changed ? `Volume: ${percent(volume)}` : `Volume already at ${percent(volume)}`);
  } catch (e) {
    await showFailureToast(e, { title: "Rain Sounds" });
  }
}
