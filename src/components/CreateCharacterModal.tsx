import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Compass, RotateCcw, ShieldAlert, Sparkles, X } from 'lucide-react';
import { DIVISION_MAP, DIVISIONS } from '../data/constants';
import { DIVISION_QUIZ_QUESTIONS, scoreDivisionQuiz } from '../data/divisionQuiz';
import type { CharacterDoc, DivisionId } from '../types/domain';

interface CreateCharacterModalProps {
  open: boolean;
  isFirstCharacter?: boolean;
  allCharacters: CharacterDoc[];
  onClose: () => void;
  onCreate: (params: {
    name: string;
    age: number;
    birthday: string;
    divisionId: DivisionId;
    bio: string;
    backstory: string;
  }) => Promise<void>;
}

type ModalStep = 'quiz' | 'result' | 'form';

export function CreateCharacterModal({
  open,
  isFirstCharacter = false,
  allCharacters,
  onClose,
  onCreate,
}: CreateCharacterModalProps) {
  const [step, setStep] = useState<ModalStep>(isFirstCharacter ? 'quiz' : 'form');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [matchedDivisionId, setMatchedDivisionId] = useState<DivisionId | null>(null);

  const [name, setName] = useState('');
  const [age, setAge] = useState('19');
  const [birthday, setBirthday] = useState('April 12');
  const [divisionId, setDivisionId] = useState<DivisionId>('veridian_genetics');
  const [bio, setBio] = useState('');
  const [backstory, setBackstory] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStep(isFirstCharacter ? 'quiz' : 'form');
      setQuestionIndex(0);
      setQuizAnswers({});
      setMatchedDivisionId(null);
      setError(null);
    }
  }, [open, isFirstCharacter]);

  if (!open) return null;

  const totalQuestions = DIVISION_QUIZ_QUESTIONS.length;
  const currentQuestion = DIVISION_QUIZ_QUESTIONS[questionIndex];
  const matchedDivision = matchedDivisionId ? DIVISION_MAP[matchedDivisionId] : null;
  const selectedDivision = DIVISION_MAP[divisionId];

  const startOrRetakeQuiz = () => {
    setQuestionIndex(0);
    setQuizAnswers({});
    setMatchedDivisionId(null);
    setStep('quiz');
  };

  const handleSelectOption = (optionId: string) => {
    const nextAnswers = { ...quizAnswers, [currentQuestion.id]: optionId };
    setQuizAnswers(nextAnswers);

    if (questionIndex + 1 < totalQuestions) {
      setQuestionIndex((prev) => prev + 1);
    } else {
      const resultId = scoreDivisionQuiz(nextAnswers);
      setMatchedDivisionId(resultId);
      setDivisionId(resultId);
      setStep('result');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError('Character name must be at least 2 characters.');
      return;
    }
    const isDuplicate = allCharacters.some(
      (c: CharacterDoc) => c.name.trim().toLowerCase() === cleanName.toLowerCase(),
    );
    if (isDuplicate) {
      setError('Another character already has this exact full name. Sharing last names is welcome, but full names must be unique!');
      return;
    }
    const parsedAge = Number(age);
    if (Number.isNaN(parsedAge) || parsedAge < 13 || parsedAge > 120) {
      setError('Enter an age between 13 and 120.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onCreate({
        name: name.trim(),
        age: parsedAge,
        birthday: birthday.trim() || 'January 1',
        divisionId,
        bio: bio.trim(),
        backstory: backstory.trim(),
      });
      setName('');
      setBio('');
      setBackstory('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create character.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0A1813]/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-[#DFE3D9] rounded-3xl max-w-2xl w-full p-6 sm:p-8 my-6 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#52615A] mb-1">
              {step === 'quiz'
                ? 'Isla Veridian Intake · Division Sorting Quiz'
                : step === 'result'
                  ? 'Your Division Assignment Is Ready'
                  : 'Human Characters Only · Zero Slot Fees'}
            </p>
            <h2 className="font-display text-2xl font-bold text-[#13201B]">
              {step === 'quiz'
                ? 'Find Your Park Division'
                : step === 'result'
                  ? 'Sorted Into Your Division'
                  : isFirstCharacter
                    ? 'Create Your First Character'
                    : 'Create New Character Sub-Account'}
            </h2>
          </div>
          {!isFirstCharacter ? (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-[#ECEEE7] text-[#52615A] cursor-pointer"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>
          ) : null}
        </div>

        {step === 'quiz' ? (
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-[#52615A]">
                <span>
                  Question {questionIndex + 1} of {totalQuestions}
                </span>
                <span>Risk & Instinct Match</span>
              </div>
              <div className="h-2 rounded-full bg-[#ECEEE7] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#173F33] transition-all duration-300"
                  style={{ width: `${((questionIndex + 1) / totalQuestions) * 100}%` }}
                />
              </div>
            </div>

            <div className="bg-[#F5F6F2] border border-[#DFE3D9] rounded-2xl p-4 sm:p-5">
              <p className="font-display text-lg font-semibold text-[#13201B] leading-snug">
                {currentQuestion.prompt}
              </p>
            </div>

            <div className="space-y-2.5">
              {currentQuestion.options.map((opt) => {
                const isSelected = quizAnswers[currentQuestion.id] === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectOption(opt.id)}
                    className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#173F33] bg-[#ECFDF5] text-[#13201B] font-medium'
                        : 'border-[#DFE3D9] bg-white hover:bg-[#F5F6F2] hover:border-[#173F33]/50 text-[#2A3832]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                {questionIndex > 0 ? (
                  <button
                    type="button"
                    onClick={() => setQuestionIndex((prev) => Math.max(0, prev - 1))}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFE3D9] text-xs font-medium text-[#3B4B44] hover:bg-[#F5F6F2] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Previous
                  </button>
                ) : null}
                {Object.keys(quizAnswers).length > 0 ? (
                  <button
                    type="button"
                    onClick={startOrRetakeQuiz}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-[#52615A] hover:bg-[#F5F6F2] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restart
                  </button>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => setStep('form')}
                className="text-xs font-medium text-[#52615A] hover:text-[#13201B] underline underline-offset-4 cursor-pointer"
              >
                Skip quiz & pick manually
              </button>
            </div>
          </div>
        ) : null}

        {step === 'result' && matchedDivision ? (
          <div className="space-y-5">
            <div
              className="rounded-2xl border-2 p-5 sm:p-6 space-y-3"
              style={{
                backgroundColor: matchedDivision.tintBg,
                borderColor: matchedDivision.colorHex,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-4 h-4 rounded-sm shrink-0"
                    style={{ backgroundColor: matchedDivision.colorHex }}
                  />
                  <h3 className="font-display text-2xl font-bold text-[#13201B]">
                    {matchedDivision.name}
                  </h3>
                </div>
                {matchedDivision.riskLabel ? (
                  <span
                    className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-white/85 border"
                    style={{
                      color: matchedDivision.colorHex,
                      borderColor: `${matchedDivision.colorHex}40`,
                    }}
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    {matchedDivision.riskLabel}
                  </span>
                ) : null}
              </div>

              <p className="text-sm font-medium text-[#1F2D27]">
                Division Lounge: <span className="font-semibold">{matchedDivision.loungeName}</span>
              </p>

              <p className="text-sm text-[#2E3E37] leading-relaxed">
                {matchedDivision.description}
              </p>

              {matchedDivision.quizSummary ? (
                <div className="bg-white/80 rounded-xl border border-black/5 px-4 py-3 text-sm text-[#13201B] italic">
                  “{matchedDivision.quizSummary}”
                </div>
              ) : null}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={startOrRetakeQuiz}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl border border-[#DFE3D9] bg-white hover:bg-[#F5F6F2] text-sm font-medium text-[#3B4B44] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Retake Quiz
                </button>
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="min-h-[44px] px-3 text-xs font-medium text-[#52615A] hover:text-[#13201B] underline underline-offset-4 cursor-pointer"
                >
                  Override division on next step
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDivisionId(matchedDivision.id);
                  setStep('form');
                }}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-2.5 rounded-xl bg-[#173F33] hover:bg-[#0E261F] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                Accept Placement & Continue
              </button>
            </div>
          </div>
        ) : null}

        {step === 'form' ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#3B4B44]">Full Name</span>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Jade Navarro"
                  className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] focus:bg-white text-sm"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#3B4B44]">Age</span>
                  <input
                    type="number"
                    required
                    min={13}
                    max={120}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] focus:bg-white text-sm tabular-nums"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#3B4B44]">Birthday</span>
                  <input
                    type="text"
                    maxLength={30}
                    value={birthday}
                    onChange={(e) => setBirthday(e.target.value)}
                    placeholder="April 12"
                    className="w-full min-h-[46px] px-3.5 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] focus:bg-white text-sm"
                  />
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#3B4B44]">
                  Starting Park Division
                  {matchedDivisionId === divisionId ? (
                    <span className="ml-1.5 text-[#0F766E] font-semibold">· Quiz Match</span>
                  ) : null}
                </span>
                <button
                  type="button"
                  onClick={startOrRetakeQuiz}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#173F33] hover:text-[#0E261F] underline underline-offset-4 cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  {matchedDivisionId ? 'Retake Sorting Quiz' : 'Take Sorting Quiz'}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {DIVISIONS.map((div) => {
                  const selected = divisionId === div.id;
                  return (
                    <button
                      key={div.id}
                      type="button"
                      onClick={() => setDivisionId(div.id)}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer min-h-[68px] ${
                        selected
                          ? 'border-[#173F33] bg-[#ECFDF5]'
                          : 'border-[#DFE3D9] bg-white hover:bg-[#F5F6F2]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-sm shrink-0"
                          style={{ backgroundColor: div.colorHex }}
                        />
                        <span className="text-sm font-semibold text-[#13201B]">{div.name}</span>
                      </div>
                      <p className="text-xs text-[#52615A] mt-1 pl-5">
                        {div.riskLabel || div.loungeName}
                      </p>
                      <p className="text-[11px] text-[#66756F] mt-0.5 pl-5">{div.loungeName}</p>
                    </button>
                  );
                })}
              </div>
              {selectedDivision ? (
                <p className="text-xs text-[#52615A] bg-[#F5F6F2] rounded-xl px-3.5 py-2 border border-[#DFE3D9]">
                  {selectedDivision.description}
                </p>
              ) : null}
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#3B4B44]">Short Bio (Optional)</span>
              <textarea
                rows={2}
                maxLength={1500}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Introduce your character’s personality, interests, and island goals..."
                className="w-full p-3.5 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] focus:bg-white text-sm"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#3B4B44]">Backstory (Optional)</span>
              <textarea
                rows={2}
                maxLength={2500}
                value={backstory}
                onChange={(e) => setBackstory(e.target.value)}
                placeholder="How did they arrive on Isla Veridian?"
                className="w-full p-3.5 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] focus:bg-white text-sm"
              />
            </label>

            {error ? (
              <div className="text-sm text-[#B91C1C] bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                {error}
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-3 pt-2">
              <p className="text-xs text-[#52615A]">
                Starts at Year 1 · Level 1 · $20 starter allowance · 10% bank tier
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#173F33] hover:bg-[#0E261F] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {submitting ? 'Creating...' : 'Create Character'}
              </button>
            </div>
          </form>
        ) : null}
      </div>
    </div>
  );
}
