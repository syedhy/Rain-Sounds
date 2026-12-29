# Rain Sounds

Equalized rain, fire, and ambient background sounds for macOS with an emoji-first sound browser, favorites pinning, mixer, and menu bar controls.

## Commands

| Command | Description |
| --- | --- |
| **Select Sound** | Browse, search, filter, pin favorites (`⌘F`), and mix built-in Rain & Fire plus 89 ambient sounds (detail view or emoji card grid via `⌘L`) |
| **Rain Sounds** | Toggle the built-in rain soundscape (optional distant thunder & heavy rain swells) |
| **Fire Sounds** | Toggle the built-in fireplace soundscape (optional crackles & pops) |
| **Set Volume** | Adjust master volume or individual playing sound volumes (presets, `⌘-`/`⌘=` 5% steps, or custom value) |
| **Volume Up** | Increase master volume by 10% (great for global hotkeys) |
| **Volume Down** | Decrease master volume by 10% (great for global hotkeys) |
| **Stop Sounds** | Immediately stop all active background sounds and clear the mix |
| **Rain Sounds Status** | Menu bar icon shown while sounds are playing, with quick volume, Rain/Fire/favorites toggle, and stop controls |

## Preferences

- **Menu Bar Icon**: Show/hide the menu bar icon while sounds are playing.
- **Show Sound Count in Menu Bar**: Show the number of active sounds next to the icon.
- **Layered Effects (Thunder & Crackles)**: Toggle random thunder/heavy rain swells and fire crackles/pops on or off for steady base loops.
- **Default Volume**: Initial volume for newly started sounds.

## Audio Equalization

All built-in Rain and Fire audio files are loudness-normalized to a comfortable `-26.0 LUFS` target (matching the balanced level of remote tracks), and downloaded sounds are measured automatically on first play via `ffmpeg` (`ebur128`) and scaled to the same target (cached in `loudness.json`):

- `rain_base.wav`: `-25.9 LUFS` (`-7.5 dBFS` peak)
- `fire_base.wav`: `-25.9 LUFS` (`-6.9 dBFS` peak)
- Accent layers (`rain_heavy`, `rain_thunder_1`, `rain_thunder_2`, `fire_crackle_1`, `fire_crackle_2`): `-28.0 LUFS`
- `fire_pop.wav`: `-40.4 LUFS` (`-8.0 dBFS` peak)

## Credits

- The process-safe macOS audio playback architecture and remote sound catalog are adapted from the MIT-licensed [Moodist Raycast extension](https://github.com/raycast/extensions/tree/f0392f41feaf95bb56fd4b13c4c4ce11f41dcb01/extensions/moodist) by Chandler Van De Water.
- Remote ambient sounds download on first play and cache locally from [Moodist](https://moodist.mvze.net) (by remvze).
