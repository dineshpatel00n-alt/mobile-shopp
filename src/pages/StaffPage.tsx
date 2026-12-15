import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Users, Plus, Power, KeyRound, Pencil } from 'lucide-react';
import { GlassModal } from '@/components/ui/GlassModal';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { useUI } from '@/context/UIContext';
import { supabase } from '@/lib/supabase';
import { hashPassword } from '@/lib/password';
import { STAFF_PERMISSIONS } from '@/lib/permissions';
import { useAuth } from '@/context/AuthContext';
import type { AppUser, Store } from '@/lib/types';

export function StaffPage({ onToast }: { onToast: (m: string) => void }) {
  const { t } = useUI();
  const { user, store } = useAuth();
  const [staff, setStaff] = useState<AppUser[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AppUser | null>(null);
  const maxStaff = Number(store?.feature_flags?.max_staff ?? 5);
  const atLimit = staff.length >= maxStaff;

  const refresh = async () => {
    if (!user?.store_id) return;
    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('store_id', user.store_id)
      .eq('role', 'staff')
      .order('created_at', { ascending: true });
    setStaff(data ?? []);
  };

  useEffect(() => { refresh(); }, [user?.store_id]);

  return (
    <div className="pb-24">
      <div className="flex items-center justify-between px-4 pt-4">
        <h1 className="font-display font-extrabold text-xl flex items-center gap-2">
          <Users size={20} style={{ color: 'var(--primary)' }} /> {t('staff')}
        </h1>
        <MagneticButton
          onClick={() => { setEditing(null); setOpen(true); }}
          className="!px-4 !py-2"
          disabled={atLimit}
        >
          <Plus size={16} /> {atLimit ? `${t('max_staff')}: ${maxStaff}` : t('add_staff')}
        </MagneticButton>
      </div>

      <div className="px-4 mt-4 space-y-2.5">
        {staff.length === 0 && (
          <p className="text-sm text-center py-12" style={{ color: 'var(--muted)' }}>{t('no_staff')}</p>
        )}
        {staff.map((s, i) => (
          <motion.div key={s.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.2) }}>
            <SpotlightCard className="card p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold"
                  style={{ background: 'color-mix(in srgb, var(--primary) 12%, transparent)', color: 'var(--primary)' }}>
                  {s.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold truncate">{s.name}</p>
                  <p className="text-[11px]" style={{ color: 'var(--muted)' }}>{s.phone}</p>
                </div>
                <span className="text-[10px] px-2 py-1 rounded-full font-bold shrink-0"
                  style={{
                    color: s.is_active ? 'var(--primary)' : 'var(--danger)',
                    background: `color-mix(in srgb, ${s.is_active ? 'var(--primary)' : 'var(--danger)'} 12%, transparent)`,
                  }}>
                  {s.is_active ? t('active_l') : t('inactive_l')}
                </span>
                <button onClick={() => { setEditing(s); setOpen(true); }} className="p-2" style={{ color: 'var(--muted)' }}><Pencil size={15} /></button>
                <button
                  onClick={async () => { await supabase.from('users').update({ is_active: !s.is_active }).eq('id', s.id); refresh(); }}
                  className="p-2"
                  style={{ color: s.is_active ? 'var(--danger)' : 'var(--primary)' }}
                ><Power size={15} /></button>
              </div>
            </SpotlightCard>
          </motion.div>
        ))}
      </div>

      <StaffModal
        open={open}
        editing={editing}
        storeId={user?.store_id ?? null}
        maxStaff={maxStaff}
        currentCount={staff.length}
        onClose={() => { setOpen(false); setEditing(null); }}
        onDone={(m) => { onToast(m); refresh(); }}
      />
    </div>
  );
}

function StaffModal({ open, editing, storeId, maxStaff, currentCount, onClose, onDone }: {
  open: boolean;
  editing: AppUser | null;
  storeId: string | null;
  maxStaff: number;
  currentCount: number;
  onClose: () => void;
  onDone: (m: string) => void;
}) {
  const { t } = useUI();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [perms, setPerms] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setName(editing?.name || '');
      setPhone(editing?.phone || '');
      setPassword('');
      setPerms(editing?.permissions ?? {});
    }
  }, [open, editing]);

  const submit = async () => {
    if (!storeId || !name.trim()) return;
    setBusy(true);
    if (editing) {
      const updates: Record<string, unknown> = { name: name.trim(), phone, permissions: perms };
      if (password.length >= 4) updates.password_hash = await hashPassword(password);
      const { error } = await supabase.from('users').update(updates).eq('id', editing.id);
      if (!error) onDone(t('staff_saved'));
    } else {
      if (password.length < 4) { setBusy(false); return; }
      if (currentCount >= maxStaff) { setBusy(false); onDone(t('max_staff') + ': ' + maxStaff); onClose(); return; }
      const hash = await hashPassword(password);
      const { error } = await supabase.from('users').insert({
        store_id: storeId, name: name.trim(), phone, password_hash: hash,
        role: 'staff', permissions: perms, is_active: true,
      });
      if (!error) onDone(t('staff_saved'));
    }
    setBusy(false);
    onClose();
  };

  return (
    <GlassModal open={open} onClose={onClose} title={editing ? t('edit') : t('add_staff')} wide>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('owner_name')}</span>
            <input className="input-base mt-1" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('phone_number')}</span>
            <input className="input-base mt-1" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} />
          </label>
        </div>
        <label className="block">
          <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>
            {editing ? `${t('reset_pw')} (${t('optional')})` : t('password')}
          </span>
          <div className="relative mt-1">
            <KeyRound size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
            <input className="input-base pl-9" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
        </label>

        <div>
          <span className="text-xs font-bold" style={{ color: 'var(--muted)' }}>{t('permissions')}</span>
          <div className="mt-2 space-y-1.5">
            {STAFF_PERMISSIONS.map((p) => (
              <button
                key={p}
                onClick={() => setPerms((prev) => ({ ...prev, [p]: !prev[p] }))}
                className="w-full flex items-center justify-between rounded-xl px-3 py-2.5 transition-all border"
                style={{
                  borderColor: perms[p] ? 'var(--primary)' : 'var(--border)',
                  background: perms[p] ? 'color-mix(in srgb, var(--primary) 8%, transparent)' : 'transparent',
                }}
              >
                <span className="text-xs font-semibold" style={{ color: perms[p] ? 'var(--primary)' : 'var(--muted)' }}>
                  {t(p)}
                </span>
                <span
                  className="w-9 h-5 rounded-full relative transition-colors"
                  style={{ background: perms[p] ? 'var(--primary)' : 'var(--surface-2)' }}
                >
                  <span
                    className="absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all"
                    style={{ left: perms[p] ? '18px' : '2px' }}
                  />
                </span>
              </button>
            ))}
          </div>
        </div>

        <MagneticButton
          shimmer className="w-full" loading={busy}
          disabled={!name.trim() || phone.length !== 10 || (!editing && password.length < 4)}
          onClick={submit}
        >
          {editing ? t('save') : t('add_staff')}
        </MagneticButton>
      </div>
    </GlassModal>
  );
}
