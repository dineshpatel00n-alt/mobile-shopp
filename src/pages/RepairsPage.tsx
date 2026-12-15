import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wrench, Plus, MonitorSmartphone, BatteryCharging, Usb, Mic, Cpu, Droplets,
  Fingerprint, AppWindow, MessageCircle, PackageSearch, Trash2, CheckCircle2,
} from 'lucide-react';
import { GlassModal } from '@/components/ui/GlassModal';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { SearchBar } from '@/components/inventory/SearchBar';
import { useUI } from '@/context/UIContext';
import { supabase } from '@/lib/supabase';
import { useRepairs, useInventory } from '@/lib/dataHooks';
import { formatINR } from '@/lib/i18n';
import { waLink, repairReadyMessage } from '@/lib/whatsapp';
import type { InventoryItem, RepairJob, RepairJobPart, RepairStatus } from '@/lib/types';
import type { Lang } from '@/lib/i18n';
import { cn } from '@/lib/cn';

const ISSUE_ICONS = [
  { id: 'Broken Screen', icon: MonitorSmartphone, key: 'issue_screen' },
  { id: 'Battery', icon: BatteryCharging, key: 'issue_battery' },
  { id: 'Charging Port', icon: Usb, key: 'issue_charging' },
  { id: 'Speaker/Mic', icon: Mic, key: 'issue_speaker' },
  { id: 'Dead/Motherboard', icon: Cpu, key: 'issue_dead' },
  { id: 'Water Damage', icon: Droplets, key: 'issue_water' },
  { id: 'Fingerprint', icon: Fingerprint, key: 'issue_fingerprint' },
  { id: 'Software', icon: AppWindow, key: 'issue_software' },
] as const;

const PIPELINE: { id: RepairStatus; key: string; color: string }[] = [
  { id: 'received', key: 'st_received', color: 'var(--muted)' },
  { id: 'repairing', key: 'st_repairing', color: 'var(--warn)' },
  { id: 'ready', key: 'st_ready', color: 'var(--primary)' },
  { id: 'delivered', key: 'st_delivered', color: '#5F8D76' },
];

interface RepairsProps {
  storeId: string | null;
  userId: string | null;
  onToast: (m: string) => void;
  createOpen: boolean;
  onCreateClose: () => void;
  onCreateToggle: () => void;
}

