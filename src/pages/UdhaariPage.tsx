import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpenText, Plus, MessageCircle, IndianRupee, Eye, CalendarDays, User, Mic } from 'lucide-react';
import { GlassModal } from '@/components/ui/GlassModal';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { INRTicker } from '@/components/ui/NumberTicker';
import { useUI } from '@/context/UIContext';
import { supabase } from '@/lib/supabase';
import { useUdhaari } from '@/lib/dataHooks';
import { useVoiceInput, normalizeVoiceText } from '@/lib/voiceSearch';
import { formatINR } from '@/lib/i18n';
import { waLink, udhaariReminderMessage } from '@/lib/whatsapp';
import type { UdhaariEntry } from '@/lib/types';
import { cn } from '@/lib/cn';

interface UdhaariProps {
  storeId: string | null;
  userId: string | null;
  onToast: (m: string) => void;
  createOpen: boolean;
  onCreateClose: () => void;
  onCreateToggle: () => void;
}

export function UdhaariPage({ storeId, userId, onToast, createOpen, onCreateClose, onCreateToggle }: UdhaariProps) {
  const { t, lang } = useUI();
  const { entries, refreshU } = useUdhaari(storeId);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [collect, setCollect] = useState<UdhaariEntry | null>(null);

  const pending = entries.filter((e) => e.status !== 'settled');
  const totalPending = pending.reduce((a, e) => a + (Number(e.total_amount) - Number(e.paid_amount)), 0);

  const grouped = useMemo(() => {
    const map = new Map<string, UdhaariEntry[]>();
    for (const e of entries) {
      const k = e.udhaari_date;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(e);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [entries]);

  return (
    <div className="pb-24">
      <div className="flex items-center justify-between px-4 pt-4">
        <h1 className="font-display font-extrabold text-xl flex items-center gap-2">
          <BookOpenText size={20} style={{ color: 'var(--warn)' }} /> {t('udhaari')}
        </h1>
        <MagneticButton variant="warning" onClick={onCreateToggle} className="!px-4 !py-2">
          <Plus size={16} /> {t('add_udhaari')}
        </MagneticButton>
      </div>

      {/* Summary card */}
      <div className="px-4 mt-4">
        <SpotlightCard className="card p-5 cursor-pointer" onClick={() => setLedgerOpen(true)}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold" style={{ color: 'var(--muted)' }}>{t('total_pending')}</p>
              <p className="font-display font-extrabold text-3xl mt-1" style={{ color: 'var(--warn)' }}>
                <INRTicker value={totalPending} />
              </p>
              <p className="text-[11px] mt-1" style={{ color: 'var(--muted)' }}>{pending.length} customers</p>
            </div>
            <div className="w-11 h-11 rounded-2xl flex items-center justify-center"
              style={{ background: 'color-mix(in srgb, var(--warn) 14%, transparent)', color: 'var(--warn)' }}>
              <Eye size={19} />
            </div>
          </div>
        </SpotlightCard>
      </div>

      {/* Entries */}
      <div className="px-4 mt-5 space-y-2.5">
        {pending.length === 0 && (
          <p className="text-sm text-center py-12" style={{ color: 'var(--muted)' }}>{t('no_entries')}</p>
        )}
        {pending.map((e, i) => {
          const rem = Number(e.total_amount) - Number(e.paid_amount);
          return (
            <motion.div key={e.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.2) }}>
              <div className="card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold">{e.customer_name}</p>
                    <p className="text-[11px] truncate" style={{ color: 'var(--muted)' }}>
                      {e.item_description || '—'} · {e.udhaari_date}
                      {e.due_date && ` · ${t('due_date')}: ${e.due_date}`}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-display font-extrabold text-lg" style={{ color: 'var(--warn)' }}>{formatINR(rem)}</p>
                    {Number(e.paid_amount) > 0 && (
                      <p className="text-[10px]" style={{ color: 'var(--primary)' }}>{t('paid_l')}: {formatINR(Number(e.paid_amount))}</p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <MagneticButton className="flex-1 !py-2 !text-xs" onClick={() => setCollect(e)}>
                    <IndianRupee size={13} /> {t('collect')}
                  </MagneticButton>
                  {e.customer_phone && (
                    <a
                      href={waLink(e.customer_phone, udhaariReminderMessage({
                        lang, shopName: 'Shop', customerName: e.customer_name, pending: rem,
                        item: e.item_description || 'udhaari', date: e.udhaari_date,
                      }))}
                      target="_blank" rel="noreferrer"
                      className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold"
                      style={{ background: 'color-mix(in srgb, #25D366 15%, transparent)', color: '#25D366' }}
                    >
                      <MessageCircle size={14} /> {t('wa_remind')}
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <CreateUdhaariModal open={createOpen} onClose={onCreateClose} storeId={storeId} userId={userId} onDone={(m) => { onToast(m); refreshU(); }} />
      <LedgerModal open={ledgerOpen} onClose={() => setLedgerOpen(false)} grouped={grouped} />
      <CollectModal entry={collect} onClose={() => setCollect(null)} onDone={(m) => { onToast(m); refreshU(); }} storeId={storeId} userId={userId} />
    </div>
  );
}

function CreateUdhaariModal({ open, onClose, storeId, userId, onDone }: {
  open: boolean; onClose: () => void; storeId: string | null; userId: string | null; onDone: (m: string) => void;
}) {
  const { t, lang } = useUI();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [item, setItem] = useState('');
  const [days, setDays] = useState('7');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const voice = useVoiceInput(lang);

  // Voice dictation → split transcript into name / amount / item
  useEffect(() => {
    if (!open) return;
    if (!voice.listening && voice.transcript.trim()) {
      const parts = normalizeVoiceText(voice.transcript).split(/\s+/);
      const amountIdx = parts.findIndex((p) => /^\d{2,}$/.test(p));
      if (amountIdx > 0) {
        setName(parts.slice(0, amountIdx).join(' ') || name);
        setAmount(parts[amountIdx]);
        setItem(parts.slice(amountIdx + 1).join(' ') || item);
      } else {
        setName(parts.join(' ') || name);
      }
      voice.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voice.listening, voice.transcript, open]);

  useEffect(() => {
    if (open) { setName(''); setPhone(''); setAmount(''); setItem(''); setDays('7'); setNotes(''); }
  }, [open]);

  const due = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + (Number(days) || 0));
    return d.toISOString().slice(0, 10);
  }, [days]);

  const submit = async () => {
    if (!storeId || !name.trim() || !(Number(amount) > 0)) return;
    setBusy(true);
    const { error } = await supabase.from('udhaari_ledger').insert({
      store_id: storeId,
      customer_name: name.trim(),
      customer_phone: phone.trim() || null,
      total_amount: Number(amount),
      paid_amount: 0,
      item_description: item.trim() || null,
      reminder_days: Number(days) || 7,
      due_date: due,
      notes: notes.trim() || null,
      status: 'pending',
    });
    setBusy(false);
    if (!error) { onDone(t('udhaari_saved')); onClose(); }
  };

  return (
    <GlassModal open={open} onClose={() => { voice.stop(); onClose(); }} title={t('add_udhaari')}>
      <div className="space-y-4">
        {voice.supported && (
          <button
            onClick={() => (voice.listening ? voice.stop() : voice.start())}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-bold transition-all"
            style={voice.listening
              ? { borderColor: 'var(--danger)', color: 'var(--danger)', background: 'color-mix(in srgb, var(--danger) 8%, transparent)' }
              : { borderColor: 'var(--border)', color: 'var(--primary)' }}
          >
            <Mic size={14} className={voice.listening ? 'animate-pulse' : ''} />
            {voice.listening ? t('listening_dots') : t('voice_fill')}
          </button>
        )}
        {!voice.listening && !voice.transcript && (
          <p className="text-[10px] text-center" style={{ color: 'var(--muted)' }}>{t('say_name_amount')}</p>
        )}
        {voice.error && (
          <p className="text-[11px] text-center font-semibold" style={{ color: 'var(--danger)' }}>
            {t(voice.error === 'mic_blocked' ? 'mic_blocked' : 'mic_error')}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('customer_name')}</span>
            <input className="input-base mt-1" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('phone_number')}</span>
            <input className="input-base mt-1" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('amount')}</span>
            <input className="input-base mt-1" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('item_taken')}</span>
            <input className="input-base mt-1" value={item} onChange={(e) => setItem(e.target.value)} />
          </label>
        </div>
        <label className="block">
          <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('reminder_after')}</span>
          <input className="input-base mt-1" type="number" value={days} onChange={(e) => setDays(e.target.value)} />
          <span className="text-[11px] mt-1 block" style={{ color: 'var(--primary)' }}>{t('due_date')}: {due}</span>
        </label>
        <label className="block">
          <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('notes_l')} ({t('optional')})</span>
          <textarea className="input-base mt-1" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        <MagneticButton shimmer className="w-full" loading={busy} onClick={submit}>
          {t('add_udhaari')} · {formatINR(Number(amount) || 0)}
        </MagneticButton>
      </div>
    </GlassModal>
  );
}

function LedgerModal({ open, onClose, grouped }: {
  open: boolean; onClose: () => void; grouped: [string, UdhaariEntry[]][];
}) {
  const { t } = useUI();
  return (
    <GlassModal open={open} onClose={onClose} title={t('ledger_view')} wide>
      <div className="space-y-4">
        {grouped.length === 0 && <p className="text-sm text-center py-6" style={{ color: 'var(--muted)' }}>{t('no_entries')}</p>}
        {grouped.map(([date, rows]) => (
          <div key={date}>
            <p className="text-[11px] font-bold flex items-center gap-1.5 mb-1.5" style={{ color: 'var(--muted)' }}>
              <CalendarDays size={12} /> {date}
            </p>
            {rows.map((e) => {
              const rem = Number(e.total_amount) - Number(e.paid_amount);
              return (
                <div key={e.id} className="flex items-center gap-2.5 rounded-xl px-3 py-2 mb-1.5" style={{ background: 'var(--surface-2)' }}>
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: 'color-mix(in srgb, var(--warn) 14%, transparent)', color: 'var(--warn)' }}>
                    <User size={13} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold truncate">{e.customer_name} <span className="font-normal" style={{ color: 'var(--muted)' }}>· {e.item_description || '—'}</span></p>
                    <p className="text-[10px]" style={{ color: 'var(--muted)' }}>
                      {t('paid_l')}: {formatINR(Number(e.paid_amount))} / {formatINR(Number(e.total_amount))}
                    </p>
                  </div>
                  <span className={cn('text-xs font-extrabold shrink-0')} style={{ color: rem > 0 ? 'var(--warn)' : 'var(--primary)' }}>
                    {rem > 0 ? formatINR(rem) : '✓'}
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </GlassModal>
  );
}

function CollectModal({ entry, onClose, onDone, storeId, userId }: {
  entry: UdhaariEntry | null; onClose: () => void; onDone: (m: string) => void;
  storeId: string | null; userId: string | null;
}) {
  const { t } = useUI();
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<'cash' | 'online'>('cash');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (entry) {
      setAmount(String(Number(entry.total_amount) - Number(entry.paid_amount)));
      setMode('cash');
    }
  }, [entry?.id]);

  if (!entry || !storeId) return null;
  const rem = Number(entry.total_amount) - Number(entry.paid_amount);

  const submit = async () => {
    const amt = Number(amount);
    if (!(amt > 0) || amt > rem) return;
    setBusy(true);
    const today = new Date().toISOString().slice(0, 10);
    const newPaid = Number(entry.paid_amount) + amt;
    const { error } = await supabase.from('udhaari_payments').insert({
      store_id: storeId, udhaari_id: entry.id, amount_paid: amt,
      payment_mode: mode, payment_date: today, created_by: userId,
    });
    if (!error) {
      await supabase.from('udhaari_ledger').update({
        paid_amount: newPaid,
        status: newPaid >= Number(entry.total_amount) ? 'settled' : 'partial',
      }).eq('id', entry.id);
    }
    setBusy(false);
    if (!error) { onDone(t('vasooli_done') + ' · ' + formatINR(amt)); onClose(); }
  };

  return (
    <GlassModal open={!!entry} onClose={onClose} title={`${t('collect')} — ${entry.customer_name}`}>
      <div className="space-y-4">
        <div className="flex justify-between text-xs font-bold px-1">
          <span style={{ color: 'var(--muted)' }}>{t('remaining_l')}</span>
          <span style={{ color: 'var(--warn)' }}>{formatINR(rem)}</span>
        </div>
        <label className="block">
          <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('amount')}</span>
          <input className="input-base mt-1 text-lg font-bold" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          {(['cash', 'online'] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)}
              className="py-2.5 rounded-xl border text-xs font-semibold"
              style={{
                borderColor: mode === m ? 'var(--primary)' : 'var(--border)',
                color: mode === m ? 'var(--primary)' : 'var(--muted)',
                background: mode === m ? 'color-mix(in srgb, var(--primary) 10%, transparent)' : 'transparent',
              }}>
              {t(m === 'cash' ? 'cash' : 'online')}
            </button>
          ))}
        </div>
        <MagneticButton shimmer className="w-full" loading={busy} onClick={submit}>
          {t('collect')} · {formatINR(Number(amount) || 0)}
        </MagneticButton>
      </div>
    </GlassModal>
  );
}
