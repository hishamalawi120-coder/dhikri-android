import React from 'react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Compass,
  Heart,
  Home,
  Moon,
  Plus,
  Share2,
  Sparkles,
  Sun,
} from 'lucide-react';
import { ADHKAR_CATEGORIES } from '../data/adhkar';
import { CategoryId, DhikrItem, FontSizeOption } from '../types/dhikri';
import { getDhikrFontSizeClass } from '../utils/arabic';
import { formatGregorianDate, formatHijriDate, getGreetingByHour } from '../utils/dates';
import { DhikrCard } from './DhikrCard';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeViewProps {
  todayDhikrCount: number;
  todayTasbihCount: number;
  notificationsEnabled: boolean;
  intervalMinutes: number;
  featuredDhikr: DhikrItem;
  isFeaturedFavorite: boolean;
  isFeaturedCompleted: boolean;
  customAdhkar: DhikrItem[];
  dhikrTapProgress: Record<string, number>;
  favorites: string[];
  fontSize: FontSizeOption;
  onSelectCategory: (categoryId: CategoryId) => void;
  onOpenTasbih: () => void;
  onOpenSettings: () => void;
  onCompleteFeatured: (dhikr: DhikrItem) => void;
  onTapDhikrCount: (dhikr: DhikrItem) => void;
  onResetSingleDhikr: (dhikrId: string) => void;
  onToggleFavorite: (dhikrId: string) => void;
  onShareDhikr: (dhikr: DhikrItem) => void;
  onTriggerInstantReminder: () => void;
  onOpenAddDhikr: () => void;
  onDeleteCustomDhikr: (dhikrId: string) => void;
}

const CATEGORY_ICONS: Record<CategoryId, React.ReactNode> = {
  morning: <Sun className="w-5 h-5" />,
  evening: <Moon className="w-5 h-5" />,
  after_prayer: <Compass className="w-5 h-5" />,
  sleep: <Moon className="w-5 h-5" />,
  wakeup: <Sun className="w-5 h-5" />,
  home: <Home className="w-5 h-5" />,
  food: <Sparkles className="w-5 h-5" />,
  general: <BookOpen className="w-5 h-5" />,
};

