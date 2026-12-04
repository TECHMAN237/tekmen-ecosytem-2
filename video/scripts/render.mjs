// Renders "The Story of TEKMEN Revolution" and publishes it to the website (../public/video):
//   tekmen-story.mp4 (H.264) · tekmen-story.webm (VP9) · tekmen-story-poster.webp
//   tekmen-story.en.vtt · tekmen-story.fr.vtt · tekmen-story.chapters.vtt
// Usage: npm run media (once) → npm run render   [--skip-webm] [--only-vtt]
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, writeFileSync, statSync, existsSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const site = join(root, '..')
const outDir = join(root, 'out'); mkdirSync(outDir, { recursive: true })
const pub = join(site, 'public', 'video'); mkdirSync(pub, { recursive: true })
const args = process.argv.slice(2)
// the local Remotion CLI (not npx: avoids npm cache traffic)
const remotion = join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'remotion.cmd' : 'remotion')
const run = (cmd, a) => { console.log(`\n> ${cmd} ${a.join(' ')}`); const r = spawnSync(cmd, a, { cwd: root, shell: true, stdio: 'inherit' }); if (r.status !== 0) throw new Error(`${cmd} failed (${r.status})`) }

// 1. site assets used by the video (kept in sync with the website)
mkdirSync(join(root, 'public', 'projects'), { recursive: true })
copyFileSync(join(site, 'public', 'img', 'logo.png'), join(root, 'public', 'logo.png'))
copyFileSync(join(site, 'public', 'img', 'techman.jpg'), join(root, 'public', 'founder.jpg')) // Zali Steeve's real photo
for (const f of ['raydar.webp', 'xena-ai-site.webp', 'lingora-ai.webp', 'rezho.webp']) copyFileSync(join(site, 'public', 'img', 'projects', f), join(root, 'public', 'projects', f))
copyFileSync(join(site, 'public', 'img', 'ub-campus-hub.webp'), join(root, 'public', 'projects', 'ub-campus-hub.webp'))

// 2. captions + chapters (WebVTT) from src/timeline.ts
const esbuild = createRequire(join(root, 'package.json'))('esbuild')
const { code } = await esbuild.transform(await (await import('node:fs/promises')).readFile(join(root, 'src', 'timeline.ts'), 'utf8'), { loader: 'ts', format: 'esm' })
const tlFile = join(outDir, 'timeline.mjs'); writeFileSync(tlFile, code)
const tl = await import(pathToFileURL(tlFile).href)
const ts = sec => { const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = (sec % 60).toFixed(3).padStart(6, '0'); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${s}` }
const vtt = cues => 'WEBVTT\n\n' + cues.map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${c.text}\n`).join('\n')
writeFileSync(join(pub, 'tekmen-story.en.vtt'), vtt(tl.captions.map(c => ({ ...c, text: c.en }))))
writeFileSync(join(pub, 'tekmen-story.fr.vtt'), vtt(tl.captions.map(c => ({ ...c, text: c.fr }))))
writeFileSync(join(pub, 'tekmen-story.chapters.vtt'), vtt(tl.chapters.map(c => ({ ...c, text: c.title }))))
console.log('captions + chapters written')
if (args.includes('--only-vtt')) process.exit(0)

