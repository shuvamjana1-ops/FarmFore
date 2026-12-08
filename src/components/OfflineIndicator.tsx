import React from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useI18n } from '../hooks/useI18n';
import { formatDateTime } from '../utils/formatters';

interface OfflineIndicatorProps {
  cachedAt?: string | null;
  onRetry?: () => void;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ cachedAt, onRetry }) => {
  const isOnline = useOnlineStatus();
  const { t, language, format } = useI18n();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 left-4 right-4 md:right-auto z-50 flex flex-wrap items-center gap-3 rounded-xl bg-[#0E3B2E] border border-[#FBBF24]/45 px-4 py-3 text-sm font-medium text-[#FDE68A] shadow-2xl max-w-lg"
    >
      <WifiOff className="w-4 h-4 shrink-0 text-[#FBBF24]" aria-hidden="true" />
      <div className="flex-1 min-w-[180px]">
        <p>{t.pwa.offlineBanner}</p>
        {cachedAt && (
          <p className="text-xs text-[#A6D2C1] mt-0.5">
            {format(t.dashboard.cachedBanner, { time: formatDateTime(cachedAt, language) })}
          </p>
        )}
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="min-h-[36px] px-3 py-1 rounded-lg bg-[#2E7D5B] hover:bg-[#5EBE97] hover:text-[#071D16] text-[#F2FDF8] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.dashboard.retryBtn}</span>
        </button>
      )}
    </div>
  );
};
