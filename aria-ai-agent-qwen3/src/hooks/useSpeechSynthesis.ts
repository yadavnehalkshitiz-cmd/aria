'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import type { VoiceSettings } from '@/types';

export interface UseSpeechSynthesisOptions {
  voiceURI?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
  lang?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (error: string) => void;
}

export interface UseSpeechSynthesisReturn {
  speak: (text: string) => void;
  cancel: () => void;
  pause: () => void;
  resume: () => void;
  isSpeaking: boolean;
  isPaused: boolean;
  voices: SpeechSynthesisVoice[];
  currentVoice: SpeechSynthesisVoice | null;
  setVoice: (voice: SpeechSynthesisVoice) => void;
  setRate: (rate: number) => void;
  setPitch: (pitch: number) => void;
  setVolume: (volume: number) => void;
  isSupported: boolean;
  settings: VoiceSettings;
}

export function useSpeechSynthesis(
  options: UseSpeechSynthesisOptions = {}
): UseSpeechSynthesisReturn {
  const {
    voiceURI,
    rate = 1,
    pitch = 1,
    volume = 1,
    lang = 'en-US',
    onStart,
    onEnd,
    onError
  } = options;

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [currentVoice, setCurrentVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [settings, setSettings] = useState<VoiceSettings>({
    enabled: true,
    voiceURI: voiceURI || '',
    rate,
    pitch,
    volume,
    language: lang
  });

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Check if speech synthesis is supported
  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  // Load voices
  useEffect(() => {
    if (!isSupported) return;

    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      setVoices(availableVoices);

      // Set default voice
      if (availableVoices.length > 0 && !currentVoice) {
        // Try to find a voice matching the language
        let defaultVoice = availableVoices.find(
          v => v.lang.startsWith(lang.split('-')[0])
        );

        // Fall back to first voice or a common default
        if (!defaultVoice) {
          defaultVoice = availableVoices.find(v => 
            v.name.includes('Google') || v.name.includes('Samantha')
          ) || availableVoices[0];
        }

        if (voiceURI) {
          const matchedVoice = availableVoices.find(v => v.voiceURI === voiceURI);
          if (matchedVoice) defaultVoice = matchedVoice;
        }

        setCurrentVoice(defaultVoice);
        setSettings(prev => ({
          ...prev,
          voiceURI: defaultVoice.voiceURI,
          language: defaultVoice.lang
        }));
      }
    };

    // Load voices immediately
    loadVoices();

    // Chrome loads voices asynchronously
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [isSupported, lang, voiceURI, currentVoice]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (isSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isSupported]);

  const speak = useCallback((text: string) => {
    if (!isSupported || !text) return;

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    // Clean text for speech
    const cleanText = text
      .replace(/```[\s\S]*?```/g, '') // Remove code blocks
      .replace(/`[^`]+`/g, '') // Remove inline code
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Convert links to just text
      .replace(/[#*_~`]/g, '') // Remove markdown formatting
      .replace(/\n{2,}/g, '. ') // Convert double newlines to periods
      .replace(/\n/g, ' ') // Convert single newlines to spaces
      .trim();

    if (!cleanText) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    if (currentVoice) {
      utterance.voice = currentVoice;
    }
    
    utterance.rate = settings.rate;
    utterance.pitch = settings.pitch;
    utterance.volume = settings.volume;
    utterance.lang = settings.language;

    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsPaused(false);
      onStart?.();
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
      onEnd?.();
    };

    utterance.onerror = (event) => {
      setIsSpeaking(false);
      setIsPaused(false);
      onError?.(event.error);
    };

    utterance.onpause = () => setIsPaused(true);
    utterance.onresume = () => setIsPaused(false);

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [isSupported, currentVoice, settings, onStart, onEnd, onError]);

  const cancel = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
  }, [isSupported]);

  const pause = useCallback(() => {
    if (!isSupported || !isSpeaking) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
  }, [isSupported, isSpeaking]);

  const resume = useCallback(() => {
    if (!isSupported || !isPaused) return;
    window.speechSynthesis.resume();
    setIsPaused(false);
  }, [isSupported, isPaused]);

  const setVoice = useCallback((voice: SpeechSynthesisVoice) => {
    setCurrentVoice(voice);
    setSettings(prev => ({
      ...prev,
      voiceURI: voice.voiceURI,
      language: voice.lang
    }));
  }, []);

  const setRate = useCallback((newRate: number) => {
    setSettings(prev => ({ ...prev, rate: newRate }));
  }, []);

  const setPitch = useCallback((newPitch: number) => {
    setSettings(prev => ({ ...prev, pitch: newPitch }));
  }, []);

  const setVolume = useCallback((newVolume: number) => {
    setSettings(prev => ({ ...prev, volume: newVolume }));
  }, []);

  return {
    speak,
    cancel,
    pause,
    resume,
    isSpeaking,
    isPaused,
    voices,
    currentVoice,
    setVoice,
    setRate,
    setPitch,
    setVolume,
    isSupported,
    settings
  };
}

// Get voices by language
export function getVoicesByLanguage(voices: SpeechSynthesisVoice[], lang: string): SpeechSynthesisVoice[] {
  const langCode = lang.split('-')[0].toLowerCase();
  return voices.filter(v => v.lang.toLowerCase().startsWith(langCode));
}

// Get grouped voices by language
export function groupVoicesByLanguage(voices: SpeechSynthesisVoice[]): Map<string, SpeechSynthesisVoice[]> {
  const grouped = new Map<string, SpeechSynthesisVoice[]>();
  
  voices.forEach(voice => {
    const langCode = voice.lang.split('-')[0].toUpperCase();
    if (!grouped.has(langCode)) {
      grouped.set(langCode, []);
    }
    grouped.get(langCode)!.push(voice);
  });
  
  return grouped;
}
