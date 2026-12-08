import React from 'react';
import { LogOut, Menu } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { DataProvenanceTag } from '../DataProvenanceTag';
import { LanguageSelector } from '../LanguageSelector';
import { useI18n } from '../../hooks/useI18n';
import type { AppRoute, Farm, Farmer } from '../../types';

export interface TopNavigationProps {
  onNavigate: (route: AppRoute) => void;
  farmer: Farmer;
  farm: Farm | null;
  isDemo: boolean;
  onLogout: () => void;
  onOpenDrawer: () => void;
  drawerOpen?: boolean;
}

export const TopNavigation: React.FC<TopNavigationProps> = ({
  onNavigate,
  farmer,
  farm,
  isDemo,
  onLogout,
  onOpenDrawer,
  drawerOpen = false,
}) => {
  const { t } = useI18n();

  return (
    <header className="sticky top-0 z-20 h-[3.25rem] lg:h-16 me-glass-nav border-b border-[#5EBE97]/16 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-3 w-full">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {/* Hamburger Menu Button for Mobile & Tablet (< 1024px) */}
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Open navigation menu"
          aria-expanded={drawerOpen}
          className="lg:hidden min-h-[2.5rem] min-w-[2.5rem] inline-flex items-center justify-center rounded-xl bg-[#174D38] border border-[#5EBE97]/24 text-[#D6F7E8] hover:border-[#5EBE97]/60 transition-colors shrink-0"
        >
          <Menu className="w-5 h-5 text-[#5EBE97]" aria-hidden="true" />
        </button>

        <div className="lg:hidden shrink-0">
          <BrandLogo size="sm" onClick={() => onNavigate('dashboard')} />
        </div>

        <div className="hidden md:flex items-center gap-2 text-sm text-[#A6D2C1] min-w-0">
          <span className="font-semibold text-[#D6F7E8] truncate">
            {farm?.cropName || t.nav.farmProfile}
          </span>
          {(farmer.districtName || farmer.district) && (
            <>
              <span aria-hidden="true" className="text-[#5EBE97]/60">
                ·
              </span>
              <span className="truncate">
                {[farmer.village, farmer.districtName || farmer.district, farmer.stateName || farmer.state]
                  .filter(Boolean)
                  .join(', ')}
              </span>
            </>
          )}
          {isDemo && (
            <>
              <span aria-hidden="true" className="text-[#5EBE97]/60">
                ·
              </span>
              <DataProvenanceTag provenance="DEMO" />
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <LanguageSelector compact />
        <button
          type="button"
          onClick={onLogout}
          aria-label={t.nav.logout}
          className="hidden min-[390px]:inline-flex lg:hidden min-h-[2.5rem] min-w-[2.5rem] items-center justify-center rounded-xl bg-[#174D38] border border-[#5EBE97]/24 text-[#D6F7E8] hover:bg-[#EF4444]/20 hover:text-[#FECACA] shrink-0"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
