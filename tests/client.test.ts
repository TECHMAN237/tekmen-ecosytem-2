import { describe, it, expect } from 'vitest'
import { slugify, validateDraft, emptyDraft, isValidHttpUrl, normalizeUrlInput } from '../src/admin/api'
import { coverOf, embedUrl, safeHref, fallbackProjects, videoInfo } from '../src/lib/portfolio'
import { addToGallery } from '../src/admin/editor/MediaManager'

const media = (id: string, kind: 'image' | 'video' = 'image') => ({ id, kind, source: 'upload' as const, bucket: 'b', storage_path: id, url: `https://cdn/${id}`, file_name: id, mime_type: null, size_bytes: 1, width: 1, height: 1, alt_text: null, created_at: '' })

describe('slugify', () => {
  it('handles accents, symbols and spacing', () => {
    expect(slugify('Fako Land & Property')).toBe('fako-land-and-property')
    expect(slugify('  Événement Été 2025!! ')).toBe('evenement-ete-2025')
    expect(slugify('***')).toBe('project')
  })
})

describe('draft validation', () => {
  const d = { ...emptyDraft('div-1'), title: 'App' }
  it('requires a title and division', () => {
    expect(validateDraft(emptyDraft(''), false)).toEqual(expect.arrayContaining(['Add a title.', 'Choose a branch.']))
  })
  it('asks each content type only for what it needs to publish', () => {
    const visual = { ...emptyDraft('agency', 'visual'), title: 'Flyer' }
    expect(validateDraft(visual, true)).toEqual(['Add the image of this visual before publishing.']) // no description required
    expect(validateDraft({ ...visual, cover_image_url: '/img/a.jpg' }, true)).toEqual([])
    const video = { ...emptyDraft('agency', 'video'), title: 'Promo' }
    expect(validateDraft(video, true)[0]).toMatch(/video link/)
    expect(validateDraft({ ...video, video_url: 'https://youtu.be/abc123' }, true)).toEqual([])
    const comp = { ...emptyDraft('team', 'competition'), title: 'Hackathon', short_description: 'We pitched.' }
    expect(validateDraft(comp, true)[0]).toMatch(/exact result/)
    expect(validateDraft({ ...comp, result: 'finalist' }, true)).toEqual([])
  })
  it('allows saving a draft with only title + division', () => { expect(validateDraft(d, false)).toEqual([]) })
  it('requires a short description to publish', () => { expect(validateDraft(d, true)[0]).toMatch(/short description/) })
  it('rejects non-http links', () => { expect(validateDraft({ ...d, website_url: 'javascript:alert(1)' }, false)[0]).toMatch(/Website URL/) })
  it('normalises bare domains', () => { expect(normalizeUrlInput('tekmen.cm')).toBe('https://tekmen.cm'); expect(isValidHttpUrl('https://tekmen.cm')).toBe(true) })
})

describe('gallery & cover', () => {
  it('first uploaded image becomes the cover; videos never do', () => {
    let d = addToGallery(emptyDraft('x'), [media('v1', 'video')])
    expect(d.cover_media_id).toBeNull()
    d = addToGallery(d, [media('i1'), media('i2')])
    expect(d.cover_media_id).toBe('i1'); expect(d.gallery.map(g => g.id)).toEqual(['v1', 'i1', 'i2'])
  })
  it('does not duplicate media or override an existing legacy cover', () => {
    const d = addToGallery({ ...emptyDraft('x'), cover_image_url: '/img/a.jpg' }, [media('i1'), media('i1')])
    expect(d.gallery).toHaveLength(1); expect(d.cover_media_id).toBeNull()
  })
})

describe('public helpers', () => {
  it('cover priority: uploaded cover → legacy → gallery → website preview', () => {
    const base = fallbackProjects[0]
    expect(coverOf({ ...base, cover: { url: 'C', kind: 'image', alt_text: null, width: null, height: null } })).toBe('C')
    expect(coverOf(base)).toBe(base.cover_image_url)
    expect(coverOf({ ...base, cover: null })).toBe(base.cover_image_url)
    expect(coverOf({ ...base, cover: null, cover_image_url: null, gallery: [], website_preview: { image: 'W' } })).toBe('W')
    // a video entry without any image falls back to the video's own thumbnail
    expect(coverOf({ ...base, cover: null, cover_image_url: null, gallery: [], website_preview: null, video_url: 'https://youtube.com/shorts/Q9rAgmzJi4o' })).toBe('https://i.ytimg.com/vi/Q9rAgmzJi4o/hqdefault.jpg')
  })
  it('reads YouTube / Vimeo links (format + thumbnail)', () => {
    expect(videoInfo('https://youtube.com/shorts/Q9rAgmzJi4o?feature=share')).toMatchObject({ provider: 'youtube', id: 'Q9rAgmzJi4o', short: true })
    expect(videoInfo('https://www.youtube.com/watch?v=SWgAKGH0WhA')).toMatchObject({ id: 'SWgAKGH0WhA', short: false })
    expect(videoInfo('https://youtu.be/UxN4O8d2kFg')?.embed).toBe('https://www.youtube-nocookie.com/embed/UxN4O8d2kFg')
    expect(videoInfo('https://vimeo.com/12345')).toMatchObject({ provider: 'vimeo', id: '12345' })
    expect(videoInfo('https://evil.example/watch?v=abcdefg')).toBeNull()
  })
  it('embeds YouTube/Vimeo only', () => {
    expect(embedUrl('https://www.youtube.com/watch?v=abc123')).toBe('https://www.youtube-nocookie.com/embed/abc123')
    expect(embedUrl('https://youtu.be/xyz')).toBe('https://www.youtube-nocookie.com/embed/xyz')
    expect(embedUrl('https://vimeo.com/12345')).toBe('https://player.vimeo.com/video/12345')
    expect(embedUrl('https://evil.example/watch?v=1')).toBeNull()
  })
  it('never renders javascript: links', () => { expect(safeHref('javascript:alert(1)')).toBeNull(); expect(safeHref('https://a.b/')).toBe('https://a.b/') })
  it('static fallback: Innovation projects + Agency websites, each with the right content type', () => {
    expect(fallbackProjects.length).toBeGreaterThanOrEqual(5)
    expect(fallbackProjects.every(p => (p.division.slug === 'innovation' && p.entry_type === 'product') || (p.division.slug === 'agency' && p.entry_type === 'website'))).toBe(true)
  })
})
