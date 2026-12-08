import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { getStateByCode, searchStates } from './locationService';
import type { IndiaState } from '../../types';

interface StateSelectorProps {
  id?: string;
  label: string;
  placeholder?: string;
  valueCode: string;
  allowAll?: boolean;
  allLabel?: string;
  required?: boolean;
  disabled?: boolean;
  onChange: (state: IndiaState | null) => void;
}

export const StateSelector: React.FC<StateSelectorProps> = ({
  id = 'india-state-selector',
  label,
  placeholder = 'Search state or Union Territory...',
  valueCode,
  allowAll = false,
  allLabel = 'All States & UTs',
  required = false,
  disabled = false,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedState = useMemo(() => getStateByCode(valueCode), [valueCode]);
  const matches = useMemo(() => searchStates(query), [query]);
  const stateMatches = useMemo(() => matches.filter((m) => m.type === 'STATE'), [matches]);
  const utMatches = useMemo(() => matches.filter((m) => m.type === 'UT'), [matches]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => searchInputRef.current?.focus(), 10);
    } else {
      setQuery('');
    }
  }, [open]);

  const handleSelect = (st: IndiaState | null) => {
    onChange(st);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative">
      <label htmlFor={id} className="block text-sm font-semibold text-[#D6F7E8] mb-1.5">
        {label}
        {required && <span className="text-[#F87171] ml-0.5">*</span>}
      </label>

      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full min-h-[2.875rem] rounded-xl border px-3.5 py-2 text-left text-base flex items-center justify-between gap-2 transition-colors focus:outline-none focus:ring-2 focus:ring-[#5EBE97]/30 disabled:opacity-50 ${
          open
            ? 'bg-[#0B2C22] border-[#5EBE97] text-[#D6F7E8]'
            : 'bg-[#0B2C22] border-[#5EBE97]/24 text-[#D6F7E8] hover:border-[#5EBE97]/55'
        }`}
      >
        <span className={`truncate ${selectedState ? 'text-[#D6F7E8]' : 'text-[#82B3A0]'}`}>
          {selectedState
            ? `${selectedState.name}${selectedState.type === 'UT' ? ' (UT)' : ''}`
            : allowAll
            ? allLabel
            : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#5EBE97] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={label}
          className="absolute z-40 mt-1.5 w-full rounded-xl border border-[#5EBE97]/32 bg-[#0E3B2E] shadow-[0_20px_44px_-12px_rgba(2,12,8,0.85)] overflow-hidden"
        >
          <div className="p-2 border-b border-[#5EBE97]/18 bg-[#071D16]/75 flex items-center gap-2">
            <Search className="w-4 h-4 text-[#5EBE97] shrink-0" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setOpen(false);
                if (e.key === 'Enter' && matches.length === 1) {
                  e.preventDefault();
                  handleSelect(matches[0]);
                }
              }}
              placeholder={placeholder}
              aria-label={placeholder}
              className="w-full bg-transparent text-sm text-[#D6F7E8] placeholder:text-[#82B3A0] focus:outline-none min-h-[2.25rem]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="p-1 text-[#82B3A0] hover:text-[#D6F7E8]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-64 overflow-y-auto py-1">
            {allowAll && !query && (
              <button
                type="button"
                role="option"
                aria-selected={!valueCode}
                onClick={() => handleSelect(null)}
                className={`w-full px-3.5 py-2.5 text-left text-sm flex items-center justify-between transition-colors ${
                  !valueCode
                    ? 'bg-[#2E7D5B] font-semibold text-[#FFFFFF]'
                    : 'text-[#D6F7E8] hover:bg-[#174D38]'
                }`}
              >
                <span>{allLabel}</span>
              </button>
            )}

            {stateMatches.length > 0 && (
              <div>
                <div className="px-3.5 py-1.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-[#5EBE97] bg-[#071D16]/55">
                  States ({stateMatches.length})
                </div>
                {stateMatches.map((st) => {
                  const active = st.code === valueCode;
                  return (
                    <button
                      key={st.code}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => handleSelect(st)}
                      className={`w-full min-h-[2.75rem] px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? 'bg-[#2E7D5B] font-semibold text-[#FFFFFF]'
                          : 'text-[#D6F7E8] hover:bg-[#174D38]'
                      }`}
                    >
                      <span className="truncate">{st.name}</span>
                      <span
                        className={`text-[0.6875rem] font-mono shrink-0 ${
                          active ? 'text-[#D6F7E8]' : 'text-[#82B3A0]'
                        }`}
                      >
                        LGD {st.code}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {utMatches.length > 0 && (
              <div>
                <div className="px-3.5 py-1.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-[#5EBE97] bg-[#071D16]/55">
                  Union Territories ({utMatches.length})
                </div>
                {utMatches.map((ut) => {
                  const active = ut.code === valueCode;
                  return (
                    <button
                      key={ut.code}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => handleSelect(ut)}
                      className={`w-full min-h-[2.75rem] px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? 'bg-[#2E7D5B] font-semibold text-[#FFFFFF]'
                          : 'text-[#D6F7E8] hover:bg-[#174D38]'
                      }`}
                    >
                      <span className="truncate">{ut.name}</span>
                      <span
                        className={`text-[0.6875rem] font-mono shrink-0 ${
                          active ? 'text-[#D6F7E8]' : 'text-[#82B3A0]'
                        }`}
                      >
                        UT · {ut.code}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {matches.length === 0 && (
              <p className="px-3.5 py-4 text-sm text-[#82B3A0] text-center">
                No matching state or Union Territory found.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
