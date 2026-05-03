import { toggleSound } from "./audio-logic";
import { showToast, Toast, closeMainWindow } from "@raycast/api";

export default async function Command() {
  // Toggle the fire sound logic
  toggleSound("fire.wav", "Fire");
  
  // Close the Raycast window immediately
  await closeMainWindow();
  
  // Provide visual confirmation
  await showToast({ 
    style: Toast.Style.Success, 
    title: "Fire Toggled" 
  });
}
