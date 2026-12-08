import React from 'react';
import { AlertTriangle, Check, Info, ShieldAlert } from 'lucide-react';
import { DataProvenanceTag } from '../DataProvenanceTag';
import { useI18n } from '../../hooks/useI18n';
import { formatTimeAgo } from '../../utils/formatters';
import type { FarmNotification } from '../../types';

interface NotificationCardProps {
  notification: FarmNotification;
  onMarkRead: (id: string) => void;
}

export const NotificationCard: React.FC<NotificationCardProps> = ({
  notification,
  onMarkRead,
}) => {
  const { t, language } = useI18n();

  const severityMeta =
    notification.severity === 'HIGH'
      ? {
          icon: <ShieldAlert className="w-5 h-5 text-[#F87171] shrink-0" aria-hidden="true" />,
          box: 'bg-[#EF4444]/14 border-[#F87171]/35',
          labelColor: 'text-[#FECACA]',
        }
      : notification.severity === 'WARNING'
      ? {
          icon: <AlertTriangle className="w-5 h-5 text-[#FBBF24] shrink-0" aria-hidden="true" />,
          box: 'bg-[#F59E0B]/14 border-[#FBBF24]/35',
          labelColor: 'text-[#FDE68A]',
        }
      : {
          icon: <Info className="w-5 h-5 text-[#5EBE97] shrink-0" aria-hidden="true" />,
          box: 'bg-[#5EBE97]/14 border-[#5EBE97]/32',
          labelColor: 'text-[#5EBE97]',
        };

  return (
    <article
      className={`rounded-2xl border me-card-pad transition-colors ${
        notification.readStatus
          ? 'bg-[#0E3B2E]/75 border-[#5EBE97]/14 opacity-80'
          : 'me-card border-[#5EBE97]/35'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3.5 sm:gap-4">
        <div className="flex items-start gap-3 sm:gap-3.5 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${severityMeta.box}`}
          >
            {severityMeta.icon}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A6D2C1]">
              <span className="font-semibold text-[#5EBE97]">
                {t.notifications.categories[notification.category]}
              </span>
              <span aria-hidden="true" className="text-[#5EBE97]/45">
                ·
              </span>
              <span className={`font-medium ${severityMeta.labelColor}`}>
                {t.notifications.severity[notification.severity]}
              </span>
              <span aria-hidden="true" className="text-[#5EBE97]/45">
                ·
              </span>
              <span className="font-mono tabular-nums text-[#82B3A0]">
                {formatTimeAgo(notification.createdAt, language)}
              </span>
              {notification.provenance === 'DEMO' && (
                <>
                  <span aria-hidden="true" className="text-[#5EBE97]/45">
                    ·
                  </span>
                  <DataProvenanceTag provenance="DEMO" />
                </>
              )}
            </div>
            <h2 className="mt-1.5 font-display text-base sm:text-lg font-bold text-[#D6F7E8] break-words">
              {notification.title}
            </h2>
            <p className="mt-1 text-sm sm:text-base text-[#A6D2C1] leading-relaxed break-words">
              {notification.message}
            </p>
          </div>
        </div>

        {!notification.readStatus && (
          <button
            type="button"
            onClick={() => onMarkRead(notification.id)}
            className="me-btn-sm self-start sm:self-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#5EBE97]/28 bg-[#0E3B2E] font-semibold text-[#D6F7E8] hover:bg-[#2E7D5B] hover:border-[#5EBE97] transition-colors whitespace-nowrap shrink-0"
          >
            <Check className="w-3.5 h-3.5 text-[#5EBE97]" aria-hidden="true" />
            <span>{t.notifications.markRead}</span>
          </button>
        )}
      </div>
    </article>
  );
};
