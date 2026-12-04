# The Story of TEKMEN Revolution (≤ 60 s motion design video)

Built with **[Remotion](https://www.remotion.dev/)** (React → MP4/WebM), kept in this folder so it never touches the
website build (`/video` is excluded from Vercel by `.vercelignore` and from the site's TypeScript config).

| File | Role |
|---|---|
| `src/timeline.ts` | Single source of truth: scene timing, voice-over script, EN/FR captions, chapters, projects |
| `src/Story.tsx` | The six scenes: Origin · Many · Ecosystem · Pillars · Projects · Join |
| `src/components.tsx` | Brand backdrop, graded footage, glass/HUD frames, code stream, kinetic type, node network |
| `media.json` | Footage + music sources (Pexels / Mixkit, royalty-free) |
| `CREDITS.md` | Every clip, author (to confirm), license; music; other assets |

## Render

```bash
cd video
npm install
npm run media      # downloads + trims footage to public/footage (git-ignored), music, writes CREDITS.md
npm run render     # MP4 + WebM + poster + WebVTT captions/chapters → ../public/video/
npm run studio     # optional: live preview in the browser
```

Outputs published to the website (`public/video/`): `tekmen-story.mp4` (H.264, 1920×1080), `tekmen-story.webm` (VP9),
`tekmen-story-poster.webp`, `tekmen-story.en.vtt`, `tekmen-story.fr.vtt`, `tekmen-story.chapters.vtt`.
Both files are encoded in **limited-range BT.709** (`--color-space=bt709`, checked at the end of `npm run render`):
Remotion 4's default full-range output made Chrome fail to decode the WebM. The player also falls back to the MP4
by itself if a format cannot be decoded on a device. Rendering uses `--concurrency=1` to fit in ~2 GB of free RAM
(≈ 45 min for 60 s): the picture is rendered in 4 segments, each in a fresh browser (a failed segment is retried
twice), then joined with the soundtrack without re-encoding. Useful options for `node scripts/render.mjs`:
`--resume` (keep finished segments after an interruption), `--segments=N`,
`--audio-from=<earlier render.mp4>` (reuse its soundtrack when only visuals changed), `--skip-webm`, `--only-vtt`.

The website player (`src/components/StoryVideo.tsx`) adds chapter buttons and end-card calls to action
("Join the Community", "Discover our pillars"); keep its `CHAPTERS` / `END_CARD_AT` in sync with `src/timeline.ts`.

## Voice-over

Not recorded yet: the video currently carries the story through kinetic typography, captions and music.
To add a narrator with Google Gemini TTS (recommended, same Google account as the chatbot):

```powershell
$env:GEMINI_API_KEY = "your key"; npm run voiceover   # writes public/vo/cue-01.wav … (one per caption)
npm run render                                         # the music ducks automatically when a voice-over exists
```

Voice: `Orus` by default (firm); try `Charon`, `Sulafat` (warm) or `Algenib` with `TTS_VOICE=...`.
Alternative services: ElevenLabs (very natural, paid), Microsoft Azure Neural TTS.
Check each generated line fits its caption slot (see `captions` in `src/timeline.ts`); shorten the text or widen the slot if not.

## License note

Remotion is free for individuals and companies of up to 3 people; larger companies need a Remotion company license.
