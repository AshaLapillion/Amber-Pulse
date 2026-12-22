import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Briefcase,
  Check,
  Edit3,
  Heart,
  Lock,
  MapPin,
  Plus,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  DIVISION_MAP,
  ISLAND_LOCATIONS,
  PROFILE_EDIT_FEE,
  VIP_EDIT_PERK_FEE,
} from '../data/constants';
import type {
  CharacterDoc,
  ClubDoc,
  RelationshipDoc,
  TransactionDoc,
  UserAccountDoc,
} from '../types/domain';
import type { CharacterExtendedState } from '../types/extended';
import { formatCurrency, getXpProgress } from '../utils/istTime';
import { DinoArtCard } from './DinoArtCard';
import { ImageWithFallback } from './ImageWithFallback';

interface ProfileViewProps {
  account: UserAccountDoc;
  character: CharacterDoc;
  allCharacters: CharacterDoc[];
  transactions: TransactionDoc[];
  clubs: ClubDoc[];
  relationships: RelationshipDoc[];
  ext: CharacterExtendedState;
  isVip: boolean;
  onSaveFree: (fields: {
    name: string;
    avatarUrl: string;
    bio: string;
    backstory: string;
    idCardNote: string;
    referencesNote: string;
    familyNote: string;
    location: string;
    equippedDinoMount: string;
  }) => Promise<void>;
  onSavePaid: (fields: {
    age: number;
    birthday: string;
    academicYear: number;
    statusItem: string;
    vipDisplay: boolean;
  }) => Promise<void>;
  onAddStory: (entry: { title: string; content: string; dinoName?: string }) => Promise<void>;
  onSendRelationship: (toChar: CharacterDoc, relationType: RelationshipDoc['relationType'], note: string) => Promise<void>;
  onRespondRelationship: (relId: string, decision: 'approved' | 'rejected') => Promise<void>;
  onResignJob: (roleId: string) => Promise<void>;
  onSaveExt: (next: CharacterExtendedState) => void;
  onDeleteCharacter?: (charId: string) => Promise<void>;
  onNavigateTab: (tab: string) => void;
}

type ProfileTab = 'bio' | 'wallet' | 'clubs' | 'stable' | 'classes';

