import React from 'react';
import {
  ArrowRight,
  Edit3,
  Loader2,
  MapPin,
  RefreshCw,
  Sprout,
} from 'lucide-react';
import { DataProvenanceTag } from '../../components/DataProvenanceTag';
import { CropRiskCard } from '../../components/dashboard/CropRiskCard';
import { MarketPriceCard } from '../../components/dashboard/MarketPriceCard';
import { WeatherCard } from '../../components/dashboard/WeatherCard';
import { DashboardCard, PrimaryButton, SecondaryButton } from '../../components/ui';
import { useI18n } from '../../hooks/useI18n';
import { getLanguageOption } from '../../locales';
import { formatFullIndianLocation } from '../location/locationService';
import { formatDateTime } from '../../utils/formatters';
import type {
  AIRecommendation,
  AppRoute,
  CropRiskAssessment,
  Farm,
  Farmer,
  SellingWindowEstimate,
  WeatherSummary,
} from '../../types';

interface DashboardViewProps {
  farmer: Farmer;
  farm: Farm;
  weather: WeatherSummary | null;
  weatherError: string | null;
  risk: CropRiskAssessment | null;
  market: SellingWindowEstimate | null;
  dailyTip: AIRecommendation | null;
  loadingData: boolean;
  loadingTip: boolean;
  tipError: string | null;
  cachedAt: string | null;
  unreadCount: number;
  onRefreshAll: () => void;
  onUseDemoWeather: () => void;
  onRefreshTip: () => void;
  onNavigate: (route: AppRoute) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  farmer,
  farm,
  weather,
  weatherError,
  risk,
  market,
  dailyTip,
  loadingData,
  loadingTip,
  tipError,
  cachedAt,
  unreadCount,
  onRefreshAll,
  onUseDemoWeather,
  onRefreshTip,
  onNavigate,
}) => {
  const { t, language, format } = useI18n();

  return (
    <div className="space-y-6">
      {/* Cached Offline Snapshot Notice */}
      {cachedAt && (
        <div
          role="status"
          className="rounded-xl border border-[#FBBF24]/35 bg-[#F59E0B]/12 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#FDE68A]"
        >
          <span>{format(t.dashboard.cachedBanner, { time: formatDateTime(cachedAt, language) })}</span>
          <button
            type="button"
            onClick={onRefreshAll}
            className="font-semibold text-[#5EBE97] underline hover:text-[#D6F7E8]"
          >
            {t.dashboard.retryBtn}
          </button>
        </div>
      )}

      {/* A. Welcome & Farm Context Header */}
      <DashboardCard variant="deep">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#5EBE97]">
              {t.dashboard.welcome}, {farmer.name}
            </p>
            <h1 className="mt-1 font-display me-title-h1 font-bold text-[#D6F7E8] break-words">
              {farm.cropName}
            </h1>
            <p className="mt-2 inline-flex items-start gap-1.5 text-sm font-medium text-[#D6F7E8]">
              <MapPin className="w-4 h-4 text-[#5EBE97] shrink-0 mt-0.5" aria-hidden="true" />
              <span className="break-words">
                {t.dashboard.farmLocation}:{' '}
                {formatFullIndianLocation({
                  village: farmer.village,
                  districtName: farmer.districtName || farmer.district,
                  stateName: farmer.stateName || farmer.state,
                  country: farmer.country || 'India',
                })}
              </span>
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#A6D2C1]">
              <span className="font-mono tabular-nums text-[#D6F7E8]">
                {farm.landSize} {t.dashboard.landSizeUnit}
              </span>
              <span aria-hidden="true" className="text-[#5EBE97]/50">
                ·
              </span>
              <span>
                {t.dashboard.preferredLanguage}:{' '}
                <strong className="font-medium text-[#D6F7E8]">
                  {getLanguageOption(language).nativeLabel}
                </strong>
              </span>
              {unreadCount > 0 && (
                <>
                  <span aria-hidden="true" className="text-[#5EBE97]/50">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('notifications')}
                    className="font-semibold text-[#FDE68A] hover:underline"
                  >
                    {unreadCount}{' '}
                    {language === 'en' && unreadCount === 1
                      ? 'unread alert'
                      : t.dashboard.unreadAlerts}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <SecondaryButton
              size="md"
              onClick={() => onNavigate('onboarding')}
              className="flex-1 sm:flex-initial"
            >
              <MapPin className="w-4 h-4 text-[#5EBE97] shrink-0" aria-hidden="true" />
              <span>{t.dashboard.changeLocationBtn}</span>
            </SecondaryButton>
            <SecondaryButton
              size="md"
              onClick={() => onNavigate('onboarding')}
              className="flex-1 sm:flex-initial"
            >
              <Edit3 className="w-4 h-4 text-[#5EBE97] shrink-0" aria-hidden="true" />
              <span>{t.dashboard.editFarmBtn}</span>
            </SecondaryButton>
            <PrimaryButton
              size="md"
              onClick={onRefreshAll}
              disabled={loadingData}
              className="w-full min-[420px]:w-auto"
            >
              <RefreshCw
                className={`w-4 h-4 shrink-0 ${loadingData ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{t.dashboard.refreshBtn}</span>
            </PrimaryButton>
          </div>
        </div>
      </DashboardCard>

      {/* Primary 2x2 Decision Grid (1 col mobile, 2 cols tablet & desktop) */}
      <div className="me-grid-dashboard">
        <WeatherCard
          weather={weather}
          weatherError={weatherError}
          loading={loadingData}
          onRefresh={onRefreshAll}
          onUseDemoWeather={onUseDemoWeather}
          onOpenWeather={() => onNavigate('weather')}
        />

        <CropRiskCard
          cropName={farm.cropName}
          risk={risk}
          loading={loadingData}
        />

        <MarketPriceCard
          market={market}
          loading={loadingData}
          onOpenMarket={() => onNavigate('market')}
        />

        {/* Card 4: AI FARMING TIP */}
        <DashboardCard
          variant="deep"
          interactive
          className="border-[#5EBE97]/30 flex flex-col justify-between"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#174D38] border border-[#5EBE97]/30 flex items-center justify-center text-[#5EBE97] shrink-0">
                  <Sprout className="w-5 h-5" aria-hidden="true" />
                </span>
                <h2 className="font-display me-title-h3 font-bold text-[#D6F7E8]">
                  {t.dashboard.aiTipCardTitle}
                </h2>
              </div>
              {dailyTip && <DataProvenanceTag provenance={dailyTip.provenance} sourceLabel="AI" />}
            </div>

            {loadingTip ? (
              <div className="mt-5 flex items-center gap-2.5 text-sm text-[#A6D2C1]">
                <Loader2 className="w-4 h-4 animate-spin text-[#5EBE97]" aria-hidden="true" />
                <span>{t.assistant.thinking}</span>
              </div>
            ) : tipError ? (
              <p className="mt-4 text-sm text-[#FECACA] leading-relaxed break-words">
                {t.assistant.errorPrefix} {tipError}
              </p>
            ) : (
              <p className="mt-4 text-sm sm:text-base text-[#D6F7E8] leading-relaxed break-words">
                {dailyTip?.recommendation}
              </p>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-[#5EBE97]/18 flex flex-wrap items-center gap-2.5">
            <PrimaryButton
              size="md"
              onClick={() => onNavigate('assistant')}
              className="flex-1 min-[380px]:flex-initial"
            >
              {t.dashboard.askAiBtn}
            </PrimaryButton>
            <SecondaryButton
              size="md"
              onClick={onRefreshTip}
              disabled={loadingTip}
              className="flex-1 min-[380px]:flex-initial"
            >
              {t.dashboard.getFreshTipBtn}
            </SecondaryButton>
          </div>
        </DashboardCard>
      </div>

      {/* Quick Actions Bar */}
      <DashboardCard variant="deep">
        <h2 className="font-display text-base font-bold text-[#D6F7E8] mb-4">
          {t.dashboard.quickActionsTitle}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('weather')}
            className="min-h-[3rem] px-[1em] py-[0.75em] rounded-xl border border-[#5EBE97]/20 bg-[#174D38]/75 text-left text-sm font-semibold text-[#D6F7E8] hover:border-[#5EBE97]/55 hover:bg-[#2E7D5B]/45 transition-colors flex items-center justify-between gap-2"
          >
            <span className="truncate">{t.dashboard.actionWeather}</span>
            <ArrowRight className="w-4 h-4 text-[#5EBE97] shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('market')}
            className="min-h-[3rem] px-[1em] py-[0.75em] rounded-xl border border-[#5EBE97]/20 bg-[#174D38]/75 text-left text-sm font-semibold text-[#D6F7E8] hover:border-[#5EBE97]/55 hover:bg-[#2E7D5B]/45 transition-colors flex items-center justify-between gap-2"
          >
            <span className="truncate">{t.dashboard.actionMarket}</span>
            <ArrowRight className="w-4 h-4 text-[#5EBE97] shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('assistant')}
            className="min-h-[3rem] px-[1em] py-[0.75em] rounded-xl border border-[#5EBE97]/20 bg-[#174D38]/75 text-left text-sm font-semibold text-[#D6F7E8] hover:border-[#5EBE97]/55 hover:bg-[#2E7D5B]/45 transition-colors flex items-center justify-between gap-2"
          >
            <span className="truncate">{t.dashboard.actionAssistant}</span>
            <ArrowRight className="w-4 h-4 text-[#5EBE97] shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className="min-h-[3rem] px-[1em] py-[0.75em] rounded-xl border border-[#5EBE97]/20 bg-[#174D38]/75 text-left text-sm font-semibold text-[#D6F7E8] hover:border-[#5EBE97]/55 hover:bg-[#2E7D5B]/45 transition-colors flex items-center justify-between gap-2"
          >
            <span className="truncate">{t.dashboard.actionUpdateCrop}</span>
            <ArrowRight className="w-4 h-4 text-[#5EBE97] shrink-0" />
          </button>
        </div>
      </DashboardCard>
    </div>
  );
};
