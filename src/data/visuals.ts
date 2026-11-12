import pillarAgency from '../assets/images/pillar_agency_nat_1794460805443.jpg'
import pillarInnovation from '../assets/images/pillar_innov_nat_1794460824080.jpg'
import pillarTeam from '../assets/images/pillar_team_nat_1794460841698.jpg'
import pillarCommunity from '../assets/images/pillar_comm_nat_1794460860151.jpg'
import bgHeroNatural from '../assets/images/bg_hero_nat_1794460983518.jpg'
import bgStoryNatural from '../assets/images/bg_story_nat_1794461000154.jpg'

export const VISUALS = {
  agency: pillarAgency,
  innovation: pillarInnovation,
  team: pillarTeam,
  community: pillarCommunity,
  heroEcosystem: bgHeroNatural,
  networkConstellation: bgHeroNatural,
  storyEvolution: bgStoryNatural,
} as const

export const PILLAR_VISUALS: Record<string, string> = {
  agency: pillarAgency,
  innovation: pillarInnovation,
  team: pillarTeam,
  community: pillarCommunity,
}
