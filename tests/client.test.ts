import { describe, it, expect } from 'vitest'
import { slugify, validateDraft, emptyDraft, isValidHttpUrl, normalizeUrlInput } from '../src/admin/api'
import { coverOf, embedUrl, safeHref, fallbackProjects } from '../src/lib/portfolio'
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
    expect(validateDraft(emptyDraft(''), false)).toEqual(expect.arrayContaining(['Add a project title.', 'Choose a business division.']))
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
    expect(coverOf({ ...base, cover_image_url: null, website_preview: { image: 'W' } })).toBe('W')
  })
  it('embeds YouTube/Vimeo only', () => {
    expect(embedUrl('https://www.youtube.com/watch?v=abc123')).toBe('https://www.youtube-nocookie.com/embed/abc123')
    expect(embedUrl('https://youtu.be/xyz')).toBe('https://www.youtube-nocookie.com/embed/xyz')
    expect(embedUrl('https://vimeo.com/12345')).toBe('https://player.vimeo.com/video/12345')
    expect(embedUrl('https://evil.example/watch?v=1')).toBeNull()
  })
  it('never renders javascript: links', () => { expect(safeHref('javascript:alert(1)')).toBeNull(); expect(safeHref('https://a.b/')).toBe('https://a.b/') })
  it('static fallback keeps the 5 original projects', () => { expect(fallbackProjects).toHaveLength(5); expect(fallbackProjects.every(p => p.division.slug === 'innovation')).toBe(true) })
})
