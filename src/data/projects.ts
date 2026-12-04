// Projects shown when the Supabase portfolio is not configured or unreachable, and used by the
// TEKMEN AI knowledge base. Descriptions come from each project's own live site / repository
// (checked December 2026). Status is stated honestly: nothing here claims a deployment at scale.
// Covers are real screenshots of the live sites (public/img/projects); `image` is left out when no
// real visual exists yet (the card then shows a neutral "visual coming soon" placeholder).
export type Project = {
  id: string; name: string; category: string; status: string; text: string; image?: string; tech: string[]
  division?: 'innovation' | 'agency' | 'team' | 'community'
  full?: string; problem?: string; solution?: string; features?: string[]
  website?: string; demo?: string; repo?: string; video?: string; gallery?: { url: string; alt: string }[]; logo?: string
}
export const projects: Project[] = [
  { id: 'raydar', name: 'RAYDAR', category: 'IoT', status: 'V1 platform · V2 wearable in development', image: '/img/projects/raydar.webp', logo: '/img/projects/raydar-logo.webp',
    tech: ['React', 'Supabase', 'PostgreSQL', 'Firebase Cloud Messaging', 'GPS', 'GSM'],
    website: 'https://raydar-orpin.vercel.app/en', video: 'https://youtu.be/UxN4O8d2kFg',
    text: 'A connected child-safety ecosystem for African families, communities and organizations: missing and found child reports, verification, alerts and a smart safety wearable.',
    full: 'RAYDAR is a connected child-safety ecosystem built for African families, communities and organizations — so no parent ever has to face that silence alone. It starts with a trusted reporting platform and builds toward intelligent, connected protection.\n\nRAYDAR is a TEKMEN Revolution technology project. It was presented at the African Science Week organised by AIMS (African Institute for Mathematical Sciences), and at Carrefour Market Cameroon, where it received a special prize from PLAYCE CAMEROON.',
    problem: 'When a child goes missing, the first minutes matter. Families need faster ways to report, communities need reliable information, and schools, camps and activity organizers need stronger tools to protect children during everyday activities.',
    solution: 'V1 is a reporting platform for missing and found children: a parent submits the child\'s details and last known location, uploads proof of relationship or authority, administrators verify the report before it is shared, and a missing report can be matched with a found report. V2 is a discreet smart wearable that adds GPS location, a one-press SOS button and safety functions designed to keep working without internet access.',
    features: ['Missing & found child reports', 'Verification by administrators before publication', 'Alerts and community visibility', 'Missing ↔ found report matching', 'V2 wearable: GPS location and SOS button (in development)'],
    gallery: [
      { url: '/img/projects/raydar-wearable.webp', alt: 'RAYDAR wearable concept device' },
      { url: '/img/projects/raydar-african-science-week.webp', alt: 'RAYDAR presented at the African Science Week organised by AIMS' },
      { url: '/img/projects/raydar-family.webp', alt: 'A child and her mother — the families RAYDAR is built for' },
    ] },
  { id: 'xena-ai', name: 'XENA AI', category: 'AI Solution', status: 'Web app live (prototype) · mobile app coming soon', image: '/img/projects/xena-ai-site.webp',
    tech: ['React 19', 'Vite', 'Tailwind CSS 4', 'Google Gemini', 'Web Speech API'],
    website: 'https://xena-website-six.vercel.app/', demo: 'https://nexa-ai-2.vercel.app/',
    text: 'The AI companion for students: chat or talk to Xena to create reminders, plan the day, track exam preparation and keep notes. The student speaks, Xena coordinates.',
    full: 'XENA AI is an AI companion for students. Instead of filling in forms, the student simply says what they need — "Remind me to study CSC305 tomorrow at 3pm" — and Xena understands the intent, the course and the time, then acts: a clear reminder, an updated schedule, an organized revision.\n\nThe web app is live as a prototype (account, text and voice conversation, reminders, planning, study tracking, events and notes). Some screens, such as connected-app integrations, are still previews. The mobile app is coming soon to the App Store and Google Play; students in Cameroon can join the early-access waitlist on the XENA website.',
    problem: 'Students juggle courses, revision, homework and deadlines across scattered tools, and it is easy to lose focus and consistency.',
    solution: 'One conversation that turns words into action in three steps — you speak, Xena understands, Xena acts — plus a guide that brings you back to one priority at a time when you get distracted.',
    features: ['Text and voice conversation with the assistant', 'Smart reminders created from natural language', 'Day planning and study timetable for exams', 'Events and a memory vault for notes', 'English / French interface'],
    gallery: [
      { url: '/img/projects/xena-ai-app.webp', alt: 'XENA AI web app: sign-in screen of the student companion' },
      { url: '/img/projects/xena-ai.webp', alt: 'Illustration from the XENA AI website: a guide that brings the student back to what matters' },
    ] },
  { id: 'ub-campus-hub', name: 'UB Campus Hub', category: 'Mobile App', status: 'Mobile app', image: '/img/ub-campus-hub.webp', tech: ['React Native', 'Expo', 'Supabase', 'Mapbox'],
    text: 'Course materials, a past-exam archive, a live campus map and push notifications in one app for University of Buea students.' },
  { id: 'rezho', name: 'REZHO', category: 'Digital Platform', status: 'Prototype · front-end demo on sample data', image: '/img/projects/rezho.webp',
    tech: ['React 18', 'TypeScript', 'Vite', 'Tailwind CSS', 'Zustand'],
    demo: 'https://rezho-app.vercel.app/', repo: 'https://github.com/TECHMAN237/REZHO-APP',
    text: 'A booking app prototype for Cameroon: hotels, restaurants and car rental for customers, with a separate dashboard for each type of partner business.',
    full: 'REZHO brings accommodation, restaurant and vehicle bookings into one mobile-first app for Cameroon, with partner dashboards where hotels, restaurants and car-rental businesses manage their offers and bookings.\n\nThe current version is a front-end prototype: sign-in, bookings, payments and the in-app assistant are simulated with sample data. No real business is connected yet.',
    features: ['Customer app: browse and book stays, restaurants and vehicles', 'Partner dashboards for hotels, restaurants and car rental', 'Mobile-first interface with promotions carousel', 'Sample data only (no live payments or bookings yet)'] },
  { id: 'lingora-ai', name: 'Lingora AI', category: 'AI Solution', status: 'Concept · presentation site live, waitlist open', image: '/img/projects/lingora-ai.webp',
    tech: ['React 18', 'TypeScript', 'Vite'],
    website: 'https://lingora-website-theta.vercel.app/', repo: 'https://github.com/TECHMAN237/lingora-website',
    text: 'Concept for a two-way AI voice translation app, starting with French ↔ English, so that language is never a barrier. The presentation website is live with a waitlist.',
    full: 'Lingora AI imagines conversations where each person speaks their own language and the AI translates both ways, by phone or with a headset. The bilingual presentation website explains the concept, the use cases and the roadmap, and collects waitlist sign-ups through WhatsApp.\n\nThe translation app itself is in development; nothing beyond the presentation website is public yet.' },
  { id: 'scantra-ai', name: 'Scantra AI', category: 'AI Solution', status: 'In development · desktop MVP, no public release yet',
    tech: ['Electron', 'React 19', 'TypeScript', 'Tailwind CSS 4', 'SQLite', 'Gemini / OpenAI APIs'],
    repo: 'https://github.com/TECHMAN237/scantra-ai',
    text: 'A Windows desktop app that uses AI to turn photographed handwritten notes into clean, editable documents and PDF or Word files, and paper forms into CSV or Excel.',
    full: 'Scantra AI is designed for students and professionals who work from handwritten notes and paper forms. Photos go in; structured, editable documents (with formulas and diagrams) and spreadsheets come out. It calls the user\'s own Gemini or OpenAI API key.\n\nIt is an early MVP (version 0.1) in development: there is no installer or public release yet.' },
  { id: 'safechild', name: 'SafeChild', category: 'Digital Platform', status: 'Prototype · front-end only (sample data)', image: '/img/projects/safechild.webp',
    tech: ['HTML', 'Tailwind CSS', 'JavaScript', 'Firebase (planned)'],
    text: 'Front-end prototype of a child-safety platform for families in Cameroon: missing and found child reports, a family dashboard, child location with safe zones and an admin review queue.',
    full: 'SafeChild is a prototype of a web platform aimed at reducing missing-child cases in Cameroon. Its screens cover sign-in, a family dashboard, missing and found child reports, child location with safe-zone geofencing, tracking-bracelet management and an admin control room.\n\nThe screens run on sample data: no backend is deployed.' },
  { id: 'fako-land-property', name: 'Fako Land & Property', category: 'Digital Platform', status: 'Client platform', image: '/img/fako-land-property.webp', tech: ['Web Platform', 'AI property finder'],
    text: 'A real estate management platform featuring an AI-powered property finder to match buyers and tenants with listings faster.' },
  // ---- websites built by TEKMEN Agency (listed on the Agency site)
  { id: 'apollos-portfolio', name: 'Apollos Portfolio', division: 'agency', category: 'Web Development', status: 'Deployed · client website', image: '/img/projects/apollos-portfolio.webp',
    tech: ['React 19', 'Vite', 'Tailwind CSS 4', 'Framer Motion'], website: 'https://portfolio-apollos.vercel.app/',
    text: 'A bilingual (French / English) portfolio website for a DevOps project manager and full-stack / ERP developer: profile, skills, career timeline, certifications and CV downloads.',
    features: ['French / English switch', 'Skills grouped by domain', 'Career timeline and certifications', 'CV downloads in both languages'] },
  { id: 'techman-portfolio', name: 'TECHMAN Portfolio', division: 'agency', category: 'Web Development', status: 'Deployed', image: '/img/projects/techman-portfolio.webp',
    tech: ['HTML', 'CSS', 'JavaScript', 'Spline 3D'], website: 'https://myportfolio-alpha-pearl.vercel.app/',
    text: 'The bilingual (English / French) personal portfolio of Steeve Zali (TECHMAN): skills, tech projects, graphic-design and video galleries, education and CV.' },
  { id: 'rock-attitude', name: 'Rock Attitude', division: 'agency', category: 'Web Development', status: 'Prototype · not yet delivered', image: '/img/projects/rock-attitude.webp',
    tech: ['HTML', 'Tailwind CSS', 'AOS', 'Spline 3D'], website: 'https://rock-attitude-website.vercel.app/', repo: 'https://github.com/TECHMAN237/ROCK-ATTITUDE-WEBSITE',
    text: 'A French one-page showcase website for Rock Attitude, a landscaping and exterior-design business, with a 3D hero animation, project showcase and services.',
    full: 'A single-page website presenting Rock Attitude\'s landscaping and exterior-design work: a 3D animated hero, the brand\'s approach and materials, a featured villa project, portfolio cards and services.\n\nThe website is still being finalised before delivery: some texts, the portfolio filters and the quote request are not final yet.' },
  { id: 'student-portal', name: 'Student Portal (clone)', division: 'agency', category: 'Web Development', status: 'Prototype · learning exercise', image: '/img/projects/student-portal.webp',
    tech: ['HTML', 'CSS'], website: 'https://student-portal-seven-nu.vercel.app/',
    text: 'An early HTML/CSS prototype imitating a university student portal: a sign-in screen and a menu of student services. A front-end learning exercise; the service pages are placeholders.' },
]
