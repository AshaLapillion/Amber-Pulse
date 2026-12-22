import type { DivisionId, DivisionMeta, JobRoleDoc } from '../types/domain';

export const FOUNDER_EMAIL = 'pignatoasha@gmail.com';
export const FOUNDER_EMAILS = ['pignatoasha@gmail.com', 'pignatasha42@gmail.com'];

export function isFounderEmail(email?: string | null): boolean {
  if (!email) return false;
  return FOUNDER_EMAILS.includes(email.trim().toLowerCase());
}

export const MEDIA_ASSETS = {
  heroIsland: '/src/assets/images/hero_isla_veridian_1797624052049.jpg',
  crest: '/src/assets/images/amber_pulse_crest_1797624052564.jpg',
  ashaAvatar: '/src/assets/images/avatar_asha_director_1797624052321.jpg',
  campusVista: '/src/assets/images/division_campus_vista_1797624052754.jpg',
  bankAtrium: '/src/assets/images/island_bank_atrium_1797624055839.jpg',
};

export const DIVISIONS: DivisionMeta[] = [
  {
    id: 'veridian_genetics',
    name: 'Gallimimus Group',
    shortName: 'Gallimimus',
    loungeName: 'The Amber Conservatory',
    colorHex: '#0F766E',
    tintBg: '#ECFDF5',
    description: 'Geneticist-focused researchers handling amber extraction, genome sequencing, hatchling nurseries, and calm lab discoveries.',
    specialty: 'Genetics, lab science & hatchling care',
    riskLabel: 'Low Risk · Science & Labs',
    quizSummary: 'You prefer calm research, clever problem-solving, and hands-on lab discoveries over dodging snapping jaws in the jungle.',
  },
  {
    id: 'canopy_rangers',
    name: 'Asset Control Division',
    shortName: 'Asset Control',
    loungeName: 'Containment Command',
    colorHex: '#B91C1C',
    tintBg: '#FEF2F2',
    description: 'Isla Veridian’s rapid containment unit (ACU)—first into perimeter breaches, high-stakes dinosaur wrangling, and tactical field ops.',
    specialty: 'Rapid containment & tactical response',
    riskLabel: 'High Risk · Rapid Containment',
    quizSummary: 'Bold, fearless, and a little reckless—when alarms blare and fences drop, you grab your gear and run straight toward the action.',
  },
  {
    id: 'lagoon_maritime',
    name: 'Mosasaur Maritime Corps',
    shortName: 'Maritime',
    loungeName: 'Tidebreaker Dockhouse',
    colorHex: '#1D4ED8',
    tintBg: '#EFF6FF',
    description: 'Lagoon patrol specialists managing deep-water marine habitats, coastal beacons, storm rescues, and harbor dispatch.',
    specialty: 'Lagoon security & coastal rescues',
    riskLabel: 'Elevated Risk · Lagoon & Sea',
    quizSummary: 'Rough waves and giant predators lurking beneath the surface don’t scare you—you thrive on salty air and fast water rescues.',
  },
  {
    id: 'basalt_engineering',
    name: 'Stegosaur Systems Guild',
    shortName: 'Systems',
    loungeName: 'Foundry Terrace',
    colorHex: '#B45309',
    tintBg: '#FFFBEB',
    description: 'Geothermal engineers maintaining electric perimeter fences, storm shutters, sensor grids, and armored park transit fleets.',
    specialty: 'Power grids, fences & transit tech',
    riskLabel: 'Moderate Risk · Grid & Tech',
    quizSummary: 'Sparks, backup generators, and locked-down blast doors are your comfort zone—you keep the whole island standing when storms hit.',
  },
  {
    id: 'chronicle_scholars',
    name: 'Dromaeosaur Diplomatic Division',
    shortName: 'Diplomatic',
    loungeName: 'The Hospitality Atrium',
    colorHex: '#6D28D9',
    tintBg: '#F5F3FF',
    description: 'PR, VIP hospitality, guest tours, press relations, and island communications—keeping every visitor smiling even during delays.',
    specialty: 'PR, hospitality & press relations',
    riskLabel: 'Low Risk · PR & Hospitality',
    quizSummary: 'Sharp, charming, and composed under pressure—you handle crowds, VIPs, and park messaging with style while others panic.',
  },
];

export const DIVISION_MAP: Record<DivisionId, DivisionMeta> = DIVISIONS.reduce(
  (acc, div) => {
    acc[div.id] = div;
    return acc;
  },
  {} as Record<DivisionId, DivisionMeta>,
);

export const OFFICIAL_RULES: string[] = [
  'English is the official language of Amber Pulse—please keep all chat, roleplay posts, and coursework in English (non-English messages are automatically translated).',
  'Keep all out-of-character chat respectful (no bullying or harassment).',
  'Human characters only (dinosaurs are owned companions, not playable accounts).',
  'Only act and post as your currently signed-in sub-account, and never control another player’s character without permission.',
  'Keep roleplay fair and realistic (no godmodding).',
  'Swearing and strong language are allowed in both Roleplay Topics and chat—just keep out-of-character talk respectful and add a Content Warning on Roleplay Topics with mature, intense, or beyond-PG-13 themes.',
  'All new clubs require admin approval before launching.',
];

