import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          compact
            ? 'min-h-[44px] px-4 py-2 rounded-xl bg-[#0B3B2B] text-white text-xs font-medium hover:bg-[#13503B] dark:bg-[#C8A253] dark:text-[#071510] dark:hover:bg-[#D4B16A] flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors'
            : 'min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B3B2B] text-white text-sm font-medium hover:bg-[#13503B] dark:bg-[#C8A253] dark:text-[#071510] dark:hover:bg-[#D4B16A] flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors'
        }
      >
        <Download className="w-4 h-4" />
        <span>تثبيت التطبيق على الهاتف</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#0B3B2B]/20 text-[#0B3B2B] dark:border-[#C8A253]/30 dark:text-[#D4B16A] text-xs font-medium hover:bg-[#0B3B2B]/5 flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Smartphone className="w-4 h-4" />
          <span>تثبيت على iPhone</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0D211A] border border-[#0B3B2B]/15 dark:border-[#C8A253]/20 p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#111C18] dark:text-[#EEF3F0]">
                  تثبيت تطبيق ذِكري على iOS
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="إغلاق"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5A7067]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-[#4A6158] dark:text-[#9CB2A8] list-decimal list-inside">
                <li>اضغط على زر المشاركة (Share) في شريط متصفح Safari.</li>
                <li>اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).</li>
                <li>سيعمل التطبيق بعدها دون إنترنت كأنه تطبيق أصلي.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#0B3B2B] text-white text-sm font-medium dark:bg-[#C8A253] dark:text-[#071510]"
              >
                حسناً
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
