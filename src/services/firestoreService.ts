import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  CORE_JOB_ROLES,
  DAILY_CHECKIN_REWARD,
  DIVISION_MAP,
  isFounderEmail,
  MEDIA_ASSETS,
  PROFILE_EDIT_FEE,
  VIP_EDIT_PERK_FEE,
  WEEKLY_ALLOWANCE,
} from '../data/constants';
import type {
  CharacterDoc,
  ClubDoc,
  ClubMembershipDoc,
  CourseStatusDoc,
  DivisionId,
  DivisionMessageDoc,
  JobApplicationDoc,
  JobRoleDoc,
  JobSlot,
  NewsArticleDoc,
  RelationshipDoc,
  SiteMessageDoc,
  StoryLogEntry,
  TransactionDoc,
  UserAccountDoc,
} from '../types/domain';
import { getBankInterestTier, getIstSnapshot } from '../utils/istTime';

const makeSafeId = (prefix: string) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export function isFounderUser(user: User | null): boolean {
  return isFounderEmail(user?.email);
}

export async function ensureMasterAccount(user: User): Promise<{
  account: UserAccountDoc;
  isAdmin: boolean;
  founderCharacterId?: string;
}> {
  const userRef = doc(db, 'users', user.uid);
  const founder = isFounderUser(user);
  const ist = getIstSnapshot();

  let account: UserAccountDoc;
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const payload = {
        uid: user.uid,
        email: (user.email || '').slice(0, 200),
        displayName: (user.displayName || (founder ? 'Asha Lapillion' : 'Island Explorer')).slice(0, 80),
        isFounder: founder,
        isVip: founder,
        vipPermanentFree: founder,
        rulesAccepted: founder,
        lastAdminLoginDateKey: founder ? ist.dateKey : '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, payload);
      account = { ...payload };
    } else {
      account = snap.data() as UserAccountDoc;
      if (founder) {
        const updates: Record<string, unknown> = {
          lastAdminLoginDateKey: ist.dateKey,
          updatedAt: serverTimestamp(),
        };
        if (!account.isFounder) updates.isFounder = true;
        if (!account.isVip) updates.isVip = true;
        if (!account.vipPermanentFree) updates.vipPermanentFree = true;
        await updateDoc(userRef, updates);
        account = { ...account, isFounder: true, isVip: true, vipPermanentFree: true, lastAdminLoginDateKey: ist.dateKey };
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }

  // Check trusted admin doc
  let isAdmin = founder;
  if (founder) {
    try {
      const adminRef = doc(db, 'admins', user.uid);
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          uid: user.uid,
          title: 'Park Operations Director',
          grantedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `admins/${user.uid}`);
    }
  } else {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      isAdmin = adminSnap.exists();
    } catch {
      isAdmin = false;
    }
  }

  let founderCharacterId: string | undefined;
  if (founder) {
    founderCharacterId = await ensureFounderCharacterAndSeed(user);
    if (account.activeCharacterId !== founderCharacterId && !account.activeCharacterId) {
      await setActiveCharacter(user.uid, founderCharacterId);
      account = { ...account, activeCharacterId: founderCharacterId };
    }
  }

  return { account, isAdmin, founderCharacterId };
}

