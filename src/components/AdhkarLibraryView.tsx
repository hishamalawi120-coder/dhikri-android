import React, { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { ADHKAR_CATEGORIES, ADHKAR_ITEMS } from '../data/adhkar';
import { CategoryId, DhikrItem, FontSizeOption } from '../types/dhikri';
import { stripArabicTashkeel } from '../utils/arabic';
import { DhikrCard } from './DhikrCard';

interface AdhkarLibraryViewProps {
  selectedCategory: CategoryId | 'favorites';
  onChangeCategory: (category: CategoryId | 'favorites') => void;
  customAdhkar: DhikrItem[];
  dhikrTapProgress: Record<string, number>;
  favorites: string[];
  fontSize: FontSizeOption;
  onTapCount: (dhikr: DhikrItem) => void;
  onCompleteAll: (dhikr: DhikrItem) => void;
  onResetSingle: (dhikrId: string) => void;
  onToggleFavorite: (dhikrId: string) => void;
  onShare: (dhikr: DhikrItem) => void;
  onOpenAddDhikr: () => void;
  onDeleteCustomDhikr: (dhikrId: string) => void;
}

export const AdhkarLibraryView: React.FC<AdhkarLibraryViewProps> = ({
  selectedCategory,
  onChangeCategory,
  customAdhkar,
  dhikrTapProgress,
  favorites,
  fontSize,
  onTapCount,
  onCompleteAll,
  onResetSingle,
  onToggleFavorite,
  onShare,
  onOpenAddDhikr,
  onDeleteCustomDhikr,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const allAdhkar = useMemo(
    () => [...customAdhkar, ...ADHKAR_ITEMS],
    [customAdhkar]
  );

  const activeCategoryMeta = useMemo(
    () => ADHKAR_CATEGORIES.find((c) => c.id === selectedCategory),
    [selectedCategory]
  );

  const filteredItems = useMemo(() => {
    const normalizedQuery = stripArabicTashkeel(searchQuery);

    return allAdhkar.filter((item) => {
      if (normalizedQuery) {
        const hayTitle = stripArabicTashkeel(item.title);
        const hayText = stripArabicTashkeel(item.text);
        const haySource = stripArabicTashkeel(item.source);
        return (
          hayTitle.includes(normalizedQuery) ||
          hayText.includes(normalizedQuery) ||
          haySource.includes(normalizedQuery)
        );
      }

      if (selectedCategory === 'favorites') {
        return favorites.includes(item.id);
      }
      return item.categoryId === selectedCategory;
    });
  }, [allAdhkar, searchQuery, selectedCategory, favorites]);

  const completedInCategory = useMemo(() => {
    return filteredItems.filter((item) => (dhikrTapProgress[item.id] ?? 0) >= item.repeat).length;
  }, [filteredItems, dhikrTapProgress]);

  return (
    <div className="space-y-6">
      {/* Header, Add Button & Search */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111C18] dark:text-[#EEF3F0]">
            مكتبة الأذكار اليومية
          </h1>
          <p className="mt-1 text-sm text-[#4A6158] dark:text-[#9CB2A8]">
            أذكار صحيحة موثّقة من القرآن الكريم والسنة النبوية، مع إمكانية إضافة أذكارك الخاصة
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenAddDhikr}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B3B2B] text-white dark:bg-[#C8A253] dark:text-[#071510] text-xs font-semibold hover:opacity-95 flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-opacity"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة ذكر</span>
          </button>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#667D74] dark:text-[#9CB2A8] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث في جميع الأذكار..."
              className="w-full min-h-[44px] pr-10 pl-10 py-2 rounded-xl border border-[#0B3B2B]/15 bg-white text-sm text-[#111C18] placeholder:text-[#788D84] focus:outline-none focus:ring-2 focus:ring-[#0B3B2B]/30 dark:border-[#C8A253]/20 dark:bg-[#0D211A] dark:text-[#EEF3F0] dark:placeholder:text-[#7B9288] dark:focus:ring-[#C8A253]/35"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center absolute left-0 top-1/2 -translate-y-1/2 text-[#667D74]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      {!searchQuery && (
        <div
          role="tablist"
          aria-label="تصنيفات الأذكار"
          className="flex items-center gap-2 overflow-x-auto pb-2"
        >
          {ADHKAR_CATEGORIES.map((category) => {
            const isActive = selectedCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChangeCategory(category.id)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[#0B3B2B] text-white dark:bg-[#C8A253] dark:text-[#071510]'
                    : 'bg-white border border-[#0B3B2B]/12 text-[#3B5249] hover:border-[#0B3B2B]/30 dark:bg-[#0D211A] dark:border-[#C8A253]/15 dark:text-[#C5D5CD]'
                }`}
              >
                {category.title}
              </button>
            );
          })}

          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'favorites'}
            onClick={() => onChangeCategory('favorites')}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === 'favorites'
                ? 'bg-[#8E6D26] text-white dark:bg-[#C8A253] dark:text-[#071510]'
                : 'bg-white border border-[#0B3B2B]/12 text-[#3B5249] hover:border-[#0B3B2B]/30 dark:bg-[#0D211A] dark:border-[#C8A253]/15 dark:text-[#C5D5CD]'
            }`}
          >
            المفضلة ({favorites.length})
          </button>
        </div>
      )}

      {/* Active Section Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-2 border-b border-[#0B3B2B]/10 dark:border-[#C8A253]/15">
        <div>
          <h2 className="text-base font-semibold text-[#111C18] dark:text-[#EEF3F0]">
            {searchQuery
              ? `نتائج البحث عن "${searchQuery}"`
              : selectedCategory === 'favorites'
              ? 'الأذكار المحفوظة في المفضلة'
              : activeCategoryMeta?.title}
          </h2>
          {!searchQuery && activeCategoryMeta && (
            <p className="text-xs text-[#5A7067] dark:text-[#9CB2A8] mt-0.5">
              {activeCategoryMeta.subtitle} · {activeCategoryMeta.recommendedWindow}
            </p>
          )}
        </div>

        <p className="text-xs font-medium tabular-nums text-[#0B3B2B] dark:text-[#D4B16A]">
          المكتمل: {completedInCategory} / {filteredItems.length}
        </p>
      </div>

      {/* Adhkar Cards Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-[#0B3B2B]/10 dark:border-[#C8A253]/15 bg-white dark:bg-[#0D211A] p-10 text-center">
          <p className="text-base font-medium text-[#111C18] dark:text-[#EEF3F0]">
            {selectedCategory === 'favorites' && !searchQuery
              ? 'لا توجد أذكار في المفضلة بعد'
              : 'لم يتم العثور على أذكار مطابقة للبحث'}
          </p>
          <p className="mt-1.5 text-sm text-[#5A7067] dark:text-[#9CB2A8]">
            {selectedCategory === 'favorites' && !searchQuery
              ? 'اضغط على أيقونة القلب في أي ذكر لإضافته هنا.'
              : 'جرّب البحث بكلمة أخرى أو تصفح التصنيفات.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredItems.map((dhikr) => {
            const catTitle = ADHKAR_CATEGORIES.find((c) => c.id === dhikr.categoryId)?.title;
            return (
              <DhikrCard
                key={dhikr.id}
                dhikr={dhikr}
                currentCount={dhikrTapProgress[dhikr.id] ?? 0}
                isFavorite={favorites.includes(dhikr.id)}
                fontSize={fontSize}
                categoryLabel={
                  searchQuery || selectedCategory === 'favorites' || dhikr.isCustom
                    ? catTitle
                    : undefined
                }
                onTapCount={onTapCount}
                onCompleteAll={onCompleteAll}
                onResetSingle={onResetSingle}
                onToggleFavorite={onToggleFavorite}
                onShare={onShare}
                onDeleteCustom={onDeleteCustomDhikr}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};
