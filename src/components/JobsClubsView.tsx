import { useEffect, useState, type FormEvent } from 'react';
import { Briefcase, Flag, Lock, Plus, Send, Users } from 'lucide-react';
import { DIVISION_MAP, DIVISIONS } from '../data/constants';
import { ACADEMY_COURSES } from '../data/courses';
import { DIVISION_CHANGE_PRICE_USD } from '../data/vipPerks';
import type {
  CharacterDoc,
  ClubDoc,
  DivisionId,
  DivisionMessageDoc,
  JobApplicationDoc,
  JobRoleDoc,
  MentionSourceType,
} from '../types/domain';
import { formatTimestamp } from '../utils/istTime';
import { extractMentionedCharacters, renderRichRoleplayText } from '../utils/mentions';
import { MentionField } from './MentionField';

interface JobsClubsViewProps {
  mode: 'jobs' | 'clubs' | 'divisions';
  character: CharacterDoc;
  allCharacters: CharacterDoc[];
  jobRoles: JobRoleDoc[];
  applications: JobApplicationDoc[];
  clubs: ClubDoc[];
  divisionMessages: DivisionMessageDoc[];
  highlightDivisionMsgId?: string | null;
  isAdmin?: boolean;
  onClearJump?: () => void;
  onChangeDivision?: (target: CharacterDoc, nextDivisionId: DivisionId) => Promise<void>;
  onApplyJob: (role: JobRoleDoc, pitch: string, courseId?: string, courseTitle?: string) => Promise<void>;
  onResignJob: (roleId: string) => Promise<void>;
  onRequestClub: (params: { name: string; description: string; hexColor: string }) => Promise<void>;
  onJoinClub: (club: ClubDoc) => Promise<void>;
  onLeaveClub: (club: ClubDoc) => Promise<void>;
  onPostDivisionMessage: (body: string) => Promise<string | undefined>;
  onFlagMessage: (msgId: string) => Promise<void>;
  onSendMentions: (params: {
    mentionedCharacters: CharacterDoc[];
    sourceType: MentionSourceType;
    sourceLabel: string;
    previewText: string;
    jumpMessageId?: string;
  }) => Promise<number>;
}

