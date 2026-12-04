import React, { useMemo, useState } from 'react';
import { Award, Heart, RotateCcw, Share2, Trash2 } from 'lucide-react';
import { ADHKAR_CATEGORIES, ADHKAR_ITEMS } from '../data/adhkar';
import { DailyProgressRecord, DhikrItem, FontSizeOption } from '../types/dhikri';
import { getDhikrFontSizeClass } from '../utils/arabic';
import { getLast7DaysKeys, getTodayKey } from '../utils/dates';

interface StatsFavoritesViewProps {
  dailyRecords: Record<string, DailyProgressRecord>;
  customAdhkar: DhikrItem[];
  favorites: string[];
  tasbihTotalLifetime: number;
  fontSize: FontSizeOption;
  onToggleFavorite: (dhikrId: string) => void;
  onShareDhikr: (dhikr: DhikrItem) => void;
  onOpenDhikr: (dhikrId: string) => void;
  onResetAllStats: () => void;
}

export const StatsFavoritesView: React.FC<StatsFavoritesViewProps> = ({
  dailyRecords,
  customAdhkar,
  favorites,
  tasbihTotalLifetime,
  fontSize,
  onToggleFavorite,
  onShareDhikr,
  onOpenDhikr,
  onResetAllStats,
}) => {
  const [confirmResetStats, setConfirmResetStats] = useState(false);

  const todayKey = getTodayKey();
  const todayRecord = dailyRecords[todayKey];
  const last7Days = useMemo(() => getLast7DaysKeys(), []);

  const totalDhikrCompletions = useMemo(() => {
    return Object.values(dailyRecords).reduce((acc, rec) => acc + rec.dhikrCompletions, 0);
  }, [dailyRecords]);

  const activeDaysStreak = useMemo(() => {
    let streak = 0;
    const cursor = new Date();
    for (let i = 0; i < 365; i++) {
      const key = getTodayKey(cursor);
      const rec = dailyRecords[key];
      if (rec && (rec.dhikrCompletions > 0 || rec.tasbihCount > 0)) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else if (i === 0) {
        // Allow today to still be in progress, check yesterday
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }, [dailyRecords]);

  const maxWeeklyActivity = useMemo(() => {
    let maxVal = 10;
    for (const day of last7Days) {
      const rec = dailyRecords[day.dateKey];
      if (rec) {
        maxVal = Math.max(maxVal, rec.dhikrCompletions + rec.tasbihCount);
      }
    }
    return maxVal;
  }, [dailyRecords, last7Days]);

  const favoriteItems = useMemo(() => {
    return [...customAdhkar, ...ADHKAR_ITEMS].filter((item) => favorites.includes(item.id));
  }, [customAdhkar, favorites]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111C18] dark:text-[#EEF3F0]">
            الإحصائيات والمفضلة
          </h1>
          <p className="mt-1 text-sm text-[#4A6158] dark:text-[#9CB2A8]">
            متابعة التزامك بالأذكار اليومية وسجل الإنجازات المحفوظ محلياً
          </p>
        </div>

        <button
          type="button"
          onClick={() => setConfirmResetStats(true)}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#9B2C2C]/30 text-[#9B2C2C] dark:border-red-400/30 dark:text-red-300 text-xs font-medium hover:bg-[#9B2C2C]/5 flex items-center gap-2 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <RotateCcw className="w-4 h-4" />
          <span>إعادة ضبط الإحصائيات</span>
        </button>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#0D211A] p-5">
          <p className="text-xs text-[#5A7067] dark:text-[#9CB2A8]">أذكار اليوم</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[#0B3B2B] dark:text-[#EEF3F0]">
            {todayRecord?.dhikrCompletions ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#0D211A] p-5">
          <p className="text-xs text-[#5A7067] dark:text-[#9CB2A8]">سلسلة الالتزام</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[#8E6D26] dark:text-[#D4B16A]">
            {activeDaysStreak} <span className="text-sm font-normal">يوم</span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#0D211A] p-5">
          <p className="text-xs text-[#5A7067] dark:text-[#9CB2A8]">إجمالي الأذكار المقروءة</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[#0B3B2B] dark:text-[#EEF3F0]">
            {totalDhikrCompletions}
          </p>
        </div>

        <div className="rounded-2xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#0D211A] p-5">
          <p className="text-xs text-[#5A7067] dark:text-[#9CB2A8]">إجمالي التسبيحات</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[#8E6D26] dark:text-[#D4B16A]">
            {tasbihTotalLifetime}
          </p>
        </div>
      </div>

      {/* 7-Day Achievement Log */}
      <section className="rounded-3xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#0D211A] p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#8E6D26] dark:text-[#D4B16A]" />
            <h2 className="text-base font-semibold text-[#111C18] dark:text-[#EEF3F0]">
              سجل الإنجازات للأيام السبعة الأخيرة
            </h2>
          </div>
          <span className="text-xs text-[#5A7067] dark:text-[#9CB2A8]">أذكار + تسبيح</span>
        </div>

        <div className="mt-6 grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4">
          {last7Days.map((day) => {
            const rec = dailyRecords[day.dateKey];
            const total = (rec?.dhikrCompletions ?? 0) + (rec?.tasbihCount ?? 0);
            const heightPct = total === 0 ? 6 : Math.max(12, Math.round((total / maxWeeklyActivity) * 100));
            const isToday = day.dateKey === todayKey;

            return (
              <div key={day.dateKey} className="flex flex-col items-center justify-end h-full gap-2">
                <span className="text-[11px] font-semibold tabular-nums text-[#4A6158] dark:text-[#C5D5CD]">
                  {total}
                </span>
                <div className="w-full max-w-[36px] flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-xl transition-all duration-300 ${
                      isToday
                        ? 'bg-[#0B3B2B] dark:bg-[#C8A253]'
                        : total > 0
                        ? 'bg-[#0B3B2B]/55 dark:bg-[#C8A253]/55'
                        : 'bg-[#0B3B2B]/10 dark:bg-white/10'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span
                  className={`text-[11px] whitespace-nowrap ${
                    isToday
                      ? 'font-bold text-[#0B3B2B] dark:text-[#D4B16A]'
                      : 'text-[#5A7067] dark:text-[#9CB2A8]'
                  }`}
                >
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Favorites Section */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Heart className="w-5 h-5 text-[#8E6D26] dark:text-[#D4B16A]" />
          <h2 className="text-lg font-bold text-[#111C18] dark:text-[#EEF3F0]">
            الأذكار المفضلة ({favoriteItems.length})
          </h2>
        </div>

        {favoriteItems.length === 0 ? (
          <div className="rounded-2xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#0D211A] p-8 text-center">
            <p className="text-sm text-[#5A7067] dark:text-[#9CB2A8]">
              لا توجد أذكار محفوظة في المفضلة حالياً.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {favoriteItems.map((dhikr) => {
              const cat = ADHKAR_CATEGORIES.find((c) => c.id === dhikr.categoryId)?.title;
              return (
                <div
                  key={dhikr.id}
                  className="rounded-2xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#0D211A] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-[#111C18] dark:text-[#EEF3F0]">
                          {dhikr.title}
                        </h3>
                        <p className="text-xs text-[#5A7067] dark:text-[#9CB2A8] mt-0.5">{cat}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onShareDhikr(dhikr)}
                          aria-label="مشاركة"
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A7067] hover:text-[#0B3B2B] dark:text-[#9CB2A8]"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(dhikr.id)}
                          aria-label="إزالة من المفضلة"
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#9B2C2C] dark:text-red-300"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p
                      className={`font-dhikr mt-3 text-[#0F241D] dark:text-[#F4F7F5] ${getDhikrFontSizeClass(
                        fontSize
                      )}`}
                    >
                      {dhikr.text}
                    </p>
                    <p className="mt-2 text-xs text-[#5A7067] dark:text-[#9CB2A8]">
                      المصدر: {dhikr.source}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenDhikr(dhikr.id)}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B3B2B]/8 text-[#0B3B2B] dark:bg-[#C8A253]/15 dark:text-[#D4B16A] text-xs font-semibold hover:bg-[#0B3B2B]/15 transition-colors self-start"
                  >
                    فتح للقراءة والتسجيل
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Confirm Reset Stats Modal */}
      {confirmResetStats && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0D211A] border border-[#0B3B2B]/15 dark:border-[#C8A253]/25 p-6">
            <h3 className="text-base font-bold text-[#111C18] dark:text-[#EEF3F0]">
              إعادة ضبط الإحصائيات
            </h3>
            <p className="mt-2 text-sm text-[#4A6158] dark:text-[#9CB2A8]">
              سيتم تصفير سجل الإنجازات اليومية وإجمالي التسبيحات والأذكار، مع الإبقاء على أذكارك المفضلة وإعداداتك.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onResetAllStats();
                  setConfirmResetStats(false);
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-[#9B2C2C] text-white text-sm font-medium hover:bg-[#7F2323]"
              >
                تأكيد الضبط
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetStats(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#0B3B2B]/20 dark:border-[#C8A253]/25 text-sm font-medium text-[#111C18] dark:text-[#EEF3F0]"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
