import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ADHKAR_CATEGORIES } from '../data/adhkar';
import { CategoryId, DhikrItem } from '../types/dhikri';

interface AddDhikrModalProps {
  isOpen: boolean;
  defaultCategory: CategoryId;
  onClose: () => void;
  onAdd: (dhikr: DhikrItem) => void;
}

export const AddDhikrModal: React.FC<AddDhikrModalProps> = ({
  isOpen,
  defaultCategory,
  onClose,
  onAdd,
}) => {
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [categoryId, setCategoryId] = useState<CategoryId>(defaultCategory);
  const [repeat, setRepeat] = useState<string>('1');
  const [source, setSource] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setCategoryId(defaultCategory);
      setError('');
    }
  }, [isOpen, defaultCategory]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanText = text.trim();
    if (!cleanText) {
      setError('يرجى كتابة نص الذكر قبل الحفظ');
      return;
    }

    const parsedRepeat = parseInt(repeat, 10);
    const finalRepeat = !Number.isNaN(parsedRepeat) && parsedRepeat >= 1 ? parsedRepeat : 1;

    const newItem: DhikrItem = {
      id: `custom_${Date.now()}`,
      categoryId,
      title: title.trim() || 'ذكر خاص',
      text: cleanText,
      repeat: Math.min(1000, finalRepeat),
      source: source.trim() || 'ذكر مضاف شخصياً',
      isShortForNotification: cleanText.length <= 160,
      isCustom: true,
    };

    onAdd(newItem);
    setTitle('');
    setText('');
    setRepeat('1');
    setSource('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#0D211A] border border-[#0B3B2B]/15 dark:border-[#C8A253]/25 p-6 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[#111C18] dark:text-[#EEF3F0]">
            إضافة ذكر جديد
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

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#3B5249] dark:text-[#C5D5CD] mb-1.5">
              عنوان الذكر
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: دعاء قضاء الحاجة أو ذكر مأثور"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#0B3B2B]/15 bg-[#F7F8F5] text-sm text-[#111C18] focus:outline-none focus:ring-2 focus:ring-[#0B3B2B]/30 dark:border-[#C8A253]/20 dark:bg-[#081611] dark:text-[#EEF3F0]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3B5249] dark:text-[#C5D5CD] mb-1.5">
              نص الذكر *
            </label>
            <textarea
              rows={4}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError('');
              }}
              placeholder="اكتب الذكر أو الدعاء هنا..."
              className="font-dhikr w-full p-3.5 rounded-xl border border-[#0B3B2B]/15 bg-[#F7F8F5] text-lg leading-relaxed text-[#111C18] focus:outline-none focus:ring-2 focus:ring-[#0B3B2B]/30 dark:border-[#C8A253]/20 dark:bg-[#081611] dark:text-[#EEF3F0]"
            />
            {error && (
              <p className="mt-1 text-xs font-medium text-[#9B2C2C] dark:text-red-300">
                {error}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3B5249] dark:text-[#C5D5CD] mb-1.5">
                التصنيف
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value as CategoryId)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[#0B3B2B]/15 bg-[#F7F8F5] text-xs font-medium text-[#111C18] dark:border-[#C8A253]/20 dark:bg-[#081611] dark:text-[#EEF3F0]"
              >
                {ADHKAR_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3B5249] dark:text-[#C5D5CD] mb-1.5">
                عدد مرات التكرار
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={repeat}
                  onChange={(e) => setRepeat(e.target.value)}
                  className="w-20 min-h-[44px] px-3 rounded-xl border border-[#0B3B2B]/15 bg-[#F7F8F5] text-sm tabular-nums text-center text-[#111C18] dark:border-[#C8A253]/20 dark:bg-[#081611] dark:text-[#EEF3F0]"
                />
                <div className="flex items-center gap-1">
                  {[1, 3, 10, 33].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRepeat(String(n))}
                      className={`min-h-[38px] px-2.5 rounded-lg text-xs font-semibold tabular-nums ${
                        repeat === String(n)
                          ? 'bg-[#0B3B2B] text-white dark:bg-[#C8A253] dark:text-[#071510]'
                          : 'border border-[#0B3B2B]/15 text-[#4A6158] dark:border-[#C8A253]/20 dark:text-[#C5D5CD]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3B5249] dark:text-[#C5D5CD] mb-1.5">
              المصدر أو ملاحظة (اختياري)
            </label>
            <input
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="مثال: القرآن الكريم أو ذكر شخصي"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#0B3B2B]/15 bg-[#F7F8F5] text-sm text-[#111C18] focus:outline-none focus:ring-2 focus:ring-[#0B3B2B]/30 dark:border-[#C8A253]/20 dark:bg-[#081611] dark:text-[#EEF3F0]"
            />
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              className="flex-1 min-h-[46px] rounded-xl bg-[#0B3B2B] text-white dark:bg-[#C8A253] dark:text-[#071510] text-sm font-semibold hover:opacity-95 transition-opacity"
            >
              حفظ وإظهار الذكر
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] px-5 rounded-xl border border-[#0B3B2B]/20 dark:border-[#C8A253]/25 text-sm font-medium text-[#111C18] dark:text-[#EEF3F0]"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
