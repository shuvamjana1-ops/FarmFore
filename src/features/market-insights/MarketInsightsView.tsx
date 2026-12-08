import React, { useMemo } from 'react';
import { AlertCircle, TrendingDown, TrendingUp } from 'lucide-react';
import { DataProvenanceTag } from '../../components/DataProvenanceTag';
import { DashboardCard, LoadingSkeleton, PrimaryButton, SecondaryButton } from '../../components/ui';
import { useI18n } from '../../hooks/useI18n';
import { DistrictSelector } from '../location/DistrictSelector';
import {
  findDistrictByNameOrAlias,
  findStateByNameOrAlias,
} from '../location/locationService';
import { StateSelector } from '../location/StateSelector';
import { buildMarketComparison } from '../market/marketComparison';
import { formatCurrencyINR, formatDayMonth, formatShortDate } from '../../utils/formatters';
import { SUPPORTED_CROPS } from '../../utils/locations';
import type { SellingWindowEstimate } from '../../types';

interface MarketInsightsViewProps {
  selectedCrop: string;
  selectedState: string;
  selectedStateCode?: string;
  selectedDistrict: string;
  selectedDistrictCode?: string;
  selectedMarket: string;
  marketMode: 'auto' | 'demo' | 'unavailable';
  estimate: SellingWindowEstimate | null;
  loading: boolean;
  onSelectCrop: (crop: string) => void;
  onSelectState: (stateName: string, stateCode: string) => void;
  onSelectDistrict: (districtName: string, districtCode: string) => void;
  onSelectMarket: (marketName: string) => void;
  onChangeMode: (mode: 'auto' | 'demo' | 'unavailable') => void;
}

