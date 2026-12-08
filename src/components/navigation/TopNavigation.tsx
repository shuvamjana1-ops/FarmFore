import React from 'react';
import { LogOut } from 'lucide-react';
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
}

export const TopNavigation: React.FC<TopNavigationProps> = ({
  onNavigate,
  farmer,
  farm,
  isDemo,
  onLogout,
}) => {
  const { t } = useI18n();

  return (
    <header className="sticky top-0 z-20 h-[52px] md:h-16 me-glass-nav border-b border-[#5EBE97]/16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="md:hidden">
          <BrandLogo size="sm" onClick={() => onNavigate('dashboard')} />
        </div>
        <div className="hidden md:flex items-center gap-2.5 text-sm text-[#A6D2C1] min-w-0">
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

      <div className="flex items-center gap-2 shrink-0">
        <LanguageSelector compact />
        <button
          type="button"
          onClick={onLogout}
          aria-label={t.nav.logout}
          className="md:hidden min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl bg-[#174D38] border border-[#5EBE97]/24 text-[#D6F7E8] hover:bg-[#EF4444]/20 hover:text-[#FECACA]"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
