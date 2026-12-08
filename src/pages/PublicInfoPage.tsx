import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CloudSun,
  Compass,
  FileText,
  HelpCircle,
  Mail,
  MessageSquareText,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { Footer } from '../components/navigation/Footer';
import { DashboardCard, PrimaryButton, SecondaryButton } from '../components/ui';
import type { AppRoute } from '../types';

export type PublicPageType =
  | 'weather'
  | 'market'
  | 'assistant'
  | 'about'
  | 'help'
  | 'contact'
  | 'privacy'
  | 'terms';

interface PublicInfoPageProps {
  page: PublicPageType;
  isAuthenticated: boolean;
  demoLoading: boolean;
  onNavigate: (route: AppRoute, hash?: string) => void;
  onStartDemo: () => void;
}

interface PageContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  sections: Array<{ heading: string; body: string; bullets?: string[] }>;
  showActionCta?: boolean;
}

const CONTENT_BY_PAGE: Record<PublicPageType, PageContent> = {
  weather: {
    eyebrow: 'Weather Intelligence',
    title: 'District-level weather and crop risk protection',
    subtitle:
      'Real-time weather monitoring, 5-day rainfall forecasts, and transparent crop-specific risk scoring powered by Open-Meteo across every Indian district.',
    icon: CloudSun,
    showActionCta: true,
    sections: [
      {
        heading: 'Exact Indian District Coordinates',
        body: 'Select any of India’s 28 States, 8 Union Territories, 790 official LGD districts, and 7,112 subdistricts. FarmFore resolves verified coordinates and fetches fresh 5-day temperature, rainfall, humidity, and wind forecasts.',
      },
      {
        heading: 'Transparent Crop Risk Engine',
        body: 'Instead of opaque scores, FarmFore compares local forecasts against crop thresholds for Tomato, Rice, Potato, Wheat, Onion, Mustard, Cotton, Sugarcane, and more—explaining exactly which weather factor triggered an alert.',
      },
      {
        heading: 'Built for Low-Connectivity Rural Areas',
        body: 'Recent forecasts are cached safely on your phone so you can inspect rainfall windows even when mobile signal drops at the field.',
      },
    ],
  },
  market: {
    eyebrow: 'Smart Market Insights',
    title: 'Location-strict mandi prices and selling windows',
    subtitle:
      'Explore local agricultural mandi prices, district market comparisons, and 7-day price trends across India with strict data provenance.',
    icon: TrendingUp,
    showActionCta: true,
    sections: [
      {
        heading: 'District-First Mandi Matching',
        body: 'FarmFore prioritizes mandi records in your selected district and clearly labels nearby district markets whenever your home district has no recent AGMARKNET report.',
      },
      {
        heading: 'Honest Availability & Provenance',
        body: 'Every price card shows whether data comes from live Government of India AGMARKNET feeds, clearly labeled DEMO DATA, or an honest unavailable state—never invented numbers.',
      },
      {
        heading: 'Clear Selling-Window Guidance',
        body: 'Compare minimum, modal, and maximum quintal rates alongside 7-day movement so smallholder farmers can decide whether to sell today or hold briefly.',
      },
    ],
  },
  assistant: {
    eyebrow: 'FarmFore AI Assistant',
    title: 'Plain-language farming advice in 12 Indian languages',
    subtitle:
      'Ask practical crop care, weather protection, and mandi selling questions grounded in your exact farm profile, season, and local conditions.',
    icon: MessageSquareText,
    showActionCta: true,
    sections: [
      {
        heading: 'Grounded in Your Field Context',
        body: 'Every answer incorporates your active Indian state, district, crop, land size, Kharif/Rabi/Zaid season, active weather forecast, and observed mandi rates.',
      },
      {
        heading: 'Multilingual Accessibility',
        body: 'Converse naturally in English, Bengali, Hindi, Marathi, Tamil, Telugu, Kannada, Malayalam, Gujarati, Punjabi, Odia, and Assamese.',
      },
      {
        heading: 'Responsible Agricultural Guidance',
        body: 'Advice stays practical and non-technical while encouraging verification with local Krishi Vigyan Kendra (KVK) officers before applying regulated inputs.',
      },
    ],
  },
  about: {
    eyebrow: 'About FarmFore',
    title: 'Moving smallholder farming forward across India',
    subtitle:
      'FarmFore combines official Indian administrative geography, open meteorological forecasts, mandi price intelligence, and multilingual AI into one calm, reliable platform.',
    icon: Compass,
    showActionCta: true,
    sections: [
      {
        heading: 'Our Purpose',
        body: 'Smallholder farmers cultivating 1–3 acres face the sharpest risk from sudden rainfall, heat waves, and local mandi price swings. FarmFore translates complex weather and market feeds into clear daily actions.',
      },
      {
        heading: 'Official India Coverage',
        body: 'FarmFore uses the Government of India Local Government Directory (LGD) hierarchy covering all 28 States, 8 Union Territories, 790 districts, and 7,112 subdistricts.',
      },
      {
        heading: 'Principles of Transparency',
        body: 'We clearly distinguish live external data from demo previews and never fabricate crop prices or weather readings when an upstream service is unreachable.',
      },
    ],
  },
  help: {
    eyebrow: 'Help Center',
    title: 'Getting the most from FarmFore',
    subtitle:
      'Step-by-step guidance for setting up your farm profile, switching districts, and interpreting alerts.',
    icon: HelpCircle,
    showActionCta: true,
    sections: [
      {
        heading: '1. Setting Up Your Farm Profile',
        body: 'After creating an account or launching Demo Mode, open My Farm Profile to choose your State/UT, District, optional Subdistrict or Village, primary crop, and land size in acres.',
      },
      {
        heading: '2. Understanding Live vs. Demo Data Badges',
        body: 'Live Open-Meteo forecasts and AGMARKNET mandi feeds display a live source label. When exploring without external API keys or during Demo Mode, cards clearly display a DEMO DATA label.',
      },
      {
        heading: '3. Changing Language Anytime',
        body: 'Use the language selector in the header, onboarding profile, or AI Assistant to switch between 12 Indian languages instantly.',
      },
    ],
  },
  contact: {
    eyebrow: 'Contact',
    title: 'Reach the FarmFore team',
    subtitle:
      'Questions about district data coverage, farmer onboarding, or agricultural partnerships? Here is how to reach us.',
    icon: Mail,
    sections: [
      {
        heading: 'Farmer Support & Onboarding',
        body: 'If you need help locating your district, updating crop details, or understanding weather and mandi indicators, start by reviewing our Help Center or launching Demo Mode to explore the workspace.',
      },
      {
        heading: 'Data & Regional Coverage Inquiries',
        body: 'FarmFore aligns administrative boundaries with the Government of India Local Government Directory (lgdirectory.gov.in), weather forecasts with Open-Meteo, and mandi prices with data.gov.in AGMARKNET records.',
      },
      {
        heading: 'Agricultural Extension Verification',
        body: 'For urgent pest outbreaks or soil-specific pesticide dosages, always consult your nearest district Krishi Vigyan Kendra (KVK) or State Agriculture Department helpline (Kisan Call Centre: 1800-180-1551).',
      },
    ],
  },
  privacy: {
    eyebrow: 'Privacy Policy',
    title: 'How FarmFore protects farmer information',
    subtitle:
      'Clear, straightforward practices for account details, farm location coordinates, and offline storage.',
    icon: ShieldCheck,
    sections: [
      {
        heading: 'Information You Provide',
        body: 'When you create a FarmFore account and complete your farm profile, we store your name, email address, preferred language, selected Indian state/district/village, crop name, land size, and optional sowing date solely to personalize your dashboard.',
      },
      {
        heading: 'How Location & Weather Queries Work',
        body: 'District or village coordinates are sent to Open-Meteo to fetch 5-day weather forecasts and used to match nearby Indian mandi records. FarmFore never sells farmer profile data to third-party advertisers.',
      },
      {
        heading: 'Local Browser Caching',
        body: 'Non-sensitive weather and market summaries may be cached locally on your device so you can check recent guidance offline. Signing out clears your active session token.',
      },
    ],
  },
  terms: {
    eyebrow: 'Terms of Service',
    title: 'Terms governing use of FarmFore',
    subtitle:
      'Important information about agricultural decision-support data, external sources, and responsible use.',
    icon: FileText,
    sections: [
      {
        heading: 'Advisory Decision-Support Scope',
        body: 'FarmFore provides weather risk indicators, mandi price summaries, and AI-generated farming tips for informational decision support. Final agronomic, financial, and harvesting decisions remain the responsibility of the farmer.',
      },
      {
        heading: 'Third-Party Data Sources',
        body: 'Weather forecasts rely on Open-Meteo and market prices rely on AGMARKNET / data.gov.in when configured. Availability and update frequency depend on those external providers.',
      },
      {
        heading: 'Demo Mode & Simulated Previews',
        body: 'Demo Mode uses clearly labeled sample profiles and demonstration market data so users can evaluate FarmFore safely before connecting live regional feeds.',
      },
    ],
  },
};

