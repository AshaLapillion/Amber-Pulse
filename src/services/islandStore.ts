import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { CharacterDoc, UserAccountDoc } from '../types/domain';
import {
  DEFAULT_EXTENDED_STATE,
  type AssignmentSubmissionDoc,
  type CharacterExtendedState,
  type ChatMessageDoc,
  type CourseDesignDoc,
  type ForumTopicDoc,
  type LocationChatMessageDoc,
  type TradeGiftDoc,
} from '../types/extended';
import { isFounderEmail, MEDIA_ASSETS } from '../data/constants';

// Safe client-side persisted store for extended island gameplay modules (mirrored locally so Prompt 2-4
// features respond instantaneously even before additional Firestore rules are redeployed).
const STORAGE_PREFIX = 'amber_pulse_v2_';

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function loadCharacterExtended(charId: string, isFounder: boolean): CharacterExtendedState {
  const fallback = DEFAULT_EXTENDED_STATE(isFounder);
  const stored = readLocal<Partial<CharacterExtendedState>>(`ext_${charId}`, {});
  return { ...fallback, ...stored };
}

export function saveCharacterExtended(charId: string, next: CharacterExtendedState): void {
  writeLocal(`ext_${charId}`, next);
}

export function loadGlobalChat(): ChatMessageDoc[] {
  return readLocal<ChatMessageDoc[]>('global_chat', [
    {
      id: 'welcome_chat_1',
      authorCharId: 'asha_lapillion_founder',
      authorOwnerUid: 'founder',
      authorName: 'Asha Lapillion',
      roleColor: '#B91C1C',
      isEmote: false,
      text: 'Welcome to Amber Pulse on Isla Veridian! Use /me for emotes, pick a club color beside the input, and watch for random trivia dilemmas.',
      createdAtMs: Date.now() - 1000 * 60 * 15,
    },
  ]);
}

export function saveGlobalChat(msgs: ChatMessageDoc[]): void {
  writeLocal('global_chat', msgs.slice(-80));
}

export function loadForumTopics(): ForumTopicDoc[] {
  return readLocal<ForumTopicDoc[]>('forum_topics', [
    {
      id: 'topic_welcome_plaza',
      zoneId: 'main_street',
      zoneName: 'Main Street Promenade',
      title: 'Arrival Morning at Main Street Promenade',
      body: '*Warm mist curls off the basalt ridges as the first tram glides along the timber promenade, lanterns flickering gently in the humid dawn.*\n\n**Welcome to Isla Veridian, everyone!** @Asha Lapillion waves from the promenade rail beside Sable, ready to greet new arrivals. *Use *italics* for actions, **bold** for dialogue, and write 150+ characters (2-minute cooldown per character) to earn +70 XP per qualifying post.*',
      authorCharId: 'asha_lapillion_founder',
      authorName: 'Asha Lapillion',
      authorAvatar: MEDIA_ASSETS.ashaAvatar,
      authorRoleColor: '#B91C1C',
      authorAcademicYear: 4,
      ridingMount: 'Sable (Parasaurolophus)',
      signature: 'Asha Lapillion — Park Operations Director',
      privacy: 'open',
      invitedCharIds: [],
      status: 'active',
      istTimestamp: 'Term 1 Opening · IST',
      createdAtMs: Date.now() - 1000 * 60 * 120,
      replies: [],
    },
  ]);
}

export function saveForumTopics(topics: ForumTopicDoc[]): void {
  writeLocal('forum_topics', topics.slice(0, 120));
}

export function loadLocationChats(): Record<string, LocationChatMessageDoc[]> {
  return readLocal<Record<string, LocationChatMessageDoc[]>>('location_chats', {});
}

export function saveLocationChats(chats: Record<string, LocationChatMessageDoc[]>): void {
  const trimmed: Record<string, LocationChatMessageDoc[]> = {};
  for (const [zoneId, list] of Object.entries(chats)) {
    trimmed[zoneId] = list.slice(-60);
  }
  writeLocal('location_chats', trimmed);
}

export function loadSubmissions(): AssignmentSubmissionDoc[] {
  return readLocal<AssignmentSubmissionDoc[]>('academy_submissions', [
    {
      id: 'sub_sample_1',
      courseId: 'care_egg_hatch',
      courseCode: 'CAR-303',
      courseTitle: 'Dino Care + Training & Egg Incubation',
      week: 1,
      isExam: false,
      studentCharId: 'demo_student',
      studentOwnerUid: 'demo',
      studentName: 'Elena Vance',
      isVipStudent: true,
      content: 'Checked incubator humidity logs every morning, calibrated warm straw bedding, and documented gentle vocalization cues to calm newly hatched companions.',
      status: 'pending',
      payoutWallet: 10,
      payoutXp: 40,
      createdAtMs: Date.now() - 1000 * 60 * 40,
    },
  ]);
}

