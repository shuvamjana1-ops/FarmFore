import React from 'react';
import { Info } from 'lucide-react';
import type { DataProvenance } from '../types';
import { useI18n } from '../hooks/useI18n';

interface DataProvenanceTagProps {
  provenance: DataProvenance;
  sourceLabel?: string;
}

/**
 * Enforces FarmFore's transparency rule:
 * Always displays an unmistakable "DEMO DATA" label whenever sample data is rendered,
 * and clean unboxed mint provenance text when live observed data is shown.
 */
export const DataProvenanceTag: React.FC<DataProvenanceTagProps> = ({ provenance, sourceLabel }) => {
  const { t } = useI18n();

  if (provenance === 'DEMO') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#FBBF24]/38 bg-[#F59E0B]/15 px-2 py-0.5 text-xs font-semibold text-[#FDE68A] whitespace-nowrap shrink-0">
        <Info className="w-3.5 h-3.5 shrink-0 text-[#FBBF24]" aria-hidden="true" />
        <span>{t.demoDataLabel}</span>
      </span>
    );
  }

  if (provenance === 'UNAVAILABLE') {
    return (
      <span className="text-xs font-medium text-[#82B3A0] whitespace-nowrap shrink-0">
        {t.market.trends.UNAVAILABLE}
      </span>
    );
  }

  return (
    <span className="text-xs font-medium text-[#5EBE97] whitespace-nowrap shrink-0">
      {sourceLabel || t.liveDataLabel}
    </span>
  );
};
