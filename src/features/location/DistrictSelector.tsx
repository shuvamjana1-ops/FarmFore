import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import {
  getDistrictByCode,
  getDistrictsByStateCode,
  searchDistricts,
} from './locationService';
import type { IndiaDistrict } from '../../types';

interface DistrictSelectorProps {
  id?: string;
  label: string;
  placeholder?: string;
  disabledPlaceholder?: string;
  stateCode: string;
  valueCode: string;
  allowAll?: boolean;
  allLabel?: string;
  required?: boolean;
  disabled?: boolean;
  onChange: (district: IndiaDistrict | null) => void;
}

export const DistrictSelector: React.FC<DistrictSelectorProps> = ({
  id = 'india-district-selector',
  label,
  placeholder = 'Search district...',
  disabledPlaceholder = 'Select a State or UT first',
  stateCode,
  valueCode,
  allowAll = false,
  allLabel = 'All Districts',
  required = false,
  disabled = false,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isDisabled = disabled || !stateCode;
  const totalInState = useMemo(() => getDistrictsByStateCode(stateCode).length, [stateCode]);
  const selectedDistrict = useMemo(() => {
    const found = getDistrictByCode(valueCode);
    return found && found.stateCode === stateCode ? found : undefined;
  }, [valueCode, stateCode]);

  const matches = useMemo(
    () => (stateCode ? searchDistricts(stateCode, query) : []),
    [stateCode, query]
  );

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

  const handleSelect = (dist: IndiaDistrict | null) => {
    onChange(dist);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label htmlFor={id} className="block text-sm font-semibold text-[#D6F7E8]">
          {label}
          {required && <span className="text-[#F87171] ml-0.5">*</span>}
        </label>
        {stateCode && (
          <span className="text-[0.6875rem] font-mono text-[#5EBE97] tabular-nums">
            {totalInState} districts
          </span>
        )}
      </div>

      <button
        id={id}
        type="button"
        disabled={isDisabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full min-h-[2.875rem] rounded-xl border px-3.5 py-2 text-left text-base flex items-center justify-between gap-2 transition-colors focus:outline-none focus:ring-2 focus:ring-[#5EBE97]/30 disabled:opacity-50 disabled:cursor-not-allowed ${
          open
            ? 'bg-[#0B2C22] border-[#5EBE97] text-[#D6F7E8]'
            : 'bg-[#0B2C22] border-[#5EBE97]/24 text-[#D6F7E8] hover:border-[#5EBE97]/55'
        }`}
      >
        <span className={`truncate ${selectedDistrict ? 'text-[#D6F7E8]' : 'text-[#82B3A0]'}`}>
          {isDisabled
            ? disabledPlaceholder
            : selectedDistrict
            ? selectedDistrict.name
            : allowAll
            ? allLabel
            : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#5EBE97] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && !isDisabled && (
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

            {matches.map((dist) => {
              const active = dist.code === valueCode;
              return (
                <button
                  key={dist.code}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => handleSelect(dist)}
                  className={`w-full min-h-[2.75rem] px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                    active
                      ? 'bg-[#2E7D5B] font-semibold text-[#FFFFFF]'
                      : 'text-[#D6F7E8] hover:bg-[#174D38]'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="block truncate">{dist.name}</span>
                    {dist.aliases && dist.aliases.length > 0 && (
                      <span
                        className={`block text-[0.6875rem] truncate ${
                          active ? 'text-[#D6F7E8]/85' : 'text-[#82B3A0]'
                        }`}
                      >
                        Also known as: {dist.aliases.slice(0, 2).join(', ')}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[0.6875rem] font-mono shrink-0 ${
                      active ? 'text-[#D6F7E8]' : 'text-[#82B3A0]'
                    }`}
                  >
                    {dist.code}
                  </span>
                </button>
              );
            })}

            {matches.length === 0 && (
              <p className="px-3.5 py-4 text-sm text-[#82B3A0] text-center">
                No matching district found in this state.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
