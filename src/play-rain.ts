import { toggleSound } from "./audio-logic";
import { showToast , Toast , closeMainWindow } from "@raycast/api";

export default async function Command() {
  // 1. Trigger the sound logic
  toggleSound("rain.wav" , "Rain");
  
  // 2. Immediately close the Raycast window
  await closeMainWindow();
  
  // 3. Show a brief confirmation toast
  await showToast({ 
    style: Toast.Style.Success , 
    title: "Rain Toggled" 
  });
}
