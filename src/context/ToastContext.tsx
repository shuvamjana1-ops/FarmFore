import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ShowToastOptions {
  variant: ToastVariant;
  message: string;
  durationMs?: number;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastContextValue {
  toasts: ToastItem[];
  showToast: (options: ShowToastOptions) => string;
  dismissToast: (id: string) => void;
  success: (message: string, durationMs?: number) => string;
  error: (message: string, options?: { actionLabel?: string; onAction?: () => void }) => string;
  warning: (message: string, durationMs?: number) => string;
  info: (message: string, durationMs?: number) => string;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function mapFriendlyError(
  err: unknown,
  fallback = 'Unable to connect. Please check your internet connection.'
): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  const lower = raw.toLowerCase();
  if (!raw) return fallback;
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('load failed') ||
    lower.includes('err_internet_disconnected')
  ) {
    return 'Unable to connect. Please check your internet connection.';
  }
  if (lower.includes('invalid email or password')) {
    return 'Unable to sign in. Please check your details.';
  }
  if (lower.includes('open-meteo') || lower.includes('weather_unavailable')) {
    return 'Weather information is temporarily unavailable.';
  }
  if (lower.includes('bedrock') || lower.includes('ai advisory') || lower.includes('empty response')) {
    return 'FarmFore AI is temporarily unavailable. Please try again.';
  }
  // Return clean server message if already user-readable (not raw JSON/stack)
  if (!raw.includes('{') && !raw.includes('at ') && raw.length <= 180) {
    return raw;
  }
  return fallback;
}

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({ variant, message, durationMs, actionLabel, onAction }: ShowToastOptions): string => {
      const cleanMessage = message.trim();
      if (!cleanMessage) return '';

      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      setToasts((prev) => {
        // Prevent duplicate simultaneous spam with identical message & variant
        const filtered = prev.filter(
          (item) => !(item.variant === variant && item.message === cleanMessage)
        );
        return [...filtered.slice(-2), { id, variant, message: cleanMessage, actionLabel, onAction }];
      });

      const timeout = durationMs ?? (variant === 'error' ? 6500 : 4200);
      if (timeout > 0) {
        const timer = setTimeout(() => {
          dismissToast(id);
        }, timeout);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismissToast]
  );

  const success = useCallback(
    (message: string, durationMs?: number) => showToast({ variant: 'success', message, durationMs }),
    [showToast]
  );

  const error = useCallback(
    (message: string, options?: { actionLabel?: string; onAction?: () => void }) =>
      showToast({
        variant: 'error',
        message,
        actionLabel: options?.actionLabel,
        onAction: options?.onAction,
      }),
    [showToast]
  );

  const warning = useCallback(
    (message: string, durationMs?: number) => showToast({ variant: 'warning', message, durationMs }),
    [showToast]
  );

  const info = useCallback(
    (message: string, durationMs?: number) => showToast({ variant: 'info', message, durationMs }),
    [showToast]
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      toasts,
      showToast,
      dismissToast,
      success,
      error,
      warning,
      info,
    }),
    [toasts, showToast, dismissToast, success, error, warning, info]
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
