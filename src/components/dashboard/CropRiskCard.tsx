import React from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { DashboardCard, LoadingSkeleton } from '../ui';
import { useI18n } from '../../hooks/useI18n';
import type { CropRiskAssessment } from '../../types';

interface CropRiskCardProps {
  cropName: string;
  risk: CropRiskAssessment | null;
  loading: boolean;
}

export const CropRiskCard: React.FC<CropRiskCardProps> = ({ cropName, risk, loading }) => {
  const { t, format } = useI18n();

  const riskBadgeConfig = {
    LOW: {
      text: t.risk.LOW,
      color: 'text-[#5EBE97]',
      bg: 'bg-[#5EBE97]/14 border-[#5EBE97]/35',
      Icon: CheckCircle2,
    },
    MODERATE: {
      text: t.risk.MODERATE,
      color: 'text-[#FDE68A]',
      bg: 'bg-[#F59E0B]/15 border-[#FBBF24]/38',
      Icon: AlertTriangle,
    },
    HIGH: {
      text: t.risk.HIGH,
      color: 'text-[#FECACA]',
      bg: 'bg-[#EF4444]/16 border-[#F87171]/40',
      Icon: ShieldAlert,
    },
  };

  const activeRiskMeta = risk ? riskBadgeConfig[risk.riskLevel] : riskBadgeConfig.LOW;
  const RiskIcon = activeRiskMeta.Icon;

  const riskExplanation = risk
    ? format(t.risk[risk.summaryKey as keyof typeof t.risk] as string, {
        crop: cropName,
      })
    : '';

  return (
    <DashboardCard variant="default" interactive className="flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h2 className="font-display me-title-h3 font-semibold text-[#D6F7E8]">
            {t.dashboard.cropRiskCardTitle}
          </h2>
          {risk && (
            <span className="font-mono text-xs font-medium text-[#A6D2C1] tabular-nums">
              {t.dashboard.riskScoreLabel}:{' '}
              <strong className="text-[#5EBE97]">{risk.score}/100</strong>
            </span>
          )}
        </div>

        {loading && !risk ? (
          <LoadingSkeleton lines={3} className="mt-5" />
        ) : risk ? (
          <div className="mt-4">
            <div
              className={`inline-flex items-center gap-2.5 rounded-xl border px-3.5 py-2 ${activeRiskMeta.bg}`}
            >
              <RiskIcon className={`w-5 h-5 shrink-0 ${activeRiskMeta.color}`} aria-hidden="true" />
              <span className={`font-display text-lg font-semibold ${activeRiskMeta.color}`}>
                {activeRiskMeta.text}
              </span>
            </div>

            <p className="mt-4 text-xs font-semibold text-[#82B3A0]">
              {t.dashboard.whyAssigned}
            </p>
            <p className="mt-1.5 text-sm sm:text-base text-[#D6F7E8] leading-relaxed">
              {riskExplanation}
            </p>

            {risk.factors.length > 0 && (
              <div className="mt-3.5 flex flex-wrap gap-2">
                {risk.factors.slice(0, 3).map((factor) => (
                  <span
                    key={factor.metric}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0E3B2E] border border-[#5EBE97]/20 px-2.5 py-1 text-xs font-mono text-[#D6F7E8] tabular-nums"
                  >
                    <span className="font-sans text-[#A6D2C1]">
                      {t.risk.metrics[factor.metric]}:
                    </span>
                    <strong className="text-[#5EBE97]">
                      {factor.observedValue}
                      {factor.unit}
                    </strong>
                  </span>
                ))}
              </div>
            )}

            {risk.actionKeys.length > 0 && (
              <ul className="mt-4 space-y-1.5 text-sm text-[#A6D2C1] list-disc list-inside">
                {risk.actionKeys.slice(0, 2).map((key) => (
                  <li key={key}>{t.risk.actions[key as keyof typeof t.risk.actions]}</li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="mt-5 py-4 text-sm text-[#82B3A0]">{t.weather.errorTitle}</div>
        )}
      </div>

      <p className="mt-5 pt-4 border-t border-[#5EBE97]/16 text-xs text-[#82B3A0]">
        {t.weatherDisclaimer}
      </p>
    </DashboardCard>
  );
};
