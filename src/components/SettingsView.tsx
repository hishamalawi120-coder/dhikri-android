import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  Clock,
  Code2,
  Moon,
  Plus,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ADHKAR_CATEGORIES } from '../data/adhkar';
import {
  AppSettings,
  CategoryId,
  DailyScheduleSlot,
  FontSizeOption,
  NotificationLogEntry,
} from '../types/dhikri';
import { getDhikrFontSizeClass } from '../utils/arabic';
import { formatTimeArabic } from '../utils/dates';
import { BrowserPermissionState } from '../utils/notifications';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  permissionState: BrowserPermissionState;
  notificationHistory: NotificationLogEntry[];
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onRequestPermission: () => Promise<void>;
  onSendTestNotification: () => Promise<void>;
  onOpenDhikrFromLog: (dhikrId: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  permissionState,
  notificationHistory,
  onUpdateSettings,
  onRequestPermission,
  onSendTestNotification,
  onOpenDhikrFromLog,
}) => {
  const [customIntervalInput, setCustomIntervalInput] = useState(
    String(settings.intervalMinutes)
  );
  const [newSlotLabel, setNewSlotLabel] = useState('');
  const [newSlotTime, setNewSlotTime] = useState('13:00');
  const [newSlotCategory, setNewSlotCategory] = useState<CategoryId>('general');
  const [showFlutterModal, setShowFlutterModal] = useState(false);

  const presetIntervals = [15, 30, 60];
  const isCustomInterval = !presetIntervals.includes(settings.intervalMinutes);

  const handleToggleCategory = (catId: CategoryId) => {
    const exists = settings.notificationCategories.includes(catId);
    const updated = exists
      ? settings.notificationCategories.filter((c) => c !== catId)
      : [...settings.notificationCategories, catId];
    if (updated.length === 0) return; // keep at least one category
    onUpdateSettings({ notificationCategories: updated });
  };

  const handleApplyCustomInterval = () => {
    const num = parseInt(customIntervalInput, 10);
    if (!Number.isNaN(num) && num >= 5 && num <= 240) {
      onUpdateSettings({ intervalMinutes: num });
    }
  };

  const handleToggleSchedule = (id: string) => {
    const updated = settings.dailySchedules.map((slot) =>
      slot.id === id ? { ...slot, enabled: !slot.enabled } : slot
    );
    onUpdateSettings({ dailySchedules: updated });
  };

  const handleChangeScheduleTime = (id: string, time: string) => {
    const updated = settings.dailySchedules.map((slot) =>
      slot.id === id ? { ...slot, time } : slot
    );
    onUpdateSettings({ dailySchedules: updated });
  };

  const handleDeleteSchedule = (id: string) => {
    const updated = settings.dailySchedules.filter((slot) => slot.id !== id);
    onUpdateSettings({ dailySchedules: updated });
  };

  const handleAddSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newSlotLabel.trim() || 'تذكير يومي بذكر الله';
    const newSlot: DailyScheduleSlot = {
      id: `sched_${Date.now()}`,
      label,
      time: newSlotTime,
      categoryId: newSlotCategory,
      enabled: true,
    };
    onUpdateSettings({
      dailySchedules: [...settings.dailySchedules, newSlot],
    });
    setNewSlotLabel('');
  };

  const fontOptions: { id: FontSizeOption; label: string }[] = [
    { id: 'small', label: 'صغير' },
    { id: 'medium', label: 'متوسط' },
    { id: 'large', label: 'كبير' },
    { id: 'xlarge', label: 'كبير جداً' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#111C18] dark:text-[#EEF3F0]">
          الإعدادات والتنبيهات
        </h1>
        <p className="mt-1 text-sm text-[#4A6158] dark:text-[#9CB2A8]">
          تحكم كامل في جدول التذكير التلقائي، أوقات النوم، المظهر، وحجم الخط
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left / Primary Column: Notifications & Schedule */}
        <div className="lg:col-span-7 space-y-6">
          {/* Master Notification Toggle & Permission */}
          <section className="rounded-3xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#0D211A] p-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#0B3B2B]/10 text-[#0B3B2B] dark:bg-[#C8A253]/15 dark:text-[#D4B16A] flex items-center justify-center shrink-0">
                  {settings.notificationsEnabled ? (
                    <Bell className="w-5 h-5" />
                  ) : (
                    <BellOff className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[#111C18] dark:text-[#EEF3F0]">
                    إشعارات التذكير التلقائي
                  </h2>
                  <p className="text-xs text-[#5A7067] dark:text-[#9CB2A8]">
                    إرسال ذكر غير مكرر تلقائياً خلال أوقات النشاط
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={settings.notificationsEnabled}
                onClick={() =>
                  onUpdateSettings({
                    notificationsEnabled: !settings.notificationsEnabled,
                  })
                }
                className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  settings.notificationsEnabled
                    ? 'bg-[#0B3B2B] text-white dark:bg-[#C8A253] dark:text-[#071510]'
                    : 'bg-[#0B3B2B]/10 text-[#3B5249] dark:bg-white/10 dark:text-[#C5D5CD]'
                }`}
              >
                {settings.notificationsEnabled ? 'مفعّل' : 'متوقف'}
              </button>
            </div>

            {/* Browser / Android Web Notification Permission */}
            <div className="rounded-2xl bg-[#F7F8F5] dark:bg-[#081611] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#4A6158] dark:text-[#9CB2A8]">
                حالة إذن إشعارات النظام:{' '}
                <strong className="text-[#111C18] dark:text-[#EEF3F0]">
                  {permissionState === 'granted'
                    ? 'مسموح به'
                    : permissionState === 'denied'
                    ? 'مرفوض من إعدادات المتصفح'
                    : permissionState === 'unsupported'
                    ? 'إشعارات داخل التطبيق فقط'
                    : 'بانتظار السماح'}
                </strong>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {permissionState === 'default' && (
                  <button
                    type="button"
                    onClick={onRequestPermission}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B3B2B] text-white dark:bg-[#C8A253] dark:text-[#071510] text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    السماح بالإشعارات
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSendTestNotification}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#0B3B2B]/20 text-[#0B3B2B] dark:border-[#C8A253]/30 dark:text-[#D4B16A] text-xs font-semibold hover:bg-[#0B3B2B]/5 whitespace-nowrap shrink-0"
                >
                  تجربة إشعار الآن
                </button>
              </div>
            </div>

            {/* Repeat Interval */}
            <div>
              <p className="text-sm font-semibold text-[#111C18] dark:text-[#EEF3F0]">
                فترة تكرار الإشعار
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {presetIntervals.map((mins) => {
                  const active = settings.intervalMinutes === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => {
                        setCustomIntervalInput(String(mins));
                        onUpdateSettings({ intervalMinutes: mins });
                      }}
                      className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold tabular-nums transition-colors ${
                        active
                          ? 'bg-[#0B3B2B] text-white dark:bg-[#C8A253] dark:text-[#071510]'
                          : 'border border-[#0B3B2B]/15 text-[#3B5249] dark:border-[#C8A253]/20 dark:text-[#C5D5CD]'
                      }`}
                    >
                      كل {mins} دقيقة
                    </button>
                  );
                })}

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={5}
                    max={240}
                    value={customIntervalInput}
                    onChange={(e) => setCustomIntervalInput(e.target.value)}
                    aria-label="فترة مخصصة بالدقائق"
                    className={`w-20 min-h-[44px] px-3 rounded-xl border text-xs tabular-nums text-center bg-white dark:bg-[#081611] ${
                      isCustomInterval
                        ? 'border-[#0B3B2B] dark:border-[#C8A253]'
                        : 'border-[#0B3B2B]/15 dark:border-[#C8A253]/20'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={handleApplyCustomInterval}
                    className="min-h-[44px] px-3.5 rounded-xl border border-[#0B3B2B]/20 text-xs font-medium text-[#0B3B2B] dark:border-[#C8A253]/25 dark:text-[#D4B16A] whitespace-nowrap shrink-0"
                  >
                    تخصيص (د)
                  </button>
                </div>
              </div>
            </div>

            {/* Active Window & Sleep/Quiet Hours */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#0B3B2B]/10 dark:border-[#C8A253]/15">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#111C18] dark:text-[#EEF3F0]">
                  وقت بداية ونهاية التنبيهات
                </p>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-[#5A7067] dark:text-[#9CB2A8]">من</label>
                  <input
                    type="time"
                    value={settings.activeStartTime}
                    onChange={(e) => onUpdateSettings({ activeStartTime: e.target.value })}
                    className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#0B3B2B]/15 dark:border-[#C8A253]/20 bg-[#F7F8F5] dark:bg-[#081611] text-xs tabular-nums"
                  />
                  <label className="text-xs text-[#5A7067] dark:text-[#9CB2A8]">إلى</label>
                  <input
                    type="time"
                    value={settings.activeEndTime}
                    onChange={(e) => onUpdateSettings({ activeEndTime: e.target.value })}
                    className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#0B3B2B]/15 dark:border-[#C8A253]/20 bg-[#F7F8F5] dark:bg-[#081611] text-xs tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#111C18] dark:text-[#EEF3F0]">
                  أوقات الهدوء والنوم (منع الإشعارات)
                </p>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-[#5A7067] dark:text-[#9CB2A8]">من</label>
                  <input
                    type="time"
                    value={settings.quietStartTime}
                    onChange={(e) => onUpdateSettings({ quietStartTime: e.target.value })}
                    className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#0B3B2B]/15 dark:border-[#C8A253]/20 bg-[#F7F8F5] dark:bg-[#081611] text-xs tabular-nums"
                  />
                  <label className="text-xs text-[#5A7067] dark:text-[#9CB2A8]">إلى</label>
                  <input
                    type="time"
                    value={settings.quietEndTime}
                    onChange={(e) => onUpdateSettings({ quietEndTime: e.target.value })}
                    className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#0B3B2B]/15 dark:border-[#C8A253]/20 bg-[#F7F8F5] dark:bg-[#081611] text-xs tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Notification Sound */}
            <div className="flex items-center justify-between pt-2 border-t border-[#0B3B2B]/10 dark:border-[#C8A253]/15">
              <div className="flex items-center gap-2.5">
                {settings.soundMode === 'chime' ? (
                  <Volume2 className="w-4 h-4 text-[#0B3B2B] dark:text-[#D4B16A]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#5A7067]" />
                )}
                <span className="text-sm font-medium text-[#111C18] dark:text-[#EEF3F0]">
                  صوت الإشعار
                </span>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F7F8F5] dark:bg-[#081611]">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ soundMode: 'chime' })}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium transition-colors ${
                    settings.soundMode === 'chime'
                      ? 'bg-[#0B3B2B] text-white dark:bg-[#C8A253] dark:text-[#071510]'
                      : 'text-[#5A7067] dark:text-[#9CB2A8]'
                  }`}
                >
                  نغمة هادئة
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ soundMode: 'silent' })}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium transition-colors ${
                    settings.soundMode === 'silent'
                      ? 'bg-[#0B3B2B] text-white dark:bg-[#C8A253] dark:text-[#071510]'
                      : 'text-[#5A7067] dark:text-[#9CB2A8]'
                  }`}
                >
                  صامت
                </button>
              </div>
            </div>

            {/* Category Filters for Notifications */}
            <div className="pt-2 border-t border-[#0B3B2B]/10 dark:border-[#C8A253]/15">
              <p className="text-sm font-semibold text-[#111C18] dark:text-[#EEF3F0]">
                أنواع الأذكار في الإشعارات العشوائية
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {ADHKAR_CATEGORIES.map((cat) => {
                  const selected = settings.notificationCategories.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleToggleCategory(cat.id)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors ${
                        selected
                          ? 'bg-[#0B3B2B] text-white dark:bg-[#C8A253] dark:text-[#071510]'
                          : 'border border-[#0B3B2B]/15 text-[#4A6158] dark:border-[#C8A253]/20 dark:text-[#9CB2A8]'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                      <span>{cat.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Daily Scheduled Alarms */}
          <section className="rounded-3xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#0D211A] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#8E6D26] dark:text-[#D4B16A]" />
              <h2 className="text-base font-semibold text-[#111C18] dark:text-[#EEF3F0]">
                جدول التنبيهات اليومية المحددة
              </h2>
            </div>

            <div className="space-y-3">
              {settings.dailySchedules.map((slot) => (
                <div
                  key={slot.id}
                  className="rounded-2xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[#111C18] dark:text-[#EEF3F0]">
                      {slot.label}
                    </p>
                    <p className="text-xs text-[#5A7067] dark:text-[#9CB2A8]">
                      {ADHKAR_CATEGORIES.find((c) => c.id === slot.categoryId)?.title}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={slot.time}
                      onChange={(e) => handleChangeScheduleTime(slot.id, e.target.value)}
                      className="min-h-[40px] px-2.5 rounded-xl border border-[#0B3B2B]/15 dark:border-[#C8A253]/20 bg-[#F7F8F5] dark:bg-[#081611] text-xs tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => handleToggleSchedule(slot.id)}
                      className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold ${
                        slot.enabled
                          ? 'bg-[#0B3B2B] text-white dark:bg-[#C8A253] dark:text-[#071510]'
                          : 'bg-[#0B3B2B]/10 text-[#5A7067] dark:bg-white/10 dark:text-[#9CB2A8]'
                      }`}
                    >
                      {slot.enabled ? 'نشط' : 'متوقف'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSchedule(slot.id)}
                      aria-label="حذف الموعد"
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#9B2C2C] dark:text-red-300"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleAddSchedule}
              className="pt-3 border-t border-[#0B3B2B]/10 dark:border-[#C8A253]/15 grid grid-cols-1 sm:grid-cols-12 gap-2.5"
            >
              <input
                type="text"
                value={newSlotLabel}
                onChange={(e) => setNewSlotLabel(e.target.value)}
                placeholder="اسم التنبيه (مثلاً: أذكار بعد العصر)"
                className="sm:col-span-5 min-h-[44px] px-3 rounded-xl border border-[#0B3B2B]/15 dark:border-[#C8A253]/20 bg-[#F7F8F5] dark:bg-[#081611] text-xs"
              />
              <select
                value={newSlotCategory}
                onChange={(e) => setNewSlotCategory(e.target.value as CategoryId)}
                className="sm:col-span-3 min-h-[44px] px-2.5 rounded-xl border border-[#0B3B2B]/15 dark:border-[#C8A253]/20 bg-[#F7F8F5] dark:bg-[#081611] text-xs"
              >
                {ADHKAR_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <input
                type="time"
                value={newSlotTime}
                onChange={(e) => setNewSlotTime(e.target.value)}
                className="sm:col-span-2 min-h-[44px] px-2 rounded-xl border border-[#0B3B2B]/15 dark:border-[#C8A253]/20 bg-[#F7F8F5] dark:bg-[#081611] text-xs tabular-nums"
              />
              <button
                type="submit"
                className="sm:col-span-2 min-h-[44px] rounded-xl bg-[#0B3B2B] text-white dark:bg-[#C8A253] dark:text-[#071510] text-xs font-semibold flex items-center justify-center gap-1"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة</span>
              </button>
            </form>
          </section>
        </div>

        {/* Right / Secondary Column: Display, Font Size, History, Flutter Android Project */}
        <div className="lg:col-span-5 space-y-6">
          {/* Theme & Font Size */}
          <section className="rounded-3xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#0D211A] p-6 space-y-5">
            <h2 className="text-base font-semibold text-[#111C18] dark:text-[#EEF3F0]">
              المظهر وحجم الخط
            </h2>

            {/* Theme Mode */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'light' })}
                className={`min-h-[48px] rounded-2xl border px-4 flex items-center justify-center gap-2 text-sm font-medium transition-colors ${
                  settings.theme === 'light'
                    ? 'border-[#0B3B2B] bg-[#EFF5F1] text-[#0B3B2B]'
                    : 'border-[#0B3B2B]/15 text-[#5A7067] dark:border-[#C8A253]/15 dark:text-[#9CB2A8]'
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>الوضع النهاري</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'dark' })}
                className={`min-h-[48px] rounded-2xl border px-4 flex items-center justify-center gap-2 text-sm font-medium transition-colors ${
                  settings.theme === 'dark'
                    ? 'border-[#C8A253] bg-[#132C22] text-[#D4B16A]'
                    : 'border-[#0B3B2B]/15 text-[#5A7067] dark:border-[#C8A253]/15 dark:text-[#9CB2A8]'
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>الوضع الليلي</span>
              </button>
            </div>

            {/* Font Size */}
            <div>
              <p className="text-xs font-medium text-[#5A7067] dark:text-[#9CB2A8] mb-2.5">
                حجم خط الأذكار
              </p>
              <div className="grid grid-cols-4 gap-2">
                {fontOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ fontSize: opt.id })}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold transition-colors ${
                      settings.fontSize === opt.id
                        ? 'bg-[#0B3B2B] text-white dark:bg-[#C8A253] dark:text-[#071510]'
                        : 'border border-[#0B3B2B]/15 text-[#4A6158] dark:border-[#C8A253]/20 dark:text-[#C5D5CD]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 rounded-2xl bg-[#F7F8F5] dark:bg-[#081611] p-4">
                <p
                  className={`font-dhikr text-[#111C18] dark:text-[#EEF3F0] ${getDhikrFontSizeClass(
                    settings.fontSize
                  )}`}
                >
                  سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ.
                </p>
              </div>
            </div>
          </section>

          {/* Recent Notifications Log */}
          <section className="rounded-3xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#0D211A] p-6 space-y-3">
            <h2 className="text-base font-semibold text-[#111C18] dark:text-[#EEF3F0]">
              سجل التنبيهات الأخيرة
            </h2>
            {notificationHistory.length === 0 ? (
              <p className="text-xs text-[#5A7067] dark:text-[#9CB2A8]">
                لم تُرسل تنبيهات بعد في هذه الجلسة. اضغط على «تجربة إشعار الآن» للمعاينة.
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {notificationHistory.slice(0, 6).map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onOpenDhikrFromLog(entry.dhikrId)}
                    className="w-full text-right rounded-2xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 p-3 hover:border-[#0B3B2B]/30 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#0B3B2B] dark:text-[#D4B16A]">
                        {entry.title}
                      </span>
                      <span className="text-[11px] tabular-nums text-[#5A7067] dark:text-[#9CB2A8]">
                        {formatTimeArabic(entry.timestamp)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#4A6158] dark:text-[#C5D5CD] line-clamp-1">
                      {entry.text}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Install & Native Android Flutter Info */}
          <section className="rounded-3xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#0D211A] p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#111C18] dark:text-[#EEF3F0]">
              التثبيت على هاتف Android
            </h2>
            <p className="text-xs text-[#4A6158] dark:text-[#9CB2A8] leading-relaxed">
              يمكنك تثبيت التطبيق مباشرة كتطبيق ويب تقدمي يعمل دون إنترنت، كما يحتوي المستودع على مشروع Flutter الأصلي الكامل لبناء ملف Android APK.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => setShowFlutterModal(true)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#0B3B2B]/20 dark:border-[#C8A253]/25 text-xs font-semibold text-[#0B3B2B] dark:text-[#D4B16A] flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Code2 className="w-4 h-4" />
                <span>دليل بناء Android APK (Flutter)</span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Flutter APK Build Guide Modal */}
      {showFlutterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#0D211A] border border-[#0B3B2B]/15 dark:border-[#C8A253]/25 p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#111C18] dark:text-[#EEF3F0]">
                مشروع Flutter الأصلي لنظام Android
              </h3>
              <button
                type="button"
                onClick={() => setShowFlutterModal(false)}
                aria-label="إغلاق"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A7067]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-[#4A6158] dark:text-[#9CB2A8] leading-relaxed">
              تم تضمين الشيفرة البرمجية الكاملة لتطبيق Android الأصلي بلغة Dart/Flutter داخل المجلد{' '}
              <code dir="ltr" className="px-1.5 py-0.5 rounded bg-[#0B3B2B]/10 dark:bg-white/10">
                flutter_app/
              </code>{' '}
              مع قاعدة بيانات SQLite المحلية، وخدمة الإشعارات في الخلفية (WorkManager +
              flutter_local_notifications)، وأذونات Android الكاملة.
            </p>
            <div
              dir="ltr"
              className="mt-4 rounded-2xl bg-[#071510] text-[#EEF3F0] p-4 text-xs font-mono space-y-1.5 overflow-x-auto"
            >
              <p>cd flutter_app</p>
              <p>flutter pub get</p>
              <p>flutter build apk --release</p>
            </div>
            <button
              type="button"
              onClick={() => setShowFlutterModal(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#0B3B2B] text-white dark:bg-[#C8A253] dark:text-[#071510] text-sm font-semibold"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
