import React from 'react';
import { ArrowLeft, LayoutDashboard } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { Footer } from '../components/navigation/Footer';
import { PrimaryButton, SecondaryButton } from '../components/ui';
import type { AppRoute } from '../types';

interface NotFoundPageProps {
  isAuthenticated: boolean;
  onNavigate: (route: AppRoute, hash?: string) => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ isAuthenticated, onNavigate }) => {
  return (
    <div className="min-h-screen w-full me-canvas text-[#D6F7E8] flex flex-col">
      <header className="sticky top-0 z-30 w-full me-glass-nav border-b border-[#5EBE97]/16">
        <div className="me-container h-16 flex items-center justify-between gap-4">
          <BrandLogo size="sm" onClick={() => onNavigate('landing')} />
          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <PrimaryButton size="sm" onClick={() => onNavigate('dashboard')}>
                Go to Dashboard
              </PrimaryButton>
            ) : (
              <PrimaryButton size="sm" onClick={() => onNavigate('landing')}>
                Back to Home
              </PrimaryButton>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center me-container py-12 sm:py-16">
        <div className="w-full max-w-xl rounded-2xl me-card p-6 sm:p-10 text-center shadow-[0_24px_56px_-18px_rgba(2,12,8,0.85)]">
          {/* Minimal Midnight Emerald Agricultural Field & Sprout SVG */}
          <div className="mx-auto w-28 h-24 mb-5 flex items-center justify-center" aria-hidden="true">
            <svg viewBox="0 0 140 112" className="w-full h-full" fill="none">
              <rect
                x="6"
                y="6"
                width="128"
                height="100"
                rx="20"
                fill="#0E3B2E"
                stroke="#5EBE97"
                strokeOpacity="0.28"
                strokeWidth="1.5"
              />
              {/* Rolling field contours */}
              <path
                d="M14 82 C42 68, 86 72, 126 84 L126 94 C126 98, 122 100, 118 100 L22 100 C18 100, 14 98, 14 94 Z"
                fill="#174D38"
              />
              <path
                d="M14 88 C50 78, 92 80, 126 90"
                stroke="#5EBE97"
                strokeOpacity="0.35"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              {/* Minimalist geometric sprout */}
              <path
                d="M70 76 V42"
                stroke="#5EBE97"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M70 50 C54 49, 44 38, 46 24 C60 24, 70 34, 70 50 Z"
                fill="#2E7D5B"
                stroke="#5EBE97"
                strokeWidth="1.5"
              />
              <path
                d="M70 44 C85 43, 95 33, 94 20 C80 20, 70 30, 70 44 Z"
                fill="#5EBE97"
              />
              <circle cx="98" cy="64" r="2.5" fill="#D6F7E8" fillOpacity="0.65" />
              <circle cx="38" cy="58" r="2" fill="#5EBE97" fillOpacity="0.55" />
            </svg>
          </div>

          <p className="font-mono text-sm font-semibold uppercase tracking-widest text-[#5EBE97]">
            Error 404
          </p>
          <h1 className="mt-2 font-display text-5xl sm:text-6xl font-bold tracking-tight text-[#5EBE97] tabular-nums">
            404
          </h1>
          <h2 className="mt-3 font-display text-xl sm:text-2xl font-bold text-[#D6F7E8]">
            Looks like this field doesn&apos;t exist.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#A6D2C1] leading-relaxed max-w-md mx-auto">
            Sorry, the page you&apos;re looking for could not be found. Let&apos;s get you back to
            growing.
          </p>

          <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <PrimaryButton size="lg" onClick={() => onNavigate('landing')}>
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Home</span>
            </PrimaryButton>
            {isAuthenticated && (
              <SecondaryButton size="lg" onClick={() => onNavigate('dashboard')}>
                <LayoutDashboard className="w-4 h-4 text-[#5EBE97]" aria-hidden="true" />
                <span>Go to Dashboard</span>
              </SecondaryButton>
            )}
          </div>
        </div>
      </main>

      <Footer onNavigate={onNavigate} />
    </div>
  );
};
