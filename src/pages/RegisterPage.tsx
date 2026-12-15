import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, User, Store as StoreIcon, Lock, ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useUI } from '@/context/UIContext';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { PlatformLogo } from '@/components/ui/ShopLogo';
import { registerOwner } from '@/lib/auth';
import { useNavigate, Link } from 'react-router-dom';

const STEPS = 3;

export function RegisterPage() {
  const { t } = useUI();
  const nav = useNavigate();
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [shopName, setShopName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canNext =
    (step === 1 && phone.replace(/\D/g, '').length === 10) ||
    (step === 2 && ownerName.trim().length >= 2 && shopName.trim().length >= 2) ||
    (step === 3 && password.length >= 4 && password === confirm);

  const stepError = () => {
    if (step === 3 && password !== confirm) return 'Passwords do not match / पासवर्ड मेल नहीं खाते';
    if (step === 3 && password.length > 0 && password.length < 4) return 'Minimum 4 characters / कम से कम 4 अक्षर';
    return null;
  };

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      await registerOwner(phone, ownerName, shopName, password);
      nav('/login', { replace: true });
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      setError(msg === 'PHONE_TAKEN' ? 'Phone already registered' : 'Registration failed. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-5 py-8" style={{ background: 'var(--bg)' }}>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="card w-full max-w-sm p-7 shadow-glass"
      >
        {/* Neutral platform branding ONLY — never a shop logo */}
        <div className="flex flex-col items-center mb-5">
          <PlatformLogo size={56} />
          <h1 className="font-display font-extrabold text-lg mt-3">{t('create_shop')}</h1>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-2 mb-6">
          {Array.from({ length: STEPS }).map((_, i) => (
            <div key={i} className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-2)' }}>
              <motion.div
                className="h-full rounded-full"
                style={{ background: 'var(--primary)' }}
                initial={false}
                animate={{ width: step > i ? '100%' : '0%' }}
                transition={{ duration: 0.4 }}
              />
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="space-y-4"
          >
            <p className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>
              {t('step')} {step}/{STEPS}
            </p>

            {step === 1 && (
              <label className="block">
                <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('phone_number')}</span>
                <div className="relative mt-1">
                  <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
                  <input
                    className="input-base pl-9"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="98765 43210"
                    autoFocus
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  />
                </div>
              </label>
            )}

            {step === 2 && (
              <>
                <label className="block">
                  <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('owner_name')}</span>
                  <div className="relative mt-1">
                    <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
                    <input className="input-base pl-9" autoFocus value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
                  </div>
                </label>
                <label className="block">
                  <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('shop_name')}</span>
                  <div className="relative mt-1">
                    <StoreIcon size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
                    <input className="input-base pl-9" value={shopName} onChange={(e) => setShopName(e.target.value)} />
                  </div>
                </label>
              </>
            )}

            {step === 3 && (
              <>
                <label className="block">
                  <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('password')}</span>
                  <div className="relative mt-1">
                    <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
                    <input className="input-base pl-9" type="password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
                  </div>
                </label>
                <label className="block">
                  <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('confirm_password')}</span>
                  <div className="relative mt-1">
                    <CheckCircle2 size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
                    <input className="input-base pl-9" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
                  </div>
                </label>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        {(error || stepError()) && (
          <p className="text-xs font-medium mt-4 rounded-lg px-3 py-2"
            style={{ color: 'var(--danger)', background: 'color-mix(in srgb, var(--danger) 12%, transparent)' }}>
            {error || stepError()}
          </p>
        )}

        <div className="flex gap-3 mt-6">
          {step > 1 && (
            <MagneticButton variant="ghost" onClick={() => setStep(step - 1)}>
              <ArrowLeft size={16} /> {t('back')}
            </MagneticButton>
          )}
          {step < 3 ? (
            <MagneticButton className="flex-1" disabled={!canNext} onClick={() => setStep(step + 1)}>
              {t('next')} <ArrowRight size={16} />
            </MagneticButton>
          ) : (
            <MagneticButton shimmer className="flex-1" disabled={!canNext} loading={busy} onClick={submit}>
              {t('register')} <CheckCircle2 size={16} />
            </MagneticButton>
          )}
        </div>

        <p className="text-xs text-center mt-6" style={{ color: 'var(--muted)' }}>
          {t('have_account')}{' '}
          <Link to="/login" className="font-bold underline" style={{ color: 'var(--primary)' }}>
            {t('login')}
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
