import React from 'react';
import {
  Bell,
  CloudSun,
  LayoutDashboard,
  MessageSquareText,
  TrendingUp,
} from 'lucide-react';
import { Sidebar } from '../components/navigation/Sidebar';
import { TopNavigation } from '../components/navigation/TopNavigation';
import { useI18n } from '../hooks/useI18n';
import type { AppRoute, Farm, Farmer } from '../types';

interface AppShellProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  farmer: Farmer;
  farm: Farm | null;
  unreadCount: number;
  isDemo: boolean;
  onLogout: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeRoute,
  onNavigate,
  farmer,
  farm,
  unreadCount,
  isDemo,
  onLogout,
  children,
}) => {
  const { t } = useI18n();

  const mobileNavItems: {
    route: AppRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    { route: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { route: 'weather', label: t.nav.weather, icon: CloudSun },
    { route: 'market', label: t.nav.market, icon: TrendingUp },
    { route: 'assistant', label: t.nav.assistant, icon: MessageSquareText },
    { route: 'notifications', label: t.nav.notifications, icon: Bell, count: unreadCount },
  ];

  return (
    <div className="min-h-screen me-canvas text-[#D6F7E8] flex flex-col md:flex-row">
      {/* Desktop Left Sidebar */}
      <Sidebar
        activeRoute={activeRoute}
        onNavigate={onNavigate}
        farmer={farmer}
        farm={farm}
        unreadCount={unreadCount}
        onLogout={onLogout}
      />

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        <TopNavigation
          onNavigate={onNavigate}
          farmer={farmer}
          farm={farm}
          isDemo={isDemo}
          onLogout={onLogout}
        />

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Thumb Navigation Bar (64px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-[#0E3B2E]/95 backdrop-blur-md border-t border-[#5EBE97]/20 grid grid-cols-5 items-center px-1"
      >
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => onNavigate(item.route)}
              aria-current={active ? 'page' : undefined}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                active ? 'text-[#5EBE97] font-semibold' : 'text-[#A6D2C1]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] leading-tight truncate max-w-[68px]">{item.label}</span>
              {item.count !== undefined && item.count > 0 && (
                <span className="absolute top-1 right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-mono font-bold flex items-center justify-center">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
