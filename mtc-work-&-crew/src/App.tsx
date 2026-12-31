import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  MapPin,
  Zap,
  Paintbrush,
  Clock,
  Map as MapIcon,
  PlusCircle,
  Shield,
  User,
  X,
  FileText,
  Lock,
  Briefcase,
  Users,
  MessageSquare,
  Star,
  CheckCircle2,
  Snowflake,
  Bot,
  Sparkles,
  Share2,
  SlidersHorizontal,
  Globe,
  MoreVertical,
  Cpu,
  Bell,
  Languages,
  LogIn,
  LogOut,
  Moon,
  Sun,
} from 'lucide-react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import {
  AbroadCountryCode,
  AbroadMorningReport,
  AnnouncementModule,
  AppLanguage,
  BottomTab,
  ChatMessage,
  ChatThread,
  COUNTRY_CENTERS,
  CREATOR_INFO,
  CreatorSupportPreset,
  CURRENT_USER_NAME,
  DEFAULT_FACEBOOK_TARGETS,
  FacebookAutoPublishTarget,
  FacebookPublishedPost,
  GlobalCountryCode,
  INITIAL_MTC_OS_AGENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_REVIEWS,
  JobCompletionRecord,
  JobItem,
  JobNotificationItem,
  ListingPackageId,
  MtcOsAgentItem,
  MtcOsAgentScope,
  MtcOsAppId,
  MtcOsGatewayPolicy,
  MtcOsLedgerSnapshot,
  NormalizedAbroadOffer,
  PaymentEventItem,
  PaymentMethodType,
  PayoutMode,
  PostingQuotaState,
  PublicProfileSummary,
  ReviewItem,
  SettlementMode,
  SocialAuthProviderId,
  SubAccountWallet,
  UserProfileDoc,
  CourierPresence,
} from './types/jobs';
import { UI_DICT, haversineDistanceKm } from './lib/i18n';
import { MTC_LISTINGS, MTC_THANK_YOU, MICROTECHCORPO_URL, isMtcListing, isTenderListing } from './data/mtcListings';
import {
  auth,
  createJobCompletionInFirestore,
  createJobInFirestore,
  createNotificationInFirestore,
  createPaymentEventInFirestore,
  createReviewInFirestore,
  deleteJobInFirestore,
  ensureJobChatMetaInFirestore,
  fetchAbroadOffersFromFirestore,
  fetchAdminUserProfilesFromFirestore,
  fetchJobCompletionsFromFirestore,
  fetchMtcOsAgentsFromFirestore,
  fetchNotificationsFromFirestore,
  fetchPaymentEventsFromFirestore,
  fetchPublicJobsFromFirestore,
  fetchPublicProfilesFromFirestore,
  fetchPublicReviewsFromFirestore,
  publishCourierPresence,
  clearCourierPresence,
  subscribeToCourierPresence,
  formatAuthErrorPolish,
  formatEmailAuthErrorPolish,
  isAdminEmail,
  loadOrCreateUserProfile,
  markNotificationReadInFirestore,
  registerWithEmailPassword,
  saveAbroadSyncToFirestore,
  saveMtcOsAgentInFirestore,
  saveUserProfile,
  sendChatMessageInFirestore,
  sendPasswordReset,
  signInWithEmailPassword,
  signInWithSocialProvider,
  signOutAccount,
  subscribeToJobChatInFirestore,
  updateChatProposalStatusInFirestore,
  updateJobInFirestore,
} from './lib/firebase';
import { BlikBanner } from './components/BlikBanner';
import { BlikPaymentModal } from './components/BlikPaymentPanel';
import { MtcCleanMap } from './components/MtcCleanMap';
import { MtcDigitalCity, MtcNavDrawer, type CityCategory } from './components/MtcDigitalCity';
import { MtcContactProfile, MTC_CONTACT_PHONE, MTC_CONTACT_PHONE_DISPLAY, MTC_CONTACT_EMAIL } from './components/MtcContactProfile';
import { ChatNegotiationModal } from './components/ChatNegotiationModal';
import { ReviewModal } from './components/ReviewModal';
import { CounterpartyProfileModal } from './components/CounterpartyProfileModal';
import { LegalModal } from './components/LegalModal';
import { AuthPanelModal } from './components/AuthLoginPanel';
import { ProfileView } from './components/ProfileView';
import { NotificationsModal } from './components/NotificationsModal';
import { MtcOsCentralView } from './components/MtcOsCentralView';
import { AbroadModule } from './components/AbroadModule';
import { ContactOfferModal } from './components/ContactOfferModal';
import { LandingGate } from './components/LandingGate';
import { FacebookPublishManager } from './components/FacebookPublishManager';
import { GlobalQuotaPackagesPanel } from './components/GlobalQuotaPackagesPanel';
import { CountryFlag } from './components/CountryFlag';
import { MtcWorkNavigationOverlay } from './components/MtcWorkNavigationOverlay';
import { WorkSchedulePanel } from './components/WorkSchedulePanel';
import { SubAccountWalletPanel } from './components/SubAccountWalletPanel';
import { ExpressSettlementModal } from './components/ExpressSettlementModal';
import {
  WorldGlobe3D,
  type GlobeCountryFilter,
  type StreetMapFocusTarget,
} from './components/WorldGlobe3D';
import { GlobalOfferCard } from './components/GlobalOfferCard';
import { AvatarWardrobeShop } from './components/AvatarWardrobeShop';
import {
  OfferSwipeCarousel,
  type CarouselOfferSlide,
} from './components/OfferSwipeCarousel';
import {
  GLOBAL_CATALOG_ITEMS,
  WORLD_COUNTRY_OPTIONS,
  catalogItemToChatJob,
  type GlobalCatalogEntry,
  type WorldCountryCode,
  type WorldPillar,
} from './data/globalCatalog';
import {
  GIG_MODE_META,
  checkDirectMicroGigAllowed,
  type GigMode,
} from './lib/gigRules';
import {
  MAX_REVIEW_COMMENT_LENGTH,
  computeDualRatingSummary,
} from './lib/ratings';

const STORAGE_KEYS = {
  JOBS: 'mtc_work_crew_jobs_v5',
  CHATS: 'mtc_work_crew_chats_v2',
  REVIEWS: 'mtc_work_crew_reviews_v2',
  NOTIFICATIONS: 'mtc_work_crew_notifications_v1',
  PAYMENTS: 'mtc_work_crew_payments_v1',
  COMPLETIONS: 'mtc_work_crew_completions_v1',
  AGENTS: 'mtc_work_crew_agents_v1',
  THEME: 'mtc_theme',
  LANG: 'mtc_lang_v1',
  SECOND_ADDRESS: 'mtc_second_address_v1',
  SMS_PREMIUM_ENABLED: 'mtc_sms_premium_enabled',
  FB_TARGETS: 'mtc_fb_targets_v1',
  FB_AUTO_PUBLISH: 'mtc_fb_autopublish_v1',
};

function formatNowTime(): string {
  const now = new Date();
  return now.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
}

function parsePlnFromPrice(priceText: string): number {
  const match = priceText.match(/\d+/);
  return match ? Math.max(1, Number(match[0])) : 100;
}

