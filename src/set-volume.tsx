import { Form , ActionPanel , Action , showToast , Toast , closeMainWindow } from "@raycast/api";
import { setVolume , cache } from "./audio-logic";

interface FormValues {
  volumeLevel: string;
}

export default function Command() {
  // Grab the dynamic value to pre-fill the text box
  const currentVol = cache.get("volume") || "100";

  async function handleSubmit(values: FormValues) {
    const level = parseInt(values.volumeLevel , 10);

    if (isNaN(level)) {
      await showToast({ 
        style: Toast.Style.Failure , 
        title: "Invalid Volume" 
      });
      return;
    }

    setVolume(level);
    await closeMainWindow();
    await showToast({ 
      style: Toast.Style.Success , 
      title: `Volume set to ${level}%` 
    });
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Set Volume" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="volumeLevel"
        title="Volume (0-100)"
        defaultValue={currentVol}
      />
    </Form>
  );
}
