import { useCallback, useEffect, useRef, useState } from 'react';
import {
  mapSpeechErrorMessage,
  resolveVoiceLocaleConfig,
  type VoiceLocaleConfig,
} from '../features/ai-assistant/speechRecognition';
import { apiClient } from '../services/apiClient';
import type { Language } from '../types';

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionResultList {
  readonly length: number;
  [index: number]: BrowserSpeechRecognitionResult;
}

interface BrowserSpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: BrowserSpeechRecognitionResultList;
}

interface BrowserSpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message?: string;
}

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: ((this: BrowserSpeechRecognition, ev: Event) => void) | null;
  onresult: ((this: BrowserSpeechRecognition, ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((this: BrowserSpeechRecognition, ev: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: ((this: BrowserSpeechRecognition, ev: Event) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function getBrowserSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function canUseMediaRecorderFallback(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return Boolean(
    navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      typeof window.MediaRecorder !== 'undefined'
  );
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode audio blob'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

export interface UseSpeechRecognitionOptions {
  language: Language;
  onFinalTranscript: (transcript: string, voiceLocale: VoiceLocaleConfig) => void;
  onError?: (friendlyMessage: string) => void;
}

export interface UseSpeechRecognitionReturn {
  isSupported: boolean;
  isListening: boolean;
  isTranscribing: boolean;
  interimTranscript: string;
  voiceLanguage: Language;
  voiceLocale: VoiceLocaleConfig;
  speechError: string | null;
  setVoiceLanguage: (lang: Language) => void;
  startListening: () => void;
  stopListening: () => void;
  toggleListening: () => void;
  clearSpeechError: () => void;
}

export function useSpeechRecognition({
  language,
  onFinalTranscript,
  onError,
}: UseSpeechRecognitionOptions): UseSpeechRecognitionReturn {
  const [voiceLanguage, setVoiceLanguage] = useState<Language>(language);
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [speechError, setSpeechError] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<BlobPart[]>([]);
  const onFinalRef = useRef(onFinalTranscript);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
    onErrorRef.current = onError;
  }, [onFinalTranscript, onError]);

  // Keep voice language synced when the global UI language changes
  useEffect(() => {
    setVoiceLanguage(language);
  }, [language]);

  const voiceLocale = resolveVoiceLocaleConfig(voiceLanguage);
  const hasNativeWebSpeech = Boolean(getBrowserSpeechRecognitionCtor());
  const hasRecorderFallback = canUseMediaRecorderFallback();
  const isSupported = hasNativeWebSpeech || hasRecorderFallback;

  const cleanupMediaStream = useCallback(() => {
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
    recordedChunksRef.current = [];
  }, []);

  const startRecorderFallback = useCallback(
    async (activeLang: Language, activeLocale: VoiceLocaleConfig) => {
      if (!canUseMediaRecorderFallback()) {
        const msg = mapSpeechErrorMessage('not-supported', activeLang);
        setSpeechError(msg);
        onErrorRef.current?.(msg);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        recordedChunksRef.current = [];

        const preferredMime =
          typeof MediaRecorder.isTypeSupported === 'function' &&
          MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
            ? 'audio/webm;codecs=opus'
            : typeof MediaRecorder.isTypeSupported === 'function' &&
                MediaRecorder.isTypeSupported('audio/mp4')
              ? 'audio/mp4'
              : '';

        const recorder = preferredMime
          ? new MediaRecorder(stream, { mimeType: preferredMime })
          : new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (ev: BlobEvent) => {
          if (ev.data && ev.data.size > 0) {
            recordedChunksRef.current.push(ev.data);
          }
        };

        recorder.onstop = async () => {
          const chunks = [...recordedChunksRef.current];
          const mimeType = recorder.mimeType || 'audio/webm';
          cleanupMediaStream();
          setIsListening(false);

          if (chunks.length === 0) {
            const msg = mapSpeechErrorMessage('no-speech', activeLang);
            setSpeechError(msg);
            onErrorRef.current?.(msg);
            return;
          }

          setIsTranscribing(true);
          try {
            const audioBlob = new Blob(chunks, { type: mimeType });
            const audioBase64 = await blobToBase64(audioBlob);
            const res = await apiClient.transcribeAudio({
              audioBase64,
              mimeType,
              language: activeLang,
            });
            const cleanText = (res.transcript || '').trim();
            if (cleanText) {
              setSpeechError(null);
              onFinalRef.current(cleanText, activeLocale);
            } else {
              const msg = mapSpeechErrorMessage('no-speech', activeLang);
              setSpeechError(msg);
              onErrorRef.current?.(msg);
            }
          } catch {
            const msg = mapSpeechErrorMessage('network', activeLang);
            setSpeechError(msg);
            onErrorRef.current?.(msg);
          } finally {
            setIsTranscribing(false);
          }
        };

        recorder.start();
        setIsListening(true);
      } catch (err) {
        cleanupMediaStream();
        setIsListening(false);
        const errName = err instanceof Error ? err.name.toLowerCase() : '';
        const code =
          errName.includes('notallowed') || errName.includes('permission')
            ? 'not-allowed'
            : errName.includes('notfound')
              ? 'audio-capture'
              : 'unknown';
        const msg = mapSpeechErrorMessage(code, activeLang);
        setSpeechError(msg);
        onErrorRef.current?.(msg);
      }
    },
    [cleanupMediaStream]
  );

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore if already stopped
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
        return;
      } catch {
        cleanupMediaStream();
      }
    }
    setIsListening(false);
    setInterimTranscript('');
  }, [cleanupMediaStream]);

  const startListening = useCallback(() => {
    if (isListening || isTranscribing) return;
    setSpeechError(null);
    setInterimTranscript('');

    const activeLang = voiceLanguage;
    const activeLocale = resolveVoiceLocaleConfig(activeLang);
    const Ctor = getBrowserSpeechRecognitionCtor();

    if (!Ctor) {
      void startRecorderFallback(activeLang, activeLocale);
      return;
    }

    try {
      const recognition = new Ctor();
      recognitionRef.current = recognition;
      recognition.lang = activeLocale.bcp47;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      let accumulatedFinal = '';

      recognition.onstart = () => {
        setIsListening(true);
        setSpeechError(null);
      };

      recognition.onresult = (event: BrowserSpeechRecognitionEvent) => {
        let interim = '';
        let finalChunk = '';

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const text = result?.[0]?.transcript || '';
          if (result.isFinal) {
            finalChunk += ` ${text}`;
          } else {
            interim += text;
          }
        }

        if (finalChunk.trim()) {
          accumulatedFinal = `${accumulatedFinal} ${finalChunk.trim()}`.trim();
          onFinalRef.current(finalChunk.trim(), activeLocale);
        }
        setInterimTranscript(interim.trim());
      };

      recognition.onerror = (event: BrowserSpeechRecognitionErrorEvent) => {
        const errCode = (event.error || '').toLowerCase();
        if (errCode === 'aborted') {
          return;
        }
        // If browser speech recognition service is unavailable (e.g., Chromium without speech backend),
        // fall back to MediaRecorder + server-side gemini-3.5-transcribe
        if ((errCode === 'network' || errCode === 'service-not-allowed') && canUseMediaRecorderFallback()) {
          recognitionRef.current = null;
          setIsListening(false);
          setInterimTranscript('');
          void startRecorderFallback(activeLang, activeLocale);
          return;
        }
        const friendly = mapSpeechErrorMessage(errCode, activeLang);
        setSpeechError(friendly);
        onErrorRef.current?.(friendly);
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setIsListening(false);
        setInterimTranscript('');
        void accumulatedFinal;
      };

      recognition.start();
    } catch {
      recognitionRef.current = null;
      void startRecorderFallback(activeLang, activeLocale);
    }
  }, [isListening, isTranscribing, startRecorderFallback, voiceLanguage]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      cleanupMediaStream();
    };
  }, [cleanupMediaStream]);

  return {
    isSupported,
    isListening,
    isTranscribing,
    interimTranscript,
    voiceLanguage,
    voiceLocale,
    speechError,
    setVoiceLanguage,
    startListening,
    stopListening,
    toggleListening,
    clearSpeechError: () => setSpeechError(null),
  };
}
