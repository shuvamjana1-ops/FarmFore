import React from 'react';
import { Sparkles, User } from 'lucide-react';
import { DataProvenanceTag } from '../DataProvenanceTag';
import type { DataProvenance } from '../../types';

export interface AIChatBubbleProps {
  role: 'farmer' | 'assistant';
  text: string;
  provenance?: DataProvenance;
  providerLabel?: string;
}

export const AIChatBubble: React.FC<AIChatBubbleProps> = ({
  role,
  text,
  provenance,
  providerLabel,
}) => {
  const isFarmer = role === 'farmer';

  return (
    <div className={`flex items-start gap-2.5 ${isFarmer ? 'justify-end' : 'justify-start'}`}>
      {!isFarmer && (
        <div className="w-8 h-8 rounded-xl bg-[#0E3B2E] border border-[#5EBE97]/30 flex items-center justify-center text-[#5EBE97] shrink-0 mt-0.5">
          <Sparkles className="w-4 h-4" aria-hidden="true" />
        </div>
      )}

      <div
        className={`max-w-[88%] sm:max-w-[80%] min-w-0 break-words rounded-2xl px-3.5 sm:px-4 py-3 text-sm sm:text-base leading-relaxed whitespace-pre-wrap ${
          isFarmer
            ? 'bg-[#2E7D5B] text-[#FFFFFF] rounded-br-md border border-[#5EBE97]/35 shadow-sm'
            : 'bg-[#174D38] text-[#D6F7E8] rounded-bl-md border border-[#5EBE97]/22'
        }`}
      >
        {!isFarmer && (
          <div className="mb-1.5 pb-1.5 border-b border-[#5EBE97]/16 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-[#5EBE97]">FarmFore AI</span>
            {provenance && (
              <DataProvenanceTag
                provenance={provenance}
                sourceLabel={providerLabel || 'AI'}
              />
            )}
          </div>
        )}
        {text}
      </div>

      {isFarmer && (
        <div className="w-8 h-8 rounded-xl bg-[#174D38] border border-[#5EBE97]/25 flex items-center justify-center text-[#D6F7E8] shrink-0 mt-0.5">
          <User className="w-4 h-4" aria-hidden="true" />
        </div>
      )}
    </div>
  );
};
