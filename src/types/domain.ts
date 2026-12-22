export type DivisionId =
  | 'veridian_genetics'
  | 'canopy_rangers'
  | 'lagoon_maritime'
  | 'basalt_engineering'
  | 'chronicle_scholars';

export interface DivisionMeta {
  id: DivisionId;
  name: string;
  shortName: string;
  loungeName: string;
  colorHex: string;
  tintBg: string;
  description: string;
  specialty: string;
  riskLabel?: string;
  quizSummary?: string;
}

export interface JobSlot {
  roleId: string;
  roleName: string;
  colorHex: string;
  weeklyPay: number;
  monthlyPay: number;
  payLabel: string;
  status: 'active' | 'probation';
  probationSince?: string;
  missedLessonWeek?: number;
  missedMonthsCount: number;
  lastArticleMonth?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'textbook' | 'fish' | 'meal' | 'badge';
  quantity: number;
  note?: string;
}

export interface StoryLogEntry {
  id: string;
  title: string;
  content: string;
  dinoName?: string;
  dateLabel: string;
}

export interface DinoCompanion {
  id: string;
  name: string;
  species: string;
  stage: 'Hatchling' | 'Juvenile' | 'Adult';
  mood: string;
  rideable: boolean;
}

export interface CharacterDoc {
  id: string;
  ownerUid: string;
  name: string;
  avatarUrl?: string;
  age: number;
  birthday?: string;
  academicYear: number;
  xp: number;
  level: number;
  wallet: number;
  bankBalance: number;
  bankInterestRate: number;
  lastLoginWeekKey?: string;
  lastLoginDateKey?: string;
  lastAllowanceWeekKey?: string;
  lastDailyCheckInDateKey?: string;
  lastInterestWeekKey?: string;
  divisionId: DivisionId;
  location: string;
  equippedDinoMount?: string;
  statusItem?: string;
  vipDisplay?: boolean;
  bio?: string;
  backstory?: string;
  idCardNote?: string;
  referencesNote?: string;
  familyNote?: string;
  houseName?: string;
  jobSlots: JobSlot[];
  clubIds: string[];
  inventory: InventoryItem[];
  storyLog: StoryLogEntry[];
  dinosaurStable: DinoCompanion[];
  certificates: string[];
  dailyFishCount: number;
  weeklyHintCount: number;
  primaryRoleColor?: string;
  hasOfficialJob: boolean;
  muted?: boolean;
  warningsCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserAccountDoc {
  uid: string;
  email: string;
  displayName: string;
  activeCharacterId?: string;
  isFounder: boolean;
  isVip: boolean;
  vipPermanentFree: boolean;
  rulesAccepted: boolean;
  lastAdminLoginDateKey?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TransactionDoc {
  id: string;
  ownerUid: string;
  characterId: string;
  kind:
    | 'allowance'
    | 'daily_checkin'
    | 'deposit'
    | 'withdraw'
    | 'interest'
    | 'profile_edit_fee'
    | 'job_salary'
    | 'bonus'
    | 'adjustment';
  amount: number;
  note: string;
  createdAt?: unknown;
}

export interface RelationshipDoc {
  id: string;
  fromCharId: string;
  fromOwnerUid: string;
  fromName: string;
  toCharId: string;
  toOwnerUid: string;
  toName: string;
  relationType: 'partner' | 'family' | 'rival' | 'best_friend';
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface JobRoleDoc {
  id: string;
  name: string;
  description: string;
  weeklyPay: number;
  monthlyPay: number;
  payLabel: string;
  colorHex: string;
  isCoreRole: boolean;
  createdAt?: unknown;
}

export interface JobApplicationDoc {
  id: string;
  characterId: string;
  ownerUid: string;
  characterName: string;
  roleId: string;
  roleName: string;
  pitch: string;
  targetCourseId?: string;
  targetCourseTitle?: string;
  status: 'pending' | 'approved' | 'rejected' | 'resigned';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClubDoc {
  id: string;
  name: string;
  description: string;
  hexColor: string;
  founderCharId: string;
  founderOwnerUid: string;
  founderName: string;
  status: 'pending' | 'approved' | 'rejected';
  memberCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ClubMembershipDoc {
  id: string;
  clubId: string;
  characterId: string;
  ownerUid: string;
  characterName: string;
  clubName: string;
  hexColor: string;
  joinedAt?: unknown;
}

export interface NewsArticleDoc {
  id: string;
  title: string;
  summary: string;
  category: 'bulletin' | 'journalist_article' | 'term_update' | 'event';
  authorCharId: string;
  authorOwnerUid: string;
  authorName: string;
  authorRoleColor?: string;
  monthKey: string;
  published: boolean;
  createdAt?: unknown;
}

export type MentionSourceType = 'global_chat' | 'division_chat' | 'location_chat' | 'rp_topic';

export interface SiteMessageDoc {
  id: string;
  fromCharId: string;
  fromOwnerUid: string;
  fromName: string;
  toCharId: string;
  toOwnerUid: string;
  toName: string;
  subject: string;
  body: string;
  kind: 'mail' | 'probation_notice' | 'admin_absence' | 'mod_warning' | 'mention';
  sourceType?: MentionSourceType;
  sourceLabel?: string;
  jumpZoneId?: string;
  jumpTopicId?: string;
  jumpMessageId?: string;
  istTimestamp?: string;
  read: boolean;
  createdAt?: unknown;
}

export interface DivisionMessageDoc {
  id: string;
  divisionId: DivisionId;
  authorCharId: string;
  authorOwnerUid: string;
  authorName: string;
  authorRoleColor?: string;
  body: string;
  flagged: boolean;
  createdAt?: unknown;
}

export interface CourseStatusDoc {
  id: string;
  title: string;
  code: string;
  instructorCharId: string;
  instructorOwnerUid: string;
  instructorName: string;
  currentTermWeek: number;
  lastPostedWeek: number;
  noticeSentAt?: string;
  status: 'current' | 'notice_sent' | 'probation';
  updatedAt?: unknown;
}

export type AppSection =
  | 'overview'
  | 'profile'
  | 'bank'
  | 'jobs'
  | 'clubs'
  | 'divisions'
  | 'chronicle'
  | 'mail'
  | 'admin';
