# Rain Sounds

Gentle, equalized rain, fire, and ambient background sounds for macOS with a crisp, categorized sound browser, favorites pinning, single-sound playback, and menu bar controls.

## Commands

| Command | Description |
| --- | --- |
| **Select Sound** | Browse, search, filter across 16 focused categories, pin favorites (`⌘F`), and play built-in Rain, Fire, 6 original offline focus/drone soundscapes, plus 89 remote ambient sounds (detail view or icon grid via `⌘L`). Selecting a new sound automatically stops the previous one. |
| **Rain Sounds** | Toggle the built-in rain soundscape (optional distant thunder & heavy rain swells) |
| **Fire Sounds** | Toggle the built-in fireplace soundscape (optional crackles & pops) |
| **Set Volume** | Adjust volume for the playing sound using presets (`10%–100%`), `⌘+` / `⌘-` (`±5%`), or a custom level (`⌘⇧C`) |
| **Stop Sounds** | Immediately stop the currently playing sound |
| **Rain Sounds Status** | Menu bar icon shown while a sound is playing, with volume controls, quick switch (Rain, Fire & favorites), and Stop Sounds |

## Preferences

- **Menu Bar Icon**: Show/hide the menu bar icon while a sound is playing.
- **Layered Effects (Thunder & Crackles)**: Toggle random thunder/heavy rain swells and fire crackles/pops on or off for steady base loops.
- **Default Volume**: Starting volume before you adjust it (`50%` default).

## Audio Equalization

All built-in Rain and Fire audio files are loudness-normalized to a gentle **`-37.5 LUFS`** target so even `100%` stays soft and comfortable, and the `50%` default sits softly in the background. Remote tracks measure their raw LUFS once on first play via `ffmpeg` (`ebur128`, cached in `loudness-lufs.json`) and scale automatically to the same `-37.5 LUFS` target:

- `rain_base.wav`: `-37.7 LUFS` (`-19.5 dBFS` peak)
- `fire_base.wav`: `-37.6 LUFS` (`-18.8 dBFS` peak)
- Accent layers (`rain_heavy`, `rain_thunder_1`, `rain_thunder_2`, `fire_crackle_1`, `fire_crackle_2`): `-40.0 LUFS`
- `fire_pop.wav`: `-52.1 LUFS` (`-19.7 dBFS` peak)

## Credits

- The process-safe macOS audio playback architecture and remote sound catalog are adapted from the MIT-licensed [Moodist Raycast extension](https://github.com/raycast/extensions/tree/f0392f41feaf95bb56fd4b13c4c4ce11f41dcb01/extensions/moodist) by Chandler Van De Water.
- Remote ambient sounds download on first play and cache locally from [Moodist](https://moodist.mvze.net) (by remvze).
