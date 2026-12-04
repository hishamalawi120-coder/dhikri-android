import React from 'react';
import { X } from 'lucide-react';
import { ADHKAR_CATEGORIES } from '../data/adhkar';
import { DhikrItem, FontSizeOption } from '../types/dhikri';
import { DhikrCard } from './DhikrCard';

interface DhikrFocusModalProps {
  dhikr: DhikrItem | null;
  currentCount: number;
  isFavorite: boolean;
  fontSize: FontSizeOption;
  onClose: () => void;
  onTapCount: (dhikr: DhikrItem) => void;
  onCompleteAll: (dhikr: DhikrItem) => void;
  onResetSingle: (dhikrId: string) => void;
  onToggleFavorite: (dhikrId: string) => void;
  onShare: (dhikr: DhikrItem) => void;
}

export const DhikrFocusModal: React.FC<DhikrFocusModalProps> = ({
  dhikr,
  currentCount,
  isFavorite,
  fontSize,
  onClose,
  onTapCount,
  onCompleteAll,
  onResetSingle,
  onToggleFavorite,
  onShare,
}) => {
  if (!dhikr) return null;
  const catLabel = ADHKAR_CATEGORIES.find((c) => c.id === dhikr.categoryId)?.title;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl rounded-3xl bg-[#F7F8F5] dark:bg-[#071510] border border-[#0B3B2B]/15 dark:border-[#C8A253]/25 p-4 sm:p-6 max-h-[90vh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#111C18] dark:text-[#EEF3F0]">
            الذكر المختار
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A7067] hover:text-[#111C18] dark:text-[#9CB2A8] dark:hover:text-[#EEF3F0]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <DhikrCard
          dhikr={dhikr}
          currentCount={currentCount}
          isFavorite={isFavorite}
          fontSize={fontSize}
          categoryLabel={catLabel}
          onTapCount={onTapCount}
          onCompleteAll={onCompleteAll}
          onResetSingle={onResetSingle}
          onToggleFavorite={onToggleFavorite}
          onShare={onShare}
        />
      </div>
    </div>
  );
};