// 3. video (≤ 15 MB target: ~1.6 Mb/s video + 128 kb/s audio for 60 s)
const missing = (JSON.parse((await import('node:fs')).readFileSync(join(root, 'media.json'), 'utf8')).clips).filter(c => !existsSync(join(root, 'public', 'footage', `${c.key}.mp4`)))
if (missing.length || !existsSync(join(root, 'public', 'music.mp3'))) throw new Error('Footage or music missing: run `npm run media` first.')
// --color-space=bt709: standard limited-range BT.709 video. Remotion 4's default is full-range ("pc") yuvj420p,
// which Chrome's VP9 decoder rejects ("PIPELINE_ERROR_DECODE") once transcoded to WebM.
// Memory: the picture is rendered in segments (--segments=N, default 4), each in a fresh browser, because a single
// long render keeps growing in memory and fails on machines with little free RAM. The soundtrack is rendered once
// (audio only, no screenshots), then everything is joined without re-encoding. --resume keeps finished segments.
const ffmpegBin = join(root, 'node_modules', '@remotion', process.platform === 'win32' ? 'compositor-win32-x64-msvc' : 'compositor-linux-x64-gnu', process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg')
const SEGMENTS = Math.max(1, Number(args.find(a => a.startsWith('--segments='))?.split('=')[1] ?? 4))
const TOTAL = tl.DURATION * tl.FPS
const common = ['--color-space=bt709', '--concurrency=1', '--offthreadvideo-cache-size-in-bytes=134217728', '--log=error']
const parts = []
for (let i = 0; i < SEGMENTS; i++) {
  const a = Math.floor((i * TOTAL) / SEGMENTS), b = Math.floor(((i + 1) * TOTAL) / SEGMENTS) - 1
  const part = `part-${i + 1}-of-${SEGMENTS}.mp4`
  if (!(args.includes('--resume') && existsSync(join(outDir, part)))) {
    console.log(`\nsegment ${i + 1}/${SEGMENTS}: frames ${a}-${b}`)
    // transient failures (e.g. "connect EACCES 127.0.0.1:<port>" talking to the browser) get two retries
    for (let attempt = 1; ; attempt++) {
      try { run(JSON.stringify(remotion), ['render', 'src/index.ts', 'TekmenStory', `out/${part}`, '--codec=h264', '--muted', '--video-bitrate=1600k', `--frames=${a}-${b}`, ...common]); break }
      catch (e) { if (attempt >= 3) throw e; console.log(`segment ${i + 1} failed (attempt ${attempt}/3), retrying…`) }
    }
  }
  parts.push(part)
}
// --audio-from=<file.mp4>: reuse the soundtrack of an earlier render (copied, not re-encoded) when only visuals changed
const audioFrom = args.find(a => a.startsWith('--audio-from='))?.slice('--audio-from='.length)
if (audioFrom) {
  const r = spawnSync(ffmpegBin, ['-y', '-v', 'error', '-i', audioFrom, '-vn', '-c:a', 'copy', join(outDir, 'soundtrack.aac')], { stdio: 'inherit' })
  if (r.status !== 0) throw new Error(`could not take the soundtrack from ${audioFrom}`)
  console.log(`soundtrack reused from ${audioFrom}`)
} else run(JSON.stringify(remotion), ['render', 'src/index.ts', 'TekmenStory', 'out/soundtrack.aac', '--codec=aac', '--audio-bitrate=128k', '--concurrency=1', '--log=error'])
writeFileSync(join(outDir, 'parts.txt'), parts.map(p => `file '${p}'`).join('\n') + '\n')
{
  const r = spawnSync(ffmpegBin, ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(outDir, 'parts.txt'), '-i', join(outDir, 'soundtrack.aac'), '-map', '0:v', '-map', '1:a', '-c', 'copy', '-shortest', '-movflags', '+faststart', join(outDir, 'tekmen-story.mp4')], { stdio: 'inherit' })
  if (r.status !== 0) throw new Error('joining the segments failed')
  console.log('segments + soundtrack joined → out/tekmen-story.mp4')
}
// WebM: transcode the finished MP4 with Remotion's bundled ffmpeg (VP9 + Opus) instead of rendering twice,
// forcing limited range + BT.709 tags (see above).
if (!args.includes('--skip-webm')) { const r = spawnSync(ffmpegBin, ['-y', '-i', join(outDir, 'tekmen-story.mp4'), '-vf', 'scale=out_range=tv', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libvpx-vp9', '-b:v', '1300k', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '4', '-c:a', 'libopus', '-b:a', '112k', join(outDir, 'tekmen-story.webm')], { stdio: 'inherit' }); if (r.status !== 0) throw new Error('WebM transcode failed') }
// both files must be limited range, or browsers may refuse to decode them
const ffprobeBin = ffmpegBin.replace(/ffmpeg(\.exe)?$/, 'ffprobe$1')
for (const f of ['tekmen-story.mp4', 'tekmen-story.webm']) {
  if (!existsSync(join(outDir, f))) continue
  const p = spawnSync(ffprobeBin, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=pix_fmt,color_range', '-of', 'csv=p=0', join(outDir, f)], { encoding: 'utf8' })
  console.log(`${f}: ${p.stdout.trim()}`)
  if (/yuvj|pc/.test(p.stdout)) throw new Error(`${f} is full range (${p.stdout.trim()}): browsers may fail to decode it`)
}
run(JSON.stringify(remotion), ['still', 'src/index.ts', 'TekmenStory', 'out/poster.png', '--frame=645'])

// 4. publish to the website
const sharp = createRequire(join(site, 'package.json'))('sharp')
await sharp(join(outDir, 'poster.png')).resize({ width: 1600 }).webp({ quality: 80 }).toFile(join(pub, 'tekmen-story-poster.webp'))
for (const f of ['tekmen-story.mp4', 'tekmen-story.webm']) if (existsSync(join(outDir, f))) copyFileSync(join(outDir, f), join(pub, f))
for (const f of readdirSync(pub)) console.log(`${f.padEnd(32)} ${(statSync(join(pub, f)).size / 1024 / 1024).toFixed(2)} MB`)
