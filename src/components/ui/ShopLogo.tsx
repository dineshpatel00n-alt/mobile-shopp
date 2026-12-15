import { motion } from 'framer-motion';

export function ShopLogo({
  logoUrl,
  shopName,
  size = 44,
  glow,
}: {
  logoUrl: string | null;
  shopName: string;
  size?: number;
  glow?: boolean;
}) {
  const initial = shopName.trim().charAt(0).toUpperCase() || 'S';
  return (
    <motion.div
      className="rounded-2xl overflow-hidden flex items-center justify-center shrink-0"
      style={{
        width: size,
        height: size,
        background: logoUrl ? 'transparent' : 'linear-gradient(135deg, var(--primary), var(--accent))',
        boxShadow: glow ? '0 0 30px rgba(124,196,160,0.5)' : 'none',
      }}
      animate={glow ? { scale: [1, 1.04, 1] } : {}}
      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
    >
      {logoUrl ? (
        <img src={logoUrl} alt={shopName} className="w-full h-full object-cover" />
      ) : (
        <span
          className="font-display font-extrabold text-white"
          style={{ fontSize: size * 0.42 }}
        >
          {initial}
        </span>
      )}
    </motion.div>
  );
}

export function PlatformLogo({ size = 44, glow }: { size?: number; glow?: boolean }) {
  return (
    <ShopLogo logoUrl={null} shopName="RepairPay" size={size} glow={glow} />
  );
}
