import type { Lang } from '@/lib/i18n';
import type { AppUser, Store } from '@/lib/types';

const SESSION_KEY = 'repairpay_session';
const LANG_KEY = 'repairpay_lang';
const THEME_KEY = 'repairpay_theme';
const SOUND_KEY = 'repairpay_sound';

export interface Session {
  user: AppUser;
  store: Store | null;
}

export function saveSession(s: Session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(s));
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export function saveLang(l: Lang) {
  localStorage.setItem(LANG_KEY, l);
}

export function loadLang(): Lang {
  const v = localStorage.getItem(LANG_KEY) as Lang | null;
  return v === 'hi' || v === 'hinglish' || v === 'en' ? v : 'en';
}

export function saveTheme(dark: boolean) {
  localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
}

export function loadTheme(): boolean {
  return localStorage.getItem(THEME_KEY) === 'dark';
}

export function saveSound(on: boolean) {
  localStorage.setItem(SOUND_KEY, on ? '1' : '0');
}

export function loadSound(): boolean {
  return localStorage.getItem(SOUND_KEY) !== '0';
}

export async function playMicroSound(type: 'tap' | 'success' | 'toggle') {
  if (!loadSound()) return;
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const freq = type === 'tap' ? 880 : type === 'success' ? 660 : 520;
    osc.frequency.value = freq;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  } catch {
    // audio not available
  }
}
