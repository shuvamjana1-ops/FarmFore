import React from 'react';
import {
  Bell,
  CloudSun,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquareText,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { PWAInstallButton } from '../PWAInstallButton';
import { useI18n } from '../../hooks/useI18n';
import type { AppRoute, Farm, Farmer } from '../../types';

export interface SidebarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  farmer: Farmer;
  farm: Farm | null;
  unreadCount: number;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeRoute,
  onNavigate,
  farmer,
  farm,
  unreadCount,
  onLogout,
}) => {
  const { t } = useI18n();

  const navItems: Array<{
    route: AppRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { route: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { route: 'weather', label: t.nav.weather, icon: CloudSun },
    { route: 'market', label: t.nav.market, icon: TrendingUp },
    { route: 'assistant', label: t.nav.assistant, icon: MessageSquareText },
    {
      route: 'notifications',
      label: t.nav.notifications,
      icon: Bell,
      count: unreadCount,
    },
  ];

  const locationSummary = [
    farmer.village,
    farmer.districtName || farmer.district,
    farmer.stateName || farmer.state,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 bg-[#0E3B2E] border-r border-[#5EBE97]/16 z-30">
      <div className="h-16 px-5 flex items-center border-b border-[#5EBE97]/14">
        <BrandLogo size="sm" onClick={() => onNavigate('dashboard')} />
      </div>

      {/* Farmer & Plot Summary */}
      <div className="mx-3 mt-4 rounded-xl bg-[#174D38]/75 border border-[#5EBE97]/18 px-3.5 py-3">
        <p className="text-sm font-semibold text-[#D6F7E8] truncate">{farmer.name}</p>
        <p className="mt-0.5 text-xs text-[#A6D2C1] inline-flex items-start gap-1 leading-snug">
          <MapPin className="w-3.5 h-3.5 text-[#5EBE97] shrink-0 mt-0.5" aria-hidden="true" />
          <span className="line-clamp-2">{locationSummary || farmer.district || farmer.email}</span>
        </p>
        {farm && (
          <p className="mt-2 pt-2 border-t border-[#5EBE97]/14 text-xs text-[#5EBE97] font-medium truncate tabular-nums">
            {farm.cropName} · {farm.landSize} {t.dashboard.landSizeUnit}
          </p>
        )}
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => onNavigate(item.route)}
              aria-current={active ? 'page' : undefined}
              className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] ${
                active
                  ? 'bg-[#2E7D5B] text-[#FFFFFF] border border-[#5EBE97]/35 shadow-[0_6px_18px_-8px_rgba(94,190,151,0.45)]'
                  : 'text-[#A6D2C1] hover:bg-[#174D38] hover:text-[#D6F7E8] border border-transparent'
              }`}
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-[#D6F7E8]' : 'text-[#5EBE97]'}`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.count !== undefined && item.count > 0 && (
                <span
                  className={`font-mono text-xs tabular-nums font-semibold rounded-full px-2 py-0.5 ${
                    active
                      ? 'bg-[#071D16]/45 text-[#D6F7E8]'
                      : 'bg-[#F59E0B]/20 text-[#FDE68A] border border-[#FBBF24]/35'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-[#5EBE97]/14">
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            aria-current={activeRoute === 'onboarding' ? 'page' : undefined}
            className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
              activeRoute === 'onboarding'
                ? 'bg-[#2E7D5B] text-[#FFFFFF] border border-[#5EBE97]/35'
                : 'text-[#A6D2C1] hover:bg-[#174D38] hover:text-[#D6F7E8] border border-transparent'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0 text-[#5EBE97]" />
            <span>{t.nav.farmProfile}</span>
          </button>
        </div>
      </nav>

      <div className="p-4 border-t border-[#5EBE97]/14 space-y-3">
        <PWAInstallButton />
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#D6F7E8] truncate">{farmer.name}</p>
            <p className="text-xs text-[#82B3A0] truncate">
              {farmer.village || farmer.district || farmer.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            aria-label={t.nav.logout}
            title={t.nav.logout}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-[#174D38]/70 border border-[#5EBE97]/18 text-[#A6D2C1] hover:bg-[#EF4444]/18 hover:text-[#FECACA] hover:border-[#F87171]/35 transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