function createInitialThreadForJob(job: JobItem): ChatThread {
  const isFreeTimeModule = job.moduleType === 'SZUKAM_ZAJECIA';
  const introText = job.isUserPosted
    ? `Twoje ogłoszenie „${job.title}” jest aktywne. W tym kanale omówisz szczegóły, odbierzesz zdjęcia i ustalisz końcową stawkę.`
    : isFreeTimeModule
      ? `Rozpoczęto kontakt z ${job.counterpartyName} (czas wolny: ${job.whenLabel}). Opisz zadanie, wyślij zdjęcia miejsca pracy i potwierdź stawkę.`
      : `Przyjęto zlecenie „${job.title}”. Ustal szczegóły z ${job.counterpartyName}, wyślij zdjęcia miejsca pracy i potwierdź finalną stawkę.`;

  const partnerGreeting = job.isUserPosted
    ? 'Dzień dobry! Zgłaszam się w sprawie ogłoszenia. Czy mogę dopytać o szczegóły i termin?'
    : isFreeTimeModule
      ? `Cześć! Mam wolny czas (${job.whenLabel}) i chętnie pomogę przy tym zadaniu. Podeślij szczegóły lub zdjęcie miejsca pracy.`
      : 'Cześć! Dzięki za zgłoszenie do zlecenia. Daj znać, kiedy możesz podjechać — możemy dograć stawkę i szczegóły tutaj.';

  return {
    jobId: job.id,
    negotiationStatus: job.finalizedAmountPln ? 'FINALIZED' : 'NEGOTIATING',
    agreedAmountPln: job.finalizedAmountPln ?? job.baseAmountPln,
    messages: [
      {
        id: `sys-${job.id}`,
        sender: 'SYSTEM',
        senderName: 'MTC Work',
        text: introText,
        timestamp: formatNowTime(),
      },
      {
        id: `msg-init-${job.id}`,
        sender: 'PARTNER',
        senderName: job.counterpartyName,
        text: partnerGreeting,
        timestamp: formatNowTime(),
      },
    ],
  };
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.THEME);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // Ignore
    }
    return 'dark';
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', theme === 'dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  const [activeModule, setActiveModule] = useState<AnnouncementModule>('DAM_PRACE');
  const [bottomTab, setBottomTab] = useState<BottomTab>('MAP_JOBS');
  const [isQuickMenuOpen, setIsQuickMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchDrawerOpen, setIsSearchDrawerOpen] = useState(false);
  const [voivodeshipFilter, setVoivodeshipFilter] = useState<'ALL' | 'małopolskie' | 'śląskie'>('ALL');
  const [categoryChip, setCategoryChip] = useState<
    'ALL' | 'ONE_TIME' | 'SHIFT_8H' | 'NIGHT' | 'WEEKLY' | 'MALOWANIE' | 'SPRZATANIE' | 'ZASTEPSTWO'
  >('ALL');
  const [shiftFilter, setShiftFilter] = useState<'ALL' | 'DAY' | 'NIGHT'>('ALL');
  const [minRateFilter, setMinRateFilter] = useState<string>('');
  const [secondAddress, setSecondAddress] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.SECOND_ADDRESS) || '';
    } catch {
      return '';
    }
  });
  const [adminAddrDraft, setAdminAddrDraft] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.SECOND_ADDRESS) || '';
    } catch {
      return '';
    }
  });
  const [adminQuickLog, setAdminQuickLog] = useState<string | null>(null);
  const [smsPremiumEnabled, setSmsPremiumEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.SMS_PREMIUM_ENABLED) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SMS_PREMIUM_ENABLED, String(smsPremiumEnabled));
    } catch {
      // Ignore
    }
  }, [smsPremiumEnabled]);
  const [selectedPinJobId, setSelectedPinJobId] = useState<string | null>(null);
  const [mapViewMode, setMapViewMode] = useState<'GLOBE' | 'MAP' | 'CITY'>('CITY');
  const [gameLive, setGameLive] = useState(false);
  const [showAvatarShop, setShowAvatarShop] = useState(false);
  const [showTranslator, setShowTranslator] = useState(false);
  const [activePillar, setActivePillar] = useState<WorldPillar>('ZLECENIA');
  const [globeCountryFocus, setGlobeCountryFocus] = useState<GlobeCountryFilter>('ALL');
  const [streetFocusTarget, setStreetFocusTarget] = useState<StreetMapFocusTarget | null>(null);
  const [carouselIdx, setCarouselIdx] = useState<number>(0);
  const [isOffersListExpanded, setIsOffersListExpanded] = useState<boolean>(false);
  const [showSavedOnly, setShowSavedOnly] = useState<boolean>(false);
  const [savedGlobalIds, setSavedGlobalIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('mtc_saved_global_items_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === 'string');
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [liveCouriers, setLiveCouriers] = useState<CourierPresence[]>([]);
  const [isCourierAvailable, setIsCourierAvailable] = useState<boolean>(false);
  const [recenterTrigger, setRecenterTrigger] = useState<number>(0);
  const [quotaExceeded, setQuotaExceeded] = useState<boolean>(false);

  const toggleSaveGlobalItem = (id: string) => {
    setSavedGlobalIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem('mtc_saved_global_items_v1', JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const [appLang, setAppLang] = useState<AppLanguage>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LANG);
      if (saved === 'pl' || saved === 'en' || saved === 'de' || saved === 'fr' || saved === 'nl' || saved === 'se' || saved === 'no') {
        return saved;
      }
      return 'pl';
    } catch {
      return 'pl';
    }
  });
  const ui = UI_DICT[appLang];
  const [focusedAbroadOfferId, setFocusedAbroadOfferId] = useState<string | null>(null);
  const [mtcosLedger, setMtcosLedger] = useState<MtcOsLedgerSnapshot | null>(null);
  const [postingQuota, setPostingQuota] = useState<PostingQuotaState | null>(null);
  const [newCountryCode, setNewCountryCode] = useState<GlobalCountryCode>('PL');
  const [wallet, setWallet] = useState<SubAccountWallet | null>(null);
  const [isLiveGps, setIsLiveGps] = useState<boolean>(false);
  const [settleModalState, setSettleModalState] = useState<{
    job: JobItem | null;
    agreedAmountPln?: number;
  }>({ job: null });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LANG, appLang);
    } catch {
      // Ignore
    }
  }, [appLang]);

  const [showLandingGate, setShowLandingGate] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('mtc_guest_entered') !== 'true';
    } catch {
      return true;
    }
  });

  // Default to local short-term gigs (na teraz, budowa 1 dzień, wesela, zastępstwa); Abroad DE/NL/SE/NO stays 1 tap away
  const [foreignOnlyMode, setForeignOnlyMode] = useState<boolean>(false);
  const [abroadOffers, setAbroadOffers] = useState<NormalizedAbroadOffer[]>([]);
  const [abroadReport, setAbroadReport] = useState<AbroadMorningReport | null>(null);
  const [isSyncingAbroad, setIsSyncingAbroad] = useState<boolean>(false);

  // Facebook Profile (MTCwork) & Groups Auto-Publish state
  const [fbTargets, setFbTargets] = useState<FacebookAutoPublishTarget[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.FB_TARGETS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore
    }
    return DEFAULT_FACEBOOK_TARGETS;
  });
  const [fbAutoPublishEnabled, setFbAutoPublishEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.FB_AUTO_PUBLISH);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [fbPublishedPosts, setFbPublishedPosts] = useState<FacebookPublishedPost[]>([]);
  const [fbGraphApiConfigured, setFbGraphApiConfigured] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.FB_TARGETS, JSON.stringify(fbTargets));
    } catch {
      // Ignore
    }
  }, [fbTargets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.FB_AUTO_PUBLISH, String(fbAutoPublishEnabled));
    } catch {
      // Ignore
    }
  }, [fbAutoPublishEnabled]);

  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  const [jobs, setJobs] = useState<JobItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.JOBS);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Tylko ogłoszenia MTC/MMT — obce/demo wyłączone (2026-12-31).
        // Zapisane ogłoszenia łączymy z aktualnym katalogiem, żeby nowe
        // ogłoszenia kurierów i pineski licencji MMT pojawiały się od razu.
        if (Array.isArray(parsed)) {
          const savedMtc = parsed.filter((j) => j && isMtcListing(String(j.id)));
          const byId = new Map(MTC_LISTINGS.map((j) => [j.id, j]));
          for (const j of savedMtc) if (!byId.has(j.id)) byId.set(j.id, j);
          return [...byId.values()];
        }
      }
    } catch {
      // Ignore storage error
    }
    return MTC_LISTINGS;
  });

  const [chatsByJobId, setChatsByJobId] = useState<Record<string, ChatThread>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CHATS);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore storage error
    }
    return {};
  });

  const [reviews, setReviews] = useState<ReviewItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.REVIEWS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return INITIAL_REVIEWS;
  });

  const [notifications, setNotifications] = useState<JobNotificationItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore
    }
    return INITIAL_NOTIFICATIONS;
  });

  const [payments, setPayments] = useState<PaymentEventItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PAYMENTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore
    }
    return [];
  });

  const [completions, setCompletions] = useState<JobCompletionRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.COMPLETIONS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore
    }
    return [];
  });

  const [agents, setAgents] = useState<MtcOsAgentItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.AGENTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore
    }
    return INITIAL_MTC_OS_AGENTS;
  });

  const [publicProfiles, setPublicProfiles] = useState<PublicProfileSummary[]>([]);
  const [adminUsers, setAdminUsers] = useState<UserProfileDoc[]>([]);
  const [autoDeletePolicy, setAutoDeletePolicy] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.JOBS, JSON.stringify(jobs));
    } catch {
      // Ignore quota exceeded
    }
  }, [jobs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CHATS, JSON.stringify(chatsByJobId));
    } catch {
      // Ignore quota exceeded
    }
  }, [chatsByJobId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(reviews));
    } catch {
      // Ignore quota exceeded
    }
  }, [reviews]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
    } catch {
      // Ignore
    }
  }, [notifications]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(payments));
    } catch {
      // Ignore
    }
  }, [payments]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.COMPLETIONS, JSON.stringify(completions));
    } catch {
      // Ignore
    }
  }, [completions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.AGENTS, JSON.stringify(agents));
    } catch {
      // Ignore
    }
  }, [agents]);

  const [selectedBlikAmount, setSelectedBlikAmount] = useState<string>('5 zł');
  const [copiedBlik, setCopiedBlik] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [legalModal, setLegalModal] = useState<'TERMS' | 'PRIVACY' | null>(null);

  // Payment Modal State (triggered from announcements, banner, or Post Ad form)
  const [paymentModalState, setPaymentModalState] = useState<{
    isOpen: boolean;
    mode: 'BLIK' | 'SMS';
    amountPln: number;
    job: JobItem | null;
  }>({
    isOpen: false,
    mode: 'BLIK',
    amountPln: 5,
    job: null,
  });

  // Notifications Modal State
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);

  const [activeChatJobId, setActiveChatJobId] = useState<string | null>(null);
  const [adHocChatJob, setAdHocChatJob] = useState<JobItem | null>(null);
  const [contactModalJob, setContactModalJob] = useState<JobItem | null>(null);
  const [contactModalNotice, setContactModalNotice] = useState<string | null>(null);
  const [reviewJob, setReviewJob] = useState<JobItem | null>(null);
  const [inspectProfile, setInspectProfile] = useState<{ name: string; role: string } | null>(null);

  // Firebase Auth & Dual Profile State
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfileDoc | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [loginRolePreference, setLoginRolePreference] = useState<AnnouncementModule>('DAM_PRACE');
  const [isLoadingProvider, setIsLoadingProvider] = useState<SocialAuthProviderId | null>(null);
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Create Ad Form state
  const [postModuleType, setPostModuleType] = useState<AnnouncementModule>('DAM_PRACE');
  const [newTitle, setNewTitle] = useState('');
  const [newCity, setNewCity] = useState('Olkusz');
  const [newVoivodeship, setNewVoivodeship] = useState<'małopolskie' | 'śląskie'>('małopolskie');
  const [newPrice, setNewPrice] = useState('240 ZŁ / ZLECENIE');
  const [newTag, setNewTag] = useState('Malowanie / Ogród');
  const [newGigMode, setNewGigMode] = useState<GigMode>('ONE_TIME');
  const [newAvailability, setNewAvailability] = useState('Jednorazowo / 8h / raz w tygodniu');
  const [newPersonName, setNewPersonName] = useState('');
  const [newDateLabel, setNewDateLabel] = useState('Dziś');
  const [newStartTime, setNewStartTime] = useState('10:00');
  const [newEndTime, setNewEndTime] = useState('15:00');
  const [newShiftMode, setNewShiftMode] = useState<'DAY' | 'NIGHT' | 'FLEX'>('FLEX');
  const [newSettlementMode, setNewSettlementMode] = useState<SettlementMode>('MTC_SUBACCOUNT');
  const [newCustomCoords, setNewCustomCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [newAutoDelete, setNewAutoDelete] = useState(false);
  const [newConsentAccepted, setNewConsentAccepted] = useState(false);

  const isAdmin = useMemo(
    () => isAdminEmail(firebaseUser?.email || userProfile?.email),
    [firebaseUser?.email, userProfile?.email]
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  // Subscribe to Firebase Auth + load dual user profile
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        setShowLandingGate(false);
        try {
          const loaded = await loadOrCreateUserProfile(user, loginRolePreference);
          setUserProfile(loaded);
          setActiveModule(loaded.activeRole);
          setNewCity(loaded.city || 'Olkusz');
          setNewPersonName(loaded.displayName || '');
        } catch {
          // Handled safely via ErrorBoundary / fallback
        }
      } else {
        setUserProfile(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load cloud data (jobs, reviews, completions, notifications, payments, admin MTC OS balances)
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    const syncAll = async () => {
      try {
        const [cloudJobs, cloudReviews, cloudCompletions, cloudPublicProfiles] = await Promise.all([
          fetchPublicJobsFromFirestore(),
          fetchPublicReviewsFromFirestore(),
          fetchJobCompletionsFromFirestore(),
          fetchPublicProfilesFromFirestore(),
        ]);
        if (cancelled) return;

        if (cloudJobs.length > 0) {
          setJobs((prev) => {
            const byId: Record<string, JobItem> = {};
            for (const item of prev) byId[item.id] = item;
            for (const item of cloudJobs) if (isMtcListing(item.id)) byId[item.id] = item;
            return Object.values(byId);
          });
        }
        if (cloudReviews.length > 0) {
          setReviews((prev) => {
            const byId: Record<string, ReviewItem> = {};
            for (const item of prev) byId[item.id] = item;
            for (const item of cloudReviews) byId[item.id] = item;
            return Object.values(byId);
          });
        }
        if (cloudCompletions.length > 0) {
          setCompletions((prev) => {
            const byId: Record<string, JobCompletionRecord> = {};
            for (const item of prev) byId[item.id] = item;
            for (const item of cloudCompletions) byId[item.id] = item;
            return Object.values(byId);
          });
        }
        if (cloudPublicProfiles.length > 0) {
          setPublicProfiles(cloudPublicProfiles);
        }

        if (firebaseUser?.emailVerified) {
          const [cloudNotifs, cloudPayments] = await Promise.all([
            fetchNotificationsFromFirestore(firebaseUser.uid, isAdmin),
            fetchPaymentEventsFromFirestore(firebaseUser.uid, isAdmin),
          ]);
          if (cancelled) return;

          if (cloudNotifs.length > 0) {
            setNotifications((prev) => {
              const byId: Record<string, JobNotificationItem> = {};
              for (const item of prev) byId[item.id] = item;
              for (const item of cloudNotifs) byId[item.id] = item;
              return Object.values(byId);
            });
          }
          if (cloudPayments.length > 0) {
            setPayments((prev) => {
              const byId: Record<string, PaymentEventItem> = {};
              for (const item of prev) byId[item.id] = item;
              for (const item of cloudPayments) byId[item.id] = item;
              return Object.values(byId);
            });
          }

          if (isAdmin) {
            const [cloudAdminUsers, cloudAgents] = await Promise.all([
              fetchAdminUserProfilesFromFirestore(),
              fetchMtcOsAgentsFromFirestore(),
            ]);
            if (cancelled) return;
            if (cloudAdminUsers.length > 0) setAdminUsers(cloudAdminUsers);
            if (cloudAgents.length > 0) setAgents(cloudAgents);
          }
        }
      } catch {
        // Offline or non-verified fallback preserves local state
      }
    };
    void syncAll();
    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser?.uid, isAdmin]);

  // Fetch initial foreign-only (DE, NL, SE, NO) offers & 07:00 CET/CEST morning report
  useEffect(() => {
    let cancelled = false;
    const loadAbroad = async () => {
      setIsSyncingAbroad(true);
      try {
        const res = await fetch('/api/abroad/offers');
        if (res.ok) {
          const data = (await res.json()) as {
            offers?: NormalizedAbroadOffer[];
            report?: AbroadMorningReport | null;
          };
          if (!cancelled && Array.isArray(data.offers)) {
            setAbroadOffers(data.offers.filter((o) => o.is_active));
            if (data.report) setAbroadReport(data.report);
            if (isAdmin && firebaseUser?.emailVerified && data.report && data.offers.length > 0) {
              void saveAbroadSyncToFirestore(data.offers, data.report);
            }
            return;
          }
        }
      } catch {
        // Fallback to Firestore if local API unavailable
      }
      try {
        const cloudOffers = await fetchAbroadOffersFromFirestore();
        if (!cancelled && cloudOffers.length > 0) {
          setAbroadOffers(cloudOffers);
        }
      } catch {
        // Ignore fallback failure
      } finally {
        if (!cancelled) setIsSyncingAbroad(false);
      }
    };
    void loadAbroad();
    return () => {
      cancelled = true;
    };
  }, [isAdmin, firebaseUser?.emailVerified]);

  const handleSyncAbroadOffers = async () => {
    setIsSyncingAbroad(true);
    try {
      const res = await fetch('/api/abroad/sync', { method: 'POST' });
      if (!res.ok) {
        throw new Error('Błąd synchronizacji');
      }
      const data = (await res.json()) as {
        offers: NormalizedAbroadOffer[];
        report: AbroadMorningReport;
      };
      setAbroadOffers(data.offers.filter((o) => o.is_active));
      setAbroadReport(data.report);
      if (isAdmin && firebaseUser?.emailVerified && data.offers.length > 0) {
        void saveAbroadSyncToFirestore(data.offers, data.report);
      }
      showToast(
        `Zsynchronizowano oferty zagraniczne (DE: ${data.report.active_by_country.DE}, NL: ${data.report.active_by_country.NL}, SE: ${data.report.active_by_country.SE}, NO: ${data.report.active_by_country.NO}).`
      );
    } catch {
      showToast('Nie udało się odświeżyć ofert zagranicznych.');
    } finally {
      setIsSyncingAbroad(false);
    }
  };

  // Load isolated PUP offers & Facebook outbox on startup
  useEffect(() => {
    let cancelled = false;
    const loadFacebookPosts = async () => {
      try {
        const res = await fetch('/api/facebook/posts');
        if (res.ok) {
          const data = (await res.json()) as {
            posts?: FacebookPublishedPost[];
            graphApiConfigured?: boolean;
          };
          if (!cancelled) {
            if (Array.isArray(data.posts)) setFbPublishedPosts(data.posts);
            setFbGraphApiConfigured(Boolean(data.graphApiConfigured));
          }
        }
      } catch {
        // Ignore offline fallback
      }
    };

    const loadMtcosLedger = async () => {
      try {
        const res = await fetch('/api/mtcos/ledger');
        if (res.ok) {
          const data = (await res.json()) as MtcOsLedgerSnapshot;
          if (!cancelled && data && Array.isArray(data.statements)) {
            setMtcosLedger(data);
          }
        }
      } catch {
        // Ignore offline fallback
      }
    };

    void loadFacebookPosts();
    void loadMtcosLedger();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSaveLedgerPolicy = async (policy: Omit<MtcOsGatewayPolicy, 'updatedAt'>) => {
    try {
      const res = await fetch('/api/mtcos/ledger/policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(policy),
      });
      if (res.ok) {
        const snap = (await res.json()) as MtcOsLedgerSnapshot;
        setMtcosLedger(snap);
        showToast('Zapisano politykę darmowego limitu MTC OS.');
      }
    } catch {
      showToast('Nie udało się zapisać polityki limitów.');
    }
  };

  const handleRecordLedgerEntry = async (payload: {
    appId: MtcOsAppId;
    planId: string;
    amountPln: number;
    currency: 'PLN' | 'EUR' | 'SEK' | 'NOK';
    payerLabel: string;
    note?: string;
  }) => {
    try {
      const res = await fetch('/api/mtcos/ledger/entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          paymentMethod: 'PLAN_GATEWAY',
          amountOriginal: payload.amountPln,
          status: 'RECORDED',
        }),
      });
      if (res.ok) {
        const snap = (await res.json()) as MtcOsLedgerSnapshot;
        setMtcosLedger(snap);
        showToast(`Zapisano wpis w bramce MTC OS (${payload.appId}: ${payload.amountPln} ${payload.currency}).`);
      }
    } catch {
      showToast('Nie udało się zapisać wpisu w rejestrze MTC OS.');
    }
  };

  const quotaAccountKey = firebaseUser?.uid || 'guest_global';

  useEffect(() => {
    let cancelled = false;
    const loadQuota = async () => {
      try {
        const res = await fetch(`/api/mtcos/quota?accountKey=${encodeURIComponent(quotaAccountKey)}`);
        if (res.ok) {
          const data = (await res.json()) as PostingQuotaState;
          if (!cancelled && data && typeof data.freeMonthlyLimit === 'number') {
            setPostingQuota(data);
          }
        }
      } catch {
        // Offline fallback preserves UI
      }
    };
    void loadQuota();
    return () => {
      cancelled = true;
    };
  }, [quotaAccountKey]);

  // Load MTC sub-account wallet
  useEffect(() => {
    let cancelled = false;
    const loadWallet = async () => {
      try {
        const res = await fetch(`/api/wallet/account?accountKey=${encodeURIComponent(quotaAccountKey)}`);
        if (res.ok) {
          const data = (await res.json()) as SubAccountWallet;
          if (!cancelled && data && typeof data.availableBalancePln === 'number') {
            setWallet(data);
          }
        }
      } catch {
        // Offline fallback
      }
    };
    void loadWallet();
    return () => {
      cancelled = true;
    };
  }, [quotaAccountKey]);

  // Live courier availability is opt-in. Coordinates are rounded to roughly 100 m
  // and presence automatically expires after two minutes without a fresh GPS update.
  useEffect(() => {
    if (!authReady || !firebaseUser?.emailVerified) {
      setLiveCouriers([]);
      return;
    }
    return subscribeToCourierPresence(
      setLiveCouriers,
      (error) => console.warn('MTC courier presence listener:', error.message)
    );
  }, [authReady, firebaseUser?.uid, firebaseUser?.emailVerified]);

  // Never carry courier-sharing consent across sign-out or into another app mode.
  useEffect(() => {
    if (!firebaseUser?.emailVerified || activeModule !== 'SZUKAM_ZAJECIA') {
      setIsCourierAvailable(false);
    }
  }, [firebaseUser?.uid, firebaseUser?.emailVerified, activeModule]);

  useEffect(() => {
    if (!isLiveGps && !isCourierAvailable) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setIsLiveGps(false);
      setIsCourierAvailable(false);
      return;
    }
    let lastPresenceWriteAt = 0;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        if (isCourierAvailable && firebaseUser?.emailVerified) {
          const now = Date.now();
          if (now - lastPresenceWriteAt >= 25000) {
            lastPresenceWriteAt = now;
            void publishCourierPresence(
              firebaseUser.uid,
              userProfile?.displayName || 'Kurier MTC',
              userProfile?.city || 'W pobliżu',
              coords.lat,
              coords.lng
            ).catch((error) => console.warn('Nie udało się opublikować dostępności kuriera:', error));
          }
        }
      },
      () => {
        setIsLiveGps(false);
        setIsCourierAvailable(false);
        if (firebaseUser?.uid) void clearCourierPresence(firebaseUser.uid);
        showToast('Nie udało się odczytać GPS. Dostępność kuriera została wyłączona.');
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
    return () => {
      navigator.geolocation.clearWatch(watchId);
      if (isCourierAvailable && firebaseUser?.uid) {
        void clearCourierPresence(firebaseUser.uid);
      }
    };
  }, [isLiveGps, isCourierAvailable, firebaseUser?.uid, firebaseUser?.emailVerified, userProfile?.displayName, userProfile?.city]);

  const handleToggleCourierAvailability = () => {
    if (!firebaseUser?.emailVerified) {
      showToast('Aby pokazać dostępność kuriera, zaloguj się i zweryfikuj konto.');
      setShowAuthModal(true);
      return;
    }
    if (activeModule !== 'SZUKAM_ZAJECIA') {
      showToast('Przełącz mapę na „Szukam zajęcia”, aby włączyć dostępność kuriera.');
      setActiveModule('SZUKAM_ZAJECIA');
      return;
    }
    if (!navigator.geolocation) {
      showToast('Twoja przeglądarka nie obsługuje GPS.');
      return;
    }
    setIsCourierAvailable((current) => !current);
    if (isCourierAvailable) {
      void clearCourierPresence(firebaseUser.uid);
      showToast('Wyłączono widoczność dostępności kuriera.');
    } else {
      showToast('Włączono udostępnianie przybliżonej lokalizacji na czas dostępności.');
    }
  };

  const handleToggleLiveGps = () => {
    if (!navigator.geolocation) {
      showToast('Twoja przeglądarka nie obsługuje geolokalizacji GPS.');
      return;
    }
    setIsLiveGps((prev) => {
      const next = !prev;
      showToast(
        next
          ? 'Włączono geolokalizację w czasie rzeczywistym (GPS LIVE).'
          : 'Wyłączono śledzenie GPS LIVE.'
      );
      return next;
    });
  };

  const handleWalletTopUp = async (amountPln: number) => {
    try {
      const res = await fetch('/api/wallet/topup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountKey: quotaAccountKey, amountPln }),
      });
      if (!res.ok) throw new Error('topup failed');
      setWallet((await res.json()) as SubAccountWallet);
      showToast(`Zasilono subkonto MTC kwotą +${amountPln} zł.`);
    } catch {
      showToast('Nie udało się zasilić subkonta MTC.');
    }
  };

  const handleSaveWalletPreferences = async (payload: {
    bankName?: string;
    ibanLast4?: string;
    payoutMode?: PayoutMode;
    creatorSupportPreset?: CreatorSupportPreset;
    customSupportPln?: number;
  }) => {
    try {
      const res = await fetch('/api/wallet/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountKey: quotaAccountKey, ...payload }),
      });
      if (!res.ok) throw new Error('prefs failed');
      setWallet((await res.json()) as SubAccountWallet);
      showToast('Zapisano ustawienia subkonta MTC.');
    } catch {
      showToast('Nie udało się zapisać ustawień subkonta.');
    }
  };

  const handleTriggerWalletPayout = async (mode: PayoutMode) => {
    try {
      const res = await fetch('/api/wallet/payout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountKey: quotaAccountKey, mode }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast((data as { error?: string }).error || 'Brak środków do wypłaty.');
        return;
      }
      setWallet(data as SubAccountWallet);
      showToast(
        mode === 'WEEKLY'
          ? 'Wykonano zbiorcze rozliczenie tygodniowe na powiązany rachunek.'
          : 'Zlecono przelew ekspresowy na powiązany rachunek.'
      );
    } catch {
      showToast('Nie udało się zlecić wypłaty.');
    }
  };

  const handleSettleJobExpress = async (payload: {
    jobId: string;
    jobTitle: string;
    agreedAmountPln: number;
    settlementMode: SettlementMode;
    creatorTipPln: number;
    includeLimitFee: boolean;
    role: 'EMPLOYER' | 'WORKER';
  }) => {
    try {
      const res = await fetch('/api/wallet/settle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountKey: quotaAccountKey,
          payerLabel: activeUserDisplayName,
          ...payload,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        wallet?: SubAccountWallet;
        ledger?: MtcOsLedgerSnapshot;
        payoutTriggered?: boolean;
      };
      if (!res.ok) {
        showToast(data.error || 'Nie udało się rozliczyć zlecenia.');
        return;
      }
      if (data.wallet) setWallet(data.wallet);
      if (data.ledger) setMtcosLedger(data.ledger);
      showToast(
        payload.settlementMode === 'DIRECT'
          ? `Zapisano rozliczenie bezpośrednie (${payload.agreedAmountPln} zł).`
          : data.payoutTriggered
            ? `Wypłacono ekspresowo ${payload.agreedAmountPln} zł i zapisano w MTC OS!`
            : `Rozliczono ${payload.agreedAmountPln} zł przez subkonto MTC!`
      );
    } catch {
      showToast('Błąd połączenia z bramką rozliczeń MTC.');
    }
  };

  const handleCheckInJob = (jobId: string) => {
    const nowIso = new Date().toISOString();
    setJobs((prev) =>
      prev.map((j) =>
        j.id === jobId
          ? {
              ...j,
              status: j.status === 'OPEN' ? 'ACCEPTED' : j.status,
              workSchedule: {
                dateLabel: j.workSchedule?.dateLabel || 'Dziś',
                startTime: j.workSchedule?.startTime || '08:00',
                endTime: j.workSchedule?.endTime || '16:00',
                hoursCount: j.workSchedule?.hoursCount || 8,
                shiftMode: j.workSchedule?.shiftMode || 'DAY',
                checkedInAt: nowIso,
                checkedOutAt: undefined,
              },
            }
          : j
      )
    );
    showToast('Rozpoczęto zmianę w harmonogramie czasu pracy.');
  };

  const handleCheckOutJob = (jobId: string) => {
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    setJobs((prev) =>
      prev.map((j) => {
        if (j.id !== jobId) return j;
        const startMs = j.workSchedule?.checkedInAt ? Date.parse(j.workSchedule.checkedInAt) : nowMs - 60000;
        const mins = Math.max(1, Math.round((nowMs - startMs) / 60000));
        return {
          ...j,
          workSchedule: {
            dateLabel: j.workSchedule?.dateLabel || 'Dziś',
            startTime: j.workSchedule?.startTime || '08:00',
            endTime: j.workSchedule?.endTime || '16:00',
            hoursCount: j.workSchedule?.hoursCount || 8,
            shiftMode: j.workSchedule?.shiftMode || 'DAY',
            checkedInAt: j.workSchedule?.checkedInAt,
            checkedOutAt: nowIso,
            actualMinutesWorked: mins,
          },
        };
      })
    );
    showToast('Zakończono zmianę! Możesz teraz rozliczyć zlecenie ekspresowo.');
  };

  const handlePurchaseListingPackage = async (pkgId: ListingPackageId, currency: 'PLN' | 'EUR') => {
    try {
      const res = await fetch('/api/mtcos/quota/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountKey: quotaAccountKey,
          packageId: pkgId,
          currency,
          payerLabel: activeUserDisplayName,
        }),
      });
      if (!res.ok) throw new Error('Błąd aktywacji pakietu');
      const data = (await res.json()) as {
        quota: PostingQuotaState;
        ledger: MtcOsLedgerSnapshot;
      };
      setPostingQuota(data.quota);
      setMtcosLedger(data.ledger);
      showToast(
        pkgId === 'PRO_UNLIMITED'
          ? 'Aktywowano pakiet PRO Bez Limitu na 30 dni (zapisano w bramce MTC OS).'
          : `Dodano kredyty ogłoszeniowe z pakietu ${pkgId} (zapisano w bramce MTC OS).`
      );
    } catch {
      showToast('Nie udało się aktywować pakietu ogłoszeń.');
    }
  };

  const handleUpdateGlobalFreeLimit = async (limit: number) => {
    try {
      const res = await fetch('/api/mtcos/quota/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ freeMonthlyLimit: limit }),
      });
      if (res.ok) {
        const qRes = await fetch(`/api/mtcos/quota?accountKey=${encodeURIComponent(quotaAccountKey)}`);
        if (qRes.ok) {
          setPostingQuota((await qRes.json()) as PostingQuotaState);
        }
        showToast(`Zaktualizowano globalny darmowy limit: ${limit} ogłoszeń / mies.`);
      }
    } catch {
      showToast('Nie udało się zaktualizować globalnego limitu.');
    }
  };

  const handleToggleVerifyMonth = async (
    monthKey: string,
    nextStatus: 'DO_WERYFIKACJI' | 'ZWERYFIKOWANE'
  ) => {
    try {
      const res = await fetch('/api/mtcos/ledger/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          monthKey,
          status: nextStatus,
          verifiedBy: firebaseUser?.email || userProfile?.displayName || 'Administrator',
        }),
      });
      if (res.ok) {
        const snap = (await res.json()) as MtcOsLedgerSnapshot;
        setMtcosLedger(snap);
        showToast(`Zaktualizowano status miesiąca ${monthKey}: ${nextStatus}.`);
      }
    } catch {
      showToast('Nie udało się zmienić statusu weryfikacji.');
    }
  };

  const handleToggleFbAutoPublish = () => {
    setFbAutoPublishEnabled((prev) => !prev);
  };

  const handleToggleFbTarget = (targetId: string) => {
    setFbTargets((prev) =>
      prev.map((t) => (t.id === targetId ? { ...t, enabled: !t.enabled } : t))
    );
  };

  const handleAddFbGroupTarget = (payload: { name: string; url: string }) => {
    const newTarget: FacebookAutoPublishTarget = {
      id: `custom-fb-group-${Date.now()}`,
      name: payload.name,
      kind: 'GROUP',
      url: payload.url,
      enabled: true,
    };
    setFbTargets((prev) => [...prev, newTarget]);
    showToast(`Dodano grupę FB do auto-publikacji: ${payload.name}`);
  };

  const handleRemoveFbTarget = (targetId: string) => {
    setFbTargets((prev) => prev.filter((t) => t.id !== targetId));
  };

  const publishJobToFacebookAsync = async (job: JobItem) => {
    if (!fbAutoPublishEnabled) return;
    const enabledTargets = fbTargets.filter((t) => t.enabled);
    if (enabledTargets.length === 0) return;
    try {
      const res = await fetch('/api/facebook/auto-publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: job.id,
          jobTitle: job.title,
          city: job.city,
          priceLabel: job.priceLabel,
          whenLabel: job.whenLabel,
          tag: job.tag,
          moduleType: job.moduleType,
          appUrl: typeof window !== 'undefined' ? window.location.origin : 'https://mtcwork.pl',
          targets: enabledTargets,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { post?: FacebookPublishedPost };
        if (data.post) {
          setFbPublishedPosts((prev) => [data.post!, ...prev]);
        }
      }
    } catch {
      // Non-fatal network error
    }
  };

  const activeUserDisplayName = userProfile?.displayName || CURRENT_USER_NAME;

  const pushRoleNotification = (payload: {
    targetRole: AnnouncementModule | 'ALL';
    type: JobNotificationItem['type'];
    title: string;
    body: string;
    jobId?: string;
    city?: string;
    recipientUid?: string;
  }) => {
    const created: JobNotificationItem = {
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      authorUid: firebaseUser?.uid,
      recipientUid: payload.recipientUid || 'ALL',
      targetRole: payload.targetRole,
      type: payload.type,
      title: payload.title,
      body: payload.body,
      jobId: payload.jobId,
      city: payload.city,
      isRead: false,
      createdAt: formatNowTime(),
    };
    setNotifications((prev) => [created, ...prev]);
    if (firebaseUser?.emailVerified) {
      void createNotificationInFirestore(created, firebaseUser.uid);
    }
  };

  const handleSocialLogin = async (providerKey: SocialAuthProviderId) => {
    setAuthError(null);
    setAuthNotice(null);
    setIsLoadingProvider(providerKey);
    try {
      const signedInUser = await signInWithSocialProvider(providerKey);
      const profile = await loadOrCreateUserProfile(signedInUser, loginRolePreference);
      const updatedProfile: UserProfileDoc =
        profile.activeRole !== loginRolePreference
          ? await saveUserProfile({ ...profile, activeRole: loginRolePreference })
          : profile;
      setUserProfile(updatedProfile);
      setActiveModule(updatedProfile.activeRole);
      setShowAuthModal(false);
      setShowLandingGate(false);

      if (isAdminEmail(updatedProfile.email)) {
        setBottomTab('MTC_OS');
        showToast(
          `Witaj Administratorze (${updatedProfile.email})! Odblokowano Centralę MTC OS i bilans.`
        );
      } else {
        showToast(
          `Zalogowano jako ${updatedProfile.displayName} (${
            updatedProfile.activeRole === 'DAM_PRACE' ? 'Dam pracę' : 'Szukam pracy / zlecenia'
          }).`
        );
      }
    } catch (err) {
      setAuthError(formatAuthErrorPolish(err, providerKey));
    } finally {
      setIsLoadingProvider(null);
    }
  };

  const handleEmailLogin = async (email: string, password: string) => {
    setAuthError(null);
    setAuthNotice(null);
    if (!email.trim() || !password) {
      setAuthError('Wpisz adres e-mail i hasło.');
      return;
    }
    setIsEmailLoading(true);
    try {
      const signedInUser = await signInWithEmailPassword(email, password);
      const profile = await loadOrCreateUserProfile(signedInUser, loginRolePreference);
      setUserProfile(profile);
      setActiveModule(profile.activeRole);
      setShowAuthModal(false);
      setShowLandingGate(false);
      if (isAdminEmail(profile.email)) {
        setBottomTab('MTC_OS');
        showToast(
          `Witaj Administratorze (${profile.email})! Odblokowano Centralę MTC OS i bilans.`
        );
      } else {
        showToast(`Zalogowano jako ${profile.displayName}.`);
      }
    } catch (err) {
      setAuthError(formatEmailAuthErrorPolish(err));
    } finally {
      setIsEmailLoading(false);
    }
  };

  const handleEmailRegister = async (
    email: string,
    password: string,
    displayName: string
  ) => {
    setAuthError(null);
    setAuthNotice(null);
    setIsEmailLoading(true);
    try {
      const createdUser = await registerWithEmailPassword(email, password, displayName);
      const profile = await loadOrCreateUserProfile(createdUser, loginRolePreference);
      setUserProfile(profile);
      setActiveModule(profile.activeRole);
      setShowAuthModal(false);
      setShowLandingGate(false);
      showToast(
        `Dziękujemy za założenie konta (${profile.displayName})! Wysłano link weryfikacyjny na e-mail. ${MTC_THANK_YOU}`
      );
    } catch (err) {
      setAuthError(formatEmailAuthErrorPolish(err));
    } finally {
      setIsEmailLoading(false);
    }
  };

  const handlePasswordReset = async (email: string) => {
    setAuthError(null);
    setAuthNotice(null);
    if (!email.trim()) {
      setAuthError('Wpisz najpierw adres e-mail, aby zresetować hasło.');
      return;
    }
    try {
      await sendPasswordReset(email);
      setAuthNotice('Link do resetu hasła został wysłany na podany e-mail.');
    } catch (err) {
      setAuthError(formatEmailAuthErrorPolish(err));
    }
  };

  const handleSignOut = async () => {
    await signOutAccount();
    setUserProfile(null);
    if (bottomTab === 'MTC_OS') setBottomTab('MAP_JOBS');
    showToast('Wylogowano z konta MTC WORK & CREW.');
  };

  const handleSaveUserProfile = async (updated: UserProfileDoc) => {
    if (!firebaseUser) return;
    const saved = await saveUserProfile(updated);
    setUserProfile(saved);
    setActiveModule(saved.activeRole);
    showToast(
      `Zapisano profil (${
        saved.activeRole === 'DAM_PRACE' ? 'Dam pracę' : 'Szukam pracy / zlecenia'
      }).`
    );
  };

  const handlePublishWorkerCardFromProfile = (profile: UserProfileDoc) => {
    const rate = Math.max(1, Math.round(profile.szukamPracy.hourlyRatePln || 50));
    const created: JobItem = {
      id: `w_${Date.now()}`,
      ownerUid: profile.uid,
      moduleType: 'SZUKAM_ZAJECIA',
      title: profile.szukamPracy.headline || 'Pomoc lokalna i drobne prace',
      city: profile.city || 'Olkusz',
      distanceKm: 1.0,
      tag: `Czas wolny • ${profile.szukamPracy.availability || 'Elastycznie'}`,
      whenLabel: profile.szukamPracy.availability || 'Czas wolny',
      priceLabel: `${rate} zł/h`,
      baseAmountPln: rate,
      blikSupportText: 'BLIK / SMS',
      status: 'OPEN',
      autoDeleteOnComplete: true,
      isUserPosted: true,
      counterpartyName: profile.displayName,
      counterpartyRole: 'Wykonawca',
      pinX: '54%',
      pinY: '42%',
      pinBadge: `${profile.displayName.split(' ')[0]} (${profile.city || 'Olkusz'}): ${rate} zł/h`,
      pinColor: 'emerald',
      lat: 50.2812,
      lng: 19.5597,
    };

    setJobs((prev) => [created, ...prev]);
    ensureThreadExists(created);
    if (firebaseUser?.emailVerified) {
      void createJobInFirestore(created, firebaseUser.uid);
    }
    void publishJobToFacebookAsync(created);
    pushRoleNotification({
      targetRole: 'DAM_PRACE',
      type: 'NEW_JOB',
      title: `Nowy wykonawca w czasie wolnym: ${profile.city}`,
      body: `${profile.displayName} (${rate} zł/h): ${created.title}`,
      jobId: created.id,
      city: created.city,
    });
    setActiveModule('SZUKAM_ZAJECIA');
    setBottomTab('MAP_JOBS');
    showToast('Twoja wizytówka wykonawcy została opublikowana na mapie!');
  };

  const getRatingSummary = (targetName: string) => {
    const matched = reviews.filter((r) => r.targetName === targetName);
    if (matched.length === 0) {
      return { avg: '5.0', count: 0 };
    }
    const avgVal = matched.reduce((sum, r) => sum + r.rating, 0) / matched.length;
    return { avg: avgVal.toFixed(1), count: matched.length };
  };

  const myDualRating = useMemo(
    () =>
      computeDualRatingSummary(reviews, [activeUserDisplayName, CURRENT_USER_NAME]),
    [reviews, activeUserDisplayName]
  );

  const myProfileRating = useMemo(() => {
    return {
      avg: myDualRating.overall.count > 0 ? myDualRating.overall.avgLabel : '5.0',
      count: myDualRating.overall.count,
      list: myDualRating.list,
    };
  }, [myDualRating]);

  const handleCopyBlik = async () => {
    try {
      await navigator.clipboard.writeText(CREATOR_INFO.blikPhone.replace(/\s+/g, ''));
      setCopiedBlik(true);
      showToast(`Skopiowano numer BLIK: ${CREATOR_INFO.blikPhone}`);
      setTimeout(() => setCopiedBlik(false), 2000);
    } catch {
      showToast(`Numer BLIK na telefon: ${CREATOR_INFO.blikPhone}`);
    }
  };

  const handleConfirmPayment = (payload: {
    method: PaymentMethodType;
    providerLabel: string;
    amountPln: number;
    status: 'CONFIRMED' | 'PENDING_SMS';
    job?: JobItem | null;
  }) => {
    const created: PaymentEventItem = {
      id: `pay_${Date.now()}`,
      uid: firebaseUser?.uid,
      payerName: activeUserDisplayName,
      method: payload.method,
      providerLabel: payload.providerLabel,
      amountPln: payload.amountPln,
      jobId: payload.job?.id,
      jobTitle: payload.job?.title,
      status: payload.status,
      createdAt: formatNowTime(),
    };
    setPayments((prev) => [created, ...prev]);
    if (firebaseUser?.emailVerified) {
      void createPaymentEventInFirestore(created, firebaseUser.uid);
    }
    // Mirror payment event into unified non-custodial MTC OS ledger
    void fetch('/api/mtcos/ledger/entry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        appId: 'MTC_WORK',
        planId: payload.method === 'SMS_PREMIUM' ? 'SMS_SUPPORT' : 'CREATOR_SUPPORT',
        paymentMethod: payload.method,
        amountPln: payload.amountPln,
        currency: 'PLN',
        amountOriginal: payload.amountPln,
        payerLabel: activeUserDisplayName,
        status: payload.status === 'CONFIRMED' ? 'RECORDED' : 'PENDING_VERIFICATION',
        note: payload.job?.title || payload.providerLabel,
      }),
    })
      .then((res) => (res.ok ? (res.json() as Promise<MtcOsLedgerSnapshot>) : null))
      .then((snap) => {
        if (snap && Array.isArray(snap.statements)) setMtcosLedger(snap);
      })
      .catch(() => {
        // Non-fatal offline sync
      });
    setAgents((prev) =>
      prev.map((a) =>
        a.scope === 'PLATNOSCI' ? { ...a, tasksHandled: a.tasksHandled + 1 } : a
      )
    );
    showToast(
      `Zaksięgowano ${payload.providerLabel}: ${payload.amountPln} zł${
        payload.job ? ` (${payload.job.title})` : ''
      }.`
    );
  };

  const handleCenterLocal = () => {
    setSelectedPinJobId(null);
    setSearchQuery('');
    setVoivodeshipFilter('ALL');
    setCategoryChip('ALL');
    setShiftFilter('ALL');
    setMinRateFilter('');
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setRecenterTrigger((n) => n + 1);
          showToast('Wycentrowano mapę według Twojej lokalizacji GPS.');
        },
        () => {
          setUserLocation(null);
          setRecenterTrigger((n) => n + 1);
          showToast('Wycentrowano lokalnie: Olkusz.');
        }
      );
    } else {
      setRecenterTrigger((n) => n + 1);
      showToast('Wycentrowano lokalnie: Olkusz.');
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setVoivodeshipFilter('ALL');
    setCategoryChip('ALL');
    setShiftFilter('ALL');
    setMinRateFilter('');
    setSelectedPinJobId(null);
  };

  const handleToggleSmsPremium = () => {
    setSmsPremiumEnabled((prev) => {
      const next = !prev;
      setAdminQuickLog(
        next
          ? 'Włączono SMS Premium — kafelki i przyciski SMS są widoczne w aplikacji.'
          : 'Wyłączono SMS Premium — kafelki i przyciski SMS zniknęły z aplikacji.'
      );
      showToast(
        next
          ? 'Moduł SMS Premium włączony i widoczny w aplikacji.'
          : 'Moduł SMS Premium wyłączony i ukryty w aplikacji.'
      );
      return next;
    });
  };

  const handleSaveSecondAddress = (addr: string) => {
    setSecondAddress(addr);
    setAdminAddrDraft(addr);
    try {
      if (addr) {
        localStorage.setItem(STORAGE_KEYS.SECOND_ADDRESS, addr);
      } else {
        localStorage.removeItem(STORAGE_KEYS.SECOND_ADDRESS);
      }
    } catch {
      // Ignore
    }
    setAdminQuickLog(addr ? `Zapisano drugi adres: ${addr}` : 'Usunięto drugi adres.');
    showToast(addr ? `Zapisano 2. adres: ${addr}` : 'Usunięto dodatkowy 2. adres.');
  };

  const handleRunOfferAgent = () => {
    const samples = [
      {
        title: 'Pomoc przy montażu i rozładunku — Olkusz',
        city: 'Olkusz',
        voivodeship: 'małopolskie' as const,
        tag: 'Pomocnik / Fizyczne • Na 1 dzień',
        whenLabel: 'Dziś 15:00-22:00',
        amount: 190,
        lat: 50.2818,
        lng: 19.5665,
      },
      {
        title: 'Serwisant / Monter bram na 1 dzień — Bukowno',
        city: 'Bukowno',
        voivodeship: 'małopolskie' as const,
        tag: 'Monter / Serwisant • Na 1 dzień',
        whenLabel: 'Jutro 08:00-16:00',
        amount: 240,
        lat: 50.267,
        lng: 19.459,
      },
      {
        title: 'Zmiana nocna magazyn (1 noc) — Dąbrowa Górnicza',
        city: 'Dąbrowa Górnicza',
        voivodeship: 'śląskie' as const,
        tag: 'Pomocnik / Fizyczne • 1 noc',
        whenLabel: 'Dziś 21:00-05:00',
        amount: 250,
        lat: 50.3217,
        lng: 19.1949,
      },
    ];
    const pick = samples[Math.floor(Math.random() * samples.length)];
    const created: JobItem = {
      id: `agent_${Date.now()}`,
      moduleType: 'DAM_PRACE',
      title: pick.title,
      city: pick.city,
      voivodeship: pick.voivodeship,
      distanceKm: pick.voivodeship === 'małopolskie' ? 3.2 : 24.5,
      tag: pick.tag,
      whenLabel: pick.whenLabel,
      priceLabel: `${pick.amount} ZŁ`,
      baseAmountPln: pick.amount,
      blikSupportText: 'Datek BLIK',
      status: 'OPEN',
      autoDeleteOnComplete: true,
      counterpartyName: 'Agent ofert MTC',
      counterpartyRole: 'Zleceniodawca',
      pinX: '54%',
      pinY: '40%',
      pinBadge: `${pick.city}: ${pick.amount} zł`,
      pinColor: 'amber',
      lat: pick.lat,
      lng: pick.lng,
    };
    setJobs((prev) => [created, ...prev]);
    ensureThreadExists(created);
    setAgents((prev) =>
      prev.map((a) =>
        a.scope === 'DAM_PRACE' ? { ...a, tasksHandled: a.tasksHandled + 1 } : a
      )
    );
    pushRoleNotification({
      targetRole: 'SZUKAM_ZAJECIA',
      type: 'NEW_JOB',
      title: `🤖 Agent ofert: ${pick.city} (${pick.amount} zł)`,
      body: `${pick.title} • ${pick.whenLabel}`,
      jobId: created.id,
      city: pick.city,
    });
    setActiveModule('DAM_PRACE');
    setBottomTab('MAP_JOBS');
    showToast(`Agent ofert dodał nowe zlecenie: ${pick.title}`);
  };

  const handleRunPromoAgent = () => {
    setAgents((prev) =>
      prev.map((a) =>
        a.scope === 'POWIADOMIENIA' ? { ...a, tasksHandled: a.tasksHandled + 1 } : a
      )
    );
    pushRoleNotification({
      targetRole: 'ALL',
      type: 'SYSTEM',
      title: 'Kampania lokalna MTC WORK uruchomiona',
      body: 'Agent promocji wypromował aktywne zlecenia 1 dzień / 1 noc w powiecie olkuskim i na Śląsku.',
      city: 'Olkusz / Śląsk',
    });
    showToast('Agent promocji rozesłał lokalne powiadomienia o aktywnych zleceniach!');
  };

  const ensureThreadExists = (job: JobItem): ChatThread => {
    if (chatsByJobId[job.id]) return chatsByJobId[job.id];
    const created = createInitialThreadForJob(job);
    setChatsByJobId((prev) => ({ ...prev, [job.id]: created }));
    return created;
  };

  const handleAcceptJob = (jobId: string) => {
    const target = jobs.find((j) => j.id === jobId);
    if (!target || target.status === 'FROZEN') return;
    const updatedJob: JobItem = {
      ...target,
      status: 'ACCEPTED',
      assigneeUid: firebaseUser?.uid || target.assigneeUid,
    };
    setJobs((prev) => prev.map((j) => (j.id === jobId ? updatedJob : j)));
    ensureThreadExists(updatedJob);
    if (target.ownerUid && firebaseUser?.emailVerified && firebaseUser.uid !== target.ownerUid) {
      void updateJobInFirestore(jobId, {
        status: 'ACCEPTED',
        assigneeUid: firebaseUser.uid,
      });
    }
    pushRoleNotification({
      targetRole: target.moduleType === 'DAM_PRACE' ? 'DAM_PRACE' : 'SZUKAM_ZAJECIA',
      type: 'JOB_ACCEPTED',
      title: `Przyjęto ogłoszenie: ${target.title}`,
      body: `${activeUserDisplayName} zgłosił się do realizacji (${target.priceLabel}). Otwórz czat i ustal szczegóły.`,
      jobId: target.id,
      city: target.city,
    });
    setContactModalJob(updatedJob);
    setContactModalNotice(
      `Zgłoszono aplikację: ${target.title}. ${MTC_THANK_YOU}`
    );
    showToast(
      target.moduleType === 'SZUKAM_ZAJECIA'
        ? `Nawiązano kontakt z ${target.counterpartyName}! Możesz teraz zadzwonić lub otworzyć czat.`
        : 'Zlecenie przyjęte! Skontaktuj się telefonicznie lub przez czat.'
    );
  };

  const handleFreezeToggleJob = (jobId: string) => {
    const target = jobs.find((j) => j.id === jobId);
    if (!target) return;
    const nextStatus = target.status === 'FROZEN' ? 'OPEN' : 'FROZEN';
    const nextReason = nextStatus === 'FROZEN' ? 'Zamrożone przez użytkownika / MTC OS' : '';

    setJobs((prev) =>
      prev.map((j) =>
        j.id === jobId ? { ...j, status: nextStatus, frozenReason: nextReason } : j
      )
    );
    if (target.ownerUid && firebaseUser?.emailVerified) {
      void updateJobInFirestore(jobId, {
        status: nextStatus,
        frozenReason: nextReason,
      });
    }
    pushRoleNotification({
      targetRole: target.moduleType,
      type: 'JOB_FROZEN',
      title:
        nextStatus === 'FROZEN'
          ? `Ogłoszenie zamrożone: ${target.title}`
          : `Ogłoszenie odmrożone: ${target.title}`,
      body:
        nextStatus === 'FROZEN'
          ? 'Nabór do tego ogłoszenia został czasowo wstrzymany (zamrożony).'
          : 'Ogłoszenie wróciło na aktywną tablicę i mapę.',
      jobId: target.id,
      city: target.city,
    });
    showToast(
      nextStatus === 'FROZEN'
        ? `Ogłoszenie „${target.title}” zostało zamrożone.`
        : `Ogłoszenie „${target.title}” jest znów aktywne.`
    );
  };

  const handleDeleteJobNow = (jobId: string) => {
    const target = jobs.find((j) => j.id === jobId);
    setJobs((prev) => prev.filter((j) => j.id !== jobId));
    setNotifications((prev) => prev.filter((n) => n.jobId !== jobId));
    if (selectedPinJobId === jobId) setSelectedPinJobId(null);
    if (activeChatJobId === jobId) setActiveChatJobId(null);
    if (target?.ownerUid && firebaseUser?.emailVerified) {
      void deleteJobInFirestore(jobId);
    }
    showToast('Ogłoszenie zostało usunięte, a powiadomienia zatrzymane.');
  };

  const handleMarkCompleted = (jobId: string, immediateAutoDelete = false) => {
    const target = jobs.find((j) => j.id === jobId);
    if (!target) return;

    const finalAmount = target.finalizedAmountPln ?? target.baseAmountPln;
    const shouldAutoDelete = immediateAutoDelete || (autoDeletePolicy && target.autoDeleteOnComplete !== false);

    const completionEntry: JobCompletionRecord = {
      id: `cmp_${Date.now()}`,
      jobId: target.id,
      jobTitle: target.title,
      moduleType: target.moduleType,
      amountPln: finalAmount,
      city: target.city,
      counterpartyName: target.counterpartyName,
      completedByUid: firebaseUser?.uid,
      autoDeleted: shouldAutoDelete,
      createdAt: formatNowTime(),
    };
    setCompletions((prev) => [completionEntry, ...prev]);

    if (firebaseUser?.emailVerified) {
      void createJobCompletionInFirestore(completionEntry, firebaseUser.uid);
    }

    setAgents((prev) =>
      prev.map((a) =>
        a.scope === 'MODERACJA' ? { ...a, tasksHandled: a.tasksHandled + 1 } : a
      )
    );

    if (shouldAutoDelete) {
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      setNotifications((prev) => prev.filter((n) => n.jobId !== jobId));
      if (selectedPinJobId === jobId) setSelectedPinJobId(null);
      if (activeChatJobId === jobId) setActiveChatJobId(null);
      if (target.ownerUid && firebaseUser?.emailVerified) {
        void deleteJobInFirestore(jobId);
      }
      showToast('Zatwierdzono zakończenie i usunięto ogłoszenie! Wystaw teraz ocenę.');
    } else {
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, status: 'COMPLETED' } : j))
      );
      if (target.ownerUid && firebaseUser?.emailVerified) {
        void updateJobInFirestore(jobId, { status: 'COMPLETED' });
      }
      showToast('Zlecenie zakończone! Możesz teraz wystawić ocenę i opinię.');
    }

    // Prompt user immediately to leave a star rating & comment after completing the job
    setReviewJob({ ...target, status: 'COMPLETED' });
  };

  const handleOpenChat = (job: JobItem) => {
    ensureThreadExists(job);
    setActiveChatJobId(job.id);
  };

  const handleSelectAbroadOffer = (offer: NormalizedAbroadOffer) => {
    const numMatch = offer.salary_raw.match(/\d+/);
    const baseNum = numMatch ? Number(numMatch[0]) : 20;
    const abroadJob: JobItem = {
      id: offer.id,
      moduleType: 'DAM_PRACE',
      title: offer.title,
      city: `${offer.location} (${offer.country_code})`,
      distanceKm: 0,
      tag: `${offer.source_label} • ${offer.country_code}`,
      whenLabel: 'Oferta zagraniczna',
      priceLabel: `${offer.salary_raw} (${offer.currency})`,
      baseAmountPln: baseNum,
      blikSupportText: 'Datek BLIK',
      status: 'ACCEPTED',
      counterpartyName: `${offer.source_label} (${offer.country_code})`,
      counterpartyRole: 'Zleceniodawca',
      pinX: '50%',
      pinY: '50%',
      pinBadge: `${offer.country_code}: ${offer.currency}`,
      pinColor: 'blue',
      lat: 50.2812,
      lng: 19.5597,
    };
    setAdHocChatJob(abroadJob);
    ensureThreadExists(abroadJob);
    setActiveChatJobId(abroadJob.id);
  };

  const syncThreadToBackend = async (thread: ChatThread) => {
    try {
      await fetch(`/api/chat/${encodeURIComponent(thread.jobId)}/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ thread }),
      });
    } catch {
      // Non-fatal offline fallback
    }
  };

  // Real-time chat subscription (Express SSE + Firestore onSnapshot)
  useEffect(() => {
    if (!activeChatJobId) return;
    const jobId = activeChatJobId;
    const currentJob =
      jobs.find((j) => j.id === jobId) ||
      (adHocChatJob?.id === jobId ? adHocChatJob : undefined);

    const mergeIncomingThread = (incoming: Partial<ChatThread>) => {
      setChatsByJobId((prev) => {
        const base =
          prev[jobId] ||
          (currentJob
            ? createInitialThreadForJob(currentJob)
            : {
                jobId,
                negotiationStatus: 'NEGOTIATING' as const,
                messages: [],
              });

        const msgMap = new Map<string, ChatMessage>();
        base.messages.forEach((m) => msgMap.set(m.id, m));
        (incoming.messages || []).forEach((m) => {
          const existing = msgMap.get(m.id);
          if (existing && firebaseUser?.uid && m.senderUid === firebaseUser.uid) {
            msgMap.set(m.id, { ...m, sender: 'ME' });
          } else {
            msgMap.set(m.id, m);
          }
        });

        return {
          ...prev,
          [jobId]: {
            ...base,
            negotiationStatus: incoming.negotiationStatus ?? base.negotiationStatus,
            agreedAmountPln: incoming.agreedAmountPln ?? base.agreedAmountPln,
            timingStatus: incoming.timingStatus ?? base.timingStatus,
            agreedTimingLabel: incoming.agreedTimingLabel ?? base.agreedTimingLabel,
            messages: Array.from(msgMap.values()),
          },
        };
      });
    };

    const eventSource = new EventSource(`/api/chat/${encodeURIComponent(jobId)}/stream`);
    eventSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as ChatThread;
        if (parsed && parsed.jobId === jobId) {
          mergeIncomingThread(parsed);
        }
      } catch {
        // Ignore malformed SSE payload
      }
    };

    let unsubFirestore: (() => void) | undefined;
    if (firebaseUser?.emailVerified) {
      if (currentJob) {
        void ensureJobChatMetaInFirestore(currentJob, firebaseUser.uid);
      }
      unsubFirestore = subscribeToJobChatInFirestore(jobId, firebaseUser.uid, (partial) => {
        mergeIncomingThread(partial);
      });
    }

    return () => {
      eventSource.close();
      unsubFirestore?.();
    };
  }, [activeChatJobId, firebaseUser?.uid, firebaseUser?.emailVerified]);

  const handleSendMessage = (
    jobId: string,
    payload: {
      text?: string;
      imageUrl?: string;
      imageCaption?: string;
      proposalAmountPln?: number;
      proposalNote?: string;
      timingLabel?: string;
      timingNote?: string;
    }
  ) => {
    const job =
      jobs.find((j) => j.id === jobId) ||
      (adHocChatJob?.id === jobId ? adHocChatJob : undefined);
    if (!job) return;

    const msgId = `msg-${Date.now()}`;
    const time = formatNowTime();

    const newMsg: ChatMessage = payload.proposalAmountPln
      ? {
          id: msgId,
          sender: 'ME',
          senderName: activeUserDisplayName,
          senderUid: firebaseUser?.uid,
          proposal: {
            amountPln: payload.proposalAmountPln,
            note: payload.proposalNote,
            status: 'PENDING',
          },
          timestamp: time,
        }
      : payload.timingLabel
        ? {
            id: msgId,
            sender: 'ME',
            senderName: activeUserDisplayName,
            senderUid: firebaseUser?.uid,
            timingProposal: {
              timingLabel: payload.timingLabel,
              note: payload.timingNote,
              status: 'PENDING',
            },
            timestamp: time,
          }
        : {
            id: msgId,
            sender: 'ME',
            senderName: activeUserDisplayName,
            senderUid: firebaseUser?.uid,
            text: payload.text,
            imageUrl: payload.imageUrl,
            imageCaption: payload.imageCaption,
            timestamp: time,
          };

    let nextThreadSnapshot: ChatThread | null = null;
    setChatsByJobId((prev) => {
      const thread = prev[jobId] || createInitialThreadForJob(job);
      const updatedMessages = thread.messages.map((m) => {
        if (payload.proposalAmountPln && m.proposal && m.proposal.status === 'PENDING') {
          return { ...m, proposal: { ...m.proposal, status: 'COUNTERED' as const } };
        }
        if (payload.timingLabel && m.timingProposal && m.timingProposal.status === 'PENDING') {
          return { ...m, timingProposal: { ...m.timingProposal, status: 'COUNTERED' as const } };
        }
        return m;
      });

      const nextThread: ChatThread = {
        ...thread,
        messages: [...updatedMessages, newMsg],
      };
      nextThreadSnapshot = nextThread;
      return {
        ...prev,
        [jobId]: nextThread,
      };
    });

    if (nextThreadSnapshot) {
      void syncThreadToBackend(nextThreadSnapshot);
    }
    if (firebaseUser?.emailVerified) {
      void sendChatMessageInFirestore(job, newMsg, firebaseUser.uid);
    }

    const shouldSimulatePartner =
      !job.ownerUid || !firebaseUser?.emailVerified || job.ownerUid === firebaseUser.uid;
    if (!shouldSimulatePartner) return;

    if (payload.proposalAmountPln) {
      const proposed = payload.proposalAmountPln;
      const base = job.baseAmountPln;
      setTimeout(() => {
        let replySnapshot: ChatThread | null = null;
        setChatsByJobId((prev) => {
          const thread = prev[jobId];
          if (!thread) return prev;

          if (proposed <= Math.round(base * 1.2)) {
            const acceptedMessages = thread.messages.map((m) =>
              m.id === msgId && m.proposal
                ? { ...m, proposal: { ...m.proposal, status: 'ACCEPTED' as const } }
                : m
            );
            replySnapshot = {
              ...thread,
              negotiationStatus: 'FINALIZED',
              agreedAmountPln: proposed,
              messages: [
                ...acceptedMessages,
                {
                  id: `partner-acc-${Date.now()}`,
                  sender: 'PARTNER',
                  senderName: job.counterpartyName,
                  text: `Zgoda! Akceptuję stawkę ${proposed} zł. Widzimy się na miejscu.`,
                  timestamp: formatNowTime(),
                },
              ],
            };
            return { ...prev, [jobId]: replySnapshot };
          } else {
            const counter = Math.round((proposed + base) / 2);
            const counteredMessages = thread.messages.map((m) =>
              m.id === msgId && m.proposal
                ? { ...m, proposal: { ...m.proposal, status: 'COUNTERED' as const } }
                : m
            );
            replySnapshot = {
              ...thread,
              messages: [
                ...counteredMessages,
                {
                  id: `partner-cnt-${Date.now()}`,
                  sender: 'PARTNER',
                  senderName: job.counterpartyName,
                  proposal: {
                    amountPln: counter,
                    note: 'Kompromisowa stawka — pasuje Ci taka kwota?',
                    status: 'PENDING',
                  },
                  timestamp: formatNowTime(),
                },
              ],
            };
            return { ...prev, [jobId]: replySnapshot };
          }
        });

        if (replySnapshot) void syncThreadToBackend(replySnapshot);
        if (proposed <= Math.round(base * 1.2)) {
          setJobs((prevJobs) =>
            prevJobs.map((j) =>
              j.id === jobId
                ? {
                    ...j,
                    finalizedAmountPln: proposed,
                    priceLabel: `${proposed} ZŁ (UZGODNIONO)`,
                    pinBadge: `${j.city.split(' ')[0]}: ${proposed} zł`,
                  }
                : j
            )
          );
        }
      }, 750);
    } else if (payload.timingLabel) {
      const chosenTiming = payload.timingLabel;
      setTimeout(() => {
        let replySnapshot: ChatThread | null = null;
        setChatsByJobId((prev) => {
          const thread = prev[jobId];
          if (!thread) return prev;
          const acceptedMessages = thread.messages.map((m) =>
            m.id === msgId && m.timingProposal
              ? { ...m, timingProposal: { ...m.timingProposal, status: 'ACCEPTED' as const } }
              : m
          );
          replySnapshot = {
            ...thread,
            timingStatus: 'FINALIZED',
            agreedTimingLabel: chosenTiming,
            messages: [
              ...acceptedMessages,
              {
                id: `partner-time-${Date.now()}`,
                sender: 'PARTNER',
                senderName: job.counterpartyName,
                text: `Termin „${chosenTiming}” pasuje idealnie! Zapisuję w harmonogramie.`,
                timestamp: formatNowTime(),
              },
            ],
          };
          return { ...prev, [jobId]: replySnapshot };
        });
        if (replySnapshot) void syncThreadToBackend(replySnapshot);
        setJobs((prevJobs) =>
          prevJobs.map((j) => (j.id === jobId ? { ...j, whenLabel: chosenTiming } : j))
        );
      }, 750);
    } else if (payload.imageUrl) {
      setTimeout(() => {
        let replySnapshot: ChatThread | null = null;
        setChatsByJobId((prev) => {
          const thread = prev[jobId];
          if (!thread) return prev;
          replySnapshot = {
            ...thread,
            messages: [
              ...thread.messages,
              {
                id: `partner-img-${Date.now()}`,
                sender: 'PARTNER',
                senderName: job.counterpartyName,
                text: 'Dzięki za zdjęcie! Teraz wszystko dobrze widać, zakres prac jest jasny.',
                timestamp: formatNowTime(),
              },
            ],
          };
          return { ...prev, [jobId]: replySnapshot };
        });
        if (replySnapshot) void syncThreadToBackend(replySnapshot);
      }, 650);
    } else if (payload.text) {
      setTimeout(() => {
        let replySnapshot: ChatThread | null = null;
        setChatsByJobId((prev) => {
          const thread = prev[jobId];
          if (!thread) return prev;
          replySnapshot = {
            ...thread,
            messages: [
              ...thread.messages,
              {
                id: `partner-txt-${Date.now()}`,
                sender: 'PARTNER',
                senderName: job.counterpartyName,
                text: 'Jasne, potwierdzam wiadomość. Możemy też od razu zatwierdzić stawkę lub termin powyżej.',
                timestamp: formatNowTime(),
              },
            ],
          };
          return { ...prev, [jobId]: replySnapshot };
        });
        if (replySnapshot) void syncThreadToBackend(replySnapshot);
      }, 650);
    }
  };

  const handleAcceptProposal = (jobId: string, messageId: string, amountPln: number) => {
    const sysMsg: ChatMessage = {
      id: `sys-fin-${Date.now()}`,
      sender: 'SYSTEM',
      senderName: 'MTC Work',
      text: `Finalna cena została ustalona na ${amountPln} zł.`,
      timestamp: formatNowTime(),
    };
    let nextThreadSnapshot: ChatThread | null = null;
    setChatsByJobId((prev) => {
      const thread = prev[jobId];
      if (!thread) return prev;
      nextThreadSnapshot = {
        ...thread,
        negotiationStatus: 'FINALIZED',
        agreedAmountPln: amountPln,
        messages: [
          ...thread.messages.map((m) =>
            m.id === messageId && m.proposal
              ? { ...m, proposal: { ...m.proposal, status: 'ACCEPTED' as const } }
              : m
          ),
          sysMsg,
        ],
      };
      return { ...prev, [jobId]: nextThreadSnapshot };
    });

    if (nextThreadSnapshot) void syncThreadToBackend(nextThreadSnapshot);
    const target = jobs.find((j) => j.id === jobId);
    setJobs((prev) =>
      prev.map((j) =>
        j.id === jobId
          ? {
              ...j,
              finalizedAmountPln: amountPln,
              priceLabel: `${amountPln} ZŁ (UZGODNIONO)`,
              pinBadge: `${j.city.split(' ')[0]}: ${amountPln} zł`,
            }
          : j
      )
    );
    if (firebaseUser?.emailVerified) {
      if (target) {
        void ensureJobChatMetaInFirestore(target, firebaseUser.uid, {
          negotiationStatus: 'FINALIZED',
          agreedAmountPln: amountPln,
        });
        void updateChatProposalStatusInFirestore(jobId, messageId, { proposalStatus: 'ACCEPTED' });
        void sendChatMessageInFirestore(target, sysMsg, firebaseUser.uid);
      }
      if (target?.ownerUid) {
        void updateJobInFirestore(jobId, {
          finalizedAmountPln: amountPln,
          priceLabel: `${amountPln} ZŁ (UZGODNIONO)`,
          pinBadge: `${target.city.split(' ')[0]}: ${amountPln} zł`,
        });
      }
    }
    showToast(`Cena finalna (${amountPln} zł) została zatwierdzona.`);
  };

  const handleFinalizeBasePrice = (jobId: string, amountPln: number) => {
    const sysMsg: ChatMessage = {
      id: `sys-base-${Date.now()}`,
      sender: 'SYSTEM',
      senderName: 'MTC Work',
      text: `Zatwierdzono finalną stawkę: ${amountPln} zł.`,
      timestamp: formatNowTime(),
    };
    let nextThreadSnapshot: ChatThread | null = null;
    setChatsByJobId((prev) => {
      const thread = prev[jobId];
      if (!thread) return prev;
      nextThreadSnapshot = {
        ...thread,
        negotiationStatus: 'FINALIZED',
        agreedAmountPln: amountPln,
        messages: [...thread.messages, sysMsg],
      };
      return { ...prev, [jobId]: nextThreadSnapshot };
    });

    if (nextThreadSnapshot) void syncThreadToBackend(nextThreadSnapshot);
    const target = jobs.find((j) => j.id === jobId);
    setJobs((prev) =>
      prev.map((j) =>
        j.id === jobId
          ? {
              ...j,
              finalizedAmountPln: amountPln,
              priceLabel: `${amountPln} ZŁ (UZGODNIONO)`,
            }
          : j
      )
    );
    if (firebaseUser?.emailVerified) {
      if (target) {
        void ensureJobChatMetaInFirestore(target, firebaseUser.uid, {
          negotiationStatus: 'FINALIZED',
          agreedAmountPln: amountPln,
        });
        void sendChatMessageInFirestore(target, sysMsg, firebaseUser.uid);
      }
      if (target?.ownerUid) {
        void updateJobInFirestore(jobId, {
          finalizedAmountPln: amountPln,
          priceLabel: `${amountPln} ZŁ (UZGODNIONO)`,
        });
      }
    }
    showToast(`Ustalono finalną cenę: ${amountPln} zł.`);
  };

  const handleAcceptTimingProposal = (jobId: string, messageId: string, timingLabel: string) => {
    const sysMsg: ChatMessage = {
      id: `sys-time-${Date.now()}`,
      sender: 'SYSTEM',
      senderName: 'MTC Work',
      text: `Finalny termin realizacji został ustalony: ${timingLabel}.`,
      timestamp: formatNowTime(),
    };
    let nextThreadSnapshot: ChatThread | null = null;
    setChatsByJobId((prev) => {
      const thread = prev[jobId];
      if (!thread) return prev;
      nextThreadSnapshot = {
        ...thread,
        timingStatus: 'FINALIZED',
        agreedTimingLabel: timingLabel,
        messages: [
          ...thread.messages.map((m) =>
            m.id === messageId && m.timingProposal
              ? { ...m, timingProposal: { ...m.timingProposal, status: 'ACCEPTED' as const } }
              : m
          ),
          sysMsg,
        ],
      };
      return { ...prev, [jobId]: nextThreadSnapshot };
    });

    if (nextThreadSnapshot) void syncThreadToBackend(nextThreadSnapshot);
    const target = jobs.find((j) => j.id === jobId);
    setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, whenLabel: timingLabel } : j)));
    if (firebaseUser?.emailVerified && target) {
      void ensureJobChatMetaInFirestore(target, firebaseUser.uid, {
        timingStatus: 'FINALIZED',
        agreedTimingLabel: timingLabel,
      });
      void updateChatProposalStatusInFirestore(jobId, messageId, { timingStatus: 'ACCEPTED' });
      void sendChatMessageInFirestore(target, sysMsg, firebaseUser.uid);
      if (target.ownerUid) {
        void updateJobInFirestore(jobId, { whenLabel: timingLabel });
      }
    }
    showToast(`Potwierdzono termin: ${timingLabel}`);
  };

  const handleFinalizeTiming = (jobId: string, timingLabel: string) => {
    const sysMsg: ChatMessage = {
      id: `sys-time-base-${Date.now()}`,
      sender: 'SYSTEM',
      senderName: 'MTC Work',
      text: `Zatwierdzono finalny termin realizacji: ${timingLabel}.`,
      timestamp: formatNowTime(),
    };
    let nextThreadSnapshot: ChatThread | null = null;
    setChatsByJobId((prev) => {
      const thread = prev[jobId];
      if (!thread) return prev;
      nextThreadSnapshot = {
        ...thread,
        timingStatus: 'FINALIZED',
        agreedTimingLabel: timingLabel,
        messages: [...thread.messages, sysMsg],
      };
      return { ...prev, [jobId]: nextThreadSnapshot };
    });

    if (nextThreadSnapshot) void syncThreadToBackend(nextThreadSnapshot);
    const target = jobs.find((j) => j.id === jobId);
    setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, whenLabel: timingLabel } : j)));
    if (firebaseUser?.emailVerified && target) {
      void ensureJobChatMetaInFirestore(target, firebaseUser.uid, {
        timingStatus: 'FINALIZED',
        agreedTimingLabel: timingLabel,
      });
      void sendChatMessageInFirestore(target, sysMsg, firebaseUser.uid);
      if (target.ownerUid) {
        void updateJobInFirestore(jobId, { whenLabel: timingLabel });
      }
    }
    showToast(`Zatwierdzono termin: ${timingLabel}`);
  };

  const handleSubmitReview = (reviewData: Omit<ReviewItem, 'id' | 'createdAt'>) => {
    const trimmedComment = reviewData.comment.trim().slice(0, MAX_REVIEW_COMMENT_LENGTH);
    if (!trimmedComment) {
      showToast('Wpisz komentarz przed wysłaniem oceny.');
      return;
    }
    const alreadyExists = reviews.some(
      (r) => r.jobId === reviewData.jobId && r.partyRole === reviewData.partyRole
    );
    if (alreadyExists) {
      showToast('Ta strona zlecenia została już wcześniej oceniona.');
      return;
    }
    const safeRating = Math.min(5, Math.max(1, Math.round(reviewData.rating)));
    const created: ReviewItem = {
      ...reviewData,
      rating: safeRating,
      comment: trimmedComment,
      id: `rev_${Date.now()}`,
      authorUid: firebaseUser?.uid,
      createdAt: new Date().toLocaleDateString('pl-PL', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
    };
    setReviews((prev) => [created, ...prev]);
    if (firebaseUser?.emailVerified) {
      void createReviewInFirestore(created, firebaseUser.uid);
    }
    showToast(`Dodano opinię (${created.rating}/5) dla: ${created.targetName}`);
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    if (!newConsentAccepted) {
      showToast('Zaznacz obowiązkową akceptację Regulaminu systemowego zleceń przed publikacją.');
      return;
    }

    const microGigCheck = checkDirectMicroGigAllowed(`${newTitle} ${newTag} ${newAvailability}`);
    if (!microGigCheck.allowed) {
      showToast(microGigCheck.reason || 'Odrzucono ogłoszenie agencji pracy lub fabryki.');
      return;
    }

    // Check & consume global free monthly quota or purchased credits
    try {
      const qRes = await fetch('/api/mtcos/quota/consume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountKey: quotaAccountKey }),
      });
      const qData = (await qRes.json()) as {
        allowed?: boolean;
        quota?: PostingQuotaState;
        consumedSource?: string;
      };
      if (qData.quota) setPostingQuota(qData.quota);
      if (qRes.status === 402 || !qData.allowed) {
        showToast(ui.quotaExhausted);
        return;
      }
    } catch {
      // Allow graceful local fallback if backend offline
    }

    const countryMeta = COUNTRY_CENTERS[newCountryCode];
    const cityClean = newCity.trim() || (newCountryCode === 'PL' ? 'Olkusz' : newCountryCode);
    const priceClean =
      newPrice.trim() ||
      (postModuleType === 'SZUKAM_ZAJECIA'
        ? newCountryCode === 'PL'
          ? '50 zł/h'
          : '20 EUR/h'
        : newCountryCode === 'PL'
          ? '150 ZŁ / ZLECENIE'
          : '25 EUR/h');
    const basePln = parsePlnFromPrice(priceClean);

    let lat = newCustomCoords?.lat ?? (newCountryCode === 'PL' ? 50.2812 : countryMeta.lat);
    let lng = newCustomCoords?.lng ?? (newCountryCode === 'PL' ? 19.5597 : countryMeta.lng);

    if (!newCustomCoords && newCountryCode !== 'PL' && cityClean.length >= 2) {
      try {
        const geoRes = await fetch('/api/abroad/geocode', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ location: cityClean, countryCode: newCountryCode }),
        });
        if (geoRes.ok) {
          const geo = (await geoRes.json()) as { lat?: number; lng?: number };
          if (typeof geo.lat === 'number' && typeof geo.lng === 'number') {
            lat = geo.lat;
            lng = geo.lng;
          }
        }
      } catch {
        // Keep country center fallback
      }
    }

    const [sh, sm] = newStartTime.split(':').map((n) => Number(n) || 0);
    const [eh, em] = newEndTime.split(':').map((n) => Number(n) || 0);
    let durationMin = (eh * 60 + em) - (sh * 60 + sm);
    if (durationMin <= 0) durationMin += 24 * 60;
    const hoursCount = Math.max(1, Math.round((durationMin / 60) * 10) / 10);

    const isFreeTime = postModuleType === 'SZUKAM_ZAJECIA';
    const personLabel = newPersonName.trim() || activeUserDisplayName;

    const created: JobItem = {
      id: `${isFreeTime ? 'w' : 'j'}_${Date.now()}`,
      ownerUid: firebaseUser?.uid,
      moduleType: postModuleType,
      title: newTitle.trim(),
      city: newCountryCode === 'PL' ? cityClean : `${cityClean} (${newCountryCode})`,
      voivodeship: newCountryCode === 'PL' ? newVoivodeship : undefined,
      countryCode: newCountryCode,
      gigMode: newGigMode,
      workSchedule: {
        dateLabel: newDateLabel.trim() || 'Dziś',
        startTime: newStartTime,
        endTime: newEndTime,
        hoursCount,
        shiftMode: newShiftMode,
      },
      settlementMode: newSettlementMode,
      distanceKm: newCountryCode === 'PL' ? 1.5 : 0,
      tag: isFreeTime
        ? `${GIG_MODE_META[newGigMode].shortLabel} • ${newAvailability.trim() || 'Elastycznie'}`
        : `${GIG_MODE_META[newGigMode].shortLabel} • ${newTag}`,
      whenLabel: `${GIG_MODE_META[newGigMode].shortLabel} • ${newStartTime}–${newEndTime} (${hoursCount} h)`,
      priceLabel: priceClean,
      baseAmountPln: basePln,
      blikSupportText: 'Datek BLIK',
      status: 'OPEN',
      autoDeleteOnComplete: newAutoDelete,
      isUserPosted: true,
      counterpartyName: isFreeTime ? personLabel : userProfile?.damPrace.companyOrName || activeUserDisplayName,
      counterpartyRole: isFreeTime ? 'Wykonawca' : 'Zleceniodawca',
      pinX: '56%',
      pinY: '38%',
      pinBadge: isFreeTime
        ? `${personLabel.split(' ')[0]} (${cityClean}): ${basePln} ${newCountryCode === 'PL' ? 'zł' : newCountryCode}`
        : `${cityClean}: ${basePln} ${newCountryCode === 'PL' ? 'zł' : newCountryCode}`,
      pinColor: isFreeTime ? 'emerald' : 'amber',
      lat,
      lng,
    };

    setNewCustomCoords(null);
    setJobs((prev) => [created, ...prev]);
    ensureThreadExists(created);
    if (firebaseUser?.emailVerified) {
      void createJobInFirestore(created, firebaseUser.uid);
    }
    void publishJobToFacebookAsync(created);

    pushRoleNotification({
      targetRole: isFreeTime ? 'DAM_PRACE' : 'SZUKAM_ZAJECIA',
      type: 'NEW_JOB',
      title: isFreeTime
        ? `Nowa osoba w czasie wolnym (${newCountryCode}): ${cityClean}`
        : `Nowa oferta zlecenia (${newCountryCode}) w ${cityClean}: ${priceClean}`,
      body: `${created.title} (${created.priceLabel})`,
      jobId: created.id,
      city: created.city,
    });

    setNewTitle('');
    setNewPersonName('');
    setNewConsentAccepted(false);
    setActiveModule(postModuleType);
    setBottomTab('MAP_JOBS');
    showToast(
      fbAutoPublishEnabled
        ? `Ogłoszenie (${newCountryCode}) dodane i przygotowane do auto-publikacji na FB MTCwork!`
        : `Ogłoszenie (${newCountryCode}) dodane na globalną mapę!`
    );
  };

  // MTC OS Agent Handlers
  const handleToggleAgentStatus = (agentId: string) => {
    setAgents((prev) =>
      prev.map((a) => {
        if (a.id !== agentId) return a;
        const updated: MtcOsAgentItem = {
          ...a,
          status: a.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE',
        };
        if (isAdmin && firebaseUser?.emailVerified) {
          void saveMtcOsAgentInFirestore(updated);
        }
        return updated;
      })
    );
  };

  const handleToggleAgentMode = (agentId: string) => {
    setAgents((prev) =>
      prev.map((a) => {
        if (a.id !== agentId) return a;
        const updated: MtcOsAgentItem = {
          ...a,
          mode: a.mode === 'AUTO' ? 'SUPERVISED' : 'AUTO',
        };
        if (isAdmin && firebaseUser?.emailVerified) {
          void saveMtcOsAgentInFirestore(updated);
        }
        return updated;
      })
    );
  };

  const handleAddAgent = (payload: {
    name: string;
    scope: MtcOsAgentScope;
    description: string;
  }) => {
    const created: MtcOsAgentItem = {
      id: `agent_${Date.now()}`,
      name: payload.name,
      scope: payload.scope,
      status: 'ACTIVE',
      mode: 'AUTO',
      tasksHandled: 0,
      description: payload.description,
    };
    setAgents((prev) => [created, ...prev]);
    if (isAdmin && firebaseUser?.emailVerified) {
      void saveMtcOsAgentInFirestore(created);
    }
    showToast(`Dodano i aktywowano agenta MTC OS: ${created.name}`);
  };

  const handleRunAgentCleanup = () => {
    const removable = jobs.filter((j) => j.status === 'COMPLETED' || j.status === 'FROZEN');
    if (removable.length === 0) {
      showToast('Agent Auto-Kasowania: brak zamrożonych lub zakończonych ogłoszeń do usunięcia.');
      return;
    }
    setJobs((prev) => prev.filter((j) => j.status !== 'COMPLETED' && j.status !== 'FROZEN'));
    removable.forEach((j) => {
      if (j.ownerUid && firebaseUser?.emailVerified) {
        void deleteJobInFirestore(j.id);
      }
    });
    setAgents((prev) =>
      prev.map((a) =>
        a.scope === 'MODERACJA'
          ? { ...a, tasksHandled: a.tasksHandled + removable.length }
          : a
      )
    );
    showToast(`Agent MTC OS usunął ${removable.length} zamrożonych/zrealizowanych ogłoszeń.`);
  };

  const handleMarkNotificationRead = (notifId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, isRead: true } : n))
    );
    if (firebaseUser?.emailVerified && !notifId.startsWith('notif-seed')) {
      void markNotificationReadInFirestore(notifId);
    }
  };

  const handleMarkAllNotificationsRead = (roleTab: AnnouncementModule) => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.targetRole === roleTab || n.targetRole === 'ALL' ? { ...n, isRead: true } : n
      )
    );
  };

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const moduleJobs = useMemo(() => {
    // Tylko ogłoszenia MTC; obce/demo (w tym EXTRA_GLOBAL_GIG_ITEMS) wyłączone.
    return jobs.filter((j) => j.moduleType === activeModule && isMtcListing(j.id));
  }, [jobs, activeModule]);

  const mapVisibleJobs = useMemo(() => {
    const visible = moduleJobs.filter((j) => {
      if (j.status === 'FROZEN' || j.status === 'COMPLETED') return false;
      if (globeCountryFocus === 'ALL') return true;
      const wc = (j as JobItem & { worldCountry?: Exclude<WorldCountryCode, 'ALL'> }).worldCountry;
      const cCode = wc || j.countryCode || 'PL';
      return cCode === globeCountryFocus;
    });
    return [...visible].sort((a, b) => {
      if (userLocation) {
        return haversineDistanceKm(userLocation, a) - haversineDistanceKm(userLocation, b);
      }
      return (a.distanceKm ?? Number.MAX_SAFE_INTEGER) - (b.distanceKm ?? Number.MAX_SAFE_INTEGER);
    });
  }, [moduleJobs, globeCountryFocus, userLocation]);

  const filteredCatalogItems = useMemo(() => {
    // Obce ogłoszenia katalogowe wyłączone — zostają tylko ogłoszenia MTC.
    return [] as typeof GLOBAL_CATALOG_ITEMS;
  }, []);

  const handleOpenCatalogChat = (item: GlobalCatalogEntry) => {
    const tempJob = catalogItemToChatJob(item);
    setAdHocChatJob(tempJob);
    handleOpenChat(tempJob);
  };

  const damPraceCount = useMemo(
    () => jobs.filter((j) => j.moduleType === 'DAM_PRACE' && isMtcListing(j.id)).length,
    [jobs]
  );

  const szukamZajeciaCount = useMemo(
    () => jobs.filter((j) => j.moduleType === 'SZUKAM_ZAJECIA').length,
    [jobs]
  );

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minRateNum = Number(minRateFilter) || 0;
    const filtered = moduleJobs.filter((j) => {
      // Strictly filter out international staffing agencies, factories, multi-week contracts
      if (!checkDirectMicroGigAllowed(`${j.title} ${j.tag} ${j.counterpartyName}`).allowed) {
        return false;
      }
      if (globeCountryFocus !== 'ALL') {
        const wc = (j as JobItem & { worldCountry?: Exclude<WorldCountryCode, 'ALL'> }).worldCountry;
        const jobCountry = wc || j.countryCode || 'PL';
        if (jobCountry !== globeCountryFocus) return false;
      }
      if (showSavedOnly && !savedGlobalIds.includes(j.id)) {
        return false;
      }
      if (voivodeshipFilter !== 'ALL') {
        const inferredVoivodeship =
          j.voivodeship ||
          (j.city.toLowerCase().includes('katowice') || j.city.toLowerCase().includes('dąbrowa')
            ? 'śląskie'
            : 'małopolskie');
        if (inferredVoivodeship !== voivodeshipFilter) return false;
      }
      if (shiftFilter === 'DAY') {
        const combined = `${j.title} ${j.tag} ${j.whenLabel}`.toLowerCase();
        if (combined.includes('noc')) return false;
      } else if (shiftFilter === 'NIGHT') {
        const combined = `${j.title} ${j.tag} ${j.whenLabel}`.toLowerCase();
        if (!combined.includes('noc')) return false;
      }
      if (minRateNum > 0 && j.baseAmountPln < minRateNum) {
        return false;
      }
      const combined = `${j.title} ${j.tag} ${j.whenLabel}`.toLowerCase();
      if (categoryChip === 'ONE_TIME') {
        if (j.gigMode !== 'ONE_TIME' && !combined.includes('jednoraz')) return false;
      } else if (categoryChip === 'SHIFT_8H') {
        if (j.gigMode !== 'SHIFT_8H' && !combined.includes('8 h') && !combined.includes('8 godzin')) {
          return false;
        }
      } else if (categoryChip === 'NIGHT') {
        if (j.gigMode !== 'NIGHT_SHIFT' && !combined.includes('noc')) return false;
      } else if (categoryChip === 'WEEKLY') {
        if (j.gigMode !== 'WEEKLY_ONCE' && !combined.includes('raz w tygodniu') && !combined.includes('tydz')) {
          return false;
        }
      } else if (categoryChip === 'MALOWANIE') {
        if (!combined.includes('malow') && !combined.includes('płot') && !combined.includes('plot') && !combined.includes('ogr') && !combined.includes('remont')) {
          return false;
        }
      } else if (categoryChip === 'SPRZATANIE') {
        if (!combined.includes('sprząt') && !combined.includes('sprzat') && !combined.includes('piwnic') && !combined.includes('strych') && !combined.includes('mieszkan')) {
          return false;
        }
      } else if (categoryChip === 'ZASTEPSTWO') {
        if (!combined.includes('zastęp') && !combined.includes('zastep') && !combined.includes('zmian') && !combined.includes('sklep') && !combined.includes('pilnow')) {
          return false;
        }
      }
      if (!q) return true;
      return (
        j.title.toLowerCase().includes(q) ||
        j.city.toLowerCase().includes(q) ||
        j.tag.toLowerCase().includes(q) ||
        j.counterpartyName.toLowerCase().includes(q)
      );
    });
    return [...filtered].sort((a, b) => {
      if (userLocation) {
        return haversineDistanceKm(userLocation, a) - haversineDistanceKm(userLocation, b);
      }
      return (a.distanceKm ?? Number.MAX_SAFE_INTEGER) - (b.distanceKm ?? Number.MAX_SAFE_INTEGER);
    });
  }, [
    moduleJobs,
    searchQuery,
    voivodeshipFilter,
    categoryChip,
    shiftFilter,
    minRateFilter,
    globeCountryFocus,
    showSavedOnly,
    savedGlobalIds,
    userLocation,
  ]);

  const carouselSlides = useMemo<CarouselOfferSlide[]>(() => {
    if (activePillar === 'ZLECENIA') {
      return filteredJobs.map((job, idx) => {
        const wc = (job as JobItem & { worldCountry?: Exclude<WorldCountryCode, 'ALL'> }).worldCountry;
        const rating = getRatingSummary(job.counterpartyName);
        return {
          id: job.id,
          hostName: job.counterpartyName,
          subtitle: job.gigMode ? GIG_MODE_META[job.gigMode].shortLabel : 'Praca na chwilę',
          title: job.title,
          city: job.city,
          countryCode: wc || job.countryCode || 'PL',
          priceLabel: job.priceLabel,
          ratingText: rating.avg,
          isTop: idx < 2 || Number(rating.avg) >= 4.9,
          lat: job.lat,
          lng: job.lng,
        };
      });
    }
    return filteredCatalogItems.map((item) => ({
      id: item.id,
      hostName: item.hostName,
      subtitle: item.subtitle,
      title: item.title,
      city: item.city,
      countryCode: item.countryCode,
      priceLabel: item.priceLabel,
      ratingText: item.rating.toFixed(1),
      isTop: item.rating >= 4.85,
      lat: item.lat,
      lng: item.lng,
    }));
  }, [activePillar, filteredJobs, filteredCatalogItems, reviews]);

  const activeChatJob = useMemo(
    () =>
      jobs.find((j) => j.id === activeChatJobId) ||
      (adHocChatJob?.id === activeChatJobId ? adHocChatJob : null),
    [jobs, activeChatJobId, adHocChatJob]
  );

  const activeNegotiationJobs = useMemo(
    () => jobs.filter((j) => j.status === 'ACCEPTED' || j.status === 'COMPLETED' || j.isUserPosted),
    [jobs]
  );

  return (
    <div className="min-h-screen bg-[#eef2f6] dark:bg-[#040a18] flex justify-center transition-colors">
      <div className="w-full max-w-[440px] min-h-screen bg-white dark:bg-[#060f22] text-slate-900 dark:text-slate-50 flex flex-col shadow-2xl border-x border-slate-200 dark:border-cyan-400/20 transition-colors">
        {quotaExceeded && (
          <div className="bg-amber-50 dark:bg-amber-950 border-b border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 dark:text-amber-100 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        {/* LANDING GATE MATCHING USER GRAPHIC */}
        {showLandingGate && !userProfile && (
          <LandingGate
            language={appLang}
            onChangeLanguage={setAppLang}
            selectedRole={loginRolePreference}
            onSelectRole={setLoginRolePreference}
            onEnterAsGuest={() => {
              try {
                sessionStorage.setItem('mtc_guest_entered', 'true');
              } catch {
                // Ignore
              }
              setShowLandingGate(false);
            }}
            onOpenLoginGraphic={() => {
              setAuthError(null);
              setAuthNotice(null);
              setShowAuthModal(true);
            }}
            onSocialLogin={handleSocialLogin}
            isLoadingProvider={isLoadingProvider}
            authError={authError}
            authNotice={authNotice}
            isEmailLoading={isEmailLoading}
            onEmailLogin={handleEmailLogin}
            onEmailRegister={handleEmailRegister}
            onPasswordReset={handlePasswordReset}
          />
        )}

        {/* TOP BAR */}
        {bottomTab === 'MAP_JOBS' && !gameLive && (
          <section aria-label="Globalny wybór kraju i regionu" className="mx-3.5 mt-2 mb-2 rounded-2xl border border-cyan-300/25 bg-gradient-to-r from-slate-950 via-[#071b35] to-slate-950 p-2 shadow-[0_8px_28px_rgba(2,8,23,0.35)]">
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="text-[9px] font-black uppercase tracking-[0.2em] text-cyan-200/75">MTC WORLD • REGIONY</span>
              <span className="text-[9px] font-semibold text-slate-400">Wybierz obszar</span>
            </div>
            <div className="flex items-stretch gap-1.5 overflow-x-auto no-scrollbar">
              {WORLD_COUNTRY_OPTIONS.map((item) => {
                const active = globeCountryFocus === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      setGlobeCountryFocus(item.code);
                      setSelectedPinJobId(null);
                      setCarouselIdx(0);
                    }}
                    aria-pressed={active}
                    className={`relative flex min-w-[76px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-[10px] font-extrabold transition duration-200 ${active
                      ? 'border-cyan-300 bg-gradient-to-b from-cyan-300/25 to-blue-500/20 text-white shadow-[0_0_16px_rgba(34,211,238,0.28)]'
                      : 'border-white/10 bg-white/[0.045] text-slate-300 hover:border-cyan-300/45 hover:bg-cyan-300/10'
                    }`}
                  >
                    {active && <span className="absolute inset-x-3 top-0 h-px bg-cyan-200 shadow-[0_0_8px_rgba(34,211,238,0.9)]" />}
                    {item.flag ? <CountryFlag code={item.flag} className="h-3 w-5 object-cover" /> : <Globe className="h-4 w-4 text-cyan-300" />}
                    <span className="max-w-[72px] truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}
        {/* TOAST NOTIFICATION */}
        {toastMessage && (
          <div className="mx-3.5 mt-2 bg-slate-900 text-white text-xs px-3 py-2.5 rounded-xl shadow-md flex items-center justify-between gap-2">
            <span className="leading-snug">{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              aria-label="Ukryj powiadomienie"
              className="text-slate-400 hover:text-white shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* MAIN CONTENT */}
        <main className="flex-1 px-3.5 pt-2.5 pb-6 space-y-3">
          {bottomTab === 'MAP_JOBS' && (
            <>
              {/* Czysta mapka Leaflet/OSM (bez klucza Google); glob 3D jako widok dodatkowy.
                  Marketplace awatara jest w menu, nie na stronie głównej. */}
              {mapViewMode === 'CITY' ? (
                <MtcDigitalCity
                  jobs={filteredJobs}
                  catalogItems={GLOBAL_CATALOG_ITEMS}
                  searchQuery={searchQuery}
                  onSearchChange={(q) => { setSearchQuery(q); setCarouselIdx(0); }}
                  onChangePillar={(pillar) => { setActivePillar(pillar); setSelectedPinJobId(null); setCarouselIdx(0); }}
                  userLocation={userLocation}
                  onSelectJob={(job) => setSelectedPinJobId(job.id)}
                  onChatJob={handleOpenChat}
                  onChatCatalog={handleOpenCatalogChat}
                  onLiveModeChange={setGameLive}
                  nav={{
                    onOpenGlobe: () => setMapViewMode('GLOBE'),
                    onOpenGoogleMap: () => setMapViewMode('MAP'),
                    onOpenCity: () => setMapViewMode('CITY'),
                    onCategory: (c: CityCategory) => { if (c !== 'ZWIEDZANIE') setActivePillar(c); setMapViewMode('CITY'); },
                    activeModule,
                    onModule: (m) => { setActiveModule(m); setCarouselIdx(0); },
                    onAvatarShop: () => setShowAvatarShop(true),
                  }}
                />
              ) : mapViewMode === 'GLOBE' ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <MtcNavDrawer
                      onOpenGlobe={() => setMapViewMode('GLOBE')}
                      onOpenGoogleMap={() => setMapViewMode('MAP')}
                      onOpenCity={() => setMapViewMode('CITY')}
                      onCategory={(c: CityCategory) => { if (c !== 'ZWIEDZANIE') setActivePillar(c); setMapViewMode('CITY'); }}
                      activeModule={activeModule}
                      onModule={(m) => { setActiveModule(m); setCarouselIdx(0); }}
                      onAvatarShop={() => setShowAvatarShop(true)}
                    />
                    <button type="button" onClick={() => setMapViewMode('CITY')}
                      className="rounded-full bg-gradient-to-r from-emerald-400 to-cyan-500 px-3 py-1.5 text-[10.5px] font-black text-slate-950 shadow cursor-pointer">
                      Miasto cyfrowe · ulica z awatarem →
                    </button>
                    <button type="button" onClick={() => setMapViewMode('MAP')}
                      className="rounded-full bg-gradient-to-r from-cyan-400 to-sky-500 px-3 py-1.5 text-[10.5px] font-black text-slate-950 shadow cursor-pointer">
                      Mapa Google / ulica z awatarem →
                    </button>
                  </div>
                <WorldGlobe3D
                  jobs={mapVisibleJobs}
                  catalogItems={GLOBAL_CATALOG_ITEMS}
                  activePillar={activePillar}
                  activeModule={activeModule}
                  selectedJobId={selectedPinJobId}
                  countryFocus={globeCountryFocus}
                  userLocation={userLocation}
                  isLiveGps={isLiveGps}
                  savedIds={savedGlobalIds}
                  onChangePillar={(pillar) => {
                    setActivePillar(pillar);
                    setSelectedPinJobId(null);
                    setCarouselIdx(0);
                  }}
                  onChangeModule={(mod) => {
                    setActiveModule(mod);
                    setSelectedPinJobId(null);
                    setFocusedAbroadOfferId(null);
                    setCarouselIdx(0);
                  }}
                  onPinClick={(job) => {
                    setFocusedAbroadOfferId(null);
                    setSelectedPinJobId(job.id);
                    const foundIdx = filteredJobs.findIndex((j) => j.id === job.id);
                    if (foundIdx >= 0) setCarouselIdx(foundIdx);
                  }}
                  onCatalogPinClick={(item) => {
                    const foundIdx = filteredCatalogItems.findIndex((c) => c.id === item.id);
                    if (foundIdx >= 0) setCarouselIdx(foundIdx);
                  }}
                  onClearSelection={() => {
                    setSelectedPinJobId(null);
                    setFocusedAbroadOfferId(null);
                  }}
                  onOpenChat={handleOpenChat}
                  onOpenCatalogChat={handleOpenCatalogChat}
                  onAcceptOrAssign={(job) => {
                    handleAcceptJob(job.id);
                  }}
                  onOpenReviews={(job) => setReviewJob(job)}
                  onToggleSave={toggleSaveGlobalItem}
                  onQuickAdd={() => {
                    setPostModuleType(activeModule);
                    setBottomTab('POST_AD');
                  }}
                  onCenterLocal={handleCenterLocal}
                  onToggleLiveGps={handleToggleLiveGps}
                  onSwitchToGoogleMap={(focus) => {
                    setStreetFocusTarget(focus || null);
                    setMapViewMode('MAP');
                  }}
                  onSelectVoivodeship={(voivName) => {
                    const lower = voivName.toLowerCase();
                    if (lower === 'małopolskie' || lower === 'śląskie') {
                      setVoivodeshipFilter(lower);
                      setSearchQuery('');
                    } else {
                      setVoivodeshipFilter('ALL');
                      setSearchQuery(voivName);
                    }
                    setCarouselIdx(0);
                    setIsOffersListExpanded(true);
                  }}
                  onCitySearchJump={(cityName) => {
                    setSearchQuery(cityName);
                    setCarouselIdx(0);
                  }}
                  getRatingSummary={getRatingSummary}
                />
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <MtcNavDrawer
                      onOpenGlobe={() => setMapViewMode('GLOBE')}
                      onOpenGoogleMap={() => setMapViewMode('MAP')}
                      onOpenCity={() => setMapViewMode('CITY')}
                      onCategory={(c: CityCategory) => { if (c !== 'ZWIEDZANIE') setActivePillar(c); setMapViewMode('CITY'); }}
                      activeModule={activeModule}
                      onModule={(m) => { setActiveModule(m); setCarouselIdx(0); }}
                      onAvatarShop={() => setShowAvatarShop(true)}
                    />
                    <button type="button" onClick={() => setMapViewMode('CITY')}
                      className="rounded-full bg-gradient-to-r from-emerald-400 to-cyan-500 px-3 py-1.5 text-[10.5px] font-black text-slate-950 shadow cursor-pointer">
                      Miasto cyfrowe · ulica z awatarem →
                    </button>
                  </div>
                <MtcCleanMap
                  jobs={mapVisibleJobs}
                  catalogItems={GLOBAL_CATALOG_ITEMS}
                  activeModule={activeModule}
                  onChangeModule={(mod) => { setActiveModule(mod); setSelectedPinJobId(null); setCarouselIdx(0); }}
                  searchQuery={searchQuery}
                  onSearchChange={(q) => { setSearchQuery(q); setCarouselIdx(0); }}
                  onChangePillar={(pillar) => { setActivePillar(pillar); setSelectedPinJobId(null); setCarouselIdx(0); }}
                  userLocation={userLocation}
                  onCenterLocal={handleCenterLocal}
                  onPinClick={(job) => setSelectedPinJobId(job.id)}
                  onOpenGlobe={() => setMapViewMode('GLOBE')}
                />
                </div>
              )}

              <MtcWorkNavigationOverlay
                destination={mapVisibleJobs.find((job) => job.id === selectedPinJobId)?.title || 'Wybierz cel na mapie'}
                onRecenter={() => {
                  setRecenterTrigger((value) => value + 1);
                  handleCenterLocal();
                }}
              />

              {/* INTERACTIVE LEFT / RIGHT SWIPEABLE OFFER CAROUSEL (directly beneath map/globe!) */}
              <OfferSwipeCarousel
                slides={carouselSlides}
                activeIndex={carouselIdx}
                totalListCount={activePillar === 'ZLECENIA' ? filteredJobs.length : filteredCatalogItems.length}
                isExpandedList={isOffersListExpanded}
                onToggleExpandList={() => setIsOffersListExpanded((prev) => !prev)}
                onChangeIndex={(nextIdx) => {
                  setCarouselIdx(nextIdx);
                  const target = carouselSlides[nextIdx];
                  if (target && activePillar === 'ZLECENIA') {
                    setSelectedPinJobId(target.id);
                  }
                }}
                onFocusOnMap={(slide) => {
                  if (activePillar === 'ZLECENIA') setSelectedPinJobId(slide.id);
                  setStreetFocusTarget({
                    lat: slide.lat,
                    lng: slide.lng,
                    zoom: 14,
                    label: slide.city,
                  });
                  setMapViewMode('MAP');
                }}
                onOpenChat={(slide) => {
                  const foundJob = filteredJobs.find((j) => j.id === slide.id);
                  if (foundJob) {
                    handleOpenChat(foundJob);
                    return;
                  }
                  const foundCat = GLOBAL_CATALOG_ITEMS.find((c) => c.id === slide.id);
                  if (foundCat) handleOpenCatalogChat(foundCat);
                }}
                onOpenReviews={(slide) => {
                  const foundJob = filteredJobs.find((j) => j.id === slide.id);
                  if (foundJob) setReviewJob(foundJob);
                }}
              />

              {/* ROZWIJANY KAFELEK: ❤️ Datek dla twórcy (BLIK) */}
              <BlikBanner
                selectedBlikAmount={selectedBlikAmount}
                copiedBlik={copiedBlik}
                language={appLang}
                smsPremiumEnabled={smsPremiumEnabled}
                freeLimitSummary={
                  mtcosLedger?.policy
                    ? `Limit bez prowizji: ${mtcosLedger.policy.monthlyFreeTxLimit} op. / ${mtcosLedger.policy.monthlyFreeAmountPln} zł • Rejestr MTC OS`
                    : undefined
                }
                onSelectAmount={setSelectedBlikAmount}
                onCopyBlik={handleCopyBlik}
                onConfirmInlinePayment={handleConfirmPayment}
                onOpenLegal={(type) => setLegalModal(type)}
              />

              {/* ZASADA PLATFORMY: ZERO BIUR PRACY / FABRYK — TYLKO BEZPOŚREDNIE ZLECENIA CYFROWE */}
              <section
                aria-label="Zasady platformy bezpośrednich zleceń"
                className="bg-emerald-50/90 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 px-3 py-2 rounded-xl flex items-center justify-between gap-2"
              >
                <div className="min-w-0 text-[10.5px] font-bold text-emerald-900 dark:text-emerald-200 leading-snug">
                  Bezpośrednio na całym świecie &bull; <span className="font-semibold text-emerald-800 dark:text-emerald-300">bez biur pracy i fabryk (jednorazowe, 8 h, nocna, raz w tygodniu)</span>
                </div>
                <button
                  type="button"
                  onClick={() => setLegalModal('TERMS')}
                  className="text-[10px] font-extrabold text-[#0284c7] dark:text-sky-300 bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 px-2 py-1 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Regulamin
                </button>
              </section>

              {/* TOP CATEGORY TABS */}
              <section aria-label="Kategorie ofert" className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {[
                  { id: 'ALL' as const, label: 'Wszystkie' },
                  { id: 'ONE_TIME' as const, label: 'Jednorazowe' },
                  { id: 'SHIFT_8H' as const, label: '8 godzin' },
                  { id: 'NIGHT' as const, label: 'Zmiana nocna' },
                  { id: 'WEEKLY' as const, label: 'Raz w tygodniu' },
                  { id: 'MALOWANIE' as const, label: 'Płot / Malowanie' },
                  { id: 'SPRZATANIE' as const, label: 'Piwnica / Sprzątanie' },
                  { id: 'ZASTEPSTWO' as const, label: 'Zastępstwo' },
                ].map((chip) => {
                  const active = categoryChip === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setCategoryChip(chip.id)}
                      className={`px-2.5 py-1.5 rounded-full border text-[11px] font-bold whitespace-nowrap transition cursor-pointer ${
                        active
                          ? 'bg-[#0ea5e9] text-white border-[#0ea5e9] shadow-xs'
                          : 'bg-slate-50 dark:bg-[#152238] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700/70 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={handleRunOfferAgent}
                  className="px-2.5 py-1.5 rounded-full border border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-[11px] font-extrabold whitespace-nowrap inline-flex items-center gap-1 transition cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5 shrink-0" />
                  <span>Agent ofert</span>
                </button>
              </section>

              {/* EXPANDABLE SEARCH & FILTER BAR */}
              <section className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <MapPin className="w-3.5 h-3.5 text-[#0ea5e9] shrink-0" />
                    <span className="truncate">Olkusz, woj. małopolskie</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsSearchDrawerOpen((prev) => !prev)}
                    aria-expanded={isSearchDrawerOpen}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-[#152238] text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <SlidersHorizontal className="w-3 h-3 text-[#0ea5e9]" />
                    <span>Filtry {isSearchDrawerOpen ? '▴' : '▾'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="filter-city-search"
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setSelectedPinJobId(null);
                      }}
                      placeholder="Szukaj stanowiska lub miasta (np. Wolbrom, Katowice)..."
                      className="w-full bg-slate-50 dark:bg-[#152238] border border-slate-300 dark:border-slate-700/70 rounded-xl pl-8 pr-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0ea5e9]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700/70 bg-slate-100 dark:bg-[#1c2c47] hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    Wyczyść
                  </button>
                </div>

                {isSearchDrawerOpen && (
                  <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-[#152238] space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label
                          htmlFor="filter-voivodeship"
                          className="block text-[10px] font-bold text-slate-500 dark:text-slate-400"
                        >
                          Województwo
                        </label>
                        <select
                          id="filter-voivodeship"
                          value={voivodeshipFilter}
                          onChange={(e) => {
                            setVoivodeshipFilter(
                              e.target.value as 'ALL' | 'małopolskie' | 'śląskie'
                            );
                            setSelectedPinJobId(null);
                          }}
                          className="w-full bg-white dark:bg-[#0e1729] border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0ea5e9]"
                        >
                          <option value="ALL">Wszystkie</option>
                          <option value="małopolskie">Małopolskie</option>
                          <option value="śląskie">Śląskie</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="filter-shift"
                          className="block text-[10px] font-bold text-slate-500 dark:text-slate-400"
                        >
                          Pora / wymiar
                        </label>
                        <select
                          id="filter-shift"
                          value={shiftFilter}
                          onChange={(e) =>
                            setShiftFilter(e.target.value as 'ALL' | 'DAY' | 'NIGHT')
                          }
                          className="w-full bg-white dark:bg-[#0e1729] border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0ea5e9]"
                        >
                          <option value="ALL">Każdy tryb</option>
                          <option value="DAY">Dzień (1 dzień)</option>
                          <option value="NIGHT">Noc (1 noc)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label
                          htmlFor="filter-cat"
                          className="block text-[10px] font-bold text-slate-500 dark:text-slate-400"
                        >
                          Kategoria
                        </label>
                        <select
                          id="filter-cat"
                          value={
                            categoryChip === 'MALOWANIE' ||
                            categoryChip === 'SPRZATANIE' ||
                            categoryChip === 'ZASTEPSTWO'
                              ? categoryChip
                              : 'ALL'
                          }
                          onChange={(e) =>
                            setCategoryChip(
                              e.target.value as 'ALL' | 'MALOWANIE' | 'SPRZATANIE' | 'ZASTEPSTWO'
                            )
                          }
                          className="w-full bg-white dark:bg-[#0e1729] border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0ea5e9]"
                        >
                          <option value="ALL">Wszystkie kategorie</option>
                          <option value="MALOWANIE">Płot / Malowanie / Ogród</option>
                          <option value="SPRZATANIE">Piwnica / Sprzątanie</option>
                          <option value="ZASTEPSTWO">Zastępstwo / Sklep</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="filter-min-rate"
                          className="block text-[10px] font-bold text-slate-500 dark:text-slate-400"
                        >
                          Stawka minimalna (zł)
                        </label>
                        <input
                          id="filter-min-rate"
                          type="number"
                          min={0}
                          placeholder="np. 150"
                          value={minRateFilter}
                          onChange={(e) => setMinRateFilter(e.target.value)}
                          className="w-full bg-white dark:bg-[#0e1729] border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0ea5e9]"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {secondAddress ? `2. adres: ${secondAddress}` : 'Olkusz i okolice (GPS)'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsSearchDrawerOpen(false)}
                        className="bg-[#10b981] hover:bg-emerald-600 text-white font-extrabold text-[11px] px-3 py-1.5 rounded-lg cursor-pointer shrink-0"
                      >
                        Zastosuj
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* Global Google Map is rendered above the mode switcher */}

              {/* MODULE SWITCHER: DAM PRACĘ vs CZAS WOLNY + EXPANDABLE LIST */}
              {(isOffersListExpanded || Boolean(searchQuery.trim()) || showSavedOnly || categoryChip !== 'ALL') && (activePillar === 'ZLECENIA' ? (
                <>
              <section
                aria-label="Wybór modułu ogłoszeń"
                className="bg-[#0d1c36] p-1 rounded-2xl grid grid-cols-2 gap-1 shadow-xs border border-cyan-400/25"
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveModule('DAM_PRACE');
                    setSelectedPinJobId(null);
                    setCarouselIdx(0);
                  }}
                  className={`rounded-xl py-1.5 px-2 text-center transition cursor-pointer ${
                    activeModule === 'DAM_PRACE'
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'bg-transparent text-slate-200 hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5 font-extrabold text-[11.5px]">
                    <Briefcase className="w-3.5 h-3.5 shrink-0" />
                    <span>DAM PRACĘ ({damPraceCount})</span>
                  </div>
                  <div className="text-[9.5px] opacity-90 truncate">Ogłoszenia zleceń</div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveModule('SZUKAM_ZAJECIA');
                    setSelectedPinJobId(null);
                    setCarouselIdx(0);
                  }}
                  className={`rounded-xl py-1.5 px-2 text-center transition cursor-pointer ${
                    activeModule === 'SZUKAM_ZAJECIA'
                      ? 'bg-[#10A36C] text-white shadow'
                      : 'bg-transparent text-slate-200 hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5 font-extrabold text-[11.5px]">
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    <span>CZAS WOLNY ({szukamZajeciaCount})</span>
                  </div>
                  <div className="text-[9.5px] opacity-90 truncate">Osoby szukające zajęcia</div>
                </button>
              </section>

              {/* SZYBKIE ZLECENIA: 1 DZIEŃ / 1 NOC + LISTA */}
              <section className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[13px] font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-1.5 min-w-0">
                    <Zap className="w-4 h-4 text-amber-500 shrink-0" />
                    <span className="truncate">
                      {activeModule === 'DAM_PRACE'
                        ? 'Praca na teraz: budowa, wesela, zastępstwa'
                        : 'Osoby dostępne od zaraz'}
                    </span>
                  </h2>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {filteredJobs.length} ofert
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPostModuleType(activeModule);
                        setNewPrice(activeModule === 'SZUKAM_ZAJECIA' ? '50 zł/h' : '150 ZŁ / ZLECENIE');
                        setBottomTab('POST_AD');
                      }}
                      className="text-[11px] font-bold text-[#0284c7] dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      + Dodaj
                    </button>
                  </div>
                </div>

                {filteredJobs.length === 0 ? (
                  <div className="border border-slate-200 dark:border-[#283548] rounded-xl p-4 text-center space-y-2 bg-slate-50 dark:bg-[#1e293b]">
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Brak ogłoszeń pasujących do wybranych filtrów.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setVoivodeshipFilter('ALL');
                        setCategoryChip('ALL');
                      }}
                      className="text-xs font-bold text-[#0284c7] dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      Wyczyść filtry
                    </button>
                  </div>
                ) : (
                  filteredJobs.map((job) => {
                    const rating = getRatingSummary(job.counterpartyName);
                    const thread = chatsByJobId[job.id];
                    const msgCount = thread ? thread.messages.length : 0;
                    const canChat =
                      job.status === 'ACCEPTED' ||
                      job.status === 'COMPLETED' ||
                      Boolean(job.isUserPosted);
                    const canReview = job.status === 'ACCEPTED' || job.status === 'COMPLETED';
                    const jobReviewCount = reviews.filter((r) => r.jobId === job.id).length;
                    const isFreeTime = job.moduleType === 'SZUKAM_ZAJECIA';
                    const isMine = Boolean(
                      job.isUserPosted || (firebaseUser && job.ownerUid === firebaseUser.uid)
                    );
                    const isFrozen = job.status === 'FROZEN';
                    const isNightShift = `${job.title} ${job.tag} ${job.whenLabel}`
                      .toLowerCase()
                      .includes('noc');

                    return (
                      <article
                        key={job.id}
                        className={`relative overflow-hidden rounded-[22px] border p-3.5 space-y-2.5 transition ${
                          isFrozen
                            ? 'bg-sky-50/60 dark:bg-[#081a30]/90 border-sky-300 dark:border-sky-500/40 opacity-90'
                            : selectedPinJobId === job.id
                              ? 'bg-sky-50/40 dark:bg-[#0f2447]/95 border-cyan-400 shadow-[0_0_26px_rgba(34,211,238,0.28)]'
                              : 'bg-white dark:bg-[#0c1a33]/92 border-slate-200 dark:border-cyan-400/35 shadow-sm dark:shadow-[0_0_22px_rgba(14,165,233,0.14)]'
                        }`}
                      >
                        {/* Delicate constellation network watermark on dark glass card (matching reference) */}
                        <svg
                          viewBox="0 0 180 90"
                          aria-hidden="true"
                          className="hidden dark:block pointer-events-none absolute right-0 bottom-4 w-44 h-22 opacity-55"
                        >
                          <path
                            d="M12 68 L54 44 L92 56 L132 24 L168 48 M54 44 L76 18 L132 24 M92 56 L124 72 L168 48"
                            fill="none"
                            stroke="#38bdf8"
                            strokeWidth="0.9"
                            strokeDasharray="3 3"
                          />
                          <circle cx="12" cy="68" r="2.2" fill="#22d3ee" />
                          <circle cx="54" cy="44" r="3" fill="#fbbf24" />
                          <circle cx="76" cy="18" r="2" fill="#38bdf8" />
                          <circle cx="92" cy="56" r="2.4" fill="#22d3ee" />
                          <circle cx="132" cy="24" r="3.2" fill="#f59e0b" />
                          <circle cx="124" cy="72" r="2" fill="#38bdf8" />
                          <circle cx="168" cy="48" r="2.6" fill="#22d3ee" />
                        </svg>

                        {/* Top Row: Avatar + Name/Title + White Opinie Pill */}
                        <div className="relative z-10 flex items-start justify-between gap-2.5">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                setInspectProfile({
                                  name: job.counterpartyName,
                                  role: isFreeTime ? 'Osoba dostępna w czasie wolnym' : job.counterpartyRole,
                                })
                              }
                              aria-label={`Profil: ${job.counterpartyName}`}
                              className={`relative w-11 h-11 rounded-full flex items-center justify-center font-black text-base shrink-0 cursor-pointer border-2 transition ${
                                isFreeTime
                                  ? 'bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 border-emerald-200/80 shadow-[0_0_14px_rgba(52,211,153,0.4)]'
                                  : 'bg-gradient-to-br from-sky-400 to-cyan-600 text-white border-cyan-200/80 shadow-[0_0_14px_rgba(34,211,238,0.45)]'
                              }`}
                            >
                              {job.counterpartyName.slice(0, 1).toUpperCase()}
                              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white dark:border-[#0c1a33]" />
                            </button>

                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setInspectProfile({
                                      name: job.counterpartyName,
                                      role: isFreeTime ? 'Osoba dostępna w czasie wolnym' : job.counterpartyRole,
                                    })
                                  }
                                  className="font-black text-[13px] text-slate-900 dark:text-white hover:text-cyan-600 dark:hover:text-cyan-300 truncate max-w-[175px] cursor-pointer"
                                >
                                  {job.counterpartyName}
                                </button>
                                <span
                                  className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wide ${
                                    isFreeTime
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border dark:border-emerald-400/40'
                                      : isNightShift
                                        ? 'bg-blue-700 text-white'
                                        : 'bg-amber-400 text-slate-950'
                                  }`}
                                >
                                  {job.gigMode
                                    ? GIG_MODE_META[job.gigMode].shortLabel
                                    : isFreeTime
                                      ? 'Czas wolny'
                                      : isNightShift
                                        ? 'Nocna'
                                        : '1 raz'}
                                </span>
                              </div>

                              <h3 className="font-bold text-[12.5px] text-slate-800 dark:text-cyan-50 leading-snug">
                                {job.title}
                              </h3>
                            </div>
                          </div>

                          {/* Top-Right Crisp White Opinie Pill (matching reference!) */}
                          <button
                            type="button"
                            onClick={() => setReviewJob(job)}
                            className="shrink-0 px-3 py-1 rounded-full bg-slate-100 dark:bg-white hover:bg-cyan-50 text-slate-900 font-extrabold text-[10.5px] inline-flex items-center gap-1 shadow-sm border border-slate-200 dark:border-white cursor-pointer transition"
                          >
                            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500" />
                            <span>{jobReviewCount > 0 ? `Opinie (${jobReviewCount})` : rating.avg}</span>
                          </button>
                        </div>

                        {/* Meta Details */}
                        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <div className="flex flex-wrap items-center gap-1.5 text-slate-600 dark:text-slate-300 min-w-0">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3 text-cyan-500 dark:text-cyan-400 shrink-0" />
                              <span>{job.whenLabel}</span>
                            </span>
                            <span>&bull;</span>
                            <span className="inline-flex items-center gap-1">
                              <CountryFlag code={job.countryCode || 'PL'} className="w-3.5 h-2.5 shrink-0" />
                              <span>{job.city}</span>
                            </span>
                          </div>

                          <div
                            className={`font-black text-[13px] tabular-nums shrink-0 ${
                              job.finalizedAmountPln
                                ? 'text-blue-700 dark:text-cyan-300'
                                : 'text-slate-900 dark:text-amber-300'
                            }`}
                          >
                            {job.priceLabel}
                          </div>
                        </div>

                        {/* Tag + Status row */}
                        <div className="relative z-10 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-slate-100 dark:bg-[#13294d]/90 text-slate-700 dark:text-cyan-200 border border-slate-200 dark:border-cyan-400/25 px-2 py-0.5 rounded-full">
                            {job.tag.includes('Elektryka') ? (
                              <Zap className="w-2.5 h-2.5 text-amber-400" />
                            ) : job.tag.includes('Malowanie') ? (
                              <Paintbrush className="w-2.5 h-2.5 text-rose-400" />
                            ) : (
                              <Sparkles className="w-2.5 h-2.5 text-cyan-400" />
                            )}
                            {job.tag}
                          </span>

                          {isFrozen && (
                            <span className="inline-flex items-center gap-1 bg-sky-100 dark:bg-sky-900/60 text-sky-900 dark:text-sky-200 border border-sky-300 dark:border-sky-500/40 font-extrabold text-[9.5px] px-2 py-0.5 rounded-full">
                              <Snowflake className="w-2.5 h-2.5" />
                              <span>ZAMROŻONE</span>
                            </span>
                          )}

                          {job.status === 'ACCEPTED' && (
                            <span className="inline-flex items-center gap-1 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-400/40 font-bold text-[9.5px] px-2 py-0.5 rounded-full">
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              <span>{isFreeTime ? 'W KONTAKCIE' : 'PRZYJĘTE'}</span>
                            </span>
                          )}

                          {isMine && job.status === 'OPEN' && (
                            <span className="inline-flex items-center gap-1 bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-400/40 font-bold text-[9.5px] px-2 py-0.5 rounded-full">
                              <span>MOJE OGŁOSZENIE</span>
                            </span>
                          )}
                        </div>

                        {isMtcListing(job.id) && (
                          <div className="relative z-10 flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                            <a href={MICROTECHCORPO_URL} target="_blank" rel="noreferrer" className="text-cyan-600 dark:text-cyan-300 underline">
                              MicroTechCorpo
                            </a>
                            {isTenderListing(job) && (
                              <button
                                type="button"
                                onClick={() => { setContactModalJob(job); setContactModalNotice(`Cyfrowy przetarg MTC: ${job.title}. Złóż zgłoszenie w tym formularzu — nic nie wysyłamy na zewnątrz bez Twojej zgody. ${MTC_THANK_YOU}`); }}
                                className="bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-400/40 px-2 py-0.5 rounded-full cursor-pointer"
                              >
                                Cyfrowy przetarg
                              </button>
                            )}
                          </div>
                        )}

                        {/* Bottom Action Bar matching reference: compact left buttons + glowing cyan right CTA */}
                        <div className="relative z-10 pt-2 border-t border-slate-100 dark:border-cyan-400/20 flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setContactModalNotice(null);
                                setContactModalJob(job);
                              }}
                              className="bg-slate-100 dark:bg-[#112444] hover:bg-slate-200 dark:hover:bg-[#1a3461] border border-slate-200 dark:border-cyan-400/25 text-slate-800 dark:text-cyan-100 font-bold text-[10px] px-2.5 py-1.5 rounded-full transition cursor-pointer whitespace-nowrap"
                            >
                              Kontakt
                            </button>

                            {job.status === 'OPEN' && !isMine && (
                              <button
                                type="button"
                                onClick={() => handleAcceptJob(job.id)}
                                className="bg-[#10A36C] hover:bg-emerald-500 text-white font-black text-[10px] px-2.5 py-1.5 rounded-full tracking-wide transition cursor-pointer whitespace-nowrap"
                              >
                                {isFreeTime ? 'Zleć' : 'Przyjmuję'}
                              </button>
                            )}

                            {smsPremiumEnabled && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPaymentModalState({
                                    isOpen: true,
                                    mode: 'SMS',
                                    amountPln: 5,
                                    job,
                                  })
                                }
                                title="Wsparcie SMS Premium"
                                className="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/40 font-bold text-[10px] px-2 py-1.5 rounded-full cursor-pointer transition"
                              >
                                SMS
                              </button>
                            )}

                            {(isMine || isAdmin) && job.status !== 'COMPLETED' && (
                              <button
                                type="button"
                                onClick={() => handleFreezeToggleJob(job.id)}
                                title={isFrozen ? 'Odmroź' : 'Zamroź'}
                                aria-label={isFrozen ? 'Odmroź ogłoszenie' : 'Zamroź ogłoszenie'}
                                className="bg-sky-50 dark:bg-[#10294a] text-sky-900 dark:text-cyan-200 border border-sky-200 dark:border-cyan-400/30 font-bold text-[10px] px-2 py-1.5 rounded-full inline-flex items-center gap-1 cursor-pointer transition"
                              >
                                <Snowflake className="w-3 h-3" />
                              </button>
                            )}

                            {(job.status === 'ACCEPTED' || isMine || isAdmin) && (
                              <button
                                type="button"
                                onClick={() => handleMarkCompleted(job.id, true)}
                                title="Zatwierdź zakończenie / Usuń ogłoszenie"
                                className="bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-200 border border-rose-200 dark:border-rose-500/40 font-bold text-[10px] px-2 py-1.5 rounded-full inline-flex items-center gap-1 cursor-pointer transition"
                              >
                                <CheckCircle2 className="w-3 h-3 shrink-0" />
                                <span>Zakończ</span>
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleOpenChat(job)}
                            className="bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-cyan-300 hover:to-sky-400 text-slate-950 font-black text-[10.5px] py-1.5 px-3 rounded-full inline-flex items-center justify-center gap-1 shadow-[0_0_16px_rgba(34,211,238,0.45)] transition cursor-pointer whitespace-nowrap"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Czat / Wideo</span>
                            {msgCount > 0 && (
                              <span className="bg-slate-950/20 text-slate-950 text-[9.5px] px-1.5 rounded-full tabular-nums">
                                {msgCount}
                              </span>
                            )}
                          </button>
                        </div>

                        {/* Luminous bottom accent line matching reference card */}
                        <div
                          aria-hidden="true"
                          className="hidden dark:block absolute inset-x-8 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400/80 to-transparent"
                        />
                      </article>
                    );
                  })
                )}
              </section>
                </>
              ) : (
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <h2 className="text-[13.5px] font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>
                        {activePillar === 'NOCLEGI'
                          ? 'Tanie noclegi na świecie'
                          : 'Komunikacja miejska, przejazdy i kontakt'}
                      </span>
                    </h2>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setShowSavedOnly((prev) => !prev)}
                        className={`text-[10.5px] font-extrabold px-2.5 py-1 rounded-full border cursor-pointer transition ${
                          showSavedOnly
                            ? 'bg-amber-400 text-slate-950 border-white'
                            : 'bg-slate-100 dark:bg-[#0d1c36] text-slate-700 dark:text-cyan-200 border-slate-200 dark:border-cyan-400/30'
                        }`}
                      >
                        Zapisane ({savedGlobalIds.length})
                      </button>
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-cyan-200/80 tabular-nums">
                        {filteredCatalogItems.length} ofert
                      </span>
                    </div>
                  </div>

                  {filteredCatalogItems.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 dark:border-cyan-400/30 bg-slate-50 dark:bg-[#0d1c36] p-5 text-center space-y-2">
                      <p className="text-xs font-semibold text-slate-600 dark:text-cyan-100/80">
                        Brak wyników dla wybranego kraju lub wyszukiwania.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setGlobeCountryFocus('ALL');
                          setSearchQuery('');
                          setShowSavedOnly(false);
                        }}
                        className="text-xs font-extrabold text-cyan-600 dark:text-cyan-300 hover:underline cursor-pointer"
                      >
                        Pokaż cały świat
                      </button>
                    </div>
                  ) : (
                    filteredCatalogItems.map((item) => (
                      <GlobalOfferCard
                        key={item.id}
                        title={item.title}
                        subtitle={item.subtitle}
                        hostName={item.hostName}
                        countryCode={item.countryCode}
                        city={item.city}
                        priceLabel={item.priceLabel}
                        scheduleLine={item.scheduleLabel}
                        detailsLine={`${item.detailsLine} · ${item.amenities}`}
                        phone={item.phone}
                        ratingText={item.rating.toFixed(1)}
                        reviewCount={item.reviewCount}
                        isTopOffer={item.rating >= 4.85}
                        isSaved={savedGlobalIds.includes(item.id)}
                        accent={activePillar === 'NOCLEGI' ? 'cyan' : 'violet'}
                        primaryActionLabel={activePillar === 'NOCLEGI' ? 'Czat / Rezerwuj' : 'Czat / Trasa'}
                        onToggleSave={() => toggleSaveGlobalItem(item.id)}
                        onOpenStreetView={() => {
                          setStreetFocusTarget({
                            lat: item.lat,
                            lng: item.lng,
                            zoom: 15,
                            streetView: true,
                            label: item.city,
                          });
                          setMapViewMode('MAP');
                        }}
                        onOpenReviews={() => setReviewJob(catalogItemToChatJob(item))}
                        onPrimaryAction={() => handleOpenCatalogChat(item)}
                      />
                    ))
                  )}
                </section>
              ))}

              {/* INLINE ADMIN QUICK BOX (Admin accounts only) */}
              {isAdmin && (
                <section
                  aria-label="Szybki panel administratora"
                  className="p-3 rounded-2xl border border-dashed border-[#0ea5e9] bg-slate-50 dark:bg-[#152238] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-xs text-slate-900 dark:text-slate-50 truncate">
                      🛠️ Panel Admina — {firebaseUser?.email || userProfile?.email}
                    </strong>

                  </div>

                  <div className="space-y-2">
                    <input
                      type="text"
                      value={adminAddrDraft}
                      onChange={(e) => setAdminAddrDraft(e.target.value)}
                      placeholder="Dodaj / edytuj drugi adres (np. ul. Krakowska 8, Olkusz)"
                      aria-label="Drugi adres administratora"
                      className="w-full bg-white dark:bg-[#0e1729] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0ea5e9]"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSaveSecondAddress(adminAddrDraft.trim())}
                        className="bg-[#10b981] hover:bg-emerald-600 text-white font-extrabold text-[11px] px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        Zapisz 2. adres
                      </button>

                      <a
                        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                          typeof window !== 'undefined' ? window.location.href : 'https://mtcwork.pl'
                        )}&quote=${encodeURIComponent(
                          jobs[0]
                            ? `MTC WORK — ${jobs[0].title} (${jobs[0].priceLabel}, ${jobs[0].city})`
                            : 'MTC WORK — lokalne zlecenia na 1 dzień / 1 noc!'
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setAdminQuickLog('Otwarto okno publikacji ogłoszenia na Facebooku.')
                        }
                        className="bg-white dark:bg-[#1c2c47] hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold text-[11px] px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5"
                      >
                        <Share2 className="w-3 h-3 text-[#1877F2]" />
                        <span>Publikuj na grupach FB</span>
                      </a>

                      <button
                        type="button"
                        onClick={handleToggleSmsPremium}
                        className={`font-bold text-[11px] px-3 py-1.5 rounded-lg border cursor-pointer transition ${
                          smsPremiumEnabled
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                            : 'bg-white dark:bg-[#1c2c47] border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        SMS Premium: {smsPremiumEnabled ? 'WIDOCZNE' : 'UKRYTE'}
                      </button>
                    </div>
                    {adminQuickLog && (
                      <div className="text-[11px] text-slate-600 dark:text-slate-400">
                        {adminQuickLog}
                      </div>
                    )}
                  </div>
                </section>
              )}
            </>
          )}

          {/* TAB: DODAJ OGŁOSZENIE PRACY CZASOWEJ GLOBALNIE */}
          {bottomTab === 'POST_AD' && (
            <div className="space-y-3.5 pt-1">
              <GlobalQuotaPackagesPanel
                quota={postingQuota}
                language={appLang}
                onPurchasePackage={handlePurchaseListingPackage}
              />

              <form onSubmit={(e) => void handleCreateJob(e)} className="space-y-3">
                <h1 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
                  {ui.postAdTitle}
                </h1>

                <div className="bg-slate-100 dark:bg-[#1e293b] p-1 rounded-xl grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPostModuleType('DAM_PRACE');
                      setNewPrice('150 ZŁ / ZLECENIE');
                    }}
                    className={`py-2 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                      postModuleType === 'DAM_PRACE'
                        ? 'bg-amber-400 text-slate-950 shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    DAM PRACĘ (Zlecenie)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPostModuleType('SZUKAM_ZAJECIA');
                      setNewPrice('50 zł/h');
                    }}
                    className={`py-2 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                      postModuleType === 'SZUKAM_ZAJECIA'
                        ? 'bg-[#10A36C] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    SZUKAM ZAJĘCIA (Czas wolny)
                  </button>
                </div>

                {postModuleType === 'SZUKAM_ZAJECIA' && (
                  <div className="space-y-1">
                    <label htmlFor="new-person-name" className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                      Twoje imię / pseudonim
                    </label>
                    <input
                      id="new-person-name"
                      type="text"
                      placeholder="np. Jan Kowalski"
                      value={newPersonName}
                      onChange={(e) => setNewPersonName(e.target.value)}
                      className="w-full bg-white dark:bg-[#1e293b] border border-slate-300 dark:border-[#283548] rounded-xl px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label htmlFor="new-job-title" className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                    {postModuleType === 'DAM_PRACE'
                      ? 'Opis zlecenia lub usterki'
                      : 'Czym możesz zająć się w czasie wolnym?'}
                  </label>
                  <input
                    id="new-job-title"
                    type="text"
                    required
                    placeholder={
                      postModuleType === 'DAM_PRACE'
                        ? 'np. pomalowanie płotu, posprzątanie piwnicy, zmiana nocna 8 h'
                        : 'np. pomaluję płot, posprzątam piwnicę, zastępstwo na 8 h'
                    }
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full bg-white dark:bg-[#1e293b] border border-slate-300 dark:border-[#283548] rounded-xl px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label htmlFor="new-job-city" className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                      Miejscowość
                    </label>
                    <input
                      id="new-job-city"
                      type="text"
                      placeholder="Miejscowość"
                      value={newCity}
                      onChange={(e) => setNewCity(e.target.value)}
                      className="w-full bg-white dark:bg-[#1e293b] border border-slate-300 dark:border-[#283548] rounded-xl px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="new-job-price" className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                      Budżet / stawka
                    </label>
                    <input
                      id="new-job-price"
                      type="text"
                      placeholder="np. 150 ZŁ / ZLECENIE"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      className="w-full bg-white dark:bg-[#1e293b] border border-slate-300 dark:border-[#283548] rounded-xl px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                      {ui.postCountryLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (!navigator.geolocation) {
                          showToast('Brak obsługi GPS w przeglądarce.');
                          return;
                        }
                        navigator.geolocation.getCurrentPosition(
                          (pos) => {
                            const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                            setNewCustomCoords(coords);
                            setUserLocation(coords);
                            showToast('Pobrano dokładne współrzędne GPS dla ogłoszenia.');
                          },
                          () => showToast('Nie udało się odczytać GPS — wpisz miasto ręcznie.')
                        );
                      }}
                      className="text-[10px] font-extrabold text-[#0284c7] dark:text-sky-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MapPin className="w-3 h-3" />
                      <span>{newCustomCoords ? 'GPS zapisany ✓' : 'Użyj mojego GPS'}</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {(['PL', 'DE', 'FR', 'NL', 'SE', 'NO'] as GlobalCountryCode[]).map((code) => (
                      <button
                        key={`post-country-${code}`}
                        type="button"
                        onClick={() => {
                          setNewCountryCode(code);
                          setNewCustomCoords(null);
                        }}
                        className={`py-2 px-1 rounded-xl border flex flex-col items-center gap-1 text-[10px] font-extrabold cursor-pointer transition ${
                          newCountryCode === code
                            ? 'bg-[#0284c7] text-white border-[#0284c7] shadow-xs'
                            : 'bg-white dark:bg-[#1e293b] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-[#283548]'
                        }`}
                      >
                        <CountryFlag code={code} className="w-5 h-3.5" />
                        <span>{code}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Harmonogram i czas pracy w formularzu */}
                <div className="bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-[#283548] rounded-xl p-2.5 space-y-2">
                  <div className="text-[11px] font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                    <span>Harmonogram i czas pracy</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      type="text"
                      value={newDateLabel}
                      onChange={(e) => setNewDateLabel(e.target.value)}
                      placeholder="Dziś / Sobota"
                      className="bg-white dark:bg-[#1e293b] border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-[11px]"
                    />
                    <input
                      type="time"
                      value={newStartTime}
                      onChange={(e) => setNewStartTime(e.target.value)}
                      className="bg-white dark:bg-[#1e293b] border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-[11px] tabular-nums"
                    />
                    <input
                      type="time"
                      value={newEndTime}
                      onChange={(e) => setNewEndTime(e.target.value)}
                      className="bg-white dark:bg-[#1e293b] border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-[11px] tabular-nums"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {([
                      { id: 'DAY', label: 'Dzień' },
                      { id: 'NIGHT', label: 'Noc / Wesele' },
                      { id: 'FLEX', label: 'Elastycznie' },
                    ] as const).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setNewShiftMode(s.id)}
                        className={`py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
                          newShiftMode === s.id
                            ? 'bg-amber-400 text-slate-950 border-amber-400'
                            : 'bg-white dark:bg-[#1e293b] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Preferowany sposób rozliczenia */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setNewSettlementMode('MTC_SUBACCOUNT')}
                    className={`py-2 px-2 rounded-xl border text-[10.5px] font-extrabold cursor-pointer ${
                      newSettlementMode === 'MTC_SUBACCOUNT'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white dark:bg-[#1e293b] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-[#283548]'
                    }`}
                  >
                    Rozliczenie: Subkonto MTC (ekspres)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewSettlementMode('DIRECT')}
                    className={`py-2 px-2 rounded-xl border text-[10.5px] font-extrabold cursor-pointer ${
                      newSettlementMode === 'DIRECT'
                        ? 'bg-[#0284c7] text-white border-[#0284c7]'
                        : 'bg-white dark:bg-[#1e293b] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-[#283548]'
                    }`}
                  >
                    Rozliczenie bezpośrednie
                  </button>
                </div>

                {newCountryCode === 'PL' && (
                  <div className="space-y-1">
                    <label htmlFor="new-job-voivodeship" className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                      Województwo
                    </label>
                    <select
                      id="new-job-voivodeship"
                      value={newVoivodeship}
                      onChange={(e) => setNewVoivodeship(e.target.value as 'małopolskie' | 'śląskie')}
                      className="w-full bg-white dark:bg-[#1e293b] border border-slate-300 dark:border-[#283548] rounded-xl px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                    >
                      <option value="małopolskie">Małopolskie</option>
                      <option value="śląskie">Śląskie</option>
                    </select>
                  </div>
                )}

                {/* Tryb zlecenia: bez biur pracy i fabryk */}
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                    Tryb zlecenia (czas określony — bez biur pracy)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['ONE_TIME', 'SHIFT_8H', 'NIGHT_SHIFT', 'WEEKLY_ONCE'] as GigMode[]).map(
                      (mode) => {
                        const meta = GIG_MODE_META[mode];
                        const active = newGigMode === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => {
                              setNewGigMode(mode);
                              setNewStartTime(meta.defaultStart);
                              setNewEndTime(meta.defaultEnd);
                              setNewShiftMode(meta.shiftMode);
                            }}
                            className={`py-2 px-2 rounded-xl border text-[10.5px] font-extrabold text-left cursor-pointer ${
                              active
                                ? 'bg-[#0284c7] text-white border-[#0284c7]'
                                : 'bg-white dark:bg-[#1e293b] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-[#283548]'
                            }`}
                          >
                            <div>{meta.shortLabel}</div>
                            <div className={`text-[9.5px] font-medium ${active ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'}`}>
                              {meta.defaultHours}
                            </div>
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {postModuleType === 'DAM_PRACE' ? (
                  <div className="space-y-1">
                    <label htmlFor="new-job-tag" className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                      Kategoria
                    </label>
                    <select
                      id="new-job-tag"
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      className="w-full bg-white dark:bg-[#1e293b] border border-slate-300 dark:border-[#283548] rounded-xl px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                    >
                      <option value="Malowanie / Ogród">Malowanie płotu / Ogród</option>
                      <option value="Sprzątanie / Piwnica">Sprzątanie / Piwnica / Strych</option>
                      <option value="Zastępstwo">Zastępstwo na zmianę (8 h / noc)</option>
                      <option value="Pomoc domowa">Drobna pomoc domowa / Zakupy</option>
                      <option value="Montaż / Złota rączka">Montaż mebli / Drobna naprawa</option>
                      <option value="Wesele / Event">Obsługa przyjęcia / Eventu</option>
                    </select>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label htmlFor="new-availability" className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                      Dostępność w czasie wolnym
                    </label>
                    <input
                      id="new-availability"
                      type="text"
                      placeholder="np. Popołudnia po 16:00 i weekendy"
                      value={newAvailability}
                      onChange={(e) => setNewAvailability(e.target.value)}
                      className="w-full bg-white dark:bg-[#1e293b] border border-slate-300 dark:border-[#283548] rounded-xl px-3 py-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                )}

                <label className="flex items-center gap-2 bg-slate-50 dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newAutoDelete}
                    onChange={(e) => setNewAutoDelete(e.target.checked)}
                    className="accent-emerald-600"
                  />
                  <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                    Automatycznie kasuj ogłoszenie po zrealizowaniu (zapisz w bilansie MTC OS)
                  </span>
                </label>

                <label className="flex items-center gap-2 bg-sky-50/80 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/60 rounded-xl p-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fbAutoPublishEnabled}
                    onChange={handleToggleFbAutoPublish}
                    className="accent-[#1877F2]"
                  />
                  <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                    Automatycznie publikuj ofertę na profilu FB (MTCwork) i w wybranych grupach
                    społecznościowych
                  </span>
                </label>

                {/* MANDATORY DSA & EMPLOYER CONSENT CHECKBOX */}
                <label className="flex items-start gap-2.5 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/60 rounded-xl p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={newConsentAccepted}
                    onChange={(e) => setNewConsentAccepted(e.target.checked)}
                    className="accent-[#0284c7] mt-0.5 shrink-0"
                  />
                  <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 leading-snug">
                    Akceptuję{' '}
                    <button
                      type="button"
                      onClick={(ev) => {
                        ev.preventDefault();
                        setLegalModal('TERMS');
                      }}
                      className="underline text-[#0284c7] dark:text-sky-400 font-extrabold cursor-pointer"
                    >
                      Regulamin MTC Work
                    </button>
                    , potwierdzam zgodność oferty z prawem, a w przypadku oferty zastępstwa
                    oświadczam, że posiadam zgodę pracodawcy/zleceniodawcy.
                  </span>
                </label>

                <button
                  type="submit"
                  className="w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs py-3 rounded-xl shadow-xs transition cursor-pointer"
                >
                  DODAJ OGŁOSZENIE ZA DARMO
                </button>
              </form>

              <FacebookPublishManager
                targets={fbTargets}
                autoPublishEnabled={fbAutoPublishEnabled}
                publishedPosts={fbPublishedPosts}
                graphApiConfigured={fbGraphApiConfigured}
                onToggleAutoPublish={handleToggleFbAutoPublish}
                onToggleTarget={handleToggleFbTarget}
                onAddGroupTarget={handleAddFbGroupTarget}
                onRemoveTarget={handleRemoveFbTarget}
              />

              {/* Dobrowolne wsparcie dla MTC Work (Active Datek BLIK + Disabled SMS) */}
              <section
                aria-label="Dobrowolne wsparcie prywatne dla twórcy"
                className="bg-[#FDF3DF] dark:bg-[#1e293b] border border-[#EED6A6] dark:border-[#283548] rounded-xl p-3 space-y-3"
              >
                <div className="space-y-0.5">
                  <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
                    Datek BLIK — wsparcie twórcy MTC Work
                  </h2>
                  <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-snug">
                    Dobrowolne wsparcie prywatne dla twórcy (BLIK na telefon / Revolut). Nie wpływa
                    na widoczność ogłoszeń.
                  </p>
                </div>

                {/* Osobny blok BLIK */}
                <div className="bg-white/90 dark:bg-slate-900/70 border border-amber-200 dark:border-slate-700 rounded-xl p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-slate-900 dark:text-slate-50">
                      <span className="bg-[#12161F] text-white text-[10px] font-black px-2 py-0.5 rounded">
                        bl<span className="text-rose-400">i</span>k
                      </span>
                      <span className="tabular-nums">Numer: {CREATOR_INFO.blikPhone}</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyBlik}
                      className="text-[10px] font-bold bg-amber-50 dark:bg-slate-800 hover:bg-amber-100 border border-amber-300 dark:border-slate-600 px-2 py-0.5 rounded text-slate-800 dark:text-slate-100 cursor-pointer"
                    >
                      {copiedBlik ? 'Skopiowano' : 'Kopiuj'}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[5, 10, 20].map((amount) => (
                      <button
                        key={`post-blik-${amount}`}
                        type="button"
                        onClick={() =>
                          setPaymentModalState({
                            isOpen: true,
                            mode: 'BLIK',
                            amountPln: amount,
                            job: null,
                          })
                        }
                        className="bg-white dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-slate-700 border border-amber-300 dark:border-slate-600 text-slate-900 dark:text-slate-50 font-extrabold text-xs py-2 rounded-lg transition cursor-pointer tabular-nums"
                      >
                        Datek {amount} zł
                      </button>
                    ))}
                  </div>
                </div>

                {/* Osobny blok SMS (widoczny tylko gdy włączony w panelu admina) */}
                {smsPremiumEnabled && (
                  <div className="bg-white/90 dark:bg-slate-900/70 border border-emerald-300 dark:border-emerald-700 rounded-xl p-2.5 space-y-2">
                    <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                      SMS Premium:{' '}
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        Aktywne (nr {CREATOR_INFO.smsNumber})
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[5, 10, 20].map((amount) => (
                        <button
                          key={`post-sms-${amount}`}
                          type="button"
                          onClick={() =>
                            setPaymentModalState({
                              isOpen: true,
                              mode: 'SMS',
                              amountPln: amount,
                              job: null,
                            })
                          }
                          className="bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 border border-emerald-300 dark:border-emerald-700 text-slate-900 dark:text-slate-50 font-extrabold text-xs py-2 rounded-lg cursor-pointer transition tabular-nums"
                        >
                          SMS {amount} zł
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-snug">
                  Wpłata jest dobrowolną darowizną na cele osobiste twórcy aplikacji bez świadczenia
                  wzajemnego. Portal MTC Work nie odpowiada za treść ogłoszeń ani przebieg zleceń.
                </p>
              </section>
            </div>
          )}

          {/* TAB: TARCZA PRAWNA */}
          {bottomTab === 'LEGAL_SHIELD' && (
            <div className="space-y-3 pt-1">
              <h1 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
                Tarcza Prawna i Dokumenty MTC
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Platforma działa wyłącznie jako bezpłatna tablica ogłoszeń (zgodnie z aktem DSA)
                kojarząca lokalne zlecenia i osoby szukające zajęcia w czasie wolnym.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLegalModal('TERMS')}
                  className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[#0284c7] dark:text-sky-400 mb-1" />
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-50">
                    Regulamin (DSA)
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Zasady ogłoszeń i zgód
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setLegalModal('PRIVACY')}
                  className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-[#283548] rounded-xl p-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mb-1" />
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-50">
                    Polityka Prywatności i Cookies
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    RODO, Firebase i cookies
                  </div>
                </button>
              </div>

              {/* Zero-Emission Tech & Non-Custodial Gateway Statement */}
              <section className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-xl p-3 space-y-1.5 text-xs">
                <div className="font-extrabold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>{ui.legalEcoTitle}</span>
                </div>
                <p className="text-[11px] text-emerald-900/90 dark:text-emerald-100/80 leading-relaxed">
                  {ui.legalEcoBody}
                </p>
                <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed pt-1 border-t border-emerald-200/70 dark:border-emerald-800/50">
                  {ui.legalGatewayNote}
                </p>
              </section>
            </div>
          )}

          {/* TAB: MÓJ PROFIL */}
          {bottomTab === 'PROFILE' && (
            <ProfileView
              authReady={authReady}
              userProfile={userProfile}
              isAdmin={isAdmin}
              secondAddress={secondAddress}
              onSaveSecondAddress={handleSaveSecondAddress}
              onRunPromoAgent={handleRunPromoAgent}
              loginRolePreference={loginRolePreference}
              onLoginRolePreferenceChange={setLoginRolePreference}
              onSocialLogin={handleSocialLogin}
              onSignOut={handleSignOut}
              onSaveProfile={handleSaveUserProfile}
              onPublishWorkerCard={handlePublishWorkerCardFromProfile}
              onGoToPostAd={(mod) => {
                setPostModuleType(mod);
                setNewPrice(mod === 'SZUKAM_ZAJECIA' ? '50 zł/h' : '150 ZŁ / ZLECENIE');
                setBottomTab('POST_AD');
              }}
              onOpenMtcOs={() => setBottomTab('MTC_OS')}
              onFreezeToggleJob={handleFreezeToggleJob}
              onCompleteAndDeleteJob={(id) => handleMarkCompleted(id, true)}
              isLoadingProvider={isLoadingProvider}
              authError={authError}
              myRatingSummary={myProfileRating}
              myDualRating={myDualRating}
              allReviews={reviews}
              activeNegotiationJobs={activeNegotiationJobs}
              myPostedJobs={jobs.filter(
                (j) => j.isUserPosted || (firebaseUser && j.ownerUid === firebaseUser.uid)
              )}
              completions={completions}
              chatsByJobId={chatsByJobId}
              onOpenChat={handleOpenChat}
              onOpenReview={(job) => setReviewJob(job)}
              onOpenLegal={(t) => setLegalModal(t)}
              walletPanel={
                <SubAccountWalletPanel
                  wallet={wallet}
                  onTopUp={handleWalletTopUp}
                  onSavePreferences={handleSaveWalletPreferences}
                  onTriggerPayout={handleTriggerWalletPayout}
                />
              }
              schedulePanel={
                <WorkSchedulePanel
                  jobs={jobs}
                  onCheckIn={handleCheckInJob}
                  onCheckOut={handleCheckOutJob}
                  onOpenChat={handleOpenChat}
                  onQuickSettle={(job) =>
                    setSettleModalState({
                      job,
                      agreedAmountPln: job.finalizedAmountPln ?? job.baseAmountPln,
                    })
                  }
                />
              }
            />
          )}

          {/* TAB: CENTRALNA APLIKACJA MTC OS */}
          {bottomTab === 'MTC_OS' && (
            <MtcOsCentralView
              isAdmin={isAdmin}
              userEmail={firebaseUser?.email || userProfile?.email}
              secondAddress={secondAddress}
              onSaveSecondAddress={handleSaveSecondAddress}
              onRunPromoAgent={handleRunPromoAgent}
              jobs={jobs}
              completions={completions}
              payments={payments}
              agents={agents}
              publicProfiles={publicProfiles}
              adminUsers={adminUsers}
              autoDeletePolicy={autoDeletePolicy}
              onToggleAutoDeletePolicy={() => {
                setAutoDeletePolicy((prev) => !prev);
                showToast(
                  !autoDeletePolicy
                    ? 'Włączono automatyczne kasowanie po realizacji.'
                    : 'Wyłączono automatyczne kasowanie po realizacji.'
                );
              }}
              smsPremiumEnabled={smsPremiumEnabled}
              onToggleSmsPremium={handleToggleSmsPremium}
              onToggleAgentStatus={handleToggleAgentStatus}
              onToggleAgentMode={handleToggleAgentMode}
              onAddAgent={handleAddAgent}
              onRunAgentCleanup={handleRunAgentCleanup}
              onFreezeToggleJob={handleFreezeToggleJob}
              onCompleteAndDeleteJob={(id) => handleMarkCompleted(id, true)}
              onOpenAuth={() => setShowAuthModal(true)}
              abroadReport={abroadReport}
              isSyncingAbroad={isSyncingAbroad}
              onSyncAbroadNow={() => void handleSyncAbroadOffers()}
              fbTargets={fbTargets}
              fbAutoPublishEnabled={fbAutoPublishEnabled}
              fbPublishedPosts={fbPublishedPosts}
              fbGraphApiConfigured={fbGraphApiConfigured}
              onToggleFbAutoPublish={handleToggleFbAutoPublish}
              onToggleFbTarget={handleToggleFbTarget}
              onAddFbGroupTarget={handleAddFbGroupTarget}
              onRemoveFbTarget={handleRemoveFbTarget}
              mtcosLedger={mtcosLedger}
              onSaveLedgerPolicy={handleSaveLedgerPolicy}
              onRecordLedgerEntry={handleRecordLedgerEntry}
              onToggleVerifyMonth={handleToggleVerifyMonth}
              freeMonthlyLimit={postingQuota?.freeMonthlyLimit ?? 3}
              onUpdateFreeMonthlyLimit={handleUpdateGlobalFreeLimit}
            />
          )}
        </main>

        {/* STICKY BOTTOM NAVIGATION — account, language and app controls live in the three-dot menu */}
        <div className="sticky bottom-0 z-40 border-t border-cyan-300/20 bg-white/90 dark:bg-[#050d1e]/88 backdrop-blur-2xl shadow-[0_-8px_32px_rgba(2,8,23,0.28)]">
          {isQuickMenuOpen && (
            <div className="absolute bottom-full left-2 right-2 mb-2 z-50 overflow-hidden rounded-3xl border border-cyan-300/30 bg-white/95 dark:bg-[#07162d]/96 backdrop-blur-2xl shadow-[0_18px_60px_rgba(0,0,0,0.48)]">
              <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-cyan-300/15 px-4 py-3">
                <div className="min-w-0">
                  <div className="text-[12px] font-black tracking-wide text-slate-900 dark:text-white">CENTRUM MTC WORK</div>
                  <div className="text-[10px] text-slate-500 dark:text-cyan-100/65">Konto · język · ustawienia</div>
                </div>
                <button type="button" onClick={() => setIsQuickMenuOpen(false)} aria-label="Zamknij menu" className="w-8 h-8 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-cyan-100 flex items-center justify-center">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 p-3">
                <button type="button" onClick={() => { setIsQuickMenuOpen(false); if (userProfile) setBottomTab('PROFILE'); else { setLoginRolePreference(activeModule); setShowAuthModal(true); } }} className="col-span-2 flex items-center gap-3 rounded-2xl border border-cyan-300/25 bg-cyan-50/70 dark:bg-cyan-950/30 px-3 py-3 text-left">
                  {userProfile?.photoURL ? <img src={userProfile.photoURL} alt="" className="h-9 w-9 rounded-full object-cover" referrerPolicy="no-referrer" /> : <span className="h-9 w-9 rounded-full bg-cyan-400/20 text-cyan-700 dark:text-cyan-200 flex items-center justify-center"><User className="h-4 w-4" /></span>}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] font-black text-slate-900 dark:text-white">{userProfile?.displayName || 'Zaloguj się / utwórz konto'}</span>
                    <span className="block text-[10px] text-slate-500 dark:text-cyan-100/65">{userProfile ? 'Otwórz profil użytkownika' : 'Dostęp do profilu i komunikacji'}</span>
                  </span>
                  {userProfile ? <User className="h-4 w-4 text-cyan-500" /> : <LogIn className="h-4 w-4 text-cyan-500" />}
                </button>

                <button type="button" onClick={() => { setShowNotificationsModal(true); setIsQuickMenuOpen(false); }} className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-2.5 text-[10px] font-bold text-slate-800 dark:text-cyan-100">
                  <Bell className="h-4 w-4" /> Powiadomienia
                  {unreadNotificationsCount > 0 && <span className="ml-auto rounded-full bg-rose-500 px-1.5 py-0.5 text-[9px] text-white">{unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}</span>}
                </button>
                <button type="button" onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))} className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-2.5 text-[10px] font-bold text-slate-800 dark:text-cyan-100">
                  {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />} {theme === 'dark' ? 'Jasny motyw' : 'Ciemny motyw'}
                </button>
                <button type="button" onClick={() => { setShowAvatarShop(true); setIsQuickMenuOpen(false); }} className="flex items-center gap-2 rounded-xl border border-cyan-300/30 bg-cyan-50/70 dark:bg-cyan-400/10 px-3 py-2.5 text-[10px] font-bold text-slate-800 dark:text-cyan-100">
                  <Sparkles className="h-4 w-4" /> Awatar / Marketplace Dillo
                </button>
                <button type="button" onClick={() => { setShowTranslator(true); setIsQuickMenuOpen(false); }} className="flex items-center gap-2 rounded-xl border border-cyan-300/30 bg-cyan-50/70 dark:bg-cyan-400/10 px-3 py-2.5 text-[10px] font-bold text-slate-800 dark:text-cyan-100">
                  <Languages className="h-4 w-4" /> Kontakt MTC / Translator
                </button>
                {isAdmin && <button type="button" onClick={() => { setBottomTab('MTC_OS'); setIsQuickMenuOpen(false); }} className="flex items-center gap-2 rounded-xl border border-amber-300/30 bg-amber-50/70 dark:bg-amber-400/10 px-3 py-2.5 text-[10px] font-black text-amber-800 dark:text-amber-200"><Cpu className="h-4 w-4" /> MTC OS</button>}
                {userProfile && <button type="button" onClick={() => { setIsQuickMenuOpen(false); void handleSignOut(); }} className="flex items-center gap-2 rounded-xl border border-rose-300/25 px-3 py-2.5 text-[10px] font-bold text-rose-600 dark:text-rose-300"><LogOut className="h-4 w-4" /> Wyloguj</button>}
              </div>

              <div className="border-t border-slate-200/70 dark:border-cyan-300/15 px-3 py-3">
                <div className="mb-2 flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-cyan-100/65"><Languages className="h-3.5 w-3.5" /> Język aplikacji</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['pl','en','de','fr','nl','se','no'] as AppLanguage[]).map((lang) => {
                    const meta = { pl: ['PL','Polski'], en: ['GB','English'], de: ['DE','Deutsch'], fr: ['FR','Français'], nl: ['NL','Nederlands'], se: ['SE','Svenska'], no: ['NO','Norsk'] }[lang];
                    return <button key={lang} type="button" onClick={() => setAppLang(lang)} className={`rounded-xl border px-2 py-2 text-[10px] font-extrabold transition ${appLang === lang ? 'border-cyan-400 bg-cyan-100 text-slate-950 dark:bg-cyan-300 dark:text-slate-950' : 'border-slate-200 bg-white/70 text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-cyan-100'}`}><span className="block">{meta[0]}</span><span className="block truncate text-[9px] font-medium">{meta[1]}</span></button>;
                  })}
                </div>
              </div>
            </div>
          )}

          <nav aria-label="Nawigacja główna" hidden={gameLive} className="grid grid-cols-4 py-1.5 text-[10px] font-semibold">
            <button type="button" onClick={() => { setBottomTab('MAP_JOBS'); setIsQuickMenuOpen(false); }} className={`flex flex-col items-center gap-0.5 py-1 transition cursor-pointer ${bottomTab === 'MAP_JOBS' ? 'text-[#0284c7] dark:text-cyan-300 font-extrabold' : 'text-slate-500 dark:text-slate-400 hover:text-cyan-200'}`}>
              <MapIcon className="w-4 h-4" /><span>{ui.tabMap}</span>
            </button>
            <button type="button" onClick={() => { setPostModuleType(activeModule); setBottomTab('POST_AD'); setIsQuickMenuOpen(false); }} className={`flex flex-col items-center gap-0.5 py-1 transition cursor-pointer ${bottomTab === 'POST_AD' ? 'text-[#0284c7] dark:text-cyan-300 font-extrabold' : 'text-slate-500 dark:text-slate-400 hover:text-cyan-200'}`}>
              <PlusCircle className="w-4 h-4" /><span>{ui.tabPost}</span>
            </button>
            <button type="button" onClick={() => { setBottomTab('LEGAL_SHIELD'); setIsQuickMenuOpen(false); }} className={`flex flex-col items-center gap-0.5 py-1 transition cursor-pointer ${bottomTab === 'LEGAL_SHIELD' ? 'text-[#0284c7] dark:text-cyan-300 font-extrabold' : 'text-slate-500 dark:text-slate-400 hover:text-cyan-200'}`}>
              <Shield className="w-4 h-4" /><span>{ui.tabLegal}</span>
            </button>
            <button type="button" onClick={() => setIsQuickMenuOpen((prev) => !prev)} aria-expanded={isQuickMenuOpen} aria-label="Menu główne, konto i ustawienia" className={`flex flex-col items-center gap-0.5 py-1 transition cursor-pointer ${isQuickMenuOpen || bottomTab === 'PROFILE' || bottomTab === 'MTC_OS' ? 'text-[#0284c7] dark:text-cyan-300 font-extrabold' : 'text-slate-500 dark:text-slate-400 hover:text-cyan-200'}`}>
              <MoreVertical className="w-5 h-5" /><span>Menu</span>
            </button>
          </nav>

          <footer hidden={gameLive} className="px-3.5 py-1.5 border-t border-slate-100 dark:border-cyan-400/15 bg-slate-50 dark:bg-[#040a18] text-center space-y-0.5">
            <div className="text-[10px] text-slate-600 dark:text-slate-400">
              MTC WORK &amp; CREW &copy; 2026
            </div>
            <div className="text-[10px] text-slate-600 dark:text-slate-400">
              MTC MicroTechCorpo &middot; tel.{' '}
              <a href={`tel:+48${MTC_CONTACT_PHONE}`} className="font-bold text-[#0284c7] dark:text-sky-400 hover:underline">
                {MTC_CONTACT_PHONE_DISPLAY} (PL)
              </a>{' '}
              &middot;{' '}
              <a href={`mailto:${MTC_CONTACT_EMAIL}`} className="font-bold text-[#0284c7] dark:text-sky-400 hover:underline">
                {MTC_CONTACT_EMAIL}
              </a>
            </div>
            <button
              type="button"
              onClick={() => setShowTranslator(true)}
              className="text-[10px] font-semibold text-[#0284c7] dark:text-sky-400 hover:underline cursor-pointer"
            >
              Kontakt w Twoim języku: profil MTC z translatorem wiadomości i rozmów
            </button>
            <div className="flex items-center justify-center gap-2.5 text-[10px] font-semibold text-[#0284c7] dark:text-sky-400">
              <button
                type="button"
                onClick={() => setLegalModal('TERMS')}
                className="hover:underline cursor-pointer"
              >
                Regulamin (DSA)
              </button>
              <span className="text-slate-400 dark:text-slate-600">&bull;</span>
              <button
                type="button"
                onClick={() => setLegalModal('PRIVACY')}
                className="hover:underline cursor-pointer"
              >
                Polityka Prywatności i Cookies
              </button>
            </div>
          </footer>
        </div>

        {/* EXPANDED BLIK & SMS ACCELERATED PAYMENT MODAL */}
        <BlikPaymentModal
          isOpen={paymentModalState.isOpen}
          initialMode={paymentModalState.mode}
          initialAmountPln={paymentModalState.amountPln}
          smsPremiumEnabled={smsPremiumEnabled}
          contextJob={paymentModalState.job}
          copiedBlik={copiedBlik}
          onCopyBlik={handleCopyBlik}
          onConfirmPayment={handleConfirmPayment}
          onClose={() =>
            setPaymentModalState((prev) => ({ ...prev, isOpen: false }))
          }
        />

        {/* QUICK CONTACT OFFER MODAL */}
        <ContactOfferModal
          job={contactModalJob}
          initialNotice={contactModalNotice}
          onClose={() => {
            setContactModalJob(null);
            setContactModalNotice(null);
          }}
          onSendMessage={(jobId, text) => handleSendMessage(jobId, { text })}
          onOpenFullChat={(job) => handleOpenChat(job)}
        />

        {/* ROLE-SEPARATED JOB NOTIFICATIONS MODAL */}
        <NotificationsModal
          isOpen={showNotificationsModal}
          isLoggedIn={Boolean(userProfile)}
          defaultRoleTab={userProfile?.activeRole ?? activeModule}
          notifications={notifications}
          onClose={() => setShowNotificationsModal(false)}
          onMarkRead={handleMarkNotificationRead}
          onMarkAllRead={handleMarkAllNotificationsRead}
          onJumpToJob={(jobId, roleTab) => {
            setShowNotificationsModal(false);
            if (roleTab) setActiveModule(roleTab);
            if (jobId) setSelectedPinJobId(jobId);
            setBottomTab('MAP_JOBS');
          }}
          onOpenAuth={() => {
            setLoginRolePreference(activeModule);
            setShowAuthModal(true);
          }}
        />

        {/* IN-APP CHAT & PRICE/TIMING NEGOTIATION MODAL */}
        {activeChatJob && (
          <ChatNegotiationModal
            job={activeChatJob}
            thread={chatsByJobId[activeChatJob.id] || createInitialThreadForJob(activeChatJob)}
            partnerAvgRating={getRatingSummary(activeChatJob.counterpartyName).avg}
            partnerReviewCount={getRatingSummary(activeChatJob.counterpartyName).count}
            onClose={() => setActiveChatJobId(null)}
            onSendMessage={handleSendMessage}
            onAcceptProposal={handleAcceptProposal}
            onFinalizeBasePrice={handleFinalizeBasePrice}
            onAcceptTimingProposal={handleAcceptTimingProposal}
            onFinalizeTiming={handleFinalizeTiming}
            onMarkCompleted={(id) => handleMarkCompleted(id)}
            onOpenReview={(job) => setReviewJob(job)}
            onOpenProfile={(name, role) => setInspectProfile({ name, role })}
            onOpenSettle={(job, agreedAmountPln) =>
              setSettleModalState({ job, agreedAmountPln })
            }
            myDisplayName={activeUserDisplayName}
            onOpenTerms={() => setLegalModal('TERMS')}
          />
        )}

        {/* EXPRESS SUB-ACCOUNT / DIRECT SETTLEMENT MODAL */}
        <ExpressSettlementModal
          job={settleModalState.job}
          agreedAmountPln={settleModalState.agreedAmountPln}
          wallet={wallet}
          quotaExhausted={Boolean(postingQuota && !postingQuota.isUnlimitedActive && postingQuota.totalRemaining <= 0)}
          onClose={() => setSettleModalState({ job: null })}
          onConfirmSettle={handleSettleJobExpress}
        />

        {/* RATINGS & REVIEWS MODAL */}
        <ReviewModal
          job={reviewJob}
          currentUserName={activeUserDisplayName}
          existingReviews={reviews}
          onClose={() => setReviewJob(null)}
          onSubmitReview={handleSubmitReview}
        />

        {/* COUNTERPARTY / WORKER PROFILE MODAL */}
        <CounterpartyProfileModal
          profileName={inspectProfile?.name ?? null}
          roleLabel={inspectProfile?.role}
          reviews={reviews}
          onClose={() => setInspectProfile(null)}
        />

        {/* MARKETPLACE AWATARA — zakładka/menu, nie strona główna */}
        {showAvatarShop && (
          <div className="fixed inset-0 z-[55] overflow-y-auto bg-[#040a18]/97 p-3 backdrop-blur-xl" role="dialog" aria-modal="true" aria-label="Marketplace awatara Dillo">
            <div className="mx-auto w-full max-w-[440px] space-y-2">
              <button type="button" onClick={() => setShowAvatarShop(false)}
                className="rounded-xl border border-cyan-300/40 bg-cyan-300/10 px-3 py-2 text-xs font-black text-cyan-100 cursor-pointer">
                ← Wróć do mapki
              </button>
              <AvatarWardrobeShop embedded />
            </div>
          </div>
        )}

        {/* KONTAKT MTC + LIVE TRANSLATOR — profil z translatorem, bez kluczy API */}
        {showTranslator && (
          <div className="fixed inset-0 z-[55] overflow-y-auto bg-[#040a18]/97 p-3 backdrop-blur-xl" role="dialog" aria-modal="true" aria-label="Kontakt MTC Work and Crew — profil z translatorem">
            <div className="mx-auto w-full max-w-[440px] space-y-2">
              <button type="button" onClick={() => setShowTranslator(false)}
                className="rounded-xl border border-cyan-300/40 bg-cyan-300/10 px-3 py-2 text-xs font-black text-cyan-100 cursor-pointer">
                ← Wróć do mapki
              </button>
              <MtcContactProfile />
            </div>
          </div>
        )}

        {/* CYFROWY PANEL LOGOWANIA */}
        <AuthPanelModal
          isOpen={showAuthModal}
          onClose={() => {
            setShowAuthModal(false);
            setAuthError(null);
            setAuthNotice(null);
          }}
          selectedRole={loginRolePreference}
          onSelectRole={setLoginRolePreference}
          onSocialLogin={handleSocialLogin}
          isLoadingProvider={isLoadingProvider}
          isEmailLoading={isEmailLoading}
          authError={authError}
          authNotice={authNotice}
          language={appLang}
          onChangeLanguage={setAppLang}
          onEmailLogin={handleEmailLogin}
          onEmailRegister={handleEmailRegister}
          onPasswordReset={handlePasswordReset}
          onEnterAsGuest={() => {
            try {
              sessionStorage.setItem('mtc_guest_entered', 'true');
            } catch {
              // Ignore
            }
            setShowAuthModal(false);
            setShowLandingGate(false);
          }}
          onOpenLegal={(type) => setLegalModal(type)}
        />

        {/* LEGAL DOCUMENTS MODAL */}
        <LegalModal type={legalModal} onClose={() => setLegalModal(null)} />
      </div>
    </div>
  );
}
