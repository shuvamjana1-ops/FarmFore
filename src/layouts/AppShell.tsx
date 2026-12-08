import React, { useState } from 'react';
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
  const [drawerOpen, setDrawerOpen] = useState(false);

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

  const handleNavigate = (nextRoute: AppRoute) => {
    setDrawerOpen(false);
    onNavigate(nextRoute);
  };

  return (
    <div className="min-h-screen w-full me-canvas text-[#D6F7E8] flex flex-col lg:flex-row">
      {/* Desktop Permanent Sidebar (>= 1024px) & Collapsible Drawer (< 1024px) */}
      <Sidebar
        activeRoute={activeRoute}
        onNavigate={handleNavigate}
        farmer={farmer}
        farm={farm}
        unreadCount={unreadCount}
        onLogout={onLogout}
        drawerOpen={drawerOpen}
        onCloseDrawer={() => setDrawerOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-[16.5rem] flex flex-col min-h-screen min-w-0 w-full">
        <TopNavigation
          onNavigate={handleNavigate}
          farmer={farmer}
          farm={farm}
          isDemo={isDemo}
          onLogout={onLogout}
          onOpenDrawer={() => setDrawerOpen(true)}
          drawerOpen={drawerOpen}
        />

        <main className="flex-1 me-workspace-container py-5 sm:py-6 pb-24 md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Thumb Navigation Bar (4rem = 64px, hidden on tablet/desktop) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-[#0E3B2E]/96 backdrop-blur-md border-t border-[#5EBE97]/20 grid grid-cols-5 items-center px-1"
      >
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => handleNavigate(item.route)}
              aria-current={active ? 'page' : undefined}
              className={`relative min-h-[3rem] min-w-0 flex flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 transition-colors ${
                active ? 'text-[#5EBE97] font-semibold' : 'text-[#A6D2C1]'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="text-[0.625rem] min-[360px]:text-[0.6875rem] leading-tight truncate max-w-full px-0.5">
                {item.label}
              </span>
              {item.count !== undefined && item.count > 0 && (
                <span className="absolute top-1 right-2 min-w-[1rem] h-4 px-1 rounded-full bg-[#EF4444] text-white text-[0.625rem] font-mono font-bold flex items-center justify-center">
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