export const PublicInfoPage: React.FC<PublicInfoPageProps> = ({
  page,
  isAuthenticated,
  demoLoading,
  onNavigate,
  onStartDemo,
}) => {
  const content = CONTENT_BY_PAGE[page];
  const Icon = content.icon;

  return (
    <div className="min-h-screen w-full me-canvas text-[#D6F7E8] flex flex-col">
      <header className="sticky top-0 z-30 w-full me-glass-nav border-b border-[#5EBE97]/16">
        <div className="me-container h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'landing')}
              aria-label={isAuthenticated ? 'Back to dashboard' : 'Back to home'}
              className="me-touch-target inline-flex items-center justify-center rounded-xl bg-[#174D38]/80 border border-[#5EBE97]/20 text-[#D6F7E8] hover:border-[#5EBE97]/60 transition-colors shrink-0"
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <BrandLogo size="sm" onClick={() => onNavigate('landing')} />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAuthenticated ? (
              <PrimaryButton size="sm" onClick={() => onNavigate('dashboard')}>
                Dashboard
              </PrimaryButton>
            ) : (
              <>
                <SecondaryButton
                  size="sm"
                  onClick={() => onNavigate('login')}
                  className="hidden sm:inline-flex"
                >
                  Sign In
                </SecondaryButton>
                <PrimaryButton size="sm" onClick={() => onNavigate('register')}>
                  Get Started
                </PrimaryButton>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 me-container-narrow py-10 sm:py-14 space-y-8">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#5EBE97]">
            <Icon className="w-4 h-4" aria-hidden="true" />
            <span>{content.eyebrow}</span>
          </div>
          <h1 className="font-display font-bold tracking-tight text-[#D6F7E8] me-title-h1">
            {content.title}
          </h1>
          <p className="text-[length:var(--text-body-lg)] text-[#A6D2C1] leading-relaxed max-w-2xl">
            {content.subtitle}
          </p>
        </div>

        <div className="space-y-4">
          {content.sections.map((sec) => (
            <DashboardCard key={sec.heading}>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#D6F7E8]">
                {sec.heading}
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#A6D2C1] leading-relaxed">
                {sec.body}
              </p>
            </DashboardCard>
          ))}
        </div>

        {content.showActionCta && (
          <DashboardCard variant="deep" className="border-[#5EBE97]/30">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="font-display text-lg font-bold text-[#D6F7E8]">
                  Ready to explore FarmFore for your district?
                </h2>
                <p className="mt-1 text-sm text-[#A6D2C1]">
                  Sign in with your account or launch our sample West Bengal tomato farm in Demo Mode.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                {isAuthenticated ? (
                  <PrimaryButton size="md" onClick={() => onNavigate('dashboard')}>
                    <span>Open Dashboard</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </PrimaryButton>
                ) : (
                  <>
                    <PrimaryButton size="md" onClick={() => onNavigate('register')}>
                      <span>Create Account</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </PrimaryButton>
                    <SecondaryButton size="md" onClick={onStartDemo} disabled={demoLoading}>
                      <span>Try Demo Mode</span>
                    </SecondaryButton>
                  </>
                )}
              </div>
            </div>
          </DashboardCard>
        )}
      </main>

      <Footer onNavigate={onNavigate} />
    </div>
  );
};
