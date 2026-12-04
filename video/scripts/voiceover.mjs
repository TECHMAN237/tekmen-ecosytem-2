// Generates the voice-over with Google Gemini TTS: one WAV per caption cue (public/vo/cue-01.wav…),
// placed at the cue's start time by src/Story.tsx, then re-render with `npm run render`.
//   GEMINI_API_KEY=... npm run voiceover            (PowerShell: $env:GEMINI_API_KEY="..."; npm run voiceover)
// Model/voice per ai.google.dev/gemini-api/docs/speech-generation (checked 2026-12-04). Not tested without a key.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

const TTS_MODEL = 'gemini-3.8-flash-tts'
const VOICE = process.env.TTS_VOICE ?? 'Orus' // "Firm" voice; alternatives: Charon (informative), Sulafat (warm), Algenib (gravelly)
const STYLE = 'deep, confident and warm documentary narrator; calm pace, inspiring, cinematic'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
if (!process.env.GEMINI_API_KEY) { console.error('Set GEMINI_API_KEY first (Google AI Studio key).'); process.exit(1) }
const req = createRequire(join(root, '..', 'package.json')) // @google/genai is installed in the website project
const { GoogleGenAI } = req('@google/genai')
const esbuild = createRequire(join(root, 'package.json'))('esbuild')
const { code } = await esbuild.transform(readFileSync(join(root, 'src', 'timeline.ts'), 'utf8'), { loader: 'ts', format: 'esm' })
mkdirSync(join(root, 'out'), { recursive: true }); writeFileSync(join(root, 'out', 'timeline.mjs'), code)
const { captions } = await import(pathToFileURL(join(root, 'out', 'timeline.mjs')).href)

const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { apiVersion: 'v1beta' } })
mkdirSync(join(root, 'public', 'vo'), { recursive: true })
for (const [i, c] of captions.entries()) {
  const interaction = await client.interactions.create({
    model: TTS_MODEL,
    input: [{ type: 'user_input', content: [{ type: 'text', text: c.en, annotations: [{ type: 'speech_metadata', style: STYLE }] }] }],
    response_format: { type: 'audio' },
    generation_config: { speech_config: [{ voice: VOICE }] },
  })
  const data = interaction.output_audio?.data
  if (!data) throw new Error(`No audio returned for cue ${i + 1}`)
  const file = join(root, 'public', 'vo', `cue-${String(i + 1).padStart(2, '0')}.wav`)
  writeFileSync(file, Buffer.from(data, 'base64'))
  console.log(`cue ${i + 1}/${captions.length} (${(c.end - c.start).toFixed(1)} s slot): ${c.en}`)
}
console.log('Voice-over ready. Check that each line fits its slot, then: npm run render')
