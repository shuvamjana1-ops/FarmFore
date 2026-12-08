import React from 'react';
import { ArrowRight, TrendingDown, TrendingUp } from 'lucide-react';
import { DataProvenanceTag } from '../DataProvenanceTag';
import { DashboardCard, LoadingSkeleton } from '../ui';
import { useI18n } from '../../hooks/useI18n';
import { formatCurrencyINR } from '../../utils/formatters';
import type { SellingWindowEstimate } from '../../types';

interface MarketPriceCardProps {
  market: SellingWindowEstimate | null;
  loading: boolean;
  onOpenMarket: () => void;
}

export const MarketPriceCard: React.FC<MarketPriceCardProps> = ({
  market,
  loading,
  onOpenMarket,
}) => {
  const { t, language } = useI18n();

  return (
    <DashboardCard variant="default" interactive className="flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h2 className="font-display me-title-h3 font-semibold text-[#D6F7E8]">
            {t.dashboard.sellingCardTitle}
          </h2>
          {market && (
            <DataProvenanceTag
              provenance={market.provenance}
              sourceLabel={t.observedDataLabel}
            />
          )}
        </div>

        {loading && !market ? (
          <LoadingSkeleton lines={3} className="mt-5" />
        ) : market && market.available && market.currentPrice !== undefined ? (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#A6D2C1]">
                  <span className="break-words">
                    {t.dashboard.currentPriceLabel} · {market.marketName} ({market.district})
                  </span>
                  {market.isNearbyMarket && (
                    <span className="rounded-md bg-[#F59E0B]/15 border border-[#FBBF24]/35 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-[#FDE68A]">
                      {t.market.nearbyMarketBadge}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-[#5EBE97] tabular-nums">
                  {formatCurrencyINR(market.currentPrice, language)}
                  <span className="ml-1.5 font-sans text-xs font-normal text-[#A6D2C1]">
                    {t.market.perQuintal}
                  </span>
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs font-medium text-[#82B3A0]">{t.dashboard.trendLabel}</p>
                <p
                  className={`mt-1 inline-flex items-center gap-1 font-mono text-sm font-semibold tabular-nums ${
                    market.trendDirection === 'RISING'
                      ? 'text-[#5EBE97]'
                      : market.trendDirection === 'FALLING'
                      ? 'text-[#F87171]'
                      : 'text-[#D6F7E8]'
                  }`}
                >
                  {market.trendDirection === 'RISING' && <TrendingUp className="w-4 h-4 shrink-0" />}
                  {market.trendDirection === 'FALLING' && <TrendingDown className="w-4 h-4 shrink-0" />}
                  <span>
                    {t.market.trends[market.trendDirection]} (
                    {market.percentChange7d > 0 ? '+' : ''}
                    {market.percentChange7d}%)
                  </span>
                </p>
              </div>
            </div>

            <div className="pt-3.5 border-t border-[#5EBE97]/16">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A6D2C1]">
                <span className="font-semibold text-[#82B3A0]">
                  {t.dashboard.suggestedWindowLabel}
                </span>
                <span>
                  {t.dashboard.confidenceLabel}:{' '}
                  <strong className="text-[#D6F7E8]">
                    {t.market.confidence[market.confidence]}
                  </strong>
                </span>
              </div>
              <p className="mt-1.5 text-sm sm:text-base font-medium text-[#D6F7E8]">
                {t.market.windows[market.suggestedWindowKey]}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-5 rounded-xl bg-[#0E3B2E]/80 border border-[#5EBE97]/16 p-4">
            <p className="text-base font-semibold text-[#D6F7E8]">
              {t.market.liveUnavailableBanner}
            </p>
            <p className="mt-1.5 text-sm text-[#A6D2C1]">{t.market.liveUnavailableDetail}</p>
          </div>
        )}
      </div>

      <div className="mt-5 pt-4 border-t border-[#5EBE97]/16 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p className="text-xs text-[#82B3A0]">{t.estimateDisclaimer}</p>
        <button
          type="button"
          onClick={onOpenMarket}
          className="min-h-[2.75rem] inline-flex items-center gap-1 text-sm font-semibold text-[#5EBE97] hover:text-[#D6F7E8] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <span>{t.dashboard.actionMarket}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </DashboardCard>
  );
};