export function ProfileView({
  account,
  character,
  allCharacters,
  transactions,
  clubs,
  relationships,
  ext,
  isVip,
  onSaveFree,
  onSavePaid,
  onAddStory,
  onSendRelationship,
  onRespondRelationship,
  onResignJob,
  onSaveExt,
  onDeleteCharacter,
  onNavigateTab,
}: ProfileViewProps) {
  const [tab, setTab] = useState<ProfileTab>('bio');
  const [editingFree, setEditingFree] = useState(false);
  const [editingPaid, setEditingPaid] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [backpackSort, setBackpackSort] = useState<'name' | 'category' | 'value'>('category');

  const [freeForm, setFreeForm] = useState({
    name: character.name,
    avatarUrl: character.avatarUrl || '',
    bio: character.bio || '',
    backstory: character.backstory || '',
    idCardNote: character.idCardNote || '',
    referencesNote: character.referencesNote || '',
    familyNote: character.familyNote || '',
    location: character.location,
    equippedDinoMount: character.equippedDinoMount || '',
  });

  const [paidForm, setPaidForm] = useState({
    age: String(character.age),
    birthday: character.birthday || '',
    academicYear: String(character.academicYear),
    statusItem: character.statusItem || '',
    vipDisplay: Boolean(character.vipDisplay),
  });

  const [storyTitle, setStoryTitle] = useState('');
  const [storyDino, setStoryDino] = useState('');
  const [storyBody, setStoryBody] = useState('');

  const [relTargetId, setRelTargetId] = useState('');
  const [relType, setRelType] = useState<RelationshipDoc['relationType']>('best_friend');
  const [relNote, setRelNote] = useState('');

  const div = DIVISION_MAP[character.divisionId];
  const xp = getXpProgress(character.xp, character.level);
  const joinedClubs = clubs.filter((c) => (character.clubIds || []).includes(c.id));
  const feeLabel = account.vipPermanentFree ? '$0 (Founder)' : isVip ? `$${VIP_EDIT_PERK_FEE} (VIP perk)` : `$${PROFILE_EDIT_FEE}`;

  const hungryWarningDinos = ext.dinos.filter((d) => {
    if (d.inDaycare || d.inWildJungle) return false;
    const daysSinceFed = (Date.now() - d.lastFedAtMs) / 86400000;
    return daysSinceFed >= 25;
  });

  const myRelationships = relationships.filter(
    (r) =>
      r.status === 'approved' &&
      (r.fromCharId === character.id || r.toCharId === character.id),
  );
  const incomingRequests = relationships.filter(
    (r) => r.status === 'pending' && r.toCharId === character.id,
  );
  const otherCharacters = allCharacters.filter((c) => c.id !== character.id);

  const sortedBackpack = [...ext.backpack].sort((a, b) => {
    if (backpackSort === 'name') return a.name.localeCompare(b.name);
    if (backpackSort === 'value') return b.originalPrice - a.originalPrice;
    return a.category.localeCompare(b.category);
  });

  const handleFreeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await onSaveFree(freeForm);
      setEditingFree(false);
      setFeedback('Free profile edits saved.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to save edits.');
    }
  };

  const handlePaidSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await onSavePaid({
        age: Number(paidForm.age) || character.age,
        birthday: paidForm.birthday,
        academicYear: Number(paidForm.academicYear) || character.academicYear,
        statusItem: paidForm.statusItem,
        vipDisplay: paidForm.vipDisplay,
      });
      setEditingPaid(false);
      setFeedback(`Protected profile fields updated (${feeLabel}).`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to save protected edits.');
    }
  };

  const handleStorySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!storyTitle.trim() || !storyBody.trim()) return;
    await onAddStory({ title: storyTitle, content: storyBody, dinoName: storyDino });
    setStoryTitle('');
    setStoryDino('');
    setStoryBody('');
    setFeedback('Story log entry added.');
  };

  const handleRelationshipSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const target = otherCharacters.find((c) => c.id === relTargetId);
    if (!target) return;
    await onSendRelationship(target, relType, relNote);
    setRelTargetId('');
    setRelNote('');
    setFeedback(`Relationship request sent to ${target.name}.`);
  };

  return (
    <div className="space-y-6">
      {hungryWarningDinos.length > 0 ? (
        <div className="bg-amber-50 border border-amber-300 text-amber-950 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              <strong>Feeding reminder:</strong> {hungryWarningDinos.map((d) => d.name).join(', ')} has gone 25+ days without food. Feed or drop off in free Daycare before day 30!
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('market')}
            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 cursor-pointer"
          >
            Open Stable
          </button>
        </div>
      ) : null}

      {feedback ? (
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-xl px-4 py-2.5 text-sm flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} className="text-[#065F46] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : null}

      {/* Profile Header Card */}
      <section className="bg-white border border-[#DFE3D9] rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row gap-6 md:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-5 sm:items-center">
            <div
              className={`w-24 h-24 rounded-2xl overflow-hidden shrink-0 ${
                isVip
                  ? 'ring-4 ring-[#D97706] shadow-[0_0_20px_rgba(217,119,6,0.35)]'
                  : 'border border-[#DFE3D9]'
              }`}
            >
              <ImageWithFallback
                src={character.avatarUrl}
                alt={character.name}
                className="w-full h-full object-cover"
                fallbackTitle={character.name.slice(0, 2).toUpperCase()}
                fallbackColor={character.primaryRoleColor || div.colorHex}
              />
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1
                  className="font-display text-2xl sm:text-3xl font-bold"
                  style={{ color: character.primaryRoleColor || '#13201B' }}
                >
                  {character.name}
                </h1>
                <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#173F33] text-white">
                  Year {character.academicYear}
                </span>
                {isVip && (character.vipDisplay || account.vipPermanentFree) ? (
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/40">
                    {account.vipPermanentFree ? 'Founder VIP' : 'VIP Member'}
                  </span>
                ) : null}
                {character.equippedDinoMount ? (
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#ECFDF5] text-[#0F766E] border border-[#0F766E]/25">
                    Riding {character.equippedDinoMount}
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#52615A]">
                <span>Age {character.age}</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium" style={{ color: div.colorHex }}>
                  {div.name}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {character.location}
                </span>
                {character.statusItem ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#92400E] font-medium">
                      <Sparkles className="w-3.5 h-3.5" />
                      {character.statusItem}
                    </span>
                  </>
                ) : null}
              </div>

              {/* Joined Club Badges in Custom Hex Colors */}
              {joinedClubs.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {joinedClubs.map((club) => (
                    <span
                      key={club.id}
                      className="px-2.5 py-1 rounded-md text-xs font-semibold text-white"
                      style={{ backgroundColor: club.hexColor }}
                    >
                      {club.name}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingFree((v) => !v);
                setEditingPaid(false);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#ECEEE7] hover:bg-[#DFE3D9] text-[#13201B] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
              Edit Free Fields
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingPaid((v) => !v);
                setEditingFree(false);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D97706]/50 bg-[#FFFBEB] hover:bg-[#FEF3C7] text-[#92400E] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              Edit Protected ({feeLabel})
            </button>
          </div>
        </div>

        {/* XP Level Progress Bar */}
        <div className="space-y-1.5 pt-2 border-t border-[#ECEEE7]">
          <div className="flex items-center justify-between text-xs text-[#52615A]">
            <span className="font-semibold text-[#13201B]">Level {character.level}</span>
            <span className="font-mono tabular-nums">
              {character.xp.toLocaleString()} XP total · {xp.currentLevelXp} / {xp.nextLevelXp} to Level {character.level + 1}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[#ECEEE7] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#173F33] transition-all duration-300"
              style={{ width: `${Math.max(4, xp.percent)}%` }}
            />
          </div>
        </div>

        {/* Free Edit Panel */}
        {editingFree ? (
          <form onSubmit={handleFreeSubmit} className="bg-[#F5F6F2] rounded-2xl p-5 space-y-4 border border-[#DFE3D9]">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-[#13201B]">Free Profile Edits ($0)</h3>
              <button type="button" onClick={() => setEditingFree(false)} className="text-xs text-[#52615A] cursor-pointer">
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#3B4B44]">Display Name</span>
                <input
                  value={freeForm.name}
                  onChange={(e) => setFreeForm({ ...freeForm, name: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-white text-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#3B4B44]">Profile Photo / Avatar Image URL</span>
                <input
                  value={freeForm.avatarUrl}
                  onChange={(e) => setFreeForm({ ...freeForm, avatarUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-white text-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#3B4B44]">Current Island Location</span>
                <select
                  value={freeForm.location}
                  onChange={(e) => setFreeForm({ ...freeForm, location: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-white text-sm"
                >
                  {ISLAND_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-medium text-[#3B4B44]">Bio</span>
                <textarea
                  rows={2}
                  value={freeForm.bio}
                  onChange={(e) => setFreeForm({ ...freeForm, bio: e.target.value })}
                  className="w-full p-3 rounded-xl border border-[#DFE3D9] bg-white text-sm"
                />
              </label>
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-medium text-[#3B4B44]">Backstory</span>
                <textarea
                  rows={2}
                  value={freeForm.backstory}
                  onChange={(e) => setFreeForm({ ...freeForm, backstory: e.target.value })}
                  className="w-full p-3 rounded-xl border border-[#DFE3D9] bg-white text-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#3B4B44]">ID Card Note</span>
                <input
                  value={freeForm.idCardNote}
                  onChange={(e) => setFreeForm({ ...freeForm, idCardNote: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-white text-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#3B4B44]">Family & References</span>
                <input
                  value={freeForm.familyNote}
                  onChange={(e) => setFreeForm({ ...freeForm, familyNote: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-white text-sm"
                />
              </label>
            </div>
            <button type="submit" className="min-h-[44px] px-5 py-2 rounded-xl bg-[#173F33] text-white text-sm font-semibold cursor-pointer">
              Save Free Changes
            </button>
          </form>
        ) : null}

        {/* Protected $7 Paid Edit Panel */}
        {editingPaid ? (
          <form onSubmit={handlePaidSubmit} className="bg-[#FFFBEB] rounded-2xl p-5 space-y-4 border border-[#FCD34D]">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-[#92400E]">
                Protected Profile Edits ({feeLabel})
              </h3>
              <button type="button" onClick={() => setEditingPaid(false)} className="text-xs text-[#92400E] cursor-pointer">
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#78350F]">Age</span>
                <input
                  type="number"
                  min={13}
                  max={120}
                  value={paidForm.age}
                  onChange={(e) => setPaidForm({ ...paidForm, age: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#F59E0B]/40 bg-white text-sm tabular-nums"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#78350F]">Birthday</span>
                <input
                  value={paidForm.birthday}
                  onChange={(e) => setPaidForm({ ...paidForm, birthday: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#F59E0B]/40 bg-white text-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#78350F]">Academic Year</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={paidForm.academicYear}
                  onChange={(e) => setPaidForm({ ...paidForm, academicYear: e.target.value })}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#F59E0B]/40 bg-white text-sm tabular-nums"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#78350F]">Status Item</span>
                <input
                  value={paidForm.statusItem}
                  onChange={(e) => setPaidForm({ ...paidForm, statusItem: e.target.value })}
                  placeholder="e.g. Dino Whisperer"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#F59E0B]/40 bg-white text-sm"
                />
              </label>
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-[#78350F]">
              <input
                type="checkbox"
                checked={paidForm.vipDisplay}
                onChange={(e) => setPaidForm({ ...paidForm, vipDisplay: e.target.checked })}
                className="w-4 h-4 accent-[#D97706]"
              />
              Show VIP Display Badge on profile
            </label>
            <div>
              <button type="submit" className="min-h-[44px] px-5 py-2 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-sm font-semibold cursor-pointer">
                Pay {feeLabel} & Save
              </button>
            </div>
          </form>
        ) : null}
      </section>

      {/* 5 Touch-Friendly Profile Tabs */}
      <div className="flex overflow-x-auto gap-1.5 bg-[#ECEEE7] p-1.5 rounded-2xl">
        {[
          { id: 'bio', label: 'Bio & Inventory' },
          { id: 'wallet', label: 'Jobs & Wallet' },
          { id: 'clubs', label: 'Joined Clubs' },
          { id: 'stable', label: 'Dinosaur Stable' },
          { id: 'classes', label: 'Classes & Certificates' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as ProfileTab)}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === item.id ? 'bg-white text-[#13201B] shadow-xs' : 'text-[#52615A] hover:text-[#13201B]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Bio & Inventory */}
      {tab === 'bio' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#13201B]">About {character.name}</h2>
              <p className="text-sm text-[#34423C] leading-relaxed">
                {character.bio || 'No bio written yet. Tap "Edit Free Fields" above to add an introduction.'}
              </p>
              <div className="pt-3 border-t border-[#ECEEE7] grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-xs text-[#52615A] block">Backstory</span>
                  <span className="text-[#26342E]">{character.backstory || '—'}</span>
                </div>
                <div>
                  <span className="text-xs text-[#52615A] block">ID Card & Quarters</span>
                  <span className="text-[#26342E]">{character.idCardNote || '—'} · {character.houseName || 'Staff Quarters'}</span>
                </div>
                <div>
                  <span className="text-xs text-[#52615A] block">Family Notes</span>
                  <span className="text-[#26342E]">{character.familyNote || '—'}</span>
                </div>
                <div>
                  <span className="text-xs text-[#52615A] block">Birthday</span>
                  <span className="text-[#26342E]">{character.birthday || '—'}</span>
                </div>
              </div>
              {isVip ? (
                <div className="pt-4 border-t border-[#ECEEE7] space-y-2">
                  <span className="text-xs font-medium text-[#92400E] block">VIP Custom Forum Signature</span>
                  <input
                    value={ext.signature}
                    onChange={(e) => onSaveExt({ ...ext, signature: e.target.value })}
                    placeholder="Shown below your roleplay posts"
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
                  />
                  <div className="flex flex-wrap gap-4 text-xs text-[#52615A]">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ext.hideSignatures}
                        onChange={(e) => onSaveExt({ ...ext, hideSignatures: e.target.checked })}
                      />
                      Hide signatures in threads
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ext.hideAutoFeed}
                        onChange={(e) => onSaveExt({ ...ext, hideAutoFeed: e.target.checked })}
                      />
                      Hide automated achievement posts
                    </label>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Backpack / Inventory */}
            <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-[#13201B]">Backpack & Inventory</h2>
                <select
                  value={backpackSort}
                  onChange={(e) => setBackpackSort(e.target.value as 'name' | 'category' | 'value')}
                  className="min-h-[38px] px-3 rounded-lg border border-[#DFE3D9] bg-[#F5F6F2] text-xs font-medium"
                >
                  <option value="category">Sort: Category</option>
                  <option value="name">Sort: Name</option>
                  <option value="value">Sort: Value</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {sortedBackpack.length === 0 ? (
                  <p className="text-sm text-[#52615A] col-span-2">Your backpack is empty. Visit the shops or Fisherman’s Wharf!</p>
                ) : (
                  sortedBackpack.map((item) => (
                    <div key={item.id} className="border border-[#ECEEE7] bg-[#F9FAF7] rounded-xl p-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center text-white text-xs font-bold"
                          style={{ backgroundColor: item.colorHex || '#173F33' }}
                        >
                          x{item.quantity}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#13201B] truncate">{item.name}</div>
                          <div className="text-xs text-[#52615A] capitalize truncate">
                            {item.category} · {item.effect || `$${item.originalPrice}`}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-xs text-[#52615A] shrink-0 tabular-nums">
                        {formatCurrency(item.originalPrice)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Dinosaur Story Log */}
            <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#13201B]">Companion Story Log</h2>
              <form onSubmit={handleStorySubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={storyTitle}
                  onChange={(e) => setStoryTitle(e.target.value)}
                  placeholder="Moment title"
                  className="min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
                />
                <input
                  value={storyDino}
                  onChange={(e) => setStoryDino(e.target.value)}
                  placeholder="Companion name (optional)"
                  className="min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
                />
                <textarea
                  rows={2}
                  value={storyBody}
                  onChange={(e) => setStoryBody(e.target.value)}
                  placeholder="Log a memorable moment with your dinosaur..."
                  className="sm:col-span-2 p-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
                />
                <div>
                  <button type="submit" className="min-h-[42px] px-4 py-2 rounded-xl bg-[#173F33] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                    <Plus className="w-4 h-4" /> Add Story Entry
                  </button>
                </div>
              </form>
              <div className="divide-y divide-[#ECEEE7]">
                {(character.storyLog || []).map((entry) => (
                  <div key={entry.id} className="py-3 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-[#52615A]">
                      <span className="font-semibold text-[#13201B]">{entry.title}</span>
                      {entry.dinoName ? <span>· {entry.dinoName}</span> : null}
                      <span>· {entry.dateLabel}</span>
                    </div>
                    <p className="text-sm text-[#3B4B44]">{entry.content}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Relationships & VIP Visitors */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#13201B] flex items-center gap-2">
                <Heart className="w-5 h-5 text-[#C2410C]" />
                Mutual Relationships
              </h2>

              {incomingRequests.length > 0 ? (
                <div className="space-y-2 pb-3 border-b border-[#ECEEE7]">
                  <p className="text-xs font-semibold text-[#92400E]">Pending Approval</p>
                  {incomingRequests.map((req) => (
                    <div key={req.id} className="bg-[#FFFBEB] border border-[#FCD34D] rounded-xl p-3 flex items-center justify-between gap-3">
                      <div className="text-sm">
                        <strong>{req.fromName}</strong>
                        <span className="text-xs text-[#78350F] block capitalize">
                          {req.relationType.replace('_', ' ')} {req.note ? `· ${req.note}` : ''}
                        </span>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onRespondRelationship(req.id, 'approved')}
                          className="p-2 rounded-lg bg-[#15803D] text-white cursor-pointer"
                          aria-label="Approve relationship"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespondRelationship(req.id, 'rejected')}
                          className="p-2 rounded-lg bg-[#B91C1C] text-white cursor-pointer"
                          aria-label="Reject relationship"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="space-y-2">
                {myRelationships.length === 0 ? (
                  <p className="text-sm text-[#52615A]">No approved relationships yet. Both characters must approve before listing.</p>
                ) : (
                  myRelationships.map((r) => {
                    const otherName = r.fromCharId === character.id ? r.toName : r.fromName;
                    return (
                      <div key={r.id} className="flex items-center justify-between text-sm py-2 border-b border-[#ECEEE7] last:border-0">
                        <span className="font-semibold text-[#13201B]">{otherName}</span>
                        <span className="text-xs text-[#52615A] capitalize">{r.relationType.replace('_', ' ')}</span>
                      </div>
                    );
                  })
                )}
              </div>

              {otherCharacters.length > 0 ? (
                <form onSubmit={handleRelationshipSubmit} className="pt-3 border-t border-[#ECEEE7] space-y-2.5">
                  <span className="text-xs font-medium text-[#52615A] block">Send Relationship Request</span>
                  <select
                    value={relTargetId}
                    onChange={(e) => setRelTargetId(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
                  >
                    <option value="">Choose character...</option>
                    {otherCharacters.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <select
                    value={relType}
                    onChange={(e) => setRelType(e.target.value as RelationshipDoc['relationType'])}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
                  >
                    <option value="best_friend">Best Friend</option>
                    <option value="partner">Partner</option>
                    <option value="family">Family</option>
                    <option value="rival">Rival</option>
                  </select>
                  <input
                    value={relNote}
                    onChange={(e) => setRelNote(e.target.value)}
                    placeholder="Optional note..."
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
                  />
                  <button type="submit" disabled={!relTargetId} className="w-full min-h-[42px] rounded-xl bg-[#173F33] text-white text-sm font-semibold cursor-pointer disabled:opacity-50">
                    Send Request
                  </button>
                </form>
              ) : null}
            </div>

            {isVip ? (
              <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-3">
                <h2 className="font-display text-lg font-bold text-[#13201B]">Recent Profile Visitors (VIP)</h2>
                <div className="divide-y divide-[#ECEEE7]">
                  {ext.recentVisitors.map((v, idx) => (
                    <div key={idx} className="py-2 flex items-center justify-between text-sm">
                      <span className="text-[#13201B]">{v.name}</span>
                      <span className="text-xs text-[#52615A] font-mono">{v.at}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Tab 2: Jobs & Wallet */}
      {tab === 'wallet' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#13201B]">Balances</h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#F5F6F2]">
                  <span className="text-xs text-[#52615A]">Wallet</span>
                  <div className="font-mono text-2xl font-semibold text-[#13201B] tabular-nums mt-1">
                    {formatCurrency(character.wallet)}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#ECFDF5]">
                  <span className="text-xs text-[#065F46]">Island Bank</span>
                  <div className="font-mono text-2xl font-semibold text-[#065F46] tabular-nums mt-1">
                    {formatCurrency(character.bankBalance)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('bank')}
                className="w-full min-h-[44px] rounded-xl bg-[#173F33] text-white text-sm font-semibold cursor-pointer"
              >
                Open Island Bank ({character.bankInterestRate}% Tier)
              </button>
            </div>

            <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#13201B] flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-[#173F33]" />
                Active Job Slots ({(character.jobSlots || []).length} / 3)
              </h2>
              <div className="space-y-3">
                {[0, 1, 2].map((idx) => {
                  const slot = (character.jobSlots || [])[idx];
                  if (!slot) {
                    return (
                      <div key={idx} className="p-4 rounded-xl border border-dashed border-[#CBD2C6] text-sm text-[#52615A] flex items-center justify-between">
                        <span>Empty Job Slot {idx + 1}</span>
                        <button type="button" onClick={() => onNavigateTab('jobs')} className="text-xs font-semibold text-[#173F33] underline cursor-pointer">
                          Apply
                        </button>
                      </div>
                    );
                  }
                  return (
                    <div key={slot.roleId} className="p-4 rounded-xl border border-[#DFE3D9] flex items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-sm" style={{ color: slot.colorHex }}>
                          {slot.roleName}
                        </div>
                        <div className="text-xs text-[#52615A]">
                          {slot.status === 'probation' ? 'On Probation ($0/wk until posted)' : slot.payLabel}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onResignJob(slot.roleId)}
                        className="px-3 py-1.5 rounded-lg bg-[#ECEEE7] hover:bg-red-50 hover:text-[#B91C1C] text-xs font-semibold cursor-pointer"
                      >
                        Step Down
                      </button>
                    </div>
                  );
                })}
              </div>
              {character.hasOfficialJob ? (
                <p className="text-xs text-[#0F766E] font-medium">
                  Staff perk active: 35% VIP Membership discount unlocked automatically.
                </p>
              ) : null}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#13201B]">Recent Transactions</h2>
            <div className="divide-y divide-[#ECEEE7]">
              {transactions.length === 0 ? (
                <p className="text-sm text-[#52615A] py-4">No transactions recorded yet for {character.name}.</p>
              ) : (
                transactions.map((tx) => (
                  <div key={tx.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div>
                      <div className="font-medium text-[#13201B]">{tx.note}</div>
                      <div className="text-xs text-[#52615A] capitalize">{tx.kind.replace('_', ' ')}</div>
                    </div>
                    <span className={`font-mono font-semibold tabular-nums ${tx.amount >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                      {tx.amount >= 0 ? '+' : ''}{formatCurrency(tx.amount)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Tab 3: Joined Clubs */}
      {tab === 'clubs' ? (
        <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-xl font-bold text-[#13201B] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#173F33]" />
              Joined Clubs ({joinedClubs.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('clubs')}
              className="min-h-[40px] px-4 rounded-xl bg-[#173F33] text-white text-xs font-semibold cursor-pointer"
            >
              Browse & Request Clubs
            </button>
          </div>
          {joinedClubs.length === 0 ? (
            <p className="text-sm text-[#52615A]">No clubs joined yet. Characters can join unlimited clubs!</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {joinedClubs.map((club) => (
                <div key={club.id} className="border border-[#DFE3D9] rounded-xl p-4 space-y-2">
                  <span className="inline-block px-2.5 py-1 rounded-md text-xs font-semibold text-white" style={{ backgroundColor: club.hexColor }}>
                    {club.name}
                  </span>
                  <p className="text-sm text-[#52615A]">{club.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Tab 4: Dinosaur Stable */}
      {tab === 'stable' ? (
        <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-xl font-bold text-[#13201B]">
              {character.name}’s Dinosaur Stable ({ext.dinos.length})
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('market')}
              className="min-h-[40px] px-4 rounded-xl bg-[#D97706] text-white text-xs font-semibold cursor-pointer"
            >
              Care, Daycare & Market
            </button>
          </div>
          {ext.dinos.length === 0 ? (
            <p className="text-sm text-[#52615A]">
              Empty stable right now! Pass the Year 2 Dino Care + Training exams for a free Compsognathus + 4 Big Bags of Dino Food, or visit the Underground Market.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {ext.dinos.map((d) => (
                <div key={d.id} className="border border-[#DFE3D9] rounded-2xl overflow-hidden">
                  <DinoArtCard speciesIdOrName={d.speciesId} className="w-full h-36" />
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-[#13201B]">{d.name}</span>
                      <span className="text-xs text-[#52615A]">{d.inDaycare ? 'In Daycare' : d.stage}</span>
                    </div>
                    <p className="text-xs text-[#52615A]">{d.speciesName} · Bond {d.bond}% · Happiness {d.happiness}%</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Tab 5: Classes & Certificates */}
      {tab === 'classes' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-xl font-bold text-[#13201B] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#173F33]" />
              Enrolled Courses ({ext.enrolledCourseIds.length})
            </h2>
            {ext.enrolledCourseIds.length === 0 ? (
              <p className="text-sm text-[#52615A]">Not enrolled in any courses yet.</p>
            ) : (
              <ul className="space-y-2 text-sm text-[#13201B]">
                {ext.enrolledCourseIds.map((cid) => (
                  <li key={cid} className="py-2 border-b border-[#ECEEE7] last:border-0 capitalize">
                    {cid.replace(/_/g, ' ')}
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={() => onNavigateTab('academy')}
              className="min-h-[42px] px-4 rounded-xl bg-[#173F33] text-white text-xs font-semibold cursor-pointer"
            >
              Open 13-Week Academy
            </button>
          </div>

          <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-xl font-bold text-[#13201B] flex items-center gap-2">
              <Award className="w-5 h-5 text-[#D97706]" />
              Earned Certificates
            </h2>
            {(character.certificates || []).length === 0 ? (
              <p className="text-sm text-[#52615A]">Score 7/10 or higher on a Week 13 Exam to earn your first certificate.</p>
            ) : (
              <ul className="space-y-2 text-sm text-[#13201B]">
                {character.certificates.map((cert, idx) => (
                  <li key={idx} className="py-2 border-b border-[#ECEEE7] last:border-0">
                    {cert}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}

      {/* Danger Zone: Delete Character Sub-Account */}
      {onDeleteCharacter ? (
        <section className="bg-red-50/70 border border-red-200 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <h3 className="font-display font-bold text-base text-[#B91C1C] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Delete Character Sub-Account ({character.name})
            </h3>
            <p className="text-xs text-[#7F1D1D] leading-relaxed">
              Permanently delete this character sub-account, along with its wallet balance, dinosaur stable, inventory, and roleplay records. You must keep at least one character on your master account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onDeleteCharacter(character.id)}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-semibold cursor-pointer shrink-0 whitespace-nowrap"
          >
            Delete Character
          </button>
        </section>
      ) : null}
    </div>
  );
}
