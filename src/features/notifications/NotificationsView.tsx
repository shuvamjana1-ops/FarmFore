import React from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { NotificationCard } from '../../components/notifications/NotificationCard';
import { EmptyState, SecondaryButton } from '../../components/ui';
import { useI18n } from '../../hooks/useI18n';
import type { FarmNotification } from '../../types';

interface NotificationsViewProps {
  notifications: FarmNotification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  onMarkRead,
  onMarkAllRead,
}) => {
  const { t } = useI18n();
  const unreadCount = notifications.filter((n) => !n.readStatus).length;

  return (
    <div className="space-y-6 w-full max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display me-title-h1 font-bold text-[#D6F7E8]">
            {t.notifications.title}
          </h1>
          <p className="mt-1 text-sm sm:text-base text-[#A6D2C1]">{t.notifications.subtitle}</p>
        </div>

        {unreadCount > 0 && (
          <SecondaryButton size="md" onClick={onMarkAllRead} className="self-start sm:self-auto">
            <CheckCheck className="w-4 h-4 text-[#5EBE97]" aria-hidden="true" />
            <span>{t.notifications.markAllRead}</span>
          </SecondaryButton>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-6 h-6" aria-hidden="true" />}
          title={t.notifications.emptyTitle}
          description={t.notifications.emptyDesc}
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => (
            <NotificationCard
              key={item.id}
              notification={item}
              onMarkRead={onMarkRead}
            />
          ))}
        </div>
      )}
    </div>
  );
};
