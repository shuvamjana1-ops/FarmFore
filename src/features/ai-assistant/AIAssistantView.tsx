import React, { useCallback, useState } from 'react';
import { Loader2, MessageSquareText, Mic, MicOff, Send, Square, Trash2 } from 'lucide-react';
import { AIChatBubble } from '../../components/assistant/AIChatBubble';
import { LanguageSelector } from '../../components/LanguageSelector';
import { DashboardCard, PrimaryButton, SecondaryButton } from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { useI18n } from '../../hooks/useI18n';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition';
import { interpolate } from '../../locales';
import { formatFullIndianLocation } from '../location/locationService';
import {
  buildLocationAwareFarmContext,
  detectIndianSeason,
} from '../recommendations/locationAwareAI';
import { apiClient } from '../../services/apiClient';
import {
  mergeRecognizedSpeech,
  PRIMARY_VOICE_LANGUAGES,
  type VoiceLocaleConfig,
} from './speechRecognition';
import type {
  ChatHistoryTurn,
  CropRiskAssessment,
  Farm,
  Farmer,
  Language,
  SellingWindowEstimate,
  WeatherSummary,
} from '../../types';

interface ChatTurn {
  id: string;
  role: 'farmer' | 'assistant';
  text: string;
  provenance?: 'LIVE' | 'DEMO';
  providerLabel?: string;
}

interface AIAssistantViewProps {
  farmer: Farmer;
  farm: Farm;
  weather: WeatherSummary | null;
  risk: CropRiskAssessment | null;
  market: SellingWindowEstimate | null;
}

