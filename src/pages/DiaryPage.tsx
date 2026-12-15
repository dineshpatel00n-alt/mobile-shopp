import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  NotebookPen, Banknote, CreditCard, BookOpenText, Wallet, PackagePlus,
  TrendingUp, AlertTriangle, ChevronRight, Plus,
} from 'lucide-react';
import { GlassModal } from '@/components/ui/GlassModal';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { INRTicker } from '@/components/ui/NumberTicker';
import { useUI } from '@/context/UIContext';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { formatINR } from '@/lib/i18n';
import { can } from '@/lib/permissions';
import { useNavigate } from 'react-router-dom';
import type { DailyExpense, SalesTransaction, StockPurchase, UdhaariEntry } from '@/lib/types';

const EXPENSE_CATS = [
  { id: 'Tea/Snacks', key: 'cat_tea', icon: '☕' },
  { id: 'Rent', key: 'cat_rent', icon: '🏠' },
  { id: 'Electricity', key: 'cat_elec', icon: '💡' },
  { id: 'Staff Advance', key: 'cat_staff', icon: '👤' },
  { id: 'Transport', key: 'cat_transport', icon: '🚚' },
  { id: 'Tools/Glue', key: 'cat_tools', icon: '🔧' },
  { id: 'Misc', key: 'cat_misc', icon: '📦' },
] as const;

interface DiaryProps {
  storeId: string | null;
  userId: string | null;
  onToast: (m: string) => void;
  expenseOpen: boolean;
  onExpenseClose: () => void;
  onExpenseToggle: () => void;
}

