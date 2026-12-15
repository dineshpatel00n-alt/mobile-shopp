import { useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Phone, Lock, ArrowRight } from 'lucide-react';
import { useUI } from '@/context/UIContext';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { loginWithPhone } from '@/lib/auth';
import { useAuth } from '@/context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

export function LoginPage({ shopLogo }: { shopLogo?: string | null }) {
  const { t } = useUI();
  const { signIn } = useAuth();
  const nav = useNavigate();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      const { user, store } = await loginWithPhone(phone, password);
      signIn({ user, store });
      if (user.role === 'super_admin') nav('/admin', { replace: true });
      else nav('/app/dashboard', { replace: true });
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      if (msg === 'SUSPENDED') setError(t('suspended_msg'));
      else if (msg === 'INACTIVE') setError(t('suspended_msg'));
      else setError(t('invalid_creds'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-5"
      style={{ background: 'var(--bg)' }}
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 120, damping: 18 }}
        className="card w-full max-w-sm p-7 shadow-glass"
      >
        {shopLogo ? (
          <img src={shopLogo} alt="Shop" className="w-16 h-16 rounded-2xl object-cover mx-auto mb-4" />
        ) : (
          <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, var(--primary), var(--accent))' }}>
            <Lock className="text-white" size={26} />
          </div>
        )}
        <h1 className="font-display font-extrabold text-xl text-center">{t('welcome_back')}</h1>
        <p className="text-xs text-center mt-1 mb-6" style={{ color: 'var(--muted)' }}>
          {t('phone_number')} + {t('password')}
        </p>

        <div className="space-y-4">
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('phone_number')}</span>
            <div className="relative mt-1">
              <Phone size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
              <input
                className="input-base pl-9"
                inputMode="numeric"
                maxLength={10}
                placeholder="98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
              />
            </div>
          </label>
          <label className="block">
            <span className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>{t('password')}</span>
            <div className="relative mt-1">
              <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
              <input
                className="input-base pl-9 pr-10"
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submit()}
              />
              <button
                className="absolute right-3 top-1/2 -translate-y-1/2"
                onClick={() => setShowPw((s) => !s)}
                style={{ color: 'var(--muted)' }}
                type="button"
              >
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </label>

          {error && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs font-medium rounded-lg px-3 py-2"
              style={{ color: 'var(--danger)', background: 'color-mix(in srgb, var(--danger) 12%, transparent)' }}
            >
              {error}
            </motion.p>
          )}

          <MagneticButton shimmer className="w-full" loading={busy} onClick={submit}>
            {t('login')} <ArrowRight size={16} />
          </MagneticButton>
        </div>

        <p className="text-xs text-center mt-6" style={{ color: 'var(--muted)' }}>
          {t('new_here')}{' '}
          <Link to="/register" className="font-bold underline" style={{ color: 'var(--primary)' }}>
            {t('register')}
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
