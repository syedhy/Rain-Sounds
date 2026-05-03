import { setVolume } from "./audio-logic";
import { showToast, Toast, closeMainWindow } from "@raycast/api";

interface CommandArguments {
  level: string;
}

export default async function Command(props: { arguments: CommandArguments }) {
  const level = parseInt(props.arguments.level, 10);

  // Validate that the input is a number
  if (isNaN(level)) {
    await showToast({ 
      style: Toast.Style.Failure, 
      title: "Invalid Volume", 
      message: "Please enter a number between 0-100" 
    });
    return;
  }

  // Apply the volume change
  setVolume(level);
  
  // Close the window after hitting Enter
  await closeMainWindow();
  
  await showToast({ 
    style: Toast.Style.Success, 
    title: `Volume set to ${level}%` 
  });
}
