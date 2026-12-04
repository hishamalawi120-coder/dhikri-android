import React, { useState } from 'react';
import { Check, RotateCcw, Target } from 'lucide-react';
import { TASBIH_PRESETS } from '../data/adhkar';
import { FontSizeOption } from '../types/dhikri';
import { getDhikrFontSizeClass } from '../utils/arabic';

interface TasbihViewProps {
  selectedTasbihId: string;
  sessionCount: number;
  dailyGoal: number;
  todayTasbihCount: number;
  lifetimeTotal: number;
  fontSize: FontSizeOption;
  onSelectPreset: (id: string) => void;
  onIncrement: () => void;
  onResetSession: () => void;
  onUpdateGoal: (goal: number) => void;
}

export const TasbihView: React.FC<TasbihViewProps> = ({
  selectedTasbihId,
  sessionCount,
  dailyGoal,
  todayTasbihCount,
  lifetimeTotal,
  fontSize,
  onSelectPreset,
  onIncrement,
  onResetSession,
  onUpdateGoal,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(dailyGoal));

  const activePreset =
    TASBIH_PRESETS.find((p) => p.id === selectedTasbihId) ?? TASBIH_PRESETS[0];

  const goalRatio = Math.min(1, todayTasbihCount / Math.max(1, dailyGoal));
  const ringRadius = 96;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = ringCircumference * (1 - goalRatio);

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(goalInput, 10);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 10000) {
      onUpdateGoal(parsed);
      setEditingGoal(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#111C18] dark:text-[#EEF3F0]">
            المسبحة الإلكترونية
          </h1>
          <p className="mt-1 text-sm text-[#4A6158] dark:text-[#9CB2A8]">
            يُحفظ عداد التسبيح تلقائياً حتى بعد إغلاق التطبيق
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-[#4A6158] dark:text-[#9CB2A8]">
          <span>المجموع الكلي:</span>
          <span className="text-sm font-bold tabular-nums text-[#0B3B2B] dark:text-[#D4B16A]">
            {lifetimeTotal}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Counter Card */}
        <div className="lg:col-span-7 rounded-3xl border border-[#0B3B2B]/12 dark:border-[#C8A253]/20 bg-white dark:bg-[#0D211A] p-6 sm:p-8 flex flex-col items-center text-center">
          {/* Active Dhikr Phrase */}
          <p
            className={`font-dhikr text-[#0B3B2B] dark:text-[#F4F7F5] text-balance ${getDhikrFontSizeClass(
              fontSize
            )}`}
          >
            {activePreset.text}
          </p>
          <p className="mt-1.5 text-xs text-[#5A7067] dark:text-[#9CB2A8]">
            المصدر: {activePreset.source}
          </p>

          {/* Interactive Large Counter Ring */}
          <button
            type="button"
            onClick={onIncrement}
            aria-label="اضغط لإضافة تسبيحة"
            className="mt-7 relative w-60 h-60 rounded-full flex items-center justify-center select-none active:scale-[0.97] transition-transform duration-150 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0B3B2B]/30 dark:focus-visible:ring-[#C8A253]/40 cursor-pointer"
          >
            <svg className="w-full h-full -rotate-90" viewBox="0 0 220 220" aria-hidden="true">
              <circle
                cx="110"
                cy="110"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                className="text-[#0B3B2B]/10 dark:text-white/10"
              />
              <circle
                cx="110"
                cy="110"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={strokeDashoffset}
                className="text-[#0B3B2B] dark:text-[#C8A253] transition-all duration-200"
              />
            </svg>

            <div className="absolute inset-4 rounded-full bg-[#F7F9F7] dark:bg-[#0A1A14] border border-[#0B3B2B]/10 dark:border-[#C8A253]/20 flex flex-col items-center justify-center">
              <span className="text-5xl font-bold tabular-nums text-[#0B3B2B] dark:text-[#EEF3F0]">
                {sessionCount}
              </span>
              <span className="mt-2 text-xs font-medium text-[#5A7067] dark:text-[#D4B16A]">
                اضغط للتسبيح
              </span>
            </div>
          </button>

          {/* Today Progress vs Daily Goal */}
          <div className="mt-6 w-full max-w-sm flex items-center justify-between text-xs text-[#4A6158] dark:text-[#9CB2A8] px-2">
            <span>
              تسبيحات اليوم:{' '}
              <strong className="tabular-nums text-[#111C18] dark:text-[#EEF3F0]">
                {todayTasbihCount}
              </strong>
            </span>
            <span>
              الهدف اليومي:{' '}
              <strong className="tabular-nums text-[#8E6D26] dark:text-[#D4B16A]">
                {dailyGoal}
              </strong>
            </span>
          </div>

          {todayTasbihCount >= dailyGoal && (
            <p className="mt-2 text-xs font-medium text-[#0B3B2B] dark:text-[#D4B16A] flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              <span>أتممت هدفك اليومي من التسبيح بحمد الله</span>
            </p>
          )}

          {/* Action Bar: Big Add + Reset + Daily Goal */}
          <div className="mt-6 w-full max-w-sm grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onIncrement}
              className="col-span-2 min-h-[52px] rounded-2xl bg-[#0B3B2B] text-white text-base font-semibold hover:bg-[#13503B] active:scale-[0.98] transition-all dark:bg-[#C8A253] dark:text-[#071510] dark:hover:bg-[#D4B16A]"
            >
              إضافة تسبيحة (+1)
            </button>

            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[44px] px-4 rounded-xl border border-[#0B3B2B]/15 text-[#3B5249] hover:bg-[#0B3B2B]/5 dark:border-[#C8A253]/20 dark:text-[#C5D5CD] text-xs font-medium flex items-center justify-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة التصفير</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setGoalInput(String(dailyGoal));
                setEditingGoal((prev) => !prev);
              }}
              className="min-h-[44px] px-4 rounded-xl border border-[#0B3B2B]/15 text-[#3B5249] hover:bg-[#0B3B2B]/5 dark:border-[#C8A253]/20 dark:text-[#C5D5CD] text-xs font-medium flex items-center justify-center gap-2 transition-colors"
            >
              <Target className="w-4 h-4" />
              <span>تحديد الهدف اليومي</span>
            </button>
          </div>

          {/* Inline Goal Editor */}
          {editingGoal && (
            <form
              onSubmit={handleSaveGoal}
              className="mt-4 w-full max-w-sm rounded-2xl border border-[#0B3B2B]/15 dark:border-[#C8A253]/20 p-4 bg-[#F7F8F5] dark:bg-[#081611] space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                {[33, 99, 100, 500].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setGoalInput(String(preset));
                      onUpdateGoal(preset);
                      setEditingGoal(false);
                    }}
                    className="flex-1 min-h-[40px] rounded-xl border border-[#0B3B2B]/15 dark:border-[#C8A253]/20 bg-white dark:bg-[#0D211A] text-xs font-semibold tabular-nums text-[#111C18] dark:text-[#EEF3F0]"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  className="flex-1 min-h-[44px] px-3 rounded-xl border border-[#0B3B2B]/20 bg-white dark:bg-[#0D211A] dark:border-[#C8A253]/25 text-sm tabular-nums"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-xl bg-[#0B3B2B] text-white dark:bg-[#C8A253] dark:text-[#071510] text-xs font-semibold"
                >
                  حفظ
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Tasbih Phrase Selector Column */}
        <div className="lg:col-span-5 rounded-3xl border border-[#0B3B2B]/12 dark:border-[#C8A253]/20 bg-white dark:bg-[#0D211A] p-5 sm:p-6">
          <h2 className="text-base font-semibold text-[#111C18] dark:text-[#EEF3F0]">
            اختر صيغة الذكر
          </h2>
          <p className="mt-1 text-xs text-[#5A7067] dark:text-[#9CB2A8]">
            صيغ تسبيح وذكر مأثورة عن النبي ﷺ
          </p>

          <div className="mt-4 space-y-2.5">
            {TASBIH_PRESETS.map((preset) => {
              const isSelected = preset.id === activePreset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset.id)}
                  className={`w-full min-h-[56px] text-right p-3.5 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'border-[#0B3B2B] bg-[#EFF5F1] dark:border-[#C8A253] dark:bg-[#132C22]'
                      : 'border-[#0B3B2B]/10 hover:border-[#0B3B2B]/25 dark:border-[#C8A253]/12 dark:hover:border-[#C8A253]/30'
                  }`}
                >
                  <div>
                    <p className="font-dhikr text-base font-medium text-[#111C18] dark:text-[#EEF3F0]">
                      {preset.text}
                    </p>
                    <p className="text-[11px] text-[#5A7067] dark:text-[#9CB2A8] mt-0.5">
                      {preset.source} · هدف مقترح: {preset.defaultGoal}
                    </p>
                  </div>
                  {isSelected && (
                    <Check className="w-4 h-4 text-[#0B3B2B] dark:text-[#D4B16A] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Confirmation Dialog for Reset */}
      {confirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0D211A] border border-[#0B3B2B]/15 dark:border-[#C8A253]/25 p-6">
            <h3 className="text-base font-bold text-[#111C18] dark:text-[#EEF3F0]">
              تأكيد إعادة التصفير
            </h3>
            <p className="mt-2 text-sm text-[#4A6158] dark:text-[#9CB2A8]">
              هل تريد تصفير عداد الجلسة الحالية؟ سيبقى مجموعك اليومي والإجمالي محفوظاً في الإحصائيات.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onResetSession();
                  setConfirmReset(false);
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-[#9B2C2C] text-white text-sm font-medium hover:bg-[#7F2323]"
              >
                نعم، تصفير
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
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
