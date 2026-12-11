import React, { useEffect, useState } from 'react';
import { ArrowLeft, Info, Loader2 } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { LanguageSelector } from '../../components/LanguageSelector';
import { DashboardCard, PrimaryButton, SecondaryButton } from '../../components/ui';
import { mapFriendlyError, useToast } from '../../context/ToastContext';
import { useI18n } from '../../hooks/useI18n';
import { apiClient, ApiError } from '../../services/apiClient';
import type { AuthSession } from '../../types';

interface AuthPageProps {
  initialMode?: 'signin' | 'signup';
  onModeChange?: (mode: 'signin' | 'signup') => void;
  onAuthenticated: (session: AuthSession) => void;
  onBack: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  initialMode = 'signup',
  onModeChange,
  onAuthenticated,
  onBack,
}) => {
  const { t, language } = useI18n();
  const toast = useToast();
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);
  const [confirmationCode, setConfirmationCode] = useState('');
  const [resendingCode, setResendingCode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setConfirmationEmail(null);
    setConfirmationCode('');
    setError(null);
  }, [initialMode]);

  const switchMode = (next: 'signin' | 'signup') => {
    setMode(next);
    setConfirmationEmail(null);
    setConfirmationCode('');
    setError(null);
    onModeChange?.(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (!email.trim() || !password || (mode === 'signup' && !name.trim())) {
      const msg = 'Please complete the required fields.';
      setError(t.auth.errorRequired);
      toast.error(msg);
      return;
    }
    if (password.length < 6) {
      setError(t.auth.errorPasswordLength);
      toast.error(t.auth.errorPasswordLength);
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
      if (mode === 'signup') {
        toast.success('Your FarmFore account has been created successfully.');
      } else {
        toast.success('Signed in to FarmFore.');
      }
      onAuthenticated(session);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CONFIRM_SIGN_UP_REQUIRED') {
        setConfirmationEmail(email.trim().toLowerCase());
        setConfirmationCode('');
        setError(null);
        toast.info('Check your email for the 6-digit verification code.');
        return;
      }
      const friendly = mapFriendlyError(
        err,
        mode === 'signin'
          ? 'Unable to sign in. Please check your details.'
          : 'Unable to create your account. Please check your details.'
      );
      setError(friendly);
      toast.error(friendly);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationEmail || loading) return;
    setError(null);
    const trimmedCode = confirmationCode.trim();
    if (!trimmedCode) {
      setError('Please enter the verification code sent to your email.');
      return;
    }

    setLoading(true);
    try {
      const session = await apiClient.confirmSignUp({
        email: confirmationEmail,
        password,
        code: trimmedCode,
      });
      toast.success('Email verified. Welcome to FarmFore.');
      onAuthenticated(session);
    } catch (err) {
      const friendly = mapFriendlyError(
        err,
        'Verification code is invalid or expired. Please try again.'
      );
      setError(friendly);
      toast.error(friendly);
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!confirmationEmail || resendingCode) return;
    setResendingCode(true);
    setError(null);
    try {
      await apiClient.resendVerificationCode(confirmationEmail);
      toast.success('A new verification code has been sent to your email.');
    } catch (err) {
      const friendly = mapFriendlyError(err, 'Unable to resend verification code right now.');
      setError(friendly);
      toast.error(friendly);
    } finally {
      setResendingCode(false);
    }
  };

  const handleDemo = async () => {
    if (demoLoading) return;
    setError(null);
    setDemoLoading(true);
    try {
      const session = await apiClient.startDemoSession(language);
      toast.info('Demo Mode active — viewing sample West Bengal farm.');
      onAuthenticated(session);
    } catch (err) {
      const friendly = mapFriendlyError(
        err,
        'Unable to connect. Please check your internet connection.'
      );
      setError(friendly);
      toast.error(friendly);
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full me-canvas flex flex-col">
      <header className="sticky top-0 z-30 w-full me-glass-nav border-b border-[#5EBE97]/16">
        <div className="me-container-narrow h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label={t.auth.backToHome}
              className="me-touch-target inline-flex items-center justify-center rounded-xl bg-[#174D38]/80 border border-[#5EBE97]/20 text-[#D6F7E8] hover:border-[#5EBE97]/60 transition-colors shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <BrandLogo size="sm" onClick={onBack} />
          </div>
          <LanguageSelector compact />
        </div>
      </header>

      <main className="flex-1 me-container-narrow py-6 sm:py-10 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Primary Auth Card */}
          <DashboardCard className="lg:col-span-7">
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 sm:inline-flex p-1 rounded-xl bg-[#071D16]/75 border border-[#5EBE97]/20 mb-6 w-full sm:w-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => switchMode('signup')}
                className={`min-h-[2.75rem] px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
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
                onClick={() => switchMode('signin')}
                className={`min-h-[2.75rem] px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                  mode === 'signin'
                    ? 'bg-[#2E7D5B] text-[#FFFFFF] shadow-sm'
                    : 'text-[#A6D2C1] hover:text-[#D6F7E8]'
                }`}
              >
                {t.auth.tabSignIn}
              </button>
            </div>

            <h1 className="font-display font-bold text-[#D6F7E8] me-title-h1">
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

            {confirmationEmail ? (
              <form onSubmit={handleConfirmCode} className="mt-6 space-y-4" noValidate>
                <div className="rounded-xl border border-[#5EBE97]/30 bg-[#071D16]/70 px-4 py-3 text-sm text-[#D6F7E8]">
                  Enter the 6-digit verification code sent to{' '}
                  <span className="font-semibold text-[#5EBE97]">{confirmationEmail}</span>.
                </div>

                <div>
                  <label
                    htmlFor="auth-verification-code"
                    className="block text-sm font-semibold text-[#D6F7E8] mb-1.5"
                  >
                    Email verification code
                  </label>
                  <input
                    id="auth-verification-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    value={confirmationCode}
                    onChange={(e) => setConfirmationCode(e.target.value)}
                    placeholder="123456"
                    className="w-full min-h-[2.875rem] rounded-xl me-input px-3.5 py-2.5 text-base tracking-widest font-mono"
                  />
                </div>

                <PrimaryButton type="submit" size="lg" fullWidth disabled={loading} className="mt-2">
                  {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                  <span>Verify &amp; Continue</span>
                </PrimaryButton>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={resendingCode}
                    className="text-sm font-semibold text-[#5EBE97] hover:text-[#D6F7E8] transition-colors disabled:opacity-60"
                  >
                    {resendingCode ? 'Sending code…' : 'Resend verification code'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmationEmail(null);
                      setConfirmationCode('');
                      setError(null);
                    }}
                    className="text-sm text-[#A6D2C1] hover:text-[#D6F7E8] transition-colors"
                  >
                    Use a different email
                  </button>
                </div>
              </form>
            ) : (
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
                      className="w-full min-h-[2.875rem] rounded-xl me-input px-3.5 py-2.5 text-base"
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
                    className="w-full min-h-[2.875rem] rounded-xl me-input px-3.5 py-2.5 text-base"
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
                    className="w-full min-h-[2.875rem] rounded-xl me-input px-3.5 py-2.5 text-base"
                  />
                </div>

                <PrimaryButton type="submit" size="lg" fullWidth disabled={loading} className="mt-2">
                  {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                  <span>{mode === 'signup' ? t.auth.submitSignUp : t.auth.submitSignIn}</span>
                </PrimaryButton>
              </form>
            )}
          </DashboardCard>

          {/* Clearly Marked Demo Mode Panel */}
          <aside className="lg:col-span-5 rounded-2xl bg-[#0E3B2E] border border-[#FBBF24]/35 me-card-pad shadow-[0_16px_38px_-14px_rgba(2,12,8,0.65)] min-w-0">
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
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-[#82B3A0]">{t.onboarding.nameLabel}</dt>
                <dd className="font-medium text-[#D6F7E8]">Ramesh Mondal</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-[#82B3A0]">{t.onboarding.cropLabel}</dt>
                <dd className="font-medium text-[#5EBE97]">Tomato · 2.0 acres</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-[#82B3A0]">{t.onboarding.districtLabel}</dt>
                <dd className="font-medium text-[#D6F7E8]">Kalna, Purba Bardhaman</dd>
              </div>
            </dl>

            <SecondaryButton
              size="lg"
              fullWidth
              onClick={handleDemo}
              disabled={demoLoading}
              className="mt-6 border-[#5EBE97]/40 hover:bg-[#5EBE97] hover:text-[#071D16] whitespace-normal text-center"
            >
              {demoLoading && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
              <span>{t.auth.demoButton}</span>
            </SecondaryButton>
          </aside>
        </div>
      </main>
    </div>
  );
};