export const MarketInsightsView: React.FC<MarketInsightsViewProps> = ({
  selectedCrop,
  selectedState,
  selectedStateCode,
  selectedDistrict,
  selectedDistrictCode,
  selectedMarket,
  marketMode,
  estimate,
  loading,
  onSelectCrop,
  onSelectState,
  onSelectDistrict,
  onSelectMarket,
  onChangeMode,
}) => {
  const { t, language, format } = useI18n();

  const resolvedStateCode = useMemo(() => {
    if (selectedStateCode) return selectedStateCode;
    return selectedState ? findStateByNameOrAlias(selectedState)?.code || '' : '';
  }, [selectedState, selectedStateCode]);

  const resolvedDistrictCode = useMemo(() => {
    if (selectedDistrictCode) return selectedDistrictCode;
    return selectedDistrict
      ? findDistrictByNameOrAlias(selectedDistrict, resolvedStateCode || undefined)?.code || ''
      : '';
  }, [selectedDistrict, selectedDistrictCode, resolvedStateCode]);

  const comparisonSummary = useMemo(
    () => buildMarketComparison(estimate?.comparisons || [], selectedDistrict || undefined),
    [estimate?.comparisons, selectedDistrict]
  );

  const freshnessText =
    estimate?.dataFreshnessDays === undefined
      ? '—'
      : estimate.dataFreshnessDays === 0
      ? t.market.freshToday
      : format(t.market.freshDaysAgo, { days: estimate.dataFreshnessDays });

  // Mint-green SVG chart on deep emerald surface
  const renderHistoryChart = () => {
    if (!estimate || estimate.history.length < 2) return null;
    const pts = estimate.history;
    const prices = pts.map((p) => p.price);
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);
    const span = Math.max(100, maxP - minP);
    const width = 700;
    const height = 165;
    const padY = 24;

    const coords = pts.map((pt, i) => {
      const x = ((i + 0.5) / pts.length) * width;
      const y = height - padY - ((pt.price - minP) / span) * (height - padY * 2);
      return { x, y, pt };
    });

    const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const areaPath = `M ${coords[0].x.toFixed(1)},${height - padY} L ${coords
      .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
      .join(' L ')} L ${coords[coords.length - 1].x.toFixed(1)},${height - padY} Z`;

    return (
      <div className="mt-4 rounded-xl bg-[#0E3B2E] border border-[#5EBE97]/18 p-3 sm:p-4">
        <div className="w-full overflow-x-auto">
          <div className="min-w-[20rem] w-full">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              preserveAspectRatio="none"
              role="img"
              aria-label={t.market.trendHeading}
              className="w-full h-36 sm:h-40 block"
            >
              <defs>
                <linearGradient id="meMarketArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5EBE97" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#5EBE97" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <line x1={0} y1={padY} x2={width} y2={padY} stroke="rgba(94,190,151,0.16)" strokeDasharray="4 4" />
              <line x1={0} y1={height / 2} x2={width} y2={height / 2} stroke="rgba(94,190,151,0.16)" strokeDasharray="4 4" />
              <line x1={0} y1={height - padY} x2={width} y2={height - padY} stroke="rgba(94,190,151,0.24)" />

              <path d={areaPath} fill="url(#meMarketArea)" />
              <polyline
                fill="none"
                stroke="#5EBE97"
                strokeWidth="3"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={polyline}
              />
              {coords.map(({ x, y, pt }) => (
                <circle
                  key={pt.date}
                  cx={x}
                  cy={y}
                  r="5.5"
                  fill="#5EBE97"
                  stroke="#071D16"
                  strokeWidth="2.5"
                />
              ))}
            </svg>

            <div
              className="mt-2.5 grid gap-1 text-[0.6875rem] sm:text-xs text-[#A6D2C1] font-mono tabular-nums"
              style={{ gridTemplateColumns: `repeat(${pts.length}, minmax(0, 1fr))` }}
            >
              {pts.map((pt) => (
                <div key={pt.date} className="text-center min-w-0">
                  <p className="font-semibold text-[#D6F7E8] truncate">
                    {formatCurrencyINR(pt.price, language)}
                  </p>
                  <p className="text-[0.625rem] sm:text-[0.6875rem] text-[#82B3A0] truncate">
                    {formatDayMonth(pt.date, language)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display me-title-h1 font-bold text-[#D6F7E8]">
            {t.market.title}
          </h1>
          <p className="mt-1 text-sm sm:text-base text-[#A6D2C1]">{t.market.subtitle}</p>
        </div>

        <SecondaryButton
          size="sm"
          onClick={() => onChangeMode(marketMode === 'unavailable' ? 'auto' : 'unavailable')}
          className="self-start sm:self-auto"
        >
          {marketMode === 'unavailable' ? t.market.tryDemoSwitch : t.market.testUnavailableSwitch}
        </SecondaryButton>
      </div>

      {/* Filters: Crop, Cascading State/UT -> District, Market */}
      <DashboardCard variant="deep" className="me-grid-filters">
        <div>
          <label
            htmlFor="market-crop-select"
            className="block text-sm font-semibold text-[#D6F7E8] mb-1.5"
          >
            {t.market.cropSelectLabel}
          </label>
          <select
            id="market-crop-select"
            value={selectedCrop}
            onChange={(e) => onSelectCrop(e.target.value)}
            className="w-full min-h-[2.875rem] rounded-xl me-input px-3.5 py-2 text-base"
          >
            {SUPPORTED_CROPS.map((crop) => (
              <option key={crop} value={crop} className="bg-[#0E3B2E] text-[#D6F7E8]">
                {crop}
              </option>
            ))}
          </select>
        </div>

        <StateSelector
          id="market-state-select"
          label={t.market.stateSelectLabel}
          placeholder={t.onboarding.statePlaceholder}
          valueCode={resolvedStateCode}
          allowAll
          allLabel={t.market.allStatesOption}
          onChange={(st) => onSelectState(st?.name || '', st?.code || '')}
        />

        <DistrictSelector
          id="market-district-select"
          label={t.market.districtFilterLabel}
          placeholder={t.market.districtPlaceholder}
          stateCode={resolvedStateCode}
          valueCode={resolvedDistrictCode}
          allowAll
          allLabel="All Districts"
          onChange={(dist) => onSelectDistrict(dist?.name || '', dist?.code || '')}
        />

        <div>
          <label
            htmlFor="market-mandi-select"
            className="block text-sm font-semibold text-[#D6F7E8] mb-1.5"
          >
            {t.market.marketSelectLabel}
          </label>
          <select
            id="market-mandi-select"
            value={selectedMarket}
            disabled={!estimate?.available || estimate.comparisons.length === 0}
            onChange={(e) => onSelectMarket(e.target.value)}
            className="w-full min-h-[2.875rem] rounded-xl me-input pl-3.5 pr-8 py-2 text-base truncate disabled:opacity-50"
          >
            {comparisonSummary.sortedMarkets.map((m) => (
              <option
                key={m.id}
                value={m.marketName}
                className="bg-[#0E3B2E] text-[#D6F7E8]"
              >
                {m.marketName} ({m.district})
                {m.isNearbyMarket ? ` · ${t.market.nearbyMarketBadge}` : ''}
              </option>
            ))}
          </select>
        </div>
      </DashboardCard>

      {loading ? (
        <LoadingSkeleton lines={4} />
      ) : !estimate || !estimate.available ? (
        /* Explicit Honest Unavailable State */
        <DashboardCard variant="deep" className="p-8 text-center max-w-2xl mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-[#174D38] border border-[#5EBE97]/25 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6 text-[#5EBE97]" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-[#D6F7E8]">
            {t.market.liveUnavailableBanner}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#A6D2C1]">
            {t.market.liveUnavailableDetail}
          </p>
          <div className="mt-5 flex justify-center">
            <PrimaryButton
              onClick={() => {
                onSelectCrop('Tomato');
                onChangeMode('demo');
              }}
            >
              {t.market.tryDemoSwitch}
            </PrimaryButton>
          </div>
        </DashboardCard>
      ) : (
        <>
          {/* Observed Price vs Selling Window Estimate */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6">
            <DashboardCard className="md:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display me-title-h3 font-bold text-[#D6F7E8]">
                  {t.market.observedHeading}
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  {estimate.isNearbyMarket ? (
                    <span className="rounded-md bg-[#F59E0B]/15 border border-[#FBBF24]/35 px-2 py-0.5 text-[0.6875rem] font-semibold text-[#FDE68A]">
                      {t.market.nearbyMarketBadge}
                    </span>
                  ) : (
                    selectedDistrict && (
                      <span className="rounded-md bg-[#5EBE97]/15 border border-[#5EBE97]/35 px-2 py-0.5 text-[0.6875rem] font-semibold text-[#5EBE97]">
                        {t.market.selectedDistrictBadge}
                      </span>
                    )
                  )}
                  <DataProvenanceTag
                    provenance={estimate.provenance}
                    sourceLabel={t.observedDataLabel}
                  />
                </div>
              </div>

              <p className="mt-4 font-mono text-3xl sm:text-4xl font-bold text-[#5EBE97] tabular-nums">
                {formatCurrencyINR(estimate.currentPrice || 0, language)}
              </p>
              <p className="mt-1 text-sm text-[#A6D2C1] break-words">
                {estimate.unit || t.market.perQuintal} · {estimate.marketName}, {estimate.district}
                {estimate.state ? `, ${estimate.state}` : ''}
              </p>

              {/* Min / Modal / Max Price Breakdown */}
              {(estimate.minPrice !== undefined || estimate.maxPrice !== undefined) && (
                <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-2.5 rounded-xl bg-[#0E3B2E] border border-[#5EBE97]/18 p-3 sm:p-3.5">
                  <div className="min-w-0">
                    <p className="text-[0.6875rem] text-[#82B3A0] truncate">{t.market.minPriceLabel}</p>
                    <p className="mt-0.5 font-mono text-xs sm:text-sm font-semibold text-[#D6F7E8] tabular-nums truncate">
                      {estimate.minPrice !== undefined
                        ? formatCurrencyINR(estimate.minPrice, language)
                        : '—'}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[0.6875rem] text-[#82B3A0] truncate">{t.market.modalPriceLabel}</p>
                    <p className="mt-0.5 font-mono text-xs sm:text-sm font-bold text-[#5EBE97] tabular-nums truncate">
                      {formatCurrencyINR(estimate.currentPrice ?? 0, language)}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[0.6875rem] text-[#82B3A0] truncate">{t.market.maxPriceLabel}</p>
                    <p className="mt-0.5 font-mono text-xs sm:text-sm font-semibold text-[#D6F7E8] tabular-nums truncate">
                      {estimate.maxPrice !== undefined
                        ? formatCurrencyINR(estimate.maxPrice, language)
                        : '—'}
                    </p>
                  </div>
                </div>
              )}

              <dl className="mt-4 pt-4 border-t border-[#5EBE97]/16 space-y-2 text-xs text-[#A6D2C1]">
                {estimate.variety && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#82B3A0]">{t.market.varietyLabel}</dt>
                    <dd className="font-medium text-[#D6F7E8] text-right">{estimate.variety}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <dt className="text-[#82B3A0]">{t.market.sourceLabel}</dt>
                  <dd className="font-medium text-[#D6F7E8] text-right">{estimate.source}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#82B3A0]">{t.market.observedAtLabel}</dt>
                  <dd className="font-mono tabular-nums text-[#D6F7E8] text-right">
                    {estimate.observedAt ? formatShortDate(estimate.observedAt, language) : '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#82B3A0]">{t.market.freshnessLabel}</dt>
                  <dd className="font-medium text-[#D6F7E8] text-right">{freshnessText}</dd>
                </div>
              </dl>
            </DashboardCard>

            <DashboardCard className="md:col-span-6 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display me-title-h3 font-bold text-[#D6F7E8]">
                    {t.market.estimateHeading}
                  </h2>
                  <span className="text-xs font-semibold text-[#5EBE97]">
                    {t.market.confidence[estimate.confidence]}
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-2 font-mono text-base font-semibold tabular-nums">
                  {estimate.trendDirection === 'RISING' && (
                    <TrendingUp className="w-5 h-5 text-[#5EBE97]" />
                  )}
                  {estimate.trendDirection === 'FALLING' && (
                    <TrendingDown className="w-5 h-5 text-[#F87171]" />
                  )}
                  <span
                    className={
                      estimate.trendDirection === 'RISING'
                        ? 'text-[#5EBE97]'
                        : estimate.trendDirection === 'FALLING'
                        ? 'text-[#F87171]'
                        : 'text-[#D6F7E8]'
                    }
                  >
                    {t.market.trends[estimate.trendDirection]} (
                    {estimate.percentChange7d > 0 ? '+' : ''}
                    {estimate.percentChange7d}%)
                  </span>
                </div>

                <p className="mt-3 text-base font-medium text-[#D6F7E8] leading-relaxed">
                  {t.market.windows[estimate.suggestedWindowKey]}
                </p>

                {comparisonSummary.totalMarkets > 1 && comparisonSummary.priceSpreadInr > 0 && (
                  <p className="mt-3 text-xs text-[#A6D2C1]">
                    Price difference across {comparisonSummary.totalMarkets} listed mandis:{' '}
                    <strong className="font-mono text-[#5EBE97] tabular-nums">
                      {formatCurrencyINR(comparisonSummary.priceSpreadInr, language)}
                    </strong>{' '}
                    ({comparisonSummary.highestPriceMarket?.marketName} highest).
                  </p>
                )}
              </div>

              <p className="mt-5 pt-4 border-t border-[#5EBE97]/16 text-xs text-[#82B3A0]">
                {t.estimateDisclaimer}
              </p>
            </DashboardCard>
          </div>

          {/* 7-Day Historical Price Trend */}
          {estimate.history.length >= 2 && (
            <DashboardCard>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#D6F7E8]">
                  {t.market.trendHeading}
                </h2>
                <DataProvenanceTag
                  provenance={estimate.provenance}
                  sourceLabel={t.observedDataLabel}
                />
              </div>
              {renderHistoryChart()}
            </DashboardCard>
          )}

          {/* Market Comparison: Stacked Cards on Mobile (<768px) & Table on Tablet/Desktop (>=768px) */}
          <DashboardCard variant="deep">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="font-display me-title-h3 font-bold text-[#D6F7E8]">
                {t.market.comparisonHeading}
              </h2>
              {comparisonSummary.nearbyDistrictCount > 0 && (
                <span className="text-xs text-[#A6D2C1]">
                  {comparisonSummary.inDistrictCount} in district ·{' '}
                  {comparisonSummary.nearbyDistrictCount} nearby
                </span>
              )}
            </div>

            {/* Mobile Stacked Mandi Cards (<768px) */}
            <div className="md:hidden space-y-2.5">
              {comparisonSummary.sortedMarkets.map((m) => {
                const isSelected = m.marketName === estimate.marketName;
                return (
                  <button
                    key={`card-${m.id}`}
                    type="button"
                    onClick={() => onSelectMarket(m.marketName)}
                    className={`w-full text-left rounded-xl border p-3.5 transition-colors ${
                      isSelected
                        ? 'bg-[#2E7D5B]/28 border-[#5EBE97]/55'
                        : 'bg-[#174D38]/70 border-[#5EBE97]/18 hover:border-[#5EBE97]/45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-sm text-[#D6F7E8] break-words">
                            {m.marketName}
                          </span>
                          {m.isNearbyMarket && (
                            <span className="rounded bg-[#F59E0B]/15 border border-[#FBBF24]/35 px-1.5 py-0.5 text-[0.625rem] font-semibold text-[#FDE68A]">
                              {t.market.nearbyMarketBadge}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-[#A6D2C1]">
                          {m.district}, {m.state}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-base font-bold text-[#5EBE97] tabular-nums">
                          {formatCurrencyINR(m.modalPrice ?? m.price, language)}
                        </p>
                        <p className="text-[0.625rem] text-[#82B3A0]">{t.market.modalPriceLabel}</p>
                      </div>
                    </div>

                    {(m.variety || (m.minPrice !== undefined && m.maxPrice !== undefined)) && (
                      <div className="mt-2.5 pt-2.5 border-t border-[#5EBE97]/14 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A6D2C1]">
                        {m.variety && <span>{m.variety}</span>}
                        {m.minPrice !== undefined && m.maxPrice !== undefined && (
                          <span className="font-mono tabular-nums text-[#82B3A0]">
                            {formatCurrencyINR(m.minPrice, language)} –{' '}
                            {formatCurrencyINR(m.maxPrice, language)}
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Tablet & Desktop Comparison Table (>=768px) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#5EBE97]/20 text-xs text-[#82B3A0]">
                    <th className="py-2.5 pr-4 font-semibold">{t.market.marketSelectLabel}</th>
                    <th className="py-2.5 pr-4 font-semibold">{t.onboarding.districtLabel}</th>
                    <th className="py-2.5 pr-4 font-semibold">
                      {t.market.varietyLabel}
                    </th>
                    <th className="py-2.5 pr-4 text-right font-semibold">
                      {t.market.minPriceLabel} / {t.market.maxPriceLabel}
                    </th>
                    <th className="py-2.5 text-right font-semibold">
                      {t.market.modalPriceLabel}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#5EBE97]/12">
                  {comparisonSummary.sortedMarkets.map((m) => {
                    const isSelected = m.marketName === estimate.marketName;
                    return (
                      <tr
                        key={m.id}
                        className={
                          isSelected
                            ? 'bg-[#2E7D5B]/25'
                            : 'hover:bg-[#174D38]/55 transition-colors'
                        }
                      >
                        <td className="py-3 pr-4 font-medium text-[#D6F7E8]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onSelectMarket(m.marketName)}
                              className="text-left hover:text-[#5EBE97] hover:underline font-semibold text-[#D6F7E8]"
                            >
                              {m.marketName}
                            </button>
                            {m.isNearbyMarket && (
                              <span className="rounded bg-[#F59E0B]/15 border border-[#FBBF24]/35 px-1.5 py-0.5 text-[0.625rem] font-semibold text-[#FDE68A]">
                                {t.market.nearbyMarketBadge}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-[#A6D2C1]">
                          {m.district}, {m.state}
                        </td>
                        <td className="py-3 pr-4 text-[#A6D2C1]">
                          {m.variety || '—'}
                        </td>
                        <td className="py-3 pr-4 text-right font-mono text-xs text-[#A6D2C1] tabular-nums">
                          {m.minPrice !== undefined && m.maxPrice !== undefined
                            ? `${formatCurrencyINR(m.minPrice, language)} – ${formatCurrencyINR(
                                m.maxPrice,
                                language
                              )}`
                            : '—'}
                        </td>
                        <td className="py-3 text-right font-mono font-semibold text-[#5EBE97] tabular-nums">
                          {formatCurrencyINR(m.modalPrice ?? m.price, language)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </DashboardCard>
        </>
      )}
    </div>
  );
};
