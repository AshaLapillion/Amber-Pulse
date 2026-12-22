export interface ExtendedDinoRecord {
  id: string;
  speciesId: string;
  speciesName: string;
  name: string;
  stage: 'Hatchling' | 'Juvenile' | 'Adult';
  hunger: number; // 0-100
  happiness: number; // 0-100
  health: number; // 0-100
  bond: number; // 0-100
  rideable: boolean;
  inDaycare: boolean;
  daycareEnteredAtMs?: number;
  lastFedAtMs: number;
  inWildJungle?: boolean;
  runawayAtMs?: number;
  viableEggs: number;
  incubatingCount: number;
}

export interface ExtendedInventoryItem {
  id: string;
  name: string;
  category: 'textbook' | 'fish' | 'meal' | 'drink' | 'collectible' | 'supply' | 'badge' | 'egg';
  quantity: number;
  originalPrice: number;
  effect?: string;
  colorHex?: string;
  courseId?: string;
  speciesId?: string;
}

export interface ChatMessageDoc {
  id: string;
  authorCharId: string;
  authorOwnerUid: string;
  authorName: string;
  authorAvatar?: string;
  roleColor: string;
  clubColor?: string;
  isEmote: boolean;
  text: string;
  originalText?: string;
  translatedFrom?: string;
  createdAtMs: number;
}

export type TopicPrivacy = 'open' | 'invite' | 'division';
export type TopicStatus = 'active' | 'closed';
export type TopicRating = 'general' | 'teen_plus' | 'mature';

export const CONTENT_WARNING_PRESETS = [
  'Strong Language',
  'Violence / Gore',
  'Injury / Trauma',
  'Dark Themes',
  'Horror / Tension',
  'Substance Use',
] as const;

export interface ForumReplyDoc {
  id: string;
  authorCharId?: string;
  authorName: string;
  authorAvatar?: string;
  authorRoleColor: string;
  authorAcademicYear?: number;
  ridingMount?: string;
  signature?: string;
  body: string;
  istTimestamp?: string;
  createdAtMs: number;
}

export interface ForumTopicDoc {
  id: string;
  zoneId: string;
  zoneName: string;
  title: string;
  body: string;
  authorCharId: string;
  authorName: string;
  authorAvatar?: string;
  authorRoleColor: string;
  authorAcademicYear?: number;
  ridingMount?: string;
  signature?: string;
  privacy?: TopicPrivacy;
  invitedCharIds?: string[];
  divisionId?: string;
  status?: TopicStatus;
  contentRating?: TopicRating;
  contentWarnings?: string[];
  contentWarningNote?: string;
  istTimestamp?: string;
  isHurricaneBunker?: boolean;
  originalText?: string;
  translatedFrom?: string;
  createdAtMs: number;
  replies: ForumReplyDoc[];
}

export interface LocationChatMessageDoc {
  id: string;
  zoneId: string;
  authorCharId: string;
  authorName: string;
  authorAvatar?: string;
  roleColor: string;
  academicYear?: number;
  ridingMount?: string;
  isEmote?: boolean;
  text: string;
  istTimestamp?: string;
  createdAtMs: number;
}

export interface AssignmentSubmissionDoc {
  id: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  week: number;
  isExam: boolean;
  studentCharId: string;
  studentOwnerUid: string;
  studentName: string;
  isVipStudent: boolean;
  content: string;
  examScore?: number;
  status: 'pending' | 'peer_graded' | 'flagged' | 'locked_pass' | 'locked_fail';
  payoutWallet: number;
  payoutXp: number;
  peerGraderName?: string;
  peerFeedback?: string;
  oversightFeedback?: string;
  createdAtMs: number;
}

export interface CourseDesignDoc {
  courseId: string;
  customHtml: string;
  accentColor: string;
  bannerImageUrl?: string;
  customLessonNote?: string;
  customLessonSyllabus?: Record<number, { title: string; prompt: string }>;
  updatedBy: string;
  updatedAtMs: number;
}