export function RepairsPage({ storeId, userId, onToast, createOpen, onCreateClose, onCreateToggle }: RepairsProps) {
  const { t, lang } = useUI();
  const { jobs, refreshJobs } = useRepairs(storeId);
  const { items, refresh: refreshItems } = useInventory(storeId);
  const [detail, setDetail] = useState<RepairJob | null>(null);
  const [statusTick, setStatusTick] = useState(0);

  const done = async (msg: string) => {
    onToast(msg);
    await refreshJobs();
    refreshItems();
  };

  const advance = async (job: RepairJob) => {
    const next = PIPELINE[PIPELINE.findIndex((p) => p.id === job.status) + 1];
    if (!next) return;
    await supabase.from('repair_jobs').update({ status: next.id }).eq('id', job.id);
    setStatusTick((v) => v + 1);
    void statusTick;
    done(t('job_saved'));
  };

  const waReady = (job: RepairJob, balance: number) => {
    const msg = repairReadyMessage({ lang, shopName: 'Shop', customerName: job.customer_name, balance, brand: job.device_brand, model: job.device_model });
    window.open(waLink(job.customer_phone || '', msg), '_blank');
  };

  return (
    <div className="pb-24">
      <div className="flex items-center justify-between px-4 pt-4">
        <h1 className="font-display font-extrabold text-xl flex items-center gap-2">
          <Wrench size={20} style={{ color: 'var(--primary)' }} /> {t('repair_jobs')}
        </h1>
        <MagneticButton onClick={() => onCreateToggle()} className="!px-4 !py-2"><Plus size={16} /> {t('new_repair')}</MagneticButton>
      </div>

      <div className="px-4 mt-4 space-y-3">
        {jobs.length === 0 && (
          <p className="text-sm text-center py-12" style={{ color: 'var(--muted)' }}>{t('no_jobs')}</p>
        )}
        <AnimatePresence mode="popLayout">
          {jobs.map((job, i) => {
            const stage = PIPELINE.findIndex((p) => p.id === job.status);
            const balance = (job.final_bill ?? job.estimated_cost) - job.advance_paid;
            return (
              <motion.div
                key={job.id}
                layout
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ delay: Math.min(i * 0.04, 0.2) }}
              >
                <button onClick={() => setDetail(job)} className="card w-full p-4 text-left">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{job.customer_name}</p>
                      <p className="text-[11px] truncate" style={{ color: 'var(--muted)' }}>
                        {job.device_brand} {job.device_model} · {formatINR(job.final_bill ?? job.estimated_cost)}
                      </p>
                    </div>
                    {job.customer_phone && job.status === 'ready' && (
                      <span
                        onClick={(e) => { e.stopPropagation(); waReady(job, balance); }}
                        className="p-2 rounded-xl shrink-0"
                        style={{ background: 'color-mix(in srgb, #25D366 15%, transparent)', color: '#25D366' }}
                      >
                        <MessageCircle size={16} />
                      </span>
                    )}
                  </div>
                  {/* Pipeline pills */}
                  <div className="flex items-center gap-1 mt-3">
                    {PIPELINE.map((p, idx) => (
                      <div key={p.id} className="flex-1">
                        <div className="h-1.5 rounded-full" style={{ background: idx <= stage ? p.color : 'var(--surface-2)' }} />
                        <p className="text-[9px] mt-1 text-center font-semibold" style={{ color: idx <= stage ? p.color : 'var(--muted)' }}>
                          {t(p.key)}
                        </p>
                      </div>
                    ))}
                  </div>
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <CreateJobModal
        open={createOpen}
        onClose={onCreateClose}
        storeId={storeId}
        userId={userId}
        onDone={done}
      />
      <JobDetailModal
        job={detail}
        items={items}
        storeId={storeId}
        userId={userId}
        lang={lang}
        onClose={() => setDetail(null)}
        onDone={done}
      />
    </div>
  );
}

function CreateJobModal({ open, onClose, storeId, userId, onDone }: {
  open: boolean; onClose: () => void; storeId: string | null; userId: string | null;
  onDone: (m: string) => void;
}) {
  const { t } = useUI();
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [issues, setIssues] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [estimate, setEstimate] = useState('');
  const [advance, setAdvance] = useState('');
  const [advMode, setAdvMode] = useState<'cash' | 'online'>('cash');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setCustomerName(''); setPhone(''); setBrand(''); setModel(''); setIssues([]); setNotes('');
      setEstimate(''); setAdvance('');
    }
  }, [open]);

  const submit = async () => {
    if (!storeId || !customerName.trim()) return;
    setBusy(true);
    const today = new Date().toISOString().slice(0, 10);
    const adv = Number(advance) || 0;
    const { data, error } = await supabase
      .from('repair_jobs')
      .insert({
        store_id: storeId,
        customer_name: customerName.trim(),
        customer_phone: phone.trim() || null,
        device_brand: brand.trim() || null,
        device_model: model.trim() || null,
        issue_tags: issues,
        issue_notes: notes.trim() || null,
        estimated_cost: Number(estimate) || 0,
        advance_paid: adv,
        status: 'received',
      })
      .select()
      .single();
    // Log advance as income immediately if paid
    if (!error && adv > 0 && data) {
      await supabase.from('sales_transactions').insert({
        store_id: storeId,
        sale_type: 'repair_job',
        repair_job_id: data.id,
        item_name: `Advance — ${customerName.trim()}`,
        qty: 1,
        cost_price: 0,
        default_selling_price: adv,
        actual_sold_price: adv,
        profit_amount: adv,
        payment_mode: advMode,
        sale_date: today,
        created_by: userId,
      });
    }
    setBusy(false);
    if (!error) {
      onDone(t('job_saved'));
      onClose();
    }
  };

  return (
    <GlassModal open={open} onClose={onClose} title={t('new_repair')} wide>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('customer_name')}</span>
            <input className="input-base mt-1" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('phone_number')}</span>
            <input className="input-base mt-1" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} />
          </label>
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('phone_brand')}</span>
            <input className="input-base mt-1" placeholder="Oppo" value={brand} onChange={(e) => setBrand(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('phone_model')}</span>
            <input className="input-base mt-1" placeholder="A3 Pro" value={model} onChange={(e) => setModel(e.target.value)} />
          </label>
        </div>

        <div>
          <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('issues')}</span>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {ISSUE_ICONS.map((iss) => {
              const on = issues.includes(iss.id);
              return (
                <button
                  key={iss.id}
                  onClick={() => setIssues((prev) => on ? prev.filter((x) => x !== iss.id) : [...prev, iss.id])}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold border transition-all"
                  style={{
                    borderColor: on ? 'var(--primary)' : 'var(--border)',
                    background: on ? 'color-mix(in srgb, var(--primary) 14%, transparent)' : 'transparent',
                    color: on ? 'var(--primary)' : 'var(--muted)',
                  }}
                >
                  <iss.icon size={13} /> {t(iss.key)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('estimate')}</span>
            <input className="input-base mt-1" type="number" value={estimate} onChange={(e) => setEstimate(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('advance')}</span>
            <input className="input-base mt-1" type="number" value={advance} onChange={(e) => setAdvance(e.target.value)} />
          </label>
        </div>
        {(Number(advance) > 0) && (
          <div className="grid grid-cols-2 gap-2">
            {(['cash', 'online'] as const).map((m) => (
              <button key={m} onClick={() => setAdvMode(m)}
                className="py-2 rounded-xl border text-xs font-semibold capitalize"
                style={{
                  borderColor: advMode === m ? 'var(--primary)' : 'var(--border)',
                  color: advMode === m ? 'var(--primary)' : 'var(--muted)',
                  background: advMode === m ? 'color-mix(in srgb, var(--primary) 10%, transparent)' : 'transparent',
                }}>
                {t(m === 'cash' ? 'cash' : 'online')}
              </button>
            ))}
          </div>
        )}

        <label className="block">
          <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('notes_l')} ({t('optional')})</span>
          <textarea className="input-base mt-1" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>

        <MagneticButton shimmer className="w-full" loading={busy} disabled={!customerName.trim()} onClick={submit}>
          {t('new_repair')}
        </MagneticButton>
      </div>
    </GlassModal>
  );
}

function JobDetailModal({ job, items, storeId, userId, lang, onClose, onDone }: {
  job: RepairJob | null;
  items: InventoryItem[];
  storeId: string | null;
  userId: string | null;
  lang: Lang;
  onClose: () => void;
  onDone: (m: string) => void;
}) {
  const { t } = useUI();
  const [parts, setParts] = useState<RepairJobPart[]>([]);
  const [attachOpen, setAttachOpen] = useState(false);
  const [finalBill, setFinalBill] = useState('');
  const [payMode, setPayMode] = useState<'cash' | 'online' | 'udhaari'>('cash');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (job) {
      setFinalBill(String(job.final_bill ?? job.estimated_cost));
      loadParts(job.id);
    }
  }, [job?.id]);

  const loadParts = async (jid: string) => {
    const { data } = await supabase.from('repair_job_parts').select('*').eq('repair_job_id', jid);
    setParts(data ?? []);
  };

  const partsCost = parts.reduce((a, p) => a + Number(p.unit_cost) * p.qty, 0);

  const attachPart = async (item: InventoryItem) => {
    if (!job || item.stock_qty < 1) return;
    await supabase.from('repair_job_parts').insert({
      repair_job_id: job.id, item_id: item.id, qty: 1,
      unit_cost: item.purchase_price, unit_sold_price: item.default_selling_price,
    });
    await supabase.from('inventory_items').update({ stock_qty: item.stock_qty - 1, last_sold_at: new Date().toISOString() }).eq('id', item.id);
    setAttachOpen(false);
    loadParts(job.id);
  };

  const removePart = async (p: RepairJobPart) => {
    if (!job) return;
    await supabase.from('repair_job_parts').delete().eq('id', p.id);
    if (p.item_id) {
      const it = items.find((i) => i.id === p.item_id);
      if (it) await supabase.from('inventory_items').update({ stock_qty: it.stock_qty + p.qty }).eq('id', p.item_id);
    }
    loadParts(job.id);
  };

  const nextStage = async () => {
    if (!job) return;
    const order: RepairStatus[] = ['received', 'repairing', 'ready', 'delivered'];
    const idx = order.indexOf(job.status);
    if (idx < order.length - 1) {
      await supabase.from('repair_jobs').update({ status: order[idx + 1] }).eq('id', job.id);
      onDone(t('job_saved'));
    }
  };

  const deliver = async () => {
    if (!job || !storeId) return;
    setBusy(true);
    const bill = Number(finalBill) || 0;
    const today = new Date().toISOString().slice(0, 10);
    // Advance was already logged as income when the job was created.
    // Log only the remaining balance now — zero double-counting.
    const remaining = bill - job.advance_paid;
    const profit = bill - partsCost;

    const { error } = await supabase.from('sales_transactions').insert({
      store_id: storeId,
      sale_type: 'repair_job',
      repair_job_id: job.id,
      item_name: `Repair — ${job.customer_name} ${job.device_brand || ''} ${job.device_model || ''}`.trim(),
      qty: 1,
      cost_price: partsCost,
      default_selling_price: job.estimated_cost,
      actual_sold_price: Math.max(remaining, 0),
      profit_amount: profit,
      payment_mode: payMode,
      sale_date: today,
      created_by: userId,
    });

    if (!error) {
      await supabase.from('repair_jobs').update({
        status: 'delivered',
        final_bill: bill,
        parts_cost_total: partsCost,
      }).eq('id', job.id);

      // Balance going to udhaari → auto-create udhaari entry
      const balance = bill - job.advance_paid;
      if (payMode === 'udhaari' && balance > 0) {
        await supabase.from('udhaari_ledger').insert({
          store_id: storeId,
          customer_name: job.customer_name,
          customer_phone: job.customer_phone,
          total_amount: balance,
          paid_amount: 0,
          item_description: `Repair — ${job.device_brand || ''} ${job.device_model || ''}`.trim(),
          reminder_days: 7,
          due_date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
          status: 'pending',
        });
      }
    }
    setBusy(false);
    if (!error) {
      onDone(t('job_saved') + ' · ' + formatINR(bill));
      onClose();
    }
  };

  if (!job) return null;
  const balance = (Number(finalBill) || 0) - job.advance_paid;

  return (
    <GlassModal open={!!job} onClose={onClose} title={`${job.customer_name} — ${job.device_brand || ''} ${job.device_model || ''}`} wide>
      <div className="space-y-4">
        {/* Status advance */}
        <MagneticButton variant="ghost" className="w-full" onClick={nextStage} disabled={job.status === 'delivered'}>
          {t(PIPELINE[PIPELINE.findIndex((p) => p.id === job.status)].key)} → {job.status !== 'delivered' ? t(PIPELINE[PIPELINE.findIndex((p) => p.id === job.status) + 1]?.key || '') : ''}
        </MagneticButton>

        {/* Issues */}
        {job.issue_tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {job.issue_tags.map((tg) => {
              const meta = ISSUE_ICONS.find((x) => x.id === tg);
              return (
                <span key={tg} className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-full font-semibold"
                  style={{ background: 'color-mix(in srgb, var(--warn) 12%, transparent)', color: 'var(--warn)' }}>
                  {meta?.icon && <meta.icon size={11} />} {t(meta?.key || '')}
                </span>
              );
            })}
          </div>
        )}

        {/* Attach parts */}
        <div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold" style={{ color: 'var(--muted)' }}>{t('parts_used')}</span>
            <button onClick={() => setAttachOpen(true)} className="text-xs font-bold flex items-center gap-1" style={{ color: 'var(--primary)' }}>
              <PackageSearch size={13} /> {t('attach_parts')}
            </button>
          </div>
          <div className="mt-2 space-y-1.5">
            {parts.map((p) => {
              const it = items.find((i) => i.id === p.item_id);
              return (
                <div key={p.id} className="flex items-center justify-between text-xs rounded-xl px-3 py-2" style={{ background: 'var(--surface-2)' }}>
                  <span className="truncate">{it?.item_name || 'Part'}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span style={{ color: 'var(--muted)' }}>×{p.qty}</span>
                    <span className="font-bold" style={{ color: 'var(--primary)' }}>{formatINR(Number(p.unit_cost) * p.qty)}</span>
                    <button onClick={() => removePart(p)} style={{ color: 'var(--danger)' }}><Trash2 size={13} /></button>
                  </div>
                </div>
              );
            })}
            <div className="flex justify-between text-xs font-bold pt-1">
              <span style={{ color: 'var(--muted)' }}>{t('parts_cost')}</span>
              <span style={{ color: 'var(--warn)' }}>{formatINR(partsCost)}</span>
            </div>
          </div>
        </div>

        {/* Deliver section */}
        {job.status !== 'delivered' && (
          <div className="rounded-2xl p-4 border" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
            <p className="text-xs font-bold mb-2" style={{ color: 'var(--primary)' }}>{t('deliver')}</p>
            <label className="block">
              <span className="text-[11px]" style={{ color: 'var(--muted)' }}>{t('final_bill')} (editable)</span>
              <input className="input-base mt-0.5 text-lg font-bold" type="number" value={finalBill} onChange={(e) => setFinalBill(e.target.value)} />
            </label>
            <div className="grid grid-cols-3 gap-2 mt-2">
              {(['cash', 'online', 'udhaari'] as const).map((m) => (
                <button key={m} onClick={() => setPayMode(m)}
                  className="py-2 rounded-xl border text-xs font-semibold capitalize"
                  style={{
                    borderColor: payMode === m ? 'var(--primary)' : 'var(--border)',
                    color: payMode === m ? 'var(--primary)' : 'var(--muted)',
                    background: payMode === m ? 'color-mix(in srgb, var(--primary) 10%, transparent)' : 'transparent',
                  }}>
                  {t(m === 'udhaari' ? 'udhaari_p' : m)}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-xs font-bold mt-2">
              <span style={{ color: 'var(--muted)' }}>{t('balance')} (after advance {formatINR(job.advance_paid)})</span>
              <span style={{ color: 'var(--warn)' }}>{formatINR(balance)}</span>
            </div>
            <MagneticButton shimmer className="w-full mt-3" loading={busy} onClick={deliver}>
              <CheckCircle2 size={15} /> {t('deliver')} · {formatINR(Number(finalBill) || 0)}
            </MagneticButton>
          </div>
        )}

        {/* WhatsApp ready button */}
        {job.customer_phone && (
          <a
            href={waLink(job.customer_phone, repairReadyMessage({
              lang, shopName: 'Shop', customerName: job.customer_name,
              balance: (job.final_bill ?? job.estimated_cost) - job.advance_paid,
              brand: job.device_brand, model: job.device_model,
            }))}
            target="_blank" rel="noreferrer"
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-bold"
            style={{ background: 'color-mix(in srgb, #25D366 15%, transparent)', color: '#25D366' }}
          >
            <MessageCircle size={16} /> {t('wa_ready')}
          </a>
        )}
      </div>

      {/* Part attach sub-modal */}
      <GlassModal open={attachOpen} onClose={() => setAttachOpen(false)} title={t('attach_parts')}>
        <SearchBar items={items.filter((i) => i.stock_qty > 0)} onSelect={attachPart} autoFocus />
      </GlassModal>
    </GlassModal>
  );
}

