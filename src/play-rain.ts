import { toggleSound } from "./audio-logic";
import { showToast , Toast , closeMainWindow } from "@raycast/api";

export default async function Command() {
  toggleSound("rain_base.wav" , "Rain");
  
  await closeMainWindow();
  await showToast({ 
    style: Toast.Style.Success , 
    title: "Rain Toggled" 
  });
}
