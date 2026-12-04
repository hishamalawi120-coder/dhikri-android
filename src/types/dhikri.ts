export type CategoryId =
  | 'morning'
  | 'evening'
  | 'after_prayer'
  | 'sleep'
  | 'wakeup'
  | 'home'
  | 'food'
  | 'general';

export interface DhikrCategory {
  id: CategoryId;
  title: string;
  subtitle: string;
  recommendedWindow: string;
}

export interface DhikrItem {
  id: string;
  categoryId: CategoryId;
  title: string;
  text: string;
  repeat: number;
  source: string;
  benefit?: string;
  isShortForNotification?: boolean;
  isCustom?: boolean;
}

export interface DailyScheduleSlot {
  id: string;
  label: string;
  time: string; // "HH:mm" 24h
  categoryId: CategoryId;
  enabled: boolean;
}

export type FontSizeOption = 'small' | 'medium' | 'large' | 'xlarge';
export type ThemeMode = 'light' | 'dark';
export type SoundMode = 'chime' | 'silent';

export interface AppSettings {
  theme: ThemeMode;
  fontSize: FontSizeOption;
  notificationsEnabled: boolean;
  intervalMinutes: number; // 15, 30, 60, or custom
  activeStartTime: string; // e.g., "05:00"
  activeEndTime: string; // e.g., "22:30"
  quietStartTime: string; // e.g., "23:00"
  quietEndTime: string; // e.g., "04:30"
  notificationCategories: CategoryId[];
  soundMode: SoundMode;
  dailySchedules: DailyScheduleSlot[];
}

export interface TasbihPreset {
  id: string;
  text: string;
  source: string;
  defaultGoal: number;
}

export interface DailyProgressRecord {
  dateKey: string; // YYYY-MM-DD
  dhikrCompletions: number;
  tasbihCount: number;
  completedDhikrIds: string[];
}

export interface NotificationLogEntry {
  id: string;
  dhikrId: string;
  title: string;
  text: string;
  timestamp: number;
}

export interface DhikriPersistedState {
  settings: AppSettings;
  customAdhkar: DhikrItem[];
  favorites: string[];
  dhikrTapProgress: Record<string, number>; // resets daily or per completion
  dailyRecords: Record<string, DailyProgressRecord>;
  tasbihTotalLifetime: number;
  tasbihSessionCount: number;
  tasbihDailyGoal: number;
  selectedTasbihId: string;
  recentNotifiedIds: string[];
  lastNotificationAt: number | null;
  lastScheduledSlotDate: Record<string, string>; // slotId -> YYYY-MM-DD
  notificationHistory: NotificationLogEntry[];
}