export interface TradeGiftDoc {
  id: string;
  fromCharId: string;
  fromName: string;
  toCharId: string;
  toName: string;
  itemName?: string;
  quantity?: number;
  cashAmount: number;
  note: string;
  createdAtMs: number;
}

export interface CharacterExtendedState {
  dinos: ExtendedDinoRecord[];
  backpack: ExtendedInventoryItem[];
  eggSalesTimestampsMs: number[];
  enrolledCourseIds: string[];
  ownedTextbookIds: string[];
  fishTodayCount: number;
  lastFishDateKey: string;
  energy: number;
  xpBoostPercent: number;
  signature: string;
  hideSignatures: boolean;
  hideAutoFeed: boolean;
  dinoAlertsEnabled: boolean;
  recentVisitors: Array<{ name: string; at: string }>;
  stormSurvivorEarned: boolean;
  statusItemsOwned: string[];
  year2StarterClaimed: boolean;
  qotdAnsweredDateKey: string;
  lastHintWeekKey: string;
  vipDaysRemaining: number;
  lastRpXpAtMs?: number;
}

export const DEFAULT_EXTENDED_STATE = (isFounder = false): CharacterExtendedState => ({
  dinos: isFounder
    ? [
        {
          id: 'dino_sable',
          speciesId: 'parasaurolophus',
          speciesName: 'Parasaurolophus',
          name: 'Sable',
          stage: 'Adult',
          hunger: 92,
          happiness: 94,
          health: 100,
          bond: 88,
          rideable: true,
          inDaycare: false,
          lastFedAtMs: Date.now(),
          viableEggs: 1,
          incubatingCount: 0,
        },
        {
          id: 'dino_pip',
          speciesId: 'compsognathus',
          speciesName: 'Compsognathus',
          name: 'Pip',
          stage: 'Juvenile',
          hunger: 85,
          happiness: 90,
          health: 100,
          bond: 76,
          rideable: false,
          inDaycare: false,
          lastFedAtMs: Date.now(),
          viableEggs: 0,
          incubatingCount: 0,
        },
      ]
    : [],
  backpack: isFounder
    ? [
        { id: 'big_bag_dino_food', name: 'Big Bag of Dino Food', category: 'supply', quantity: 4, originalPrice: 5, effect: 'Feeds 1 active dino for 30 days', colorHex: '#15803D' },
        { id: 'potw_claw', name: 'Player of the Week Raptor Claw', category: 'collectible', quantity: 1, originalPrice: 120, effect: 'Weekly spotlight keepsake', colorHex: '#B45309' },
        { id: 'fish_tuna_1', name: 'Silver Tuna', category: 'fish', quantity: 2, originalPrice: 12, effect: 'Great treat for piscivores', colorHex: '#0369A1' },
      ]
    : [
        { id: 'starter_bag', name: 'Big Bag of Dino Food', category: 'supply', quantity: 1, originalPrice: 5, effect: 'Feeds 1 active dino for 30 days', colorHex: '#15803D' },
      ],
  eggSalesTimestampsMs: [],
  enrolledCourseIds: isFounder ? ['care_egg_hatch'] : [],
  ownedTextbookIds: isFounder ? ['care_egg_hatch'] : [],
  fishTodayCount: 0,
  lastFishDateKey: '',
  energy: 100,
  xpBoostPercent: 0,
  signature: isFounder ? 'Asha Lapillion — Founder & Park Operations Director, Isla Veridian' : '',
  hideSignatures: false,
  hideAutoFeed: false,
  dinoAlertsEnabled: true,
  recentVisitors: isFounder ? [{ name: 'Field Council Desk', at: 'Today · IST' }] : [],
  stormSurvivorEarned: false,
  statusItemsOwned: isFounder ? ['Dino Whisperer', 'Amber Archivist'] : [],
  year2StarterClaimed: false,
  qotdAnsweredDateKey: '',
  lastHintWeekKey: '',
  vipDaysRemaining: isFounder ? 9999 : 0,
  lastRpXpAtMs: 0,
});
