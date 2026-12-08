import React from 'react';
import {
  ArrowRight,
  CloudRain,
  Compass,
  Languages,
  MapPin,
  MessageSquareText,
  ShieldCheck,
  Sprout,
  TrendingUp,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { LanguageSelector } from '../components/LanguageSelector';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { SafeImage } from '../components/SafeImage';
import { PrimaryButton, SecondaryButton } from '../components/ui';
import { useI18n } from '../hooks/useI18n';

interface LandingPageProps {
  onStartAuth: () => void;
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
  onStartAuth,
  onStartDemo,
  demoLoading,
}) => {
  const { t, language } = useI18n();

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
    <div className="min-h-screen me-canvas text-[#D6F7E8]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 me-glass-nav border-b border-[#5EBE97]/16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <BrandLogo />

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A6D2C1]"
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

          <div className="shrink-0">
            <PrimaryButton size="sm" onClick={onStartAuth}>
              {primaryCtaLabel}
            </PrimaryButton>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-semibold text-[#5EBE97] tracking-wide mb-4">
                FarmFore · Moving Farming Forward
              </p>
              <h1
                className="font-display font-bold tracking-tight text-[#D6F7E8] leading-[1.06]"
                style={{
                  fontSize: 'clamp(2.35rem, 4.4vw, 3.85rem)',
                  textWrap: 'balance',
                }}
              >
                {heroHeadline}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#A6D2C1] leading-relaxed max-w-xl">
                {heroSubtitle}
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                <PrimaryButton size="lg" onClick={onStartAuth}>
                  <span>{primaryCtaLabel}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </PrimaryButton>
                <a
                  href="#features"
                  className="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 py-3 rounded-xl font-medium whitespace-nowrap shrink-0 transition-all duration-150 bg-[#174D38]/85 text-[#D6F7E8] hover:bg-[#2E7D5B]/55 hover:border-[#5EBE97]/60 border border-[#5EBE97]/24 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97]"
                >
                  <span>{exploreLabel}</span>
                </a>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#82B3A0]">
                <button
                  type="button"
                  onClick={onStartDemo}
                  disabled={demoLoading}
                  className="font-semibold text-[#5EBE97] hover:text-[#D6F7E8] underline underline-offset-4 transition-colors cursor-pointer"
                >
                  {t.landing.secondaryCta}
                </button>
                <span aria-hidden="true">·</span>
                <span>English · বাংলা · हिन्दी + 9 Indian languages</span>
              </div>
            </div>

            {/* Hero Field Visual + Grounded Weather Insight Preview */}
            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] sm:min-h-[400px] rounded-2xl overflow-hidden border border-[#5EBE97]/26 bg-[#0E3B2E] shadow-[0_24px_56px_-18px_rgba(2,12,8,0.85)]">
                <SafeImage
                  src="/src/assets/images/hero_smallholder_farm_1796745525972.jpg"
                  alt="Smallholder vegetable and rice farm in golden morning light with neat irrigation channels"
                  fallbackLabel="FarmFore Smallholder Farm View"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#071D16]/92 via-[#071D16]/25 to-transparent" />

                {/* Floating Weather Insight Preview Card */}
                <div className="absolute bottom-4 left-4 right-4 sm:left-5 sm:right-5 rounded-xl me-glass-panel p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5EBE97]">
                        Weather Insight Preview · Sample
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-[#D6F7E8] truncate">
                        Purba Bardhaman, West Bengal · Tomato (2.0 acres)
                      </p>
                    </div>
                    <span className="font-display text-2xl font-bold text-[#5EBE97] tabular-nums shrink-0">
                      29°C
                    </span>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-[#5EBE97]/18 flex flex-wrap items-center justify-between gap-2 text-xs text-[#A6D2C1]">
                    <span className="inline-flex items-center gap-1.5 text-[#FDE68A] font-medium">
                      <CloudRain className="w-3.5 h-3.5 text-[#FBBF24]" aria-hidden="true" />
                      <span>65% rain chance tomorrow — clear field drainage</span>
                    </span>
                    <span className="text-[#5EBE97] font-mono tabular-nums">
                      ₹2,450 / quintal
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Grounded 3-Metric Strip */}
          <div className="mt-12 pt-8 border-t border-[#5EBE97]/16 grid grid-cols-1 sm:grid-cols-3 gap-6">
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
        </section>

        {/* Our Mission & How FarmFore Works */}
        <section id="how-it-works" className="py-16 lg:py-20 border-t border-[#5EBE97]/16 bg-[#0E3B2E]/55">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5EBE97]">
                  Our Mission
                </p>
                <h2
                  className="mt-2 font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#D6F7E8]"
                  style={{ textWrap: 'balance' }}
                >
                  Built for India’s 1–3 acre smallholder farmers
                </h2>
                <p className="mt-4 text-base text-[#A6D2C1] leading-relaxed">
                  Unseasonal rain, sudden price drops at local mandis, and complex technical advisories cost small farmers their season’s income. FarmFore turns district weather, mandi prices, and crop context into clear, calm daily decisions.
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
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
        <section id="features" className="py-16 lg:py-20 border-t border-[#5EBE97]/16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5EBE97]">
                Core Intelligence
              </p>
              <h2
                className="mt-2 font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#D6F7E8]"
                style={{ textWrap: 'balance' }}
              >
                {t.landing.featureSectionTitle}
              </h2>
              <p className="mt-3 text-base text-[#A6D2C1] leading-relaxed">
                {t.landing.featureSectionSubtitle}
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* 01 Weather Intelligence */}
              <article className="lg:col-span-7 rounded-2xl me-card overflow-hidden flex flex-col">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0E3B2E]">
                  <SafeImage
                    src="/src/assets/images/feature_weather_field_1796745527021.jpg"
                    alt="Monsoon clouds approaching sunlit green rice and vegetable fields with clear drainage furrows"
                    fallbackLabel={t.landing.features.weatherTitle}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#174D38]/80 via-transparent to-transparent" />
                </div>
                <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#5EBE97]">
                      <CloudRain className="w-4 h-4" aria-hidden="true" />
                      <span>01 · Weather Intelligence</span>
                    </div>
                    <h3 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#D6F7E8]">
                      {t.landing.features.weatherTitle}
                    </h3>
                    <p className="mt-2.5 text-sm sm:text-base text-[#A6D2C1] leading-relaxed">
                      {t.landing.features.weatherDesc}
                    </p>
                  </div>
                </div>
              </article>

              {/* 02 Smart Market Insights */}
              <article className="lg:col-span-5 rounded-2xl me-card overflow-hidden flex flex-col">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0E3B2E]">
                  <SafeImage
                    src="/src/assets/images/feature_local_mandi_1796745528199.jpg"
                    alt="Freshly harvested tomatoes, potatoes, and onions in woven baskets at a rural mandi"
                    fallbackLabel={t.landing.features.sellingTitle}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#174D38]/80 via-transparent to-transparent" />
                </div>
                <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#5EBE97]">
                      <TrendingUp className="w-4 h-4" aria-hidden="true" />
                      <span>02 · Smart Market Insights</span>
                    </div>
                    <h3 className="mt-2 font-display text-xl sm:text-2xl font-bold text-[#D6F7E8]">
                      {t.landing.features.sellingTitle}
                    </h3>
                    <p className="mt-2.5 text-sm sm:text-base text-[#A6D2C1] leading-relaxed">
                      {t.landing.features.sellingDesc}
                    </p>
                  </div>
                </div>
              </article>

              {/* 03 AI Farming Assistant */}
              <article className="lg:col-span-12 rounded-2xl me-card-deep border border-[#5EBE97]/28 p-6 sm:p-8 lg:p-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-6">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#5EBE97]">
                      <MessageSquareText className="w-4 h-4" aria-hidden="true" />
                      <span>03 · AI Farming Assistant</span>
                    </div>
                    <h3 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#D6F7E8]">
                      {t.landing.features.aiTitle}
                    </h3>
                    <p className="mt-3 text-base text-[#A6D2C1] leading-relaxed">
                      {t.landing.features.aiDesc}
                    </p>
                  </div>
                  <div className="lg:col-span-6 space-y-3 border-t lg:border-t-0 lg:border-l border-[#5EBE97]/20 pt-6 lg:pt-0 lg:pl-8">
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
        <section id="regions" className="py-16 lg:py-20 border-t border-[#5EBE97]/16 bg-[#0E3B2E]/55">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#5EBE97]">
                  <Compass className="w-4 h-4" aria-hidden="true" />
                  <span>Supported Indian Regions</span>
                </div>
                <h2
                  className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#D6F7E8]"
                  style={{ textWrap: 'balance' }}
                >
                  Every Indian State, Union Territory, and District
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[#A6D2C1] leading-relaxed">
                  Powered by the official Local Government Directory (LGD) hierarchy, FarmFore automatically updates weather coordinates, nearby mandi markets, and regional crop guidance whenever you change your district.
                </p>
              </div>

              <div className="lg:col-span-7 rounded-2xl me-card p-6 sm:p-7">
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
        <section id="impact" className="py-16 lg:py-20 border-t border-[#5EBE97]/16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5">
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
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5EBE97]">
                  Impact for Small Farmers
                </p>
                <h2
                  className="mt-2 font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#D6F7E8]"
                  style={{ textWrap: 'balance' }}
                >
                  {t.landing.impactTitle}
                </h2>
                <p className="mt-4 text-base sm:text-lg text-[#A6D2C1] leading-relaxed">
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
        <section className="py-16 border-t border-[#5EBE97]/16 bg-[#0E3B2E]/70">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2
              className="font-display text-2xl sm:text-3xl font-bold text-[#D6F7E8]"
              style={{ textWrap: 'balance' }}
            >
              {t.landing.finalCtaTitle}
            </h2>
            <p className="mt-3 text-base text-[#A6D2C1] max-w-xl mx-auto">
              {t.landing.finalCtaDesc}
            </p>
            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <PrimaryButton size="lg" onClick={onStartAuth} className="w-full sm:w-auto">
                <span>{primaryCtaLabel}</span>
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

      <footer className="border-t border-[#5EBE97]/16 bg-[#071D16] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <BrandLogo size="sm" />
            <p className="text-xs text-[#82B3A0] max-w-xl">{t.landing.footerNote}</p>
          </div>
          <div className="flex items-center gap-3">
            <PWAInstallButton />
          </div>
        </div>
      </footer>
    </div>
  );
};
