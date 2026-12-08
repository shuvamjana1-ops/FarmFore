import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useI18n } from '../hooks/useI18n';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { t } = useI18n();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-[#5EBE97]/30 bg-[#174D38]/90 text-sm font-medium text-[#D6F7E8] hover:bg-[#2E7D5B]/60 hover:border-[#5EBE97]/60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97]"
      >
        <Download className="w-4 h-4 text-[#5EBE97]" aria-hidden="true" />
        <span>{t.pwa.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-[#5EBE97]/28 bg-[#174D38]/90 text-sm font-medium text-[#D6F7E8] hover:bg-[#2E7D5B]/60 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4 text-[#5EBE97]" aria-hidden="true" />
          <span>{t.pwa.installIOS}</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#071D16]/80 backdrop-blur-sm p-4"
          >
            <div className="w-full max-w-sm rounded-2xl bg-[#0E3B2E] p-6 border border-[#5EBE97]/30 shadow-2xl">
              <div className="flex items-start justify-between gap-4">
                <h3 id="ios-install-title" className="text-lg font-display font-semibold text-[#D6F7E8]">
                  {t.pwa.iosTitle}
                </h3>
                <button
                  type="button"
                  aria-label={t.pwa.close}
                  onClick={() => setShowIOSGuide(false)}
                  className="p-2 rounded-lg text-[#A6D2C1] hover:bg-[#174D38] hover:text-[#D6F7E8]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2 text-sm text-[#A6D2C1] list-decimal list-inside">
                <li>{t.pwa.iosStep1}</li>
                <li>{t.pwa.iosStep2}</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#2E7D5B] text-[#F2FDF8] text-sm font-semibold hover:bg-[#5EBE97] hover:text-[#071D16] transition-colors"
              >
                {t.pwa.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
