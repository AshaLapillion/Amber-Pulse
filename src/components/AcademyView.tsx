import { useState, useEffect, type FormEvent } from 'react';
import { Award, BookOpen, CheckCircle2, Code2, Flag, Gavel, ShieldCheck } from 'lucide-react';
import { ACADEMY_CATEGORIES, ACADEMY_COURSES, type AcademyCourseDef } from '../data/courses';
import type { CharacterDoc } from '../types/domain';
import type {
  AssignmentSubmissionDoc,
  CharacterExtendedState,
  CourseDesignDoc,
} from '../types/extended';
import type { IstSnapshot } from '../utils/istTime';

interface AcademyViewProps {
  character: CharacterDoc;
  ext: CharacterExtendedState;
  isVip: boolean;
  isAdmin: boolean;
  ist: IstSnapshot;
  submissions: AssignmentSubmissionDoc[];
  courseDesigns: Record<string, CourseDesignDoc>;
  onSaveExt: (next: CharacterExtendedState) => void;
  onSaveSubmissions: (next: AssignmentSubmissionDoc[]) => void;
  onSaveCourseDesigns: (next: Record<string, CourseDesignDoc>) => void;
  onAwardWalletXp: (deltaWallet: number, deltaXp: number, note: string) => Promise<void>;
  onGraduateYear: (certName: string) => Promise<void>;
}

type AcademyTab = 'catalog' | 'grading' | 'workshop' | 'oversight';

