import { useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { GlassModal } from '@/components/ui/GlassModal';
import { ShopLogo } from '@/components/ui/ShopLogo';
import { useUI } from '@/context/UIContext';
import { useAuth } from '@/context/AuthContext';
import { hashPassword } from '@/lib/password';
import { can } from '@/lib/permissions';
import {
  Moon, Sun, Volume2, VolumeX, Save, Camera, Trash2, KeyRound, ImagePlus,
} from 'lucide-react';

export function ProfilePage({ onToast }: { onToast?: (m: string) => void }) {
  const { t, dark, toggleDark, soundOn, toggleSound, lang, setLang } = useUI();
  const { user, store, signIn } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);

  const [ownerName, setOwnerName] = useState(user?.name || '');
  const [shopName, setShopName] = useState(store?.shop_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [logoUrl, setLogoUrl] = useState(store?.logo_url || '');
  const [busy, setBusy] = useState(false);

  const [pwOpen, setPwOpen] = useState(false);
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confPw, setConfPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwErr, setPwErr] = useState<string | null>(null);

  if (!user) return null;
  const showCosts = can(user, 'can_view_cost_and_profit');
  const logoAllowed = user.role === 'super_admin' || store?.feature_flags?.custom_logo !== false;

  const saveProfile = async () => {
    setBusy(true);
    if (store) {
      const { data } = await supabase
        .from('stores')
        .update({ shop_name: shopName.trim() || store.shop_name, logo_url: logoUrl.trim() || null })
        .eq('id', store.id)
        .select()
        .single();
      const { data: u } = await supabase
        .from('users')
        .update({ name: ownerName.trim() || user.name, phone })
        .eq('id', user.id)
        .select()
        .single();
      if (data && u) signIn({ user: u, store: data });
    }
    setBusy(false);
    onToast?.(t('profile_saved'));
  };

  const uploadLogo = async (f: File) => {
    setBusy(true);
    const ext = f.name.split('.').pop() || 'png';
    const path = `${store?.id || 'misc'}/logo-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('shop-logos').upload(path, f, { upsert: true });
    if (!error) {
      const { data: urlData } = supabase.storage.from('shop-logos').getPublicUrl(path);
      setLogoUrl(urlData.publicUrl);
    }
    setBusy(false);
  };

  const removeLogo = () => setLogoUrl('');

  const changePw = async () => {
    setPwErr(null);
    const curHash = await hashPassword(curPw);
    if (curHash !== user.password_hash) { setPwErr(t('pw_wrong')); return; }
    if (newPw.length < 4 || newPw !== confPw) return;
    setPwBusy(true);
    const hash = await hashPassword(newPw);
    const { data } = await supabase.from('users').update({ password_hash: hash }).eq('id', user.id).select().single();
    setPwBusy(false);
    if (data) { signIn({ user: data, store }); setPwOpen(false); onToast?.(t('pw_changed')); }
  };

  return (
    <div className="p-4 pb-28 max-w-md mx-auto">
      <h1 className="font-display font-extrabold text-xl mb-5">{t('profile')}</h1>

      {/* Logo + identity */}
      <div className="card p-5 flex flex-col items-center text-center">
        <div className="relative">
          <ShopLogo logoUrl={logoUrl || null} shopName={store?.shop_name || user.name} size={76} glow />
          {logoAllowed && (
            <button
              onClick={() => fileRef.current?.click()}
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full flex items-center justify-center text-white shadow-glass"
              style={{ background: 'var(--primary)' }}
              aria-label={t('upload_logo')}
            >
              <Camera size={14} />
            </button>
          )}
          <input
            ref={fileRef}
            type="file" accept="image/*" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadLogo(f); }}
          />
        </div>
        {logoUrl && logoAllowed && (
          <button onClick={removeLogo} className="text-[11px] mt-2 flex items-center gap-1 font-bold" style={{ color: 'var(--danger)' }}>
            <Trash2 size={11} /> {t('remove_logo')}
          </button>
        )}
        <p className="font-display font-bold text-lg mt-3">{store?.shop_name || user.name}</p>
        <p className="text-xs" style={{ color: 'var(--muted)' }}>{user.phone} · {user.role}</p>
        {store && (
          <p className="text-[11px] mt-1 px-2 py-0.5 rounded-full border" style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
            {t('shop_name')} code: {store.store_code}
          </p>
        )}
      </div>

      {/* Edit details */}
      <div className="card p-4 mt-4 space-y-3">
        <p className="text-xs font-bold" style={{ color: 'var(--muted)' }}>{t('edit')} — {t('owner_name')} / {t('shop_name')} / {t('phone_number')}</p>
        <label className="block">
          <span className="text-[11px]" style={{ color: 'var(--muted)' }}>{t('owner_name')}</span>
          <input className="input-base mt-0.5" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
        </label>
        <label className="block">
          <span className="text-[11px]" style={{ color: 'var(--muted)' }}>{t('shop_name')}</span>
          <input className="input-base mt-0.5" value={shopName} onChange={(e) => setShopName(e.target.value)} />
        </label>
        <label className="block">
          <span className="text-[11px]" style={{ color: 'var(--muted)' }}>{t('phone_number')}</span>
          <input className="input-base mt-0.5" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} />
        </label>
        <MagneticButton shimmer className="w-full" loading={busy} onClick={saveProfile}>
          <Save size={15} /> {t('save')}
        </MagneticButton>
      </div>

      {/* Change password */}
      <button onClick={() => setPwOpen(true)} className="card w-full p-4 mt-4 flex items-center justify-between">
        <span className="text-sm font-semibold flex items-center gap-2">
          <KeyRound size={16} style={{ color: 'var(--primary)' }} /> {t('change_password')}
        </span>
        <span className="text-xs font-bold" style={{ color: 'var(--primary)' }}>→</span>
      </button>

      {/* Preferences */}
      <div className="card p-4 mt-4 space-y-3">
        <p className="text-xs font-bold" style={{ color: 'var(--muted)' }}>Preferences</p>
        <div className="flex items-center justify-between py-1">
          <span className="text-sm font-semibold">Language / भाषा</span>
          <div className="flex gap-1.5">
            {(['en', 'hi', 'hinglish'] as const).map((l) => (
              <button key={l} onClick={() => setLang(l)}
                className="px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all"
                style={{
                  borderColor: lang === l ? 'var(--primary)' : 'var(--border)',
                  color: lang === l ? 'var(--primary)' : 'var(--muted)',
                  background: lang === l ? 'color-mix(in srgb, var(--primary) 10%, transparent)' : 'transparent',
                }}>
                {l === 'en' ? 'EN' : l === 'hi' ? 'हिं' : 'Hing'}
              </button>
            ))}
          </div>
        </div>
        <button onClick={toggleDark} className="w-full flex items-center justify-between py-2">
          <span className="text-sm font-semibold flex items-center gap-2">
            {dark ? <Moon size={16} /> : <Sun size={16} />} {dark ? 'Night Mode' : 'Day Mode'}
          </span>
          <span className="text-xs font-bold" style={{ color: 'var(--primary)' }}>Tap to switch</span>
        </button>
        <button onClick={toggleSound} className="w-full flex items-center justify-between py-2">
          <span className="text-sm font-semibold flex items-center gap-2">
            {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />} Micro-sounds
          </span>
          <span className="text-xs font-bold" style={{ color: soundOn ? 'var(--primary)' : 'var(--muted)' }}>
            {soundOn ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

      {!showCosts && (
        <p className="text-[10px] text-center mt-4" style={{ color: 'var(--muted)' }}>
          Cost & profit visibility restricted by owner
        </p>
      )}

      <GlassModal open={pwOpen} onClose={() => setPwOpen(false)} title={t('change_password')}>
        <div className="space-y-4">
          {[
            { label: t('current_pw'), v: curPw, set: setCurPw },
            { label: t('new_pw'), v: newPw, set: setNewPw },
            { label: t('confirm_password'), v: confPw, set: setConfPw },
          ].map((f) => (
            <label key={f.label} className="block">
              <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{f.label}</span>
              <input className="input-base mt-1" type="password" value={f.v} onChange={(e) => f.set(e.target.value)} />
            </label>
          ))}
          {pwErr && (
            <p className="text-xs font-medium rounded-lg px-3 py-2"
              style={{ color: 'var(--danger)', background: 'color-mix(in srgb, var(--danger) 12%, transparent)' }}>
              {pwErr}
            </p>
          )}
          <MagneticButton shimmer className="w-full" loading={pwBusy} disabled={newPw !== confPw || newPw.length < 4} onClick={changePw}>
            <ImagePlus size={15} /> {t('change_password')}
          </MagneticButton>
        </div>
      </GlassModal>
    </div>
  );
}

