// Compresses every JPG/PNG under public/ in place (same file names and formats, because the compiled
// Agency/Innovation sites reference their images by exact name).
//   node scripts/compress-images.mjs            -> compress
//   node scripts/compress-images.mjs --dry-run  -> report only
// Originals remain recoverable from git. A file is replaced only when the result is >= 5% smaller.
import sharp from 'sharp'
import { readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs'
import { join, extname, relative } from 'node:path'

const ROOT = join(process.cwd(), 'public')
const DRY = process.argv.includes('--dry-run')
const MAX = 1600          // longest edge for photos
const LOGO_MAX = 512      // logos are only shown small
sharp.cache(false)

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) yield* walk(p)
    else if (/\.(jpe?g|png)$/i.test(name)) yield p
  }
}

let before = 0, after = 0, changed = 0
for (const file of walk(ROOT)) {
  const input = readFileSync(file)
  const size = input.length
  before += size
  try {
    const meta = await sharp(input).metadata()
    const isLogo = /logo/i.test(file)
    // Full-width page-header backgrounds (public/img/site/hero-*) keep up to 2000px for sharpness.
    const limit = isLogo ? LOGO_MAX : /[\\/]site[\\/]hero-/.test(file) ? 2000 : MAX
    let img = sharp(input, { failOn: 'none' }).rotate()
    if ((meta.width ?? 0) > limit || (meta.height ?? 0) > limit) img = img.resize({ width: limit, height: limit, fit: 'inside', withoutEnlargement: true })
    const ext = extname(file).toLowerCase()
    const out = ext === '.png'
      ? await img.png({ palette: true, quality: 82, effort: 10, compressionLevel: 9, dither: 0.8 }).toBuffer()
      : await img.jpeg({ quality: 78, mozjpeg: true, progressive: true }).toBuffer()
    if (out.length < size * 0.95) {
      if (!DRY) writeFileSync(file, out)
      after += out.length; changed++
      console.log(`${(size / 1024).toFixed(0).padStart(6)} KB -> ${(out.length / 1024).toFixed(0).padStart(5)} KB  ${relative(ROOT, file)}`)
    } else after += size
  } catch (e) {
    after += size
    console.warn('skipped', relative(ROOT, file), e.message)
  }
}
console.log(`\n${DRY ? '[dry run] ' : ''}${changed} files compressed: ${(before / 1048576).toFixed(1)} MB -> ${(after / 1048576).toFixed(1)} MB (${(100 - (after / before) * 100).toFixed(0)}% smaller)`)
