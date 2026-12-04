import { AppSettings, DhikriPersistedState } from '../types/dhikri';

const STORAGE_KEY = 'dhikri_app_state_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  fontSize: 'medium',
  notificationsEnabled: true,
  intervalMinutes: 30,
  activeStartTime: '05:00',
  activeEndTime: '22:30',
  quietStartTime: '23:00',
  quietEndTime: '04:30',
  notificationCategories: ['general', 'morning', 'evening', 'after_prayer'],
  soundMode: 'chime',
  dailySchedules: [
    {
      id: 'sched_morning',
      label: 'موعد أذكار الصباح',
      time: '05:30',
      categoryId: 'morning',
      enabled: true,
    },
    {
      id: 'sched_evening',
      label: 'موعد أذكار المساء',
      time: '17:00',
      categoryId: 'evening',
      enabled: true,
    },
    {
      id: 'sched_sleep',
      label: 'موعد أذكار النوم',
      time: '22:00',
      categoryId: 'sleep',
      enabled: true,
    },
  ],
};

export const DEFAULT_STATE: DhikriPersistedState = {
  settings: DEFAULT_SETTINGS,
  customAdhkar: [],
  favorites: ['m3', 'g1', 'p1'],
  dhikrTapProgress: {},
  dailyRecords: {},
  tasbihTotalLifetime: 0,
  tasbihSessionCount: 0,
  tasbihDailyGoal: 33,
  selectedTasbihId: 'tasbih_1',
  recentNotifiedIds: [],
  lastNotificationAt: null,
  lastScheduledSlotDate: {},
  notificationHistory: [],
};

export function loadPersistedState(): DhikriPersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<DhikriPersistedState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
        dailySchedules:
          parsed.settings?.dailySchedules && parsed.settings.dailySchedules.length > 0
            ? parsed.settings.dailySchedules
            : DEFAULT_SETTINGS.dailySchedules,
        notificationCategories:
          parsed.settings?.notificationCategories &&
          parsed.settings.notificationCategories.length > 0
            ? parsed.settings.notificationCategories
            : DEFAULT_SETTINGS.notificationCategories,
      },
      customAdhkar: Array.isArray(parsed.customAdhkar) ? parsed.customAdhkar : [],
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : DEFAULT_STATE.favorites,
      dhikrTapProgress: parsed.dhikrTapProgress ?? {},
      dailyRecords: parsed.dailyRecords ?? {},
      recentNotifiedIds: Array.isArray(parsed.recentNotifiedIds) ? parsed.recentNotifiedIds : [],
      lastScheduledSlotDate: parsed.lastScheduledSlotDate ?? {},
      notificationHistory: Array.isArray(parsed.notificationHistory)
        ? parsed.notificationHistory
        : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function savePersistedState(state: DhikriPersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota exceeded or unavailable
  }
}
