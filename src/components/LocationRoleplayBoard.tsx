import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bold,
  BookOpen,
  Clock,
  Eye,
  Globe,
  Italic,
  Lock,
  MapPin,
  MessageCircle,
  MessageSquarePlus,
  Send,
  Shield,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { DIVISION_MAP, DIVISIONS } from '../data/constants';
import type { ParkZone } from '../data/shopItems';
import type { CharacterDoc, DivisionId, MentionSourceType } from '../types/domain';
import {
  CONTENT_WARNING_PRESETS,
  type CharacterExtendedState,
  type ForumReplyDoc,
  type ForumTopicDoc,
  type LocationChatMessageDoc,
  type TopicPrivacy,
  type TopicRating,
  type TopicStatus,
} from '../types/extended';
import type { IstSnapshot } from '../utils/istTime';
import { extractMentionedCharacters, renderRichRoleplayText } from '../utils/mentions';
import { ImageWithFallback } from './ImageWithFallback';
import { MentionField } from './MentionField';

const RP_XP_MIN_CHARS = 150;
const RP_XP_COOLDOWN_MS = 2 * 60 * 1000;

interface LocationRoleplayBoardProps {
  zone: ParkZone;
  allZones: ParkZone[];
  character: CharacterDoc;
  allCharacters: CharacterDoc[];
  ext: CharacterExtendedState;
  isAdmin: boolean;
  ist: IstSnapshot;
  forumTopics: ForumTopicDoc[];
  locationChats: Record<string, LocationChatMessageDoc[]>;
  initialSubView?: 'topics' | 'chat';
  initialTopicId?: string | null;
  highlightMessageId?: string | null;
  zoneEventText?: string | null;
  onClearJump?: () => void;
  onBackToMap: () => void;
  onSelectZone: (zoneId: string) => void;
  onRollEvent: (zone: ParkZone) => Promise<void>;
  onSaveTopics: (topics: ForumTopicDoc[]) => void;
  onSaveLocationChats: (chats: Record<string, LocationChatMessageDoc[]>) => void;
  onSaveExt: (next: CharacterExtendedState) => void;
  onAwardWalletXp: (deltaWallet: number, deltaXp: number, note: string) => Promise<void>;
  onSendMentions: (params: {
    mentionedCharacters: CharacterDoc[];
    sourceType: MentionSourceType;
    sourceLabel: string;
    previewText: string;
    jumpZoneId: string;
    jumpTopicId?: string;
    jumpMessageId: string;
  }) => Promise<number>;
}

function formatCooldown(remainingMs: number): string {
  const secs = Math.max(0, Math.ceil(remainingMs / 1000));
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}

