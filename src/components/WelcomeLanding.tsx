import {
  CheckSquare,
  CloudSun,
  Compass,
  Landmark,
  LogIn,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  DIVISIONS,
  FAN_DISCLAIMER,
  LANDING_NEWS_FALLBACK,
  MEDIA_ASSETS,
  OFFICIAL_RULES,
} from '../data/constants';
import type { NewsArticleDoc } from '../types/domain';
import type { IstSnapshot } from '../utils/istTime';
import { ImageWithFallback } from './ImageWithFallback';

interface WelcomeLandingProps {
  ist: IstSnapshot;
  onlineCount: number;
  news: NewsArticleDoc[];
  authLoading: boolean;
  authError: string | null;
  onSignIn: () => void;
  onCreateMasterAccount: () => void;
}

export function WelcomeLanding({
  ist,
  onlineCount,
  news,
  authLoading,
  authError,
  onSignIn,
  onCreateMasterAccount,
}: WelcomeLandingProps) {
  const displayNews = news.length > 0 ? news.slice(0, 3) : LANDING_NEWS_FALLBACK;

  return (
    <div className="min-h-screen bg-[#F5F6F2] text-[#13201B] flex flex-col">
      {/* Clean 3-Zone Top Header */}
      <header className="sticky top-0 z-30 bg-[#F5F6F2]/95 backdrop-blur border-b border-[#DFE3D9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <ImageWithFallback
              src={MEDIA_ASSETS.crest}
              alt="Amber Pulse Crest"
              className="w-9 h-9 rounded-lg object-cover shrink-0 border border-[#DFE3D9]"
              fallbackColor="#173F33"
            />
            <span className="font-display text-lg font-bold tracking-tight text-[#13201B] whitespace-nowrap">
              Amber Pulse
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52615A]">
            <a href="#how-it-works" className="hover:text-[#13201B] transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#divisions" className="hover:text-[#13201B] transition-colors whitespace-nowrap shrink-0">
              Divisions
            </a>
            <a href="#news" className="hover:text-[#13201B] transition-colors whitespace-nowrap shrink-0">
              News
            </a>
            <a href="#rules" className="hover:text-[#13201B] transition-colors whitespace-nowrap shrink-0">
              Official Rules
            </a>
          </nav>

          <button
            type="button"
            onClick={onSignIn}
            disabled={authLoading}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#173F33] text-white text-sm font-semibold hover:bg-[#0E261F] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {authLoading ? 'Opening...' : 'Sign In'}
          </button>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Banner */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
          <div className="relative rounded-3xl overflow-hidden border border-[#DFE3D9] bg-[#0E261F] min-h-[460px] lg:min-h-[520px] flex items-end">
            <ImageWithFallback
              src={MEDIA_ASSETS.heroIsland}
              alt="Isla Veridian misty volcanic peaks, emerald rainforest canopy, and glass research lodge"
              className="absolute inset-0 w-full h-full object-cover"
              fallbackTitle="Isla Veridian"
              fallbackColor="#173F33"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A1813]/92 via-[#0A1813]/55 to-[#0A1813]/20" />

            <div className="relative z-10 w-full p-6 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
              <div className="max-w-2xl space-y-4">
                <p className="text-xs sm:text-sm font-medium text-[#FCD34D] tracking-wide">
                  Mesozoic Horizon · Isla Veridian · Parallel Prehistoric Island Facility
                </p>
                <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-[1.1] text-balance">
                  Live, study, and write your story on Isla Veridian.
                </h1>
                <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-xl">
                  Amber Pulse is a text-driven prehistoric island roleplay community inspired by classic dinosaur park adventures and genetics science—built with original divisions, human character sub-accounts, a tiered Island Bank, official staff roles, and companion dinosaurs.
                </p>

                <p className="text-sm font-semibold text-[#FCD34D]">
                  Launch Promo: Free VIP for every player until our first 20 players sign in!
                </p>

                {authError ? (
                  <div className="bg-red-950/80 border border-red-400/50 text-red-100 text-sm rounded-xl px-4 py-3 max-w-xl">
                    {authError}
                  </div>
                ) : null}

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onCreateMasterAccount}
                    disabled={authLoading}
                    className="min-h-[52px] px-7 py-3 rounded-2xl bg-[#D97706] hover:bg-[#B45309] text-white font-semibold text-base transition-colors inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    <UserPlus className="w-5 h-5 shrink-0" />
                    Create Master Account
                  </button>
                  <button
                    type="button"
                    onClick={onSignIn}
                    disabled={authLoading}
                    className="min-h-[52px] px-7 py-3 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur border border-white/30 text-white font-semibold text-base transition-colors inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    <LogIn className="w-5 h-5 shrink-0" />
                    Sign In
                  </button>
                </div>
              </div>

              {/* Live IST Time, Weather & Online Count */}
              <div className="bg-[#0E1E19]/82 backdrop-blur-md border border-white/15 rounded-2xl p-5 min-w-[260px] text-white space-y-3 shrink-0">
                <div className="flex items-center justify-between gap-4 border-b border-white/12 pb-3">
                  <span className="text-xs text-white/70">Island Standard Time (IST)</span>
                  <span className="font-mono text-xs text-[#FCD34D] tabular-nums">
                    Week {ist.termWeek} / 13
                  </span>
                </div>
                <div className="font-mono text-2xl font-semibold tabular-nums tracking-tight">
                  {ist.timeLabel}
                </div>
                <div className="text-xs text-white/75">{ist.dateLabel}</div>
                <div className="pt-2 border-t border-white/12 flex flex-col gap-1.5 text-xs text-white/85">
                  <div className="flex items-center gap-2">
                    <CloudSun className="w-4 h-4 text-[#FCD34D] shrink-0" />
                    <span>
                      {ist.weatherLabel} · <span className="font-mono tabular-nums">{ist.weatherTempF}°F</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>
                      <span className="font-mono tabular-nums font-semibold">{onlineCount}</span>{' '}
                      {onlineCount === 1 ? 'character active' : 'characters active'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Fan Project Intro Disclaimer */}
          <div className="mt-4 rounded-2xl bg-[#ECEEE7] border border-[#DFE3D9] px-5 py-3.5 text-xs sm:text-sm text-[#43524B] leading-relaxed">
            <strong className="font-semibold text-[#13201B]">Independent Fan Community: </strong>
            {FAN_DISCLAIMER}
          </div>
        </section>

        {/* Basic Info Cards (How It Works) */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-medium text-[#52615A] mb-1">Overview</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#13201B]">
                How Amber Pulse works
              </h2>
            </div>
            <p className="text-sm text-[#52615A] max-w-md">
              Built on real-time 7-day IST weeks and 13-week academic terms—every reset, paycheck, and lesson tracks the America/Chicago clock.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <article className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] text-[#0F766E] flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#13201B]">
                Unlimited Human Sub-Accounts
              </h3>
              <p className="text-sm text-[#52615A] leading-relaxed">
                Register one master account and create unlimited human characters with zero slot fees. Strictly one active character is signed in at a time—every wallet, bank account, XP bar, club, job, and dinosaur stays cleanly isolated.
              </p>
            </article>

            <article className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#FFFBEB] text-[#B45309] flex items-center justify-center">
                <Landmark className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#13201B]">
                Easy Island Economy & Banking
              </h3>
              <p className="text-sm text-[#52615A] leading-relaxed">
                Collect a $20 weekly allowance, $1 daily check-in, tiered bank interest up to 25% ($240+ balance), up to 3 official site jobs per character, unlimited clubs, and trivia dilemmas paying up to $20 and XP.
              </p>
            </article>

            <article className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#F0FDF4] text-[#15803D] flex items-center justify-center">
                <Compass className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#13201B]">
                Companions, 24 Courses & Mini-Games
              </h3>
              <p className="text-sm text-[#52615A] leading-relaxed">
                Own, ride, feed, and sell eggs from companion dinosaurs. Enroll across 24 academy courses (12 weekly lessons + Week 13 Exam) and play daily location mini-games like catching 5 fish per day at Fisherman’s Wharf.
              </p>
            </article>
          </div>
        </section>

        {/* 5 Original Park Divisions */}
        <section id="divisions" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-[#DFE3D9] min-h-[280px]">
              <ImageWithFallback
                src={MEDIA_ASSETS.campusVista}
                alt="Isla Veridian research campus courtyard lined with tree ferns"
                className="w-full h-full object-cover"
                fallbackTitle="Isla Veridian Divisions"
                fallbackColor="#173F33"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0E261F]/88 via-[#0E261F]/30 to-transparent flex flex-col justify-end p-6">
                <p className="text-xs text-[#FCD34D] font-medium mb-1">Original Park Divisions</p>
                <h2 className="font-display text-2xl font-bold text-white">
                  Five factions. Five private lounges.
                </h2>
                <p className="text-sm text-white/80 mt-1">
                  Each human character selects a division at creation, unlocking its color-coded lounge and community identity.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-[#DFE3D9] rounded-2xl divide-y divide-[#ECEEE7]">
              {DIVISIONS.map((div) => (
                <div key={div.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-sm shrink-0"
                        style={{ backgroundColor: div.colorHex }}
                        aria-hidden="true"
                      />
                      <h3 className="font-display font-semibold text-[#13201B]">{div.name}</h3>
                      <span className="text-xs text-[#52615A]">· {div.loungeName}</span>
                    </div>
                    <p className="text-sm text-[#52615A] pl-5">{div.description}</p>
                  </div>
                  <span className="text-xs font-medium text-[#52615A] sm:text-right shrink-0 pl-5 sm:pl-0">
                    {div.specialty}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Recent News & Official Rules Side by Side */}
        <section id="news" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 space-y-4">
              <div>
                <p className="text-xs font-medium text-[#52615A] mb-1">Recent Dispatches</p>
                <h2 className="font-display text-2xl font-bold text-[#13201B]">
                  Island Chronicle News
                </h2>
              </div>
              <div className="bg-white border border-[#DFE3D9] rounded-2xl divide-y divide-[#ECEEE7]">
                {displayNews.map((item) => (
                  <article key={item.id} className="p-5 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-[#52615A]">
                      <span className="capitalize">{item.category.replace('_', ' ')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium" style={{ color: item.authorRoleColor || '#173F33' }}>
                        {item.authorName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{item.monthKey}</span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-[#13201B]">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#52615A] leading-relaxed">{item.summary}</p>
                  </article>
                ))}
              </div>
            </div>

            <div id="rules" className="lg:col-span-6 space-y-4">
              <div>
                <p className="text-xs font-medium text-[#52615A] mb-1">Community Standards</p>
                <h2 className="font-display text-2xl font-bold text-[#13201B] flex items-center gap-2">
                  <ShieldCheck className="w-6 h-6 text-[#173F33]" />
                  Official Site Rules
                </h2>
              </div>
              <div className="bg-white border border-[#DFE3D9] rounded-2xl p-6 space-y-3.5">
                {OFFICIAL_RULES.map((rule, idx) => (
                  <div key={idx} className="flex items-start gap-3 text-sm text-[#2A3832] leading-relaxed">
                    <CheckSquare className="w-4 h-4 text-[#15803D] shrink-0 mt-1" />
                    <span>{rule}</span>
                  </div>
                ))}
                <div className="pt-4 border-t border-[#ECEEE7] flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={onCreateMasterAccount}
                    disabled={authLoading}
                    className="min-h-[46px] flex-1 px-5 py-2.5 rounded-xl bg-[#173F33] hover:bg-[#0E261F] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    Accept Rules & Create Account
                  </button>
                  <button
                    type="button"
                    onClick={onSignIn}
                    disabled={authLoading}
                    className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#ECEEE7] hover:bg-[#DFE3D9] text-[#13201B] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    Existing Player Sign In
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Persistent Footer with Fan Disclaimer */}
      <footer className="border-t border-[#DFE3D9] bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="font-display font-bold text-[#13201B]">Amber Pulse · Mesozoic Horizon</div>
            <p className="text-xs text-[#52615A] leading-relaxed">{FAN_DISCLAIMER}</p>
          </div>
          <div className="text-xs text-[#52615A] shrink-0 font-mono tabular-nums">
            {ist.dateLabel} · IST (America/Chicago)
          </div>
        </div>
      </footer>
    </div>
  );
}
