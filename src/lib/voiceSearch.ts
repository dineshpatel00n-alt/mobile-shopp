import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/i18n';

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export const speechSupported = typeof window !== 'undefined' && !!getRecognitionCtor();

/**
 * Dictation hook for Hindi / English / Hinglish voice input.
 * Hinglish speakers get best results with 'hi-IN' (Devanagari) — it also
 * accepts spoken English words — so Latin-script Hinglish uses hi-IN too
 * and we transliterate digits/common numerals back to Latin script.
 */
export function useVoiceInput(lang: Lang) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const finalRef = useRef('');

  const recogLang = lang === 'en' ? 'en-IN' : 'hi-IN';

  useEffect(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = recogLang;
    rec.continuous = false;
    rec.interimResults = true;

    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalRef.current += r[0].transcript;
        else interim += r[0].transcript;
      }
      setTranscript(finalRef.current + interim);
    };
    rec.onend = () => setListening(false);
    rec.onerror = (e) => {
      setError(e.error === 'not-allowed' ? 'mic_blocked' : 'mic_error');
      setListening(false);
    };

    recRef.current = rec;
    return () => {
      try { rec.stop(); } catch { /* already stopped */ }
      recRef.current = null;
    };
  }, [recogLang]);

  const start = useCallback(() => {
    setError(null);
    setTranscript('');
    finalRef.current = '';
    const rec = recRef.current;
    if (!rec) { setError('mic_error'); return; }
    try { rec.start(); setListening(true); } catch { /* already started */ }
  }, []);

  const stop = useCallback(() => {
    try { recRef.current?.stop(); } catch { /* already stopped */ }
    setListening(false);
  }, []);

  const reset = useCallback(() => {
    setTranscript('');
    finalRef.current = '';
    setError(null);
  }, []);

  return { listening, transcript, error, start, stop, reset, supported: speechSupported };
}

/** Devanagari numerals → ASCII, common Hindi number words → digits for amounts. */
export function normalizeVoiceText(s: string): string {
  const devDigits = '०१२३४५६७८९';
  let out = s.replace(/[०-९]/g, (d) => String(devDigits.indexOf(d)));
  const numWords: Record<string, string> = {
    'एक': '1', 'दो': '2', 'तीन': '3', 'चार': '4', 'पांच': '5', 'पाँच': '5',
    'छह': '6', 'छः': '6', 'सात': '7', 'आठ': '8', 'नौ': '9', 'नव': '9',
    'दस': '10', 'बीस': '20', 'तीस': '30', 'चालीस': '40', 'पचास': '50',
    'साठ': '60', 'सत्तर': '70', 'अस्सी': '80', 'नब्बे': '90', 'सौ': '00',
    'हज़ार': '000', 'हजार': '000', 'हजारों': '000',
  };
  for (const [w, d] of Object.entries(numWords)) {
    out = out.replace(new RegExp(`(^|\\s)${w}(?=\\s|$)`, 'g'), `$1${d} `);
  }
  return out.replace(/\s+/g, ' ').trim();
}
