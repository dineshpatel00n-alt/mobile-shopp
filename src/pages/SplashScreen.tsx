import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { PlatformLogo } from '@/components/ui/ShopLogo';
import { getPlatformSettings } from '@/lib/auth';

export function SplashScreen({ shopName, logoUrl }: { shopName?: string; logoUrl?: string | null }) {
  const [platformName, setPlatformName] = useState('RepairPay');

  useEffect(() => {
    getPlatformSettings()
      .then((s) => {
        if (s?.platform_name) setPlatformName(s.platform_name);
      })
      .catch(() => undefined);
  }, []);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center gap-6"
      style={{ background: 'var(--bg)' }}
    >
      <motion.div
        initial={{ scale: 0.6, opacity: 0, filter: 'blur(8px)' }}
        animate={{ scale: 1, opacity: 1, filter: 'blur(0px)' }}
        transition={{ type: 'spring', stiffness: 120, damping: 16 }}
      >
        <div className="animate-pulse-glow">
          <PlatformLogo size={96} glow />
        </div>
      </motion.div>
      <motion.h1
        className="font-display font-extrabold text-2xl shimmer-text"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
      >
        {shopName || platformName}
      </motion.h1>
      <motion.p
        className="text-sm"
        style={{ color: 'var(--muted)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.55 }}
      >
        {shopName ? 'Apni dukaan, apni pehchaan' : 'Mobile Shop Business Suite'}
      </motion.p>
    </div>
  );
}
