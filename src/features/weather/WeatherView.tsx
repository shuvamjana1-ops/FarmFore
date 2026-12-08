import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudLightning,
  CloudRain,
  RefreshCw,
  ShieldAlert,
  Sun,
} from 'lucide-react';
import { DataProvenanceTag } from '../../components/DataProvenanceTag';
import { DashboardCard, LoadingSkeleton, PrimaryButton, SecondaryButton } from '../../components/ui';
import { useI18n } from '../../hooks/useI18n';
import { formatFullIndianLocation } from '../location/locationService';
import { formatDateTime, formatDayMonth, formatShortDate } from '../../utils/formatters';
import type { CropRiskAssessment, DailyForecast, Farm, Farmer, LocationSource, WeatherSummary } from '../../types';

const LOCATION_SOURCE_LABELS: Record<LocationSource, string> = {
  'village-geocoded': 'Village coordinates',
  'subdistrict-geocoded': 'Subdistrict coordinates',
  'district-geocoded': 'District coordinates',
  'district-representative': 'District representative coordinates',
  'pin-geocoded': 'PIN code coordinates',
};

interface WeatherViewProps {
  farmer: Farmer;
  farm: Farm;
  weather: WeatherSummary | null;
  weatherError: string | null;
  risk: CropRiskAssessment | null;
  loading: boolean;
  weatherMode: 'auto' | 'demo';
  customRainLimit: number | null;
  onChangeMode: (mode: 'auto' | 'demo') => void;
  onChangeRainLimit: (limit: number | null) => void;
  onRefresh: () => void;
}

