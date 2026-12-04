// Converts the site's photos to WebP (smaller than JPEG at the same quality).
//   node scripts/to-webp.mjs public/img/site public/img/projects [--delete-originals]
// • hero-*  : full 2000px + a 1280px version for phones/tablets (used through srcset)
// • others  : one WebP at the original size (cards are already sized for 2x displays)
// Originals are only deleted with --delete-originals (files that were never committed).
import sharp from 'sharp'
import { readdirSync, statSync, unlinkSync } from 'node:fs'
import { join, extname, basename } from 'node:path'

const args = process.argv.slice(2)
const del = args.includes('--delete-originals')
const dirs = args.filter(a => !a.startsWith('--'))
let before = 0, after = 0
for (const dir of dirs) {
  for (const f of readdirSync(dir)) {
    const ext = extname(f).toLowerCase()
    if (!['.jpg', '.jpeg', '.png'].includes(ext)) continue
    const src = join(dir, f), name = basename(f, ext)
    const size = statSync(src).size; before += size
    const img = sharp(src).rotate()
    const out = join(dir, `${name}.webp`)
    const r = await img.clone().webp({ quality: 78, effort: 5, alphaQuality: 90 }).toFile(out)
    after += r.size
    let extra = ''
    if (name.startsWith('hero-') && r.width > 1280) {
      const s = await img.clone().resize({ width: 1280 }).webp({ quality: 74, effort: 5 }).toFile(join(dir, `${name}-1280.webp`))
      extra = ` + 1280w ${Math.round(s.size / 1024)}KB`
    }
    console.log(`${src}  ${Math.round(size / 1024)}KB -> ${Math.round(r.size / 1024)}KB${extra}`)
    if (del) unlinkSync(src)
  }
}
console.log(`total ${Math.round(before / 1024)}KB -> ${Math.round(after / 1024)}KB (full-size WebP only)`)
