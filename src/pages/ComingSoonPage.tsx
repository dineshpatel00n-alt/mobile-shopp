import { motion } from 'framer-motion';
import { Construction } from 'lucide-react';
import { useUI } from '@/context/UIContext';

const LABELS: Record<string, [string, string, string]> = {
  'repair-jobs': ['Repair Jobs', 'रिपेयर जॉब्स', 'Repair Jobs'],
  udhaari: ['Udhaari Ledger', 'उधारी बही', 'Udhaari Ledger'],
  'daily-diary': ['Daily Diary', 'डेली डायरी', 'Daily Diary'],
  staff: ['Staff Management', 'स्टाफ प्रबंधन', 'Staff Management'],
  reports: ['Reports & Analytics', 'रिपोर्ट्स', 'Reports'],
  admin: ['Platform Admin', 'प्लेटफ़ॉर्म एडमिन', 'Platform Admin'],
};

export function ComingSoonPage({ page }: { page: string }) {
  const { t } = useUI();
  const labels = LABELS[page] || [page, page, page];
  const idx = 0; // English title is fine for all langs here; description below is tri-lingual
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 18 }}
        className="w-20 h-20 rounded-3xl flex items-center justify-center"
        style={{ background: 'color-mix(in srgb, var(--primary) 12%, transparent)', color: 'var(--primary)' }}
      >
        <Construction size={34} />
      </motion.div>
      <h1 className="font-display font-extrabold text-xl mt-5">{labels[idx]}</h1>
      <p className="text-sm mt-2 max-w-xs" style={{ color: 'var(--muted)' }}>
        {t('coming_soon')} — Phase 2/3
      </p>
    </div>
  );
}