export const HomeView: React.FC<HomeViewProps> = ({
  todayDhikrCount,
  todayTasbihCount,
  notificationsEnabled,
  intervalMinutes,
  featuredDhikr,
  isFeaturedFavorite,
  isFeaturedCompleted,
  customAdhkar,
  dhikrTapProgress,
  favorites,
  fontSize,
  onSelectCategory,
  onOpenTasbih,
  onOpenSettings,
  onCompleteFeatured,
  onTapDhikrCount,
  onResetSingleDhikr,
  onToggleFavorite,
  onShareDhikr,
  onTriggerInstantReminder,
  onOpenAddDhikr,
  onDeleteCustomDhikr,
}) => {
  const now = new Date();
  const hijriDate = formatHijriDate(now);
  const gregorianDate = formatGregorianDate(now);
  const { greeting, suggestion } = getGreetingByHour(now);

  const quickCategories: CategoryId[] = [
    'morning',
    'evening',
    'after_prayer',
    'sleep',
    'wakeup',
  ];

  return (
    <div className="space-y-8">
      {/* Greeting & Dates Header */}
      <section className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
        <div>
          <p className="text-xs font-medium text-[#8E6D26] dark:text-[#D4B16A]">
            {hijriDate} · {gregorianDate}
          </p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[#111C18] dark:text-[#EEF3F0] text-balance">
            {greeting}
          </h1>
          <p className="mt-1.5 text-sm text-[#4A6158] dark:text-[#9CB2A8]">{suggestion}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={onOpenAddDhikr}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B3B2B] text-white dark:bg-[#C8A253] dark:text-[#071510] text-xs font-semibold hover:opacity-95 flex items-center gap-2 whitespace-nowrap shrink-0 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة ذكر</span>
          </button>
          <button
            type="button"
            onClick={onTriggerInstantReminder}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#0B3B2B]/15 bg-white text-[#0B3B2B] dark:border-[#C8A253]/25 dark:bg-[#0D211A] dark:text-[#D4B16A] text-xs font-medium hover:bg-[#0B3B2B]/5 dark:hover:bg-[#C8A253]/10 flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <Bell className="w-4 h-4" />
            <span>إرسال ذكر الآن</span>
          </button>
        </div>
      </section>

      {/* Main Split Grid: Featured Daily Dhikr Hero + Today's Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Featured Daily Dhikr Card */}
        <div className="lg:col-span-8 relative overflow-hidden rounded-3xl border border-[#0B3B2B]/15 dark:border-[#C8A253]/20 bg-[#0B3B2B] text-white">
          <img
            src="/src/assets/images/dhikri_hero_arch_1796413926072.jpg"
            alt="زخرفة إسلامية هادئة"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#062118]/95 via-[#0B3B2B]/85 to-[#0B3B2B]/75" />

          <div className="relative z-10 p-6 sm:p-8 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs font-medium text-[#E5C983]">
                  الذكر اليومي المميز · {featuredDhikr.title}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(featuredDhikr.id)}
                    aria-label="المفضلة"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-white/80 hover:text-[#E5C983] transition-colors"
                  >
                    <Heart
                      className="w-5 h-5"
                      fill={isFeaturedFavorite ? '#E5C983' : 'none'}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onShareDhikr(featuredDhikr)}
                    aria-label="مشاركة"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-white/80 hover:text-[#E5C983] transition-colors"
                  >
                    <Share2 className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <p
                className={`font-dhikr mt-5 text-white ${getDhikrFontSizeClass(fontSize)}`}
              >
                {featuredDhikr.text}
              </p>

              <p className="mt-4 text-xs text-white/75">
                المصدر: {featuredDhikr.source}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/15">
              <button
                type="button"
                onClick={() => onCompleteFeatured(featuredDhikr)}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#C8A253] text-[#071510] text-sm font-semibold hover:bg-[#D4B16A] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
              >
                {isFeaturedCompleted ? 'تم تسجيله اليوم ✓' : 'تسجيل إتمام الذكر'}
              </button>

              <button
                type="button"
                onClick={onOpenTasbih}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white/10 text-white text-sm font-medium hover:bg-white/20 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <span>المسبحة الإلكترونية</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Today's Stats & Reminder Status Column */}
        <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-4">
          <div className="rounded-2xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#0D211A] p-5 flex flex-col justify-between">
            <p className="text-xs font-medium text-[#4A6158] dark:text-[#9CB2A8]">
              أذكار قرأتها اليوم
            </p>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold tabular-nums text-[#0B3B2B] dark:text-[#EEF3F0]">
                {todayDhikrCount}
              </span>
              <span className="text-xs text-[#4A6158] dark:text-[#9CB2A8]">ذكراً</span>
            </div>
          </div>

          <div className="rounded-2xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#0D211A] p-5 flex flex-col justify-between">
            <p className="text-xs font-medium text-[#4A6158] dark:text-[#9CB2A8]">
              تسبيحات اليوم
            </p>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold tabular-nums text-[#8E6D26] dark:text-[#D4B16A]">
                {todayTasbihCount}
              </span>
              <span className="text-xs text-[#4A6158] dark:text-[#9CB2A8]">تسبيحة</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className="col-span-2 lg:col-span-1 text-right rounded-2xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#0D211A] p-5 hover:border-[#0B3B2B]/30 dark:hover:border-[#C8A253]/35 transition-colors flex items-center justify-between gap-4"
          >
            <div>
              <p className="text-xs font-medium text-[#4A6158] dark:text-[#9CB2A8]">
                التذكير التلقائي
              </p>
              <p className="mt-1.5 text-sm font-semibold text-[#111C18] dark:text-[#EEF3F0]">
                {notificationsEnabled
                  ? `مفعّل · كل ${intervalMinutes} دقيقة`
                  : 'التنبيهات متوقفة'}
              </p>
            </div>
            <span className="text-xs font-medium text-[#0B3B2B] dark:text-[#D4B16A] whitespace-nowrap shrink-0">
              ضبط ←
            </span>
          </button>
        </div>
      </section>

      {/* Quick Access Adhkar Shortcuts + Electronic Tasbih */}
      <section>
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="text-lg font-bold text-[#111C18] dark:text-[#EEF3F0]">
            الأذكار اليومية والمسبحة
          </h2>
          <button
            type="button"
            onClick={() => onSelectCategory('general')}
            className="text-xs font-medium text-[#0B3B2B] dark:text-[#D4B16A] hover:underline whitespace-nowrap shrink-0"
          >
            عرض كل التصنيفات
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickCategories.map((catId) => {
            const cat = ADHKAR_CATEGORIES.find((c) => c.id === catId);
            if (!cat) return null;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className="min-h-[72px] text-right rounded-2xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#0D211A] p-4 hover:border-[#0B3B2B]/35 dark:hover:border-[#C8A253]/40 transition-colors flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#0B3B2B]/8 text-[#0B3B2B] dark:bg-[#C8A253]/15 dark:text-[#D4B16A] flex items-center justify-center shrink-0">
                    {CATEGORY_ICONS[cat.id]}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#111C18] dark:text-[#EEF3F0]">
                      {cat.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5A7067] dark:text-[#9CB2A8]">
                      {cat.recommendedWindow}
                    </p>
                  </div>
                </div>
                <ArrowLeft className="w-4 h-4 text-[#667D74] dark:text-[#9CB2A8] shrink-0" />
              </button>
            );
          })}

          {/* Electronic Tasbih Quick Tile */}
          <button
            type="button"
            onClick={onOpenTasbih}
            className="min-h-[72px] text-right rounded-2xl border border-[#C8A253]/35 bg-[#FBF7EE] dark:border-[#C8A253]/30 dark:bg-[#16271F] p-4 hover:border-[#C8A253] transition-colors flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#C8A253]/20 text-[#8E6D26] dark:text-[#D4B16A] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#111C18] dark:text-[#EEF3F0]">
                  المسبحة الإلكترونية
                </h3>
                <p className="mt-0.5 text-xs text-[#7D6328] dark:text-[#D4B16A]">
                  عداد تسبيح تفاعلي مع هدف يومي
                </p>
              </div>
            </div>
            <ArrowLeft className="w-4 h-4 text-[#8E6D26] dark:text-[#D4B16A] shrink-0" />
          </button>
        </div>
      </section>

      {/* User Added Custom Adhkar Section */}
      {customAdhkar.length > 0 && (
        <section>
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-lg font-bold text-[#111C18] dark:text-[#EEF3F0]">
              أذكاري المضافة ({customAdhkar.length})
            </h2>
            <button
              type="button"
              onClick={onOpenAddDhikr}
              className="text-xs font-medium text-[#0B3B2B] dark:text-[#D4B16A] hover:underline whitespace-nowrap shrink-0"
            >
              + إضافة ذكر آخر
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {customAdhkar.map((dhikr) => {
              const catTitle = ADHKAR_CATEGORIES.find((c) => c.id === dhikr.categoryId)?.title;
              return (
                <DhikrCard
                  key={dhikr.id}
                  dhikr={dhikr}
                  currentCount={dhikrTapProgress[dhikr.id] ?? 0}
                  isFavorite={favorites.includes(dhikr.id)}
                  fontSize={fontSize}
                  categoryLabel={catTitle}
                  onTapCount={onTapDhikrCount}
                  onCompleteAll={onCompleteFeatured}
                  onResetSingle={onResetSingleDhikr}
                  onToggleFavorite={onToggleFavorite}
                  onShare={onShareDhikr}
                  onDeleteCustom={onDeleteCustomDhikr}
                />
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
