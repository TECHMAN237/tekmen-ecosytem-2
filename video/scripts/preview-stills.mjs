// Renders a handful of still frames (one bundle) to check the look before a full render.
//   node scripts/preview-stills.mjs 100 330 650 ...   → out/still-<frame>.png
import { bundle } from '@remotion/bundler'
import { renderStill, selectComposition } from '@remotion/renderer'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdirSync } from 'node:fs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const frames = process.argv.slice(2).map(Number).filter(n => Number.isFinite(n))
mkdirSync(join(root, 'out'), { recursive: true })
const serveUrl = await bundle({ entryPoint: join(root, 'src', 'index.ts'), publicDir: join(root, 'public') })
const composition = await selectComposition({ serveUrl, id: 'TekmenStory' })
for (const frame of frames) {
  const output = join(root, 'out', `still-${frame}.png`)
  await renderStill({ composition, serveUrl, output, frame, scale: 0.5 })
  console.log('rendered', output)
}
