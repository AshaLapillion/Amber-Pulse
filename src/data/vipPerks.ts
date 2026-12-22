export interface VipPassOption {
  id: string;
  name: string;
  priceUsd: number;
  daysAdded: number;
  description: string;
}

export const VIP_PASS_PRICE_USD = 5;
export const VIP_PASS_DAYS = 35;
export const STATUS_ITEM_PRICE_USD = 5;
export const DIVISION_CHANGE_PRICE_USD = 3;
export const STAFF_DISCOUNT_PERCENT = 35;

export const VIP_PERKS_GROUPS = [
  {
    title: 'Profile & Social Perks',
    items: [
      'Ad-free browsing across Isla Veridian',
      'Recent Profile Visitors log',
      'Animated avatar support with a gold frame',
      'Rich text & color profile styling',
      'Custom post/PM signatures (with thread hide toggle)',
      'Custom Friends ordering & private mail folders',
      'Option to hide automated achievement/collection feed posts',
    ],
  },
  {
    title: 'Convenience, Chat & Care Perks',
    items: [
      'Exclusive park chat emojis',
      'One-click "Feed & Pet All Dinosaurs" in the Stable',
      'Name dinosaurs right at purchase in the Underground Market (+ rename anytime)',
      'Toggleable dino interaction notifications',
      'Custom backpack item sorting',
      'Priority highlight & pin at top of Level 2 Peer Grading Board',
    ],
  },
  {
    title: 'Gameplay & Bonus Perks',
    items: [
      'Instant VIP Lounge & Executive Terrace access (bypasses Level 5)',
      '+15% bonus XP on roleplay posts, coursework, and trivia dilemmas',
      '+2 extra daily fish casts at Fisherman’s Wharf (7/day vs. 5/day)',
      '+25% higher Kitchen crafting success + double bonus ingredient chance',
      'Double chance of rare fossil collectibles in park events',
      '50% less chance of dropping money during jungle/storm mishaps',
    ],
  },
];

export const PURCHASABLE_STATUS_ITEMS = [
  { id: 'dino_whisperer', title: 'Dino Whisperer', colorHex: '#0F766E', desc: 'Renowned bond with prehistoric companions.' },
  { id: 'storm_tracker', title: 'Storm Tracker', colorHex: '#1D4ED8', desc: 'Veteran of Isla Veridian hurricane alerts.' },
  { id: 'amber_archivist', title: 'Amber Archivist', colorHex: '#B45309', desc: 'Keeper of field journals and rare resin finds.' },
  { id: 'wharf_captain', title: 'Wharf Captain', colorHex: '#0369A1', desc: 'Trusted angler of the eastern coastal docks.' },
];

export const VIP_CHAT_EMOJIS = [
  { code: ':trex:', label: 'T-Rex' },
  { code: ':amber:', label: 'Amber' },
  { code: ':egg:', label: 'Egg' },
  { code: ':fern:', label: 'Fern' },
  { code: ':wharf:', label: 'Wave' },
  { code: ':storm:', label: 'Storm' },
];

export function calculateDiscountedPrice(baseUsd: number, hasOfficialJob: boolean, isPermanentFree: boolean): number {
  if (isPermanentFree) return 0;
  if (hasOfficialJob) {
    return Number((baseUsd * (1 - STAFF_DISCOUNT_PERCENT / 100)).toFixed(2));
  }
  return baseUsd;
}
