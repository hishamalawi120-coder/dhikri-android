import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Home,
  Moon,
  Settings as SettingsIcon,
  Sparkles,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import { ADHKAR_ITEMS } from './data/adhkar';
import { AddDhikrModal } from './components/AddDhikrModal';
import { AdhkarLibraryView } from './components/AdhkarLibraryView';
import { DhikrFocusModal } from './components/DhikrFocusModal';
import { HomeView } from './components/HomeView';
import { SettingsView } from './components/SettingsView';
import { StatsFavoritesView } from './components/StatsFavoritesView';
import { TasbihView } from './components/TasbihView';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  AppSettings,
  CategoryId,
  DhikriPersistedState,
  DhikrItem,
} from './types/dhikri';
import { getTodayKey } from './utils/dates';
import {
  BrowserPermissionState,
  canSendNotificationNow,
  dispatchDhikrSystemNotification,
  getNotificationPermission,
  pickNonRepeatingDhikr,
  requestNotificationPermission,
} from './utils/notifications';
import { playSereneChime, triggerSubtleHaptic } from './utils/sound';
import { loadPersistedState, savePersistedState } from './utils/storage';

type ActiveTab = 'home' | 'library' | 'tasbih' | 'stats' | 'settings';

export default function App() {
  const [state, setState] = useState<DhikriPersistedState>(() => loadPersistedState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [libraryCategory, setLibraryCategory] = useState<CategoryId | 'favorites'>('morning');
  const [focusedDhikrId, setFocusedDhikrId] = useState<string | null>(null);
  const [showAddDhikrModal, setShowAddDhikrModal] = useState(false);
  const [activeBannerDhikr, setActiveBannerDhikr] = useState<DhikrItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [permissionState, setPermissionState] = useState<BrowserPermissionState>(() =>
    getNotificationPermission()
  );

  const isOnline = useOnlineStatus();

  // Persist every state change locally
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  // Sync dark/light theme on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        state.settings.theme === 'dark' ? '#071510' : '#0B3B2B'
      );
    }
  }, [state.settings.theme]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2800);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Handle opening specific Dhikr from URL (?dhikrId=...) or Service Worker message
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialDhikrId = params.get('dhikrId');
    if (initialDhikrId && ADHKAR_ITEMS.some((d) => d.id === initialDhikrId)) {
      setFocusedDhikrId(initialDhikrId);
      window.history.replaceState({}, '', window.location.pathname);
    }

    const handleSwMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'OPEN_DHIKR' && event.data.dhikrId) {
        setFocusedDhikrId(event.data.dhikrId);
      }
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }
    return () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
    };
  }, []);

  const triggerReminder = useCallback(
    async (forcedCategory?: CategoryId, isManualTest: boolean = false) => {
      const dhikr = pickNonRepeatingDhikr(
        state.settings.notificationCategories,
        state.recentNotifiedIds,
        forcedCategory,
        state.customAdhkar
      );

      setActiveBannerDhikr(dhikr);

      setState((prev) => {
        const nextRecent = [dhikr.id, ...prev.recentNotifiedIds].slice(0, 12);
        const logEntry = {
          id: `log_${Date.now()}`,
          dhikrId: dhikr.id,
          title: dhikr.title,
          text: dhikr.text,
          timestamp: Date.now(),
        };
        return {
          ...prev,
          recentNotifiedIds: nextRecent,
          lastNotificationAt: isManualTest ? prev.lastNotificationAt : Date.now(),
          notificationHistory: [logEntry, ...prev.notificationHistory].slice(0, 30),
        };
      });

      await dispatchDhikrSystemNotification(
        dhikr,
        state.settings.soundMode === 'chime',
        (id) => setFocusedDhikrId(id)
      );
    },
    [
      state.settings.notificationCategories,
      state.settings.soundMode,
      state.recentNotifiedIds,
      state.customAdhkar,
    ]
  );

  // Background/active periodic & scheduled reminder engine
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const gate = canSendNotificationNow(state.settings, now);
      if (!gate.allowed) return;

      const todayKey = getTodayKey(now);
      const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;

      // 1. Check daily scheduled alarms first
      const dueSlot = state.settings.dailySchedules.find(
        (slot) =>
          slot.enabled &&
          slot.time === currentHHMM &&
          state.lastScheduledSlotDate[slot.id] !== todayKey
      );

      if (dueSlot) {
        setState((prev) => ({
          ...prev,
          lastScheduledSlotDate: {
            ...prev.lastScheduledSlotDate,
            [dueSlot.id]: todayKey,
          },
        }));
        triggerReminder(dueSlot.categoryId, false);
        return;
      }

      // 2. Check periodic interval
      const intervalMs = Math.max(5, state.settings.intervalMinutes) * 60 * 1000;
      const lastAt = state.lastNotificationAt;
      if (lastAt === null) {
        // Initialize anchor timestamp on first active run so it fires after 1 full interval
        setState((prev) => ({ ...prev, lastNotificationAt: Date.now() }));
        return;
      }

      if (Date.now() - lastAt >= intervalMs) {
        triggerReminder(undefined, false);
      }
    };

    const timer = setInterval(checkReminders, 20000);
    return () => clearInterval(timer);
  }, [state.settings, state.lastNotificationAt, state.lastScheduledSlotDate, triggerReminder]);

  const todayKey = getTodayKey();
  const todayRecord = state.dailyRecords[todayKey] ?? {
    dateKey: todayKey,
    dhikrCompletions: 0,
    tasbihCount: 0,
    completedDhikrIds: [],
  };

  // Deterministic daily featured Dhikr based on day of year
  const featuredDhikr = useMemo(() => {
    const now = new Date();
    const dayIndex = Math.floor(now.getTime() / (1000 * 60 * 60 * 24));
    return ADHKAR_ITEMS[dayIndex % ADHKAR_ITEMS.length];
  }, []);

  const recordDhikrCompletion = useCallback((dhikr: DhikrItem) => {
    triggerSubtleHaptic(22);
    const key = getTodayKey();
    setState((prev) => {
      const rec = prev.dailyRecords[key] ?? {
        dateKey: key,
        dhikrCompletions: 0,
        tasbihCount: 0,
        completedDhikrIds: [],
      };
      const alreadyDoneToday = rec.completedDhikrIds.includes(dhikr.id);
      return {
        ...prev,
        dhikrTapProgress: {
          ...prev.dhikrTapProgress,
          [dhikr.id]: dhikr.repeat,
        },
        dailyRecords: {
          ...prev.dailyRecords,
          [key]: {
            ...rec,
            dhikrCompletions: rec.dhikrCompletions + 1,
            completedDhikrIds: alreadyDoneToday
              ? rec.completedDhikrIds
              : [...rec.completedDhikrIds, dhikr.id],
          },
        },
      };
    });
    showToast('تقبّل الله طاعتك، تم تسجيل الذكر');
  }, [showToast]);

  const handleTapDhikrCount = useCallback(
    (dhikr: DhikrItem) => {
      triggerSubtleHaptic(15);
      const current = state.dhikrTapProgress[dhikr.id] ?? 0;
      const next = Math.min(dhikr.repeat, current + 1);
      if (next >= dhikr.repeat) {
        recordDhikrCompletion(dhikr);
      } else {
        setState((prev) => ({
          ...prev,
          dhikrTapProgress: {
            ...prev.dhikrTapProgress,
            [dhikr.id]: next,
          },
        }));
      }
    },
    [state.dhikrTapProgress, recordDhikrCompletion]
  );

  const handleResetSingleDhikr = useCallback((dhikrId: string) => {
    setState((prev) => ({
      ...prev,
      dhikrTapProgress: {
        ...prev.dhikrTapProgress,
        [dhikrId]: 0,
      },
    }));
  }, []);

  const handleToggleFavorite = useCallback(
    (dhikrId: string) => {
      triggerSubtleHaptic(14);
      setState((prev) => {
        const exists = prev.favorites.includes(dhikrId);
        const nextFavs = exists
          ? prev.favorites.filter((id) => id !== dhikrId)
          : [...prev.favorites, dhikrId];
        return { ...prev, favorites: nextFavs };
      });
    },
    []
  );

  const handleShareDhikr = useCallback(
    async (dhikr: DhikrItem) => {
      const shareText = `${dhikr.text}\n\nالمصدر: ${dhikr.source}\n— عبر تطبيق ذِكري`;
      try {
        if (navigator.share) {
          await navigator.share({
            title: `ذِكري — ${dhikr.title}`,
            text: shareText,
          });
          return;
        }
      } catch {
        // Fallback to clipboard
      }

      try {
        await navigator.clipboard.writeText(shareText);
        showToast('تم نسخ الذكر إلى الحافظة لمشاركته');
      } catch {
        showToast('تعذّر نسخ الذكر تلقائياً');
      }
    },
    [showToast]
  );

  const handleTasbihIncrement = useCallback(() => {
    triggerSubtleHaptic(18);
    const key = getTodayKey();
    setState((prev) => {
      const rec = prev.dailyRecords[key] ?? {
        dateKey: key,
        dhikrCompletions: 0,
        tasbihCount: 0,
        completedDhikrIds: [],
      };
      return {
        ...prev,
        tasbihSessionCount: prev.tasbihSessionCount + 1,
        tasbihTotalLifetime: prev.tasbihTotalLifetime + 1,
        dailyRecords: {
          ...prev.dailyRecords,
          [key]: {
            ...rec,
            tasbihCount: rec.tasbihCount + 1,
          },
        },
      };
    });
  }, []);

  const handleTasbihReset = useCallback(() => {
    setState((prev) => ({ ...prev, tasbihSessionCount: 0 }));
    showToast('تم تصفير عداد الجلسة');
  }, [showToast]);

  const handleUpdateSettings = useCallback((partial: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...partial,
      },
    }));
  }, []);

  const handleRequestPermission = useCallback(async () => {
    const res = await requestNotificationPermission();
    setPermissionState(res);
    if (res === 'granted') {
      playSereneChime();
      showToast('تم تفعيل إذن الإشعارات بنجاح');
    } else if (res === 'denied') {
      showToast('تم رفض الإذن من المتصفح، يمكنك استخدام التذكير داخل التطبيق');
    }
  }, [showToast]);

  const handleResetAllStats = useCallback(() => {
    setState((prev) => ({
      ...prev,
      dailyRecords: {},
      dhikrTapProgress: {},
      tasbihTotalLifetime: 0,
      tasbihSessionCount: 0,
    }));
    showToast('تمت إعادة ضبط جميع الإحصائيات');
  }, [showToast]);

  const handleAddCustomDhikr = useCallback(
    (newDhikr: DhikrItem) => {
      setState((prev) => ({
        ...prev,
        customAdhkar: [newDhikr, ...prev.customAdhkar],
      }));
      if (activeTab === 'library') {
        setLibraryCategory(newDhikr.categoryId);
      }
      showToast('تمت إضافة الذكر وظهوره على الشاشة');
    },
    [activeTab, showToast]
  );

  const handleDeleteCustomDhikr = useCallback(
    (dhikrId: string) => {
      setState((prev) => ({
        ...prev,
        customAdhkar: prev.customAdhkar.filter((d) => d.id !== dhikrId),
        favorites: prev.favorites.filter((id) => id !== dhikrId),
      }));
      if (focusedDhikrId === dhikrId) {
        setFocusedDhikrId(null);
      }
      showToast('تم حذف الذكر المضاف');
    },
    [focusedDhikrId, showToast]
  );

  const focusedDhikr = useMemo(
    () =>
      [...state.customAdhkar, ...ADHKAR_ITEMS].find((d) => d.id === focusedDhikrId) ?? null,
    [state.customAdhkar, focusedDhikrId]
  );

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'الرئيسية', icon: <Home className="w-5 h-5" /> },
    { id: 'library', label: 'الأذكار', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'tasbih', label: 'المسبحة', icon: <Sparkles className="w-5 h-5" /> },
    { id: 'stats', label: 'إنجازي', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'settings', label: 'الإعدادات', icon: <SettingsIcon className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F5] text-[#111C18] dark:bg-[#071510] dark:text-[#EEF3F0] transition-colors duration-200">
      {/* Desktop Top Navigation Bar (Strict 3-zone contract) */}
      <header className="hidden md:block border-b border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white/85 dark:bg-[#091A14]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Title */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="font-dhikr text-2xl font-bold text-[#0B3B2B] dark:text-[#D4B16A] whitespace-nowrap shrink-0"
          >
            ذِكري
          </button>

          {/* Zone 2: Clean Text Navigation Links */}
          <nav className="flex items-center gap-6" aria-label="التنقل الرئيسي">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'border-[#0B3B2B] text-[#0B3B2B] dark:border-[#C8A253] dark:text-[#D4B16A]'
                      : 'border-transparent text-[#4A6158] hover:text-[#111C18] dark:text-[#9CB2A8] dark:hover:text-[#EEF3F0]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <button
            type="button"
            onClick={() =>
              handleUpdateSettings({
                theme: state.settings.theme === 'dark' ? 'light' : 'dark',
              })
            }
            className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#0B3B2B] text-white dark:bg-[#C8A253] dark:text-[#071510] text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
          >
            {state.settings.theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4" />
                <span>الوضع النهاري</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4" />
                <span>الوضع الليلي</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Mobile Compact Header (Non-sticky so fixed bottom bar keeps sticky <= 15%) */}
      <header className="md:hidden px-4 h-12 flex items-center justify-between border-b border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#091A14]">
        <span className="font-dhikr text-xl font-bold text-[#0B3B2B] dark:text-[#D4B16A]">
          ذِكري
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => triggerReminder(undefined, true)}
            aria-label="إرسال تذكير بذكر"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#0B3B2B] dark:text-[#D4B16A]"
          >
            <Bell className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() =>
              handleUpdateSettings({
                theme: state.settings.theme === 'dark' ? 'light' : 'dark',
              })
            }
            aria-label="تبديل المظهر"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#0B3B2B] dark:text-[#D4B16A]"
          >
            {state.settings.theme === 'dark' ? (
              <Sun className="w-5 h-5" />
            ) : (
              <Moon className="w-5 h-5" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        {activeTab === 'home' && (
          <HomeView
            todayDhikrCount={todayRecord.dhikrCompletions}
            todayTasbihCount={todayRecord.tasbihCount}
            notificationsEnabled={state.settings.notificationsEnabled}
            intervalMinutes={state.settings.intervalMinutes}
            featuredDhikr={featuredDhikr}
            isFeaturedFavorite={state.favorites.includes(featuredDhikr.id)}
            isFeaturedCompleted={todayRecord.completedDhikrIds.includes(featuredDhikr.id)}
            customAdhkar={state.customAdhkar}
            dhikrTapProgress={state.dhikrTapProgress}
            favorites={state.favorites}
            fontSize={state.settings.fontSize}
            onSelectCategory={(cat) => {
              setLibraryCategory(cat);
              setActiveTab('library');
            }}
            onOpenTasbih={() => setActiveTab('tasbih')}
            onOpenSettings={() => setActiveTab('settings')}
            onCompleteFeatured={recordDhikrCompletion}
            onTapDhikrCount={handleTapDhikrCount}
            onResetSingleDhikr={handleResetSingleDhikr}
            onToggleFavorite={handleToggleFavorite}
            onShareDhikr={handleShareDhikr}
            onTriggerInstantReminder={() => triggerReminder(undefined, true)}
            onOpenAddDhikr={() => setShowAddDhikrModal(true)}
            onDeleteCustomDhikr={handleDeleteCustomDhikr}
          />
        )}

        {activeTab === 'library' && (
          <AdhkarLibraryView
            selectedCategory={libraryCategory}
            onChangeCategory={setLibraryCategory}
            customAdhkar={state.customAdhkar}
            dhikrTapProgress={state.dhikrTapProgress}
            favorites={state.favorites}
            fontSize={state.settings.fontSize}
            onTapCount={handleTapDhikrCount}
            onCompleteAll={recordDhikrCompletion}
            onResetSingle={handleResetSingleDhikr}
            onToggleFavorite={handleToggleFavorite}
            onShare={handleShareDhikr}
            onOpenAddDhikr={() => setShowAddDhikrModal(true)}
            onDeleteCustomDhikr={handleDeleteCustomDhikr}
          />
        )}

        {activeTab === 'tasbih' && (
          <TasbihView
            selectedTasbihId={state.selectedTasbihId}
            sessionCount={state.tasbihSessionCount}
            dailyGoal={state.tasbihDailyGoal}
            todayTasbihCount={todayRecord.tasbihCount}
            lifetimeTotal={state.tasbihTotalLifetime}
            fontSize={state.settings.fontSize}
            onSelectPreset={(id) =>
              setState((prev) => ({ ...prev, selectedTasbihId: id }))
            }
            onIncrement={handleTasbihIncrement}
            onResetSession={handleTasbihReset}
            onUpdateGoal={(goal) =>
              setState((prev) => ({ ...prev, tasbihDailyGoal: goal }))
            }
          />
        )}

        {activeTab === 'stats' && (
          <StatsFavoritesView
            dailyRecords={state.dailyRecords}
            customAdhkar={state.customAdhkar}
            favorites={state.favorites}
            tasbihTotalLifetime={state.tasbihTotalLifetime}
            fontSize={state.settings.fontSize}
            onToggleFavorite={handleToggleFavorite}
            onShareDhikr={handleShareDhikr}
            onOpenDhikr={(id) => setFocusedDhikrId(id)}
            onResetAllStats={handleResetAllStats}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={state.settings}
            permissionState={permissionState}
            notificationHistory={state.notificationHistory}
            onUpdateSettings={handleUpdateSettings}
            onRequestPermission={handleRequestPermission}
            onSendTestNotification={() => triggerReminder(undefined, true)}
            onOpenDhikrFromLog={(id) => setFocusedDhikrId(id)}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Thumb-Zone Tab Bar (64px <= 15% of viewport) */}
      <nav
        aria-label="التنقل السفلي"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#091A14]/95 backdrop-blur-md border-t border-[#0B3B2B]/12 dark:border-[#C8A253]/20 grid grid-cols-5 items-center"
      >
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`h-full flex flex-col items-center justify-center gap-1 transition-colors ${
                active
                  ? 'text-[#0B3B2B] dark:text-[#D4B16A]'
                  : 'text-[#667D74] dark:text-[#8CA399]'
              }`}
            >
              {item.icon}
              <span className="text-[10px] font-semibold whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* In-App Floating Dhikr Notification Banner (Opens Dhikr on Tap) */}
      {activeBannerDhikr && (
        <div className="fixed top-4 left-4 right-4 md:left-6 md:right-auto md:w-96 z-50 rounded-2xl bg-[#0B3B2B] text-white dark:bg-[#132C22] border border-[#C8A253]/40 p-4 shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setFocusedDhikrId(activeBannerDhikr.id);
                setActiveBannerDhikr(null);
              }}
              className="text-right flex-1"
            >
              <p className="text-xs font-semibold text-[#E5C983]">
                تذكير بذكر الله · {activeBannerDhikr.title}
              </p>
              <p className="font-dhikr mt-1.5 text-base leading-relaxed text-white line-clamp-2">
                {activeBannerDhikr.text}
              </p>
              <p className="mt-1.5 text-[11px] text-white/75">اضغط لقراءة الذكر وتسجيله</p>
            </button>

            <button
              type="button"
              onClick={() => setActiveBannerDhikr(null)}
              aria-label="إغلاق الإشعار"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-white/75 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Offline Status Banner */}
      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-4 right-4 z-40 rounded-xl bg-[#8E6D26] text-white px-3.5 py-2 text-xs font-medium flex items-center gap-2 shadow-md">
          <WifiOff className="w-4 h-4" />
          <span>وضع عدم الاتصال — جميع الأذكار والبيانات تعمل محلياً</span>
        </div>
      )}

      {/* Subtle Action Toast */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-[#111C18] text-white dark:bg-[#C8A253] dark:text-[#071510] px-4 py-2.5 text-xs font-medium shadow-lg whitespace-nowrap">
          {toastMessage}
        </div>
      )}

      {/* Focused Dhikr Modal (Opened from notification tap or favorites) */}
      <DhikrFocusModal
        dhikr={focusedDhikr}
        currentCount={focusedDhikr ? state.dhikrTapProgress[focusedDhikr.id] ?? 0 : 0}
        isFavorite={focusedDhikr ? state.favorites.includes(focusedDhikr.id) : false}
        fontSize={state.settings.fontSize}
        onClose={() => setFocusedDhikrId(null)}
        onTapCount={handleTapDhikrCount}
        onCompleteAll={recordDhikrCompletion}
        onResetSingle={handleResetSingleDhikr}
        onToggleFavorite={handleToggleFavorite}
        onShare={handleShareDhikr}
      />

      {/* Add Custom Dhikr Modal */}
      <AddDhikrModal
        isOpen={showAddDhikrModal}
        defaultCategory={
          activeTab === 'library' && libraryCategory !== 'favorites'
            ? libraryCategory
            : 'general'
        }
        onClose={() => setShowAddDhikrModal(false)}
        onAdd={handleAddCustomDhikr}
      />
    </div>
  );
}
