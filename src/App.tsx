import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  Anchor,
  BookOpen,
  Briefcase,
  ChevronDown,
  CloudSun,
  Crown,
  HelpCircle,
  Home,
  Landmark,
  LogOut,
  Mail,
  Menu,
  Newspaper,
  Plus,
  Shield,
  Sparkles,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { auth, googleProvider, testConnection } from './firebase';
import { DIVISION_MAP, FAN_DISCLAIMER, FREE_VIP_PLAYER_THRESHOLD, MEDIA_ASSETS } from './data/constants';
import { WEATHER_CYCLE } from './data/shopItems';
import {
  adminChangeCharacterDivision,
  adminUpdateCharacterDetails,
  applyForJob,
  bankTransfer,
  claimDailyCheckIn,
  createCharacter,
  createCustomJobRole,
  deleteCharacter,
  ensureMasterAccount,
  evaluateJournalistMonth,
  fetchAllCharacters,
  fetchCharacterTransactions,
  fetchClubs,
  fetchCourses,
  fetchDivisionMessages,
  fetchJobApplications,
  fetchJobRoles,
  fetchMyCharacters,
  fetchMyMessages,
  fetchPublishedNews,
  fetchRelationships,
  flagDivisionMessage,
  issueInstructorNotice,
  joinClub,
  leaveClub,
  markMessageRead,
  moderateCharacter,
  postDivisionMessage,
  publishNewsArticle,
  resignFromJob,
  respondRelationshipRequest,
  reviewClubRequest,
  reviewJobApplication,
  saveFreeProfileEdits,
  savePaidProfileEdits,
  sendMentionNotifications,
  sendRelationshipRequest,
  sendSiteMessage,
  setActiveCharacter,
  submitClubRequest,
  syncCharacterWeeklyEconomy,
  toggleInstructorProbation,
  addStoryLogEntry,
} from './services/firestoreService';
import {
  adminToggleUserVip,
  awardCharacterWalletAndXp,
  loadCharacterExtended,
  loadCourseDesigns,
  loadCustomTrivia,
  loadForumTopics,
  loadGlobalChat,
  loadLocationChats,
  loadSpotlight,
  loadSubmissions,
  loadTrades,
  loadWeatherIndex,
  saveCharacterExtended,
  saveCourseDesigns,
  saveCustomTrivia,
  saveForumTopics,
  saveGlobalChat,
  saveLocationChats,
  saveSpotlight,
  saveSubmissions,
  saveTrades,
  saveWeatherIndex,
  type CustomTriviaEntry,
  type SpotlightState,
} from './services/islandStore';
import type {
  CharacterDoc,
  ClubDoc,
  CourseStatusDoc,
  DivisionId,
  DivisionMessageDoc,
  JobApplicationDoc,
  JobRoleDoc,
  MentionSourceType,
  NewsArticleDoc,
  RelationshipDoc,
  SiteMessageDoc,
  TransactionDoc,
  UserAccountDoc,
} from './types/domain';
import type {
  AssignmentSubmissionDoc,
  CharacterExtendedState,
  ChatMessageDoc,
  CourseDesignDoc,
  ForumTopicDoc,
  LocationChatMessageDoc,
  TradeGiftDoc,
} from './types/extended';
import { formatCurrency, getIstSnapshot, type IstSnapshot } from './utils/istTime';
import { WelcomeLanding } from './components/WelcomeLanding';
import { CreateCharacterModal } from './components/CreateCharacterModal';
import { ImageWithFallback } from './components/ImageWithFallback';
import { ProfileView } from './components/ProfileView';
import { BankView } from './components/BankView';
import { JobsClubsView } from './components/JobsClubsView';
import { MarketAndMapView } from './components/MarketAndMapView';
import { AcademyView } from './components/AcademyView';
import { GlobalChatDock, QotdDesk } from './components/QotdAndChat';
import { AdminVipView, ChronicleView, MailView } from './components/ChronicleMailAdminView';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from './firebase';

type NavTab =
  | 'overview'
  | 'profile'
  | 'bank'
  | 'jobs'
  | 'clubs'
  | 'divisions'
  | 'market'
  | 'academy'
  | 'qotd'
  | 'chronicle'
  | 'mail'
  | 'admin';

