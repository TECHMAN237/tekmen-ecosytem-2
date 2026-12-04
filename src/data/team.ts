// Verified members come from the Innovation Solutions repo. Add new members by appending to this array.
export type Member = { id: string; name: string; role: string; expertise: string; bio: string; photo?: string; founder?: boolean; linkedin?: string }
export const members: Member[] = [
  { id: 'techman', name: 'Steeve Zali (TECHMAN)', role: 'Founder & CEO', expertise: 'Technical direction · Web, Mobile, AI & IoT', founder: true, photo: '/img/techman.jpg',
    linkedin: 'https://www.linkedin.com/in/steeve-zali-5a70b6379',
    bio: 'Founder and CEO of TEKMEN Revolution and its technology branch, TEKMEN Innovation Solutions. Leads technical direction across web, mobile, AI and IoT projects.' },
  { id: 'tato-einstein', name: 'Tato Einstein', role: 'Full-Stack Developer', expertise: 'Web platforms · Backend services', photo: '/img/tato-einstein.jpg',
    bio: 'Develops robust web platforms, scalable backend services, and custom application architectures for client and internal initiatives.' },
  { id: 'yonta-beriot', name: 'Yonta Beriot', role: 'IT Engineer', expertise: 'Infrastructure · Connected systems', photo: '/img/yonta-beriot.jpg',
    bio: 'Specializes in infrastructure, user interfaces, connected systems integration, and technical operations across digital products.' },
]
export type Experience = { id: string; category: string; title: string; text: string; image?: string; status: string; placeholder?: boolean }
export const experiences: Experience[] = [
  { id: 'raydar', category: 'Projects', title: 'RAYDAR — Smart Child Safety Ecosystem', image: '/img/projects/raydar-african-science-week.webp', status: 'African Science Week (AIMS)',
    text: 'Missing and found child reporting, verification and alerts, evolving toward a smart wearable with GPS and SOS. Presented at the African Science Week organised by AIMS.' },
  { id: 'raydar-playce', category: 'Competitions', title: 'RAYDAR — PLAYCE CAMEROON special prize', image: '/img/projects/raydar.webp', status: 'Special prize',
    text: 'Presented at Carrefour Market Cameroon, RAYDAR received a special prize awarded by PLAYCE CAMEROON for its innovative approach to child safety.' },
  { id: 'xena', category: 'Competitions', title: 'XENA AI — AI Innovation Challenge 2026', image: '/img/projects/xena-ai.webp', status: '2026 · Submission prepared',
    text: 'An agentic student companion prepared by the team for the AI Innovation Challenge 2026, with a 3-minute pitch and deck. No result is claimed here.' },
  { id: 'ph1', category: 'Hackathons', title: 'Your hackathon story here', status: 'Placeholder', placeholder: true,
    text: 'Replace with a verified event: title, date, location, real photos and result.' },
]