export const FAN_DISCLAIMER =
  'Amber Pulse / Mesozoic Horizon is an independent, fan-created prehistoric roleplay community inspired by classic dinosaur park fiction. It is not affiliated with, endorsed by, or claiming ownership of Jurassic Park, Jurassic World, Universal Pictures, or Amblin Entertainment.';

export const CORE_JOB_ROLES: Array<Omit<JobRoleDoc, 'createdAt'>> = [
  {
    id: 'artist',
    name: 'Artist',
    description: 'Create banners, field emblems, and seasonal artwork for Amber Pulse. Receives the standard $20/week site-wide allowance.',
    weeklyPay: 0,
    monthlyPay: 0,
    payLabel: '$20/wk standard allowance',
    colorHex: '#DB2777',
    isCoreRole: true,
  },
  {
    id: 'journalist',
    name: 'Park Journalist',
    description: 'Publish news articles and field bulletins in the Chronicle news board. Requires 1 published article per month; 2 consecutive missed months removes the role.',
    weeklyPay: 0,
    monthlyPay: 30,
    payLabel: '$30/mo (1 article required)',
    colorHex: '#D97706',
    isCoreRole: true,
  },
  {
    id: 'assistant_instructor',
    name: 'Assistant Instructor',
    description: 'Support lead instructors by drafting lessons, reviewing coursework, and welcoming new students. Completely exempt from probation.',
    weeklyPay: 50,
    monthlyPay: 0,
    payLabel: '$50/wk (probation exempt)',
    colorHex: '#0D9488',
    isCoreRole: true,
  },
  {
    id: 'caretaker',
    name: 'Caretaker',
    description: 'Community moderators who uphold site rules using warning, muting, and post-flagging tools across Isla Veridian.',
    weeklyPay: 100,
    monthlyPay: 0,
    payLabel: '$100/wk',
    colorHex: '#059669',
    isCoreRole: true,
  },
  {
    id: 'instructor',
    name: 'Instructor',
    description: 'Author weekly lessons (Weeks 1–12), design custom course guides, and prepare Week 13 exams. Missing a week triggers a 1-week notice before probation suspends pay.',
    weeklyPay: 100,
    monthlyPay: 0,
    payLabel: '$100/wk (1-wk notice rule)',
    colorHex: '#2563EB',
    isCoreRole: true,
  },
  {
    id: 'council_admin',
    name: 'Council & Higher Admin',
    description: 'Park Operations Director, CEO, and 5 Division Council Leaders overseeing approvals, staff rosters, and daily site leadership.',
    weeklyPay: 200,
    monthlyPay: 0,
    payLabel: '$200/wk',
    colorHex: '#B91C1C',
    isCoreRole: true,
  },
];

export const ISLAND_LOCATIONS = [
  'Observatory Plaza',
  'North Ridge Conservatory',
  'Fisherman’s Wharf',
  'Fern Valley Overlook',
  'The Island Bank Atrium',
  'Archive Courtyard',
  'East Lagoon Pier',
  'Staff Commons',
];

export const INTEREST_TIERS = [
  { range: '$0–$29', rate: '10%' },
  { range: '$30–$59', rate: '12%' },
  { range: '$60–$89', rate: '14%' },
  { range: '$90–$119', rate: '16%' },
  { range: '$120–$149', rate: '18%' },
  { range: '$150–$179', rate: '20%' },
  { range: '$180–$209', rate: '22%' },
  { range: '$210–$239', rate: '24%' },
  { range: '$240+', rate: '25% max' },
];

export const PROFILE_EDIT_FEE = 7;
export const VIP_EDIT_PERK_FEE = 5;
export const WEEKLY_ALLOWANCE = 20;
export const DAILY_CHECKIN_REWARD = 1;
export const JOB_VIP_DISCOUNT_PERCENT = 35;
export const FREE_VIP_PLAYER_THRESHOLD = 20;

export const LANDING_NEWS_FALLBACK = [
  {
    id: 'welcome-term-1',
    title: 'Welcome to Term 1 on Isla Veridian',
    summary: 'The 13-week academy calendar is active on Island Standard Time (IST). Claim your $1 daily check-in, weekly $20 allowance, and apply for official park roles.',
    category: 'term_update' as const,
    authorName: 'Asha Lapillion',
    authorRoleColor: '#B91C1C',
    monthKey: '2026-12',
    published: true,
  },
  {
    id: 'island-bank-rates',
    title: 'Island Bank Boosts Interest Ceiling to 25%',
    summary: 'Accounts open at 10% weekly base interest and gain +2% for every $30 deposited up to 25% at $240+. Log in at least once per 7-day IST week to unlock weekly payouts.',
    category: 'bulletin' as const,
    authorName: 'Asha Lapillion',
    authorRoleColor: '#B91C1C',
    monthKey: '2026-12',
    published: true,
  },
  {
    id: 'division-lounges-open',
    title: 'All Five Division Lounges Are Now Open',
    summary: 'Choose your Park Division during human character creation to enter your private color-coded lounge and connect with teammates.',
    category: 'event' as const,
    authorName: 'Asha Lapillion',
    authorRoleColor: '#B91C1C',
    monthKey: '2026-12',
    published: true,
  },
];
