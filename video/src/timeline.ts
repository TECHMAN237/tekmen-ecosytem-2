// Single source of truth: the voice-over script (EN + FR), and every time in the film computed from it.
// The narration drives the picture: scripts/voiceover.mjs measures each recorded line and writes
// vo-durations.generated.ts; scenes, on-screen moments, captions and chapters below follow those durations.
// One picture serves both languages: each line gets the slot of its longer language (FR is usually longer).
// scripts/render.mjs turns this into the WebVTT files and src/data/story-video.generated.ts for the website player.
import { VO_DURATIONS } from './vo-durations.generated'

export const FPS = 30
export const s = (seconds: number) => Math.round(seconds * FPS)
export type Lang = 'en' | 'fr'
export const LANGS: Lang[] = ['en', 'fr']

type SceneId = 'origin' | 'many' | 'ecosystem' | 'pillars' | 'projects' | 'join'

/**
 * The voice-over, one entry per recorded line (the captions use the same words).
 * "|" marks a caption break inside a line (not spoken): captions split there, proportionally to the text length.
 * Official branch names in full (docs/tekmen/00-INDEX.md): TEKMEN Innovation Solutions, TEKMEN Revolution Agency,
 * TEKMEN Revolution Team, TEKMEN Revolution Community.
 */
export const CUES: { id: string; scene: SceneId; en: string; fr: string }[] = [
  { id: 'one', scene: 'origin', en: 'It started with one person.', fr: 'Tout a commencé avec une seule personne.' },
  { id: 'zali', scene: 'origin', en: 'Zali Steeve, a young Cameroonian with one question:| what if technology could solve the problems around us?', fr: 'Zali Steeve, un jeune Camerounais, avec une question :| et si la technologie pouvait résoudre les problèmes autour de nous ?' },
  { id: 'first', scene: 'many', en: 'He was the first Techman.', fr: 'Il était le premier Techman.' },
  { id: 'roles', scene: 'many', en: 'Then came a designer. An engineer. A developer. A builder.', fr: 'Puis sont venus un designer. Un ingénieur. Un développeur. Un bâtisseur.' },
  // the founder's own sentence (December 2026), told across the Many → Ecosystem transition
  { id: 'many', scene: 'many', en: 'One Techman became many Techmen,| who shared the same single vision:| to create a revolution through technology.', fr: 'Un Techman est devenu plusieurs Techmen,| qui partageaient une seule et même vision :| créer une révolution par la technologie.' },
  { id: 'birth', scene: 'ecosystem', en: 'And that is what gave birth to TEKMEN Revolution.', fr: "Et c'est ce qui a donné naissance à TEKMEN Revolution." },
  { id: 'agency', scene: 'pillars', en: 'TEKMEN Revolution Agency builds digital presence.', fr: 'TEKMEN Revolution Agency construit la présence digitale.' },
  { id: 'innovation', scene: 'pillars', en: 'TEKMEN Innovation Solutions turns real problems into real technology,| from AI to connected devices.', fr: "TEKMEN Innovation Solutions transforme de vrais problèmes en vraie technologie,| de l'intelligence artificielle aux objets connectés." },
  { id: 'team', scene: 'pillars', en: 'TEKMEN Revolution Team competes and innovates.', fr: 'TEKMEN Revolution Team concourt et innove.' },
  { id: 'community', scene: 'pillars', en: 'And TEKMEN Revolution Community is where people learn and build together.', fr: "Et TEKMEN Revolution Community est le lieu où l'on apprend et construit ensemble." },
  { id: 'projects', scene: 'projects', en: 'From child-safety technology to AI applications,| we build technology that matters.', fr: "Des technologies pour la sécurité des enfants aux applications d'IA,| nous construisons une technologie qui compte." },
  { id: 'beginning', scene: 'join', en: 'This is only the beginning.', fr: "Ce n'est que le début." },
  { id: 'coming', scene: 'join', en: "The revolution is coming,| and it's built by people like you.", fr: 'La révolution arrive,| et elle se construit avec des gens comme vous.' },
  { id: 'join', scene: 'join', en: 'Join TEKMEN Revolution Community.', fr: 'Rejoignez TEKMEN Revolution Community.' },
]

/** What the narrator reads: no caption breaks, and "Tekmen" so the name is said as a word, not spelled out. */
export const spoken = (text: string) => text.replace(/\|\s*/g, ' ').replace(/TEKMEN/g, 'Tekmen')
const parts = (text: string) => text.split('|').map(p => p.trim())
/** Where each caption part starts inside a line, as a fraction of the line (by text length). */
const partFractions = (text: string) => { const p = parts(text), total = p.reduce((a, b) => a + b.length, 0); let acc = 0; return p.map(x => { const f = acc / total; acc += x.length; return f }) }

/* ---------------------------------------------------------------------- layout */
const LEAD = 0.6, GAP = 0.35, SCENE_GAP = 0.55, PROJECTS_MIN = 9, END_HOLD = 3.4
const dur = (i: number, lang: Lang) => VO_DURATIONS[lang][i] ?? 2
const slot = (i: number) => Math.max(dur(i, 'en'), dur(i, 'fr'))

