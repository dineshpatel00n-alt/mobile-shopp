import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ShoppingCart, TrendingUp, Wallet, PackagePlus, Boxes, Wrench, BookOpenText } from 'lucide-react';
import { INRTicker } from '@/components/ui/NumberTicker';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useUI } from '@/context/UIContext';
import { useDashboardData, useInventory, todayStr } from '@/lib/dataHooks';
import { formatINR } from '@/lib/i18n';
import { GlassModal } from '@/components/ui/GlassModal';
import { SearchBar } from '@/components/inventory/SearchBar';
import { SellModal } from '@/components/inventory/SellModal';
import type { InventoryItem } from '@/lib/types';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useEffect } from 'react';

export function DashboardPage({
  storeId, userId, onToast,
}: {
  storeId: string | null;
  userId: string | null;
  onToast: (msg: string) => void;
}) {
  const { t } = useUI();
  const nav = useNavigate();
  const { sales, expenses, purchases, loading, refresh } = useDashboardData(storeId);
  const { items, refresh: refreshItems } = useInventory(storeId);
  const [quickSaleOpen, setQuickSaleOpen] = useState(false);
  const [sellItem, setSellItem] = useState<InventoryItem | null>(null);
  const [vasooliToday, setVasooliToday] = useState(0);
  const today = todayStr();

  useEffect(() => {
    if (!storeId) return;
    supabase
      .from('udhaari_payments')
      .select('amount_paid')
      .eq('store_id', storeId)
      .eq('payment_date', today)
      .then(({ data }) => setVasooliToday((data ?? []).reduce((a, v) => a + Number(v.amount_paid), 0)));
  }, [storeId, today]);

  const kpi = useMemo(() => {
    const todaySales = sales.filter((s) => s.sale_date === today);
    const cashInToday = todaySales.filter((s) => s.payment_mode !== 'udhaari')
      .reduce((a, s) => a + Number(s.actual_sold_price) * s.qty, 0);
    const profitToday = todaySales.reduce((a, s) => a + Number(s.profit_amount), 0);
    const expenseToday = expenses.filter((e) => e.expense_date === today).reduce((a, e) => a + Number(e.amount), 0);
    const maalAaya = purchases.filter((p) => p.purchase_date === today).reduce((a, p) => a + Number(p.total_cost), 0);
    const invValue = items.reduce((a, i) => a + i.stock_qty * Number(i.purchase_price), 0);
    const directIncome = todaySales.filter((s) => s.sale_type === 'direct_item').reduce((a, s) => a + Number(s.actual_sold_price) * s.qty, 0);
    const repairIncome = todaySales.filter((s) => s.sale_type === 'repair_job').reduce((a, s) => a + Number(s.actual_sold_price) * s.qty, 0);
    // Today's Sale = Cash + Online + Vasooli collected (new udhaari given NOT counted)
    const totalSale = cashInToday + vasooliToday;
    return { totalSale, profitToday, expenseToday, maalAaya, invValue, directIncome, repairIncome };
  }, [sales, expenses, purchases, items, today, vasooliToday]);

  const trend = useMemo(() => {
    const days: { day: string; label: string; sales: number; expense: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = d.toISOString().slice(0, 10);
      days.push({
        day: ds,
        label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
        sales: sales.filter((s) => s.sale_date === ds).reduce((a, s) => a + Number(s.actual_sold_price) * s.qty, 0),
        expense: expenses.filter((e) => e.expense_date === ds).reduce((a, e) => a + Number(e.amount), 0),
      });
    }
    return days;
  }, [sales, expenses]);

  const cards = [
    { icon: ShoppingCart, label: t('todays_sale'), value: kpi.totalSale, color: 'var(--primary)', delay: 0 },
    { icon: TrendingUp, label: t('todays_profit'), value: kpi.profitToday, color: '#5F8D76', delay: 0.05 },
    { icon: Wallet, label: t('todays_expense'), value: kpi.expenseToday, color: 'var(--danger)', delay: 0.1 },
    { icon: PackagePlus, label: t('stock_added'), value: kpi.maalAaya, color: 'var(--warn)', delay: 0.15 },
    { icon: Boxes, label: t('inv_value'), value: kpi.invValue, color: 'var(--primary)', delay: 0.2 },
  ];

  const quickActions = [
    { id: 'quick_sale', label: t('quick_sale'), icon: ShoppingCart, action: () => setQuickSaleOpen(true) },
    { id: 'inventory', label: t('add_stock'), icon: PackagePlus, action: () => nav('/app/inventory') },
    { id: 'repair', label: t('repair_job'), icon: Wrench, action: () => nav('/app/repair-jobs') },
    { id: 'udhaari', label: t('add_udhaari'), icon: BookOpenText, action: () => nav('/app/udhaari') },
    { id: 'expense', label: t('add_expense'), icon: Wallet, action: () => nav('/app/daily-diary') },
  ];

  const done = (msg: string) => {
    onToast(msg);
    refresh();
    refreshItems();
  };

  if (loading) {
    return (
      <div className="p-4 pb-24 space-y-3">
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-28 rounded-3xl" />)}
      </div>
    );
  }

  const splitData = [
    { name: 'Direct', value: kpi.directIncome, color: 'var(--primary)' },
    { name: t('repair_job'), value: kpi.repairIncome, color: 'var(--warn)' },
  ];

  return (
    <div className="pb-28">
      <div className="px-4 pt-4 flex items-center justify-between">
        <div>
          <h1 className="font-display font-extrabold text-xl">{t('dashboard')}</h1>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}</p>
        </div>
      </div>

      {/* KPI Bento */}
      <div className="px-4 mt-4 grid grid-cols-2 lg:grid-cols-3 gap-3">
        {cards.map((c) => (
          <motion.div key={c.label} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: c.delay }}>
            <SpotlightCard className="card p-4 h-full">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ background: `color-mix(in srgb, ${c.color} 14%, transparent)`, color: c.color }}>
                  <c.icon size={15} />
                </div>
              </div>
              <p className="text-[11px] font-semibold mt-2.5 leading-tight" style={{ color: 'var(--muted)' }}>{c.label}</p>
              <p className="font-display font-extrabold text-xl mt-0.5" style={{ color: c.color }}>
                <INRTicker value={c.value} />
              </p>
            </SpotlightCard>
          </motion.div>
        ))}

        {/* Direct vs Repair split badge card */}
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <SpotlightCard className="card p-4 h-full">
            <p className="text-[11px] font-semibold" style={{ color: 'var(--muted)' }}>{t('direct_vs_repair')}</p>
            <div className="flex items-center gap-2 mt-2.5 h-10">
              <ResponsiveContainer width="50%" height="100%">
                <PieChart>
                  <Pie data={splitData} dataKey="value" innerRadius={12} outerRadius={20} paddingAngle={3}>
                    {splitData.map((d, i) => <Cell key={i} fill={d.color} stroke="none" />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="text-[10px] space-y-1">
                <p style={{ color: 'var(--primary)' }}>■ {formatINR(kpi.directIncome)}</p>
                <p style={{ color: 'var(--warn)' }}>■ {formatINR(kpi.repairIncome)}</p>
              </div>
            </div>
          </SpotlightCard>
        </motion.div>
      </div>

      {/* Trend chart */}
      <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="px-4 mt-3">
        <SpotlightCard className="card p-4">
          <p className="text-xs font-bold mb-3" style={{ color: 'var(--muted)' }}>{t('sales_vs_expense')}</p>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={trend} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gSales" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4A7C59" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="#4A7C59" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gExp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#D96B6B" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#D96B6B" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 9, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }}
                formatter={(v: unknown) => formatINR(Number(v))}
              />
              <Area type="monotone" dataKey="sales" stroke="#4A7C59" strokeWidth={2.5} fill="url(#gSales)" name="Sales" />
              <Area type="monotone" dataKey="expense" stroke="#D96B6B" strokeWidth={2} fill="url(#gExp)" name="Expense" />
            </AreaChart>
          </ResponsiveContainer>
        </SpotlightCard>
      </motion.div>

      {/* Quick actions */}
      <div className="px-4 mt-4 grid grid-cols-2 gap-3">
        {quickActions.map((qa, i) => (
          <motion.button
            key={qa.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.35 + i * 0.05 }}
            whileTap={{ scale: 0.96 }}
            onClick={qa.action}
            className="card p-4 flex items-center gap-3 text-left"
          >
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'var(--primary)', color: '#fff' }}>
              <qa.icon size={16} />
            </div>
            <span className="text-sm font-bold">{qa.label}</span>
          </motion.button>
        ))}
      </div>

      {/* Quick Sale modal with universal search */}
      <GlassModal open={quickSaleOpen} onClose={() => setQuickSaleOpen(false)} title={t('quick_sale')}>
        <SearchBar items={items} onSelect={(item) => { setQuickSaleOpen(false); setSellItem(item); }} autoFocus />
      </GlassModal>
      <SellModal item={sellItem} storeId={storeId} userId={userId} onClose={() => setSellItem(null)} onDone={done} />
    </div>
  );
}
