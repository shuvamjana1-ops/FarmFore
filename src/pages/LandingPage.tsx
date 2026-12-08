import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CloudRain,
  Compass,
  Languages,
  MapPin,
  Menu,
  MessageSquareText,
  ShieldCheck,
  Sprout,
  TrendingUp,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { LanguageSelector } from '../components/LanguageSelector';
import { Footer } from '../components/navigation/Footer';
import { SafeImage } from '../components/SafeImage';
import { PrimaryButton, SecondaryButton } from '../components/ui';
import { useI18n } from '../hooks/useI18n';
import type { AppRoute } from '../types';

interface LandingPageProps {
  isAuthenticated?: boolean;
  onNavigate: (route: AppRoute, hash?: string) => void;
  onStartDemo: () => void;
  demoLoading: boolean;
}

const FEATURED_REGIONS = [
  'West Bengal',
  'Punjab',
  'Maharashtra',
  'Uttar Pradesh',
  'Madhya Pradesh',
  'Gujarat',
  'Tamil Nadu',
  'Karnataka',
  'Andhra Pradesh',
  'Telangana',
  'Odisha',
  'Bihar',
  'Rajasthan',
  'Assam',
  'Kerala',
  'Haryana',
];

export const LandingPage: React.FC<LandingPageProps> = ({
  isAuthenticated = false,
  onNavigate,
  onStartDemo,
  demoLoading,
}) => {
  const { t, language } = useI18n();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handlePrimaryAction = () => {
    onNavigate(isAuthenticated ? 'dashboard' : 'register');
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  const heroHeadline =
    language === 'en' ? 'Growing Today, Securing Tomorrow.' : t.landing.headline;
  const heroSubtitle =
    language === 'en'
      ? 'AI-powered farming intelligence that helps farmers protect their crops, understand weather risks, and make smarter selling decisions.'
      : t.landing.subheadline;
  const primaryCtaLabel =
    language === 'en' ? 'Start Farming Smarter' : t.landing.primaryCta;
  const exploreLabel = language === 'en' ? 'Explore Features' : t.nav.features;

  return (
    <div className="min-h-screen w-full me-canvas text-[#D6F7E8]">
      {/* Strict 3-Zone Top Bar Contract + Accessible Mobile/Tablet Drawer */}
      <header className="sticky top-0 z-30 w-full me-glass-nav border-b border-[#5EBE97]/16">
        <div className="me-container h-16 flex items-center justify-between gap-3 lg:gap-8">
          <BrandLogo size="sm" onClick={() => onNavigate('landing')} />

          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#A6D2C1]"
          >
            <a
              href="#how-it-works"
              className="hover:text-[#5EBE97] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#features"
              className="hover:text-[#5EBE97] transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.features}
            </a>
            <a
              href="#regions"
              className="hover:text-[#5EBE97] transition-colors whitespace-nowrap shrink-0"
            >
              Regions
            </a>
            <a
              href="#impact"
              className="hover:text-[#5EBE97] transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.impact}
            </a>
            <button
              type="button"
              onClick={onStartDemo}
              disabled={demoLoading}
              className="hover:text-[#5EBE97] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.demo}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {!isAuthenticated && (
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="hidden lg:inline-flex min-h-[2.5rem] items-center px-3 text-sm font-medium text-[#A6D2C1] hover:text-[#5EBE97] transition-colors whitespace-nowrap"
              >
                Sign In
              </button>
            )}
            <div className="hidden sm:block">
              <PrimaryButton size="sm" onClick={handlePrimaryAction}>
                {isAuthenticated ? 'Go to Dashboard' : primaryCtaLabel}
              </PrimaryButton>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="landing-mobile-menu"
              className="lg:hidden me-touch-target inline-flex items-center justify-center rounded-xl bg-[#174D38] border border-[#5EBE97]/28 text-[#D6F7E8] hover:border-[#5EBE97]/65 transition-colors"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5 text-[#5EBE97]" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5 text-[#5EBE97]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Fixed Full-Viewport Mobile & Tablet Navigation Drawer (< 1024px) */}
      {mobileMenuOpen && (
        <div
          id="landing-mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          className="lg:hidden fixed inset-0 z-50 flex flex-col"
        >
          <div
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 bg-[#071D16]/80 backdrop-blur-xs"
          />
          <div className="relative z-10 w-full bg-[#0E3B2E] border-b border-[#5EBE97]/24 shadow-2xl max-h-screen overflow-y-auto">
            <div className="me-container h-16 flex items-center justify-between border-b border-[#5EBE97]/16">
              <BrandLogo
                size="sm"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('landing');
                }}
              />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="me-touch-target inline-flex items-center justify-center rounded-xl bg-[#174D38] border border-[#5EBE97]/28 text-[#D6F7E8] hover:border-[#5EBE97]/65 transition-colors"
              >
                <X className="w-5 h-5 text-[#5EBE97]" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Mobile menu" className="me-container py-4 flex flex-col gap-1">
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[2.75rem] px-3 py-2.5 rounded-xl text-sm font-medium text-[#D6F7E8] hover:bg-[#174D38] flex items-center"
              >
                How It Works
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[2.75rem] px-3 py-2.5 rounded-xl text-sm font-medium text-[#D6F7E8] hover:bg-[#174D38] flex items-center"
              >
                {t.nav.features}
              </a>
              <a
                href="#regions"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[2.75rem] px-3 py-2.5 rounded-xl text-sm font-medium text-[#D6F7E8] hover:bg-[#174D38] flex items-center"
              >
                Regions
              </a>
              <a
                href="#impact"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[2.75rem] px-3 py-2.5 rounded-xl text-sm font-medium text-[#D6F7E8] hover:bg-[#174D38] flex items-center"
              >
                {t.nav.impact}
              </a>
              {!isAuthenticated && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigate('login');
                  }}
                  className="min-h-[2.75rem] px-3 py-2.5 rounded-xl text-left text-sm font-medium text-[#D6F7E8] hover:bg-[#174D38] flex items-center"
                >
                  Sign In
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onStartDemo();
                }}
                disabled={demoLoading}
                className="min-h-[2.75rem] px-3 py-2.5 rounded-xl text-left text-sm font-semibold text-[#5EBE97] hover:bg-[#174D38] flex items-center"
              >
                {t.nav.demo}
              </button>

              <div className="mt-3 pt-3 border-t border-[#5EBE97]/16 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <LanguageSelector />
                <PrimaryButton
                  size="md"
                  fullWidth
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handlePrimaryAction();
                  }}
                  className="sm:hidden"
                >
                  <span>{isAuthenticated ? 'Go to Dashboard' : primaryCtaLabel}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </PrimaryButton>
              </div>
            </nav>
          </div>
        </div>
      )}

      <main>
        {/* Hero Section */}
        <section className="me-section-full pt-8 sm:pt-12 lg:pt-16 pb-12 lg:pb-20">
          <div className="me-container">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center min-w-0">
                <p className="text-sm font-semibold text-[#5EBE97] tracking-wide mb-3 sm:mb-4">
                  FarmFore · Moving Farming Forward
                </p>
                <h1 className="font-display font-bold tracking-tight text-[#D6F7E8] me-title-hero">
                  {heroHeadline}
                </h1>
                <p className="mt-4 sm:mt-5 text-[length:var(--text-body-lg)] text-[#A6D2C1] leading-relaxed max-w-xl">
                  {heroSubtitle}
                </p>

                <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <PrimaryButton size="lg" onClick={handlePrimaryAction}>
                    <span>{isAuthenticated ? 'Go to Dashboard' : primaryCtaLabel}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </PrimaryButton>
                  <a
                    href="#features"
                    className="me-btn-lg inline-flex items-center justify-center gap-2 rounded-xl font-medium whitespace-nowrap shrink-0 transition-all duration-150 bg-[#174D38]/85 text-[#D6F7E8] hover:bg-[#2E7D5B]/55 hover:border-[#5EBE97]/60 border border-[#5EBE97]/24 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97]"
                  >
                    <span>{exploreLabel}</span>
                  </a>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-[#82B3A0]">
                  <button
                    type="button"
                    onClick={onStartDemo}
                    disabled={demoLoading}
                    className="min-h-[2.75rem] inline-flex items-center font-semibold text-[#5EBE97] hover:text-[#D6F7E8] underline underline-offset-4 transition-colors cursor-pointer"
                  >
                    {t.landing.secondaryCta}
                  </button>
                  <span aria-hidden="true">·</span>
                  <span>English · বাংলা · हिन्दी + 9 Indian languages</span>
                </div>
              </div>

              {/* Hero Field Visual + Grounded Weather Insight Preview */}
              <div className="lg:col-span-6 min-w-0">
                <div className="relative h-full rounded-2xl overflow-hidden border border-[#5EBE97]/26 bg-[#0E3B2E] shadow-[0_24px_56px_-18px_rgba(2,12,8,0.85)] flex flex-col">
                  <div className="relative aspect-[16/10] sm:aspect-auto sm:flex-1 sm:min-h-[24rem] w-full overflow-hidden">
                    <SafeImage
                      priority
                      src="/src/assets/images/hero_smallholder_farm_1796745525972.jpg"
                      alt="Smallholder vegetable and rice farm in golden morning light with neat irrigation channels"
                      fallbackLabel="FarmFore Smallholder Farm View"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#071D16]/90 via-[#071D16]/20 to-transparent" />
                  </div>

                  {/* Weather Insight Preview Card: stacked cleanly below photo on <640px, glass overlay on >=640px */}
                  <div className="sm:absolute sm:bottom-4 sm:left-4 sm:right-4 rounded-none sm:rounded-xl bg-[#0E3B2E] sm:me-glass-panel border-t sm:border border-[#5EBE97]/24 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[0.6875rem] font-semibold uppercase tracking-wider text-[#5EBE97]">
                            Weather Insight Preview
                          </p>
                          <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[0.625rem] font-mono font-semibold uppercase tracking-wide border border-[#FBBF24]/40 bg-[#F59E0B]/15 text-[#FDE68A]">
                            DEMO DATA
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-[#D6F7E8] break-words">
                          Purba Bardhaman, West Bengal · Tomato (2.0 acres)
                        </p>
                      </div>
                      <span className="font-display text-2xl font-bold text-[#5EBE97] tabular-nums shrink-0">
                        29°C
                      </span>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-[#5EBE97]/18 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A6D2C1]">
                      <span className="inline-flex items-center gap-1.5 text-[#FDE68A] font-medium">
                        <CloudRain className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" aria-hidden="true" />
                        <span>65% rain chance tomorrow — clear field drainage</span>
                      </span>
                      <span className="text-[#5EBE97] font-mono tabular-nums whitespace-nowrap">
                        ₹2,450 / quintal
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Grounded 3-Metric Strip */}
            <div className="mt-10 sm:mt-12 pt-8 border-t border-[#5EBE97]/16 grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#5EBE97] tabular-nums">
                  28 States &amp; 8 UTs
                </p>
                <p className="mt-1 text-sm text-[#A6D2C1]">
                  Official Government of India LGD coverage across 790 districts
                </p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#5EBE97] tabular-nums">
                  5-Day Forecast
                </p>
                <p className="mt-1 text-sm text-[#A6D2C1]">
                  District-level Open-Meteo weather and crop risk protection
                </p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#5EBE97] tabular-nums">
                  12 Languages
                </p>
                <p className="mt-1 text-sm text-[#A6D2C1]">
                  Plain-language AI crop advice for 1–3 acre smallholder farmers
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Our Mission & How FarmFore Works */}
        <section
          id="how-it-works"
          className="me-section-full border-t border-[#5EBE97]/16 bg-[#0E3B2E]/55"
        >
          <div className="me-container">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              <div className="lg:col-span-5 min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5EBE97]">
                  Our Mission
                </p>
                <h2 className="mt-2 font-display font-bold tracking-tight text-[#D6F7E8] me-title-h2">
                  Built for India’s 1–3 acre smallholder farmers
                </h2>
                <p className="mt-4 text-base text-[#A6D2C1] leading-relaxed">
                  Unseasonal rain, sudden price drops at local mandis, and complex technical advisories cost small farmers their season’s income. FarmFore turns district weather, mandi prices, and crop context into clear, calm daily decisions.
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4 min-w-0">
                <article className="rounded-2xl me-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#5EBE97]">01</span>
                    <MapPin className="w-4 h-4 text-[#5EBE97]" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 font-display text-lg font-semibold text-[#D6F7E8]">
                    Select District &amp; Crop
                  </h3>
                  <p className="mt-2 text-sm text-[#A6D2C1] leading-relaxed">
                    Choose your Indian State, District, subdistrict, village, and active crop in under a minute.
                  </p>
                </article>

                <article className="rounded-2xl me-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#5EBE97]">02</span>
                    <ShieldCheck className="w-4 h-4 text-[#5EBE97]" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 font-display text-lg font-semibold text-[#D6F7E8]">
                    Check Weather &amp; Risk
                  </h3>
                  <p className="mt-2 text-sm text-[#A6D2C1] leading-relaxed">
                    See 5-day rainfall, temperature, and crop-specific alerts before spraying, irrigating, or harvesting.
                  </p>
                </article>

                <article className="rounded-2xl me-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#5EBE97]">03</span>
                    <Sprout className="w-4 h-4 text-[#5EBE97]" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 font-display text-lg font-semibold text-[#D6F7E8]">
                    Time Mandi Sales &amp; Ask AI
                  </h3>
                  <p className="mt-2 text-sm text-[#A6D2C1] leading-relaxed">
                    Compare observed mandi rates across nearby districts and ask questions in your preferred Indian language.
                  </p>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities — Asymmetric Bento Hierarchy */}
        <section id="features" className="me-section-full border-t border-[#5EBE97]/16">
          <div className="me-container">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5EBE97]">
                Core Intelligence
              </p>
              <h2 className="mt-2 font-display font-bold tracking-tight text-[#D6F7E8] me-title-h2">
                {t.landing.featureSectionTitle}
              </h2>
              <p className="mt-3 text-base text-[#A6D2C1] leading-relaxed">
                {t.landing.featureSectionSubtitle}
              </p>
            </div>

            <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* 01 Weather Intelligence */}
              <article className="md:col-span-7 rounded-2xl me-card overflow-hidden flex flex-col">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0E3B2E]">
                  <SafeImage
                    src="/src/assets/images/feature_weather_field_1796745527021.jpg"
                    alt="Monsoon clouds approaching sunlit green rice and vegetable fields with clear drainage furrows"
                    fallbackLabel={t.landing.features.weatherTitle}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#174D38]/80 via-transparent to-transparent" />
                </div>
                <div className="me-card-pad flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#5EBE97]">
                      <CloudRain className="w-4 h-4" aria-hidden="true" />
                      <span>01 · Weather Intelligence</span>
                    </div>
                    <h3 className="mt-2 font-display font-bold text-[#D6F7E8] me-title-h3">
                      {t.landing.features.weatherTitle}
                    </h3>
                    <p className="mt-2.5 text-sm sm:text-base text-[#A6D2C1] leading-relaxed">
                      {t.landing.features.weatherDesc}
                    </p>
                  </div>
                </div>
              </article>

              {/* 02 Smart Market Insights */}
              <article className="md:col-span-5 rounded-2xl me-card overflow-hidden flex flex-col">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0E3B2E]">
                  <SafeImage
                    src="/src/assets/images/feature_local_mandi_1796745528199.jpg"
                    alt="Freshly harvested tomatoes, potatoes, and onions in woven baskets at a rural mandi"
                    fallbackLabel={t.landing.features.sellingTitle}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#174D38]/80 via-transparent to-transparent" />
                </div>
                <div className="me-card-pad flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#5EBE97]">
                      <TrendingUp className="w-4 h-4" aria-hidden="true" />
                      <span>02 · Smart Market Insights</span>
                    </div>
                    <h3 className="mt-2 font-display font-bold text-[#D6F7E8] me-title-h3">
                      {t.landing.features.sellingTitle}
                    </h3>
                    <p className="mt-2.5 text-sm sm:text-base text-[#A6D2C1] leading-relaxed">
                      {t.landing.features.sellingDesc}
                    </p>
                  </div>
                </div>
              </article>

              {/* 03 AI Farming Assistant */}
              <article className="md:col-span-12 rounded-2xl me-card-deep border border-[#5EBE97]/28 p-5 sm:p-8 lg:p-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
                  <div className="lg:col-span-6 min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#5EBE97]">
                      <MessageSquareText className="w-4 h-4" aria-hidden="true" />
                      <span>03 · AI Farming Assistant</span>
                    </div>
                    <h3 className="mt-2 font-display font-bold text-[#D6F7E8] me-title-h2">
                      {t.landing.features.aiTitle}
                    </h3>
                    <p className="mt-3 text-base text-[#A6D2C1] leading-relaxed">
                      {t.landing.features.aiDesc}
                    </p>
                  </div>
                  <div className="lg:col-span-6 space-y-3 border-t lg:border-t-0 lg:border-l border-[#5EBE97]/20 pt-5 lg:pt-0 lg:pl-8 min-w-0">
                    <p className="text-xs font-semibold text-[#5EBE97]">
                      English · বাংলা · हिन्दी · मराठी · தமிழ் · తెలుగు &amp; more
                    </p>
                    <p className="text-sm sm:text-base text-[#D6F7E8] leading-relaxed">
                      “Heavy rain is forecast tomorrow. Clear your tomato field drainage channels today and wait before spraying.”
                    </p>
                    <p className="text-sm text-[#A6D2C1] leading-relaxed">
                      “আগামীকাল ভারী বৃষ্টির সম্ভাবনা আছে। আজই টমেটো ক্ষেতের জল নিকাশি নালা পরিষ্কার করুন।”
                    </p>
                    <p className="text-sm text-[#A6D2C1] leading-relaxed">
                      “कल भारी बारिश का अनुमान है। आज अपने टमाटर खेत की नालियां साफ कर लें।”
                    </p>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Supported Indian Regions */}
        <section
          id="regions"
          className="me-section-full border-t border-[#5EBE97]/16 bg-[#0E3B2E]/55"
        >
          <div className="me-container">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 min-w-0">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#5EBE97]">
                  <Compass className="w-4 h-4" aria-hidden="true" />
                  <span>Supported Indian Regions</span>
                </div>
                <h2 className="mt-2 font-display font-bold text-[#D6F7E8] me-title-h2">
                  Every Indian State, Union Territory, and District
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[#A6D2C1] leading-relaxed">
                  Powered by the official Local Government Directory (LGD) hierarchy, FarmFore automatically updates weather coordinates, nearby mandi markets, and regional crop guidance whenever you change your district.
                </p>
              </div>

              <div className="lg:col-span-7 rounded-2xl me-card me-card-pad min-w-0">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-[#5EBE97]/16">
                  <div>
                    <p className="font-display text-2xl font-bold text-[#5EBE97] tabular-nums">28</p>
                    <p className="text-xs text-[#A6D2C1] mt-0.5">States</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl font-bold text-[#5EBE97] tabular-nums">8</p>
                    <p className="text-xs text-[#A6D2C1] mt-0.5">Union Territories</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl font-bold text-[#5EBE97] tabular-nums">790</p>
                    <p className="text-xs text-[#A6D2C1] mt-0.5">Districts</p>
                  </div>
                  <div>
                    <p className="font-display text-2xl font-bold text-[#5EBE97] tabular-nums">7,112</p>
                    <p className="text-xs text-[#A6D2C1] mt-0.5">Subdistricts</p>
                  </div>
                </div>
                <p className="mt-5 text-sm text-[#D6F7E8] leading-relaxed">
                  {FEATURED_REGIONS.join(' · ')} · and all remaining Indian states &amp; UTs.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Impact for Small Farmers & Language Support */}
        <section id="impact" className="me-section-full border-t border-[#5EBE97]/16">
          <div className="me-container">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              <div className="lg:col-span-5 min-w-0">
                <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-[#5EBE97]/24 bg-[#0E3B2E]">
                  <SafeImage
                    src="/src/assets/images/impact_farmer_smartphone_1796745523329.jpg"
                    alt="Smallholder farmer smiling while checking crop guidance on a smartphone beside tomato rows"
                    fallbackLabel="Smallholder Farmer Impact"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#071D16]/65 via-transparent to-transparent" />
                </div>
              </div>
              <div className="lg:col-span-7 min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5EBE97]">
                  Impact for Small Farmers
                </p>
                <h2 className="mt-2 font-display font-bold tracking-tight text-[#D6F7E8] me-title-h2">
                  {t.landing.impactTitle}
                </h2>
                <p className="mt-4 text-[length:var(--text-body-lg)] text-[#A6D2C1] leading-relaxed">
                  {t.landing.impactSubtitle}
                </p>

                <div
                  id="languages"
                  className="mt-8 pt-6 border-t border-[#5EBE97]/18 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#D6F7E8]">
                      <Languages className="w-4 h-4 text-[#5EBE97]" aria-hidden="true" />
                      <span>{t.landing.languagesSectionTitle}</span>
                    </div>
                    <p className="mt-1 text-sm text-[#A6D2C1]">{t.landing.languagesSectionDesc}</p>
                  </div>
                  <LanguageSelector />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA Section */}
        <section className="me-section-full border-t border-[#5EBE97]/16 bg-[#0E3B2E]/70">
          <div className="me-container-narrow text-center">
            <h2 className="font-display font-bold text-[#D6F7E8] me-title-h2">
              {t.landing.finalCtaTitle}
            </h2>
            <p className="mt-3 text-base text-[#A6D2C1] max-w-xl mx-auto">
              {t.landing.finalCtaDesc}
            </p>
            <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5">
              <PrimaryButton size="lg" onClick={handlePrimaryAction} className="w-full sm:w-auto">
                <span>{isAuthenticated ? 'Go to Dashboard' : primaryCtaLabel}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </PrimaryButton>
              <SecondaryButton
                size="lg"
                onClick={onStartDemo}
                disabled={demoLoading}
                className="w-full sm:w-auto"
              >
                <span>{t.landing.secondaryCta}</span>
              </SecondaryButton>
            </div>
          </div>
        </section>
      </main>

      <Footer onNavigate={onNavigate} />
    </div>
  );
};
