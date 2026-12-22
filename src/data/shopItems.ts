export interface ShopItem {
  id: string;
  name: string;
  price: number;
  shop: 'boardwalk_bar' | 'black_market' | 'supplies' | 'kitchen';
  category: 'meal' | 'drink' | 'collectible' | 'supply' | 'fish';
  effect: string;
  colorHex: string;
  resellable: boolean;
}

export const BOARDWALK_BAR_ITEMS: ShopItem[] = [
  {
    id: 'isla_colada_mocktail',
    name: 'Isla Colada Mocktail',
    price: 6,
    shop: 'boardwalk_bar',
    category: 'drink',
    effect: '+50% energy',
    colorHex: '#0D9488',
    resellable: true,
  },
  {
    id: 'volcano_espresso',
    name: 'Volcano Espresso',
    price: 4,
    shop: 'boardwalk_bar',
    category: 'drink',
    effect: 'Faster energy recovery',
    colorHex: '#78350F',
    resellable: true,
  },
  {
    id: 'raptor_claw_cola',
    name: 'Raptor Claw Cola',
    price: 5,
    shop: 'boardwalk_bar',
    category: 'drink',
    effect: '+10% XP boost',
    colorHex: '#B91C1C',
    resellable: true,
  },
  {
    id: 'loaded_dino_nachos',
    name: 'Loaded Dino Nachos',
    price: 9,
    shop: 'boardwalk_bar',
    category: 'meal',
    effect: '+100% energy',
    colorHex: '#D97706',
    resellable: true,
  },
  {
    id: 'smoked_brisket_sliders',
    name: 'Smoked Brisket Sliders',
    price: 11,
    shop: 'boardwalk_bar',
    category: 'meal',
    effect: '+10% dino training bond',
    colorHex: '#9A3412',
    resellable: true,
  },
];

export const BLACK_MARKET_ITEMS: ShopItem[] = [
  {
    id: 'fossilized_raptor_claw',
    name: 'Fossilized Raptor Claw',
    price: 250,
    shop: 'black_market',
    category: 'collectible',
    effect: 'Unhatchable rare display collectible',
    colorHex: '#92400E',
    resellable: true,
  },
  {
    id: 'non_viable_amber_egg',
    name: 'Non-Viable Amber Egg',
    price: 80,
    shop: 'black_market',
    category: 'collectible',
    effect: 'Resin-sealed decorative relic',
    colorHex: '#D97706',
    resellable: true,
  },
  {
    id: 'non_viable_hybrid_egg',
    name: 'Non-Viable Hybrid Egg',
    price: 150,
    shop: 'black_market',
    category: 'collectible',
    effect: 'Display specimen from Site B cove',
    colorHex: '#6D28D9',
    resellable: true,
  },
  {
    id: 'trex_tooth_pendant',
    name: 'T-Rex Tooth Pendant',
    price: 300,
    shop: 'black_market',
    category: 'collectible',
    effect: 'Museum-grade carved keepsake',
    colorHex: '#7F1D1D',
    resellable: true,
  },
];

export const SUPPLY_ITEMS: ShopItem[] = [
  {
    id: 'big_bag_dino_food',
    name: 'Big Bag of Dino Food',
    price: 5,
    shop: 'supplies',
    category: 'supply',
    effect: 'Feeds 1 active dinosaur for 30 real days',
    colorHex: '#15803D',
    resellable: true,
  },
];

export const KITCHEN_RECIPES = [
  {
    id: 'veridian_smoothie',
    name: 'Veridian Fern Smoothie',
    cost: 3,
    sellValue: 8,
    category: 'drink' as const,
    effect: '+40% energy & crisp hydration',
    colorHex: '#16A34A',
  },
  {
    id: 'lagoon_grilled_snapper',
    name: 'Lagoon Grilled Snapper',
    cost: 4,
    sellValue: 12,
    category: 'meal' as const,
    effect: '+65% energy · crafted wharf favorite',
    colorHex: '#0284C7',
  },
  {
    id: 'amber_spiced_cocoa',
    name: 'Amber Spiced Cocoa',
    cost: 3,
    sellValue: 9,
    category: 'drink' as const,
    effect: 'Cozy warmth during hurricane alerts',
    colorHex: '#B45309',
  },
  {
    id: 'rangers_trail_bowl',
    name: 'Ranger’s Trail Bowl',
    cost: 5,
    sellValue: 14,
    category: 'meal' as const,
    effect: '+85% energy & +5% dino bond snack',
    colorHex: '#15803D',
  },
];

