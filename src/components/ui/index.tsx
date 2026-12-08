import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, ChevronDown, RefreshCw, Search, X } from 'lucide-react';

/* ============================================================================
   BUTTONS
   ============================================================================ */

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

const SIZE_MAP: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'min-h-[38px] px-3.5 py-2 text-xs',
  md: 'min-h-[44px] px-5 py-2.5 text-sm',
  lg: 'min-h-[50px] px-6 py-3 text-base',
};

export const PrimaryButton: React.FC<ButtonProps> = ({
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  type = 'button',
  ...props
}) => (
  <button
    type={type}
    className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap shrink-0 transition-all duration-150 bg-[#2E7D5B] text-[#F2FDF8] hover:bg-[#5EBE97] hover:text-[#071D16] active:bg-[#5EBE97] active:text-[#071D16] border border-[#5EBE97]/30 hover:border-[#5EBE97] shadow-[0_8px_24px_-12px_rgba(94,190,151,0.45)] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071D16] ${SIZE_MAP[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
    {...props}
  >
    {children}
  </button>
);

export const SecondaryButton: React.FC<ButtonProps> = ({
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  type = 'button',
  ...props
}) => (
  <button
    type={type}
    className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium whitespace-nowrap shrink-0 transition-all duration-150 bg-[#174D38]/85 text-[#D6F7E8] hover:bg-[#2E7D5B]/55 hover:border-[#5EBE97]/60 border border-[#5EBE97]/24 disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071D16] ${SIZE_MAP[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
    {...props}
  >
    {children}
  </button>
);

/* ============================================================================
   CARDS & METRICS
   ============================================================================ */

export interface DashboardCardProps extends React.HTMLAttributes<HTMLElement> {
  variant?: 'default' | 'deep' | 'glass';
  interactive?: boolean;
  as?: 'section' | 'article' | 'div';
}

export const DashboardCard: React.FC<DashboardCardProps> = ({
  variant = 'default',
  interactive = false,
  as = 'section',
  className = '',
  children,
  ...props
}) => {
  const Component = as;
  const surfaceClass =
    variant === 'deep'
      ? 'me-card-deep'
      : variant === 'glass'
      ? 'me-glass-panel'
      : 'me-card';

  return (
    <Component
      className={`rounded-2xl p-5 sm:p-6 ${surfaceClass} ${interactive ? 'me-card-interactive' : ''} ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
};

export interface MetricCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: React.ReactNode;
  accent?: 'mint' | 'default' | 'warning' | 'danger';
  className?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  subtext,
  icon,
  accent = 'mint',
  className = '',
}) => {
  const valueColor =
    accent === 'warning'
      ? 'text-[#FDE68A]'
      : accent === 'danger'
      ? 'text-[#FECACA]'
      : accent === 'mint'
      ? 'text-[#5EBE97]'
      : 'text-[#D6F7E8]';

  return (
    <div
      className={`rounded-xl bg-[#0E3B2E]/90 border border-[#5EBE97]/16 px-4 py-3.5 ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-[#A6D2C1]">{label}</p>
        {icon && <span className="text-[#5EBE97] shrink-0">{icon}</span>}
      </div>
      <p className={`mt-1.5 font-display text-2xl font-bold tabular-nums ${valueColor}`}>
        {value}
      </p>
      {subtext && <p className="mt-1 text-xs text-[#82B3A0]">{subtext}</p>}
    </div>
  );
};

/* ============================================================================
   LOADING, EMPTY & ERROR STATES
   ============================================================================ */

export const LoadingSkeleton: React.FC<{ lines?: number; className?: string }> = ({
  lines = 3,
  className = '',
}) => (
  <div className={`space-y-3 animate-pulse ${className}`} aria-busy="true">
    {Array.from({ length: lines }).map((_, idx) => (
      <div
        key={idx}
        className={`rounded-xl bg-[#0E3B2E] border border-[#5EBE97]/12 ${
          idx === 0 ? 'h-16' : 'h-10'
        }`}
      />
    ))}
  </div>
);

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = '',
}) => (
  <div
    className={`rounded-2xl me-card-deep p-8 sm:p-10 text-center flex flex-col items-center ${className}`}
  >
    {icon && (
      <div className="w-12 h-12 rounded-2xl bg-[#174D38] border border-[#5EBE97]/25 flex items-center justify-center text-[#5EBE97]">
        {icon}
      </div>
    )}
    <h3 className="mt-4 font-display text-lg font-semibold text-[#D6F7E8]">{title}</h3>
    <p className="mt-1.5 text-sm text-[#A6D2C1] max-w-md leading-relaxed">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export interface ErrorStateProps {
  title: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  secondaryAction?: React.ReactNode;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title,
  message,
  onRetry,
  retryLabel = 'Try again',
  secondaryAction,
  className = '',
}) => (
  <div
    role="alert"
    className={`rounded-2xl bg-[#EF4444]/12 border border-[#F87171]/35 p-5 sm:p-6 ${className}`}
  >
    <div className="flex items-start gap-3">
      <AlertCircle className="w-5 h-5 text-[#F87171] shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <h3 className="font-display text-base font-semibold text-[#FECACA]">{title}</h3>
        <p className="mt-1 text-sm text-[#FECACA]/90 leading-relaxed">{message}</p>
        {(onRetry || secondaryAction) && (
          <div className="mt-4 flex flex-wrap gap-2.5">
            {onRetry && (
              <SecondaryButton size="sm" onClick={onRetry}>
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{retryLabel}</span>
              </SecondaryButton>
            )}
            {secondaryAction}
          </div>
        )}
      </div>
    </div>
  </div>
);

/* ============================================================================
   SEARCHABLE DROPDOWN (MIDNIGHT EMERALD COMBOBOX)
   ============================================================================ */

export interface DropdownOption {
  value: string;
  label: string;
  meta?: string;
}

export interface SearchableDropdownProps {
  id: string;
  label?: string;
  placeholder: string;
  searchPlaceholder?: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string, option?: DropdownOption) => void;
  disabled?: boolean;
  emptyLabel?: string;
  clearable?: boolean;
}

export const SearchableDropdown: React.FC<SearchableDropdownProps> = ({
  id,
  label,
  placeholder,
  searchPlaceholder = 'Search...',
  value,
  options,
  onChange,
  disabled = false,
  emptyLabel = 'No matches found',
  clearable = false,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const selected = useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.meta && opt.meta.toLowerCase().includes(q))
    );
  }, [options, query]);

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-[#D6F7E8] mb-1.5">
          {label}
        </label>
      )}
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border text-left text-sm flex items-center justify-between gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] ${
          disabled
            ? 'bg-[#0B2C22]/50 border-[#5EBE97]/12 text-[#82B3A0]/70 cursor-not-allowed'
            : open
            ? 'bg-[#0B2C22] border-[#5EBE97] text-[#D6F7E8]'
            : 'bg-[#0B2C22] border-[#5EBE97]/24 text-[#D6F7E8] hover:border-[#5EBE97]/55'
        }`}
      >
        <span className={selected ? 'text-[#D6F7E8] font-medium truncate' : 'text-[#82B3A0] truncate'}>
          {selected ? selected.label : placeholder}
        </span>
        <span className="flex items-center gap-1 shrink-0">
          {clearable && selected && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear selection"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              className="p-0.5 rounded text-[#82B3A0] hover:text-[#D6F7E8]"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-[#5EBE97] transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </span>
      </button>

      {open && !disabled && (
        <div
          role="listbox"
          className="absolute z-40 mt-1.5 w-full rounded-xl bg-[#0E3B2E] border border-[#5EBE97]/30 shadow-[0_20px_44px_-12px_rgba(2,12,8,0.85)] overflow-hidden"
        >
          <div className="p-2 border-b border-[#5EBE97]/18 flex items-center gap-2 bg-[#071D16]/75">
            <Search className="w-4 h-4 text-[#5EBE97] shrink-0" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              autoFocus
              className="w-full bg-transparent text-sm text-[#D6F7E8] placeholder:text-[#82B3A0] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="p-1 text-[#82B3A0] hover:text-[#D6F7E8]"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-[#5EBE97]/10">
            {filtered.length === 0 ? (
              <div className="px-3.5 py-4 text-xs text-[#82B3A0] text-center">{emptyLabel}</div>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value, opt);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={`w-full px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-[#2E7D5B] text-[#FFFFFF] font-semibold'
                        : 'text-[#D6F7E8] hover:bg-[#174D38]'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    <span className="flex items-center gap-2 shrink-0">
                      {opt.meta && (
                        <span
                          className={`text-xs ${
                            isSelected ? 'text-[#D6F7E8]' : 'text-[#82B3A0]'
                          }`}
                        >
                          {opt.meta}
                        </span>
                      )}
                      {isSelected && <Check className="w-4 h-4 text-[#5EBE97]" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
