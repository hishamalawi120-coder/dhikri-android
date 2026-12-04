import React from 'react';
import { Check, Heart, RotateCcw, Share2, Trash2 } from 'lucide-react';
import { DhikrItem, FontSizeOption } from '../types/dhikri';
import { formatRepeatLabel, getDhikrFontSizeClass } from '../utils/arabic';

interface DhikrCardProps {
  dhikr: DhikrItem;
  currentCount: number;
  isFavorite: boolean;
  fontSize: FontSizeOption;
  categoryLabel?: string;
  onTapCount: (dhikr: DhikrItem) => void;
  onCompleteAll: (dhikr: DhikrItem) => void;
  onResetSingle: (dhikrId: string) => void;
  onToggleFavorite: (dhikrId: string) => void;
  onShare: (dhikr: DhikrItem) => void;
  onDeleteCustom?: (dhikrId: string) => void;
}

export const DhikrCard: React.FC<DhikrCardProps> = ({
  dhikr,
  currentCount,
  isFavorite,
  fontSize,
  categoryLabel,
  onTapCount,
  onCompleteAll,
  onResetSingle,
  onToggleFavorite,
  onShare,
  onDeleteCustom,
}) => {
  const isCompleted = currentCount >= dhikr.repeat;
  const remaining = Math.max(0, dhikr.repeat - currentCount);
  const progressPct = Math.min(100, Math.round((currentCount / dhikr.repeat) * 100));

  return (
    <article
      className={`rounded-2xl border p-5 transition-colors duration-200 ${
        isCompleted
          ? 'border-[#0B3B2B]/25 bg-[#EFF5F1] dark:border-[#C8A253]/30 dark:bg-[#0D271E]'
          : 'border-[#0B3B2B]/10 bg-white dark:border-[#C8A253]/12 dark:bg-[#0D211A]'
      }`}
    >
      {/* Top unboxed metadata row */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-[#111C18] dark:text-[#EEF3F0]">
            {dhikr.title}
          </h3>
          <p className="mt-1 text-xs text-[#4A6158] dark:text-[#9CB2A8]">
            {categoryLabel ? `${categoryLabel} · ` : ''}
            التكرار المطلوب: {formatRepeatLabel(dhikr.repeat)}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {dhikr.isCustom && onDeleteCustom && (
            <button
              type="button"
              onClick={() => onDeleteCustom(dhikr.id)}
              aria-label="حذف الذكر المضاف"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#9B2C2C] hover:bg-[#9B2C2C]/8 dark:text-red-300 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleFavorite(dhikr.id)}
            aria-label={isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
              isFavorite
                ? 'text-[#B88928] dark:text-[#D4B16A]'
                : 'text-[#667D74] hover:text-[#0B3B2B] dark:text-[#8CA399] dark:hover:text-[#EEF3F0]'
            }`}
          >
            <Heart className="w-5 h-5" fill={isFavorite ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            onClick={() => onShare(dhikr)}
            aria-label="مشاركة الذكر"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#667D74] hover:text-[#0B3B2B] dark:text-[#8CA399] dark:hover:text-[#EEF3F0] transition-colors"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Vocalized Arabic Dhikr Text */}
      <p
        className={`font-dhikr mt-4 text-[#0F241D] dark:text-[#F4F7F5] ${getDhikrFontSizeClass(
          fontSize
        )}`}
      >
        {dhikr.text}
      </p>

      {/* Authentic Source & Benefit */}
      <div className="mt-4 pt-3 border-t border-[#0B3B2B]/8 dark:border-[#EEF3F0]/8 text-xs text-[#4A6158] dark:text-[#9CB2A8] space-y-1">
        <p>المصدر: {dhikr.source}</p>
        {dhikr.benefit && <p className="text-[#8E6D26] dark:text-[#D4B16A]">الفضل: {dhikr.benefit}</p>}
      </div>

      {/* Progress Bar */}
      {dhikr.repeat > 1 && (
        <div className="mt-4 h-1.5 w-full rounded-full bg-[#0B3B2B]/10 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#0B3B2B] dark:bg-[#C8A253] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {/* Action Controls */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {!isCompleted ? (
            <button
              type="button"
              onClick={() => onTapCount(dhikr)}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0B3B2B] text-white text-sm font-medium hover:bg-[#13503B] active:scale-[0.98] transition-all dark:bg-[#C8A253] dark:text-[#071510] dark:hover:bg-[#D4B16A] whitespace-nowrap shrink-0 flex items-center gap-2"
            >
              <span className="tabular-nums font-semibold">
                {dhikr.repeat > 1 ? `تسجيل (${currentCount} / ${dhikr.repeat})` : 'أتممت القراءة'}
              </span>
            </button>
          ) : (
            <div className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B3B2B]/10 text-[#0B3B2B] dark:bg-[#C8A253]/20 dark:text-[#D4B16A] text-sm font-medium flex items-center gap-2 whitespace-nowrap shrink-0">
              <Check className="w-4 h-4" />
              <span>تم الإتمام بحمد الله</span>
            </div>
          )}

          {!isCompleted && dhikr.repeat > 1 && (
            <button
              type="button"
              onClick={() => onCompleteAll(dhikr)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#0B3B2B]/20 text-[#0B3B2B] dark:border-[#C8A253]/30 dark:text-[#D4B16A] text-xs font-medium hover:bg-[#0B3B2B]/5 dark:hover:bg-[#C8A253]/10 transition-colors whitespace-nowrap shrink-0"
            >
              إتمام الكل ({remaining})
            </button>
          )}
        </div>

        {currentCount > 0 && (
          <button
            type="button"
            onClick={() => onResetSingle(dhikr.id)}
            className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium text-[#5A7067] hover:text-[#0B3B2B] dark:text-[#9CB2A8] dark:hover:text-[#EEF3F0] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة</span>
          </button>
        )}
      </div>
    </article>
  );
};
