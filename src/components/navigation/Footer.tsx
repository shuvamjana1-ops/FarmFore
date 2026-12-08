import React from 'react';
import { BrandLogo } from '../BrandLogo';
import { PWAInstallButton } from '../PWAInstallButton';
import type { AppRoute } from '../../types';
import { getPathForRoute } from '../../utils/routing';
import { OFFICIAL_LIVE_URL } from '../../utils/seo';

interface FooterProps {
  onNavigate: (route: AppRoute, hash?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const currentYear = new Date().getFullYear();

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    route: AppRoute,
    hash?: string
  ) => {
    e.preventDefault();
    onNavigate(route, hash);
  };

  return (
    <footer className="w-full border-t border-[#5EBE97]/18 bg-[#071D16] text-[#D6F7E8]">
      <div className="me-container py-10 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Brand Summary */}
          <div className="sm:col-span-2 lg:col-span-5 min-w-0 space-y-3">
            <BrandLogo size="sm" onClick={() => onNavigate('landing')} />
            <p className="text-sm font-medium text-[#5EBE97]">
              Growing Today, Securing Tomorrow.
            </p>
            <p className="text-sm text-[#A6D2C1] leading-relaxed max-w-md">
              AI-powered agricultural intelligence helping smallholder farmers across all 28 Indian
              states and 8 Union Territories monitor district weather risks, inspect local mandi
              prices, and receive plain-language crop advice.
            </p>
            <div className="pt-2">
              <PWAInstallButton />
            </div>
          </div>

          {/* PRODUCT */}
          <nav aria-label="Product links" className="lg:col-span-3 min-w-0">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5EBE97] mb-3.5">
              Product
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href={getPathForRoute('landing')}
                  onClick={(e) => handleLinkClick(e, 'landing')}
                  className="inline-flex min-h-[2.25rem] items-center text-[#A6D2C1] hover:text-[#5EBE97] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] rounded"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="/#features"
                  onClick={(e) => handleLinkClick(e, 'landing', 'features')}
                  className="inline-flex min-h-[2.25rem] items-center text-[#A6D2C1] hover:text-[#5EBE97] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] rounded"
                >
                  Features
                </a>
              </li>
              <li>
                <a
                  href={getPathForRoute('weather')}
                  onClick={(e) => handleLinkClick(e, 'weather')}
                  className="inline-flex min-h-[2.25rem] items-center text-[#A6D2C1] hover:text-[#5EBE97] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] rounded"
                >
                  Weather Intelligence
                </a>
              </li>
              <li>
                <a
                  href={getPathForRoute('market')}
                  onClick={(e) => handleLinkClick(e, 'market')}
                  className="inline-flex min-h-[2.25rem] items-center text-[#A6D2C1] hover:text-[#5EBE97] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] rounded"
                >
                  Market Insights
                </a>
              </li>
              <li>
                <a
                  href={getPathForRoute('assistant')}
                  onClick={(e) => handleLinkClick(e, 'assistant')}
                  className="inline-flex min-h-[2.25rem] items-center text-[#A6D2C1] hover:text-[#5EBE97] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] rounded"
                >
                  AI Assistant
                </a>
              </li>
            </ul>
          </nav>

          {/* RESOURCES */}
          <nav aria-label="Resource links" className="lg:col-span-2 min-w-0">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5EBE97] mb-3.5">
              Resources
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href={getPathForRoute('about')}
                  onClick={(e) => handleLinkClick(e, 'about')}
                  className="inline-flex min-h-[2.25rem] items-center text-[#A6D2C1] hover:text-[#5EBE97] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] rounded"
                >
                  About FarmFore
                </a>
              </li>
              <li>
                <a
                  href={getPathForRoute('help')}
                  onClick={(e) => handleLinkClick(e, 'help')}
                  className="inline-flex min-h-[2.25rem] items-center text-[#A6D2C1] hover:text-[#5EBE97] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] rounded"
                >
                  Help Center
                </a>
              </li>
              <li>
                <a
                  href={getPathForRoute('contact')}
                  onClick={(e) => handleLinkClick(e, 'contact')}
                  className="inline-flex min-h-[2.25rem] items-center text-[#A6D2C1] hover:text-[#5EBE97] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] rounded"
                >
                  Contact
                </a>
              </li>
            </ul>
          </nav>

          {/* LEGAL */}
          <nav aria-label="Legal links" className="lg:col-span-2 min-w-0">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5EBE97] mb-3.5">
              Legal
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href={getPathForRoute('privacy')}
                  onClick={(e) => handleLinkClick(e, 'privacy')}
                  className="inline-flex min-h-[2.25rem] items-center text-[#A6D2C1] hover:text-[#5EBE97] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] rounded"
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  href={getPathForRoute('terms')}
                  onClick={(e) => handleLinkClick(e, 'terms')}
                  className="inline-flex min-h-[2.25rem] items-center text-[#A6D2C1] hover:text-[#5EBE97] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] rounded"
                >
                  Terms of Service
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-10 pt-6 border-t border-[#5EBE97]/14 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#82B3A0]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <p>© {currentYear} FarmFore. All rights reserved.</p>
            <span aria-hidden="true" className="text-[#5EBE97]/45">
              ·
            </span>
            <a
              href={OFFICIAL_LIVE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#5EBE97] hover:text-[#D6F7E8] underline underline-offset-4 transition-colors"
            >
              <span>Live Deployment: farmfore.shuvamjana1.workers.dev</span>
            </a>
          </div>
          <p className="text-[#82B3A0]">
            India LGD Districts · Open-Meteo Forecasts · AGMARKNET Market Data
          </p>
        </div>
      </div>
    </footer>
  );
};
