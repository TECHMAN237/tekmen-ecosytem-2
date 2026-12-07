# The Story of TEKMEN Revolution (narrated motion design video, English + French)

Built with **[Remotion](https://www.remotion.dev/)** (React → MP4/WebM), kept in this folder so it never touches the
website build (`/video` is excluded from Vercel by `.vercelignore` and from the site's TypeScript config).

| File | Role |
|---|---|
| `src/timeline.ts` | Single source of truth: the voice-over script (EN + FR), and every time in the film computed from it |
| `src/vo-durations.generated.ts` | Measured length of each recorded line (written by `npm run voiceover`) |
| `src/Story.tsx` | The six scenes: Origin · Many · Ecosystem · Pillars · Projects · Join |
| `src/components.tsx` | Backdrop (with real landscapes), lightly graded footage, glass/HUD frames, kinetic type, node network |
| `media.json` | Footage + stills + music sources (Pexels / Mixkit, royalty-free; one website image) |
| `CREDITS.md` | Every clip, author (to confirm), license; music; other assets |

## Render

```bash
cd video
npm install
npm run media       # footage → public/footage (git-ignored), music, website stills, CREDITS.md, real clip lengths
npm run voiceover   # English + French narration (Gemini TTS) → public/vo/en|fr, then measures every line
npm run render      # picture once + one soundtrack per language → MP4 + WebM per language, poster, captions, chapters
npm run studio      # optional: live preview in the browser
```

Outputs published to the website (`public/video/`):

| File | Content |
|---|---|
| `tekmen-story.mp4` / `.webm` | English narration (the default in the player) |
| `tekmen-story.fr.mp4` / `.fr.webm` | French narration, same picture |
| `tekmen-story.en.vtt` / `.fr.vtt` | Captions, each timed on its own recording |
| `tekmen-story.chapters.vtt`, `tekmen-story-poster.webp` | Chapters, poster |

`npm run render` also writes `../src/data/story-video.generated.ts` (duration, chapters, end card): the website player
(`src/components/StoryVideo.tsx`) reads it, so it never drifts from the video. The player has a **Voice EN | FR**
switch (English by default, key `L`): it swaps to the other file at the same position; captions follow the voice.

Files are encoded in **limited-range BT.709** (`--color-space=bt709`, checked at the end of the render): Remotion 4's
default full-range output made Chrome fail to decode the WebM. The player also falls back to the MP4 by itself if a
format cannot be decoded. Rendering uses `--concurrency=1` to fit in ~2 GB of free RAM (roughly 45 min per minute of
film): the picture is rendered once in 6 segments, each in a fresh browser (a failed segment is retried twice), then
joined with each language's soundtrack without re-encoding. Options for `node scripts/render.mjs`: `--resume` (keep
finished segments after an interruption), `--segments=N`, `--langs=en` (one language), `--audio-only` (new narration,
same picture: only the soundtracks are redone), `--skip-webm`, `--only-vtt`.
The Manrope font is a local file (`public/fonts`), so a render needs no network.

## Voice-over (the narration drives the timing)

`npm run voiceover` reads `GEMINI_API_KEY` from the environment or from the website's `.env.local` (never committed),
records each line of `CUES` (src/timeline.ts) in English and in French with Google Gemini TTS (model
`gemini-3.8-flash-tts`, voice `Sulafat`, warm), trims silence, levels the lines and writes their lengths to
`src/vo-durations.generated.ts`. Each line gets the slot of its longer language, so one picture serves both.
Scenes, on-screen moments, captions and chapters all follow, so after editing the script:
`npm run voiceover -- --force --cues=3` (redo some lines), then `npm run render`.
Other options: `--only=fr`, `--measure` (no API call), `--estimate` (rough timing without a key, for the studio).
A new recording is a new take: the voice will not be word for word identical.

**What was used for the published version (December 2026):** `npm run voiceover -- --batch --model=gemini-3.8-flash-lite-tts`.
`--batch` records each language in ONE request (a continuous storytelling performance; the free tier allows only
about 10 TTS requests per day per model), cuts the take into lines where the speech time of each piece matches its
text, then has `gemini-3.5-flash-lite` transcribe every line to check it and judge the accent (native American English
and native French were confirmed). `--reuse-take` re-cuts the saved take (`out/vo-take-<lang>.wav`) without recording.
`--engine=windows` uses the voices built into Windows (no key, robotic: fallback only).

## Rules for the content (docs/tekmen)

- Branch names in full wherever there is room: **TEKMEN Innovation Solutions**, **TEKMEN Revolution Agency**,
  **TEKMEN Revolution Team**, **TEKMEN Revolution Community** (short forms only in tight spots such as the orbit chips).
- People shown for TEKMEN (team, community, talents) are **Black, background included**: check a clip over its whole
  length, not only its thumbnail, before adding it to `media.json`.
- Not only blue: keep natural colours and skin tones; the brand blue → violet is a light grade and an accent. Real
  landscapes (near Buea, Cameroon; sunrise) sit behind the motion graphics.

## License note

Remotion is free for individuals and companies of up to 3 people; larger companies need a Remotion company license.