export const AIAssistantView: React.FC<AIAssistantViewProps> = ({
  farmer,
  farm,
  weather,
  risk,
  market,
}) => {
  const { t, language, setLanguage } = useI18n();
  const toast = useToast();
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeSeason = detectIndianSeason(farm.sowingDate);

  const handleFinalTranscript = useCallback(
    (transcript: string, voiceLocale: VoiceLocaleConfig) => {
      setQuestion((prev) => mergeRecognizedSpeech(prev, transcript));
      toast.info(
        interpolate(t.assistant.voiceCapturedToast, {
          lang: `${voiceLocale.nativeName} (${voiceLocale.bcp47})`,
        }),
        3200
      );
    },
    [t.assistant.voiceCapturedToast, toast]
  );

  const handleSpeechError = useCallback(
    (friendlyMessage: string) => {
      toast.error(friendlyMessage);
    },
    [toast]
  );

  const {
    isSupported: isSpeechSupported,
    isListening,
    isTranscribing,
    interimTranscript,
    voiceLanguage,
    voiceLocale,
    speechError,
    setVoiceLanguage,
    stopListening,
    toggleListening,
    clearSpeechError,
  } = useSpeechRecognition({
    language,
    onFinalTranscript: handleFinalTranscript,
    onError: handleSpeechError,
  });

  const handleSelectVoiceLang = (nextLang: Language) => {
    if (isListening) {
      stopListening();
    }
    clearSpeechError();
    setVoiceLanguage(nextLang);
    // Keep assistant reply language aligned with the farmer's chosen voice language
    setLanguage(nextLang);
  };

  const buildGroundedContext = (): Record<string, unknown> =>
    buildLocationAwareFarmContext({
      farmer,
      farm,
      weather,
      risk,
      market,
    }) as unknown as Record<string, unknown>;

  const handleAsk = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || loading) return;

    if (isListening) {
      stopListening();
    }
    clearSpeechError();
    setError(null);

    const historyPayload: ChatHistoryTurn[] = turns.slice(-6).map((turn) => ({
      role: turn.role === 'farmer' ? 'user' : 'assistant',
      text: turn.text,
    }));

    const userTurn: ChatTurn = {
      id: `user-${Date.now()}`,
      role: 'farmer',
      text: clean,
    };
    setTurns((prev) => [...prev, userTurn]);
    setQuestion('');
    setLoading(true);

    try {
      const response = await apiClient.askAssistant({
        question: clean,
        language: voiceLanguage || language,
        context: buildGroundedContext(),
        history: historyPayload,
      });
      const providerLabel =
        response.provider === 'amazon-bedrock'
          ? 'Amazon Bedrock'
          : response.provider === 'gemini'
            ? 'AI'
            : undefined;
      setTurns((prev) => [
        ...prev,
        {
          id: response.id,
          role: 'assistant',
          text: response.recommendation,
          provenance: response.provenance === 'DEMO' ? 'DEMO' : 'LIVE',
          providerLabel,
        },
      ]);
      toast.success('Your farming recommendation is ready.');
    } catch {
      const friendly = 'FarmFore AI is temporarily unavailable. Please try again.';
      setError(friendly);
      toast.error(friendly, {
        actionLabel: 'Retry',
        onAction: () => void handleAsk(clean),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const combined = mergeRecognizedSpeech(question, '', interimTranscript);
    void handleAsk(combined);
  };

  const displayInputValue = interimTranscript
    ? mergeRecognizedSpeech(question, '', interimTranscript)
    : question;

  return (
    <div className="space-y-6 w-full max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display me-title-h1 font-bold text-[#D6F7E8]">
            {t.assistant.title}
          </h1>
          <p className="mt-1 text-sm sm:text-base text-[#A6D2C1]">{t.assistant.subtitle}</p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <LanguageSelector compact />
          {turns.length > 0 && (
            <SecondaryButton
              size="sm"
              onClick={() => {
                setTurns([]);
                setError(null);
              }}
            >
              <Trash2 className="w-3.5 h-3.5 text-[#5EBE97]" aria-hidden="true" />
              <span>{t.assistant.clearHistoryBtn}</span>
            </SecondaryButton>
          )}
        </div>
      </div>

      {/* Grounded Field Context Line */}
      <DashboardCard
        variant="deep"
        className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 text-sm text-[#A6D2C1]"
      >
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="font-semibold text-[#5EBE97]">{farm.cropName}</span>
          <span aria-hidden="true" className="text-[#5EBE97]/50">
            ·
          </span>
          <span className="text-[#D6F7E8]">
            {formatFullIndianLocation({
              village: farmer.village,
              districtName: farmer.districtName || farmer.district,
              stateName: farmer.stateName || farmer.state,
              country: farmer.country || 'India',
            })}
          </span>
          <span aria-hidden="true" className="text-[#5EBE97]/50">
            ·
          </span>
          <span>{activeSeason}</span>
          {weather && (
            <>
              <span aria-hidden="true" className="text-[#5EBE97]/50">
                ·
              </span>
              <span className="font-mono tabular-nums text-[#D6F7E8]">{weather.temperature}°C</span>
            </>
          )}
          {risk && (
            <>
              <span aria-hidden="true" className="text-[#5EBE97]/50">
                ·
              </span>
              <span className="font-medium text-[#D6F7E8]">{t.risk[risk.riskLevel]}</span>
            </>
          )}
        </div>
        <span className="text-xs text-[#82B3A0]">{t.assistant.contextNote}</span>
      </DashboardCard>

      {/* Quick Prompts */}
      <section aria-label={t.assistant.quickPromptsTitle}>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#5EBE97] mb-2.5">
          {t.assistant.quickPromptsTitle}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {t.assistant.quickPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => void handleAsk(prompt)}
              className="min-h-[3rem] text-left px-[1em] py-[0.75em] rounded-xl border border-[#5EBE97]/22 bg-[#0E3B2E] text-sm font-medium text-[#D6F7E8] hover:bg-[#174D38] hover:border-[#5EBE97]/55 disabled:opacity-50 transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>
      </section>

      {/* Conversation Thread & Voice/Text Input */}
      <DashboardCard
        variant="deep"
        className="min-h-[18.75rem] flex flex-col justify-between gap-5"
      >
        <div className="space-y-4">
          {turns.length === 0 && !loading && (
            <div className="py-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#174D38] border border-[#5EBE97]/28 flex items-center justify-center mx-auto">
                <MessageSquareText className="w-6 h-6 text-[#5EBE97]" aria-hidden="true" />
              </div>
              <p className="mt-3.5 text-sm sm:text-base text-[#A6D2C1] max-w-md mx-auto leading-relaxed">
                {t.assistant.contextNote}
              </p>
            </div>
          )}

          {turns.map((turn) => (
            <AIChatBubble
              key={turn.id}
              role={turn.role}
              text={turn.text}
              provenance={turn.provenance}
              providerLabel={turn.providerLabel}
            />
          ))}

          {loading && (
            <div className="flex items-center gap-2.5 text-sm text-[#A6D2C1] pl-10">
              <Loader2 className="w-4 h-4 animate-spin text-[#5EBE97]" aria-hidden="true" />
              <span>{t.assistant.thinking}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#F87171]/38 bg-[#EF4444]/15 px-4 py-3 text-sm text-[#FECACA]"
            >
              <strong>{t.assistant.errorPrefix}</strong> {error}
            </div>
          )}
        </div>

        {/* Voice Language Selector + Microphone & Text Input Form */}
        <div className="space-y-3 pt-4 border-t border-[#5EBE97]/16">
          {/* Multilingual Voice Bar (Bengali, Hindi, English) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t.assistant.voiceLanguageLabel}>
              <span className="text-xs font-medium text-[#A6D2C1] mr-1 inline-flex items-center gap-1">
                <Mic className="w-3.5 h-3.5 text-[#5EBE97]" aria-hidden="true" />
                <span>{t.assistant.voiceLanguageLabel}:</span>
              </span>
              {PRIMARY_VOICE_LANGUAGES.map((vLang) => {
                const active = voiceLanguage === vLang.code;
                return (
                  <button
                    key={vLang.code}
                    type="button"
                    onClick={() => handleSelectVoiceLang(vLang.code)}
                    aria-pressed={active}
                    className={`min-h-[2.25rem] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-[#2E7D5B] text-[#FFFFFF] border-[#5EBE97]/65 shadow-xs'
                        : 'bg-[#174D38]/75 text-[#A6D2C1] border-[#5EBE97]/20 hover:text-[#D6F7E8] hover:border-[#5EBE97]/45'
                    }`}
                  >
                    <span>{vLang.nativeName}</span>
                    <span className="ml-1 font-mono text-[0.6875rem] opacity-80">
                      ({vLang.bcp47})
                    </span>
                  </button>
                );
              })}
            </div>

            <span className="text-xs text-[#82B3A0]">{t.assistant.voiceHint}</span>
          </div>

          {/* Active Listening / Transcribing Live Status Banner */}
          {(isListening || isTranscribing) && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl border border-[#5EBE97]/45 bg-[#174D38]/85 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#D6F7E8]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {isTranscribing ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#5EBE97] shrink-0" aria-hidden="true" />
                ) : (
                  <span className="relative flex h-3 w-3 shrink-0" aria-hidden="true">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#5EBE97] opacity-75" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-[#5EBE97]" />
                  </span>
                )}
                <span className="font-medium break-words">
                  {isTranscribing
                    ? t.assistant.voiceTranscribing
                    : interpolate(t.assistant.voiceListening, {
                        lang: `${voiceLocale.nativeName} (${voiceLocale.bcp47})`,
                      })}
                </span>
              </div>
              {interimTranscript && (
                <span className="text-xs italic text-[#A6D2C1] break-words">
                  “{interimTranscript}”
                </span>
              )}
            </div>
          )}

          {speechError && !isListening && (
            <div
              role="alert"
              className="rounded-xl border border-[#FBBF24]/40 bg-[#F59E0B]/15 px-3.5 py-2.5 text-xs sm:text-sm text-[#FDE68A]"
            >
              {speechError}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <div className="flex-1 flex items-center gap-2 min-w-0">
              <label htmlFor="ai-question-input" className="sr-only">
                {t.assistant.placeholder}
              </label>
              <input
                id="ai-question-input"
                type="text"
                value={displayInputValue}
                onChange={(e) => {
                  if (isListening) {
                    stopListening();
                  }
                  setQuestion(e.target.value);
                }}
                placeholder={t.assistant.placeholder}
                className="flex-1 min-w-0 min-h-[3rem] rounded-xl me-input px-4 py-2.5 text-base"
              />

              {/* Microphone Speech Recognition Button with Animated Pulse Glow when Recording */}
              <div className="relative inline-flex shrink-0">
                {isListening && (
                  <>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-1.5 rounded-2xl bg-[#5EBE97]/35 blur-md animate-pulse"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-1 rounded-2xl border-2 border-[#5EBE97]/80 animate-ping"
                    />
                  </>
                )}
                <button
                  type="button"
                  onClick={toggleListening}
                  disabled={loading || isTranscribing || !isSpeechSupported}
                  aria-label={isListening ? t.assistant.voiceStopLabel : t.assistant.voiceStartLabel}
                  aria-pressed={isListening}
                  title={
                    isListening
                      ? `${t.assistant.voiceStopLabel} (${voiceLocale.nativeName})`
                      : `${t.assistant.voiceStartLabel} (${voiceLocale.nativeName})`
                  }
                  className={`relative z-10 min-h-[3rem] px-3.5 py-2.5 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 shrink-0 border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EBE97] disabled:opacity-50 ${
                    isListening
                      ? 'me-mic-active-glow bg-[#5EBE97] text-[#071D16] border-[#D6F7E8]'
                      : 'bg-[#174D38] text-[#D6F7E8] border-[#5EBE97]/35 hover:bg-[#2E7D5B] hover:border-[#5EBE97]/75'
                  }`}
                >
                  {isTranscribing ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#5EBE97]" aria-hidden="true" />
                  ) : isListening ? (
                    <Square className="w-4 h-4 fill-current animate-pulse" aria-hidden="true" />
                  ) : isSpeechSupported ? (
                    <Mic className="w-4 h-4 text-[#5EBE97]" aria-hidden="true" />
                  ) : (
                    <MicOff className="w-4 h-4 text-[#82B3A0]" aria-hidden="true" />
                  )}
                  <span className="hidden min-[440px]:inline">
                    {isListening ? t.assistant.voiceStopLabel : t.assistant.voiceStartLabel}
                  </span>
                </button>
              </div>
            </div>

            <PrimaryButton
              type="submit"
              size="lg"
              disabled={loading || isTranscribing || !displayInputValue.trim()}
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{t.assistant.sendButton}</span>
            </PrimaryButton>
          </form>
          <p className="text-xs text-[#82B3A0]">{t.assistant.extensionOfficerNote}</p>
        </div>
      </DashboardCard>
    </div>
  );
};