export function JobsClubsView({
  mode,
  character,
  allCharacters,
  jobRoles,
  applications,
  clubs,
  divisionMessages,
  highlightDivisionMsgId = null,
  isAdmin = false,
  onClearJump,
  onChangeDivision,
  onApplyJob,
  onResignJob,
  onRequestClub,
  onJoinClub,
  onLeaveClub,
  onPostDivisionMessage,
  onFlagMessage,
  onSendMentions,
}: JobsClubsViewProps) {
  const [applyRole, setApplyRole] = useState<JobRoleDoc | null>(null);
  const [pitch, setPitch] = useState('');
  const [targetCourseId, setTargetCourseId] = useState('');
  const [clubName, setClubName] = useState('');
  const [clubDesc, setClubDesc] = useState('');
  const [clubHex, setClubHex] = useState('#0F766E');
  const [loungeInput, setLoungeInput] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [transferringDiv, setTransferringDiv] = useState<DivisionId | null>(null);

  const myDiv = DIVISION_MAP[character.divisionId];
  const myApps = applications.filter((a) => a.characterId === character.id);
  const activeRoleIds = new Set((character.jobSlots || []).map((s) => s.roleId));

  const handleApplySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!applyRole || pitch.trim().length < 5) return;
    const isTeachingRole = applyRole.id === 'instructor' || applyRole.id === 'assistant_instructor';
    let courseTitle: string | undefined;
    if (isTeachingRole) {
      if (!targetCourseId) {
        setNotice('Please select a specific course you wish to teach.');
        return;
      }
      const foundCourse = ACADEMY_COURSES.find((c) => c.id === targetCourseId);
      courseTitle = foundCourse ? `${foundCourse.code}: ${foundCourse.title}` : undefined;
    }
    try {
      await onApplyJob(applyRole, pitch, isTeachingRole ? targetCourseId : undefined, courseTitle);
      setNotice(`Application sent for ${applyRole.name}${courseTitle ? ` (${courseTitle})` : ''}! Await admin approval.`);
      setApplyRole(null);
      setPitch('');
      setTargetCourseId('');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to submit application.');
    }
  };

  const handleClubSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (clubName.trim().length < 2 || clubDesc.trim().length < 5) return;
    await onRequestClub({ name: clubName, description: clubDesc, hexColor: clubHex });
    setClubName('');
    setClubDesc('');
    setNotice('Club submitted to the Admin Approval Queue.');
  };

  useEffect(() => {
    if (!highlightDivisionMsgId) return;
    const t = window.setTimeout(() => {
      const el = document.getElementById(`divmsg_${highlightDivisionMsgId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (onClearJump) window.setTimeout(() => onClearJump(), 4000);
    }, 150);
    return () => window.clearTimeout(t);
  }, [highlightDivisionMsgId, onClearJump]);

  const handleLoungeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const raw = loungeInput.trim();
    if (!raw) return;
    try {
      const msgId = await onPostDivisionMessage(raw);
      setLoungeInput('');
      const mentioned = extractMentionedCharacters(raw, allCharacters, character.id);
      if (mentioned.length > 0) {
        const sent = await onSendMentions({
          mentionedCharacters: mentioned,
          sourceType: 'division_chat',
          sourceLabel: myDiv.loungeName,
          previewText: raw,
          jumpMessageId: msgId,
        });
        if (sent > 0) {
          setNotice(`Sent ${sent} @mention alert${sent > 1 ? 's' : ''} to inbox.`);
        }
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not post message.');
    }
  };

  if (mode === 'jobs') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#13201B] flex items-center gap-2">
              <Briefcase className="w-6 h-6 text-[#173F33]" />
              Official Site Job Board
            </h1>
            <p className="text-sm text-[#52615A] mt-1">
              Up to 3 active official site jobs per character—no shift buttons. Every staff member gets a custom username color and a 35% VIP Membership discount!
            </p>
          </div>
          <span className="font-mono text-sm font-semibold px-3 py-1.5 rounded-lg bg-[#ECEEE7] shrink-0">
            {(character.jobSlots || []).length} / 3 Slots Filled
          </span>
        </div>

        {notice ? (
          <div className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-xl px-4 py-3 text-sm">
            {notice}
          </div>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {jobRoles.map((role) => {
            const held = activeRoleIds.has(role.id);
            const pending = myApps.some((a) => a.roleId === role.id && a.status === 'pending');
            return (
              <article key={role.id} className="bg-white border border-[#DFE3D9] rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: role.colorHex }} />
                    <h2 className="font-display font-bold text-lg" style={{ color: role.colorHex }}>
                      {role.name}
                    </h2>
                  </div>
                  <div className="text-xs font-mono font-semibold text-[#13201B]">{role.payLabel}</div>
                  <p className="text-sm text-[#52615A] leading-relaxed">{role.description}</p>
                </div>

                {held ? (
                  <button
                    type="button"
                    onClick={() => onResignJob(role.id)}
                    className="min-h-[44px] w-full rounded-xl bg-[#ECEEE7] hover:bg-red-50 hover:text-[#B91C1C] text-sm font-semibold cursor-pointer"
                  >
                    Step Down / Resign
                  </button>
                ) : pending ? (
                  <div className="min-h-[44px] w-full rounded-xl bg-[#FFFBEB] border border-[#FCD34D] text-[#92400E] text-sm font-semibold flex items-center justify-center">
                    Application Pending
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setApplyRole(role)}
                    disabled={(character.jobSlots || []).length >= 3}
                    className="min-h-[44px] w-full rounded-xl bg-[#173F33] hover:bg-[#0E261F] text-white text-sm font-semibold cursor-pointer disabled:opacity-45"
                  >
                    Apply for Role
                  </button>
                )}
              </article>
            );
          })}
        </div>

        {applyRole ? (
          <form onSubmit={handleApplySubmit} className="bg-white border border-[#173F33] rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#13201B]">
              Apply for {applyRole.name} as {character.name}
            </h3>
            {applyRole.id === 'instructor' || applyRole.id === 'assistant_instructor' ? (
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#3B4B44]">Select Specific Course to Teach (Required)</span>
                <select
                  required
                  value={targetCourseId}
                  onChange={(e) => setTargetCourseId(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
                >
                  <option value="">Choose course from 24 options...</option>
                  {ACADEMY_COURSES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.title} ({c.category})
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <textarea
              rows={3}
              required
              minLength={5}
              maxLength={600}
              value={pitch}
              onChange={(e) => setPitch(e.target.value)}
              placeholder="Share why you’d be great in this role..."
              className="w-full p-3.5 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
            />
            <div className="flex gap-3">
              <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#173F33] text-white text-sm font-semibold cursor-pointer">
                Submit Application
              </button>
              <button type="button" onClick={() => setApplyRole(null)} className="min-h-[44px] px-5 rounded-xl bg-[#ECEEE7] text-sm font-semibold cursor-pointer">
                Cancel
              </button>
            </div>
          </form>
        ) : null}
      </div>
    );
  }

  if (mode === 'clubs') {
    const approvedClubs = clubs.filter((c) => c.status === 'approved');
    const pendingClubs = clubs.filter((c) => c.status === 'pending' && c.founderCharId === character.id);
    return (
      <div className="space-y-6">
        <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6">
          <h1 className="font-display text-2xl font-bold text-[#13201B] flex items-center gap-2">
            <Users className="w-6 h-6 text-[#173F33]" />
            Unlimited Island Clubs
          </h1>
          <p className="text-sm text-[#52615A] mt-1">
            Join unlimited clubs to display their custom hex color badges on your profile and unlock matching chat text colors.
          </p>
        </div>

        {notice ? (
          <div className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-xl px-4 py-3 text-sm">
            {notice}
          </div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {approvedClubs.map((club) => {
                const joined = (character.clubIds || []).includes(club.id);
                return (
                  <article key={club.id} className="bg-white border border-[#DFE3D9] rounded-2xl p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <span className="inline-block px-3 py-1 rounded-md text-xs font-semibold text-white" style={{ backgroundColor: club.hexColor }}>
                        {club.name}
                      </span>
                      <p className="text-sm text-[#52615A] leading-relaxed">{club.description}</p>
                      <p className="text-xs text-[#52615A] font-mono">{club.memberCount} members · by {club.founderName}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => (joined ? onLeaveClub(club) : onJoinClub(club))}
                      className={`min-h-[42px] w-full rounded-xl text-sm font-semibold cursor-pointer ${
                        joined
                          ? 'bg-[#ECEEE7] text-[#13201B] hover:bg-red-50 hover:text-[#B91C1C]'
                          : 'bg-[#173F33] text-white hover:bg-[#0E261F]'
                      }`}
                    >
                      {joined ? 'Leave Club' : 'Join Club'}
                    </button>
                  </article>
                );
              })}
            </div>

            {pendingClubs.length > 0 ? (
              <div className="bg-[#FFFBEB] border border-[#FCD34D] rounded-2xl p-5 space-y-2">
                <h3 className="text-sm font-bold text-[#92400E]">Your Clubs Awaiting Admin Approval</h3>
                {pendingClubs.map((c) => (
                  <div key={c.id} className="text-sm text-[#78350F] flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: c.hexColor }} />
                    <span>{c.name}</span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <form onSubmit={handleClubSubmit} className="lg:col-span-5 bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4 h-fit">
            <h2 className="font-display text-xl font-bold text-[#13201B] flex items-center gap-2">
              <Plus className="w-5 h-5 text-[#173F33]" />
              Request a New Club
            </h2>
            <p className="text-xs text-[#52615A]">All new clubs go to the Admin Approval Queue before launching.</p>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#3B4B44]">Club Name</span>
              <input
                required
                value={clubName}
                onChange={(e) => setClubName(e.target.value)}
                placeholder="e.g. Lagoon Sketch Guild"
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#3B4B44]">Description</span>
              <textarea
                required
                rows={3}
                value={clubDesc}
                onChange={(e) => setClubDesc(e.target.value)}
                placeholder="What does your club do?"
                className="w-full p-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#3B4B44]">Signature Hex Color</span>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={clubHex}
                  onChange={(e) => setClubHex(e.target.value)}
                  className="w-12 h-10 rounded-lg border border-[#DFE3D9] cursor-pointer"
                />
                <input
                  value={clubHex}
                  onChange={(e) => setClubHex(e.target.value)}
                  className="flex-1 min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] font-mono text-sm"
                />
              </div>
            </label>
            <button type="submit" className="w-full min-h-[46px] rounded-xl bg-[#173F33] text-white text-sm font-semibold cursor-pointer">
              Submit for Approval
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Division Lounges Mode
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {DIVISIONS.map((d) => {
          const unlocked = d.id === character.divisionId;
          return (
            <div
              key={d.id}
              className={`rounded-2xl p-4 border text-left ${unlocked ? 'bg-white border-2' : 'bg-[#ECEEE7]/70 border-[#DFE3D9] opacity-65'}`}
              style={unlocked ? { borderColor: d.colorHex } : undefined}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: d.colorHex }} />
                {!unlocked ? <Lock className="w-3.5 h-3.5 text-[#52615A]" /> : null}
              </div>
              <div className="font-display font-bold text-sm text-[#13201B]">{d.shortName}</div>
              <div className="text-[11px] text-[#52615A] truncate">{d.loungeName}</div>
            </div>
          );
        })}
      </div>

      <section
        className="bg-white border rounded-3xl overflow-hidden"
        style={{ borderColor: myDiv.colorHex }}
      >
        <div className="p-6 text-white" style={{ backgroundColor: myDiv.colorHex }}>
          <p className="text-xs text-white/80">Private Division Lounge · {myDiv.name}</p>
          <h1 className="font-display text-2xl font-bold">{myDiv.loungeName}</h1>
          <p className="text-sm text-white/85 mt-1">{myDiv.description}</p>
        </div>

        <div className="p-6 space-y-4">
          {notice ? <p className="text-sm text-[#B91C1C]">{notice}</p> : null}
          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {divisionMessages.length === 0 ? (
              <p className="text-sm text-[#52615A]">Quiet in {myDiv.loungeName}. Start the conversation as {character.name}!</p>
            ) : (
              divisionMessages.map((msg) => {
                const isHl = highlightDivisionMsgId === msg.id;
                return (
                  <div
                    key={msg.id}
                    id={`divmsg_${msg.id}`}
                    className={`p-3.5 rounded-xl border transition-all ${
                      isHl
                        ? 'bg-[#FFFBEB] border-[#D97706] ring-2 ring-[#F59E0B]/40'
                        : msg.flagged
                          ? 'bg-amber-50 border-amber-300'
                          : 'bg-[#F5F6F2] border-[#ECEEE7]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs mb-1">
                      <span className="font-semibold" style={{ color: msg.authorRoleColor || myDiv.colorHex }}>
                        {msg.authorName}
                      </span>
                      <div className="flex items-center gap-2 text-[#52615A]">
                        <span>{formatTimestamp(msg.createdAt)}</span>
                        <button
                          type="button"
                          onClick={() => onFlagMessage(msg.id)}
                          className="hover:text-[#B91C1C] cursor-pointer"
                          title="Flag for Caretaker review"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-[#13201B]">
                      {renderRichRoleplayText(msg.body, allCharacters, { singleLine: true })}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleLoungeSubmit} className="flex gap-2 pt-3 border-t border-[#ECEEE7]">
            <MentionField
              value={loungeInput}
              onChange={setLoungeInput}
              allCharacters={allCharacters}
              menuPosition="top"
              placeholder={`Message ${myDiv.loungeName} as ${character.name}... (@CharacterName)`}
              className="w-full min-h-[46px] px-4 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] focus:bg-white text-sm"
            />
            <button
              type="submit"
              className="min-h-[46px] px-5 rounded-xl text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer shrink-0"
              style={{ backgroundColor: myDiv.colorHex }}
            >
              <Send className="w-4 h-4" /> Send
            </button>
          </form>
        </div>
      </section>

      {/* $3.00 Division Transfer Panel */}
      <section className="bg-white border border-[#DFE3D9] rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#52615A]">Optional Group Transfer · Future Paid Feature</p>
            <h2 className="font-display text-xl font-bold text-[#13201B]">
              Switch Park Division — ${DIVISION_CHANGE_PRICE_USD.toFixed(2)} USD
            </h2>
            <p className="text-xs text-[#52615A] mt-1 max-w-2xl">
              Your first Division Sorting Quiz at signup is free. Changing groups later costs{' '}
              <strong>${DIVISION_CHANGE_PRICE_USD.toFixed(2)} USD</strong> once online billing for VIP and paid perks is connected.
              {isAdmin
                ? ' As an Admin, you can transfer this character immediately below.'
                : ' For now, message the Main Admin (Asha Lapillion) when you are ready to switch.'}
            </p>
          </div>
          <span className="font-mono text-lg font-bold text-[#13201B] bg-[#F5F6F2] border border-[#DFE3D9] px-3.5 py-1.5 rounded-xl shrink-0">
            ${DIVISION_CHANGE_PRICE_USD.toFixed(2)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {DIVISIONS.filter((d) => d.id !== character.divisionId).map((d) => (
            <div
              key={d.id}
              className="rounded-2xl border border-[#DFE3D9] bg-[#F5F6F2]/70 p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: d.colorHex }} />
                  <span className="font-display font-bold text-sm text-[#13201B]">{d.name}</span>
                </div>
                <p className="text-[11px] font-medium text-[#3B4B44]">{d.riskLabel || d.specialty}</p>
                <p className="text-[11px] text-[#52615A]">{d.loungeName}</p>
              </div>
              {isAdmin && onChangeDivision ? (
                <button
                  type="button"
                  disabled={transferringDiv !== null}
                  onClick={async () => {
                    setTransferringDiv(d.id);
                    try {
                      await onChangeDivision(character, d.id);
                      setNotice(`Transferred ${character.name} to ${d.name}.`);
                    } catch (err) {
                      setNotice(err instanceof Error ? err.message : 'Unable to transfer division.');
                    } finally {
                      setTransferringDiv(null);
                    }
                  }}
                  className="w-full min-h-[38px] rounded-xl text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: d.colorHex }}
                >
                  {transferringDiv === d.id ? 'Transferring...' : 'Admin Transfer'}
                </button>
              ) : (
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#52615A] bg-white border border-[#DFE3D9] rounded-xl px-3 py-2">
                  <Lock className="w-3 h-3 shrink-0" />
                  <span>${DIVISION_CHANGE_PRICE_USD.toFixed(2)} · Checkout Coming Soon</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

