import { motion, type HTMLMotionProps } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface MagneticButtonProps extends HTMLMotionProps<'button'> {
  variant?: 'primary' | 'ghost' | 'danger' | 'warning';
  shimmer?: boolean;
  loading?: boolean;
  children: ReactNode;
}

export function MagneticButton({
  variant = 'primary',
  shimmer,
  loading,
  children,
  className,
  disabled,
  ...rest
}: MagneticButtonProps) {
  const base =
    'relative overflow-hidden rounded-xl font-semibold text-sm px-5 py-2.5 transition-colors inline-flex items-center justify-center gap-2 select-none';
  const variants = {
    primary: 'text-white',
    ghost: 'bg-transparent border',
    danger: 'text-white',
    warning: 'text-white',
  };
  const style = {
    primary: { background: 'var(--primary)' },
    ghost: { borderColor: 'var(--border)', color: 'var(--text)' },
    danger: { background: 'var(--danger)' },
    warning: { background: 'var(--warn)' },
  };
  return (
    <motion.button
      whileHover={{ scale: disabled || loading ? 1 : 1.03 }}
      whileTap={{ scale: disabled || loading ? 1 : 0.96 }}
      transition={{ type: 'spring', stiffness: 400, damping: 18 }}
      className={cn(base, variants[variant], loading && 'opacity-80', className)}
      style={{ ...style[variant], ...(disabled || loading ? { opacity: 0.7 } : {}) }}
      disabled={disabled || loading}
      {...rest}
    >
      {shimmer && !disabled && !loading && (
        <span
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(110deg, transparent 30%, rgba(255,255,255,0.35) 50%, transparent 70%)',
            backgroundSize: '200% 100%',
            animation: 'shimmer 2.4s linear infinite',
          }}
        />
      )}
      {loading && <Loader2 size={16} className="animate-spin" />}
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </motion.button>
  );
}