export const WHARF_FISH_TABLE = [
  { name: 'Silver Tuna', value: 12, bondBoost: 12, rarity: 'Common', colorHex: '#0369A1' },
  { name: 'Coral Snapper', value: 10, bondBoost: 10, rarity: 'Common', colorHex: '#E11D48' },
  { name: 'Golden Mahi-Mahi', value: 18, bondBoost: 16, rarity: 'Uncommon', colorHex: '#CA8A04' },
  { name: 'Veridian Swordfish', value: 28, bondBoost: 24, rarity: 'Rare', colorHex: '#1D4ED8' },
  { name: 'Abyssal Coelacanth', value: 45, bondBoost: 35, rarity: 'Legendary', colorHex: '#6D28D9' },
];

export interface ParkZone {
  id: string;
  group: 'Main Street & Guest Resort' | 'Staff Housing & Medical Wing' | 'Management & Division HQ' | 'Core Island & Restricted Zones' | 'Coastal Sector';
  name: string;
  description: string;
  shortcut?: 'bank' | 'qotd' | 'bookstore' | 'allsell' | 'bar' | 'divisions' | 'wharf' | 'underground' | 'bunker';
  events: string[];
}

export const PARK_ZONES: ParkZone[] = [
  {
    id: 'main_street',
    group: 'Main Street & Guest Resort',
    name: 'Main Street Promenade',
    description: 'Sunlit boardwalk framed by timber pavilions, lanterns, and amber displays.',
    events: [
      'A passing tour tram pauses while guides share fossil stories—you find a stray $6 voucher!',
      'A street musician plays mellow steel drums beside the fern plaza (+15 XP).',
    ],
  },
  {
    id: 'island_bank',
    group: 'Main Street & Guest Resort',
    name: 'Island Bank',
    description: 'Deposit funds to climb from 10% up to 25% weekly interest.',
    shortcut: 'bank',
    events: [
      'The teller hands you a shiny promotional coin (+$5).',
      'You double-check the weekly ledger board and pick up a smart saving tip (+10 XP).',
    ],
  },
  {
    id: 'discovery_center',
    group: 'Main Street & Guest Resort',
    name: 'Discovery Center (QOTD Desk)',
    description: 'Home to the daily Question of the Day trivia desk and fossil atrium.',
    shortcut: 'qotd',
    events: [
      'A museum curator invites you to sketch a fossilized frond (+20 XP).',
      'You spot a gleaming amber chip tucked beside the courtyard bench (+$8).',
    ],
  },
  {
    id: 'park_bookstore',
    group: 'Main Street & Guest Resort',
    name: 'Park Bookstore & Academy Shop',
    description: 'Buy matching $15 course textbooks (+10% Week 13 Exam bonus).',
    shortcut: 'bookstore',
    events: [
      'You discover a neat study bookmark inside a display atlas (+15 XP).',
    ],
  },
  {
    id: 'all_sell_market',
    group: 'Main Street & Guest Resort',
    name: 'All-Sell Market & Trading Post',
    description: 'Resell items for 90% of purchase value, trade fish, food, and viable eggs.',
    shortcut: 'allsell',
    events: [
      'A collector buys a handful of polished pebbles from your pocket (+$7).',
    ],
  },
  {
    id: 'park_cafe',
    group: 'Main Street & Guest Resort',
    name: 'Park Cafe & Bistro',
    description: 'Casual shaded patio serving island espresso and warm flatbreads.',
    events: [
      'Baristas test a new fern-mint iced tea and hand you a free cup (+12 XP).',
    ],
  },
  {
    id: 'vip_terrace',
    group: 'Main Street & Guest Resort',
    name: 'VIP Lounge & Executive Terrace',
    description: 'Elevated glass balcony overlooking the misty lagoon (VIP or Level 5+).',
    events: [
      'Sunset paints the lagoon gold—quiet inspiration settles over your journal (+25 XP).',
    ],
  },
  {
    id: 'amber_ash_bar',
    group: 'Main Street & Guest Resort',
    name: 'Nightlife & Amber & Ash Bar',
    description: 'Signature boardwalk mocktails, espresso, nachos, and brisket sliders.',
    shortcut: 'bar',
    events: [
      'Live acoustic guitars echo across the boardwalk deck (+15 XP).',
    ],
  },
  {
    id: 'staff_houses',
    group: 'Staff Housing & Medical Wing',
    name: 'Private Staff Houses & Bungalows',
    description: 'Quiet cedar-roofed bungalows where characters decorate and host friends.',
    events: [
      'A breeze rattles the porch wind chimes as a friendly gecko darts past (+10 XP).',
    ],
  },
  {
    id: 'medical_center',
    group: 'Staff Housing & Medical Wing',
    name: 'Doctor Offices & Human Medical Center',
    description: 'First aid outpost for wilderness scrapes, storm prep, and field physicals.',
    events: [
      'A medic shares a neat first-aid wrap and hydration reminder (+15 XP).',
    ],
  },
  {
    id: 'management_hq',
    group: 'Management & Division HQ',
    name: 'Park Management & Division Lounges',
    description: 'HQ offices and private color-coded lounges for all five Park Divisions.',
    shortcut: 'divisions',
    events: [
      'You read a fresh weather dispatch pinned to the corkboard (+15 XP).',
    ],
  },
  {
    id: 'core_labs',
    group: 'Core Island & Restricted Zones',
    name: 'Labs & Research Paddocks',
    description: 'Glass-walled observatories watching over herbivore valleys and hatching suites.',
    events: [
      'A hatchling taps lightly against the viewing glass before tumbling in soft hay (+20 XP).',
    ],
  },
  {
    id: 'aviary_lagoon',
    group: 'Core Island & Restricted Zones',
    name: 'Aviary & Coastal Lagoon',
    description: 'Misty glass dome soaring above turquoise reefs and viewing tunnels.',
    events: [
      'Shadowy wings glide overhead through shafts of sunlight (+20 XP).',
    ],
  },
  {
    id: 'wild_jungle',
    group: 'Core Island & Restricted Zones',
    name: 'Wild Jungle & Restricted Zone',
    description: 'Dense volcanic trails where rare fossil chips and runaway companions roam.',
    events: [
      'You uncover a glistening shard of prehistoric amber beneath fern roots (+$14 & +25 XP)!',
      'Sudden jungle rain sends you ducking under giant elephant-ear leaves (-$4 dropped in mud, halved for VIP).',
    ],
  },
  {
    id: 'fishermans_wharf',
    group: 'Coastal Sector',
    name: 'The Docks & Fisherman’s Wharf',
    description: 'Daily 5-fish Cast Line mini-game (7/day VIP) and hidden access to the Underground Market.',
    shortcut: 'wharf',
    events: [
      'Pelicans wheel above the cedar pilings as the morning tide rises (+15 XP).',
    ],
  },
  {
    id: 'underground_market',
    group: 'Coastal Sector',
    name: 'The Underground Market (Hidden Docks)',
    description: '20 buyable dinosaur species, egg incubator, and the 5-egg / 3-week Exchange.',
    shortcut: 'underground',
    events: [
      'A dockside handler gives you a quiet nod and shows a fresh crate of fern seed (+10 XP).',
    ],
  },
];

export const WEATHER_CYCLE = [
  { id: 'sunny', label: 'Sunny', tempF: 82, advisory: 'Clear skies across Isla Veridian. Ideal mount riding conditions.' },
  { id: 'rain', label: 'Rain', tempF: 75, advisory: 'Warm coastal showers moving east. Trails may be slick.' },
  { id: 'fog', label: 'Fog', tempF: 71, advisory: 'Heavy valley mist near the northern ridge. Use low beacons.' },
  { id: 'hurricane', label: 'Hurricane Warning', tempF: 74, advisory: 'Emergency Bunker thread is open! Post inside to earn the Storm Survivor badge.' },
] as const;