async function ensureFounderCharacterAndSeed(user: User): Promise<string> {
  const ist = getIstSnapshot();
  const baseCharId = 'asha_lapillion_founder';
  let charId = baseCharId;
  let charRef = doc(db, 'characters', charId);

  try {
    let snap = await getDoc(charRef);
    if (snap.exists() && snap.data()?.ownerUid !== user.uid) {
      charId = `${baseCharId}_${user.uid.slice(0, 12)}`;
      charRef = doc(db, 'characters', charId);
      snap = await getDoc(charRef);
    }
    if (!snap.exists()) {
      const founderSlot: JobSlot = {
        roleId: 'council_admin',
        roleName: 'Park Operations Director',
        colorHex: '#B91C1C',
        weeklyPay: 200,
        monthlyPay: 0,
        payLabel: '$200/wk',
        status: 'active',
        missedMonthsCount: 0,
      };
      await setDoc(charRef, {
        ownerUid: user.uid,
        name: 'Asha Lapillion',
        avatarUrl: MEDIA_ASSETS.ashaAvatar,
        age: 26,
        birthday: 'May 14',
        academicYear: 4,
        xp: 24500,
        level: 25,
        wallet: 2000,
        bankBalance: 240,
        bankInterestRate: 25,
        lastLoginWeekKey: ist.weekKey,
        lastLoginDateKey: ist.dateKey,
        lastAllowanceWeekKey: ist.weekKey,
        lastDailyCheckInDateKey: '',
        lastInterestWeekKey: ist.weekKey,
        divisionId: 'chronicle_scholars',
        location: 'Observatory Plaza',
        equippedDinoMount: 'Sable (Parasaurolophus)',
        statusItem: 'Park Operations Director',
        vipDisplay: true,
        bio: 'Founder and Park Operations Director of Amber Pulse on Isla Veridian. Dedicated to keeping the island welcoming, creative, and safe for every explorer.',
        backstory: 'After charting the northern fern basin, Asha helped establish the five divisions of Isla Veridian, the Island Bank cooperative, and the 13-week academy curriculum.',
        idCardNote: 'ID #IV-0001 · Founder Clearance · Permanent VIP',
        referencesNote: 'Official site creator & primary admin contact for daily absence reports.',
        familyNote: 'Founding steward of Mesozoic Horizon.',
        houseName: 'Observatory Ridge Residence',
        jobSlots: [founderSlot],
        clubIds: [],
        inventory: [
          { id: 'inv_1', name: 'Director’s Amber Signet', category: 'badge', quantity: 1, note: 'Founder emblem' },
          { id: 'inv_2', name: 'Isla Veridian Field Atlas', category: 'textbook', quantity: 1, note: 'Complete term edition' },
          { id: 'inv_3', name: 'Lagoon Sea Bass', category: 'fish', quantity: 2, note: 'Caught at Fisherman’s Wharf' },
          { id: 'inv_4', name: 'Herbivore Trail Ration', category: 'meal', quantity: 3, note: 'Stable feed bundle' },
        ],
        storyLog: [
          {
            id: 'story_1',
            title: 'First Dawn at Observatory Plaza',
            content: 'Rode Sable along the misty basalt overlook as the first term bell chimed across Isla Veridian.',
            dinoName: 'Sable',
            dateLabel: ist.dateLabel,
          },
        ],
        dinosaurStable: [
          { id: 'dino_1', name: 'Sable', species: 'Parasaurolophus', stage: 'Adult', mood: 'Calm', rideable: true },
          { id: 'dino_2', name: 'Pip', species: 'Compsognathus', stage: 'Juvenile', mood: 'Curious', rideable: false },
        ],
        certificates: ['Park Operations Charter', 'Founding Genetics Orientation', 'Mount Stewardship III'],
        dailyFishCount: 0,
        weeklyHintCount: 0,
        primaryRoleColor: '#B91C1C',
        hasOfficialJob: true,
        muted: false,
        warningsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `characters/${charId}`);
  }

  // Seed core job roles & initial bulletins once (idempotent checks)
  try {
    const roleCheck = await getDoc(doc(db, 'jobRoles', CORE_JOB_ROLES[0].id));
    if (!roleCheck.exists()) {
      const batch = writeBatch(db);
      for (const role of CORE_JOB_ROLES) {
        batch.set(doc(db, 'jobRoles', role.id), {
          name: role.name,
          description: role.description,
          weeklyPay: role.weeklyPay,
          monthlyPay: role.monthlyPay,
          payLabel: role.payLabel,
          colorHex: role.colorHex,
          isCoreRole: true,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }

    const newsCheck = await getDoc(doc(db, 'news', 'welcome_term_1'));
    if (!newsCheck.exists()) {
      const batch = writeBatch(db);
      batch.set(doc(db, 'news', 'welcome_term_1'), {
        title: 'Welcome to Term 1 on Isla Veridian',
        summary:
          'Amber Pulse is open on Island Standard Time (IST). Create unlimited human character sub-accounts, claim your $20 weekly allowance and $1 daily check-in, and explore the five Park Divisions.',
        category: 'term_update',
        authorCharId: charId,
        authorOwnerUid: user.uid,
        authorName: 'Asha Lapillion',
        authorRoleColor: '#B91C1C',
        monthKey: ist.monthKey,
        published: true,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'news', 'bank_tiers_open'), {
        title: 'Island Bank Tiered Interest Now Active (10%–25%)',
        summary:
          'Save inside the Island Bank to raise your weekly interest rate by +2% for every $30 deposited, up to 25% max at $240+. Remember to log in each 7-day IST week to collect interest.',
        category: 'bulletin',
        authorCharId: charId,
        authorOwnerUid: user.uid,
        authorName: 'Asha Lapillion',
        authorRoleColor: '#B91C1C',
        monthKey: ist.monthKey,
        published: true,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
    }

    // Seed one starter approved club & one starter course for Admin demo tracking
    const clubCheck = await getDoc(doc(db, 'clubs', 'amber_botany_society'));
    if (!clubCheck.exists()) {
      await setDoc(doc(db, 'clubs', 'amber_botany_society'), {
        name: 'Amber Botany Society',
        description: 'Field sketchers and greenhouse enthusiasts cataloging prehistoric ferns across Isla Veridian.',
        hexColor: '#0F766E',
        founderCharId: charId,
        founderOwnerUid: user.uid,
        founderName: 'Asha Lapillion',
        status: 'approved',
        memberCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const courseCheck = await getDoc(doc(db, 'courses', 'course_bio_101'));
    if (!courseCheck.exists()) {
      await setDoc(doc(db, 'courses', 'course_bio_101'), {
        title: 'Paleo-Botany Foundations',
        code: 'BIO-101',
        instructorCharId: charId,
        instructorOwnerUid: user.uid,
        instructorName: 'Asha Lapillion',
        currentTermWeek: ist.termWeek,
        lastPostedWeek: ist.termWeek,
        status: 'current',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.warn('Optional starter seed skipped:', error);
  }

  return charId;
}

export async function setActiveCharacter(uid: string, characterId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      activeCharacterId: characterId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateMasterRulesAccepted(uid: string, displayName: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      rulesAccepted: true,
      displayName: displayName.trim().slice(0, 80) || 'Island Explorer',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function createCharacter(params: {
  ownerUid: string;
  name: string;
  age: number;
  birthday: string;
  divisionId: DivisionId;
  bio: string;
  backstory: string;
  avatarUrl?: string;
}): Promise<CharacterDoc> {
  const ist = getIstSnapshot();
  const id = makeSafeId('char');
  const divMeta = DIVISION_MAP[params.divisionId];
  const payload = {
    ownerUid: params.ownerUid,
    name: params.name.trim().slice(0, 60),
    avatarUrl: (params.avatarUrl || '').slice(0, 400),
    age: Math.max(13, Math.min(120, Math.round(params.age))),
    birthday: params.birthday.trim().slice(0, 30),
    academicYear: 1,
    xp: 0,
    level: 1,
    wallet: WEEKLY_ALLOWANCE,
    bankBalance: 0,
    bankInterestRate: 10,
    lastLoginWeekKey: ist.weekKey,
    lastLoginDateKey: ist.dateKey,
    lastAllowanceWeekKey: ist.weekKey,
    lastDailyCheckInDateKey: '',
    lastInterestWeekKey: ist.weekKey,
    divisionId: params.divisionId,
    location: divMeta.loungeName,
    equippedDinoMount: '',
    statusItem: 'Island Newcomer',
    vipDisplay: false,
    bio: params.bio.trim().slice(0, 1500),
    backstory: params.backstory.trim().slice(0, 2500),
    idCardNote: `${divMeta.shortName} Trainee · Year 1`,
    referencesNote: '',
    familyNote: '',
    houseName: `${divMeta.shortName} Quarters`,
    jobSlots: [],
    clubIds: [],
    inventory: [
      { id: 'starter_guide', name: 'Isla Veridian Field Handbook', category: 'textbook' as const, quantity: 1, note: 'Orientation textbook' },
    ],
    storyLog: [],
    dinosaurStable: [],
    certificates: [],
    dailyFishCount: 0,
    weeklyHintCount: 0,
    primaryRoleColor: divMeta.colorHex,
    hasOfficialJob: false,
    muted: false,
    warningsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'characters', id), payload);
    batch.set(doc(db, 'characters', id, 'transactions', makeSafeId('tx')), {
      ownerUid: params.ownerUid,
      characterId: id,
      kind: 'allowance',
      amount: WEEKLY_ALLOWANCE,
      note: `Starter weekly allowance (${ist.weekKey} IST)`,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', params.ownerUid), {
      activeCharacterId: id,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `characters/${id}`);
  }

  return { id, ...payload };
}

export async function fetchMyCharacters(uid: string): Promise<CharacterDoc[]> {
  try {
    const q = query(collection(db, 'characters'), where('ownerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CharacterDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'characters');
  }
}

export async function fetchAllCharacters(maxCount = 200): Promise<CharacterDoc[]> {
  try {
    const q = query(collection(db, 'characters'), where('academicYear', '>=', 1), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CharacterDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'characters');
  }
}

export async function fetchCharacterTransactions(characterId: string): Promise<TransactionDoc[]> {
  try {
    const q = query(
      collection(db, 'characters', characterId, 'transactions'),
      orderBy('createdAt', 'desc'),
      limit(40),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TransactionDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `characters/${characterId}/transactions`);
  }
}

/**
 * Syncs weekly IST login rule, awards $20 weekly allowance once per 7-day IST week,
 * and pays out tiered Island Bank interest (10%-25%) ONLY if logged in during the week.
 */
export async function syncCharacterWeeklyEconomy(char: CharacterDoc): Promise<{
  allowancePaid: number;
  interestPaid: number;
  interestFrozen: boolean;
}> {
  const ist = getIstSnapshot();
  const tier = getBankInterestTier(char.bankBalance);
  let allowancePaid = 0;
  let interestPaid = 0;
  let interestFrozen = false;

  const updates: Record<string, unknown> = {
    lastLoginDateKey: ist.dateKey,
    lastLoginWeekKey: ist.weekKey,
    bankInterestRate: tier.rate,
    updatedAt: serverTimestamp(),
  };

  let newWallet = char.wallet;
  let newBank = char.bankBalance;
  const txEntries: Array<{ kind: TransactionDoc['kind']; amount: number; note: string }> = [];

  if (char.lastAllowanceWeekKey !== ist.weekKey) {
    allowancePaid = WEEKLY_ALLOWANCE;
    newWallet += allowancePaid;
    updates.wallet = newWallet;
    updates.lastAllowanceWeekKey = ist.weekKey;
    txEntries.push({
      kind: 'allowance',
      amount: allowancePaid,
      note: `Weekly site allowance (${ist.weekKey} IST)`,
    });
  }

  // Mandatory Weekly Login Rule for bank interest
  if (char.lastInterestWeekKey && char.lastInterestWeekKey !== ist.weekKey) {
    const wasActivePrevious = Boolean(char.lastLoginWeekKey);
    if (wasActivePrevious && char.bankBalance > 0) {
      interestPaid = Number(((char.bankBalance * tier.rate) / 100).toFixed(2));
      newBank = Number((char.bankBalance + interestPaid).toFixed(2));
      const newTier = getBankInterestTier(newBank);
      updates.bankBalance = newBank;
      updates.bankInterestRate = newTier.rate;
      updates.lastInterestWeekKey = ist.weekKey;
      txEntries.push({
        kind: 'interest',
        amount: interestPaid,
        note: `Weekly Island Bank interest (${tier.rate}% tier)`,
      });
    } else if (!wasActivePrevious) {
      interestFrozen = true;
      updates.lastInterestWeekKey = ist.weekKey;
    } else {
      updates.lastInterestWeekKey = ist.weekKey;
    }
  } else if (!char.lastInterestWeekKey) {
    updates.lastInterestWeekKey = ist.weekKey;
  }

  const needsWrite =
    char.lastLoginDateKey !== ist.dateKey ||
    char.lastLoginWeekKey !== ist.weekKey ||
    allowancePaid > 0 ||
    interestPaid > 0 ||
    char.bankInterestRate !== tier.rate;

  if (!needsWrite) {
    return { allowancePaid: 0, interestPaid: 0, interestFrozen: false };
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'characters', char.id), updates);
    for (const tx of txEntries) {
      batch.set(doc(db, 'characters', char.id, 'transactions', makeSafeId('tx')), {
        ownerUid: char.ownerUid,
        characterId: char.id,
        kind: tx.kind,
        amount: tx.amount,
        note: tx.note,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `characters/${char.id}`);
  }

  return { allowancePaid, interestPaid, interestFrozen };
}

export async function claimDailyCheckIn(char: CharacterDoc): Promise<void> {
  const ist = getIstSnapshot();
  if (char.lastDailyCheckInDateKey === ist.dateKey) return;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'characters', char.id), {
      wallet: Number((char.wallet + DAILY_CHECKIN_REWARD).toFixed(2)),
      lastDailyCheckInDateKey: ist.dateKey,
      lastLoginDateKey: ist.dateKey,
      lastLoginWeekKey: ist.weekKey,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'characters', char.id, 'transactions', makeSafeId('tx')), {
      ownerUid: char.ownerUid,
      characterId: char.id,
      kind: 'daily_checkin',
      amount: DAILY_CHECKIN_REWARD,
      note: `Daily check-in reward (${ist.dateKey} IST)`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `characters/${char.id}`);
  }
}

export async function bankTransfer(
  char: CharacterDoc,
  direction: 'deposit' | 'withdraw',
  rawAmount: number,
): Promise<{ newRate: number }> {
  const amount = Number(rawAmount.toFixed(2));
  if (amount <= 0 || Number.isNaN(amount)) {
    throw new Error('Enter a valid positive amount.');
  }
  if (direction === 'deposit' && amount > char.wallet) {
    throw new Error('Insufficient wallet balance for this deposit.');
  }
  if (direction === 'withdraw' && amount > char.bankBalance) {
    throw new Error('Insufficient Island Bank balance for this withdrawal.');
  }

  const nextWallet =
    direction === 'deposit' ? Number((char.wallet - amount).toFixed(2)) : Number((char.wallet + amount).toFixed(2));
  const nextBank =
    direction === 'deposit'
      ? Number((char.bankBalance + amount).toFixed(2))
      : Number((char.bankBalance - amount).toFixed(2));
  const nextTier = getBankInterestTier(nextBank);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'characters', char.id), {
      wallet: nextWallet,
      bankBalance: nextBank,
      bankInterestRate: nextTier.rate,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'characters', char.id, 'transactions', makeSafeId('tx')), {
      ownerUid: char.ownerUid,
      characterId: char.id,
      kind: direction,
      amount: direction === 'deposit' ? -amount : amount,
      note:
        direction === 'deposit'
          ? `Deposited into Island Bank (${nextTier.rate}% tier)`
          : `Withdrew from Island Bank (${nextTier.rate}% tier)`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `characters/${char.id}`);
  }
  return { newRate: nextTier.rate };
}

export async function saveFreeProfileEdits(
  char: CharacterDoc,
  fields: {
    name: string;
    avatarUrl: string;
    bio: string;
    backstory: string;
    idCardNote: string;
    referencesNote: string;
    familyNote: string;
    location: string;
    equippedDinoMount: string;
  },
  allCharacters: CharacterDoc[] = [],
): Promise<void> {
  const cleanName = fields.name.trim();
  const isDuplicate = allCharacters.some(
    (c) => c.id !== char.id && c.name.trim().toLowerCase() === cleanName.toLowerCase(),
  );
  if (isDuplicate) {
    throw new Error('Another character already has this exact full name. Sharing last names is welcome, but full names must be unique!');
  }
  try {
    await updateDoc(doc(db, 'characters', char.id), {
      name: cleanName.slice(0, 60) || char.name,
      avatarUrl: fields.avatarUrl.trim().slice(0, 400) || char.avatarUrl,
      bio: fields.bio.trim().slice(0, 1500),
      backstory: fields.backstory.trim().slice(0, 2500),
      idCardNote: fields.idCardNote.trim().slice(0, 400),
      referencesNote: fields.referencesNote.trim().slice(0, 600),
      familyNote: fields.familyNote.trim().slice(0, 600),
      location: fields.location.trim().slice(0, 80) || char.location,
      equippedDinoMount: fields.equippedDinoMount.trim().slice(0, 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `characters/${char.id}`);
  }
}

export async function savePaidProfileEdits(
  char: CharacterDoc,
  account: UserAccountDoc,
  fields: {
    age: number;
    birthday: string;
    academicYear: number;
    statusItem: string;
    vipDisplay: boolean;
  },
  hasActiveVip = false,
): Promise<{ feeCharged: number }> {
  const hasVipPerk = account.vipPermanentFree || account.isVip || hasActiveVip;
  const fee = account.vipPermanentFree ? 0 : hasVipPerk ? VIP_EDIT_PERK_FEE : PROFILE_EDIT_FEE;
  if (fee > char.wallet) {
    throw new Error(`You need $${fee} in ${char.name}’s wallet to save these protected profile edits.`);
  }
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'characters', char.id), {
      age: Math.max(13, Math.min(120, Math.round(fields.age))),
      birthday: fields.birthday.trim().slice(0, 30),
      academicYear: Math.max(1, Math.min(20, Math.round(fields.academicYear))),
      statusItem: fields.statusItem.trim().slice(0, 60),
      vipDisplay: fields.vipDisplay,
      wallet: Number((char.wallet - fee).toFixed(2)),
      updatedAt: serverTimestamp(),
    });
    if (fee > 0) {
      batch.set(doc(db, 'characters', char.id, 'transactions', makeSafeId('tx')), {
        ownerUid: char.ownerUid,
        characterId: char.id,
        kind: 'profile_edit_fee',
        amount: -fee,
        note: hasVipPerk ? 'Protected profile edit (VIP $5 perk)' : 'Protected profile edit ($7 fee)',
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return { feeCharged: fee };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `characters/${char.id}`);
  }
}

export async function addStoryLogEntry(char: CharacterDoc, entry: Omit<StoryLogEntry, 'id' | 'dateLabel'>): Promise<void> {
  const ist = getIstSnapshot();
  const nextEntry: StoryLogEntry = {
    id: makeSafeId('story'),
    title: entry.title.trim().slice(0, 80),
    content: entry.content.trim().slice(0, 500),
    dinoName: entry.dinoName?.trim().slice(0, 60) || '',
    dateLabel: ist.dateLabel,
  };
  const nextLog = [nextEntry, ...(char.storyLog || [])].slice(0, 40);
  try {
    await updateDoc(doc(db, 'characters', char.id), {
      storyLog: nextLog,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `characters/${char.id}`);
  }
}

// Relationships
export async function fetchRelationships(): Promise<RelationshipDoc[]> {
  try {
    const q = query(
      collection(db, 'relationships'),
      where('status', 'in', ['pending', 'approved', 'rejected']),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RelationshipDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'relationships');
  }
}

export async function sendRelationshipRequest(
  from: CharacterDoc,
  to: CharacterDoc,
  relationType: RelationshipDoc['relationType'],
  note: string,
): Promise<void> {
  try {
    await addDoc(collection(db, 'relationships'), {
      fromCharId: from.id,
      fromOwnerUid: from.ownerUid,
      fromName: from.name,
      toCharId: to.id,
      toOwnerUid: to.ownerUid,
      toName: to.name,
      relationType,
      note: note.trim().slice(0, 240),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'relationships');
  }
}

export async function respondRelationshipRequest(
  relId: string,
  decision: 'approved' | 'rejected',
): Promise<void> {
  try {
    await updateDoc(doc(db, 'relationships', relId), {
      status: decision,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `relationships/${relId}`);
  }
}

// Job Roles & Applications
export async function fetchJobRoles(): Promise<JobRoleDoc[]> {
  try {
    const q = query(collection(db, 'jobRoles'), where('weeklyPay', '>=', 0), limit(50));
    const snap = await getDocs(q);
    if (snap.empty) {
      return CORE_JOB_ROLES.map((r) => ({ ...r, createdAt: null }));
    }
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<JobRoleDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'jobRoles');
  }
}

export async function createCustomJobRole(params: {
  name: string;
  description: string;
  weeklyPay: number;
  colorHex: string;
}): Promise<void> {
  const capped = Math.max(0, Math.min(100, Math.round(params.weeklyPay)));
  const id = makeSafeId('role');
  try {
    await setDoc(doc(db, 'jobRoles', id), {
      name: params.name.trim().slice(0, 60),
      description: params.description.trim().slice(0, 400),
      weeklyPay: capped,
      monthlyPay: 0,
      payLabel: `$${capped}/wk`,
      colorHex: /^#[0-9a-fA-F]{6}$/.test(params.colorHex) ? params.colorHex : '#0F766E',
      isCoreRole: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `jobRoles/${id}`);
  }
}

export async function fetchJobApplications(uid: string, isAdmin: boolean): Promise<JobApplicationDoc[]> {
  try {
    const q = isAdmin
      ? query(collection(db, 'jobApplications'), limit(100))
      : query(collection(db, 'jobApplications'), where('ownerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<JobApplicationDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'jobApplications');
  }
}

export async function applyForJob(char: CharacterDoc, role: JobRoleDoc, pitch: string): Promise<void> {
  if ((char.jobSlots || []).length >= 3) {
    throw new Error(`${char.name} already holds 3 active official site jobs (maximum reached).`);
  }
  try {
    await addDoc(collection(db, 'jobApplications'), {
      characterId: char.id,
      ownerUid: char.ownerUid,
      characterName: char.name,
      roleId: role.id,
      roleName: role.name,
      pitch: pitch.trim().slice(0, 600),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'jobApplications');
  }
}

export async function reviewJobApplication(
  app: JobApplicationDoc,
  role: JobRoleDoc | undefined,
  decision: 'approved' | 'rejected',
): Promise<void> {
  try {
    if (decision === 'rejected') {
      await updateDoc(doc(db, 'jobApplications', app.id), {
        status: 'rejected',
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const charRef = doc(db, 'characters', app.characterId);
    const charSnap = await getDoc(charRef);
    if (!charSnap.exists()) return;
    const charData = charSnap.data() as Omit<CharacterDoc, 'id'>;
    const existingSlots = charData.jobSlots || [];
    if (existingSlots.length >= 3) {
      throw new Error('This character already has 3 filled job slots.');
    }
    if (existingSlots.some((s) => s.roleId === app.roleId)) {
      throw new Error('This character already holds that role.');
    }
    const newSlot: JobSlot = {
      roleId: app.roleId,
      roleName: role?.name || app.roleName,
      colorHex: role?.colorHex || '#0F766E',
      weeklyPay: role?.weeklyPay ?? 0,
      monthlyPay: role?.monthlyPay ?? 0,
      payLabel: role?.payLabel || '$20/wk allowance',
      status: 'active',
      missedMonthsCount: 0,
    };
    const nextSlots = [...existingSlots, newSlot];
    const batch = writeBatch(db);
    batch.update(doc(db, 'jobApplications', app.id), {
      status: 'approved',
      updatedAt: serverTimestamp(),
    });
    batch.update(charRef, {
      jobSlots: nextSlots,
      primaryRoleColor: nextSlots[0].colorHex,
      hasOfficialJob: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `jobApplications/${app.id}`);
  }
}

export async function resignFromJob(char: CharacterDoc, roleId: string, adminOverride = false): Promise<void> {
  const nextSlots = (char.jobSlots || []).filter((s) => s.roleId !== roleId);
  try {
    await updateDoc(doc(db, 'characters', char.id), {
      jobSlots: nextSlots,
      primaryRoleColor: nextSlots.length > 0 ? nextSlots[0].colorHex : DIVISION_MAP[char.divisionId].colorHex,
      hasOfficialJob: nextSlots.length > 0,
      updatedAt: serverTimestamp(),
    });
    if (!adminOverride) {
      const q = query(
        collection(db, 'jobApplications'),
        where('ownerUid', '==', char.ownerUid),
        limit(40),
      );
      const snap = await getDocs(q);
      for (const d of snap.docs) {
        const data = d.data() as JobApplicationDoc;
        if (data.characterId === char.id && data.roleId === roleId && data.status === 'approved') {
          await updateDoc(doc(db, 'jobApplications', d.id), {
            status: 'resigned',
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `characters/${char.id}`);
  }
}

// Admin staff actions: Journalist 2-month check, Instructor 1-week notice & probation, Caretaker warn/mute
export async function issueInstructorNotice(
  sender: CharacterDoc,
  course: CourseStatusDoc,
): Promise<void> {
  const ist = getIstSnapshot();
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'courses', course.id), {
      status: 'notice_sent',
      noticeSentAt: ist.dateKey,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'messages', makeSafeId('msg')), {
      fromCharId: sender.id,
      fromOwnerUid: sender.ownerUid,
      fromName: sender.name,
      toCharId: course.instructorCharId,
      toOwnerUid: course.instructorOwnerUid,
      toName: course.instructorName,
      subject: `1-Week Lesson Notice: ${course.code} ${course.title}`,
      body: `This is your 1-week notice for missing Week ${course.currentTermWeek}'s lesson in ${course.title}. Your $100/week salary is unchanged during this grace window. Please post the lesson within 7 days to avoid probation.`,
      kind: 'probation_notice',
      read: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `courses/${course.id}`);
  }
}

export async function toggleInstructorProbation(
  course: CourseStatusDoc,
  targetChar: CharacterDoc,
  putOnProbation: boolean,
): Promise<void> {
  const ist = getIstSnapshot();
  const nextSlots = (targetChar.jobSlots || []).map((slot) =>
    slot.roleId === 'instructor'
      ? {
          ...slot,
          status: putOnProbation ? ('probation' as const) : ('active' as const),
          probationSince: putOnProbation ? ist.dateKey : '',
          missedLessonWeek: putOnProbation ? course.currentTermWeek : 0,
        }
      : slot,
  );
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'courses', course.id), {
      status: putOnProbation ? 'probation' : 'current',
      lastPostedWeek: putOnProbation ? course.lastPostedWeek : ist.termWeek,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'characters', targetChar.id), {
      jobSlots: nextSlots,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `courses/${course.id}`);
  }
}

export async function evaluateJournalistMonth(
  targetChar: CharacterDoc,
  publishedThisMonth: boolean,
): Promise<{ removed: boolean; paid: number }> {
  const ist = getIstSnapshot();
  const slot = (targetChar.jobSlots || []).find((s) => s.roleId === 'journalist');
  if (!slot) return { removed: false, paid: 0 };

  if (publishedThisMonth) {
    const nextSlots = (targetChar.jobSlots || []).map((s) =>
      s.roleId === 'journalist' ? { ...s, missedMonthsCount: 0, lastArticleMonth: ist.monthKey } : s,
    );
    const batch = writeBatch(db);
    batch.update(doc(db, 'characters', targetChar.id), {
      wallet: Number((targetChar.wallet + 30).toFixed(2)),
      jobSlots: nextSlots,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'characters', targetChar.id, 'transactions', makeSafeId('tx')), {
      ownerUid: targetChar.ownerUid,
      characterId: targetChar.id,
      kind: 'job_salary',
      amount: 30,
      note: `Park Journalist monthly article pay (${ist.monthKey})`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return { removed: false, paid: 30 };
  }

  const missed = (slot.missedMonthsCount || 0) + 1;
  if (missed >= 2) {
    await resignFromJob(targetChar, 'journalist', true);
    return { removed: true, paid: 0 };
  }

  const nextSlots = (targetChar.jobSlots || []).map((s) =>
    s.roleId === 'journalist' ? { ...s, missedMonthsCount: missed } : s,
  );
  await updateDoc(doc(db, 'characters', targetChar.id), {
    jobSlots: nextSlots,
    updatedAt: serverTimestamp(),
  });
  return { removed: false, paid: 0 };
}

export async function moderateCharacter(
  moderator: CharacterDoc,
  target: CharacterDoc,
  action: 'warn' | 'mute' | 'unmute',
  reason: string,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    if (action === 'warn') {
      batch.update(doc(db, 'characters', target.id), {
        warningsCount: (target.warningsCount || 0) + 1,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'messages', makeSafeId('msg')), {
        fromCharId: moderator.id,
        fromOwnerUid: moderator.ownerUid,
        fromName: moderator.name,
        toCharId: target.id,
        toOwnerUid: target.ownerUid,
        toName: target.name,
        subject: 'Official Site Rule Reminder',
        body: reason.trim().slice(0, 1000) || 'Please review the Amber Pulse community rules.',
        kind: 'mod_warning',
        read: false,
        createdAt: serverTimestamp(),
      });
    } else {
      batch.update(doc(db, 'characters', target.id), {
        muted: action === 'mute',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `characters/${target.id}`);
  }
}

// Clubs & Approval Queue
export async function fetchClubs(uid: string, isAdmin: boolean): Promise<ClubDoc[]> {
  try {
    if (isAdmin) {
      const snap = await getDocs(query(collection(db, 'clubs'), limit(100)));
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClubDoc, 'id'>) }));
    }
    const [approvedSnap, mineSnap] = await Promise.all([
      getDocs(query(collection(db, 'clubs'), where('status', '==', 'approved'), limit(80))),
      getDocs(query(collection(db, 'clubs'), where('founderOwnerUid', '==', uid), limit(30))),
    ]);
    const map = new Map<string, ClubDoc>();
    for (const d of approvedSnap.docs) map.set(d.id, { id: d.id, ...(d.data() as Omit<ClubDoc, 'id'>) });
    for (const d of mineSnap.docs) map.set(d.id, { id: d.id, ...(d.data() as Omit<ClubDoc, 'id'>) });
    return Array.from(map.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'clubs');
  }
}

export async function fetchClubMemberships(): Promise<ClubMembershipDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'clubMemberships'), where('clubId', '!=', ''), limit(200)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClubMembershipDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'clubMemberships');
  }
}

export async function submitClubRequest(
  founder: CharacterDoc,
  params: { name: string; description: string; hexColor: string },
  autoApprove = false,
): Promise<void> {
  const id = makeSafeId('club');
  const hex = /^#[0-9a-fA-F]{6}$/.test(params.hexColor) ? params.hexColor : '#15803D';
  try {
    await setDoc(doc(db, 'clubs', id), {
      name: params.name.trim().slice(0, 60),
      description: params.description.trim().slice(0, 500),
      hexColor: hex,
      founderCharId: founder.id,
      founderOwnerUid: founder.ownerUid,
      founderName: founder.name,
      status: autoApprove ? 'approved' : 'pending',
      memberCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `clubs/${id}`);
  }
}

export async function reviewClubRequest(clubId: string, status: 'approved' | 'rejected'): Promise<void> {
  try {
    await updateDoc(doc(db, 'clubs', clubId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `clubs/${clubId}`);
  }
}

export async function joinClub(char: CharacterDoc, club: ClubDoc): Promise<void> {
  const memId = `${club.id}_${char.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'clubMemberships', memId), {
      clubId: club.id,
      characterId: char.id,
      ownerUid: char.ownerUid,
      characterName: char.name,
      clubName: club.name,
      hexColor: club.hexColor,
      joinedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'clubs', club.id), {
      memberCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    const nextClubIds = Array.from(new Set([...(char.clubIds || []), club.id])).slice(0, 100);
    batch.update(doc(db, 'characters', char.id), {
      clubIds: nextClubIds,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `clubMemberships/${memId}`);
  }
}

export async function leaveClub(char: CharacterDoc, club: ClubDoc): Promise<void> {
  const memId = `${club.id}_${char.id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'clubMemberships', memId));
    batch.update(doc(db, 'clubs', club.id), {
      memberCount: Math.max(0, (club.memberCount || 1) - 1),
      updatedAt: serverTimestamp(),
    });
    const nextClubIds = (char.clubIds || []).filter((id) => id !== club.id);
    batch.update(doc(db, 'characters', char.id), {
      clubIds: nextClubIds,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `clubMemberships/${memId}`);
  }
}

// News Board
export async function fetchPublishedNews(): Promise<NewsArticleDoc[]> {
  try {
    const q = query(collection(db, 'news'), where('published', '==', true), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NewsArticleDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'news');
  }
}

export async function publishNewsArticle(
  author: CharacterDoc,
  params: { title: string; summary: string; category: NewsArticleDoc['category'] },
): Promise<void> {
  const ist = getIstSnapshot();
  try {
    await addDoc(collection(db, 'news'), {
      title: params.title.trim().slice(0, 120),
      summary: params.summary.trim().slice(0, 1600),
      category: params.category,
      authorCharId: author.id,
      authorOwnerUid: author.ownerUid,
      authorName: author.name,
      authorRoleColor: author.primaryRoleColor || DIVISION_MAP[author.divisionId].colorHex,
      monthKey: ist.monthKey,
      published: true,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'news');
  }
}

// Mail / Email Tab
export async function fetchMyMessages(uid: string, isAdmin: boolean): Promise<SiteMessageDoc[]> {
  try {
    if (isAdmin) {
      const snap = await getDocs(query(collection(db, 'messages'), limit(100)));
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SiteMessageDoc, 'id'>) }));
    }
    const [inbox, sent] = await Promise.all([
      getDocs(query(collection(db, 'messages'), where('toOwnerUid', '==', uid), limit(60))),
      getDocs(query(collection(db, 'messages'), where('fromOwnerUid', '==', uid), limit(60))),
    ]);
    const map = new Map<string, SiteMessageDoc>();
    for (const d of inbox.docs) map.set(d.id, { id: d.id, ...(d.data() as Omit<SiteMessageDoc, 'id'>) });
    for (const d of sent.docs) map.set(d.id, { id: d.id, ...(d.data() as Omit<SiteMessageDoc, 'id'>) });
    return Array.from(map.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'messages');
  }
}

export async function sendSiteMessage(
  from: CharacterDoc,
  to: CharacterDoc,
  subject: string,
  body: string,
  kind: SiteMessageDoc['kind'] = 'mail',
  meta?: {
    sourceType?: SiteMessageDoc['sourceType'];
    sourceLabel?: string;
    jumpZoneId?: string;
    jumpTopicId?: string;
    jumpMessageId?: string;
    istTimestamp?: string;
  },
): Promise<void> {
  try {
    const payload: Record<string, unknown> = {
      fromCharId: from.id,
      fromOwnerUid: from.ownerUid,
      fromName: from.name,
      toCharId: to.id,
      toOwnerUid: to.ownerUid,
      toName: to.name,
      subject: subject.trim().slice(0, 120),
      body: body.trim().slice(0, 2000),
      kind,
      read: false,
      createdAt: serverTimestamp(),
    };
    if (meta?.sourceType) payload.sourceType = meta.sourceType;
    if (meta?.sourceLabel) payload.sourceLabel = meta.sourceLabel.trim().slice(0, 120);
    if (meta?.jumpZoneId) payload.jumpZoneId = meta.jumpZoneId.trim().slice(0, 80);
    if (meta?.jumpTopicId) payload.jumpTopicId = meta.jumpTopicId.trim().slice(0, 128);
    if (meta?.jumpMessageId) payload.jumpMessageId = meta.jumpMessageId.trim().slice(0, 128);
    if (meta?.istTimestamp) payload.istTimestamp = meta.istTimestamp.trim().slice(0, 60);

    await addDoc(collection(db, 'messages'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'messages');
  }
}

export async function sendMentionNotifications(params: {
  from: CharacterDoc;
  mentionedCharacters: CharacterDoc[];
  sourceType: NonNullable<SiteMessageDoc['sourceType']>;
  sourceLabel: string;
  previewText: string;
  jumpZoneId?: string;
  jumpTopicId?: string;
  jumpMessageId?: string;
}): Promise<number> {
  const ist = getIstSnapshot();
  const istTimestamp = `${ist.dateLabel} · ${ist.timeLabel} IST`;
  const preview = params.previewText.trim().slice(0, 260);
  const targets = params.mentionedCharacters.filter((c) => c.id !== params.from.id);
  if (targets.length === 0) return 0;

  let sent = 0;
  for (const target of targets) {
    try {
      await sendSiteMessage(
        params.from,
        target,
        `@${target.name} mentioned in ${params.sourceLabel}`.slice(0, 120),
        preview || `${params.from.name} tagged you in ${params.sourceLabel}.`,
        'mention',
        {
          sourceType: params.sourceType,
          sourceLabel: params.sourceLabel,
          jumpZoneId: params.jumpZoneId,
          jumpTopicId: params.jumpTopicId,
          jumpMessageId: params.jumpMessageId,
          istTimestamp,
        },
      );
      sent += 1;
    } catch (err) {
      console.warn('Mention notification send failed for', target.name, err);
    }
  }
  return sent;
}

export async function markMessageRead(messageId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'messages', messageId), {
      read: true,
      // Wait: rules check `updatedAt`? Let's verify SiteMessage rule doesn't require updatedAt. Correct!
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `messages/${messageId}`);
  }
}

// Division Lounge Messages
export async function fetchDivisionMessages(divisionId: DivisionId): Promise<DivisionMessageDoc[]> {
  try {
    const q = query(
      collection(db, 'divisionMessages'),
      where('divisionId', '==', divisionId),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DivisionMessageDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'divisionMessages');
  }
}

export async function postDivisionMessage(author: CharacterDoc, body: string): Promise<string | undefined> {
  if (author.muted) {
    throw new Error(`${author.name} is currently muted by a Caretaker and cannot post in the lounge.`);
  }
  const hasJob = Boolean(author.hasOfficialJob && author.jobSlots && author.jobSlots.length > 0);
  const authorRoleColor = hasJob ? (author.primaryRoleColor || DIVISION_MAP[author.divisionId].colorHex) : '#FFFFFF';
  try {
    const ref = await addDoc(collection(db, 'divisionMessages'), {
      divisionId: author.divisionId,
      authorCharId: author.id,
      authorOwnerUid: author.ownerUid,
      authorName: author.name,
      authorRoleColor,
      body: body.trim().slice(0, 1000),
      flagged: false,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'divisionMessages');
    return undefined;
  }
}

export async function flagDivisionMessage(messageId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'divisionMessages', messageId), {
      flagged: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `divisionMessages/${messageId}`);
  }
}

export async function deleteDivisionMessage(messageId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'divisionMessages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `divisionMessages/${messageId}`);
  }
}

export async function fetchCourses(): Promise<CourseStatusDoc[]> {
  try {
    const q = query(collection(db, 'courses'), where('currentTermWeek', '>=', 1), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CourseStatusDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'courses');
  }
}

export async function createCourseTracker(
  instructor: CharacterDoc,
  code: string,
  title: string,
): Promise<void> {
  const ist = getIstSnapshot();
  const id = makeSafeId('course');
  try {
    await setDoc(doc(db, 'courses', id), {
      title: title.trim().slice(0, 80),
      code: code.trim().toUpperCase().slice(0, 20),
      instructorCharId: instructor.id,
      instructorOwnerUid: instructor.ownerUid,
      instructorName: instructor.name,
      currentTermWeek: ist.termWeek,
      lastPostedWeek: Math.max(0, ist.termWeek - 1),
      status: 'current',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `courses/${id}`);
  }
}

export async function adminChangeCharacterDivision(
  target: CharacterDoc,
  nextDivisionId: DivisionId,
): Promise<void> {
  if (target.divisionId === nextDivisionId) return;
  const nextMeta = DIVISION_MAP[nextDivisionId];
  const updates: Record<string, unknown> = {
    divisionId: nextDivisionId,
    updatedAt: serverTimestamp(),
  };
  if (!target.hasOfficialJob) {
    updates.primaryRoleColor = nextMeta.colorHex;
  }
  try {
    await updateDoc(doc(db, 'characters', target.id), updates);
    await addDoc(collection(db, 'characters', target.id, 'transactions'), {
      ownerUid: target.ownerUid,
      characterId: target.id,
      kind: 'adjustment',
      amount: 0,
      note: `Division transfer to ${nextMeta.name} ($3.00 pass)`.slice(0, 200),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `characters/${target.id}`);
  }
}

export async function adminUpdateCharacterDetails(
  target: CharacterDoc,
  fields: {
    academicYear: number;
    statusItem: string;
    jobSlots: JobSlot[];
  },
): Promise<void> {
  const academicYear = Math.max(1, Math.min(20, Math.round(fields.academicYear)));
  const statusItem = fields.statusItem.trim().slice(0, 60) || target.statusItem;
  const jobSlots = fields.jobSlots;
  const primaryRoleColor = jobSlots.length > 0 ? jobSlots[0].colorHex : DIVISION_MAP[target.divisionId].colorHex;
  const hasOfficialJob = jobSlots.length > 0;

  try {
    await updateDoc(doc(db, 'characters', target.id), {
      academicYear,
      statusItem,
      jobSlots,
      primaryRoleColor,
      hasOfficialJob,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `characters/${target.id}`);
  }
}

export async function deleteCharacter(charId: string, ownerUid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'characters', charId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `characters/${charId}`);
  }
}