export default function App() {
  const [ist, setIst] = useState<IstSnapshot>(() => getIstSnapshot());
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [account, setAccount] = useState<UserAccountDoc | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [myCharacters, setMyCharacters] = useState<CharacterDoc[]>([]);
  const [allCharacters, setAllCharacters] = useState<CharacterDoc[]>([]);
  const [activeCharId, setActiveCharId] = useState<string>('');
  const [transactions, setTransactions] = useState<TransactionDoc[]>([]);
  const [jobRoles, setJobRoles] = useState<JobRoleDoc[]>([]);
  const [applications, setApplications] = useState<JobApplicationDoc[]>([]);
  const [clubs, setClubs] = useState<ClubDoc[]>([]);
  const [relationships, setRelationships] = useState<RelationshipDoc[]>([]);
  const [news, setNews] = useState<NewsArticleDoc[]>([]);
  const [messages, setMessages] = useState<SiteMessageDoc[]>([]);
  const [divisionMessages, setDivisionMessages] = useState<DivisionMessageDoc[]>([]);
  const [courses, setCourses] = useState<CourseStatusDoc[]>([]);

  const [chatMessages, setChatMessages] = useState<ChatMessageDoc[]>(() => loadGlobalChat());
  const [forumTopics, setForumTopics] = useState<ForumTopicDoc[]>(() => loadForumTopics());
  const [locationChats, setLocationChats] = useState<Record<string, LocationChatMessageDoc[]>>(() => loadLocationChats());
  const [submissions, setSubmissions] = useState<AssignmentSubmissionDoc[]>(() => loadSubmissions());
  const [courseDesigns, setCourseDesigns] = useState<Record<string, CourseDesignDoc>>(() => loadCourseDesigns());
  const [trades, setTrades] = useState<TradeGiftDoc[]>(() => loadTrades());
  const [customTrivia, setCustomTrivia] = useState<CustomTriviaEntry[]>(() => loadCustomTrivia());
  const [spotlight, setSpotlight] = useState<SpotlightState>(() => loadSpotlight());
  const [weatherIndex, setWeatherIndex] = useState<number>(() => loadWeatherIndex());

  const [navTab, setNavTab] = useState<NavTab>('overview');
  const [globalChatJump, setGlobalChatJump] = useState<{ messageId: string; seq: number } | null>(null);
  const [divisionJumpMsgId, setDivisionJumpMsgId] = useState<string | null>(null);
  const [mapJumpTarget, setMapJumpTarget] = useState<{
    zoneId: string;
    view: 'topics' | 'chat';
    topicId?: string;
    messageId?: string;
    seq: number;
  } | null>(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [createCharOpen, setCreateCharOpen] = useState(false);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  // Live Island Standard Time (America/Chicago) clock tick
  useEffect(() => {
    const id = window.setInterval(() => setIst(getIstSnapshot()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    void testConnection();
    fetchPublishedNews()
      .then((items) => setNews(items))
      .catch(() => {});
  }, []);

  const activeChar = myCharacters.find((c) => c.id === activeCharId) || myCharacters[0] || null;
  const weather = WEATHER_CYCLE[weatherIndex] || WEATHER_CYCLE[0];

  const [extState, setExtState] = useState<CharacterExtendedState>(() =>
    loadCharacterExtended('default', false),
  );

  const uniquePlayerUids = new Set(allCharacters.map((c) => c.ownerUid).filter(Boolean));
  if (user?.uid) uniquePlayerUids.add(user.uid);
  const signedInPlayerCount = uniquePlayerUids.size;
  const freeVipPromoActive = signedInPlayerCount < FREE_VIP_PLAYER_THRESHOLD;

  const isVip = Boolean(
    account?.vipPermanentFree ||
      account?.isVip ||
      extState.vipDaysRemaining > 0 ||
      freeVipPromoActive,
  );

  useEffect(() => {
    if (activeChar) {
      setExtState(loadCharacterExtended(activeChar.id, Boolean(account?.isFounder && activeChar.id.startsWith('asha_lapillion_founder'))));
    }
  }, [activeChar?.id, account?.isFounder]);

  const handleSaveExt = useCallback(
    (next: CharacterExtendedState) => {
      setExtState(next);
      if (activeChar) saveCharacterExtended(activeChar.id, next);
    },
    [activeChar],
  );

  const refreshAllData = useCallback(
    async (uid: string, adminFlag: boolean, preferredCharId?: string) => {
      const [mine, all, roles, apps, clubList, rels, newsList, mailList, courseList] =
        await Promise.all([
          fetchMyCharacters(uid),
          fetchAllCharacters(),
          fetchJobRoles(),
          fetchJobApplications(uid, adminFlag),
          fetchClubs(uid, adminFlag),
          fetchRelationships(),
          fetchPublishedNews(),
          fetchMyMessages(uid, adminFlag),
          fetchCourses(),
        ]);
      setMyCharacters(mine);
      setAllCharacters(all);
      setJobRoles(roles);
      setApplications(apps);
      setClubs(clubList);
      setRelationships(rels);
      setNews(newsList);
      setMessages(mailList);
      setCourses(courseList);

      const chosenId =
        preferredCharId && mine.some((c) => c.id === preferredCharId)
          ? preferredCharId
          : mine[0]?.id || '';
      setActiveCharId(chosenId);

      const chosenChar = mine.find((c) => c.id === chosenId);
      if (chosenChar) {
        const [txs, divMsgs] = await Promise.all([
          fetchCharacterTransactions(chosenChar.id),
          fetchDivisionMessages(chosenChar.divisionId),
        ]);
        setTransactions(txs);
        setDivisionMessages(divMsgs);
        const econ = await syncCharacterWeeklyEconomy(chosenChar);
        if (econ.allowancePaid > 0 || econ.interestPaid > 0) {
          setBannerNotice(
            `Weekly IST reset credited for ${chosenChar.name}: ${econ.allowancePaid > 0 ? `+$${econ.allowancePaid} allowance` : ''} ${econ.interestPaid > 0 ? `+$${econ.interestPaid} bank interest` : ''}`,
          );
          const refreshedMine = await fetchMyCharacters(uid);
          setMyCharacters(refreshedMine);
        }
      }
    },
    [],
  );

  const formatFriendlyAuthError = (err: unknown, fallback: string): string => {
    const raw = err instanceof Error ? err.message : fallback;
    if (raw.includes('auth/popup-blocked')) {
      return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and click Sign In again.';
    }
    if (raw.includes('auth/popup-closed-by-user') || raw.includes('auth/cancelled-popup-request')) {
      return 'Sign-in was cancelled before finishing. Click Sign In to try again.';
    }
    if (raw.includes('auth/unauthorized-domain')) {
      return 'This domain is not yet authorized in Firebase Authentication settings.';
    }
    if (raw.startsWith('{') && raw.includes('"error"')) {
      try {
        const parsed = JSON.parse(raw) as { error?: string; path?: string };
        return parsed.error
          ? `Could not finish loading your account (${parsed.path || 'database'}): ${parsed.error}`
          : fallback;
      } catch {
        return fallback;
      }
    }
    return raw || fallback;
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (fbUser) {
        setAuthError(null);
        try {
          const { account: acc, isAdmin: adminFlag, founderCharacterId } =
            await ensureMasterAccount(fbUser);
          setAccount(acc);
          setIsAdmin(adminFlag);
          await refreshAllData(fbUser.uid, adminFlag, acc.activeCharacterId || founderCharacterId);
        } catch (err) {
          setAuthError(formatFriendlyAuthError(err, 'Failed to load account. Please try signing in again.'));
        }
      } else {
        setAccount(null);
        setIsAdmin(false);
        setMyCharacters([]);
        setActiveCharId('');
      }
      setAuthReady(true);
    });
    return unsub;
  }, [refreshAllData]);

  const handleGoogleAuth = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(formatFriendlyAuthError(err, 'Sign-in was cancelled or blocked.'));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setNavTab('overview');
  };

  const handleSwitchCharacter = async (charId: string) => {
    if (!user) return;
    setActiveCharId(charId);
    setSwitcherOpen(false);
    await setActiveCharacter(user.uid, charId);
    const chosen = myCharacters.find((c) => c.id === charId);
    if (chosen) {
      const [txs, divMsgs] = await Promise.all([
        fetchCharacterTransactions(chosen.id),
        fetchDivisionMessages(chosen.divisionId),
      ]);
      setTransactions(txs);
      setDivisionMessages(divMsgs);
    }
  };

  const handleDeleteCharacter = async (charId: string) => {
    if (!user) return;
    if (myCharacters.length <= 1) {
      alert('You must keep at least one character sub-account. Create a new character before deleting this one.');
      return;
    }
    if (!window.confirm('Are you sure you want to delete this character sub-account? All inventory, dinosaurs, and records for this character will be permanently removed.')) {
      return;
    }
    setSwitcherOpen(false);
    try {
      await deleteCharacter(charId, user.uid);
      const refreshed = await fetchMyCharacters(user.uid);
      setMyCharacters(refreshed);
      const nextId = refreshed[0]?.id || '';
      setActiveCharId(nextId);
      if (nextId) await setActiveCharacter(user.uid, nextId);
      setBannerNotice('Character deleted successfully.');
    } catch (err) {
      setBannerNotice(err instanceof Error ? err.message : 'Unable to delete character.');
    }
  };

  const handleCreateCharacter = async (params: {
    name: string;
    age: number;
    birthday: string;
    divisionId: DivisionId;
    bio: string;
    backstory: string;
  }) => {
    if (!user) return;
    const created = await createCharacter({ ownerUid: user.uid, ...params });
    await refreshAllData(user.uid, isAdmin, created.id);
    setBannerNotice(`Created ${created.name} in ${DIVISION_MAP[created.divisionId].name}!`);
  };

  const handleAwardWalletXp = async (deltaWallet: number, deltaXp: number, note: string) => {
    if (!activeChar || !user) return;
    const res = await awardCharacterWalletAndXp(activeChar, deltaWallet, deltaXp, note, 'bonus', isVip);
    setMyCharacters((prev) =>
      prev.map((c) =>
        c.id === activeChar.id ? { ...c, wallet: res.wallet, xp: res.xp, level: res.level } : c,
      ),
    );
    const txs = await fetchCharacterTransactions(activeChar.id);
    setTransactions(txs);
  };

  const handleSendMentions = useCallback(
    async (params: {
      mentionedCharacters: CharacterDoc[];
      sourceType: MentionSourceType;
      sourceLabel: string;
      previewText: string;
      jumpZoneId?: string;
      jumpTopicId?: string;
      jumpMessageId?: string;
    }) => {
      if (!activeChar || !user) return 0;
      const sent = await sendMentionNotifications({
        from: activeChar,
        ...params,
      });
      if (sent > 0) {
        setMessages(await fetchMyMessages(user.uid, isAdmin));
      }
      return sent;
    },
    [activeChar, user, isAdmin],
  );

  const handleJumpToMessage = useCallback(
    async (msg: SiteMessageDoc) => {
      if (!user) return;
      if (!msg.read) {
        await markMessageRead(msg.id);
        setMessages(await fetchMyMessages(user.uid, isAdmin));
      }
      const seq = Date.now();
      if (msg.sourceType === 'global_chat' && msg.jumpMessageId) {
        setGlobalChatJump({ messageId: msg.jumpMessageId, seq });
        return;
      }
      if (msg.sourceType === 'division_chat') {
        setNavTab('divisions');
        if (activeChar) {
          setDivisionMessages(await fetchDivisionMessages(activeChar.divisionId));
        }
        setDivisionJumpMsgId(msg.jumpMessageId || null);
        return;
      }
      if (msg.sourceType === 'location_chat' && msg.jumpZoneId) {
        setNavTab('market');
        setMapJumpTarget({
          zoneId: msg.jumpZoneId,
          view: 'chat',
          messageId: msg.jumpMessageId,
          seq,
        });
        return;
      }
      if (msg.sourceType === 'rp_topic' && msg.jumpZoneId) {
        setNavTab('market');
        setMapJumpTarget({
          zoneId: msg.jumpZoneId,
          view: 'topics',
          topicId: msg.jumpTopicId,
          messageId: msg.jumpMessageId,
          seq,
        });
      }
    },
    [user, isAdmin, activeChar],
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F5F6F2] flex items-center justify-center">
        <div className="font-display text-lg font-semibold text-[#173F33]">Loading Isla Veridian...</div>
      </div>
    );
  }

  if (!user || !account) {
    return (
      <WelcomeLanding
        ist={ist}
        onlineCount={Math.max(1, allCharacters.length)}
        news={news}
        authLoading={authLoading}
        authError={authError}
        onSignIn={handleGoogleAuth}
        onCreateMasterAccount={handleGoogleAuth}
      />
    );
  }

  const navItems: Array<{ id: NavTab; label: string; icon: typeof Home }> = [
    { id: 'overview', label: 'Overview', icon: Home },
    { id: 'profile', label: 'Profile', icon: UserIcon },
    { id: 'bank', label: 'Island Bank', icon: Landmark },
    { id: 'jobs', label: 'Jobs', icon: Briefcase },
    { id: 'clubs', label: 'Clubs', icon: Users },
    { id: 'divisions', label: 'Division Lounge', icon: Shield },
    { id: 'market', label: 'Dinos & Map', icon: Anchor },
    { id: 'academy', label: 'Academy (24)', icon: BookOpen },
    { id: 'qotd', label: 'QOTD Desk', icon: HelpCircle },
    { id: 'chronicle', label: 'Chronicle', icon: Newspaper },
    { id: 'mail', label: 'Email', icon: Mail },
    ...(isAdmin ? [{ id: 'admin' as const, label: 'Admin Control Center', icon: Crown }] : []),
  ];

  const unreadMail = messages.filter((m) => activeChar && m.toCharId === activeChar.id && !m.read).length;

   return (
    <div className="min-h-screen bg-[#0C2B1D] text-slate-100 flex flex-col">
      {/* Live Weather & Park Alert Ticker */}
      <div
        className={`text-xs px-4 py-1.5 flex items-center justify-center gap-2 text-center ${
          weather.id === 'hurricane'
            ? 'bg-[#B91C1C] text-white font-semibold'
            : 'bg-[#0E3522] text-slate-200 border-b border-[#1E5638]'
        }`}
      >
        <CloudSun className="w-3.5 h-3.5 shrink-0 text-[#FCD34D]" />
        <span>
          <strong>{weather.label} · {weather.tempF}°F</strong> — {weather.advisory} ·{' '}
          <span className="font-mono tabular-nums">{ist.timeLabel} IST</span>
        </span>
      </div>

      {/* Persistent Top Bar with Switch Character Dropdown */}
      <header className="sticky top-0 z-30 bg-[#0E3522]/95 backdrop-blur border-b border-[#1E5638]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-xl hover:bg-[#15472E] text-slate-200 cursor-pointer"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <ImageWithFallback
              src={MEDIA_ASSETS.crest}
              alt="Amber Pulse"
              className="w-8 h-8 rounded-lg object-cover shrink-0"
              fallbackColor="#15472E"
            />
            <span className="font-display font-bold text-lg text-slate-100 whitespace-nowrap">
              Amber Pulse
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setNavTab('qotd')}
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl bg-[#FFFBEB] border border-[#FCD34D] text-[#92400E] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              QOTD Desk
            </button>

            {activeChar ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setSwitcherOpen((v) => !v)}
                  className="min-h-[42px] pl-2 pr-3 py-1 rounded-xl border border-[#DFE3D9] bg-[#F5F6F2] hover:bg-[#ECEEE7] flex items-center gap-2.5 cursor-pointer"
                >
                  <ImageWithFallback
                    src={activeChar.avatarUrl}
                    alt={activeChar.name}
                    className="w-7 h-7 rounded-lg object-cover shrink-0"
                    fallbackTitle={activeChar.name.slice(0, 1)}
                    fallbackColor={activeChar.primaryRoleColor || '#173F33'}
                  />
                  <div className="text-left leading-tight hidden sm:block">
                    <div className="text-xs font-bold text-[#13201B] max-w-[160px] truncate flex items-center gap-1">
                      <span className="truncate">{activeChar.name}</span>
                      {account?.isFounder ? (
                        <span className="px-1.5 py-0.5 rounded bg-[#B91C1C] text-white text-[9px] font-bold uppercase shrink-0">
                          Main Admin
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[10px] font-mono text-[#52615A] tabular-nums">
                      Yr {activeChar.academicYear} · {formatCurrency(activeChar.wallet)}
                    </div>
                  </div>
                  <ChevronDown className="w-4 h-4 text-[#52615A]" />
                </button>

                {switcherOpen ? (
                  <div className="absolute right-0 mt-2 w-72 bg-white border border-[#DFE3D9] rounded-2xl shadow-xl p-2 z-50 space-y-1">
                    <div className="px-3 py-1.5 text-[11px] font-semibold text-[#52615A] border-b border-[#ECEEE7] flex items-center justify-between gap-2">
                      <span>Switch Active Character ({myCharacters.length})</span>
                      {account?.isFounder ? (
                        <span className="px-1.5 py-0.5 rounded bg-red-100 text-[#B91C1C] text-[10px] font-bold">
                          Founder
                        </span>
                      ) : null}
                    </div>
                    {myCharacters.map((c) => (
                      <div
                        key={c.id}
                        className={`w-full px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs ${
                          c.id === activeChar.id ? 'bg-[#ECFDF5] font-semibold' : 'hover:bg-[#F5F6F2]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSwitchCharacter(c.id)}
                          className="flex-1 text-left flex items-center justify-between gap-2 cursor-pointer truncate"
                        >
                          <span className="truncate">{c.name}</span>
                          <span className="font-mono text-[#52615A] tabular-nums shrink-0">
                            Yr {c.academicYear} · {formatCurrency(c.wallet)}
                          </span>
                        </button>
                        {myCharacters.length > 1 ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCharacter(c.id);
                            }}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-100 cursor-pointer shrink-0"
                            title="Delete character sub-account"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        ) : null}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setSwitcherOpen(false);
                        setCreateCharOpen(true);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#173F33] hover:bg-[#ECFDF5] flex items-center gap-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Create New Character
                    </button>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#B91C1C] hover:bg-red-50 flex items-center gap-2 cursor-pointer border-t border-[#ECEEE7] mt-1 pt-2"
                    >
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSignOut}
                className="min-h-[38px] px-3 rounded-xl bg-[#ECEEE7] text-xs font-semibold cursor-pointer"
              >
                Sign Out
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 flex-1 flex flex-col lg:flex-row gap-6">
        {/* Sidebar Nav */}
        <aside className={`${mobileMenuOpen ? 'block' : 'hidden'} lg:block lg:w-56 shrink-0`}>
          <nav className="bg-[#0E3522] border border-[#1E5638] rounded-2xl p-2 space-y-0.5 lg:sticky lg:top-24 text-slate-100">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = navTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setNavTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full min-h-[42px] px-3 rounded-xl text-sm font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#15472E] text-white shadow-sm'
                      : 'text-slate-300 hover:bg-[#15472E]/50 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'mail' && unreadMail > 0 ? (
                    <span className="px-1.5 py-0.5 rounded bg-[#D97706] text-white text-[10px] font-mono">
                      {unreadMail}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Page Viewport */}
        <main className="flex-1 min-w-0 space-y-5 pb-20">
          {bannerNotice ? (
            <div className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-xl px-4 py-3 text-sm flex items-center justify-between">
              <span>{bannerNotice}</span>
              <button type="button" onClick={() => setBannerNotice(null)} className="text-xs underline cursor-pointer">Dismiss</button>
            </div>
          ) : null}

          {!activeChar ? (
            <div className="bg-white border border-[#DFE3D9] rounded-3xl p-10 text-center space-y-4">
              <h1 className="font-display text-3xl font-bold text-[#13201B]">Welcome to Isla Veridian</h1>
              <p className="text-sm text-[#52615A] max-w-md mx-auto">
                Your master account is ready! Create your first human character sub-account (zero slot fees) to begin exploring Amber Pulse.
              </p>
              <button
                type="button"
                onClick={() => setCreateCharOpen(true)}
                className="min-h-[48px] px-7 rounded-2xl bg-[#D97706] hover:bg-[#B45309] text-white font-semibold cursor-pointer"
              >
                Create First Character
              </button>
            </div>
          ) : (
            <>
              {navTab === 'overview' ? (
                <div className="space-y-6">
                  <div className="bg-white border border-[#DFE3D9] rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#52615A]">
                        Active Sub-Account · {ist.dateLabel} · Term Week {ist.termWeek}/13
                      </p>
                      <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#13201B] mt-1">
                        Welcome back, <span style={{ color: activeChar.primaryRoleColor || '#173F33' }}>{activeChar.name}</span>
                      </h1>
                      <p className="text-sm text-[#52615A] mt-1">
                        {DIVISION_MAP[activeChar.divisionId].name} · {activeChar.location}
                        {activeChar.equippedDinoMount ? ` · Riding ${activeChar.equippedDinoMount}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await claimDailyCheckIn(activeChar);
                        await refreshAllData(user.uid, isAdmin, activeChar.id);
                      }}
                      disabled={activeChar.lastDailyCheckInDateKey === ist.dateKey}
                      className="min-h-[46px] px-6 rounded-xl bg-[#D97706] hover:bg-[#B45309] disabled:bg-[#ECEEE7] disabled:text-[#52615A] text-white text-sm font-semibold cursor-pointer shrink-0"
                    >
                      {activeChar.lastDailyCheckInDateKey === ist.dateKey ? 'Daily $1 Claimed' : 'Claim $1 Daily Check-In'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white border border-[#DFE3D9] rounded-2xl p-5">
                      <span className="text-xs text-[#52615A]">Wallet</span>
                      <div className="font-mono text-2xl font-bold tabular-nums mt-1">{formatCurrency(activeChar.wallet)}</div>
                    </div>
                    <div className="bg-white border border-[#DFE3D9] rounded-2xl p-5">
                      <span className="text-xs text-[#52615A]">Island Bank ({activeChar.bankInterestRate}%)</span>
                      <div className="font-mono text-2xl font-bold text-[#0F766E] tabular-nums mt-1">{formatCurrency(activeChar.bankBalance)}</div>
                    </div>
                    <div className="bg-white border border-[#DFE3D9] rounded-2xl p-5">
                      <span className="text-xs text-[#52615A]">Level & Year</span>
                      <div className="font-mono text-2xl font-bold tabular-nums mt-1">Lv.{activeChar.level} · Yr {activeChar.academicYear}</div>
                    </div>
                    <div className="bg-white border border-[#DFE3D9] rounded-2xl p-5">
                      <span className="text-xs text-[#52615A]">Active Jobs & Dinos</span>
                      <div className="font-mono text-2xl font-bold tabular-nums mt-1">{(activeChar.jobSlots || []).length}/3 · {extState.dinos.length}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-[#FFFBEB] border border-[#FCD34D] rounded-2xl p-5 space-y-1">
                      <div className="text-xs font-semibold text-[#92400E] flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4" /> Random User of the Week
                      </div>
                      <div className="font-display text-xl font-bold text-[#78350F]">{spotlight.randomWinnerName}</div>
                      <p className="text-xs text-[#92400E]">1 Raptor Claw, $70 cash, and 1 Big Bag of Dino Food</p>
                    </div>
                    <div className="bg-white border border-[#DFE3D9] rounded-2xl p-5 flex items-center justify-between gap-4">
                      <div>
                        <div className="font-display font-bold text-[#13201B]">Quick Actions</div>
                        <p className="text-xs text-[#52615A] mt-0.5">Fish at the wharf, browse 20 species, or take today’s trivia.</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => setNavTab('market')} className="px-3.5 py-2 rounded-xl bg-[#173F33] text-white text-xs font-semibold cursor-pointer">Dinos & Wharf</button>
                        <button type="button" onClick={() => setNavTab('academy')} className="px-3.5 py-2 rounded-xl bg-[#ECEEE7] text-xs font-semibold cursor-pointer">Academy</button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {navTab === 'profile' ? (
                <ProfileView
                  account={account}
                  character={activeChar}
                  allCharacters={allCharacters}
                  transactions={transactions}
                  clubs={clubs}
                  relationships={relationships}
                  ext={extState}
                  isVip={isVip}
                  onSaveFree={async (fields) => {
                    await saveFreeProfileEdits(activeChar, fields);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onSavePaid={async (fields) => {
                    await savePaidProfileEdits(activeChar, account, fields, isVip);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onAddStory={async (entry) => {
                    await addStoryLogEntry(activeChar, entry);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onSendRelationship={async (to, type, note) => {
                    await sendRelationshipRequest(activeChar, to, type, note);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onRespondRelationship={async (id, decision) => {
                    await respondRelationshipRequest(id, decision);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onResignJob={async (roleId) => {
                    await resignFromJob(activeChar, roleId);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onSaveExt={handleSaveExt}
                  onDeleteCharacter={handleDeleteCharacter}
                  onNavigateTab={(t) => setNavTab(t as NavTab)}
                />
              ) : null}

              {navTab === 'bank' ? (
                <BankView
                  character={activeChar}
                  transactions={transactions}
                  ist={ist}
                  onClaimDaily={async () => {
                    await claimDailyCheckIn(activeChar);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onTransfer={async (dir, amt) => {
                    await bankTransfer(activeChar, dir, amt);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                />
              ) : null}

              {navTab === 'jobs' || navTab === 'clubs' || navTab === 'divisions' ? (
                <JobsClubsView
                  mode={navTab}
                  character={activeChar}
                  allCharacters={allCharacters}
                  jobRoles={jobRoles}
                  applications={applications}
                  clubs={clubs}
                  divisionMessages={divisionMessages}
                  highlightDivisionMsgId={divisionJumpMsgId}
                  isAdmin={isAdmin}
                  onClearJump={() => setDivisionJumpMsgId(null)}
                  onChangeDivision={async (target, nextDivisionId) => {
                    await adminChangeCharacterDivision(target, nextDivisionId);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onApplyJob={async (role, pitch) => {
                    await applyForJob(activeChar, role, pitch);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onResignJob={async (roleId) => {
                    await resignFromJob(activeChar, roleId);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onRequestClub={async (params) => {
                    await submitClubRequest(activeChar, params, isAdmin);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onJoinClub={async (club) => {
                    await joinClub(activeChar, club);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onLeaveClub={async (club) => {
                    await leaveClub(activeChar, club);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onPostDivisionMessage={async (body) => {
                    const id = await postDivisionMessage(activeChar, body);
                    setDivisionMessages(await fetchDivisionMessages(activeChar.divisionId));
                    return id;
                  }}
                  onFlagMessage={async (id) => {
                    await flagDivisionMessage(id);
                    setDivisionMessages(await fetchDivisionMessages(activeChar.divisionId));
                  }}
                  onSendMentions={handleSendMentions}
                />
              ) : null}

              {navTab === 'market' ? (
                <MarketAndMapView
                  character={activeChar}
                  allCharacters={allCharacters}
                  ext={extState}
                  isVip={isVip}
                  isAdmin={isAdmin}
                  ist={ist}
                  weatherIndex={weatherIndex}
                  forumTopics={forumTopics}
                  locationChats={locationChats}
                  trades={trades}
                  jumpTarget={mapJumpTarget}
                  onClearJump={() => setMapJumpTarget(null)}
                  onSaveExt={handleSaveExt}
                  onAwardWalletXp={handleAwardWalletXp}
                  onEquipMount={async (mountLabel) => {
                    await updateDoc(doc(db, 'characters', activeChar.id), {
                      equippedDinoMount: mountLabel,
                      updatedAt: serverTimestamp(),
                    });
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onTravelLocation={async (loc) => {
                    await updateDoc(doc(db, 'characters', activeChar.id), {
                      location: loc,
                      updatedAt: serverTimestamp(),
                    });
                    setMyCharacters((prev) =>
                      prev.map((c) => (c.id === activeChar.id ? { ...c, location: loc } : c)),
                    );
                  }}
                  onSaveTopics={(next) => {
                    setForumTopics(next);
                    saveForumTopics(next);
                  }}
                  onSaveLocationChats={(next) => {
                    setLocationChats(next);
                    saveLocationChats(next);
                  }}
                  onSaveTrades={(next) => {
                    setTrades(next);
                    saveTrades(next);
                  }}
                  onSendMentions={handleSendMentions}
                  onNavigateTab={(t) => setNavTab(t as NavTab)}
                />
              ) : null}

              {navTab === 'academy' ? (
                <AcademyView
                  character={activeChar}
                  ext={extState}
                  isVip={isVip}
                  isAdmin={isAdmin}
                  ist={ist}
                  submissions={submissions}
                  courseDesigns={courseDesigns}
                  onSaveExt={handleSaveExt}
                  onSaveSubmissions={(next) => {
                    setSubmissions(next);
                    saveSubmissions(next);
                  }}
                  onSaveCourseDesigns={(next) => {
                    setCourseDesigns(next);
                    saveCourseDesigns(next);
                  }}
                  onAwardWalletXp={handleAwardWalletXp}
                  onGraduateYear={async (certName) => {
                    await updateDoc(doc(db, 'characters', activeChar.id), {
                      academicYear: activeChar.academicYear + 1,
                      certificates: [certName, ...(activeChar.certificates || [])].slice(0, 50),
                      updatedAt: serverTimestamp(),
                    });
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                />
              ) : null}

              {navTab === 'qotd' ? (
                <QotdDesk
                  character={activeChar}
                  ext={extState}
                  ist={ist}
                  customTrivia={customTrivia}
                  onSaveExt={handleSaveExt}
                  onAwardWalletXp={handleAwardWalletXp}
                />
              ) : null}

              {navTab === 'chronicle' ? (
                <ChronicleView
                  character={activeChar}
                  news={news}
                  spotlight={spotlight}
                  isAdmin={isAdmin}
                  onPublishArticle={async (params) => {
                    await publishNewsArticle(activeChar, params);
                    setNews(await fetchPublishedNews());
                  }}
                />
              ) : null}

              {navTab === 'mail' ? (
                <MailView
                  character={activeChar}
                  allCharacters={allCharacters}
                  messages={messages}
                  onSendMail={async (to, subj, body, kind) => {
                    await sendSiteMessage(activeChar, to, subj, body, kind);
                    setMessages(await fetchMyMessages(user.uid, isAdmin));
                  }}
                  onMarkRead={async (msgId) => {
                    await markMessageRead(msgId);
                    setMessages(await fetchMyMessages(user.uid, isAdmin));
                  }}
                  onJumpToMessage={handleJumpToMessage}
                />
              ) : null}

              {navTab === 'admin' ? (
                <AdminVipView
                  account={account}
                  character={activeChar}
                  allCharacters={allCharacters}
                  jobRoles={jobRoles}
                  ext={extState}
                  isVip={isVip}
                  isAdmin={isAdmin}
                  ist={ist}
                  clubs={clubs}
                  applications={applications}
                  courses={courses}
                  spotlight={spotlight}
                  weatherIndex={weatherIndex}
                  customTrivia={customTrivia}
                  onReviewClub={async (id, status) => {
                    await reviewClubRequest(id, status);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onReviewJobApp={async (app, decision) => {
                    const role = jobRoles.find((r) => r.id === app.roleId);
                    await reviewJobApplication(app, role, decision);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onCreateJobRole={async (params) => {
                    await createCustomJobRole(params);
                    setJobRoles(await fetchJobRoles());
                  }}
                  onIssueInstructorNotice={async (course) => {
                    await issueInstructorNotice(activeChar, course);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onToggleInstructorProbation={async (course, target, flag) => {
                    await toggleInstructorProbation(course, target, flag);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onEvaluateJournalist={async (target, published) => {
                    await evaluateJournalistMonth(target, published);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onModerate={async (target, action, reason) => {
                    await moderateCharacter(activeChar, target, action, reason);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onSaveSpotlight={(next) => {
                    setSpotlight(next);
                    saveSpotlight(next);
                  }}
                  onChangeWeather={(idx) => {
                    setWeatherIndex(idx);
                    saveWeatherIndex(idx);
                  }}
                  onSaveCustomTrivia={(items) => {
                    setCustomTrivia(items);
                    saveCustomTrivia(items);
                  }}
                  onGrantVip={async (targetUid, val) => {
                    await adminToggleUserVip(targetUid, val);
                  }}
                  onChangeCharacterDivision={async (target, nextDivisionId) => {
                    await adminChangeCharacterDivision(target, nextDivisionId);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onAdminUpdateCharacterDetails={async (target, fields) => {
                    await adminUpdateCharacterDetails(target, fields);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  onSaveExt={handleSaveExt}
                  onAwardSpotlightWinner={async (target, cash) => {
                    await awardCharacterWalletAndXp(target, cash, 50, 'Random User of the Week Spotlight', 'bonus', false);
                    await refreshAllData(user.uid, isAdmin, activeChar.id);
                  }}
                  signedInPlayerCount={signedInPlayerCount}
                  freeVipPromoActive={freeVipPromoActive}
                  freeVipThreshold={FREE_VIP_PLAYER_THRESHOLD}
                />
              ) : null}
            </>
          )}
        </main>
      </div>

      {/* Persistent Fan Disclaimer Footer */}
      <footer className="border-t border-[#DFE3D9] bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <p className="text-xs text-[#52615A] max-w-4xl leading-relaxed">{FAN_DISCLAIMER}</p>
          <span className="text-xs font-mono text-[#52615A] shrink-0">
            {ist.dateLabel} · IST
          </span>
        </div>
      </footer>

      {/* Persistent Live Global Chatbox Dock */}
      {activeChar ? (
        <GlobalChatDock
          character={activeChar}
          allCharacters={allCharacters}
          clubs={clubs}
          isVip={isVip}
          messages={chatMessages}
          customTrivia={customTrivia}
          jumpSignal={globalChatJump}
          onClearJump={() => setGlobalChatJump(null)}
          onSaveMessages={(next) => {
            setChatMessages(next);
            saveGlobalChat(next);
          }}
          onAwardWalletXp={handleAwardWalletXp}
          onSendMentions={handleSendMentions}
        />
      ) : null}

      {/* Unlimited Character Creation Modal */}
      <CreateCharacterModal
        open={createCharOpen || (Boolean(user) && myCharacters.length === 0 && authReady)}
        isFirstCharacter={myCharacters.length === 0}
        allCharacters={allCharacters}
        onClose={() => setCreateCharOpen(false)}
        onCreate={handleCreateCharacter}
      />
    </div>
  );
}