export function AcademyView({
  character,
  ext,
  isVip,
  isAdmin,
  ist,
  submissions,
  courseDesigns,
  onSaveExt,
  onSaveSubmissions,
  onSaveCourseDesigns,
  onAwardWalletXp,
  onGraduateYear,
}: AcademyViewProps) {
  const [tab, setTab] = useState<AcademyTab>('catalog');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeCourse, setActiveCourse] = useState<AcademyCourseDef | null>(null);
  const [assignmentText, setAssignmentText] = useState('');
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [examAnswers, setExamAnswers] = useState<Record<number, number>>({});
  const [toast, setToast] = useState<string | null>(null);

  // Instructor Custom Course Screen Designer state
  const [designCourseId, setDesignCourseId] = useState(ACADEMY_COURSES[0].id);
  const [customSyllabus, setCustomSyllabus] = useState<Record<number, { title: string; prompt: string }>>(() => {
    const existing = courseDesigns[ACADEMY_COURSES[0].id]?.customLessonSyllabus;
    if (existing) return { ...existing };
    const map: Record<number, { title: string; prompt: string }> = {};
    ACADEMY_COURSES[0].assignments.forEach((a) => {
      map[a.week] = { title: a.title, prompt: a.prompt };
    });
    return map;
  });
  const [designHtml, setDesignHtml] = useState(
    courseDesigns[ACADEMY_COURSES[0].id]?.customHtml ||
      `<div style="font-family:sans-serif;padding:24px;background:#0F2E25;color:#fff;border-radius:16px;">\n  <h2 style="margin:0 0 8px;">Welcome to Field Study</h2>\n  <p style="margin:0;opacity:0.85;">Read the weekly prompt and submit your response for $10 and 40 XP.</p>\n</div>`,
  );
  const [designFeedback, setDesignFeedback] = useState<string | null>(null);
  const [bannerUrl, setBannerUrl] = useState(courseDesigns[designCourseId]?.bannerImageUrl || '');

  useEffect(() => {
    const existing = courseDesigns[designCourseId]?.customLessonSyllabus;
    const courseDef = ACADEMY_COURSES.find((c) => c.id === designCourseId) || ACADEMY_COURSES[0];
    if (existing) {
      setCustomSyllabus({ ...existing });
    } else {
      const map: Record<number, { title: string; prompt: string }> = {};
      courseDef.assignments.forEach((a) => {
        map[a.week] = { title: a.title, prompt: a.prompt };
      });
      setCustomSyllabus(map);
    }
    setBannerUrl(courseDesigns[designCourseId]?.bannerImageUrl || '');
  }, [designCourseId, courseDesigns]);

  const isStaffEducator =
    isAdmin ||
    (character.jobSlots || []).some((s) =>
      ['instructor', 'assistant_instructor', 'council_admin'].includes(s.roleId),
    );

  const canPeerGrade = character.level >= 2 || character.xp >= 250 || isAdmin;

  const filteredCourses =
    selectedCategory === 'All'
      ? ACADEMY_COURSES
      : ACADEMY_COURSES.filter((c) => c.category === selectedCategory);

  const currentDesign = activeCourse ? courseDesigns[activeCourse.id] : undefined;
  const courseAssignments = activeCourse
    ? activeCourse.assignments.map((a) => {
        const custom = currentDesign?.customLessonSyllabus?.[a.week];
        return custom ? { ...a, title: custom.title, prompt: custom.prompt } : a;
      })
    : [];

  const handleEnroll = (course: AcademyCourseDef) => {
    if (!ext.ownedTextbookIds.includes(course.id)) {
      setToast(`Buy "${course.textbookName}" ($15) in the Park Bookstore before enrolling!`);
      return;
    }
    if (ext.enrolledCourseIds.includes(course.id)) return;
    onSaveExt({ ...ext, enrolledCourseIds: [...ext.enrolledCourseIds, course.id] });
    setToast(`Enrolled in ${course.code} ${course.title}!`);
  };

  const handleSubmitAssignment = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeCourse || assignmentText.trim().length < 5) return;
    const sub: AssignmentSubmissionDoc = {
      id: `sub_${Date.now()}`,
      courseId: activeCourse.id,
      courseCode: activeCourse.code,
      courseTitle: activeCourse.title,
      week: selectedWeek,
      isExam: false,
      studentCharId: character.id,
      studentOwnerUid: character.ownerUid,
      studentName: character.name,
      isVipStudent: isVip,
      content: assignmentText.trim(),
      status: 'pending',
      payoutWallet: 10,
      payoutXp: 40,
      createdAtMs: Date.now(),
    };
    onSaveSubmissions([sub, ...submissions]);
    await onAwardWalletXp(10, 40, `${activeCourse.code} Week ${selectedWeek} assignment`);
    setAssignmentText('');
    setToast(`Submitted Week ${selectedWeek} (+$10 & +40 XP)! Now visible on the Level 2 Peer Grading Board.`);
  };

  const handleTakeExam = async () => {
    if (!activeCourse) return;
    let rawScore = 0;
    activeCourse.examQuestions.forEach((q, idx) => {
      if (examAnswers[idx] === q.correctIndex) rawScore += 1;
    });
    const ownsBook = ext.ownedTextbookIds.includes(activeCourse.id);
    const boosted = ownsBook ? Math.min(10, rawScore + 1) : rawScore;
    const passed = boosted >= 7;

    const sub: AssignmentSubmissionDoc = {
      id: `exam_${Date.now()}`,
      courseId: activeCourse.id,
      courseCode: activeCourse.code,
      courseTitle: activeCourse.title,
      week: 13,
      isExam: true,
      studentCharId: character.id,
      studentOwnerUid: character.ownerUid,
      studentName: character.name,
      isVipStudent: isVip,
      content: `Week 13 Final Exam score: ${boosted}/10 ${ownsBook ? '(+10% textbook bonus included)' : ''}`,
      examScore: boosted,
      status: passed ? 'locked_pass' : 'locked_fail',
      payoutWallet: passed ? 25 : 10,
      payoutXp: passed ? 120 : 40,
      createdAtMs: Date.now(),
    };
    onSaveSubmissions([sub, ...submissions]);
    await onAwardWalletXp(sub.payoutWallet, sub.payoutXp, `${activeCourse.code} Week 13 Exam (${boosted}/10)`);

    if (passed) {
      let msg = `Passed ${activeCourse.code} with ${boosted}/10! Graduated to Year ${character.academicYear + 1} with certificate.`;
      await onGraduateYear(`${activeCourse.title} — Year ${character.academicYear} Certificate`);
      if (activeCourse.isYear2StarterReward && !ext.year2StarterClaimed) {
        onSaveExt({
          ...ext,
          year2StarterClaimed: true,
          dinos: [
            {
              id: `dino_reward_${Date.now()}`,
              speciesId: 'compsognathus',
              speciesName: 'Compsognathus',
              name: 'Scout (Year 2 Reward)',
              stage: 'Juvenile',
              hunger: 100,
              happiness: 100,
              health: 100,
              bond: 60,
              rideable: false,
              inDaycare: false,
              lastFedAtMs: Date.now(),
              viableEggs: 0,
              incubatingCount: 0,
            },
            ...ext.dinos,
          ],
          backpack: [
            {
              id: `food_reward_${Date.now()}`,
              name: 'Big Bag of Dino Food',
              category: 'supply',
              quantity: 4,
              originalPrice: 5,
              effect: 'Year 2 Dino Care + Training reward',
              colorHex: '#15803D',
            },
            ...ext.backpack,
          ],
        });
        msg += ' Earned FREE Compsognathus + 4 Big Bags of Dino Food!';
      }
      setToast(msg);
    } else {
      setToast(`Scored ${boosted}/10 on ${activeCourse.code}. No penalty—re-enroll next term anytime!`);
    }
    setExamAnswers({});
  };

  const handlePeerGrade = async (sub: AssignmentSubmissionDoc) => {
    const next = submissions.map((s) =>
      s.id === sub.id
        ? { ...s, status: 'peer_graded' as const, peerGraderName: character.name, peerFeedback: 'Clear, thoughtful coursework!' }
        : s,
    );
    onSaveSubmissions(next);
    await onAwardWalletXp(15, 40, `Level 2 Peer Grade: ${sub.studentName} (${sub.courseCode})`);
    setToast(`Reviewed ${sub.studentName}’s assignment (+$15 & +40 XP).`);
  };

  const handleFlagSub = (subId: string) => {
    onSaveSubmissions(submissions.map((s) => (s.id === subId ? { ...s, status: 'flagged' } : s)));
    setToast('Submission flagged for Staff & Academic Oversight review.');
  };

  const handleOversightLock = (subId: string, ruling: 'locked_pass' | 'locked_fail', note: string) => {
    onSaveSubmissions(
      submissions.map((s) =>
        s.id === subId
          ? { ...s, status: ruling, oversightFeedback: note || (ruling === 'locked_pass' ? 'Final Pass ruling issued.' : 'Final Fail ruling issued.') }
          : s,
      ),
    );
    setToast(`Locked final ruling (${ruling === 'locked_pass' ? 'Pass' : 'Fail'}). Peer graders cannot overwrite.`);
  };

  const sortedBoard = [...submissions]
    .filter((s) => s.status === 'pending' || s.status === 'flagged')
    .sort((a, b) => Number(b.isVipStudent) - Number(a.isVipStudent) || b.createdAtMs - a.createdAtMs);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#52615A]">
            13-Week Academic Calendar (IST) · Week {ist.termWeek} of 13 {ist.isExamWeek ? '· Exam Week!' : ''}
          </p>
          <h1 className="font-display text-2xl font-bold text-[#13201B] flex items-center gap-2 mt-1">
            <BookOpen className="w-6 h-6 text-[#173F33]" />
            Isla Veridian Academy (24 Courses)
          </h1>
        </div>
        <span className="font-mono text-xs bg-[#ECFDF5] text-[#065F46] px-3 py-1.5 rounded-lg shrink-0">
          Year {character.academicYear} · {ext.enrolledCourseIds.length} enrolled
        </span>
      </div>

      <div className="flex overflow-x-auto gap-1.5 bg-[#ECEEE7] p-1.5 rounded-2xl">
        {[
          { id: 'catalog', label: '24 Courses & Exams' },
          { id: 'grading', label: 'Level 2 Grading Board' },
          ...(isStaffEducator ? [{ id: 'workshop', label: 'Instructor Designer' }] : []),
          ...(isStaffEducator ? [{ id: 'oversight', label: 'Oversight Panel' }] : []),
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as AcademyTab)}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === item.id ? 'bg-white text-[#13201B] shadow-xs' : 'text-[#52615A] hover:text-[#13201B]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {toast ? (
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-xl px-4 py-3 text-sm flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="text-xs underline cursor-pointer">Dismiss</button>
        </div>
      ) : null}

      {tab === 'catalog' ? (
        <div className="space-y-5">
          {!activeCourse ? (
            <>
              <div className="flex flex-wrap gap-2">
                {['All', ...ACADEMY_CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      selectedCategory === cat ? 'bg-[#173F33] text-white' : 'bg-white border border-[#DFE3D9] text-[#52615A]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredCourses.map((course) => {
                  const ownsBook = ext.ownedTextbookIds.includes(course.id);
                  const enrolled = ext.enrolledCourseIds.includes(course.id);
                  return (
                    <article key={course.id} className="bg-white border border-[#DFE3D9] rounded-2xl p-5 flex flex-col justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-[#52615A]">
                          <span className="font-mono font-semibold text-[#173F33]">{course.code}</span>
                          <span>{course.category}</span>
                        </div>
                        <h2 className="font-display font-bold text-[#13201B] text-base">{course.title}</h2>
                        <p className="text-xs text-[#52615A] leading-relaxed">{course.description}</p>
                        <p className="text-[11px] font-medium text-[#6D28D9]">
                          Textbook: {course.textbookName} ($15) {ownsBook ? '· Owned ✓' : '· Required'}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {enrolled ? (
                          <button
                            type="button"
                            onClick={() => setActiveCourse(course)}
                            className="min-h-[40px] flex-1 rounded-xl bg-[#173F33] text-white text-xs font-semibold cursor-pointer"
                          >
                            Open Coursework (13)
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleEnroll(course)}
                            className="min-h-[40px] flex-1 rounded-xl bg-[#ECEEE7] hover:bg-[#173F33] hover:text-white text-xs font-semibold cursor-pointer"
                          >
                            Enroll
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-5">
              <button type="button" onClick={() => setActiveCourse(null)} className="text-sm font-semibold text-[#173F33] underline cursor-pointer">
                ← Back to all 24 courses
              </button>

              {courseDesigns[activeCourse.id]?.bannerImageUrl ? (
                <img
                  src={courseDesigns[activeCourse.id].bannerImageUrl}
                  alt={activeCourse.title}
                  className="w-full h-48 sm:h-56 object-cover rounded-2xl border border-[#DFE3D9]"
                />
              ) : courseDesigns[activeCourse.id]?.customHtml ? (
                <iframe
                  title={`${activeCourse.title} Custom Banner`}
                  sandbox=""
                  srcDoc={courseDesigns[activeCourse.id].customHtml}
                  className="w-full h-36 rounded-2xl border border-[#DFE3D9] bg-white"
                />
              ) : null}

              <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-5">
                <div>
                  <span className="font-mono text-xs text-[#173F33]">{activeCourse.code}</span>
                  <h2 className="font-display text-2xl font-bold text-[#13201B]">{activeCourse.title}</h2>
                  <p className="text-sm text-[#52615A]">{activeCourse.description}</p>
                </div>

                {/* Weeks 1-12 Submission */}
                <form onSubmit={handleSubmitAssignment} className="space-y-3 border-t border-[#ECEEE7] pt-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="font-display font-bold text-[#13201B]">Submit Weekly Assignment (+$10 & +40 XP)</h3>
                    <select
                      value={selectedWeek}
                      onChange={(e) => setSelectedWeek(Number(e.target.value))}
                      className="min-h-[38px] px-3 rounded-lg border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
                    >
                      {courseAssignments.filter((a) => !a.isExam).map((a) => (
                        <option key={a.week} value={a.week}>
                          Week {a.week}: {a.title.split(':')[0]} {a.week > ist.termWeek ? '(Upcoming)' : '(Unlocked)'}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="text-xs text-[#52615A] font-medium">
                    {courseAssignments[selectedWeek - 1]?.title}
                  </p>
                  <p className="text-xs text-[#52615A]">
                    {courseAssignments[selectedWeek - 1]?.prompt}
                  </p>
                  <textarea
                    rows={3}
                    required
                    value={assignmentText}
                    onChange={(e) => setAssignmentText(e.target.value)}
                    placeholder="Write your assignment response here..."
                    className="w-full p-3.5 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
                  />
                  <button type="submit" className="min-h-[44px] px-6 rounded-xl bg-[#173F33] text-white text-sm font-semibold cursor-pointer">
                    Turn In Week {selectedWeek}
                  </button>
                </form>

                {/* Week 13 Auto-Graded 10-Question Exam */}
                <div className="border-t border-[#ECEEE7] pt-5 space-y-4">
                  <h3 className="font-display text-lg font-bold text-[#13201B] flex items-center gap-2">
                    <Award className="w-5 h-5 text-[#D97706]" />
                    Week 13 Final Exam (10 Questions · 7/10 Pass Threshold)
                  </h3>
                  <div className="space-y-4">
                    {activeCourse.examQuestions.map((q, idx) => (
                      <div key={idx} className="p-4 rounded-xl bg-[#F5F6F2] space-y-2">
                        <p className="text-sm font-semibold text-[#13201B]">{idx + 1}. {q.question}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, optIdx) => (
                            <label key={optIdx} className="flex items-center gap-2 text-xs text-[#3B4B44] cursor-pointer">
                              <input
                                type="radio"
                                name={`q_${idx}`}
                                checked={examAnswers[idx] === optIdx}
                                onChange={() => setExamAnswers({ ...examAnswers, [idx]: optIdx })}
                              />
                              <span>{opt}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleTakeExam}
                    className="min-h-[48px] px-7 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-semibold text-sm cursor-pointer"
                  >
                    Grade Week 13 Exam
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {tab === 'grading' ? (
        <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#13201B]">Level 2 Peer Grading Board ($15 + 40 XP)</h2>
            <span className="text-xs font-mono text-[#52615A]">{canPeerGrade ? 'Unlocked' : 'Requires Level 2 (250 XP)'}</span>
          </div>
          {!canPeerGrade ? (
            <p className="text-sm text-[#52615A]">Reach Level 2 (250 XP) to review student assignments and earn $15 + 40 XP each.</p>
          ) : sortedBoard.length === 0 ? (
            <p className="text-sm text-[#52615A]">No pending assignments right now. Turn in a lesson to test the board!</p>
          ) : (
            <div className="space-y-3">
              {sortedBoard.map((sub) => (
                <div
                  key={sub.id}
                  className={`p-4 rounded-xl border space-y-2 ${
                    sub.isVipStudent ? 'bg-[#FFFBEB] border-[#F59E0B]' : 'bg-[#F5F6F2] border-[#DFE3D9]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#13201B]">
                      {sub.isVipStudent ? '★ VIP Pinned · ' : ''}{sub.studentName} · {sub.courseCode} Week {sub.week}
                    </span>
                    <span className="capitalize text-[#52615A]">{sub.status}</span>
                  </div>
                  <p className="text-sm text-[#34423C]">{sub.content}</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handlePeerGrade(sub)}
                      className="px-3.5 py-2 rounded-lg bg-[#173F33] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Earn $15
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFlagSub(sub.id)}
                      className="px-3.5 py-2 rounded-lg border border-red-300 text-[#B91C1C] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5" /> Flag for Oversight
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {tab === 'workshop' && isStaffEducator ? (
        <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#13201B] flex items-center gap-2">
            <Code2 className="w-5 h-5 text-[#173F33]" /> Custom Course Screen Designer (Sandboxed Live Preview)
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={designCourseId}
              onChange={(e) => {
                const nextId = e.target.value;
                setDesignCourseId(nextId);
                setDesignHtml(
                  courseDesigns[nextId]?.customHtml ||
                    `<div style="font-family:sans-serif;padding:24px;background:#173F33;color:#fff;border-radius:16px;">\n  <h2 style="margin:0 0 8px;">Custom Course Header</h2>\n  <p style="margin:0;opacity:0.85;">Add banners, themes, and study callouts.</p>\n</div>`,
                );
              }}
              className="min-h-[42px] px-3 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
            >
              {ACADEMY_COURSES.map((c) => (
                <option key={c.id} value={c.id}>{c.code} — {c.title}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                onSaveCourseDesigns({
                  ...courseDesigns,
                  [designCourseId]: {
                    courseId: designCourseId,
                    customHtml: designHtml,
                    accentColor: '#173F33',
                    bannerImageUrl: bannerUrl.trim(),
                    customLessonSyllabus: customSyllabus,
                    updatedBy: character.name,
                    updatedAtMs: Date.now(),
                  },
                });
                setDesignFeedback('Published custom course screen and lesson plan successfully!');
              }}
              className="min-h-[42px] px-5 rounded-xl bg-[#173F33] text-white text-sm font-semibold cursor-pointer"
            >
              Publish Design & Lesson Plan
            </button>
          </div>

          <div className="space-y-4 border-t border-[#ECEEE7] pt-4">
            <h3 className="font-display font-bold text-base text-[#13201B]">Custom Lesson Plan & Syllabus (Weeks 1–13)</h3>
            <p className="text-xs text-[#52615A]">
              Instructors assigned to this class can customize the weekly lesson titles and prompts to their own lesson plan. Enrolled students will automatically see your custom lessons.
            </p>
            <div className="space-y-3 max-h-72 overflow-y-auto pr-2">
              {Object.keys(customSyllabus).sort((a, b) => Number(a) - Number(b)).map((weekStr) => {
                const wk = Number(weekStr);
                const item = customSyllabus[wk];
                if (!item) return null;
                return (
                  <div key={wk} className="p-3 rounded-xl bg-[#F5F6F2] space-y-2">
                    <div className="text-xs font-bold text-[#173F33]">Week {wk} {wk === 13 ? '(Final Exam / Capstone)' : ''}</div>
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => setCustomSyllabus({ ...customSyllabus, [wk]: { ...item, title: e.target.value } })}
                      placeholder="Lesson title..."
                      className="w-full min-h-[36px] px-3 rounded-lg border border-[#DFE3D9] bg-white text-xs font-semibold"
                    />
                    <textarea
                      rows={2}
                      value={item.prompt}
                      onChange={(e) => setCustomSyllabus({ ...customSyllabus, [wk]: { ...item, prompt: e.target.value } })}
                      placeholder="Lesson prompt / description for students..."
                      className="w-full p-2.5 rounded-lg border border-[#DFE3D9] bg-white text-xs"
                    />
                  </div>
                );
              })}
            </div>
          </div>
          <input
            type="url"
            value={bannerUrl}
            onChange={(e) => setBannerUrl(e.target.value)}
            placeholder="Course Banner / Picture Image URL (optional)"
            className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] text-sm"
          />
          {designFeedback ? <p className="text-sm text-[#15803D]">{designFeedback}</p> : null}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <textarea
              rows={8}
              value={designHtml}
              onChange={(e) => setDesignHtml(e.target.value)}
              className="w-full p-3.5 rounded-xl border border-[#DFE3D9] bg-[#0E1916] text-emerald-200 font-mono text-xs"
            />
            <iframe
              title="Custom Course Preview"
              sandbox=""
              srcDoc={designHtml}
              className="w-full h-56 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2]"
            />
          </div>
        </div>
      ) : null}

      {tab === 'oversight' && isStaffEducator ? (
        <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#13201B] flex items-center gap-2">
            <Gavel className="w-5 h-5 text-[#B91C1C]" /> Staff & Academic Oversight Panel
          </h2>
          <p className="text-sm text-[#52615A]">
            Secondary grading for flagged or peer-graded submissions. Locking a final Pass/Fail ruling prevents standard peer graders from overwriting it.
          </p>
          <div className="space-y-3">
            {submissions.map((sub) => (
              <div key={sub.id} className="p-4 rounded-xl border border-[#DFE3D9] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#13201B]">
                    {sub.studentName} · {sub.courseCode} Week {sub.week}
                  </span>
                  <span className="font-mono uppercase text-[#52615A] inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> {sub.status}
                  </span>
                </div>
                <p className="text-sm text-[#34423C]">{sub.content}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleOversightLock(sub.id, 'locked_pass', 'Verified by Staff Oversight Panel.')}
                    className="px-3.5 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                  >
                    Lock Final Pass
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOversightLock(sub.id, 'locked_fail', 'Needs revision before credit.')}
                    className="px-3.5 py-1.5 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                  >
                    Lock Final Fail
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