export function DiaryPage({ storeId, userId, onToast, expenseOpen, onExpenseClose, onExpenseToggle }: DiaryProps) {
  const { t } = useUI();
  const nav = useNavigate();
  const { user } = useAuth();
  const showCosts = can(user, 'can_view_cost_and_profit');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [sales, setSales] = useState<SalesTransaction[]>([]);
  const [expenses, setExpenses] = useState<DailyExpense[]>([]);
  const [purchases, setPurchases] = useState<StockPurchase[]>([]);
  const [udhaari, setUdhaari] = useState<UdhaariEntry[]>([]);
  const [vasooli, setVasooli] = useState<{ amount_paid: number; payment_mode: 'cash' | 'online' }[]>([]);
  const [opening, setOpening] = useState(() => Number(localStorage.getItem('rp_opening_cash') || 0));
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!storeId) return;
    setLoading(true);
    const [s, x, p, u, v] = await Promise.all([
      supabase.from('sales_transactions').select('*').eq('store_id', storeId).eq('sale_date', date),
      supabase.from('daily_expenses').select('*').eq('store_id', storeId).eq('expense_date', date),
      supabase.from('stock_purchases').select('*').eq('store_id', storeId).eq('purchase_date', date),
      supabase.from('udhaari_ledger').select('*').eq('store_id', storeId).eq('udhaari_date', date),
      supabase.from('udhaari_payments').select('amount_paid, payment_mode').eq('store_id', storeId).eq('payment_date', date),
    ]);
    setSales(s.data ?? []);
    setExpenses(x.data ?? []);
    setPurchases(p.data ?? []);
    setUdhaari(u.data ?? []);
    setVasooli(v.data ?? []);
    setLoading(false);
  }, [storeId, date]);

  useEffect(() => { refresh(); }, [refresh]);

  const math = useMemo(() => {
    const cashSales = sales.filter((s) => s.payment_mode === 'cash').reduce((a, s) => a + Number(s.actual_sold_price) * s.qty, 0);
    const onlineSales = sales.filter((s) => s.payment_mode === 'online').reduce((a, s) => a + Number(s.actual_sold_price) * s.qty, 0);
    // Vasooli = udhaari_payments recorded on this date — counts toward Daily Sale (money actually received)
    const udhaariCollected = vasooli.reduce((a, v) => a + Number(v.amount_paid), 0);
    // Udhaari GIVEN today: new ledger entries' remaining balance — displayed separately, NEVER in Daily Sale
    const udhaariGiven = udhaari.reduce((a, e) => a + Number(e.total_amount), 0);
    const totalSale = cashSales + onlineSales + udhaariCollected;

    const cashExp = expenses.filter((e) => e.payment_mode === 'cash').reduce((a, e) => a + Number(e.amount), 0);
    const onlineExp = expenses.filter((e) => e.payment_mode === 'online').reduce((a, e) => a + Number(e.amount), 0);
    const totalExp = cashExp + onlineExp;

    const maalAaya = purchases.reduce((a, p) => a + Number(p.total_cost), 0);
    const cashMaal = purchases.filter((p) => p.payment_mode === 'cash').reduce((a, p) => a + Number(p.total_cost), 0);
    const cashVasooli = vasooli.filter((v) => v.payment_mode === 'cash').reduce((a, v) => a + Number(v.amount_paid), 0);

    const galla = opening + cashSales + cashVasooli - cashExp - cashMaal;
    const netProfit = sales.reduce((a, s) => a + Number(s.profit_amount), 0);
    return { cashSales, onlineSales, udhaariCollected, udhaariGiven, totalSale, totalExp, maalAaya, galla, netProfit };
  }, [sales, expenses, purchases, udhaari, vasooli, opening]);

  return (
    <div className="pb-24">
      <div className="flex items-center justify-between px-4 pt-4">
        <h1 className="font-display font-extrabold text-xl flex items-center gap-2">
          <NotebookPen size={20} style={{ color: 'var(--primary)' }} /> {t('daily_diary')}
        </h1>
        <input
          type="date"
          className="input-base !w-auto !py-1.5 text-xs"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="px-4 mt-4 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-28 rounded-3xl" />)}
        </div>
      ) : (
        <div className="px-4 mt-4 space-y-3">
          {/* Daily Sale — 3 clean components */}
          <SpotlightCard className="card p-5">
            <p className="text-[11px] font-bold" style={{ color: 'var(--muted)' }}>{t('daily_sale')}</p>
            <p className="font-display font-extrabold text-3xl mt-1" style={{ color: 'var(--primary)' }}>
              <INRTicker value={math.totalSale} />
            </p>
            <div className="grid grid-cols-3 gap-2 mt-3">
              {[
                { icon: Banknote, label: t('cash'), v: math.cashSales, c: 'var(--primary)' },
                { icon: CreditCard, label: t('online'), v: math.onlineSales, c: '#5F8D76' },
                { icon: BookOpenText, label: t('vasooli'), v: math.udhaariCollected, c: 'var(--warn)' },
              ].map((x) => (
                <div key={x.label} className="rounded-xl p-2.5" style={{ background: 'var(--surface-2)' }}>
                  <x.icon size={14} style={{ color: x.c }} />
                  <p className="text-[10px] mt-1 font-semibold" style={{ color: 'var(--muted)' }}>{x.label}</p>
                  <p className="text-sm font-extrabold" style={{ color: x.c }}>{formatINR(x.v)}</p>
                </div>
              ))}
            </div>
          </SpotlightCard>

          {/* Udhaari given — amber info card, NEVER in daily sale */}
          {math.udhaariGiven > 0 && (
            <motion.button
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              onClick={() => nav('/app/udhaari')}
              className="w-full rounded-2xl p-4 flex items-center justify-between text-left"
              style={{ background: 'color-mix(in srgb, var(--warn) 10%, transparent)', border: '1px solid color-mix(in srgb, var(--warn) 35%, transparent)' }}
            >
              <div className="flex items-center gap-2.5">
                <AlertTriangle size={17} style={{ color: 'var(--warn)' }} />
                <div>
                  <p className="text-xs font-bold" style={{ color: 'var(--warn)' }}>{t('udhaari_given')}</p>
                  <p className="text-[10px]" style={{ color: 'var(--muted)' }}>{t('view_udhaari')}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-display font-extrabold text-lg" style={{ color: 'var(--warn)' }}>{formatINR(math.udhaariGiven)}</span>
                <ChevronRight size={15} style={{ color: 'var(--warn)' }} />
              </div>
            </motion.button>
          )}

          {/* Expense */}
          <SpotlightCard className="card p-5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold" style={{ color: 'var(--muted)' }}>{t('todays_expense')}</p>
              <button onClick={onExpenseToggle} className="text-[11px] font-bold flex items-center gap-1" style={{ color: 'var(--primary)' }}>
                <Plus size={12} /> {t('add_expense')}
              </button>
            </div>
            <p className="font-display font-extrabold text-2xl mt-1" style={{ color: 'var(--danger)' }}>
              <INRTicker value={math.totalExp} />
            </p>
            {expenses.length > 0 && (
              <div className="mt-2 space-y-1">
                {expenses.map((e) => (
                  <div key={e.id} className="flex justify-between text-[11px]">
                    <span style={{ color: 'var(--muted)' }}>{e.category} {e.description ? `· ${e.description}` : ''}</span>
                    <span className="font-bold" style={{ color: 'var(--danger)' }}>{formatINR(Number(e.amount))}</span>
                  </div>
                ))}
              </div>
            )}
          </SpotlightCard>

          {/* Maal Aaya */}
          <SpotlightCard className="card p-5">
            <p className="text-[11px] font-bold" style={{ color: 'var(--muted)' }}>{t('stock_added')}</p>
            <p className="font-display font-extrabold text-2xl mt-1" style={{ color: 'var(--warn)' }}>
              <INRTicker value={math.maalAaya} />
            </p>
            {purchases.length > 0 && (
              <div className="mt-2 space-y-1">
                {purchases.slice(0, 6).map((p) => (
                  <div key={p.id} className="flex justify-between text-[11px]">
                    <span style={{ color: 'var(--muted)' }}>×{p.qty_added} @ {formatINR(Number(p.unit_cost))}</span>
                    <span className="font-bold" style={{ color: 'var(--warn)' }}>{formatINR(Number(p.total_cost))}</span>
                  </div>
                ))}
              </div>
            )}
          </SpotlightCard>

          {/* Galla */}
          <SpotlightCard className="card p-5">
            <p className="text-[11px] font-bold flex items-center gap-1.5" style={{ color: 'var(--muted)' }}>
              <Wallet size={13} /> {t('galla')}
            </p>
            <p className="font-display font-extrabold text-3xl mt-1" style={{ color: math.galla >= 0 ? 'var(--primary)' : 'var(--danger)' }}>
              <INRTicker value={math.galla} />
            </p>
            <label className="block mt-3">
              <span className="text-[10px] font-semibold" style={{ color: 'var(--muted)' }}>{t('opening_cash')}</span>
              <input
                className="input-base mt-0.5 !py-1.5 text-sm"
                type="number"
                value={opening}
                onChange={(e) => {
                  const v = Number(e.target.value) || 0;
                  setOpening(v);
                  localStorage.setItem('rp_opening_cash', String(v));
                }}
              />
            </label>
            <p className="text-[10px] mt-2 leading-relaxed" style={{ color: 'var(--muted)' }}>
              {t('opening_cash')} + {t('cash')} + {t('vasooli')} − {t('todays_expense')} − {t('stock_added')}
            </p>
          </SpotlightCard>

          {/* Profit breakdown — hidden when cost/profit visibility is restricted */}
          {showCosts && (
            <SpotlightCard className="card p-5">
              <p className="text-[11px] font-bold flex items-center gap-1.5" style={{ color: 'var(--muted)' }}>
                <TrendingUp size={13} /> {t('net_profit')}
              </p>
              <p className="font-display font-extrabold text-3xl mt-1" style={{ color: 'var(--primary)' }}>
                <INRTicker value={math.netProfit} />
              </p>
              <div className="mt-2 space-y-1">
                {sales.map((s) => (
                  <div key={s.id} className="flex justify-between text-[11px]">
                    <span className="truncate" style={{ color: 'var(--muted)' }}>{s.item_name}</span>
                    <span className="shrink-0 ml-2">
                      <span style={{ color: 'var(--text)' }}>{formatINR(Number(s.actual_sold_price) * s.qty)}</span>
                      <span style={{ color: 'var(--muted)' }}> − {formatINR(Number(s.cost_price) * s.qty)}</span>
                      <span className="font-bold" style={{ color: 'var(--primary)' }}> = {formatINR(Number(s.profit_amount))}</span>
                    </span>
                  </div>
                ))}
                {sales.length === 0 && <p className="text-[11px]" style={{ color: 'var(--muted)' }}>{t('nothing_yet')}</p>}
              </div>
            </SpotlightCard>
          )}
        </div>
      )}

      <AddExpenseModal open={expenseOpen} onClose={onExpenseClose} storeId={storeId} userId={userId} onDone={(m) => { onToast(m); refresh(); }} />
    </div>
  );
}