export function saveSubmissions(subs: AssignmentSubmissionDoc[]): void {
  writeLocal('academy_submissions', subs.slice(0, 150));
}

export function loadCourseDesigns(): Record<string, CourseDesignDoc> {
  return readLocal<Record<string, CourseDesignDoc>>('course_designs', {});
}

export function saveCourseDesigns(designs: Record<string, CourseDesignDoc>): void {
  writeLocal('course_designs', designs);
}

export function loadTrades(): TradeGiftDoc[] {
  return readLocal<TradeGiftDoc[]>('trades_log', []);
}

export function saveTrades(trades: TradeGiftDoc[]): void {
  writeLocal('trades_log', trades.slice(0, 60));
}

export interface CustomTriviaEntry {
  id: string;
  tier: 'easy' | 'medium' | 'hard';
  payout: 8 | 14 | 20;
  question: string;
  answer: string;
  hint: string;
}

export function loadCustomTrivia(): CustomTriviaEntry[] {
  return readLocal<CustomTriviaEntry[]>('custom_trivia', []);
}

export function saveCustomTrivia(items: CustomTriviaEntry[]): void {
  writeLocal('custom_trivia', items);
}

export interface SpotlightState {
  playerOfWeekName: string;
  playerOfWeekNote: string;
  randomWinnerName: string;
  randomWinnerDate: string;
  lastRandomPickWeekKey: string;
}

export function loadSpotlight(): SpotlightState {
  return readLocal<SpotlightState>('weekly_spotlight', {
    playerOfWeekName: 'Asha Lapillion',
    playerOfWeekNote: 'Founding Park Operations Director leading Term 1 launch across Isla Veridian.',
    randomWinnerName: 'Asha Lapillion',
    randomWinnerDate: 'Term 1 · IST',
    lastRandomPickWeekKey: '',
  });
}

export function saveSpotlight(s: SpotlightState): void {
  writeLocal('weekly_spotlight', s);
}

export function loadWeatherIndex(): number {
  return readLocal<number>('weather_idx', 0);
}

export function saveWeatherIndex(idx: number): void {
  writeLocal('weather_idx', idx);
}

export async function awardCharacterWalletAndXp(
  char: CharacterDoc,
  deltaWallet: number,
  deltaXp: number,
  txNote: string,
  kind: 'bonus' | 'job_salary' | 'adjustment' = 'bonus',
  vipBonus = false,
): Promise<{ wallet: number; xp: number; level: number; xpAwarded: number }> {
  const effectiveXp = deltaXp > 0 && vipBonus ? Math.round(deltaXp * 1.15) : deltaXp;
  const nextWallet = Math.max(0, Number((char.wallet + deltaWallet).toFixed(2)));
  const nextXp = Math.max(0, char.xp + effectiveXp);
  const nextLevel = Math.max(1, Math.floor(nextXp / 1000) + 1);

  try {
    await updateDoc(doc(db, 'characters', char.id), {
      wallet: nextWallet,
      xp: nextXp,
      level: nextLevel,
      updatedAt: serverTimestamp(),
    });
    if (deltaWallet !== 0) {
      await addDoc(collection(db, 'characters', char.id, 'transactions'), {
        ownerUid: char.ownerUid,
        characterId: char.id,
        kind,
        amount: deltaWallet,
        note: txNote.slice(0, 200),
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    console.warn('Wallet/XP sync warning:', err);
  }
  return { wallet: nextWallet, xp: nextXp, level: nextLevel, xpAwarded: effectiveXp };
}

export async function adminToggleUserVip(
  targetOwnerUid: string,
  isVip: boolean,
  permanentFree = false,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', targetOwnerUid), {
      isVip,
      vipPermanentFree: permanentFree,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Admin VIP toggle warning:', err);
  }
}

export async function callAiTranslate(text: string): Promise<{
  isEnglish: boolean;
  detectedLanguage: string;
  translatedText: string;
}> {
  const res = await fetch('/api/ai/translate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Translation failed (HTTP ${res.status})`);
  }
  return res.json();
}

export async function callAiGradeTrivia(
  question: string,
  expectedAnswer: string,
  playerAnswer: string,
): Promise<{ correct: boolean; feedback: string }> {
  const res = await fetch('/api/ai/grade-trivia', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, expectedAnswer, playerAnswer }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Grading failed (HTTP ${res.status})`);
  }
  return res.json();
}

export function isEffectiveFounder(account: UserAccountDoc | null): boolean {
  return Boolean(account?.isFounder || isFounderEmail(account?.email));
}

// Keep unused imports referenced safely if needed later
export { getDoc, getDocs, limit, orderBy, query, setDoc, where };
