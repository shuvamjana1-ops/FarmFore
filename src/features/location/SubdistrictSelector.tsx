import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Loader2, Search, X } from 'lucide-react';
import {
  getSubdistrictsByDistrictCode,
  searchSubdistricts,
} from './locationService';
import type { IndiaSubdistrict } from '../../types';

interface SubdistrictSelectorProps {
  id?: string;
  label: string;
  placeholder?: string;
  disabledPlaceholder?: string;
  districtCode: string;
  valueCode?: string;
  disabled?: boolean;
  onChange: (subdistrict: IndiaSubdistrict | null) => void;
}

export const SubdistrictSelector: React.FC<SubdistrictSelectorProps> = ({
  id = 'india-subdistrict-selector',
  label,
  placeholder = 'Select block / tehsil / subdistrict (optional)',
  disabledPlaceholder = 'Select a District first',
  districtCode,
  valueCode = '',
  disabled = false,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<IndiaSubdistrict[]>([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isDisabled = disabled || !districtCode;

  useEffect(() => {
    let active = true;
    if (!districtCode) {
      setItems([]);
      return;
    }
    setLoading(true);
    getSubdistrictsByDistrictCode(districtCode)
      .then((list) => {
        if (active) setItems(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [districtCode]);

  const selectedItem = useMemo(
    () => items.find((sd) => sd.code === valueCode),
    [items, valueCode]
  );

  const matches = useMemo(() => searchSubdistricts(items, query), [items, query]);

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

  const handleSelect = (sd: IndiaSubdistrict | null) => {
    onChange(sd);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label htmlFor={id} className="block text-sm font-semibold text-[#D6F7E8]">
          {label}
        </label>
        {districtCode && !loading && items.length > 0 && (
          <span className="text-[0.6875rem] font-mono text-[#5EBE97] tabular-nums">
            {items.length} blocks/tehsils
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
        <span className={`truncate ${selectedItem ? 'text-[#D6F7E8]' : 'text-[#82B3A0]'}`}>
          {isDisabled
            ? disabledPlaceholder
            : loading
            ? 'Loading subdistricts...'
            : selectedItem
            ? selectedItem.name
            : placeholder}
        </span>
        {loading ? (
          <Loader2 className="w-4 h-4 text-[#5EBE97] animate-spin shrink-0" aria-hidden="true" />
        ) : (
          <ChevronDown
            className={`w-4 h-4 text-[#5EBE97] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        )}
      </button>

      {open && !isDisabled && !loading && (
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
              placeholder="Search block or tehsil..."
              aria-label="Search block or tehsil"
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

          <div className="max-h-60 overflow-y-auto py-1">
            {valueCode && (
              <button
                type="button"
                onClick={() => handleSelect(null)}
                className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#A6D2C1] hover:bg-[#174D38] border-b border-[#5EBE97]/14"
              >
                Clear subdistrict selection
              </button>
            )}

            {matches.map((sd) => {
              const active = sd.code === valueCode;
              return (
                <button
                  key={sd.code}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => handleSelect(sd)}
                  className={`w-full min-h-[2.75rem] px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                    active
                      ? 'bg-[#2E7D5B] font-semibold text-[#FFFFFF]'
                      : 'text-[#D6F7E8] hover:bg-[#174D38]'
                  }`}
                >
                  <span className="truncate">{sd.name}</span>
                  <span
                    className={`text-[0.6875rem] font-mono shrink-0 ${
                      active ? 'text-[#D6F7E8]' : 'text-[#82B3A0]'
                    }`}
                  >
                    {sd.code}
                  </span>
                </button>
              );
            })}

            {matches.length === 0 && (
              <p className="px-3.5 py-4 text-sm text-[#82B3A0] text-center">
                No matching subdistrict/block found.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
