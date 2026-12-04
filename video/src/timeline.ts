// Single source of truth for timing, the voice-over script, EN/FR captions and chapters.
// scripts/render.mjs turns `captions` and `chapters` into the WebVTT files used by the website player
// (src/components/StoryVideo.tsx on the site keeps CHAPTERS in sync with this file).
export const FPS = 30
export const DURATION = 60 // seconds
export const s = (seconds: number) => Math.round(seconds * FPS)

export const SCENES = {
  origin: [0, 7], // a single node; a young developer coding at night
  many: [7, 15], // the node connects; designer, engineer, developer, builder
  ecosystem: [15, 24], // the nodes form the TEKMEN Revolution logo
  pillars: [24, 40], // the four pillars
  projects: [40, 50], // real projects in HUD frames
  join: [50, 60], // the network spreads across Africa and the world; end card
} as const

export const END_CARD_AT = 55.5

export const chapters = [
  { id: 'origin', title: 'Origin', start: 0, end: 7 },
  { id: 'many', title: 'Many', start: 7, end: 15 },
  { id: 'ecosystem', title: 'Ecosystem', start: 15, end: 40 },
  { id: 'projects', title: 'Projects', start: 40, end: 50 },
  { id: 'join', title: 'Join', start: 50, end: 60 },
]

/** Voice-over, one entry per caption cue (the full script, no other wording). */
export const captions: { start: number; end: number; en: string; fr: string }[] = [
  { start: 0.4, end: 3.6, en: 'It started with one person.', fr: 'Tout a commencé avec une seule personne.' },
  { start: 3.6, end: 5.3, en: 'Zali Steeve, a young Cameroonian with one question:', fr: 'Zali Steeve, un jeune Camerounais, avec une question :' },
  { start: 5.3, end: 7.0, en: 'what if technology could solve the problems around us?', fr: 'et si la technologie pouvait résoudre les problèmes autour de nous ?' },
  { start: 7.2, end: 8.8, en: 'He was the first Techman.', fr: 'Il était le premier Techman.' },
  { start: 8.8, end: 12.4, en: 'Then came a designer. An engineer. A developer. A builder.', fr: 'Puis sont venus un designer. Un ingénieur. Un développeur. Un bâtisseur.' },
  { start: 12.4, end: 14.8, en: 'One Techman became many.', fr: 'Un Techman est devenu plusieurs.' },
  { start: 15.2, end: 18.4, en: 'Different skills. One vision.', fr: 'Des compétences différentes. Une seule vision.' },
  { start: 18.4, end: 23.6, en: 'Together, they became TEKMEN Revolution.', fr: 'Ensemble, ils sont devenus TEKMEN Revolution.' },
  { start: 24.2, end: 27.8, en: 'An Agency that builds digital presence.', fr: 'Une Agency qui construit la présence digitale.' },
  { start: 27.8, end: 33.6, en: 'Innovation Solutions that turns real problems into real technology, from AI to connected devices.', fr: "Innovation Solutions, qui transforme de vrais problèmes en vraie technologie, de l'IA aux objets connectés." },
  { start: 33.6, end: 36.6, en: 'A Team that competes and innovates.', fr: 'Une Team qui concourt et innove.' },
  { start: 36.6, end: 39.8, en: 'And a Community where people learn and build together.', fr: "Et une Community où l'on apprend et construit ensemble." },
  { start: 40.2, end: 45.2, en: 'From child-safety technology to AI applications,', fr: "Des technologies pour la sécurité des enfants aux applications d'IA," },
  { start: 45.2, end: 49.8, en: 'we build technology that matters.', fr: 'nous construisons une technologie qui compte.' },
  { start: 50.2, end: 53.2, en: 'This is only the beginning.', fr: "Ce n'est que le début." },
  { start: 53.2, end: 57.0, en: "The revolution is coming, and it's built by people like you.", fr: 'La révolution arrive, et elle est construite par des gens comme vous.' },
  { start: 57.0, end: 59.8, en: 'Join TEKMEN Community.', fr: 'Rejoignez TEKMEN Community.' },
]

/** Pillar scenes inside 24–40 s (aligned with the voice-over). */
export const PILLARS = [
  { key: 'agency', name: 'TEKMEN Agency', focus: 'Digital Presence', line: 'Builds digital presence', clip: 'agency-stylus', color: '#315FEA', start: 24, end: 27.8 },
  { key: 'innovation', name: 'TEKMEN Innovation Solutions', focus: 'Technology Solutions', line: 'Real problems → real technology: AI, IoT, apps', clip: 'soldering', color: '#5CD6F2', start: 27.8, end: 33.6 },
  { key: 'team', name: 'TEKMEN Team', focus: 'Competitive Innovation', line: 'Competes and innovates', clip: 'team', color: '#7654E8', start: 33.6, end: 36.6 },
  { key: 'community', name: 'TEKMEN Community', focus: 'People & Collaboration', line: 'Learn and build together', clip: 'community', color: '#8aa4ff', start: 36.6, end: 40 },
] as const

/** Real projects, honest status (no numbers, no claims beyond the portfolio). */
export const PROJECTS = [
  { name: 'RAYDAR', tag: 'Child-safety ecosystem', status: 'V1 platform · V2 wearable in development', image: 'projects/raydar.webp' },
  { name: 'XENA AI', tag: 'AI companion for students', status: 'Web app prototype', image: 'projects/xena-ai-site.webp' },
  { name: 'Lingora AI', tag: 'Two-way AI voice translation', status: 'Concept', image: 'projects/lingora-ai.webp' },
  { name: 'REZHO', tag: 'Booking platform for Cameroon', status: 'Prototype', image: 'projects/rezho.webp' },
  { name: 'UB Campus Hub', tag: 'Campus app for students', status: 'Mobile app', image: 'projects/ub-campus-hub.webp' },
] as const

export const END_CARD = { site: 'tekmen-ecosytem-2.vercel.app', email: 'techmenrevolution@gmail.com' }
