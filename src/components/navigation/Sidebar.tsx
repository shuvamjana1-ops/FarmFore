import React, { useEffect } from 'react';
import {
  Bell,
  CloudSun,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquareText,
  SlidersHorizontal,
  TrendingUp,
  X,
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
  drawerOpen?: boolean;
  onCloseDrawer?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeRoute,
  onNavigate,
  farmer,
  farm,
  unreadCount,
  onLogout,
  drawerOpen = false,
  onCloseDrawer,
}) => {
  const { t } = useI18n();

  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseDrawer?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen, onCloseDrawer]);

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

  const handleNavClick = (route: AppRoute) => {
    onNavigate(route);
    onCloseDrawer?.();
  };

  const sidebarBody = (isDrawer: boolean) => (
    <div className="flex flex-col h-full bg-[#0E3B2E] border-r border-[#5EBE97]/16">
      <div className="h-16 px-4 sm:px-5 flex items-center justify-between border-b border-[#5EBE97]/14 shrink-0">
        <BrandLogo size="sm" onClick={() => handleNavClick('dashboard')} />
        {isDrawer && (
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Close navigation menu"
            className="me-touch-target inline-flex items-center justify-center rounded-xl bg-[#174D38] border border-[#5EBE97]/24 text-[#D6F7E8] hover:border-[#5EBE97]/60"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Farmer & Plot Summary */}
      <div className="mx-3 mt-4 rounded-xl bg-[#174D38]/75 border border-[#5EBE97]/18 px-3.5 py-3 shrink-0">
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
              onClick={() => handleNavClick(item.route)}
              aria-current={active ? 'page' : undefined}
              className={`w-full min-h-[2.75rem] flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] ${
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
            onClick={() => handleNavClick('onboarding')}
            aria-current={activeRoute === 'onboarding' ? 'page' : undefined}
            className={`w-full min-h-[2.75rem] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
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

      <div className="p-4 border-t border-[#5EBE97]/14 space-y-3 shrink-0">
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
            onClick={() => {
              onCloseDrawer?.();
              onLogout();
            }}
            aria-label={t.nav.logout}
            title={t.nav.logout}
            className="me-touch-target inline-flex items-center justify-center rounded-xl bg-[#174D38]/70 border border-[#5EBE97]/18 text-[#A6D2C1] hover:bg-[#EF4444]/18 hover:text-[#FECACA] hover:border-[#F87171]/35 transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Permanent Sidebar (>= 1024px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[16.5rem] lg:fixed lg:inset-y-0 z-30">
        {sidebarBody(false)}
      </aside>

      {/* Collapsible Tablet & Mobile Slide-Over Drawer (< 1024px) */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="lg:hidden fixed inset-0 z-50 flex"
        >
          <div
            onClick={onCloseDrawer}
            className="fixed inset-0 bg-[#071D16]/75 backdrop-blur-xs"
            aria-hidden="true"
          />
          <div className="relative z-10 w-[84%] max-w-[18rem] h-full shadow-2xl">
            {sidebarBody(true)}
          </div>
        </div>
      )}
    </>
  );
};
