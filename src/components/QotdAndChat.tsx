import { useEffect, useState, type FormEvent } from 'react';
import {
  HelpCircle,
  Languages,
  Lightbulb,
  MessageCircle,
  Minimize2,
  Send,
  Zap,
} from 'lucide-react';
import { TRIVIA_BANK, type TriviaQuestion } from '../data/triviaBank';
import { VIP_CHAT_EMOJIS } from '../data/vipPerks';
import { callAiGradeTrivia, callAiTranslate, type CustomTriviaEntry } from '../services/islandStore';
import type { CharacterDoc, ClubDoc, MentionSourceType } from '../types/domain';
import type { CharacterExtendedState, ChatMessageDoc } from '../types/extended';
import type { IstSnapshot } from '../utils/istTime';
import { extractMentionedCharacters, renderRichRoleplayText } from '../utils/mentions';
import { MentionField } from './MentionField';

interface GlobalChatDockProps {
  character: CharacterDoc;
  allCharacters: CharacterDoc[];
  clubs: ClubDoc[];
  isVip: boolean;
  messages: ChatMessageDoc[];
  customTrivia: CustomTriviaEntry[];
  jumpSignal?: { messageId: string; seq: number } | null;
  onClearJump?: () => void;
  onSaveMessages: (next: ChatMessageDoc[]) => void;
  onAwardWalletXp: (deltaWallet: number, deltaXp: number, note: string) => Promise<void>;
  onSendMentions: (params: {
    mentionedCharacters: CharacterDoc[];
    sourceType: MentionSourceType;
    sourceLabel: string;
    previewText: string;
    jumpMessageId: string;
  }) => Promise<number>;
}

