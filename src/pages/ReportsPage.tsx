import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3, PackagePlus, Boxes, ShoppingCart, BookOpenText, Wallet,
  TrendingUp, FileDown, FileSpreadsheet, Wrench,
} from 'lucide-react';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { INRTicker } from '@/components/ui/NumberTicker';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { useUI } from '@/context/UIContext';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { can } from '@/lib/permissions';
import { formatINR } from '@/lib/i18n';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
} from 'recharts';
import type { DailyExpense, InventoryItem, SalesTransaction, StockPurchase, UdhaariEntry } from '@/lib/types';
import { cn } from '@/lib/cn';

type Preset = 'today' | 'last7' | 'month' | 'custom';

const CAT_COLORS = ['var(--primary)', 'var(--warn)', 'var(--danger)', '#5F8D76', '#A3C9A8', '#8FA89C', '#D99B4E'];

export function ReportsPage({ onToast }: { onToast: (m: string) => void }) {
  const { t } = useUI();
  const { user, store } = useAuth();
  const showCosts = can(user, 'can_view_cost_and_profit');
  const [preset, setPreset] = useState<Preset>('today');
  const [fromD, setFromD] = useState(new Date().toISOString().slice(0, 10));
  const [toD, setToD] = useState(new Date().toISOString().slice(0, 10));
  const [catFilter, setCatFilter] = useState<'all' | 'accessory' | 'spare_part' | 'repair'>('all');
  const [sales, setSales] = useState<SalesTransaction[]>([]);
  const [expenses, setExpenses] = useState<DailyExpense[]>([]);
  const [purchases, setPurchases] = useState<StockPurchase[]>([]);
  const [udhaari, setUdhaari] = useState<UdhaariEntry[]>([]);
  const [items, setItems] = useState<InventoryItem[]>([]);

  useEffect(() => {
    if (preset === 'custom') return;
    const now = new Date();
    const to = now.toISOString().slice(0, 10);
    let from = to;
    if (preset === 'today') from = to;
    if (preset === 'last7') { const d = new Date(); d.setDate(d.getDate() - 6); from = d.toISOString().slice(0, 10); }
    if (preset === 'month') from = now.toISOString().slice(0, 7) + '-01';
    setFromD(from); setToD(to);
  }, [preset]);

  useEffect(() => {
    if (!user?.store_id) return;
    const sid = user.store_id;
    (async () => {
      const [s, x, p, u, i] = await Promise.all([
        supabase.from('sales_transactions').select('*').eq('store_id', sid).gte('sale_date', fromD).lte('sale_date', toD),
        supabase.from('daily_expenses').select('*').eq('store_id', sid).gte('expense_date', fromD).lte('expense_date', toD),
        supabase.from('stock_purchases').select('*').eq('store_id', sid).gte('purchase_date', fromD).lte('purchase_date', toD),
        supabase.from('udhaari_ledger').select('*').eq('store_id', sid),
        supabase.from('inventory_items').select('*').eq('store_id', sid),
      ]);
      setSales(s.data ?? []); setExpenses(x.data ?? []); setPurchases(p.data ?? []);
      setUdhaari(u.data ?? []); setItems(i.data ?? []);
    })();
  }, [user?.store_id, fromD, toD]);

  const ins = useMemo(() => {
    const filteredSales = catFilter === 'all' ? sales : catFilter === 'repair'
      ? sales.filter((s) => s.sale_type === 'repair_job')
      : sales.filter((s) => s.sale_type === 'direct_item' && items.find((i) => i.id === s.item_id)?.inventory_type === catFilter);

    const maal = purchases.reduce((a, p) => a + Number(p.total_cost), 0);
    const invValue = items.reduce((a, i) => a + Number(i.stock_qty) * Number(i.purchase_price), 0);
    const cash = filteredSales.filter((s) => s.payment_mode === 'cash').reduce((a, s) => a + Number(s.actual_sold_price) * s.qty, 0);
    const online = filteredSales.filter((s) => s.payment_mode === 'online').reduce((a, s) => a + Number(s.actual_sold_price) * s.qty, 0);
    const periodSale = cash + online;
    const totalUdhaariGiven = udhaari.filter((u) => u.udhaari_date >= fromD && u.udhaari_date <= toD).reduce((a, u) => a + Number(u.total_amount), 0);
    const totalPending = udhaari.filter((u) => u.status !== 'settled').reduce((a, u) => a + Number(u.total_amount) - Number(u.paid_amount), 0);
    const totalExp = expenses.reduce((a, e) => a + Number(e.amount), 0);
    const grossProfit = filteredSales.reduce((a, s) => a + Number(s.profit_amount), 0);
    const netProfit = grossProfit - totalExp;

    const catMap = new Map<string, number>();
    for (const e of expenses) {
      const k = e.category || 'Misc';
      catMap.set(k, (catMap.get(k) || 0) + Number(e.amount));
    }
    const catBreakdown = [...catMap.entries()].map(([k, v]) => ({ name: k, value: v }));

    const itemMap = new Map<string, { qty: number; rev: number }>();
    for (const s of filteredSales) {
      if (s.sale_type !== 'direct_item' || !s.item_name) continue;
      const cur = itemMap.get(s.item_name) || { qty: 0, rev: 0 };
      cur.qty += s.qty; cur.rev += Number(s.actual_sold_price) * s.qty;
      itemMap.set(s.item_name, cur);
    }
    const topItems = [...itemMap.entries()].map(([n, v]) => ({ name: n, ...v })).sort((a, b) => b.rev - a.rev).slice(0, 5);

    const modelMap = new Map<string, { qty: number; rev: number }>();
    for (const s of filteredSales) {
      if (s.sale_type !== 'repair_job' || !s.item_name) continue;
      const cur = modelMap.get(s.item_name) || { qty: 0, rev: 0 };
      cur.qty += 1; cur.rev += Number(s.actual_sold_price);
      modelMap.set(s.item_name, cur);
    }
    const topModels = [...modelMap.entries()].map(([n, v]) => ({ name: n, ...v })).sort((a, b) => b.rev - a.rev).slice(0, 5);

    return { maal, invValue, cash, online, periodSale, totalUdhaariGiven, totalPending, totalExp, catBreakdown, topItems, topModels, grossProfit, netProfit };
  }, [sales, expenses, purchases, udhaari, items, catFilter, fromD, toD]);

  const exportCSV = () => {
    const rows = [
      ['Report', `${fromD} → ${toD}`],
      ['Total Maal Aaya', ins.maal],
      ['Inventory Value', ins.invValue],
      ['Period Sale Cash', ins.cash],
      ['Period Sale Online', ins.online],
      ['Udhaari Given', ins.totalUdhaariGiven],
      ['Udhaari Pending', ins.totalPending],
      ['Total Expense', ins.totalExp],
      ['Gross Profit', ins.grossProfit],
      ['Net Profit', ins.netProfit],
      [],
      ['Category', 'Amount'],
      ...ins.catBreakdown.map((c) => [c.name, c.value]),
      [],
      ['Top Item', 'Units', 'Revenue'],
      ...ins.topItems.map((i) => [i.name, i.qty, i.rev]),
      [],
      ['Repaired Model', 'Jobs', 'Revenue'],
      ...ins.topModels.map((i) => [i.name, i.qty, i.rev]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `report-${fromD}-to-${toD}.csv`;
    a.click();
    onToast(t('export_csv') + ' ✓');
  };

  const exportPDF = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    const logoHtml = store?.logo_url ? `<img src="${store.logo_url}" style="width:56px;height:56px;border-radius:14px;object-fit:cover;" />` : '';
    w.document.write(`<!doctype html><html><head><title>${store?.shop_name || 'Report'} — ${fromD} → ${toD}</title>
      <style>body{font-family:system-ui;padding:32px;color:#1A2621}h1{margin:0;font-size:22px}
      table{width:100%;border-collapse:collapse;margin-top:18px}td{padding:8px 6px;border-bottom:1px solid #DCE6DF;font-size:14px}
      .r{text-align:right;font-weight:700}.head{display:flex;gap:14px;align-items:center}
      .muted{color:#5B6E64;font-size:12px}</style></head><body>
      <div class="head">${logoHtml}<div><h1>${store?.shop_name || 'Shop'}</h1>
      <p class="muted">${store?.store_code || ''} · ${fromD} → ${toD} · Owner: ${store?.owner_name || ''}</p></div></div>
      <table>
      <tr><td>Total Maal Aaya</td><td class="r">${formatINR(ins.maal)}</td></tr>
      <tr><td>Live Inventory Value</td><td class="r">${formatINR(ins.invValue)}</td></tr>
      <tr><td>Period Sale — Cash</td><td class="r">${formatINR(ins.cash)}</td></tr>
      <tr><td>Period Sale — Online/UPI</td><td class="r">${formatINR(ins.online)}</td></tr>
      <tr><td>Udhaari Given (period)</td><td class="r">${formatINR(ins.totalUdhaariGiven)}</td></tr>
      <tr><td>Udhaari Pending (all-time)</td><td class="r">${formatINR(ins.totalPending)}</td></tr>
      <tr><td>Total Expenses (Kharch)</td><td class="r">${formatINR(ins.totalExp)}</td></tr>
      <tr><td><b>Net Profit (Kitna Kamaya)</b></td><td class="r">${formatINR(ins.netProfit)}</td></tr>
      </table>
      <h3 style="margin-top:28px">Expense Breakdown</h3>
      <table>${ins.catBreakdown.map((c) => `<tr><td>${c.name}</td><td class="r">${formatINR(c.value)}</td></tr>`).join('')}</table>
      <h3 style="margin-top:28px">Top-Selling Items</h3>
      <table>${ins.topItems.map((i) => `<tr><td>${i.name}</td><td class="r">${i.qty} units · ${formatINR(i.rev)}</td></tr>`).join('')}</table>
      <h3 style="margin-top:28px">Most Repaired Models</h3>
      <table>${ins.topModels.map((i) => `<tr><td>${i.name}</td><td class="r">${i.qty} jobs · ${formatINR(i.rev)}</td></tr>`).join('')}</table>
      </body></html>`);
    w.document.close();
    w.print();
  };

  const cards = [
    ...(showCosts ? [
      { icon: PackagePlus, label: t('total_maal'), v: ins.maal, c: 'var(--warn)' },
      { icon: Boxes, label: t('inv_value'), v: ins.invValue, c: 'var(--primary)' },
    ] : []),
    { icon: ShoppingCart, label: t('period_sale'), v: ins.periodSale, c: 'var(--primary)' },
    { icon: BookOpenText, label: t('udhaari_pending_p'), v: ins.totalPending, c: 'var(--warn)' },
    { icon: Wallet, label: t('todays_expense'), v: ins.totalExp, c: 'var(--danger)' },
    ...(showCosts ? [
      { icon: TrendingUp, label: t('kitna_kamaya'), v: ins.netProfit, c: ins.netProfit >= 0 ? 'var(--primary)' : 'var(--danger)' },
    ] : []),
  ];

  return (
    <div className="pb-24">
      <div className="px-4 pt-4 flex items-center justify-between flex-wrap gap-2">
        <h1 className="font-display font-extrabold text-xl flex items-center gap-2">
          <BarChart3 size={20} style={{ color: 'var(--primary)' }} /> {t('reports_l')}
        </h1>
        <div className="flex gap-2">
          <MagneticButton variant="ghost" className="!py-2 !text-xs" onClick={exportPDF}><FileDown size={14} /> {t('export_pdf')}</MagneticButton>
          <MagneticButton variant="ghost" className="!py-2 !text-xs" onClick={exportCSV}><FileSpreadsheet size={14} /> {t('export_csv')}</MagneticButton>
        </div>
      </div>

      {/* Filter bar */}
      <div className="px-4 mt-4 space-y-2">
        <div className="flex gap-1.5 flex-wrap">
          {([
            { id: 'today', label: t('today') },
            { id: 'last7', label: t('last7') },
            { id: 'month', label: t('this_month') },
            { id: 'custom', label: t('custom') },
          ] as const).map((p) => (
            <button key={p.id} onClick={() => setPreset(p.id)}
              className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-all"
              style={{
                borderColor: preset === p.id ? 'var(--primary)' : 'var(--border)',
                color: preset === p.id ? 'var(--primary)' : 'var(--muted)',
                background: preset === p.id ? 'color-mix(in srgb, var(--primary) 10%, transparent)' : 'transparent',
              }}>
              {p.label}
            </button>
          ))}
        </div>
        {preset === 'custom' && (
          <div className="flex gap-2 items-center text-xs" style={{ color: 'var(--muted)' }}>
            {t('from_d')} <input type="date" className="input-base !w-auto !py-1.5 text-xs" value={fromD} onChange={(e) => setFromD(e.target.value)} />
            {t('to_d')} <input type="date" className="input-base !w-auto !py-1.5 text-xs" value={toD} onChange={(e) => setToD(e.target.value)} />
          </div>
        )}
        <div className="flex gap-1.5">
          {([
            { id: 'all', label: t('all') },
            { id: 'accessory', label: t('accessories') },
            { id: 'spare_part', label: t('spare_parts') },
            { id: 'repair', label: t('repair_jobs') },
          ] as const).map((c) => (
            <button key={c.id} onClick={() => setCatFilter(c.id)}
              className="px-3 py-1 rounded-full text-[11px] font-semibold border transition-all"
              style={{
                borderColor: catFilter === c.id ? 'var(--primary)' : 'var(--border)',
                color: catFilter === c.id ? 'var(--primary)' : 'var(--muted)',
              }}>
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Insight cards */}
      <div className="px-4 mt-4 grid grid-cols-2 lg:grid-cols-3 gap-3">
        {cards.map((c, i) => (
          <motion.div key={c.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <SpotlightCard className="card p-4 h-full">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ background: `color-mix(in srgb, ${c.c} 13%, transparent)`, color: c.c }}>
                <c.icon size={15} />
              </div>
              <p className="text-[11px] font-semibold mt-2 leading-tight" style={{ color: 'var(--muted)' }}>{c.label}</p>
              <p className="font-display font-extrabold text-xl" style={{ color: c.c }}>
                <INRTicker value={c.v} />
              </p>
            </SpotlightCard>
          </motion.div>
        ))}

        {/* Sale breakdown mini card */}
        <SpotlightCard className="card p-4 h-full">
          <p className="text-[11px] font-semibold" style={{ color: 'var(--muted)' }}>{t('period_sale')}</p>
          <div className="mt-2 space-y-1 text-xs">
            <div className="flex justify-between"><span style={{ color: 'var(--muted)' }}>{t('cash')}</span><span className="font-bold" style={{ color: 'var(--primary)' }}>{formatINR(ins.cash)}</span></div>
            <div className="flex justify-between"><span style={{ color: 'var(--muted)' }}>{t('online')}</span><span className="font-bold" style={{ color: '#5F8D76' }}>{formatINR(ins.online)}</span></div>
            <div className="flex justify-between"><span style={{ color: 'var(--muted)' }}>{t('udhaari_given_p')}</span><span className="font-bold" style={{ color: 'var(--warn)' }}>{formatINR(ins.totalUdhaariGiven)}</span></div>
          </div>
        </SpotlightCard>
      </div>

      {/* Expense donut + breakdown */}
      <div className="px-4 mt-3 grid lg:grid-cols-2 gap-3">
        <SpotlightCard className="card p-4">
          <p className="text-xs font-bold mb-2" style={{ color: 'var(--muted)' }}>{t('cat_wise')}</p>
          {ins.catBreakdown.length > 0 ? (
            <div className="flex items-center gap-3">
              <ResponsiveContainer width="45%" height={140}>
                <PieChart>
                  <Pie data={ins.catBreakdown} dataKey="value" innerRadius={28} outerRadius={55} paddingAngle={3}>
                    {ins.catBreakdown.map((_, i) => <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} stroke="none" />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }}
                    formatter={(v: unknown) => formatINR(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1 text-[11px] flex-1">
                {ins.catBreakdown.map((c, i) => (
                  <div key={c.name} className="flex justify-between">
                    <span style={{ color: 'var(--muted)' }}>■ {c.name}</span>
                    <span className="font-bold">{formatINR(c.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <p className="text-xs py-6 text-center" style={{ color: 'var(--muted)' }}>{t('nothing_yet')}</p>}
        </SpotlightCard>

        {/* Top items & repaired models */}
        <SpotlightCard className="card p-4">
          <p className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--muted)' }}>
            <Wrench size={12} /> {t('top_models')}
          </p>
          <div className="mt-2 space-y-1.5">
            {ins.topModels.length === 0 && <p className="text-xs" style={{ color: 'var(--muted)' }}>{t('nothing_yet')}</p>}
            {ins.topModels.map((m, i) => (
              <div key={m.name} className="flex items-center gap-2 text-xs">
                <span className="w-5 h-5 rounded-lg flex items-center justify-center font-bold shrink-0"
                  style={{ background: 'color-mix(in srgb, var(--primary) 12%, transparent)', color: 'var(--primary)', fontSize: 10 }}>
                  {i + 1}
                </span>
                <span className="truncate flex-1">{m.name}</span>
                <span className="shrink-0" style={{ color: 'var(--muted)' }}>{m.qty} · {formatINR(m.rev)}</span>
              </div>
            ))}
          </div>
        </SpotlightCard>
      </div>

      <div className="px-4 mt-3">
        <SpotlightCard className="card p-4">
          <p className="text-xs font-bold mb-2" style={{ color: 'var(--muted)' }}>{t('top_items')}</p>
          <div className="space-y-1.5">
            {ins.topItems.length === 0 && <p className="text-xs" style={{ color: 'var(--muted)' }}>{t('nothing_yet')}</p>}
            {ins.topItems.map((m, i) => (
              <div key={m.name} className="flex items-center gap-2 text-xs">
                <span className={cn('w-5 h-5 rounded-lg flex items-center justify-center font-bold shrink-0')}
                  style={{ background: 'color-mix(in srgb, var(--warn) 13%, transparent)', color: 'var(--warn)', fontSize: 10 }}>
                  {i + 1}
                </span>
                <span className="truncate flex-1">{m.name}</span>
                <span className="shrink-0" style={{ color: 'var(--muted)' }}>{m.qty} {t('units_sold')} · {formatINR(m.rev)}</span>
              </div>
            ))}
          </div>
        </SpotlightCard>
      </div>

      {/* Net profit summary */}
      {showCosts && (
        <div className="px-4 mt-3">
          <SpotlightCard className="card p-5">
            <p className="text-[11px] font-bold" style={{ color: 'var(--muted)' }}>{t('kitna_kamaya')}</p>
            <p className="font-display font-extrabold text-3xl mt-1" style={{ color: ins.netProfit >= 0 ? 'var(--primary)' : 'var(--danger)' }}>
              <INRTicker value={ins.netProfit} />
            </p>
            <p className="text-[11px] mt-1" style={{ color: 'var(--muted)' }}>
              {t('gross_profit')}: {formatINR(ins.grossProfit)} − {t('minus_expenses')}: {formatINR(ins.totalExp)}
            </p>
          </SpotlightCard>
        </div>
      )}
    </div>
  );
}
