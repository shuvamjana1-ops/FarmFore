import React, { useState } from 'react';
import { ArrowLeft, Info, Loader2 } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { LanguageSelector } from '../../components/LanguageSelector';
import { DashboardCard, PrimaryButton, SecondaryButton } from '../../components/ui';
import { useI18n } from '../../hooks/useI18n';
import { apiClient } from '../../services/apiClient';
import type { AuthSession } from '../../types';

interface AuthPageProps {
  onAuthenticated: (session: AuthSession) => void;
  onBack: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onAuthenticated, onBack }) => {
  const { t, language } = useI18n();
  const [mode, setMode] = useState<'signin' | 'signup'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password || (mode === 'signup' && !name.trim())) {
      setError(t.auth.errorRequired);
      return;
    }
    if (password.length < 6) {
      setError(t.auth.errorPasswordLength);
      return;
    }

    setLoading(true);
    try {
      const session =
        mode === 'signup'
          ? await apiClient.signUp({
              name: name.trim(),
              email: email.trim(),
              password,
              preferredLanguage: language,
            })
          : await apiClient.login({
              email: email.trim(),
              password,
            });
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errorRequired);
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setDemoLoading(true);
    try {
      const session = await apiClient.startDemoSession();
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start demo mode.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen me-canvas flex flex-col">
      <header className="sticky top-0 z-30 me-glass-nav border-b border-[#5EBE97]/16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label={t.auth.backToHome}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-[#174D38]/80 border border-[#5EBE97]/20 text-[#D6F7E8] hover:border-[#5EBE97]/60 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <BrandLogo size="sm" onClick={onBack} />
          </div>
          <LanguageSelector compact />
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Primary Auth Card */}
          <DashboardCard className="lg:col-span-7 p-6 sm:p-8">
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="inline-flex p-1 rounded-xl bg-[#071D16]/75 border border-[#5EBE97]/20 mb-6"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                  mode === 'signup'
                    ? 'bg-[#2E7D5B] text-[#FFFFFF] shadow-sm'
                    : 'text-[#A6D2C1] hover:text-[#D6F7E8]'
                }`}
              >
                {t.auth.tabSignUp}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                onClick={() => {
                  setMode('signin');
                  setError(null);
                }}
                className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                  mode === 'signin'
                    ? 'bg-[#2E7D5B] text-[#FFFFFF] shadow-sm'
                    : 'text-[#A6D2C1] hover:text-[#D6F7E8]'
                }`}
              >
                {t.auth.tabSignIn}
              </button>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#D6F7E8]">
              {mode === 'signup' ? t.auth.titleSignUp : t.auth.titleSignIn}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#A6D2C1]">{t.auth.subtitle}</p>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-[#F87171]/40 bg-[#EF4444]/15 px-4 py-3 text-sm font-medium text-[#FECACA]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-sm font-semibold text-[#D6F7E8] mb-1.5"
                  >
                    {t.auth.fullNameLabel}
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.auth.fullNamePlaceholder}
                    className="w-full min-h-[46px] rounded-xl me-input px-3.5 py-2.5 text-base"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-sm font-semibold text-[#D6F7E8] mb-1.5"
                >
                  {t.auth.emailLabel}
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.auth.emailPlaceholder}
                  className="w-full min-h-[46px] rounded-xl me-input px-3.5 py-2.5 text-base"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-sm font-semibold text-[#D6F7E8] mb-1.5"
                >
                  {t.auth.passwordLabel}
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.auth.passwordPlaceholder}
                  className="w-full min-h-[46px] rounded-xl me-input px-3.5 py-2.5 text-base"
                />
              </div>

              <PrimaryButton type="submit" size="lg" fullWidth disabled={loading} className="mt-2">
                {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>{mode === 'signup' ? t.auth.submitSignUp : t.auth.submitSignIn}</span>
              </PrimaryButton>
            </form>
          </DashboardCard>

          {/* Clearly Marked Demo Mode Panel */}
          <aside className="lg:col-span-5 rounded-2xl bg-[#0E3B2E] border border-[#FBBF24]/35 p-6 sm:p-7 shadow-[0_16px_38px_-14px_rgba(2,12,8,0.65)]">
            <div className="inline-flex items-center gap-1.5 rounded-md border border-[#FBBF24]/35 bg-[#F59E0B]/15 px-2.5 py-1 text-xs font-semibold text-[#FDE68A]">
              <Info className="w-3.5 h-3.5 shrink-0 text-[#FBBF24]" aria-hidden="true" />
              <span>{t.demoDataLabel}</span>
            </div>
            <h2 className="mt-3 font-display text-xl font-bold text-[#D6F7E8]">
              {t.auth.demoBannerTitle}
            </h2>
            <p className="mt-2 text-sm text-[#A6D2C1] leading-relaxed">
              {t.auth.demoBannerDesc}
            </p>

            <dl className="mt-5 pt-4 border-t border-[#5EBE97]/18 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[#82B3A0]">{t.onboarding.nameLabel}</dt>
                <dd className="font-medium text-[#D6F7E8]">Ramesh Mondal</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#82B3A0]">{t.onboarding.cropLabel}</dt>
                <dd className="font-medium text-[#5EBE97]">Tomato · 2.0 acres</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#82B3A0]">{t.onboarding.districtLabel}</dt>
                <dd className="font-medium text-[#D6F7E8]">Kalna, Purba Bardhaman</dd>
              </div>
            </dl>

            <SecondaryButton
              size="lg"
              fullWidth
              onClick={handleDemo}
              disabled={demoLoading}
              className="mt-6 border-[#5EBE97]/40 hover:bg-[#5EBE97] hover:text-[#071D16]"
            >
              {demoLoading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{t.auth.demoButton}</span>
            </SecondaryButton>
          </aside>
        </div>
      </main>
    </div>
  );
};