export function GlobalChatDock({
  character,
  allCharacters,
  clubs,
  isVip,
  messages,
  customTrivia,
  jumpSignal = null,
  onClearJump,
  onSaveMessages,
  onAwardWalletXp,
  onSendMentions,
}: GlobalChatDockProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [sending, setSending] = useState(false);
  const [showOrigIds, setShowOrigIds] = useState<Record<string, boolean>>({});
  const [activeDilemma, setActiveDilemma] = useState<{ q: TriviaQuestion; expiresAt: number } | null>(null);
  const [dilemmaAnswer, setDilemmaAnswer] = useState('');
  const [dilemmaStatus, setDilemmaStatus] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [mentionToast, setMentionToast] = useState<string | null>(null);

  const joinedClubs = clubs.filter((c) => (character.clubIds || []).includes(c.id));

  // Open & scroll to jumped message when triggered from inbox notification
  useEffect(() => {
    if (!jumpSignal) return;
    setOpen(true);
    const t = window.setTimeout(() => {
      const el = document.getElementById(`gchat_${jumpSignal.messageId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (onClearJump) {
        window.setTimeout(() => onClearJump(), 4000);
      }
    }, 150);
    return () => window.clearTimeout(t);
  }, [jumpSignal, onClearJump]);
  const pool: TriviaQuestion[] = [
    ...TRIVIA_BANK,
    ...customTrivia.map((c, idx) => ({
      id: 1000 + idx,
      tier: c.tier,
      payout: c.payout,
      question: c.question,
      answer: c.answer,
      hint: c.hint,
    })),
  ];

  // Auto-timeout dilemma after 10 minutes
  useEffect(() => {
    if (!activeDilemma) return;
    const t = window.setInterval(() => {
      if (Date.now() >= activeDilemma.expiresAt) {
        setDilemmaStatus('Dilemma timed out after 10 minutes.');
        setActiveDilemma(null);
      }
    }, 5000);
    return () => window.clearInterval(t);
  }, [activeDilemma]);

  const triggerDilemma = () => {
    const q = pool[Math.floor(Math.random() * pool.length)];
    setActiveDilemma({ q, expiresAt: Date.now() + 10 * 60 * 1000 });
    setDilemmaStatus(null);
    setDilemmaAnswer('');
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const raw = input.trim();
    if (!raw) return;
    if (character.muted) {
      setAiError('Your character is muted by a Caretaker and cannot chat right now.');
      return;
    }
    setSending(true);
    setAiError(null);
    let finalText = raw;
    let translatedFrom: string | undefined;
    let originalText: string | undefined;

    try {
      const tr = await callAiTranslate(raw);
      if (!tr.isEnglish && tr.translatedText) {
        finalText = tr.translatedText;
        translatedFrom = tr.detectedLanguage;
        originalText = raw;
      }
    } catch (err) {
      // Surface transparent warning while letting players stay connected
      setAiError(err instanceof Error ? err.message : 'Auto-translation unavailable.');
    }

    const isEmote = finalText.toLowerCase().startsWith('/me ');
    const displayText = isEmote ? finalText.slice(4) : finalText;

    const hasJob = Boolean(character.hasOfficialJob && character.jobSlots && character.jobSlots.length > 0);
    const roleColor = hasJob ? (character.primaryRoleColor || '#173F33') : '#FFFFFF';

    const msgId = `chat_${Date.now()}`;
    const msg: ChatMessageDoc = {
      id: msgId,
      authorCharId: character.id,
      authorOwnerUid: character.ownerUid,
      authorName: character.name,
      roleColor,
      clubColor: undefined,
      isEmote,
      text: displayText,
      originalText,
      translatedFrom,
      createdAtMs: Date.now(),
    };
    onSaveMessages([...messages, msg]);
    setInput('');
    setSending(false);

    const mentioned = extractMentionedCharacters(displayText, allCharacters, character.id);
    if (mentioned.length > 0) {
      const sent = await onSendMentions({
        mentionedCharacters: mentioned,
        sourceType: 'global_chat',
        sourceLabel: 'Live Global Chatbox',
        previewText: isEmote ? `${character.name} ${displayText}` : displayText,
        jumpMessageId: msgId,
      });
      if (sent > 0) {
        setMentionToast(`Tagged ${sent} character${sent > 1 ? 's' : ''} (sent to inbox).`);
        window.setTimeout(() => setMentionToast(null), 3500);
      }
    }
  };

  const handleAnswerDilemma = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeDilemma || !dilemmaAnswer.trim()) return;
    setSending(true);
    setAiError(null);
    try {
      const grade = await callAiGradeTrivia(
        activeDilemma.q.question,
        activeDilemma.q.answer,
        dilemmaAnswer.trim(),
      );
      if (grade.correct) {
        await onAwardWalletXp(activeDilemma.q.payout, activeDilemma.q.payout * 3, `Chat Trivia Dilemma (#${activeDilemma.q.id})`);
        setDilemmaStatus(`Correct! +$${activeDilemma.q.payout} & +${activeDilemma.q.payout * 3} XP. ${grade.feedback}`);
        setActiveDilemma(null);
      } else {
        setDilemmaStatus(`Try again: ${grade.feedback}`);
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI trivia grading unavailable.');
    } finally {
      setSending(false);
      setDilemmaAnswer('');
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-40 min-h-[52px] px-5 rounded-full bg-[#173F33] hover:bg-[#0E261F] text-white shadow-lg flex items-center gap-2.5 text-sm font-semibold cursor-pointer"
      >
        <MessageCircle className="w-5 h-5" />
        Global Chat ({messages.length})
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] max-w-md bg-white border border-[#DFE3D9] rounded-3xl shadow-2xl flex flex-col max-h-[75vh] overflow-hidden">
      <div className="bg-[#173F33] text-white px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span className="font-display font-bold text-sm truncate">Live Global Chatbox</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={triggerDilemma}
            className="px-2.5 py-1 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Zap className="w-3 h-3" /> Dilemma
          </button>
          <button type="button" onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer" aria-label="Minimize chat">
            <Minimize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {activeDilemma ? (
        <form onSubmit={handleAnswerDilemma} className="bg-[#FFFBEB] border-b border-[#FCD34D] p-3 space-y-2">
          <div className="text-xs font-bold text-[#92400E]">
            Emergency Dilemma (${activeDilemma.q.payout} · {activeDilemma.q.tier})
          </div>
          <p className="text-xs text-[#78350F]">{activeDilemma.q.question}</p>
          <div className="flex gap-1.5">
            <input
              value={dilemmaAnswer}
              onChange={(e) => setDilemmaAnswer(e.target.value)}
              placeholder="Answer (typos forgiven!)..."
              className="flex-1 min-h-[34px] px-2.5 rounded-lg border border-[#F59E0B]/40 bg-white text-xs"
            />
            <button type="submit" disabled={sending} className="px-3 rounded-lg bg-[#D97706] text-white text-xs font-semibold cursor-pointer">
              Send
            </button>
          </div>
        </form>
      ) : dilemmaStatus ? (
        <div className="bg-[#ECFDF5] border-b border-[#A7F3D0] px-3 py-2 text-xs text-[#065F46]">
          {dilemmaStatus}
        </div>
      ) : null}

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs">
        {messages.map((m) => {
          const isHl = jumpSignal?.messageId === m.id;
          return (
            <div
              key={m.id}
              id={`gchat_${m.id}`}
              className={`p-2.5 rounded-xl space-y-1 transition-all ${
                isHl
                  ? 'bg-[#FFFBEB] border border-[#D97706] ring-2 ring-[#F59E0B]/40'
                  : 'bg-[#F5F6F2]'
              }`}
            >
              {m.isEmote ? (
                <p className="italic" style={{ color: m.clubColor || m.roleColor }}>
                  <strong>{m.authorName}</strong>{' '}
                  {renderRichRoleplayText(m.text, allCharacters, { singleLine: true })}
                </p>
              ) : (
                <>
                  <span className="font-semibold" style={{ color: m.roleColor }}>
                    {m.authorName}
                  </span>
                  <p style={m.clubColor ? { color: m.clubColor } : undefined} className="text-[#13201B]">
                    {renderRichRoleplayText(m.text, allCharacters, { singleLine: true })}
                  </p>
                </>
              )}
              {m.translatedFrom ? (
                <button
                  type="button"
                  onClick={() => setShowOrigIds({ ...showOrigIds, [m.id]: !showOrigIds[m.id] })}
                  className="text-[11px] text-[#52615A] inline-flex items-center gap-1 underline cursor-pointer"
                >
                  <Languages className="w-3 h-3" />
                  Translated from {m.translatedFrom} · {showOrigIds[m.id] ? `Original: "${m.originalText}"` : 'View Original'}
                </button>
              ) : null}
            </div>
          );
        })}
      </div>

      {mentionToast ? (
        <div className="px-3 py-1.5 bg-[#ECFDF5] text-[#065F46] text-[11px] border-t border-[#A7F3D0]">
          {mentionToast}
        </div>
      ) : null}
      {aiError ? (
        <div className="px-3 py-1.5 bg-red-50 text-[#B91C1C] text-[11px] border-t border-red-200">
          {aiError}
        </div>
      ) : null}

      <form onSubmit={handleSend} className="p-3 border-t border-[#ECEEE7] space-y-2">
        {isVip ? (
          <div className="flex gap-1 overflow-x-auto pb-1">
            {VIP_CHAT_EMOJIS.slice(0, 4).map((em) => (
              <button
                key={em.code}
                type="button"
                onClick={() => setInput((v) => `${v} ${em.code}`.trimStart())}
                className="px-1.5 py-0.5 rounded bg-[#FFFBEB] border border-[#FCD34D] text-[10px] text-[#92400E] cursor-pointer"
              >
                {em.label}
              </button>
            ))}
          </div>
        ) : null}
        <div className="flex gap-2 items-center">
          <MentionField
            value={input}
            onChange={setInput}
            allCharacters={allCharacters}
            menuPosition="top"
            placeholder={`Chat, @name, or /me as ${character.name}...`}
            className="w-full min-h-[40px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] focus:bg-white text-xs"
          />
          <button type="submit" disabled={sending} className="min-h-[40px] px-3.5 rounded-xl bg-[#173F33] text-white cursor-pointer shrink-0">
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[10px] text-[#52615A]">
          Swearing allowed · Keep OOC chat respectful · Auto-translates non-English
        </p>
      </form>
    </div>
  );
}

interface QotdDeskProps {
  character: CharacterDoc;
  ext: CharacterExtendedState;
  ist: IstSnapshot;
  customTrivia: CustomTriviaEntry[];
  onSaveExt: (next: CharacterExtendedState) => void;
  onAwardWalletXp: (deltaWallet: number, deltaXp: number, note: string) => Promise<void>;
}

export function QotdDesk({
  character,
  ext,
  ist,
  customTrivia,
  onSaveExt,
  onAwardWalletXp,
}: QotdDeskProps) {
  const [answer, setAnswer] = useState('');
  const [hintShown, setHintShown] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const allQuestions: TriviaQuestion[] = [
    ...TRIVIA_BANK,
    ...customTrivia.map((c, idx) => ({
      id: 1000 + idx,
      tier: c.tier,
      payout: c.payout,
      question: c.question,
      answer: c.answer,
      hint: c.hint,
    })),
  ];

  // Daily deterministic index on IST dateKey
  const dateSeed = ist.dateKey.split('-').reduce((acc, part) => acc + Number(part), 0);
  const q = allQuestions[dateSeed % allQuestions.length];
  const answeredToday = ext.qotdAnsweredDateKey === ist.dateKey;
  const hintUsedThisWeek = ext.lastHintWeekKey === ist.weekKey;

  const handleUseHint = () => {
    if (hintUsedThisWeek) return;
    setHintShown(true);
    onSaveExt({ ...ext, lastHintWeekKey: ist.weekKey });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!answer.trim() || answeredToday) return;
    setChecking(true);
    setError(null);
    setResult(null);
    try {
      const graded = await callAiGradeTrivia(q.question, q.answer, answer.trim());
      if (graded.correct) {
        await onAwardWalletXp(q.payout, q.payout * 4, `QOTD Trivia (${ist.dateKey} IST)`);
        onSaveExt({ ...ext, qotdAnsweredDateKey: ist.dateKey });
        setResult(`Correct! Awarded $${q.payout} & +${q.payout * 4} XP. ${graded.feedback}`);
      } else {
        setResult(`Not quite yet: ${graded.feedback}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to grade answer with AI right now.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DFE3D9] rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#52615A]">
              Discovery Center · Updates daily at midnight IST ({ist.dateKey})
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#13201B] flex items-center gap-2.5 mt-1">
              <HelpCircle className="w-7 h-7 text-[#D97706]" />
              Question of the Day (QOTD) Desk
            </h1>
          </div>
          <span className="font-mono text-sm font-bold px-3.5 py-1.5 rounded-lg bg-[#FFFBEB] text-[#92400E] border border-[#FCD34D]">
            {q.tier.toUpperCase()} · ${q.payout} Payout
          </span>
        </div>

        <div className="p-6 rounded-2xl bg-[#F5F6F2] border border-[#DFE3D9] space-y-3">
          <div className="text-xs font-mono text-[#52615A]">Question #{q.id} of {allQuestions.length}</div>
          <p className="font-display text-xl font-semibold text-[#13201B] leading-snug">{q.question}</p>
          {hintShown ? (
            <p className="text-sm text-[#92400E] bg-[#FFFBEB] border border-[#FCD34D] rounded-xl px-4 py-2.5">
              <strong>Weekly Hint:</strong> {q.hint}
            </p>
          ) : null}
        </div>

        {answeredToday ? (
          <div className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-xl p-4 text-sm font-medium">
            {character.name} already solved today’s QOTD! Next question arrives in {ist.dailyResetIn}.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Type your answer (minor spelling & typos are forgiven by AI)..."
              className="w-full min-h-[50px] px-4 rounded-xl border border-[#DFE3D9] bg-white text-sm"
            />
            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={checking}
                className="min-h-[46px] px-6 rounded-xl bg-[#173F33] hover:bg-[#0E261F] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {checking ? 'Grading...' : 'Submit Answer'}
              </button>
              <button
                type="button"
                onClick={handleUseHint}
                disabled={hintUsedThisWeek || hintShown}
                className="min-h-[46px] px-5 rounded-xl bg-[#FFFBEB] border border-[#FCD34D] text-[#92400E] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Lightbulb className="w-4 h-4" />
                {hintUsedThisWeek ? 'Weekly Hint Used' : 'Use Weekly Hint (1/wk)'}
              </button>
            </div>
          </form>
        )}

        {error ? <div className="bg-red-50 border border-red-200 text-[#B91C1C] rounded-xl p-3.5 text-sm">{error}</div> : null}
        {result ? <div className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-xl p-3.5 text-sm">{result}</div> : null}
      </div>

      <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 text-sm text-[#52615A] space-y-1">
        <strong className="text-[#13201B] block">100-Question Pre-Seeded Trivia Bank Active</strong>
        <p>Easy Tier (Q1–35): $8 · Medium Tier (Q36–70): $14 · Hard / Deep-Cut Tier (Q71–100): $20. Randomized dilemmas also appear in the Live Global Chatbox.</p>
      </div>
    </div>
  );
}