const starts: number[] = []
const sceneStart: Partial<Record<SceneId, number>> = { origin: 0 }
{
  let t = LEAD, prevEnd = 0
  CUES.forEach((c, i) => {
    const prev = CUES[i - 1]
    if (prev && prev.scene !== c.scene) {
      // the cut comes just after the previous line; the projects scene lasts long enough for its five projects
      let cut = prevEnd + 0.3
      if (prev.scene === 'projects') cut = Math.max(cut, sceneStart.projects! + PROJECTS_MIN)
      if (c.scene === 'ecosystem') t = prevEnd + GAP + 0.2 // that scene starts mid-line (see below)
      else { sceneStart[c.scene] = cut; t = cut + SCENE_GAP }
    }
    starts.push(t)
    prevEnd = t + slot(i)
    t = prevEnd + GAP
  })
}
const idx = (id: string) => CUES.findIndex(c => c.id === id)
/** Line timing (seconds) in the picture. */
export const cue = (id: string) => { const i = idx(id); return { start: starts[i], slot: slot(i), end: starts[i] + slot(i), en: dur(i, 'en'), fr: dur(i, 'fr') } }
/** Moment (seconds) when caption part `k` of a line is spoken (English timing, the default language). */
export const partAt = (id: string, k: number) => { const i = idx(id); return starts[i] + partFractions(CUES[i].en)[k] * dur(i, 'en') }

// The Ecosystem scene begins as the narrator reaches "who shared the same single vision".
sceneStart.ecosystem = partAt('many', 1) - 0.15
export const DURATION = Math.ceil((cue('join').end + END_HOLD) * 10) / 10

const order: SceneId[] = ['origin', 'many', 'ecosystem', 'pillars', 'projects', 'join']
export const SCENES = Object.fromEntries(order.map((k, i) => [k, [sceneStart[k]!, i < order.length - 1 ? sceneStart[order[i + 1]]! : DURATION]])) as Record<SceneId, [number, number]>

export const END_CARD_AT = cue('join').start - 0.5

export const chapters = [
  { id: 'origin', title: 'Origin', start: 0, end: SCENES.many[0] },
  { id: 'many', title: 'Many', start: SCENES.many[0], end: SCENES.ecosystem[0] },
  { id: 'ecosystem', title: 'Ecosystem', start: SCENES.ecosystem[0], end: SCENES.projects[0] },
  { id: 'projects', title: 'Projects', start: SCENES.projects[0], end: SCENES.join[0] },
  { id: 'join', title: 'Join', start: SCENES.join[0], end: DURATION },
].map(c => ({ ...c, start: Math.round(c.start * 10) / 10, end: Math.round(c.end * 10) / 10 }))

/** Captions for one language: each line split at its "|" marks, timed on that language's own recording. */
export const captionsFor = (lang: Lang) => CUES.flatMap((c, i) => {
  const t0 = starts[i], d = dur(i, lang), next = starts[i + 1] ?? DURATION
  const f = partFractions(c[lang]), p = parts(c[lang])
  return p.map((text, k) => ({ start: t0 + f[k] * d, end: k < p.length - 1 ? t0 + f[k + 1] * d : Math.min(next - 0.05, t0 + d + 0.35), text }))
})

/** The four branches inside the Pillars scene, each on its own narration line. `short` only where space is tight. */
const PILLAR_DEFS = [
  { key: 'agency', name: 'TEKMEN Revolution Agency', short: 'Agency', focus: 'Digital Presence', line: 'Builds digital presence', clip: 'agency-stylus', color: '#315FEA' },
  { key: 'innovation', name: 'TEKMEN Innovation Solutions', short: 'Innovation Solutions', focus: 'Technology Solutions', line: 'Real problems → real technology: AI, IoT, apps', clip: 'hands-code', color: '#5CD6F2' },
  { key: 'team', name: 'TEKMEN Revolution Team', short: 'Team', focus: 'Competitive Innovation', line: 'Competes and innovates', clip: 'team-talk', color: '#7654E8' },
  { key: 'community', name: 'TEKMEN Revolution Community', short: 'Community', focus: 'People & Collaboration', line: 'Learn and build together', still: 'stills/community.webp', color: '#8aa4ff' },
] as const
export const PILLARS = PILLAR_DEFS.map((p, i) => ({
  ...p,
  start: i === 0 ? SCENES.pillars[0] : cue(p.key).start - 0.25,
  end: i < PILLAR_DEFS.length - 1 ? cue(PILLAR_DEFS[i + 1].key).start - 0.25 : SCENES.pillars[1],
}))

/** Real projects, honest status (no numbers, no claims beyond the portfolio). */
export const PROJECTS = [
  { name: 'RAYDAR', tag: 'Child-safety ecosystem', status: 'V1 platform · V2 wearable in development', image: 'projects/raydar.webp' },
  { name: 'XENA AI', tag: 'AI companion for students', status: 'Web app prototype', image: 'projects/xena-ai-site.webp' },
  { name: 'Lingora AI', tag: 'Two-way AI voice translation', status: 'Concept', image: 'projects/lingora-ai.webp' },
  { name: 'REZHO', tag: 'Booking platform for Cameroon', status: 'Prototype', image: 'projects/rezho.webp' },
  { name: 'UB Campus Hub', tag: 'Campus app for students', status: 'Mobile app', image: 'projects/ub-campus-hub.webp' },
] as const

export const END_CARD = { site: 'tekmen-ecosytem-2.vercel.app', email: 'techmenrevolution@gmail.com' }