export function LocationRoleplayBoard({
  zone,
  allZones,
  character,
  allCharacters,
  ext,
  isAdmin,
  ist,
  forumTopics,
  locationChats,
  initialSubView = 'topics',
  initialTopicId = null,
  highlightMessageId = null,
  zoneEventText = null,
  onClearJump,
  onBackToMap,
  onSelectZone,
  onRollEvent,
  onSaveTopics,
  onSaveLocationChats,
  onSaveExt,
  onAwardWalletXp,
  onSendMentions,
}: LocationRoleplayBoardProps) {
  const [boardTab, setBoardTab] = useState<'topics' | 'chat'>(initialSubView);
  const [activeTopicId, setActiveTopicId] = useState<string | null>(initialTopicId);
  const [createOpen, setCreateOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // New Topic form state
  const [topicTitle, setTopicTitle] = useState('');
  const [topicZoneId, setTopicZoneId] = useState(zone.id);
  const [topicPrivacy, setTopicPrivacy] = useState<TopicPrivacy>('open');
  const [invitedIds, setInvitedIds] = useState<string[]>([]);
  const [topicDivisionId, setTopicDivisionId] = useState<DivisionId>(character.divisionId);
  const [topicRating, setTopicRating] = useState<TopicRating>('general');
  const [topicWarnings, setTopicWarnings] = useState<string[]>([]);
  const [topicWarningNote, setTopicWarningNote] = useState('');
  const [topicBody, setTopicBody] = useState('');

  // Content warning acknowledgment & inline editor state
  const [acknowledgedTopicIds, setAcknowledgedTopicIds] = useState<Record<string, boolean>>({});
  const [editingCwOpen, setEditingCwOpen] = useState(false);
  const [editRating, setEditRating] = useState<TopicRating>('general');
  const [editWarnings, setEditWarnings] = useState<string[]>([]);
  const [editWarningNote, setEditWarningNote] = useState('');

  // Reply composer state
  const [replyBody, setReplyBody] = useState('');

  // Location live chat state
  const [chatInput, setChatInput] = useState('');

  const isCaretaker = isAdmin || (character.jobSlots || []).some((s) => s.roleId === 'caretaker');

  // Keep cooldown clock fresh while viewing
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Sync deep-link jump props when jumping from Inbox notification
  useEffect(() => {
    setBoardTab(initialSubView);
  }, [initialSubView, zone.id]);

  useEffect(() => {
    if (initialTopicId) setActiveTopicId(initialTopicId);
  }, [initialTopicId]);

  useEffect(() => {
    setTopicZoneId(zone.id);
  }, [zone.id]);

  // Smooth scroll to highlighted message/reply on jump
  useEffect(() => {
    if (!highlightMessageId) return;
    const t = window.setTimeout(() => {
      const el = document.getElementById(`jump_${highlightMessageId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      if (onClearJump) {
        window.setTimeout(() => onClearJump(), 4000);
      }
    }, 120);
    return () => window.clearTimeout(t);
  }, [highlightMessageId, activeTopicId, boardTab, onClearJump]);

  const cooldownRemainingMs = Math.max(0, (ext.lastRpXpAtMs || 0) + RP_XP_COOLDOWN_MS - nowMs);
  const isOnCooldown = cooldownRemainingMs > 0;

  const canViewTopic = (t: ForumTopicDoc): boolean => {
    const privacy = t.privacy || 'open';
    if (privacy === 'open') return true;
    if (isCaretaker) return true;
    if (t.authorCharId === character.id) return true;
    if (privacy === 'invite') {
      return (t.invitedCharIds || []).includes(character.id);
    }
    if (privacy === 'division') {
      return t.divisionId === character.divisionId;
    }
    return true;
  };

  const zoneTopics = forumTopics.filter((t) => t.zoneId === zone.id && canViewTopic(t));
  const activeTopic = activeTopicId ? forumTopics.find((t) => t.id === activeTopicId) || null : null;
  const zoneChat = locationChats[zone.id] || [];

  const canManageTopic = (t: ForumTopicDoc): boolean =>
    isCaretaker || t.authorCharId === character.id;

  const toggleInvitedChar = (charId: string) => {
    setInvitedIds((prev) =>
      prev.includes(charId) ? prev.filter((id) => id !== charId) : [...prev, charId],
    );
  };

  const toggleWarningTag = (tag: string, setter: (fn: (prev: string[]) => string[]) => void) => {
    setter((prev) => (prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]));
  };

  const topicHasContentWarning = (t: ForumTopicDoc): boolean => {
    const rating = t.contentRating || 'general';
    return (
      rating !== 'general' ||
      Boolean(t.contentWarnings && t.contentWarnings.length > 0) ||
      Boolean(t.contentWarningNote && t.contentWarningNote.trim().length > 0)
    );
  };

  const openCwEditor = (t: ForumTopicDoc) => {
    setEditRating(t.contentRating || 'general');
    setEditWarnings(t.contentWarnings || []);
    setEditWarningNote(t.contentWarningNote || '');
    setEditingCwOpen(true);
  };

  const handleSaveCwEdit = (topic: ForumTopicDoc) => {
    if (!canManageTopic(topic)) return;
    const nextTopics = forumTopics.map((t) =>
      t.id === topic.id
        ? {
            ...t,
            contentRating: editRating,
            contentWarnings: editWarnings,
            contentWarningNote: editWarningNote.trim() || undefined,
          }
        : t,
    );
    onSaveTopics(nextTopics);
    setEditingCwOpen(false);
    setNotice('Content Warning settings updated.');
  };

  const wrapSelectionHelper = (
    setter: (fn: (prev: string) => string) => void,
    snippet: string,
  ) => {
    setter((prev) => (prev ? `${prev} ${snippet}` : snippet));
  };

  const evaluateAndAwardRpXp = async (
    text: string,
    label: string,
  ): Promise<{ earned: boolean; reason: string }> => {
    const len = text.trim().length;
    if (len < RP_XP_MIN_CHARS) {
      return {
        earned: false,
        reason: `Write at least ${RP_XP_MIN_CHARS} characters (${len}/${RP_XP_MIN_CHARS}) to earn +70 XP.`,
      };
    }
    const remaining = (ext.lastRpXpAtMs || 0) + RP_XP_COOLDOWN_MS - Date.now();
    if (remaining > 0) {
      return {
        earned: false,
        reason: `RP XP cooldown active (${formatCooldown(remaining)} remaining).`,
      };
    }
    await onAwardWalletXp(0, 70, label);
    onSaveExt({ ...ext, lastRpXpAtMs: Date.now() });
    setNowMs(Date.now());
    return { earned: true, reason: '+70 XP awarded!' };
  };

  const handleCreateTopic = async (e: FormEvent) => {
    e.preventDefault();
    const title = topicTitle.trim();
    const body = topicBody.trim();
    if (!title || !body) return;
    if (character.muted) {
      setNotice('Your character is muted by a Caretaker and cannot post right now.');
      return;
    }

    const chosenZone = allZones.find((z) => z.id === topicZoneId) || zone;
    const topicId = `topic_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const istTimestamp = `${ist.dateLabel} · ${ist.timeLabel} IST`;

    const newTopic: ForumTopicDoc = {
      id: topicId,
      zoneId: chosenZone.id,
      zoneName: chosenZone.name,
      title,
      body,
      authorCharId: character.id,
      authorName: character.name,
      authorAvatar: character.avatarUrl,
      authorRoleColor: character.primaryRoleColor || DIVISION_MAP[character.divisionId].colorHex,
      authorAcademicYear: character.academicYear,
      ridingMount: character.equippedDinoMount || undefined,
      signature: ext.signature || undefined,
      privacy: topicPrivacy,
      invitedCharIds:
        topicPrivacy === 'invite' ? Array.from(new Set([character.id, ...invitedIds])) : [],
      divisionId: topicPrivacy === 'division' ? topicDivisionId : undefined,
      status: 'active',
      contentRating: topicRating,
      contentWarnings: topicWarnings,
      contentWarningNote: topicWarningNote.trim() || undefined,
      istTimestamp,
      createdAtMs: Date.now(),
      replies: [],
    };

    onSaveTopics([newTopic, ...forumTopics]);
    setAcknowledgedTopicIds((prev) => ({ ...prev, [topicId]: true }));
    const xpResult = await evaluateAndAwardRpXp(body, `Roleplay topic: ${title}`);

    const mentioned = extractMentionedCharacters(body, allCharacters, character.id);
    let mentionSent = 0;
    if (mentioned.length > 0) {
      mentionSent = await onSendMentions({
        mentionedCharacters: mentioned,
        sourceType: 'rp_topic',
        sourceLabel: title,
        previewText: body,
        jumpZoneId: chosenZone.id,
        jumpTopicId: topicId,
        jumpMessageId: topicId,
      });
    }

    setCreateOpen(false);
    setTopicTitle('');
    setTopicBody('');
    setTopicRating('general');
    setTopicWarnings([]);
    setTopicWarningNote('');
    setInvitedIds([]);
    if (chosenZone.id !== zone.id) {
      onSelectZone(chosenZone.id);
    }
    setActiveTopicId(topicId);
    setBoardTab('topics');
    setNotice(
      `Published "${title}"! ${xpResult.reason}${
        mentionSent > 0 ? ` Sent ${mentionSent} inbox mention alert${mentionSent > 1 ? 's' : ''}.` : ''
      }`,
    );
  };

  const handlePostReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeTopic) return;
    if ((activeTopic.status || 'active') === 'closed') {
      setNotice('This thread is Closed. Only the creator or a Caretaker/Admin can reopen it.');
      return;
    }
    if (character.muted) {
      setNotice('Your character is muted by a Caretaker and cannot post right now.');
      return;
    }
    const body = replyBody.trim();
    if (!body) return;

    const replyId = `reply_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const istTimestamp = `${ist.dateLabel} · ${ist.timeLabel} IST`;
    const newReply: ForumReplyDoc = {
      id: replyId,
      authorCharId: character.id,
      authorName: character.name,
      authorAvatar: character.avatarUrl,
      authorRoleColor: character.primaryRoleColor || DIVISION_MAP[character.divisionId].colorHex,
      authorAcademicYear: character.academicYear,
      ridingMount: character.equippedDinoMount || undefined,
      signature: ext.signature || undefined,
      body,
      istTimestamp,
      createdAtMs: Date.now(),
    };

    const nextTopics = forumTopics.map((t) =>
      t.id === activeTopic.id ? { ...t, replies: [...t.replies, newReply] } : t,
    );
    onSaveTopics(nextTopics);
    setReplyBody('');

    const xpResult = await evaluateAndAwardRpXp(body, `Roleplay reply: ${activeTopic.title}`);
    const mentioned = extractMentionedCharacters(body, allCharacters, character.id);
    let mentionSent = 0;
    if (mentioned.length > 0) {
      mentionSent = await onSendMentions({
        mentionedCharacters: mentioned,
        sourceType: 'rp_topic',
        sourceLabel: activeTopic.title,
        previewText: body,
        jumpZoneId: activeTopic.zoneId,
        jumpTopicId: activeTopic.id,
        jumpMessageId: replyId,
      });
    }

    setNotice(
      `Reply posted! ${xpResult.reason}${
        mentionSent > 0 ? ` Sent ${mentionSent} inbox mention alert${mentionSent > 1 ? 's' : ''}.` : ''
      }`,
    );
  };

  const handleToggleStatus = (topic: ForumTopicDoc) => {
    if (!canManageTopic(topic)) return;
    const nextStatus: TopicStatus = (topic.status || 'active') === 'closed' ? 'active' : 'closed';
    const nextTopics = forumTopics.map((t) =>
      t.id === topic.id ? { ...t, status: nextStatus } : t,
    );
    onSaveTopics(nextTopics);
    setNotice(`Thread marked as ${nextStatus === 'closed' ? 'Closed' : 'Active'}.`);
  };

  const handleSendLocationChat = async (e: FormEvent) => {
    e.preventDefault();
    const raw = chatInput.trim();
    if (!raw) return;
    if (character.muted) {
      setNotice('Your character is muted by a Caretaker and cannot chat right now.');
      return;
    }
    const isEmote = raw.toLowerCase().startsWith('/me ');
    const displayText = isEmote ? raw.slice(4) : raw;
    const msgId = `locchat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const istTimestamp = `${ist.dateLabel} · ${ist.timeLabel} IST`;

    const hasJob = Boolean(character.hasOfficialJob && character.jobSlots && character.jobSlots.length > 0);
    const roleColor = hasJob ? (character.primaryRoleColor || DIVISION_MAP[character.divisionId].colorHex) : '#FFFFFF';

    const msg: LocationChatMessageDoc = {
      id: msgId,
      zoneId: zone.id,
      authorCharId: character.id,
      authorName: character.name,
      authorAvatar: character.avatarUrl,
      roleColor,
      academicYear: character.academicYear,
      ridingMount: character.equippedDinoMount || undefined,
      isEmote,
      text: displayText,
      istTimestamp,
      createdAtMs: Date.now(),
    };

    onSaveLocationChats({
      ...locationChats,
      [zone.id]: [...zoneChat, msg],
    });
    setChatInput('');

    const mentioned = extractMentionedCharacters(displayText, allCharacters, character.id);
    if (mentioned.length > 0) {
      const sent = await onSendMentions({
        mentionedCharacters: mentioned,
        sourceType: 'location_chat',
        sourceLabel: `${zone.name} Chat`,
        previewText: isEmote ? `${character.name} ${displayText}` : displayText,
        jumpZoneId: zone.id,
        jumpMessageId: msgId,
      });
      if (sent > 0) {
        setNotice(`Sent ${sent} @mention inbox notification${sent > 1 ? 's' : ''}.`);
      }
    }
  };

  const renderPrivacyBadge = (t: ForumTopicDoc) => {
    const privacy = t.privacy || 'open';
    if (privacy === 'invite') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 border border-purple-200 text-[11px] font-semibold">
          <Lock className="w-3 h-3" /> Invite-Only ({(t.invitedCharIds || []).length})
        </span>
      );
    }
    if (privacy === 'division') {
      const divName = t.divisionId ? DIVISION_MAP[t.divisionId as DivisionId]?.shortName : 'Division';
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-semibold">
          <Shield className="w-3 h-3" /> {divName} Only
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0] text-[11px] font-semibold">
        <Globe className="w-3 h-3" /> Open
      </span>
    );
  };

  const renderStatusBadge = (status?: 'active' | 'closed') => {
    const closed = status === 'closed';
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
          closed
            ? 'bg-stone-100 text-stone-700 border border-stone-300'
            : 'bg-[#FFFBEB] text-[#92400E] border border-[#FCD34D]'
        }`}
      >
        {closed ? 'Closed' : 'Active'}
      </span>
    );
  };

  const renderRatingBadge = (t: ForumTopicDoc) => {
    const rating = t.contentRating || 'general';
    if (rating === 'mature') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-100 text-red-900 border border-red-300 text-[11px] font-bold">
          <AlertTriangle className="w-3 h-3" /> 18+ Mature CW
        </span>
      );
    }
    if (rating === 'teen_plus') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-semibold">
          <AlertTriangle className="w-3 h-3" /> 16+ Strong Language / CW
        </span>
      );
    }
    if ((t.contentWarnings && t.contentWarnings.length > 0) || t.contentWarningNote) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-300 text-[11px] font-semibold">
          <AlertTriangle className="w-3 h-3" /> Content Warning
        </span>
      );
    }
    return null;
  };

  const renderCharacterPostCard = (params: {
    id: string;
    authorName: string;
    authorAvatar?: string;
    authorRoleColor: string;
    authorAcademicYear?: number;
    ridingMount?: string;
    body: string;
    signature?: string;
    istTimestamp?: string;
    isOpening?: boolean;
  }) => {
    const isHighlighted = highlightMessageId === params.id;
    return (
      <article
        key={params.id}
        id={`jump_${params.id}`}
        className={`rounded-2xl border p-5 space-y-3 transition-all ${
          isHighlighted
            ? 'bg-[#FFFBEB] border-[#D97706] ring-2 ring-[#F59E0B]/40'
            : 'bg-white border-[#DFE3D9]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ImageWithFallback
              src={params.authorAvatar}
              alt={params.authorName}
              className="w-11 h-11 rounded-xl object-cover shrink-0 border border-[#DFE3D9]"
              fallbackTitle={params.authorName.slice(0, 1)}
              fallbackColor={params.authorRoleColor || '#173F33'}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="font-display font-bold text-base"
                  style={{ color: params.authorRoleColor || '#173F33' }}
                >
                  {params.authorName}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#ECEEE7] text-[#3B4B44] text-[10px] font-mono font-semibold">
                  Year {params.authorAcademicYear ?? 1}
                </span>
                {params.ridingMount ? (
                  <span className="px-2 py-0.5 rounded-md bg-[#ECFDF5] text-[#0F766E] border border-[#99F6E4] text-[10px] font-semibold">
                    Riding {params.ridingMount}
                  </span>
                ) : null}
                {params.isOpening ? (
                  <span className="px-2 py-0.5 rounded-md bg-[#173F33] text-white text-[10px] font-semibold">
                    Opening Post
                  </span>
                ) : null}
              </div>
              <div className="text-[11px] text-[#52615A] font-mono mt-0.5">
                {params.istTimestamp || 'Island Standard Time'}
              </div>
            </div>
          </div>
        </div>

        <div className="text-sm text-[#1F2D27] pt-1">
          {renderRichRoleplayText(params.body, allCharacters)}
        </div>

        {params.signature && !ext.hideSignatures ? (
          <p className="text-xs italic text-[#6B7A73] pt-2 border-t border-[#ECEEE7]">
            — {params.signature}
          </p>
        ) : null}
      </article>
    );
  };

  return (
    <div className="space-y-5">
      {/* Destination Header Card */}
      <div className="bg-white border border-[#DFE3D9] rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToMap}
            className="min-h-[38px] px-3.5 rounded-xl bg-[#ECEEE7] hover:bg-[#DFE3D9] text-xs font-semibold text-[#13201B] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> All Park Destinations
          </button>

          <select
            aria-label="Switch park destination"
            value={zone.id}
            onChange={(e) => {
              setActiveTopicId(null);
              onSelectZone(e.target.value);
            }}
            className="min-h-[38px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-xs font-semibold text-[#13201B]"
          >
            {allZones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#52615A]">{zone.group}</div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#13201B] flex items-center gap-2">
              <MapPin className="w-6 h-6 text-[#173F33] shrink-0" />
              {zone.name}
            </h1>
            <p className="text-sm text-[#52615A] max-w-2xl">{zone.description}</p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void onRollEvent(zone)}
              className="min-h-[42px] px-4 rounded-xl bg-[#ECEEE7] hover:bg-[#DFE3D9] text-xs font-semibold text-[#13201B] cursor-pointer inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4 text-[#D97706]" /> Roll Park Event
            </button>
            <button
              type="button"
              onClick={() => {
                setTopicZoneId(zone.id);
                setCreateOpen(true);
              }}
              className="min-h-[42px] px-4 rounded-xl bg-[#173F33] hover:bg-[#0E261F] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
            >
              <MessageSquarePlus className="w-4 h-4" /> Start New Topic
            </button>
          </div>
        </div>

        {zoneEventText ? (
          <div className="bg-[#FFFBEB] border border-[#FCD34D] text-[#78350F] rounded-xl px-4 py-2.5 text-xs">
            <strong>Solo Park Event:</strong> {zoneEventText}
          </div>
        ) : null}

        {/* Separate Board Switcher: Roleplay Topics vs Location Chat */}
        <div className="flex gap-1.5 bg-[#ECEEE7] p-1 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setBoardTab('topics')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              boardTab === 'topics' ? 'bg-white text-[#13201B] shadow-xs' : 'text-[#52615A]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" /> Roleplay Topics ({zoneTopics.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setBoardTab('chat');
              setActiveTopicId(null);
            }}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              boardTab === 'chat' ? 'bg-white text-[#13201B] shadow-xs' : 'text-[#52615A]'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5" /> Location Chat ({zoneChat.length})
          </button>
        </div>
      </div>

      {notice ? (
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-xl px-4 py-3 text-xs flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="underline cursor-pointer shrink-0">
            Dismiss
          </button>
        </div>
      ) : null}

      {/* TAB 1: Roleplay Topics Forum Board */}
      {boardTab === 'topics' ? (
        activeTopic ? (
          <div className="space-y-4">
            <div className="bg-white border border-[#DFE3D9] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTopicId(null);
                    setEditingCwOpen(false);
                  }}
                  className="text-xs font-semibold text-[#173F33] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to {zone.name} Topics
                </button>
                <h2 className="font-display text-2xl font-bold text-[#13201B]">{activeTopic.title}</h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#52615A]">
                  {renderStatusBadge(activeTopic.status)}
                  {renderPrivacyBadge(activeTopic)}
                  {renderRatingBadge(activeTopic)}
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {activeTopic.zoneName}
                  </span>
                  <span>· {activeTopic.replies.length} replies</span>
                </div>
              </div>

              {canManageTopic(activeTopic) ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => (editingCwOpen ? setEditingCwOpen(false) : openCwEditor(activeTopic))}
                    className="min-h-[40px] px-3.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" /> Content Warning
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(activeTopic)}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold cursor-pointer ${
                      (activeTopic.status || 'active') === 'closed'
                        ? 'bg-[#173F33] text-white'
                        : 'bg-stone-200 hover:bg-stone-300 text-stone-800'
                    }`}
                  >
                    {(activeTopic.status || 'active') === 'closed' ? 'Reopen Thread' : 'Close Thread'}
                  </button>
                </div>
              ) : null}
            </div>

            {/* Inline Content Warning Editor (creator / Caretaker / Main Admin) */}
            {editingCwOpen && canManageTopic(activeTopic) ? (
              <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-amber-950 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" /> Edit Content Warning & Rating
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingCwOpen(false)}
                    className="text-xs underline text-amber-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'general' as const, label: 'General (PG-13)' },
                    { id: 'teen_plus' as const, label: '16+ Strong Language' },
                    { id: 'mature' as const, label: '18+ Mature / Heavy' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setEditRating(opt.id)}
                      className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                        editRating === opt.id
                          ? 'bg-red-700 text-white border-red-700'
                          : 'bg-white text-[#3B4B44] border-amber-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CONTENT_WARNING_PRESETS.map((tag) => {
                    const active = editWarnings.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleWarningTag(tag, setEditWarnings)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                          active
                            ? 'bg-amber-800 text-white border-amber-800'
                            : 'bg-white text-amber-900 border-amber-300'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
                <input
                  value={editWarningNote}
                  maxLength={200}
                  onChange={(e) => setEditWarningNote(e.target.value)}
                  placeholder="Optional warning note (e.g. heavy swearing, raptor attack, blood)"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-amber-300 bg-white text-xs"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleSaveCwEdit(activeTopic)}
                    className="min-h-[38px] px-4 rounded-xl bg-[#173F33] text-white text-xs font-semibold cursor-pointer"
                  >
                    Save Content Warning
                  </button>
                </div>
              </div>
            ) : null}

            {/* Content Warning Gate / Banner */}
            {topicHasContentWarning(activeTopic) && !acknowledgedTopicIds[activeTopic.id] ? (
              <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-8 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center mx-auto">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display text-xl font-bold text-red-950">
                    Content Warning — {activeTopic.contentRating === 'mature' ? '18+ Mature Thread' : activeTopic.contentRating === 'teen_plus' ? '16+ Strong Language / Mature Themes' : 'Reader Discretion Advised'}
                  </h3>
                  <p className="text-sm text-red-900 max-w-lg mx-auto">
                    This Roleplay Topic contains content beyond PG-13. Review the tags below before opening the thread.
                  </p>
                </div>
                {activeTopic.contentWarnings && activeTopic.contentWarnings.length > 0 ? (
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {activeTopic.contentWarnings.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 rounded-lg bg-red-100 border border-red-300 text-red-900 text-xs font-semibold"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : null}
                {activeTopic.contentWarningNote ? (
                  <p className="text-xs font-medium text-red-950 bg-white/80 border border-red-200 rounded-xl px-4 py-2.5 max-w-lg mx-auto">
                    <strong>Author note:</strong> {activeTopic.contentWarningNote}
                  </p>
                ) : null}
                <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTopicId(null)}
                    className="min-h-[42px] px-4 rounded-xl bg-white border border-red-200 text-red-900 text-xs font-semibold cursor-pointer"
                  >
                    Go Back
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setAcknowledgedTopicIds((prev) => ({ ...prev, [activeTopic.id]: true }))
                    }
                    className="min-h-[42px] px-5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-4 h-4" /> I Understand — Show Thread
                  </button>
                </div>
              </div>
            ) : (
              <>
                {topicHasContentWarning(activeTopic) ? (
                  <div className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
                      <strong>Content Warning:</strong>
                      <span>
                        {[
                          ...(activeTopic.contentWarnings || []),
                          activeTopic.contentWarningNote,
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'Mature themes / strong language'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setAcknowledgedTopicIds((prev) => ({ ...prev, [activeTopic.id]: false }))
                      }
                      className="underline font-semibold text-amber-900 cursor-pointer shrink-0"
                    >
                      Re-hide
                    </button>
                  </div>
                ) : null}

                {/* Opening Post Card */}
                {renderCharacterPostCard({
                  id: activeTopic.id,
                  authorName: activeTopic.authorName,
                  authorAvatar: activeTopic.authorAvatar,
                  authorRoleColor: activeTopic.authorRoleColor,
                  authorAcademicYear: activeTopic.authorAcademicYear,
                  ridingMount: activeTopic.ridingMount,
                  body: activeTopic.body,
                  signature: activeTopic.signature,
                  istTimestamp: activeTopic.istTimestamp,
                  isOpening: true,
                })}

                {/* Replies */}
                {activeTopic.replies.map((r) =>
                  renderCharacterPostCard({
                    id: r.id,
                    authorName: r.authorName,
                    authorAvatar: r.authorAvatar,
                    authorRoleColor: r.authorRoleColor,
                    authorAcademicYear: r.authorAcademicYear,
                    ridingMount: r.ridingMount,
                    body: r.body,
                    signature: r.signature,
                    istTimestamp: r.istTimestamp,
                  }),
                )}

                {/* Reply Composer */}
                {(activeTopic.status || 'active') === 'closed' ? (
                  <div className="bg-stone-100 border border-stone-300 rounded-2xl p-5 text-sm text-stone-700 text-center">
                    This Roleplay Topic is <strong>Closed</strong>. New replies are locked.
                  </div>
                ) : (
                  <form
                    onSubmit={handlePostReply}
                    className="bg-white border border-[#DFE3D9] rounded-2xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-display font-bold text-[#13201B]">
                        Reply as <span style={{ color: character.primaryRoleColor || '#173F33' }}>{character.name}</span>
                        <span className="ml-2 text-[11px] font-normal text-[#52615A]">
                          · Swearing allowed
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => wrapSelectionHelper(setReplyBody, '*action*')}
                          className="px-2.5 py-1 rounded-lg bg-[#ECEEE7] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          title="Insert *italics* for actions"
                        >
                          <Italic className="w-3 h-3" /> Action
                        </button>
                        <button
                          type="button"
                          onClick={() => wrapSelectionHelper(setReplyBody, '**dialogue**')}
                          className="px-2.5 py-1 rounded-lg bg-[#ECEEE7] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          title="Insert **bold** for dialogue"
                        >
                          <Bold className="w-3 h-3" /> Dialogue
                        </button>
                      </div>
                    </div>

                    <MentionField
                      multiline
                      rows={4}
                      value={replyBody}
                      onChange={setReplyBody}
                      allCharacters={allCharacters}
                      menuPosition="top"
                      placeholder="Write your multi-paragraph reply... Use *italics* for actions, **bold** for dialogue, and @CharacterName to tag someone."
                      className="w-full p-3.5 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] focus:bg-white text-sm"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-[#52615A] flex flex-wrap items-center gap-2 font-mono">
                        <span
                          className={
                            replyBody.trim().length >= RP_XP_MIN_CHARS
                              ? 'text-[#15803D] font-semibold'
                              : ''
                          }
                        >
                          {replyBody.trim().length} / {RP_XP_MIN_CHARS} chars (+70 XP)
                        </span>
                        {isOnCooldown ? (
                          <span className="inline-flex items-center gap-1 text-[#B45309]">
                            <Clock className="w-3.5 h-3.5" /> Cooldown: {formatCooldown(cooldownRemainingMs)}
                          </span>
                        ) : (
                          <span className="text-[#0F766E]">XP Ready</span>
                        )}
                      </div>

                      <button
                        type="submit"
                        className="min-h-[42px] px-5 rounded-xl bg-[#173F33] hover:bg-[#0E261F] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" /> Post Reply
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {zoneTopics.length === 0 ? (
              <div className="bg-white border border-[#DFE3D9] rounded-2xl p-10 text-center space-y-3">
                <BookOpen className="w-8 h-8 text-[#52615A] mx-auto opacity-70" />
                <h2 className="font-display text-lg font-bold text-[#13201B]">
                  No Roleplay Topics in {zone.name} yet
                </h2>
                <p className="text-sm text-[#52615A] max-w-md mx-auto">
                  Start a multi-paragraph story thread separate from live chat. Write 150+ characters (2-min cooldown per character) to earn +70 XP.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setTopicZoneId(zone.id);
                    setCreateOpen(true);
                  }}
                  className="min-h-[42px] px-5 rounded-xl bg-[#173F33] text-white text-xs font-semibold cursor-pointer"
                >
                  Start First Topic
                </button>
              </div>
            ) : (
              zoneTopics.map((topic) => {
                const hasCw = topicHasContentWarning(topic);
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setActiveTopicId(topic.id)}
                    className={`w-full text-left bg-white border rounded-2xl p-5 transition-colors cursor-pointer space-y-2 ${
                      topic.contentRating === 'mature'
                        ? 'border-red-200 hover:border-red-400'
                        : hasCw
                          ? 'border-amber-200 hover:border-amber-400'
                          : 'border-[#DFE3D9] hover:border-[#173F33]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {renderStatusBadge(topic.status)}
                        {renderPrivacyBadge(topic)}
                        {renderRatingBadge(topic)}
                        <span className="text-xs font-mono text-[#52615A]">
                          {topic.replies.length} {topic.replies.length === 1 ? 'reply' : 'replies'}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-[#52615A]">
                        {topic.istTimestamp || 'IST'}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-[#13201B]">{topic.title}</h3>
                    <div className="text-xs text-[#52615A] flex flex-wrap items-center gap-2">
                      <span className="font-semibold" style={{ color: topic.authorRoleColor }}>
                        {topic.authorName}
                      </span>
                      <span className="font-mono">Year {topic.authorAcademicYear ?? 1}</span>
                      {topic.ridingMount ? (
                        <span className="text-[#0F766E] font-medium">· Riding {topic.ridingMount}</span>
                      ) : null}
                    </div>
                    {hasCw && !acknowledgedTopicIds[topic.id] ? (
                      <p className="text-xs italic text-red-900 bg-red-50/70 border border-red-200 rounded-lg px-3 py-1.5">
                        Preview hidden behind Content Warning
                        {topic.contentWarnings && topic.contentWarnings.length > 0
                          ? `: ${topic.contentWarnings.join(', ')}`
                          : ''}
                        {topic.contentWarningNote ? ` — ${topic.contentWarningNote}` : ''}
                      </p>
                    ) : (
                      <p className="text-sm text-[#3B4B44] line-clamp-2">{topic.body}</p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        )
      ) : (
        /* TAB 2: Live Location Chat with @CharacterName mentions */
        <div className="bg-white border border-[#DFE3D9] rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#13201B]">
              {zone.name} — Live Location Chat
            </h2>
            <p className="text-xs text-[#52615A]">
              Quick real-time chatter scoped to {zone.name}. Swearing allowed (keep OOC respectful) · Type @CharacterName to tag someone and send an inbox alert.
            </p>
          </div>

          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {zoneChat.length === 0 ? (
              <p className="text-sm text-[#52615A] py-4">
                Quiet here at {zone.name}. Say hello or tag a friend with @CharacterName!
              </p>
            ) : (
              zoneChat.map((m) => {
                const isHl = highlightMessageId === m.id;
                return (
                  <div
                    key={m.id}
                    id={`jump_${m.id}`}
                    className={`p-3 rounded-xl border transition-all text-xs space-y-1 ${
                      isHl
                        ? 'bg-[#FFFBEB] border-[#D97706] ring-2 ring-[#F59E0B]/40'
                        : 'bg-[#F5F6F2] border-[#ECEEE7]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ImageWithFallback
                          src={m.authorAvatar}
                          alt={m.authorName}
                          className="w-6 h-6 rounded-md object-cover shrink-0"
                          fallbackTitle={m.authorName.slice(0, 1)}
                          fallbackColor={m.roleColor}
                        />
                        <span className="font-bold" style={{ color: m.roleColor }}>
                          {m.authorName}
                        </span>
                        <span className="font-mono text-[10px] text-[#52615A]">
                          Yr {m.academicYear ?? 1}
                        </span>
                        {m.ridingMount ? (
                          <span className="text-[10px] font-semibold text-[#0F766E]">
                            · Riding {m.ridingMount}
                          </span>
                        ) : null}
                      </div>
                      <span className="text-[10px] font-mono text-[#52615A]">
                        {m.istTimestamp || 'IST'}
                      </span>
                    </div>
                    <p className={`text-sm text-[#13201B] ${m.isEmote ? 'italic' : ''}`}>
                      {m.isEmote ? <strong>{m.authorName} </strong> : null}
                      {renderRichRoleplayText(m.text, allCharacters, { singleLine: true })}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSendLocationChat} className="flex gap-2 pt-3 border-t border-[#ECEEE7]">
            <MentionField
              value={chatInput}
              onChange={setChatInput}
              allCharacters={allCharacters}
              menuPosition="top"
              placeholder={`Message ${zone.name} as ${character.name}... (@name or /me)`}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] focus:bg-white text-sm"
            />
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-[#173F33] hover:bg-[#0E261F] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" /> Send
            </button>
          </form>
        </div>
      )}

      {/* Start New Topic Modal */}
      {createOpen ? (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateTopic}
            className="w-full max-w-2xl bg-white border border-[#DFE3D9] rounded-3xl p-6 space-y-4 my-8 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#13201B]">
                Start New Roleplay Topic
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-2 rounded-xl hover:bg-[#ECEEE7] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#3B4B44]">Topic Title</span>
                <input
                  required
                  maxLength={120}
                  value={topicTitle}
                  onChange={(e) => setTopicTitle(e.target.value)}
                  placeholder="e.g. Dusk Patrol Along the Fern Ridge"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#3B4B44]">Location Tag</span>
                <select
                  value={topicZoneId}
                  onChange={(e) => setTopicZoneId(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
                >
                  {allZones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Privacy Setting */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-[#3B4B44] block">Privacy Setting</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'open' as const, label: 'Open to Everyone', icon: Globe },
                  { id: 'invite' as const, label: 'Invite-Only / Private', icon: Lock },
                  { id: 'division' as const, label: 'Division-Only', icon: Shield },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = topicPrivacy === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTopicPrivacy(opt.id)}
                      className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        active
                          ? 'bg-[#173F33] text-white border-[#173F33]'
                          : 'bg-[#F5F6F2] text-[#3B4B44] border-[#DFE3D9]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" /> {opt.label}
                    </button>
                  );
                })}
              </div>

              {topicPrivacy === 'invite' ? (
                <div className="p-3 rounded-xl bg-[#F5F6F2] border border-[#DFE3D9] space-y-2">
                  <div className="text-xs font-semibold text-[#3B4B44] flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" /> Select Invited Characters ({invitedIds.length} selected)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto">
                    {allCharacters
                      .filter((c) => c.id !== character.id)
                      .map((c) => {
                        const checked = invitedIds.includes(c.id);
                        return (
                          <label
                            key={c.id}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${
                              checked ? 'bg-[#ECFDF5] border border-[#A7F3D0]' : 'bg-white border border-[#ECEEE7]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleInvitedChar(c.id)}
                            />
                            <span className="truncate font-medium">{c.name}</span>
                          </label>
                        );
                      })}
                  </div>
                </div>
              ) : null}

              {topicPrivacy === 'division' ? (
                <select
                  value={topicDivisionId}
                  onChange={(e) => setTopicDivisionId(e.target.value as DivisionId)}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
                >
                  {DIVISIONS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.shortName})
                    </option>
                  ))}
                </select>
              ) : null}
            </div>

            {/* Content Rating & Warning */}
            <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-700" />
                  Content Rating & Warning (Optional)
                </span>
                <span className="text-[11px] text-amber-900">Swearing is allowed</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'general' as const, label: 'General (PG-13)' },
                  { id: 'teen_plus' as const, label: '16+ Strong Language' },
                  { id: 'mature' as const, label: '18+ Mature / Heavy' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTopicRating(opt.id)}
                    className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                      topicRating === opt.id
                        ? 'bg-red-700 text-white border-red-700'
                        : 'bg-white text-[#3B4B44] border-amber-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CONTENT_WARNING_PRESETS.map((tag) => {
                  const active = topicWarnings.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleWarningTag(tag, setTopicWarnings)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        active
                          ? 'bg-amber-800 text-white border-amber-800'
                          : 'bg-white text-amber-900 border-amber-300'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
              <input
                value={topicWarningNote}
                maxLength={200}
                onChange={(e) => setTopicWarningNote(e.target.value)}
                placeholder="Custom warning note (e.g. heavy swearing, raptor chase injury, mild gore)"
                className="w-full min-h-[38px] px-3 rounded-xl border border-amber-300 bg-white text-xs"
              />
            </div>

            {/* Opening Post */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#3B4B44]">Opening Post</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => wrapSelectionHelper(setTopicBody, '*action*')}
                    className="px-2 py-0.5 rounded bg-[#ECEEE7] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Italic className="w-3 h-3" /> Action
                  </button>
                  <button
                    type="button"
                    onClick={() => wrapSelectionHelper(setTopicBody, '**dialogue**')}
                    className="px-2 py-0.5 rounded bg-[#ECEEE7] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Bold className="w-3 h-3" /> Dialogue
                  </button>
                </div>
              </div>
              <MentionField
                multiline
                rows={5}
                required
                value={topicBody}
                onChange={setTopicBody}
                allCharacters={allCharacters}
                menuPosition="top"
                placeholder="Write a multi-paragraph opening post... *italics* for actions, **bold** for dialogue, and @CharacterName to tag players."
                className="w-full p-3.5 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] focus:bg-white text-sm"
              />
              <div className="text-xs font-mono text-[#52615A] flex flex-wrap items-center gap-2">
                <span
                  className={
                    topicBody.trim().length >= RP_XP_MIN_CHARS
                      ? 'text-[#15803D] font-semibold'
                      : ''
                  }
                >
                  {topicBody.trim().length} / {RP_XP_MIN_CHARS} chars for +70 XP
                </span>
                {isOnCooldown ? (
                  <span className="text-[#B45309]">
                    · Cooldown: {formatCooldown(cooldownRemainingMs)}
                  </span>
                ) : (
                  <span className="text-[#0F766E]">· XP Ready</span>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="min-h-[42px] px-4 rounded-xl bg-[#ECEEE7] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 rounded-xl bg-[#173F33] hover:bg-[#0E261F] text-white text-xs font-semibold cursor-pointer"
              >
                Publish Roleplay Topic
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