function AddExpenseModal({ open, onClose, storeId, userId, onDone }: {
  open: boolean; onClose: () => void; storeId: string | null; userId: string | null; onDone: (m: string) => void;
}) {
  const { t } = useUI();
  const [amount, setAmount] = useState('');
  const [cat, setCat] = useState('Misc');
  const [mode, setMode] = useState<'cash' | 'online'>('cash');
  const [desc, setDesc] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) { setAmount(''); setCat('Misc'); setMode('cash'); setDesc(''); }
  }, [open]);

  const submit = async () => {
    if (!storeId || !(Number(amount) > 0)) return;
    setBusy(true);
    const { error } = await supabase.from('daily_expenses').insert({
      store_id: storeId, amount: Number(amount), category: cat,
      description: desc.trim() || null, payment_mode: mode,
      expense_date: new Date().toISOString().slice(0, 10), created_by: userId,
    });
    setBusy(false);
    if (!error) { onDone(t('expense_saved')); onClose(); }
  };

  return (
    <GlassModal open={open} onClose={onClose} title={t('add_expense')}>
      <div className="space-y-4">
        <div>
          <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>Category</span>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {EXPENSE_CATS.map((c) => (
              <button key={c.id} onClick={() => setCat(c.id)}
                className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold border transition-all"
                style={{
                  borderColor: cat === c.id ? 'var(--primary)' : 'var(--border)',
                  background: cat === c.id ? 'color-mix(in srgb, var(--primary) 12%, transparent)' : 'transparent',
                  color: cat === c.id ? 'var(--primary)' : 'var(--muted)',
                }}>
                {c.icon} {t(c.key)}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('amount')}</span>
            <input className="input-base mt-1" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <div>
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>Payment</span>
            <div className="grid grid-cols-2 gap-2 mt-1">
              {(['cash', 'online'] as const).map((m) => (
                <button key={m} onClick={() => setMode(m)}
                  className="py-2 rounded-xl border text-xs font-semibold capitalize"
                  style={{
                    borderColor: mode === m ? 'var(--primary)' : 'var(--border)',
                    color: mode === m ? 'var(--primary)' : 'var(--muted)',
                  }}>
                  {t(m)}
                </button>
              ))}
            </div>
          </div>
        </div>
        <label className="block">
          <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('detail_l')} ({t('optional')})</span>
          <input className="input-base mt-1" value={desc} onChange={(e) => setDesc(e.target.value)} />
        </label>
        <MagneticButton shimmer className="w-full" loading={busy} onClick={submit}>
          {t('add_expense')} · {formatINR(Number(amount) || 0)}
        </MagneticButton>
      </div>
    </GlassModal>
  );
}
