// What each branch publishes, and what the dashboard asks for each kind of entry.
// Built from the live portfolios: the Agency site (Graphic Design / Video Editing / Tech & Web tabs),
// the Innovation Solutions case studies, the Team experiences and the Community activities.
import { Palette, Clapperboard, MonitorSmartphone, Cpu, Trophy, Users, CalendarCheck, UserPlus, HeartHandshake, type LucideIcon } from 'lucide-react'
import type { CompetitionResult, DivisionSlug, EntryType } from '../lib/portfolio'
import type { RequestKind, RequestStatus } from './api'

export type EntryMeta = { type: EntryType; division: DivisionSlug; label: string; plural: string; add: string; icon: LucideIcon; hint: string; accent: string }
export const ENTRY: Record<EntryType, EntryMeta> = {
  visual:      { type: 'visual', division: 'agency', label: 'Visual', plural: 'Graphic design', add: 'Upload visuals', icon: Palette, hint: 'Flyers, posters, logos, social media visuals. Just drop the images.', accent: '#7654E8' },
  video:       { type: 'video', division: 'agency', label: 'Video', plural: 'Video editing', add: 'Add a video', icon: Clapperboard, hint: 'A YouTube / Vimeo link or a video file, and a title.', accent: '#315FEA' },
  website:     { type: 'website', division: 'agency', label: 'Website', plural: 'Tech & Web', add: 'Add a website', icon: MonitorSmartphone, hint: 'The address, a screenshot and two lines about it.', accent: '#5CD6F2' },
  product:     { type: 'product', division: 'innovation', label: 'Project', plural: 'Projects', add: 'Add a project', icon: Cpu, hint: 'Apps, AI, IoT, platforms: the full case study.', accent: '#315FEA' },
  competition: { type: 'competition', division: 'team', label: 'Competition', plural: 'Competitions & events', add: 'Add a competition', icon: Trophy, hint: 'Hackathons, competitions, pitches, with the exact result.', accent: '#7654E8' },
  activity:    { type: 'activity', division: 'community', label: 'Activity', plural: 'Activities', add: 'Add an activity', icon: Users, hint: 'Events, workshops, initiatives, community projects.', accent: '#8aa4ff' },
}
export const TYPES_OF: Record<DivisionSlug, EntryType[]> = { agency: ['visual', 'video', 'website'], innovation: ['product'], team: ['competition'], community: ['activity'] }
export const BRANCH: Record<DivisionSlug, { title: string; text: string; icon: LucideIcon }> = {
  agency: { title: 'TEKMEN Revolution Agency', text: 'Graphic design, video editing and websites: the three tabs of the Agency portfolio.', icon: Palette },
  innovation: { title: 'TEKMEN Innovation Solutions', text: 'Technology projects: web and mobile apps, AI, IoT, platforms and custom software.', icon: Cpu },
  team: { title: 'TEKMEN Revolution Team', text: 'Hackathons, competitions, pitches and events, each with its exact result.', icon: Trophy },
  community: { title: 'TEKMEN Revolution Community', text: 'Events, workshops, initiatives and community projects.', icon: Users },
}

/** Agency visual formats (from the Agency's graphic design offer). Stored in project_type. */
export const VISUAL_TYPES = ['Social media visual', 'Flyer', 'Poster', 'Logo', 'Brand identity', 'Business card', 'Brochure / leaflet', 'Banner / roll-up', 'Packaging / label', 'Event ticket', 'Greeting card']
/** Honest project status (rule: a prototype is never presented as a finished product). Stored in project_type. */
export const STATUS_PRESETS = ['Concept', 'Prototype', 'In development', 'Completed', 'Deployed', 'Commercialized']
export const RESULTS: { value: CompetitionResult; label: string; hint: string }[] = [
  { value: 'submitted', label: 'Application submitted', hint: 'Sent, no answer yet' },
  { value: 'participation', label: 'Participated', hint: 'Took part / presented' },
  { value: 'selected', label: 'Selected', hint: 'Passed a selection round' },
  { value: 'finalist', label: 'Finalist', hint: 'Reached the final' },
  { value: 'award', label: 'Prize / award', hint: 'Special prize, mention' },
  { value: 'winner', label: 'Winner', hint: 'Won the competition' },
]

// ----------------------------------------------------------------------------- requests ----
export const REQUEST_KIND: Record<RequestKind, { label: string; plural: string; icon: LucideIcon; topic: string; message: string; accent: string }> = {
  consultation: { label: 'Consultation', plural: 'Consultations', icon: CalendarCheck, topic: 'Service needed', message: 'About the project', accent: '#315FEA' },
  team: { label: 'Team application', plural: 'Team applications', icon: UserPlus, topic: 'Main skill', message: 'Why they want to join', accent: '#7654E8' },
  community: { label: 'Community member', plural: 'Community members', icon: HeartHandshake, topic: 'Main domain', message: 'Motivation', accent: '#5CD6F2' },
}
/** The statuses that make sense for each kind of request, in workflow order. */
export const REQUEST_FLOW: Record<RequestKind, RequestStatus[]> = {
  consultation: ['new', 'contacted', 'scheduled', 'done', 'declined', 'archived'],
  team: ['new', 'reviewing', 'contacted', 'accepted', 'declined', 'archived'],
  community: ['new', 'contacted', 'accepted', 'declined', 'archived'],
}
export const REQUEST_STATUS: Record<RequestStatus, { label: string; cls: string }> = {
  new: { label: 'New', cls: 'bg-violet/10 text-violet ring-violet/20' },
  reviewing: { label: 'Reviewing', cls: 'bg-amber-50 text-amber-700 ring-amber-600/20' },
  contacted: { label: 'Contacted', cls: 'bg-royal/10 text-royal ring-royal/20' },
  scheduled: { label: 'Scheduled', cls: 'bg-cyan-50 text-cyan-700 ring-cyan-600/20' },
  accepted: { label: 'Accepted', cls: 'bg-navy text-white ring-navy' },
  declined: { label: 'Declined', cls: 'bg-red-50 text-red-700 ring-red-600/15' },
  done: { label: 'Done', cls: 'bg-slate-100 text-slate-700 ring-slate-500/20' },
  archived: { label: 'Archived', cls: 'bg-slate-100 text-slate-500 ring-slate-400/20' },
}
