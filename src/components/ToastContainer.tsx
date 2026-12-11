import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast, type ToastVariant } from '../context/ToastContext';

const VARIANT_STYLES: Record<
  ToastVariant,
  {
    container: string;
    icon: React.ComponentType<{ className?: string }>;
    iconColor: string;
  }
> = {
  success: {
    container: 'bg-[#0E3B2E] border-[#5EBE97]/55 text-[#D6F7E8]',
    icon: CheckCircle2,
    iconColor: 'text-[#5EBE97]',
  },
  error: {
    container: 'bg-[#2A1215] border-[#F87171]/55 text-[#FECACA]',
    icon: AlertCircle,
    iconColor: 'text-[#F87171]',
  },
  warning: {
    container: 'bg-[#281E0B] border-[#FBBF24]/50 text-[#FDE68A]',
    icon: AlertTriangle,
    iconColor: 'text-[#FBBF24]',
  },
  info: {
    container: 'bg-[#0E3B2E] border-[#5EBE97]/35 text-[#D6F7E8]',
    icon: Info,
    iconColor: 'text-[#5EBE97]',
  },
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-label="Notifications"
      className="fixed bottom-20 md:bottom-6 right-3 left-3 sm:left-auto sm:right-5 z-50 flex flex-col gap-2.5 sm:w-full sm:max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const style = VARIANT_STYLES[toast.variant];
        const Icon = style.icon;
        const isAlert = toast.variant === 'error' || toast.variant === 'warning';

        return (
          <div
            key={toast.id}
            role={isAlert ? 'alert' : 'status'}
            aria-live={isAlert ? 'assertive' : 'polite'}
            className={`pointer-events-auto rounded-xl border px-4 py-3 shadow-[0_18px_40px_-14px_rgba(2,12,8,0.85)] backdrop-blur-md flex items-start gap-3 transition-colors ${style.container}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${style.iconColor}`} aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium leading-snug break-words">{toast.message}</p>
              {toast.actionLabel && toast.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onAction?.();
                    dismissToast(toast.id);
                  }}
                  className="mt-2 inline-flex items-center text-xs font-semibold underline underline-offset-4 text-[#5EBE97] hover:text-[#D6F7E8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] rounded"
                >
                  {toast.actionLabel}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="shrink-0 -mr-1 -mt-1 p-1.5 rounded-lg text-current/75 hover:text-current hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
