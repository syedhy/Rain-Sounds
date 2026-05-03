import { toggleSound } from "./audio-logic";
import { showToast , Toast , closeMainWindow } from "@raycast/api";

export default async function Command() {
  toggleSound("fire_base.wav" , "Fire");
  
  await closeMainWindow();
  await showToast({ 
    style: Toast.Style.Success , 
    title: "Fire Toggled" 
  });
}
