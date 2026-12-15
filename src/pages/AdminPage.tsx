import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Store as StoreIcon, Users, Package, ShieldCheck, Power, Search,
  Settings2, Megaphone, Palette,
} from 'lucide-react';
import { AdminShell } from '@/components/shell/AppShell';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { GlassModal } from '@/components/ui/GlassModal';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { INRTicker } from '@/components/ui/NumberTicker';
import { supabase } from '@/lib/supabase';
import { formatINR } from '@/lib/i18n';
import { useUI } from '@/context/UIContext';
import type { Store, AppUser, PlatformSettings } from '@/lib/types';

const FLAGS = [
  { id: 'repair_jobs', key: 'flag_repairs' },
  { id: 'udhaari', key: 'flag_udhaari' },
  { id: 'reports', key: 'flag_reports' },
  { id: 'custom_logo', key: 'flag_logo' },
] as const;

export function AdminPage() {
  const { t } = useUI();
  const [stores, setStores] = useState<Store[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [items, setItems] = useState<{ store_id: string; stock_qty: number; purchase_price: number }[]>([]);
  const [sales, setSales] = useState<{ id: string }[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [toggleStore, setToggleStore] = useState<Store | null>(null);
  const [flagsStore, setFlagsStore] = useState<Store | null>(null);
  const [flagDraft, setFlagDraft] = useState<Record<string, boolean>>({});
  const [maxStaff, setMaxStaff] = useState('5');
  const [search, setSearch] = useState('');
  const [platName, setPlatName] = useState('');
  const [platLogo, setPlatLogo] = useState('');
  const [bOpen, setBOpen] = useState(false);
  const [bTitle, setBTitle] = useState('');
  const [bMsg, setBMsg] = useState('');
  const [bTarget, setBTarget] = useState<'all' | string>('all');
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    const [s, u, i, tx, ps] = await Promise.all([
      supabase.from('stores').select('*').order('created_at', { ascending: false }),
      supabase.from('users').select('*'),
      supabase.from('inventory_items').select('store_id, stock_qty, purchase_price'),
      supabase.from('sales_transactions').select('id'),
      supabase.from('platform_settings').select('*').limit(1).maybeSingle(),
    ]);
    setStores(s.data ?? []); setUsers(u.data ?? []); setItems(i.data ?? []);
    setSales(tx.data ?? []);
    if (ps.data) { setSettings(ps.data); setPlatName(ps.data.platform_name); setPlatLogo(ps.data.default_logo_url || ''); }
  };

  useEffect(() => { refresh(); }, []);

  const doToggle = async () => {
    if (!toggleStore) return;
    setBusy(true);
    await supabase.from('stores').update({ is_active: !toggleStore.is_active }).eq('id', toggleStore.id);
    setBusy(false); setToggleStore(null); refresh();
  };

  const openFlags = (s: Store) => {
    setFlagDraft({
      repair_jobs: s.feature_flags?.repair_jobs !== false,
      udhaari: s.feature_flags?.udhaari !== false,
      reports: s.feature_flags?.reports !== false,
      custom_logo: s.feature_flags?.custom_logo !== false,
    });
    setMaxStaff(String(s.feature_flags?.max_staff ?? 5));
    setFlagsStore(s);
  };

  const saveFlags = async () => {
    if (!flagsStore) return;
    setBusy(true);
    await supabase.from('stores').update({
      feature_flags: { ...flagDraft, max_staff: Number(maxStaff) || 5 },
    }).eq('id', flagsStore.id);
    setBusy(false); setFlagsStore(null); refresh();
  };

  const saveBranding = async () => {
    if (!settings) return;
    setBusy(true);
    await supabase.from('platform_settings').update({
      platform_name: platName.trim() || 'RepairPay',
      default_logo_url: platLogo.trim() || null,
    }).eq('id', settings.id);
    setBusy(false); refresh();
  };

  const sendBroadcast = async () => {
    if (!bTitle.trim()) return;
    setBusy(true);
    const targets = bTarget === 'all' ? stores.filter((s) => s.is_active) : stores.filter((s) => s.id === bTarget);
    await Promise.all(targets.map((s) =>
      supabase.from('notifications').insert({
        store_id: s.id, type: 'broadcast', title: bTitle.trim(), message: bMsg.trim() || null,
      })
    ));
    setBusy(false); setBOpen(false); setBTitle(''); setBMsg('');
  };

  const valueFor = (sid: string) =>
    items.filter((i) => i.store_id === sid).reduce((a, i) => a + Number(i.stock_qty) * Number(i.purchase_price), 0);

  const staffCount = (sid: string) => users.filter((u) => u.store_id === sid && u.role === 'staff').length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return stores;
    return stores.filter((s) =>
      s.shop_name.toLowerCase().includes(q) ||
      s.store_code.toLowerCase().includes(q) ||
      s.owner_name.toLowerCase().includes(q) ||
      (s.phone || '').includes(q)
    );
  }, [stores, search]);

  const activeCount = stores.filter((s) => s.is_active).length;
  const staffUsers = users.filter((u) => u.role === 'staff').length;

  return (
    <AdminShell>
      <div className="p-4 pb-16">
        <h1 className="font-display font-extrabold text-xl flex items-center gap-2">
          <ShieldCheck size={22} style={{ color: 'var(--primary)' }} /> Super Admin
        </h1>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
          {[
            { icon: StoreIcon, label: t('shop_registry'), v: stores.length },
            { icon: ShieldCheck, label: t('active_l'), v: activeCount },
            { icon: Users, label: t('staff_users'), v: staffUsers },
            { icon: Package, label: t('transactions_l'), v: sales.length },
          ].map((k, i) => (
            <motion.div key={k.label} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <SpotlightCard className="card p-4 h-full">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ background: 'color-mix(in srgb, var(--primary) 12%, transparent)', color: 'var(--primary)' }}>
                  <k.icon size={15} />
                </div>
                <p className="text-[11px] font-semibold mt-2" style={{ color: 'var(--muted)' }}>{k.label}</p>
                <p className="font-display font-extrabold text-xl" style={{ color: 'var(--primary)' }}>
                  <INRTicker value={k.v} />
                </p>
              </SpotlightCard>
            </motion.div>
          ))}
        </div>

        {/* Branding + Broadcast */}
        <div className="grid lg:grid-cols-2 gap-3 mt-4">
          <SpotlightCard className="card p-4">
            <p className="text-xs font-bold flex items-center gap-1.5 mb-3" style={{ color: 'var(--muted)' }}>
              <Palette size={13} /> Platform Branding
            </p>
            <div className="space-y-2">
              <input className="input-base" placeholder="Platform name" value={platName} onChange={(e) => setPlatName(e.target.value)} />
              <input className="input-base" placeholder="Default logo URL" value={platLogo} onChange={(e) => setPlatLogo(e.target.value)} />
              <MagneticButton className="w-full !py-2 !text-xs" loading={busy} onClick={saveBranding}>{t('save')}</MagneticButton>
            </div>
          </SpotlightCard>
          <SpotlightCard className="card p-4">
            <p className="text-xs font-bold flex items-center gap-1.5 mb-3" style={{ color: 'var(--muted)' }}>
              <Megaphone size={13} /> {t('broadcast')}
            </p>
            <MagneticButton className="w-full !py-2 !text-xs" onClick={() => setBOpen(true)}>
              <Megaphone size={14} /> {t('send_b')}
            </MagneticButton>
          </SpotlightCard>
        </div>

        {/* Registry */}
        <div className="mt-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-bold text-base">{t('shop_registry')}</h2>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
              <input className="input-base !py-1.5 !pl-9 text-xs !w-52" placeholder={t('search_shop')} value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2.5">
            {filtered.map((s, i) => (
              <motion.div key={s.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.2) }}>
                <SpotlightCard className="card p-4 flex flex-wrap items-center gap-3">
                  <div className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center shrink-0 font-bold"
                    style={{ background: 'linear-gradient(135deg, var(--primary), var(--accent))', color: '#fff' }}>
                    {s.logo_url ? <img src={s.logo_url} className="w-full h-full object-cover" alt="" /> : s.shop_name.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate">{s.shop_name}</p>
                    <p className="text-[11px]" style={{ color: 'var(--muted)' }}>
                      {s.store_code} · {s.owner_name} · {s.phone} · {t('joined')} {new Date(s.created_at).toLocaleDateString('en-IN')} · {staffCount(s.id)} staff · {formatINR(valueFor(s.id))}
                    </p>
                  </div>
                  <span className="text-[10px] px-2 py-1 rounded-full font-bold shrink-0"
                    style={{
                      color: s.is_active ? 'var(--primary)' : 'var(--danger)',
                      background: `color-mix(in srgb, ${s.is_active ? 'var(--primary)' : 'var(--danger)'} 12%, transparent)`,
                    }}>
                    {s.is_active ? t('active_l') : t('inactive_l')}
                  </span>
                  <button onClick={() => openFlags(s)} className="p-2" style={{ color: 'var(--muted)' }} aria-label={t('feature_flags')}><Settings2 size={16} /></button>
                  <button onClick={() => setToggleStore(s)} className="p-2" style={{ color: s.is_active ? 'var(--danger)' : 'var(--primary)' }} aria-label="Toggle"><Power size={16} /></button>
                </SpotlightCard>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Suspend confirm */}
      <GlassModal open={!!toggleStore} onClose={() => setToggleStore(null)} title={toggleStore?.shop_name || ''}>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          {toggleStore?.is_active
            ? 'Suspend this shop? Owner AND all staff will be blocked from logging in instantly.'
            : 'Reactivate this shop? Login will be allowed again.'}
        </p>
        <MagneticButton className="w-full mt-4" variant={toggleStore?.is_active ? 'danger' : 'primary'} loading={busy} onClick={doToggle}>
          {toggleStore?.is_active ? 'Suspend Shop' : 'Reactivate Shop'}
        </MagneticButton>
      </GlassModal>

      {/* Feature flags */}
      <GlassModal open={!!flagsStore} onClose={() => setFlagsStore(null)} title={`${t('feature_flags')} — ${flagsStore?.shop_name || ''}`}>
        <div className="space-y-2">
          {FLAGS.map((f) => (
            <button key={f.id} onClick={() => setFlagDraft((p) => ({ ...p, [f.id]: !p[f.id] }))}
              className="w-full flex items-center justify-between rounded-xl px-3 py-2.5 border transition-all"
              style={{
                borderColor: flagDraft[f.id] ? 'var(--primary)' : 'var(--border)',
                background: flagDraft[f.id] ? 'color-mix(in srgb, var(--primary) 8%, transparent)' : 'transparent',
              }}>
              <span className="text-xs font-semibold" style={{ color: flagDraft[f.id] ? 'var(--primary)' : 'var(--muted)' }}>{t(f.key)}</span>
              <span className="w-9 h-5 rounded-full relative transition-colors" style={{ background: flagDraft[f.id] ? 'var(--primary)' : 'var(--surface-2)' }}>
                <span className="absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all" style={{ left: flagDraft[f.id] ? '18px' : '2px' }} />
              </span>
            </button>
          ))}
          <label className="block pt-2">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('max_staff')}</span>
            <input className="input-base mt-1" type="number" value={maxStaff} onChange={(e) => setMaxStaff(e.target.value)} />
          </label>
          <MagneticButton shimmer className="w-full" loading={busy} onClick={saveFlags}>{t('save')}</MagneticButton>
        </div>
      </GlassModal>

      {/* Broadcast */}
      <GlassModal open={bOpen} onClose={() => setBOpen(false)} title={t('send_b')}>
        <div className="space-y-4">
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>Title</span>
            <input className="input-base mt-1" value={bTitle} onChange={(e) => setBTitle(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>Message</span>
            <textarea className="input-base mt-1" rows={3} value={bMsg} onChange={(e) => setBMsg(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>Target</span>
            <select className="input-base mt-1" value={bTarget} onChange={(e) => setBTarget(e.target.value)}>
              <option value="all">All active shops</option>
              {stores.filter((s) => s.is_active).map((s) => (
                <option key={s.id} value={s.id}>{s.shop_name}</option>
              ))}
            </select>
          </label>
          <MagneticButton shimmer className="w-full" loading={busy} onClick={sendBroadcast}>
            <Megaphone size={15} /> {t('send_b')}
          </MagneticButton>
        </div>
      </GlassModal>
    </AdminShell>
  );
}
