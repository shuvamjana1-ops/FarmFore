import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  CloudRain,
  Droplets,
  Thermometer,
  Umbrella,
  Wind,
} from 'lucide-react';
import { DataProvenanceTag } from '../DataProvenanceTag';
import { DashboardCard, LoadingSkeleton, PrimaryButton, SecondaryButton } from '../ui';
import { useI18n } from '../../hooks/useI18n';
import { formatDateTime, formatDayMonth } from '../../utils/formatters';
import type { WeatherSummary } from '../../types';

interface WeatherCardProps {
  weather: WeatherSummary | null;
  weatherError: string | null;
  loading: boolean;
  onRefresh: () => void;
  onUseDemoWeather: () => void;
  onOpenWeather: () => void;
}

export const WeatherCard: React.FC<WeatherCardProps> = ({
  weather,
  weatherError,
  loading,
  onRefresh,
  onUseDemoWeather,
  onOpenWeather,
}) => {
  const { t, language } = useI18n();

  return (
    <DashboardCard variant="default" interactive className="me-cq-card flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h2 className="font-display me-title-h3 font-semibold text-[#D6F7E8]">
            {t.dashboard.weatherCardTitle}
          </h2>
          {weather && (
            <DataProvenanceTag
              provenance={weather.provenance}
              sourceLabel={t.liveDataLabel}
            />
          )}
        </div>

        {loading && !weather ? (
          <LoadingSkeleton lines={3} className="mt-5" />
        ) : weather ? (
          <div className="mt-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 sm:gap-x-5 gap-y-4 sm:gap-y-5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#A6D2C1]">
                  <Thermometer className="w-4 h-4 text-[#5EBE97] shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.dashboard.temperature}</span>
                </div>
                <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#5EBE97] tabular-nums">
                  {weather.temperature}°C
                </p>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#A6D2C1]">
                  <CloudRain className="w-4 h-4 text-[#5EBE97] shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.dashboard.rainfall}</span>
                </div>
                <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#D6F7E8] tabular-nums">
                  {weather.rainfall} mm
                </p>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#A6D2C1]">
                  <Umbrella className="w-4 h-4 text-[#5EBE97] shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.dashboard.rainChance}</span>
                </div>
                <p className="mt-1 font-mono text-xl sm:text-2xl font-semibold text-[#D6F7E8] tabular-nums">
                  {weather.rainfallProbability ?? 0}%
                </p>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#A6D2C1]">
                  <Droplets className="w-4 h-4 text-[#5EBE97] shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.dashboard.humidity}</span>
                </div>
                <p className="mt-1 font-mono text-xl font-semibold text-[#D6F7E8] tabular-nums">
                  {weather.humidity}%
                </p>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#A6D2C1]">
                  <Wind className="w-4 h-4 text-[#5EBE97] shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.dashboard.windSpeed}</span>
                </div>
                <p className="mt-1 font-mono text-xl font-semibold text-[#D6F7E8] tabular-nums">
                  {weather.windSpeed} km/h
                </p>
              </div>
            </div>

            {/* Compact 5-day forecast strip */}
            {weather.dailyForecast.length > 0 && (
              <div className="mt-5 pt-4 border-t border-[#5EBE97]/16 grid grid-cols-5 gap-1 sm:gap-1.5 text-center">
                {weather.dailyForecast.slice(0, 5).map((day) => {
                  const rainProb = day.rainfallProbability ?? 0;
                  const heavy = rainProb >= 55 || day.rainfallMm >= 12;
                  return (
                    <div
                      key={day.date}
                      className="rounded-xl bg-[#0E3B2E]/85 border border-[#5EBE97]/14 px-1 sm:px-1.5 py-2 min-w-0"
                    >
                      <p className="text-[0.625rem] sm:text-[0.6875rem] font-medium text-[#A6D2C1] truncate">
                        {formatDayMonth(day.date, language)}
                      </p>
                      <p className="mt-1 font-mono text-xs font-semibold text-[#D6F7E8] tabular-nums">
                        {Math.round(day.tempMax)}°
                      </p>
                      <p
                        className={`mt-0.5 font-mono text-[0.625rem] sm:text-[0.6875rem] tabular-nums ${
                          heavy ? 'text-[#FDE68A] font-semibold' : 'text-[#5EBE97]'
                        }`}
                      >
                        {Math.round(rainProb)}%
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-5 pt-4 border-t border-[#5EBE97]/16 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A6D2C1]">
              <span>
                {t.dashboard.lastUpdated}:{' '}
                <strong className="text-[#D6F7E8] font-mono tabular-nums">
                  {formatDateTime(weather.recordedAt, language)}
                </strong>
              </span>
              <button
                type="button"
                onClick={onOpenWeather}
                className="min-h-[2.75rem] inline-flex items-center gap-1 text-sm font-semibold text-[#5EBE97] hover:text-[#D6F7E8] transition-colors whitespace-nowrap"
              >
                <span>{t.dashboard.actionWeather}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-[#F87171]/35 bg-[#EF4444]/12 p-4 space-y-3"
          >
            <div className="flex items-start gap-2.5 text-[#FECACA]">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#F87171]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold">{t.weather.errorTitle}</p>
                <p className="mt-1 text-xs text-[#FECACA]/85 leading-relaxed">
                  {weatherError || t.weather.errorDetail}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <PrimaryButton size="sm" onClick={onRefresh}>
                {t.dashboard.retryBtn}
              </PrimaryButton>
              <SecondaryButton size="sm" onClick={onUseDemoWeather}>
                {t.weather.viewDemoBtn}
              </SecondaryButton>
            </div>
          </div>
        )}
      </div>
    </DashboardCard>
  );
};
