# Kelab Movie demo video

[![Watch the Kelab Movie demo video](../docs/images/thumbnail.png)](../KelabDemo.mp4)

The 42-second Kelab Movie promo ([KelabDemo.mp4](../KelabDemo.mp4)), built with [Remotion](https://www.remotion.dev). 1920×1080 at 30 fps. Made for my solo entry in the IlmuCode Hackathon 🎬 Check the [main README](../README.md) for the story behind the app!

## Scenes

Each scene is also its own composition in the Studio (under **Scenes**), so you can preview or render one by itself.

| Composition | What it shows |
| --- | --- |
| `LogoIn` | Logo intro |
| `SwipeTogether` | Swiping and getting a match |
| `SwipeWithFamily` | "Don't know what to watch with family tonight?" |
| `Profile` | Profile with top 4 films and movie twin |
| `ShareCard` | Shareable profile card with QR code |
| `Movies100K` | Search, log and review 100K+ movies |
| `UrlEndCard` | kelabmovie.web.app end card |

The full video is the `KelabDemo` composition. Code: `src/scenes.tsx` (scenes), `src/KelabDemo.tsx` (sequence and transitions), `src/Soundtrack.tsx`, `src/devices.tsx` (phone and laptop frames).

## Commands

```bash
npm i --loglevel=error
npm run dev                                         # open Remotion Studio
npx remotion render KelabDemo out/KelabDemo.mp4     # render the full video
npm run record                                      # re-record app screencast frames (scripts/record.mjs)
```

`out/` is git-ignored; copy a finished render to the repo root as `KelabDemo.mp4` to update the video linked from the main README.

Some companies need a Remotion license. [Read the terms](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md).
