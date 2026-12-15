import type { Lang } from '@/lib/i18n';

export function waLink(phone: string, message: string): string {
  const clean = phone.replace(/\D/g, '');
  const withCc = clean.length === 10 ? '91' + clean : clean;
  return `https://wa.me/${withCc}?text=${encodeURIComponent(message)}`;
}

export function repairReadyMessage(opts: {
  lang: Lang; shopName: string; customerName: string; balance: number; brand?: string | null; model?: string | null;
}): string {
  const { lang, shopName, customerName, balance, brand, model } = opts;
  const device = [brand, model].filter(Boolean).join(' ');
  if (lang === 'hi') {
    return `नमस्ते ${customerName}! आपका ${device} ठीक हो गया है और लेने के लिए तैयार है — ${shopName}। बाकी भुगतान: ₹${Math.round(balance)}। धन्यवाद!`;
  }
  if (lang === 'hinglish') {
    return `Namaste ${customerName}! Aapka ${device} repair ho gaya hai aur ready hai — ${shopName}. Baaki payment: ₹${Math.round(balance)}. Dhanyawad!`;
  }
  return `Hello ${customerName}! Your ${device} is repaired and ready for pickup — ${shopName}. Balance due: ₹${Math.round(balance)}. Thank you!`;
}

export function udhaariReminderMessage(opts: {
  lang: Lang; shopName: string; customerName: string; pending: number; item: string; date: string;
}): string {
  const { lang, shopName, customerName, pending, item, date } = opts;
  if (lang === 'hi') {
    return `नमस्ते ${customerName}! ${shopName} से ${date} को ${item} लिया था। ₹${Math.round(pending)} बाकी है। कृपया जल्द भुगतान करें। धन्यवाद!`;
  }
  if (lang === 'hinglish') {
    return `Namaste ${customerName}! ${shopName} se ${date} ko ${item} liya tha. ₹${Math.round(pending)} baaki hai. Kripya jaldi payment karein. Dhanyawad!`;
  }
  return `Hello ${customerName}! You took ${item} from ${shopName} on ${date}. ₹${Math.round(pending)} is pending. Kindly pay at your earliest. Thank you!`;
}