export const WeatherView: React.FC<WeatherViewProps> = ({
  farmer,
  farm,
  weather,
  weatherError,
  risk,
  loading,
  weatherMode,
  customRainLimit,
  onChangeMode,
  onChangeRainLimit,
  onRefresh,
}) => {
  const { t, language, format } = useI18n();

  const renderConditionIcon = (key: DailyForecast['conditionKey']) => {
    switch (key) {
      case 'storm':
        return <CloudLightning className="w-5 h-5 text-[#F87171]" aria-hidden="true" />;
      case 'heavy_rain':
        return <CloudRain className="w-5 h-5 text-[#FBBF24]" aria-hidden="true" />;
      case 'rain':
        return <CloudRain className="w-5 h-5 text-[#5EBE97]" aria-hidden="true" />;
      case 'partly_cloudy':
        return <Cloud className="w-5 h-5 text-[#A6D2C1]" aria-hidden="true" />;
      default:
        return <Sun className="w-5 h-5 text-[#5EBE97]" aria-hidden="true" />;
    }
  };

  const activeRainThreshold =
    customRainLimit ?? risk?.thresholdsUsed.maxDailyRainMmHigh ?? 45;

  const renderForecastChart = (days: DailyForecast[]) => {
    if (days.length < 2) return null;
    const width = 680;
    const height = 152;
    const padY = 22;
    const temps = days.map((d) => d.tempMax);
    const minT = Math.min(...temps) - 2;
    const maxT = Math.max(...temps) + 2;
    const spanT = Math.max(6, maxT - minT);
    const maxRain = Math.max(activeRainThreshold, ...days.map((d) => d.rainfallMm), 10);

    const coords = days.map((day, idx) => {
      const x = ((idx + 0.5) / days.length) * width;
      const y = height - padY - ((day.tempMax - minT) / spanT) * (height - padY * 2);
      const rainBarH = Math.max(3, (day.rainfallMm / maxRain) * (height - padY * 2) * 0.72);
      return { x, y, rainBarH, day };
    });

    const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const areaPath = `M ${coords[0].x.toFixed(1)},${height - padY} L ${coords
      .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
      .join(' L ')} L ${coords[coords.length - 1].x.toFixed(1)},${height - padY} Z`;

    return (
      <div className="mb-6 rounded-xl bg-[#0E3B2E] border border-[#5EBE97]/18 p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs text-[#A6D2C1]">
          <span className="font-semibold text-[#D6F7E8]">5-Day Temperature &amp; Rainfall Outlook</span>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-[#5EBE97] rounded-full inline-block" />
              <span>Max Temp (°C)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#2E7D5B]/80 border border-[#5EBE97]/40 inline-block" />
              <span>Rainfall (mm)</span>
            </span>
          </div>
        </div>

        <div className="w-full">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="none"
            role="img"
            aria-label="5-day temperature and rainfall chart"
            className="w-full h-32 sm:h-36 block"
          >
            <defs>
              <linearGradient id="meTempFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5EBE97" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#5EBE97" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            <line x1={0} y1={padY} x2={width} y2={padY} stroke="rgba(94,190,151,0.14)" strokeDasharray="4 4" />
            <line x1={0} y1={height / 2} x2={width} y2={height / 2} stroke="rgba(94,190,151,0.14)" strokeDasharray="4 4" />
            <line x1={0} y1={height - padY} x2={width} y2={height - padY} stroke="rgba(94,190,151,0.22)" />

            {/* Rainfall columns */}
            {coords.map(({ x, rainBarH, day }) => {
              const overLimit = day.rainfallMm >= activeRainThreshold;
              return (
                <rect
                  key={`rain-${day.date}`}
                  x={x - 16}
                  y={height - padY - rainBarH}
                  width={32}
                  height={rainBarH}
                  rx={5}
                  fill={overLimit ? 'rgba(248, 113, 113, 0.52)' : 'rgba(46, 125, 91, 0.65)'}
                  stroke={overLimit ? '#F87171' : 'rgba(94, 190, 151, 0.35)'}
                  strokeWidth="1"
                />
              );
            })}

            {/* Temperature area & mint curve */}
            <path d={areaPath} fill="url(#meTempFill)" />
            <polyline
              fill="none"
              stroke="#5EBE97"
              strokeWidth="3"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={polyline}
            />
            {coords.map(({ x, y, day }) => (
              <circle
                key={`temp-${day.date}`}
                cx={x}
                cy={y}
                r="5"
                fill="#5EBE97"
                stroke="#071D16"
                strokeWidth="2.5"
              />
            ))}
          </svg>

          <div
            className="mt-2 grid gap-1 font-mono tabular-nums"
            style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
          >
            {days.map((day) => (
              <div key={day.date} className="text-center min-w-0">
                <p className="text-xs font-semibold text-[#D6F7E8]">{Math.round(day.tempMax)}°</p>
                <p
                  className={`text-[0.625rem] sm:text-[0.6875rem] truncate ${
                    day.rainfallMm >= activeRainThreshold ? 'text-[#FECACA] font-semibold' : 'text-[#82B3A0]'
                  }`}
                >
                  {day.rainfallMm}mm
                </p>
                <p className="text-[0.625rem] sm:text-[0.6875rem] text-[#A6D2C1] truncate">
                  {formatDayMonth(day.date, language)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const riskBannerBorder =
    risk?.riskLevel === 'HIGH'
      ? 'border-[#F87171]/40'
      : risk?.riskLevel === 'MODERATE'
      ? 'border-[#FBBF24]/38'
      : 'border-[#5EBE97]/32';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display me-title-h1 font-bold text-[#D6F7E8]">
            {t.weather.title}
          </h1>
          <p className="mt-1 text-sm sm:text-base text-[#A6D2C1] break-words">
            {t.weather.subtitle} ·{' '}
            {formatFullIndianLocation({
              village: farmer.village,
              districtName: farmer.districtName || farmer.district,
              stateName: farmer.stateName || farmer.state,
              country: farmer.country || 'India',
            })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex rounded-xl bg-[#0E3B2E] p-1 border border-[#5EBE97]/22 whitespace-nowrap">
            <button
              type="button"
              onClick={() => onChangeMode('auto')}
              className={`min-h-[2.75rem] px-[1em] py-[0.5em] rounded-lg text-xs font-semibold transition-colors ${
                weatherMode === 'auto'
                  ? 'bg-[#2E7D5B] text-[#FFFFFF]'
                  : 'text-[#A6D2C1] hover:text-[#D6F7E8]'
              }`}
            >
              {t.liveDataLabel}
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('demo')}
              className={`min-h-[2.75rem] px-[1em] py-[0.5em] rounded-lg text-xs font-semibold transition-colors ${
                weatherMode === 'demo'
                  ? 'bg-[#2E7D5B] text-[#FFFFFF]'
                  : 'text-[#A6D2C1] hover:text-[#D6F7E8]'
              }`}
            >
              {t.demoDataLabel}
            </button>
          </div>
          <PrimaryButton size="md" onClick={onRefresh} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{t.dashboard.refreshBtn}</span>
          </PrimaryButton>
        </div>
      </div>

      {/* Honest Error State when Live Weather is Unavailable */}
      {weatherError && !weather && !loading && (
        <section
          role="alert"
          className="rounded-2xl bg-[#EF4444]/12 border border-[#F87171]/35 p-6 sm:p-8 text-center max-w-2xl mx-auto"
        >
          <AlertCircle className="w-10 h-10 text-[#F87171] mx-auto" aria-hidden="true" />
          <h2 className="mt-4 font-display text-xl font-bold text-[#FECACA]">
            {t.weather.errorTitle}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#FECACA]/85">
            {weatherError || t.weather.errorDetail}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <PrimaryButton onClick={onRefresh}>{t.dashboard.retryBtn}</PrimaryButton>
            <SecondaryButton onClick={() => onChangeMode('demo')}>
              {t.weather.viewDemoBtn}
            </SecondaryButton>
          </div>
        </section>
      )}

      {/* Crop Risk Warning Banner */}
      {risk && (
        <DashboardCard className={riskBannerBorder}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {risk.riskLevel === 'HIGH' ? (
                <ShieldAlert className="w-6 h-6 text-[#F87171]" aria-hidden="true" />
              ) : risk.riskLevel === 'MODERATE' ? (
                <AlertTriangle className="w-6 h-6 text-[#FBBF24]" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-6 h-6 text-[#5EBE97]" aria-hidden="true" />
              )}
              <h2 className="font-display text-xl font-bold text-[#D6F7E8]">
                {t.risk[risk.riskLevel]} · {farm.cropName}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm font-semibold text-[#5EBE97] tabular-nums">
                {t.dashboard.riskScoreLabel}: {risk.score}/100
              </span>
              {weather && (
                <DataProvenanceTag
                  provenance={weather.provenance}
                  sourceLabel={weather.sourceLabel}
                />
              )}
            </div>
          </div>

          <p className="mt-3 text-base text-[#D6F7E8] leading-relaxed">
            {format(t.risk[risk.summaryKey as keyof typeof t.risk] as string, {
              crop: farm.cropName,
            })}
          </p>

          <ul className="mt-4 space-y-2 text-sm text-[#A6D2C1] list-disc list-inside">
            {risk.actionKeys.map((key) => (
              <li key={key}>{t.risk.actions[key as keyof typeof t.risk.actions]}</li>
            ))}
          </ul>

          <div className="mt-4 pt-3 border-t border-[#5EBE97]/16 flex flex-wrap items-center justify-between gap-2 text-xs text-[#82B3A0]">
            <span>{t.weatherDisclaimer}</span>
            {weather && (
              <span className="font-mono tabular-nums text-[#A6D2C1]">
                {t.dashboard.lastUpdated}: {formatDateTime(weather.recordedAt, language)}
              </span>
            )}
          </div>
        </DashboardCard>
      )}

      {/* 5-Day Forecast Chart & Grid */}
      {(loading || weather) && (
        <DashboardCard>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="font-display text-lg font-bold text-[#D6F7E8]">
              {t.weather.fiveDayTitle}
            </h2>
            {weather && (
              <span className="text-xs text-[#A6D2C1] font-mono tabular-nums">
                {farm.latitude.toFixed(4)}°N, {farm.longitude.toFixed(4)}°E
                {farm.locationSource ? ` · ${LOCATION_SOURCE_LABELS[farm.locationSource]}` : ''}
              </span>
            )}
          </div>

          {weather && weather.dailyForecast.length > 0 ? (
            <>
              {renderForecastChart(weather.dailyForecast)}

              <div className="divide-y divide-[#5EBE97]/14">
                {weather.dailyForecast.map((day) => (
                  <div
                    key={day.date}
                    className="py-3.5 grid grid-cols-2 sm:grid-cols-6 items-center gap-3 text-sm"
                  >
                    <div className="flex items-center gap-2.5 col-span-2 sm:col-span-2">
                      <span className="w-9 h-9 rounded-xl bg-[#0E3B2E] border border-[#5EBE97]/18 flex items-center justify-center shrink-0">
                        {renderConditionIcon(day.conditionKey)}
                      </span>
                      <div>
                        <p className="font-semibold text-[#D6F7E8]">
                          {formatShortDate(day.date, language)}
                        </p>
                        <p className="text-xs text-[#A6D2C1]">
                          {t.weather.conditions[day.conditionKey]}
                        </p>
                      </div>
                    </div>

                    <div className="font-mono tabular-nums">
                      <span className="font-semibold text-[#5EBE97]">{day.tempMax}°</span>
                      <span className="text-[#82B3A0]"> / {day.tempMin}°C</span>
                    </div>

                    <div className="font-mono tabular-nums text-[#D6F7E8]">
                      <span className="text-xs font-sans text-[#82B3A0] mr-1">
                        {t.dashboard.rainfall}:
                      </span>
                      <span
                        className={
                          day.rainfallMm >= activeRainThreshold
                            ? 'font-bold text-[#FECACA]'
                            : 'text-[#D6F7E8]'
                        }
                      >
                        {day.rainfallMm} mm
                      </span>
                      <span className="ml-1.5 text-xs text-[#A6D2C1]">
                        ({day.rainfallProbability ?? 0}%)
                      </span>
                    </div>

                    <div className="font-mono tabular-nums text-[#A6D2C1]">
                      <span className="text-xs font-sans text-[#82B3A0] mr-1">
                        {t.dashboard.humidity}:
                      </span>
                      {day.humidityAvg}%
                    </div>

                    <div className="font-mono tabular-nums text-[#A6D2C1] sm:text-right">
                      <span className="text-xs font-sans text-[#82B3A0] mr-1">
                        {t.dashboard.windSpeed}:
                      </span>
                      {day.windSpeedMaxKmh} km/h
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <LoadingSkeleton lines={4} />
          )}
        </DashboardCard>
      )}

      {/* Transparent Configurable Crop-Specific Thresholds */}
      {risk && (
        <DashboardCard variant="deep">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#D6F7E8]">
                {t.weather.thresholdsTitle}
              </h2>
              <p className="mt-1 text-sm text-[#A6D2C1]">{t.weather.thresholdsDesc}</p>
            </div>
            {customRainLimit !== null && (
              <SecondaryButton size="sm" onClick={() => onChangeRainLimit(null)}>
                {t.weather.resetThresholds}
              </SecondaryButton>
            )}
          </div>

          <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-[#5EBE97]/16">
            <div>
              <p className="text-xs text-[#82B3A0]">{t.risk.metrics.rainfall}</p>
              <p className="mt-1 font-mono text-base sm:text-lg font-semibold text-[#5EBE97] tabular-nums">
                ≥ {risk.thresholdsUsed.maxDailyRainMmHigh} mm/day
              </p>
            </div>
            <div>
              <p className="text-xs text-[#82B3A0]">{t.risk.metrics.temperature_high}</p>
              <p className="mt-1 font-mono text-base sm:text-lg font-semibold text-[#D6F7E8] tabular-nums">
                ≥ {risk.thresholdsUsed.maxTempCHigh}°C
              </p>
            </div>
            <div>
              <p className="text-xs text-[#82B3A0]">{t.risk.metrics.humidity}</p>
              <p className="mt-1 font-mono text-base sm:text-lg font-semibold text-[#D6F7E8] tabular-nums">
                ≥ {risk.thresholdsUsed.maxHumidityHigh}%
              </p>
            </div>
            <div>
              <p className="text-xs text-[#82B3A0]">{t.risk.metrics.wind}</p>
              <p className="mt-1 font-mono text-base sm:text-lg font-semibold text-[#D6F7E8] tabular-nums">
                ≥ {risk.thresholdsUsed.maxWindKmhHigh} km/h
              </p>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#5EBE97]/16">
            <label
              htmlFor="rain-threshold-slider"
              className="flex items-center justify-between text-sm font-semibold text-[#D6F7E8]"
            >
              <span>{t.weather.adjustThresholdTitle}</span>
              <span className="font-mono tabular-nums text-[#5EBE97]">{activeRainThreshold} mm</span>
            </label>
            <input
              id="rain-threshold-slider"
              type="range"
              min={15}
              max={100}
              step={5}
              value={activeRainThreshold}
              onChange={(e) => onChangeRainLimit(Number(e.target.value))}
              className="mt-2.5 w-full me-range h-2 rounded-lg cursor-pointer"
            />
          </div>
        </DashboardCard>
      )}
    </div>
  );
};
