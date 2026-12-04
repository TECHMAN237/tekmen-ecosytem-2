// Downloads the footage + music listed in media.json, trims/compresses each clip to 1280x720 (no audio)
// with Remotion's bundled ffmpeg, and writes CREDITS.md. Re-runnable: existing files are kept.
//   npm run media
import { readFileSync, writeFileSync, mkdirSync, existsSync, createWriteStream, statSync, unlinkSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const media = JSON.parse(readFileSync(join(root, 'media.json'), 'utf8'))
const out = join(root, 'public', 'footage'); mkdirSync(out, { recursive: true })
const tmp = join(root, '.cache'); mkdirSync(tmp, { recursive: true })
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' }

async function pexelsUrl(id) {
  // The public download endpoint redirects to the original file; derive an HD rendition from its name.
  const r = await fetch(`https://www.pexels.com/download/video/${id}/`, { headers: UA, redirect: 'manual' })
  const loc = r.headers.get('location') ?? ''
  const m = loc.match(/\/(\d+)-(?:uhd|hd|sd)_(\d+)_(\d+)_(\d+)fps\.mp4/)
  if (!m) { if (/^https?:\/\//.test(loc)) return loc; throw new Error(`pexels ${id}: no redirect (${r.status})`) } // unusual file name: use the original
  const [, , w, h, fps] = m.map(Number)
  const ar = w / h
  for (const H of [720, 1080]) for (const W of [Math.round(H * ar / 2) * 2, Math.round(H * ar)]) {
    const url = `https://videos.pexels.com/video-files/${id}/${id}-hd_${W}_${H}_${fps}fps.mp4`
    const h2 = await fetch(url, { method: 'HEAD', headers: UA }); if (h2.ok) return url
  }
  return loc // fall back to the original file
}
async function pexelsCredit(id) {
  try {
    const html = await (await fetch(`https://www.pexels.com/video/${id}/`, { headers: UA })).text()
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1]?.replace(/\s*[·|].*$/, '').trim()
    const author = html.match(/"author"\s*:\s*\{[^}]*"name"\s*:\s*"([^"]+)"/)?.[1] ?? html.match(/Video by ([^<"]+)/)?.[1]?.trim()
    return { title: title && !/just a moment|attention required/i.test(title) ? title : null, author: author ?? null }
  } catch { return { title: null, author: null } }
}
async function download(url, file) {
  const r = await fetch(url, { headers: UA }); if (!r.ok) throw new Error(`${r.status} ${url}`)
  await pipeline(Readable.fromWeb(r.body), createWriteStream(file))
}
// Remotion's bundled ffmpeg, called directly (no shell: no quoting problems on Windows).
const ffmpegBin = join(root, 'node_modules', '@remotion', process.platform === 'win32' ? 'compositor-win32-x64-msvc' : process.platform === 'darwin' ? (process.arch === 'arm64' ? 'compositor-darwin-arm64' : 'compositor-darwin-x64') : 'compositor-linux-x64-gnu', process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg')
const ffmpeg = args => spawnSync(ffmpegBin, args, { cwd: root, stdio: 'pipe', encoding: 'utf8' })

const credits = []
for (const c of media.clips) {
  const dst = join(out, `${c.key}.mp4`)
  let url = c.source === 'mixkit' ? `https://assets.mixkit.co/videos/${c.id}/${c.id}-720.mp4` : await pexelsUrl(c.id)
  const page = c.source === 'mixkit' ? `https://mixkit.co/free-stock-video/${c.id}/` : `https://www.pexels.com/video/${c.id}/`
  const meta = c.source === 'pexels' ? await pexelsCredit(c.id) : { title: null, author: null }
  if (!existsSync(dst)) {
    const raw = join(tmp, `${c.key}-raw.mp4`)
    await download(url, raw)
    const r = ffmpeg(['-y', '-ss', String(c.start), '-i', raw, '-t', String(c.duration), '-vf', 'scale=1280:-2', '-r', '30', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-pix_fmt', 'yuv420p', dst])
    if (r.status !== 0 || !existsSync(dst)) throw new Error(`ffmpeg failed for ${c.key}: ${(r.stderr || '').slice(-600)}`)
    unlinkSync(raw)
  }
  const still = join(out, `${c.key}.jpg`) // poster frame: lets scenes swap a clip for a still image (less memory)
  if (!existsSync(still)) ffmpeg(['-y', '-ss', '2', '-i', dst, '-frames:v', '1', '-q:v', '3', still])
  console.log(`${c.key.padEnd(14)} ${(statSync(dst).size / 1024).toFixed(0).padStart(6)} KB  ${url}`)
  credits.push({ ...c, url, page, ...meta })
}
const m = media.music, musicFile = join(root, 'public', 'music.mp3')
if (!existsSync(musicFile)) await download(m.url, musicFile)
console.log(`music          ${(statSync(musicFile).size / 1024).toFixed(0).padStart(6)} KB  ${m.url}`)

const lic = { pexels: ['Pexels License', 'https://www.pexels.com/license/'], mixkit: ['Mixkit Stock Video Free License', 'https://mixkit.co/license/#videoFree'] }
writeFileSync(join(root, 'CREDITS.md'), [
  '# Credits: "The Story of TEKMEN Revolution"', '',
  'All third-party media is royalty-free and was downloaded (not hot-linked), trimmed and compressed for this video.',
  'Footage is graded with a deep-navy overlay and a blue → violet tint to match the TEKMEN identity.', '',
  '## Footage', '', '| # | Used for | Source | Author | License |', '|---|---|---|---|---|',
  ...credits.map((c, i) => `| ${i + 1} | ${c.scene} | [${c.title ?? `${c.source === 'pexels' ? 'Pexels' : 'Mixkit'} video ${c.id}`}](${c.page}) | ${c.author ?? 'To confirm on the source page (Pexels/Mixkit block automated reading)'} | [${lic[c.source][0]}](${lic[c.source][1]}) |`),
  '', '## Music', '', `- "${m.title}" by ${m.artist} (${m.genre}). Source: [Mixkit](${m.page}), file ${m.url}. License: [${m.license}](${m.licenseUrl}).`,
  '', '## Other assets', '',
  '- Photo of Zali Steeve (founder & CEO): TEKMEN Revolution (same photo as on the website). The developer footage in the opening is a stock actor used as ambience.',
  '- TEKMEN Revolution logo and project screenshots (RAYDAR, XENA AI, REZHO, Lingora AI, UB Campus Hub): TEKMEN Revolution / project owners.',
  '- Font: Manrope (SIL Open Font License), loaded with @remotion/google-fonts.',
  '- Africa outline: simplified hand-drawn polygon (no third-party map data).',
  '- Voice-over: not recorded yet. The script and captions are in src/timeline.ts; see README.md to generate it with Gemini TTS.', '',
].join('\n'))
console.log('CREDITS.md written')
