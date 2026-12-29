import { showHUD } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { stopAll } from "./audio-logic";

export default async function Command() {
  try {
    const count = stopAll();
    await showHUD(count ? `Stopped ${count} sound${count === 1 ? "" : "s"}` : "Nothing was playing");
  } catch (e) {
    await showFailureToast(e, { title: "Rain Sounds" });
  }
}
