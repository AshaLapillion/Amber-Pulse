import { useState, type FormEvent } from 'react';
import {
  Award,
  Check,
  CloudLightning,
  Crown,
  Mail,
  Newspaper,
  Plus,
  Send,
  Shield,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { WEATHER_CYCLE } from '../data/shopItems';
import { DIVISIONS } from '../data/constants';
import {
  DIVISION_CHANGE_PRICE_USD,
  PURCHASABLE_STATUS_ITEMS,
  STAFF_DISCOUNT_PERCENT,
  STATUS_ITEM_PRICE_USD,
  VIP_PASS_DAYS,
  VIP_PASS_PRICE_USD,
  VIP_PERKS_GROUPS,
  calculateDiscountedPrice,
} from '../data/vipPerks';
import type { CustomTriviaEntry, SpotlightState } from '../services/islandStore';
import type {
  CharacterDoc,
  ClubDoc,
  CourseStatusDoc,
  DivisionId,
  JobApplicationDoc,
  JobRoleDoc,
  JobSlot,
  NewsArticleDoc,
  SiteMessageDoc,
  UserAccountDoc,
} from '../types/domain';
import type { CharacterExtendedState } from '../types/extended';
import { formatTimestamp, type IstSnapshot } from '../utils/istTime';

interface ChronicleViewProps {
  character: CharacterDoc;
  news: NewsArticleDoc[];
  spotlight: SpotlightState;
  isAdmin: boolean;
  onPublishArticle: (params: {
    title: string;
    summary: string;
    category: NewsArticleDoc['category'];
  }) => Promise<void>;
}

export function ChronicleView({
  character,
  news,
  spotlight,
  isAdmin,
  onPublishArticle,
}: ChronicleViewProps) {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [category, setCategory] = useState<NewsArticleDoc['category']>(
    isAdmin ? 'bulletin' : 'journalist_article',
  );
  const [notice, setNotice] = useState<string | null>(null);

  const isJournalist = (character.jobSlots || []).some((s) => s.roleId === 'journalist');
  const canPost = isAdmin || isJournalist;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    await onPublishArticle({ title, summary, category });
    setTitle('');
    setSummary('');
    setNotice(
      category === 'journalist_article'
        ? 'Published! This counts toward your Park Journalist monthly article ($30 requirement).'
        : 'Bulletin published to The Nublar Chronicle.',
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#FFFBEB] border border-[#F59E0B]/50 rounded-2xl p-6 space-y-1.5">
          <p className="text-xs font-semibold text-[#92400E] flex items-center gap-1.5">
            <Trophy className="w-4 h-4" /> Player of the Week
          </p>
          <h2 className="font-display text-2xl font-bold text-[#78350F]">
            {spotlight.playerOfWeekName}
          </h2>
          <p className="text-sm text-[#92400E]">{spotlight.playerOfWeekNote}</p>
        </div>

        <div className="bg-[#ECFDF5] border border-[#0F766E]/35 rounded-2xl p-6 space-y-1.5">
          <p className="text-xs font-semibold text-[#0F766E] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Random User of the Week
          </p>
          <h2 className="font-display text-2xl font-bold text-[#065F46]">
            {spotlight.randomWinnerName}
          </h2>
          <p className="text-sm text-[#065F46]">
            Awarded 1 Raptor Claw, $70 cash, and 1 Big Bag of Dino Food · {spotlight.randomWinnerDate}
          </p>
        </div>
      </div>

      {notice ? (
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-xl px-4 py-3 text-sm">
          {notice}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#13201B] flex items-center gap-2">
            <Newspaper className="w-6 h-6 text-[#173F33]" />
            The Nublar Chronicle
          </h1>
          <div className="divide-y divide-[#ECEEE7]">
            {news.length === 0 ? (
              <p className="text-sm text-[#52615A] py-4">No articles published yet.</p>
            ) : (
              news.map((item) => (
                <article key={item.id} className="py-4 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#52615A]">
                    <span className="capitalize">{item.category.replace('_', ' ')}</span>
                    <span>·</span>
                    <span className="font-semibold" style={{ color: item.authorRoleColor || '#173F33' }}>
                      {item.authorName}
                    </span>
                    <span>·</span>
                    <span className="font-mono">{item.monthKey}</span>
                  </div>
                  <h2 className="font-display font-bold text-lg text-[#13201B]">{item.title}</h2>
                  <p className="text-sm text-[#34423C] leading-relaxed">{item.summary}</p>
                </article>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4 h-fit">
          <h2 className="font-display text-lg font-bold text-[#13201B]">Publish Dispatch</h2>
          {canPost ? (
            <form onSubmit={handleSubmit} className="space-y-3">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as NewsArticleDoc['category'])}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
              >
                <option value="journalist_article">Park Journalist Monthly Article</option>
                {isAdmin ? <option value="bulletin">Official Park Bulletin</option> : null}
                {isAdmin ? <option value="term_update">Academy Term Update</option> : null}
                {isAdmin ? <option value="event">Island Event</option> : null}
              </select>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Headline..."
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
              />
              <textarea
                required
                rows={4}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Write your park bulletin or news story..."
                className="w-full p-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
              />
              <button type="submit" className="w-full min-h-[44px] rounded-xl bg-[#173F33] text-white text-sm font-semibold cursor-pointer">
                Publish to Chronicle
              </button>
            </form>
          ) : (
            <p className="text-sm text-[#52615A]">
              Apply for the <strong>Park Journalist</strong> role on the Job Board to publish monthly articles and earn $30/month.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

interface MailViewProps {
  character: CharacterDoc;
  allCharacters: CharacterDoc[];
  messages: SiteMessageDoc[];
  onSendMail: (
    toChar: CharacterDoc,
    subject: string,
    body: string,
    kind: SiteMessageDoc['kind'],
  ) => Promise<void>;
  onMarkRead: (msgId: string) => Promise<void>;
  onJumpToMessage?: (msg: SiteMessageDoc) => Promise<void>;
}

export function MailView({
  character,
  allCharacters,
  messages,
  onSendMail,
  onMarkRead,
  onJumpToMessage,
}: MailViewProps) {
  const [toId, setToId] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [kind, setKind] = useState<SiteMessageDoc['kind']>('mail');
  const [notice, setNotice] = useState<string | null>(null);

  // Strictly isolate inbox to the active character sub-account
  const inbox = messages.filter((m) => m.toCharId === character.id);
  const sent = messages.filter((m) => m.fromCharId === character.id);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const target = allCharacters.find((c) => c.id === toId);
    if (!target || !subject.trim() || !body.trim()) return;
    await onSendMail(target, subject, body, kind);
    setSubject('');
    setBody('');
    setNotice(`Sent to ${target.name}.`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#13201B] flex items-center gap-2">
            <Mail className="w-6 h-6 text-[#173F33]" />
            {character.name}’s Inbox ({inbox.length})
          </h1>
          <p className="text-xs text-[#52615A] mt-0.5">
            Isolated strictly to this active character sub-account, including @mention alerts.
          </p>
        </div>
        <div className="divide-y divide-[#ECEEE7]">
          {inbox.length === 0 ? (
            <p className="text-sm text-[#52615A] py-4">Your inbox is empty.</p>
          ) : (
            inbox.map((m) => {
              const isMention = m.kind === 'mention';
              return (
                <article
                  key={m.id}
                  className={`py-4 space-y-2 ${m.read ? 'opacity-80' : ''}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#13201B] flex items-center gap-1.5">
                      {!m.read ? <span className="text-[#D97706]">●</span> : null}
                      {isMention ? (
                        <span className="px-2 py-0.5 rounded-md bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] text-[10px] font-bold">
                          @Mention
                        </span>
                      ) : null}
                      <span>{m.subject}</span>
                    </span>
                    <span className="text-[#52615A] font-mono">
                      {m.istTimestamp || formatTimestamp(m.createdAt)}
                    </span>
                  </div>
                  <div className="text-xs text-[#52615A]">
                    From <strong className="text-[#13201B]">{m.fromName}</strong>
                    {m.sourceLabel ? (
                      <>
                        {' '}
                        · in <strong className="text-[#173F33]">{m.sourceLabel}</strong>
                      </>
                    ) : (
                      <> · <span className="capitalize">{m.kind.replace('_', ' ')}</span></>
                    )}
                  </div>
                  <p
                    className={`text-sm leading-relaxed ${
                      isMention
                        ? 'bg-[#F5F6F2] border border-[#ECEEE7] rounded-xl px-3.5 py-2.5 text-[#1F2D27]'
                        : 'text-[#34423C]'
                    }`}
                  >
                    {m.body}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-0.5">
                    {isMention && m.sourceType && onJumpToMessage ? (
                      <button
                        type="button"
                        onClick={() => void onJumpToMessage(m)}
                        className="min-h-[34px] px-3.5 rounded-lg bg-[#173F33] hover:bg-[#0E261F] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                      >
                        Jump to Message
                      </button>
                    ) : null}
                    {!m.read ? (
                      <button
                        type="button"
                        onClick={() => onMarkRead(m.id)}
                        className="text-xs font-semibold text-[#173F33] underline cursor-pointer"
                      >
                        Mark as Read
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })
          )}
        </div>
        {sent.length > 0 ? (
          <div className="pt-4 border-t border-[#ECEEE7] space-y-2">
            <h2 className="text-sm font-bold text-[#52615A]">Sent ({sent.length})</h2>
            {sent.slice(0, 5).map((m) => (
              <div key={m.id} className="text-xs text-[#52615A]">
                To <strong>{m.toName}</strong>: {m.subject}
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <form onSubmit={handleSend} className="lg:col-span-5 bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-3 h-fit">
        <h2 className="font-display text-xl font-bold text-[#13201B]">Compose Message</h2>
        <p className="text-xs text-[#52615A]">
          Admins use "Admin Daily Absence Explanation" when unable to check in to Asha Lapillion.
        </p>
        {notice ? <p className="text-xs text-[#15803D]">{notice}</p> : null}
        <select
          required
          value={toId}
          onChange={(e) => setToId(e.target.value)}
          className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
        >
          <option value="">Select recipient...</option>
          {allCharacters.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as SiteMessageDoc['kind'])}
          className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
        >
          <option value="mail">General Character Mail</option>
          <option value="admin_absence">Admin Daily Absence Explanation</option>
        </select>
        <input
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject..."
          className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
        />
        <textarea
          required
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write your message..."
          className="w-full p-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
        />
        <button type="submit" className="w-full min-h-[44px] rounded-xl bg-[#173F33] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
          <Send className="w-4 h-4" /> Send Mail
        </button>
      </form>
    </div>
  );
}

interface AdminVipViewProps {
  account: UserAccountDoc;
  character: CharacterDoc;
  allCharacters: CharacterDoc[];
  jobRoles: JobRoleDoc[];
  ext: CharacterExtendedState;
  isVip: boolean;
  isAdmin: boolean;
  ist: IstSnapshot;
  clubs: ClubDoc[];
  applications: JobApplicationDoc[];
  courses: CourseStatusDoc[];
  spotlight: SpotlightState;
  weatherIndex: number;
  customTrivia: CustomTriviaEntry[];
  onReviewClub: (clubId: string, status: 'approved' | 'rejected') => Promise<void>;
  onReviewJobApp: (app: JobApplicationDoc, decision: 'approved' | 'rejected') => Promise<void>;
  onCreateJobRole: (params: { name: string; description: string; weeklyPay: number; colorHex: string }) => Promise<void>;
  onIssueInstructorNotice: (course: CourseStatusDoc) => Promise<void>;
  onToggleInstructorProbation: (course: CourseStatusDoc, target: CharacterDoc, putOnProbation: boolean) => Promise<void>;
  onEvaluateJournalist: (target: CharacterDoc, published: boolean) => Promise<void>;
  onModerate: (target: CharacterDoc, action: 'warn' | 'mute' | 'unmute', reason: string) => Promise<void>;
  onSaveSpotlight: (next: SpotlightState) => void;
  onChangeWeather: (idx: number) => void;
  onSaveCustomTrivia: (items: CustomTriviaEntry[]) => void;
  onGrantVip: (targetUid: string, isVip: boolean) => Promise<void>;
  onChangeCharacterDivision: (target: CharacterDoc, nextDivisionId: DivisionId) => Promise<void>;
  onAdminUpdateCharacterDetails: (target: CharacterDoc, fields: { academicYear: number; statusItem: string; jobSlots: JobSlot[] }) => Promise<void>;
  onSaveExt: (next: CharacterExtendedState) => void;
  onAwardSpotlightWinner: (target: CharacterDoc, cash: number) => Promise<void>;
  signedInPlayerCount: number;
  freeVipPromoActive: boolean;
  freeVipThreshold: number;
}

export function AdminVipView({
  account,
  character,
  allCharacters,
  jobRoles,
  ext,
  isVip,
  isAdmin,
  ist,
  clubs,
  applications,
  courses,
  spotlight,
  weatherIndex,
  customTrivia,
  onReviewClub,
  onReviewJobApp,
  onCreateJobRole,
  onIssueInstructorNotice,
  onToggleInstructorProbation,
  onEvaluateJournalist,
  onModerate,
  onSaveSpotlight,
  onChangeWeather,
  onSaveCustomTrivia,
  onGrantVip,
  onChangeCharacterDivision,
  onAdminUpdateCharacterDetails,
  onSaveExt,
  onAwardSpotlightWinner,
  signedInPlayerCount,
  freeVipPromoActive,
  freeVipThreshold,
}: AdminVipViewProps) {
  const [roleName, setRoleName] = useState('');
  const [roleDesc, setRoleDesc] = useState('');
  const [rolePay, setRolePay] = useState('50');
  const [roleHex, setRoleHex] = useState('#0F766E');

  const [editingChar, setEditingChar] = useState<CharacterDoc | null>(null);
  const [editYear, setEditYear] = useState<number>(1);
  const [editStatusItem, setEditStatusItem] = useState<string>('');
  const [editJobSlots, setEditJobSlots] = useState<JobSlot[]>([]);
  const [selectedAddRoleId, setSelectedAddRoleId] = useState<string>('');

  const openEditModal = (c: CharacterDoc) => {
    setEditingChar(c);
    setEditYear(c.academicYear || 1);
    setEditStatusItem(c.statusItem || '');
    setEditJobSlots(c.jobSlots || []);
    setSelectedAddRoleId('');
  };

  const [triviaQ, setTriviaQ] = useState('');
  const [triviaA, setTriviaA] = useState('');
  const [triviaHint, setTriviaHint] = useState('');
  const [triviaTier, setTriviaTier] = useState<'easy' | 'medium' | 'hard'>('medium');

  const [potwCharId, setPotwCharId] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const isCaretaker = isAdmin || (character.jobSlots || []).some((s) => s.roleId === 'caretaker');
  const vipPrice = calculateDiscountedPrice(VIP_PASS_PRICE_USD, character.hasOfficialJob, account.vipPermanentFree);
  const statusPrice = calculateDiscountedPrice(STATUS_ITEM_PRICE_USD, character.hasOfficialJob, account.vipPermanentFree);

  const pendingClubs = clubs.filter((c) => c.status === 'pending');
  const pendingApps = applications.filter((a) => a.status === 'pending');

  const handleCreateRole = async (e: FormEvent) => {
    e.preventDefault();
    const num = Math.min(100, Math.max(0, Number(rolePay) || 0));
    await onCreateJobRole({ name: roleName, description: roleDesc, weeklyPay: num, colorHex: roleHex });
    setRoleName('');
    setRoleDesc('');
    setToast(`Created new role "${roleName}" at $${num}/wk (≤$100/wk cap enforced).`);
  };

  const handleAddTrivia = (e: FormEvent) => {
    e.preventDefault();
    if (!triviaQ.trim() || !triviaA.trim()) return;
    const payout: 8 | 14 | 20 = triviaTier === 'easy' ? 8 : triviaTier === 'medium' ? 14 : 20;
    onSaveCustomTrivia([
      ...customTrivia,
      { id: `ct_${Date.now()}`, tier: triviaTier, payout, question: triviaQ.trim(), answer: triviaA.trim(), hint: triviaHint.trim() || 'Think carefully about park history!' },
    ]);
    setTriviaQ('');
    setTriviaA('');
    setTriviaHint('');
    setToast('Added custom question to the trivia rotation.');
  };

  const handlePickRandomWinner = async () => {
    if (allCharacters.length === 0) return;
    const winner = allCharacters[Math.floor(Math.random() * allCharacters.length)];
    onSaveSpotlight({
      ...spotlight,
      randomWinnerName: winner.name,
      randomWinnerDate: ist.dateLabel,
      lastRandomPickWeekKey: ist.weekKey,
    });
    await onAwardSpotlightWinner(winner, 70);
    setToast(`Random User of the Week: ${winner.name}! Awarded $70, Raptor Claw, and 1 Big Bag of Dino Food.`);
  };

  return (
    <div className="space-y-6">
      {toast ? (
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-xl px-4 py-3 text-sm flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="text-xs underline cursor-pointer">Dismiss</button>
        </div>
      ) : null}

      {/* VIP Membership & Status Items Store */}
      <section className="bg-white border border-[#DFE3D9] rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#92400E]">Optional Community Supporter Perks</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#13201B] flex items-center gap-2.5 mt-1">
              <Crown className="w-7 h-7 text-[#D97706]" />
              VIP Membership & Status Items
            </h1>
            <p className="text-sm text-[#52615A] mt-1">
              $5 for 35 days (stackable across every character sub-account).{' '}
              {character.hasOfficialJob
                ? `Official Staff Discount (${STAFF_DISCOUNT_PERCENT}% off) applied automatically!`
                : 'Hold any official site job to unlock 35% off VIP automatically.'}
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono text-2xl font-bold text-[#13201B]">
              {account.vipPermanentFree
                ? 'Permanent Free'
                : freeVipPromoActive
                  ? 'FREE ($0)'
                  : `$${vipPrice.toFixed(2)} / ${VIP_PASS_DAYS}d`}
            </div>
            <div className="text-xs text-[#52615A]">
              {account.vipPermanentFree
                ? 'Founder Permanent VIP'
                : freeVipPromoActive
                  ? `Free Launch Promo (${signedInPlayerCount}/${freeVipThreshold} players)`
                  : isVip
                    ? 'VIP Active on Master Account'
                    : 'Standard Membership'}
            </div>
          </div>
        </div>

        {freeVipPromoActive ? (
          <div className="bg-[#ECFDF5] border border-[#10B981]/50 rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="text-sm font-bold text-[#065F46] flex items-center gap-2">
                  <Crown className="w-4 h-4 text-[#D97706]" />
                  Free VIP Launch Promo Active — Everyone Has VIP!
                </div>
                <p className="text-xs text-[#065F46]/90">
                  VIP membership is completely free for every signed-in player until{' '}
                  <strong>{freeVipThreshold} unique players</strong> join Isla Veridian. Once we reach{' '}
                  {freeVipThreshold}, normal pricing (${vipPrice.toFixed(2)} / {VIP_PASS_DAYS}d) automatically turns on.
                </p>
              </div>
              <div className="font-mono text-sm font-bold text-[#065F46] shrink-0 tabular-nums">
                {signedInPlayerCount} / {freeVipThreshold} players
              </div>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#A7F3D0] overflow-hidden">
              <div
                className="h-full bg-[#059669] rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, Math.round((signedInPlayerCount / freeVipThreshold) * 100))}%` }}
              />
            </div>
            <p className="text-[11px] font-medium text-[#065F46]">
              {Math.max(0, freeVipThreshold - signedInPlayerCount)} more unique player
              {freeVipThreshold - signedInPlayerCount === 1 ? '' : 's'} until paid VIP begins (multiple character sub-accounts from the same player only count once).
            </p>
          </div>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {VIP_PERKS_GROUPS.map((grp) => (
            <div key={grp.title} className="bg-[#F5F6F2] rounded-2xl p-5 space-y-2.5">
              <h2 className="font-display font-bold text-sm text-[#13201B]">{grp.title}</h2>
              <ul className="space-y-1.5 text-xs text-[#3B4B44]">
                {grp.items.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="bg-[#F5F6F2] border border-[#DFE3D9] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#3B4B44] space-y-0.5 max-w-2xl">
            <div className="font-bold text-[#13201B]">
              {freeVipPromoActive
                ? 'No Payment Needed During Launch Promo'
                : 'Online Checkout Not Connected'}
            </div>
            <p>
              {freeVipPromoActive
                ? 'Every player automatically enjoys full VIP perks for free while we grow to 20 unique players. No card or payment link is needed.'
                : 'Online checkout is currently disabled. VIP passes and Status Titles can be granted directly by the Main Admin (Asha Lapillion).'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!account.vipPermanentFree && freeVipPromoActive ? (
              <span className="min-h-[40px] px-4 rounded-xl bg-[#059669] text-white text-xs font-semibold inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                VIP Active — Free Launch Promo ({signedInPlayerCount}/{freeVipThreshold})
              </span>
            ) : null}
            {isAdmin ? (
              <button
                type="button"
                onClick={() => {
                  onSaveExt({ ...ext, vipDaysRemaining: ext.vipDaysRemaining + VIP_PASS_DAYS });
                  setToast(`Added +${VIP_PASS_DAYS} stackable VIP days to ${account.displayName}.`);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold cursor-pointer"
              >
                Admin Grant +35 Days
              </button>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PURCHASABLE_STATUS_ITEMS.map((st) => {
            const owned = ext.statusItemsOwned.includes(st.title);
            return (
              <div key={st.id} className="border border-[#DFE3D9] rounded-xl p-4 space-y-2.5 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="font-semibold text-sm flex items-center gap-1.5" style={{ color: st.colorHex }}>
                    <Award className="w-4 h-4" /> {st.title}
                  </div>
                  <p className="text-xs text-[#52615A]">{st.desc}</p>
                </div>
                {owned ? (
                  <span className="text-xs font-semibold text-[#15803D]">Owned</span>
                ) : (
                  <div className="space-y-1.5">
                    <div className="text-xs font-mono font-semibold text-[#52615A]">
                      ${statusPrice.toFixed(2)} {character.hasOfficialJob && !account.vipPermanentFree ? '(35% staff rate)' : ''}
                    </div>
                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSaveExt({ ...ext, statusItemsOwned: [...ext.statusItemsOwned, st.title] });
                          setToast(`Granted status title "${st.title}"!`);
                        }}
                        className="w-full py-2 rounded-lg bg-[#173F33] hover:bg-[#0E261F] text-white text-xs font-semibold cursor-pointer"
                      >
                        Admin Grant Title
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#52615A] block">
                        Ask the Main Admin to grant
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Upcoming $3.00 Division Change Pass */}
        <div className="bg-[#F5F6F2] border border-[#DFE3D9] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-bold text-base text-[#13201B]">
                Division Change Pass
              </span>
              <span className="font-mono text-xs font-bold text-[#173F33] bg-white border border-[#DFE3D9] px-2.5 py-0.5 rounded-full">
                ${DIVISION_CHANGE_PRICE_USD.toFixed(2)} USD
              </span>
            </div>
            <p className="text-xs text-[#52615A]">
              Your first Division Sorting Quiz at signup is always free. Once online billing is connected for VIP and other paid perks, switching a character to a different Park Division (Gallimimus Group, Asset Control Division, Mosasaur Maritime Corps, Stegosaur Systems Guild, or Dromaeosaur Diplomatic Division) costs{' '}
              <strong>${DIVISION_CHANGE_PRICE_USD.toFixed(2)}</strong> per transfer.
            </p>
          </div>
          <div className="shrink-0 text-xs font-medium text-[#52615A] bg-white border border-[#DFE3D9] rounded-xl px-3.5 py-2.5">
            {isAdmin ? 'Use Roster dropdown below to transfer' : 'Checkout coming soon · Ask Main Admin'}
          </div>
        </div>
      </section>

      {/* Admin & Caretaker Control Center */}
      {isAdmin || isCaretaker ? (
        <section className="space-y-6">
          <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5">
              <h2 className="font-display text-2xl font-bold text-[#13201B] flex items-center gap-2">
                <Shield className="w-6 h-6 text-[#B91C1C]" />
                {account.isFounder
                  ? 'Main Admin Control Center'
                  : isAdmin
                    ? 'Admin Control Center'
                    : 'Caretaker Moderation Panel'}
              </h2>
              {account.isFounder ? (
                <p className="text-xs font-semibold text-[#B91C1C]">
                  Founder & Main Admin Account · Asha Lapillion ({account.email})
                </p>
              ) : null}
            </div>
            {isAdmin ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#52615A] inline-flex items-center gap-1">
                  <CloudLightning className="w-4 h-4" /> Weather:
                </span>
                {WEATHER_CYCLE.map((w, idx) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => onChangeWeather(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      weatherIndex === idx ? 'bg-[#173F33] text-white' : 'bg-[#ECEEE7] text-[#13201B]'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {isAdmin ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Club Approval Queue */}
              <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-3">
                <h3 className="font-display font-bold text-lg text-[#13201B]">
                  Club Approval Queue ({pendingClubs.length})
                </h3>
                {pendingClubs.length === 0 ? (
                  <p className="text-sm text-[#52615A]">No clubs waiting for review.</p>
                ) : (
                  pendingClubs.map((club) => (
                    <div key={club.id} className="p-3.5 rounded-xl bg-[#F5F6F2] flex items-center justify-between gap-3">
                      <div>
                        <span className="inline-block px-2 py-0.5 rounded text-xs font-semibold text-white" style={{ backgroundColor: club.hexColor }}>
                          {club.name}
                        </span>
                        <p className="text-xs text-[#52615A] mt-1">{club.description} · by {club.founderName}</p>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button type="button" onClick={() => onReviewClub(club.id, 'approved')} className="p-2 rounded-lg bg-[#15803D] text-white cursor-pointer"><Check className="w-4 h-4" /></button>
                        <button type="button" onClick={() => onReviewClub(club.id, 'rejected')} className="p-2 rounded-lg bg-[#B91C1C] text-white cursor-pointer"><X className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Job Application Queue */}
              <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-3">
                <h3 className="font-display font-bold text-lg text-[#13201B]">
                  Job Applications ({pendingApps.length})
                </h3>
                {pendingApps.length === 0 ? (
                  <p className="text-sm text-[#52615A]">No pending staff applications.</p>
                ) : (
                  pendingApps.map((app) => (
                    <div key={app.id} className="p-3.5 rounded-xl bg-[#F5F6F2] flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-[#13201B]">
                          {app.characterName} → {app.roleName}
                          {app.targetCourseTitle ? <span className="text-[#173F33] ml-1">({app.targetCourseTitle})</span> : null}
                        </div>
                        <p className="text-xs text-[#52615A]">{app.pitch}</p>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button type="button" onClick={() => onReviewJobApp(app, 'approved')} className="p-2 rounded-lg bg-[#15803D] text-white cursor-pointer"><Check className="w-4 h-4" /></button>
                        <button type="button" onClick={() => onReviewJobApp(app, 'rejected')} className="p-2 rounded-lg bg-[#B91C1C] text-white cursor-pointer"><X className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Create New Job Role (<= $100/wk cap) */}
              <form onSubmit={handleCreateRole} className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-3">
                <h3 className="font-display font-bold text-lg text-[#13201B] flex items-center gap-2">
                  <Plus className="w-5 h-5" /> Create New Job Role (≤ $100/wk Cap)
                </h3>
                <input required value={roleName} onChange={(e) => setRoleName(e.target.value)} placeholder="Role title..." className="w-full min-h-[40px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm" />
                <input required value={roleDesc} onChange={(e) => setRoleDesc(e.target.value)} placeholder="Responsibilities..." className="w-full min-h-[40px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm" />
                <div className="flex gap-2">
                  <input type="number" min={0} max={100} value={rolePay} onChange={(e) => setRolePay(e.target.value)} className="w-28 min-h-[40px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] font-mono text-sm" />
                  <input type="color" value={roleHex} onChange={(e) => setRoleHex(e.target.value)} className="w-12 h-10 rounded-lg border border-[#DFE3D9]" />
                  <button type="submit" className="flex-1 min-h-[40px] rounded-xl bg-[#173F33] text-white text-sm font-semibold cursor-pointer">Add Role</button>
                </div>
              </form>

              {/* Weekly Spotlights */}
              <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-3">
                <h3 className="font-display font-bold text-lg text-[#13201B]">Weekly Spotlights</h3>
                <div className="flex gap-2">
                  <select value={potwCharId} onChange={(e) => setPotwCharId(e.target.value)} className="flex-1 min-h-[40px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm">
                    <option value="">Select Player of the Week...</option>
                    {allCharacters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const target = allCharacters.find((c) => c.id === potwCharId);
                      if (!target) return;
                      onSaveSpotlight({ ...spotlight, playerOfWeekName: target.name, playerOfWeekNote: 'Awarded Player of the Week Raptor Claw!' });
                      setToast(`Awarded Player of the Week to ${target.name}!`);
                    }}
                    className="px-4 rounded-xl bg-[#D97706] text-white text-xs font-semibold cursor-pointer"
                  >
                    Set POTW
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handlePickRandomWinner}
                  className="w-full min-h-[42px] rounded-xl bg-[#173F33] text-white text-sm font-semibold cursor-pointer"
                >
                  Pick Random User of the Week Now (+$70, Claw & Food)
                </button>
              </div>

              {/* Trivia Manager */}
              <form onSubmit={handleAddTrivia} className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-3 lg:col-span-2">
                <h3 className="font-display font-bold text-lg text-[#13201B]">Admin Trivia Manager (+ Custom Questions)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <select value={triviaTier} onChange={(e) => setTriviaTier(e.target.value as 'easy' | 'medium' | 'hard')} className="min-h-[40px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm">
                    <option value="easy">Easy ($8)</option>
                    <option value="medium">Medium ($14)</option>
                    <option value="hard">Hard ($20)</option>
                  </select>
                  <input required value={triviaQ} onChange={(e) => setTriviaQ(e.target.value)} placeholder="Question text..." className="sm:col-span-3 min-h-[40px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm" />
                  <input required value={triviaA} onChange={(e) => setTriviaA(e.target.value)} placeholder="Expected answer..." className="sm:col-span-2 min-h-[40px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm" />
                  <input value={triviaHint} onChange={(e) => setTriviaHint(e.target.value)} placeholder="Weekly hint clue..." className="min-h-[40px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm" />
                  <button type="submit" className="min-h-[40px] rounded-xl bg-[#173F33] text-white text-sm font-semibold cursor-pointer">Add Question</button>
                </div>
              </form>

              {/* Instructor 1-Week Notice & Probation */}
              {courses.length > 0 ? (
                <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-3 lg:col-span-2">
                  <h3 className="font-display font-bold text-lg text-[#13201B]">Instructor Notice & Probation Tracker</h3>
                  {courses.map((course) => {
                    const instChar = allCharacters.find((c) => c.id === course.instructorCharId);
                    return (
                      <div key={course.id} className="p-3.5 rounded-xl bg-[#F5F6F2] flex flex-wrap items-center justify-between gap-3 text-sm">
                        <div>
                          <strong>{course.code} {course.title}</strong> · {course.instructorName} · Week {course.lastPostedWeek}/{course.currentTermWeek} ({course.status})
                        </div>
                        <div className="flex gap-2">
                          <button type="button" onClick={() => onIssueInstructorNotice(course)} className="px-3 py-1.5 rounded-lg bg-[#D97706] text-white text-xs font-semibold cursor-pointer">
                            Send 1-Week Notice
                          </button>
                          {instChar ? (
                            <button
                              type="button"
                              onClick={() => onToggleInstructorProbation(course, instChar, course.status !== 'probation')}
                              className="px-3 py-1.5 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                            >
                              {course.status === 'probation' ? 'Lift Probation' : 'Put On Probation ($0)'}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Roster Moderation & Journalist Monthly Check */}
          <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-3">
            <h3 className="font-display font-bold text-lg text-[#13201B]">Character Roster & Staff Compliance</h3>
            <div className="divide-y divide-[#ECEEE7]">
              {allCharacters.map((c) => {
                const isJourno = (c.jobSlots || []).some((s) => s.roleId === 'journalist');
                return (
                  <div key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div>
                      <strong style={{ color: c.primaryRoleColor || '#13201B' }}>{c.name}</strong>
                      <span className="text-xs text-[#52615A] ml-2">
                        Lv.{c.level} · Yr {c.academicYear} · {c.statusItem || 'Newcomer'} · Warnings: {c.warningsCount || 0} {c.muted ? '· MUTED' : ''}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 items-center">
                      {isAdmin ? (
                        <button type="button" onClick={() => openEditModal(c)} className="px-2.5 py-1 rounded-lg bg-[#173F33] text-white text-xs font-semibold cursor-pointer">Edit Year, Rank & Job</button>
                      ) : null}
                      <button type="button" onClick={() => onModerate(c, 'warn', 'Please review community rules.')} className="px-2.5 py-1 rounded-lg bg-[#FFFBEB] text-[#92400E] text-xs font-semibold cursor-pointer">Warn</button>
                      <button type="button" onClick={() => onModerate(c, c.muted ? 'unmute' : 'mute', '')} className="px-2.5 py-1 rounded-lg bg-[#ECEEE7] text-xs font-semibold cursor-pointer">{c.muted ? 'Unmute' : 'Mute'}</button>
                      {isAdmin && isJourno ? (
                        <>
                          <button type="button" onClick={() => onEvaluateJournalist(c, true)} className="px-2.5 py-1 rounded-lg bg-[#15803D] text-white text-xs font-semibold cursor-pointer">Pay $30 Article</button>
                          <button type="button" onClick={() => onEvaluateJournalist(c, false)} className="px-2.5 py-1 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer">Log Missed Month</button>
                        </>
                      ) : null}
                      {isAdmin ? (
                        <>
                          <select
                            value={c.divisionId}
                            onChange={async (e) => {
                              const nextDiv = e.target.value as DivisionId;
                              if (nextDiv === c.divisionId) return;
                              await onChangeCharacterDivision(c, nextDiv);
                              const label = DIVISIONS.find((d) => d.id === nextDiv)?.name || nextDiv;
                              setToast(`Transferred ${c.name} to ${label}.`);
                            }}
                            aria-label={`Division for ${c.name}`}
                            className="px-2 py-1 rounded-lg border border-[#DFE3D9] bg-[#F5F6F2] text-xs font-medium text-[#13201B] cursor-pointer"
                          >
                            {DIVISIONS.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name}
                              </option>
                            ))}
                          </select>
                          <button type="button" onClick={() => onGrantVip(c.ownerUid, true)} className="px-2.5 py-1 rounded-lg bg-[#D97706] text-white text-xs font-semibold cursor-pointer">Grant VIP</button>
                        </>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {editingChar ? (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-[#DFE3D9]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#13201B]">
                Edit Year, Rank & Job: {editingChar.name}
              </h2>
              <button
                type="button"
                onClick={() => setEditingChar(null)}
                className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#52615A]">Academic Year (1–20)</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={editYear}
                  onChange={(e) => setEditYear(Number(e.target.value) || 1)}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] font-mono text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#52615A]">Rank / Status Title</label>
                <input
                  type="text"
                  value={editStatusItem}
                  onChange={(e) => setEditStatusItem(e.target.value)}
                  placeholder="e.g. Park Operations Director, Senior Specialist..."
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-[#52615A]">Assigned Job Roles (Max 3)</label>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {editJobSlots.length === 0 ? (
                    <p className="text-xs text-[#52615A]">No official jobs assigned (Normal User · White chat color).</p>
                  ) : (
                    editJobSlots.map((slot) => (
                      <div
                        key={slot.roleId}
                        className="flex items-center justify-between bg-[#F5F6F2] px-3 py-2 rounded-xl text-xs"
                      >
                        <span className="font-semibold" style={{ color: slot.colorHex }}>
                          {slot.roleName} ({slot.payLabel})
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditJobSlots(editJobSlots.filter((s) => s.roleId !== slot.roleId))}
                          className="text-red-600 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {editJobSlots.length < 3 ? (
                  <div className="flex gap-2 pt-1">
                    <select
                      value={selectedAddRoleId}
                      onChange={(e) => setSelectedAddRoleId(e.target.value)}
                      className="flex-1 min-h-[38px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-xs"
                    >
                      <option value="">Select job role to assign...</option>
                      {jobRoles
                        .filter((r) => !editJobSlots.some((s) => s.roleId === r.id))
                        .map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name} ({r.payLabel})
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        if (!selectedAddRoleId) return;
                        const found = jobRoles.find((r) => r.id === selectedAddRoleId);
                        if (!found) return;
                        const newSlot: JobSlot = {
                          roleId: found.id,
                          roleName: found.name,
                          colorHex: found.colorHex,
                          weeklyPay: found.weeklyPay,
                          monthlyPay: found.monthlyPay,
                          payLabel: found.payLabel,
                          status: 'active',
                          missedMonthsCount: 0,
                        };
                        setEditJobSlots([...editJobSlots, newSlot]);
                        setSelectedAddRoleId('');
                      }}
                      className="px-3 py-2 rounded-xl bg-[#173F33] text-white text-xs font-semibold cursor-pointer"
                    >
                      Add Role
                    </button>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingChar(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onAdminUpdateCharacterDetails(editingChar, {
                    academicYear: editYear,
                    statusItem: editStatusItem,
                    jobSlots: editJobSlots,
                  });
                  setToast(`Updated ${editingChar.name}'s year, rank, and jobs successfully!`);
                  setEditingChar(null);
                }}
                className="px-4 py-2 rounded-xl bg-[#173F33] text-white text-xs font-semibold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
