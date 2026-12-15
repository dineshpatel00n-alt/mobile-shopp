import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { UIProvider } from '@/context/UIContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { SplashScreen } from '@/pages/SplashScreen';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { InventoryPage } from '@/pages/InventoryPage';
import { RepairsPage } from '@/pages/RepairsPage';
import { UdhaariPage } from '@/pages/UdhaariPage';
import { DiaryPage } from '@/pages/DiaryPage';
import { StaffPage } from '@/pages/StaffPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { AdminPage } from '@/pages/AdminPage';
import { ComingSoonPage } from '@/pages/ComingSoonPage';
import { AppShell, routeAllowed } from '@/components/shell/AppShell';

function Gate({ page, children }: { page: string; children: React.ReactNode }) {
  const { user, store } = useAuth();
  const allowed = routeAllowed(page, user ? { role: user.role, permissions: user.permissions } : null, store?.feature_flags);
  if (!user) return <Navigate to="/login" replace />;
  if (!allowed) return <Navigate to="/app/dashboard" replace />;
  return <>{children}</>;
}

function Toast({ msg }: { msg: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12 }}
      className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[200] glass-strong rounded-2xl px-4 py-2.5 text-sm font-semibold shadow-glass-dark"
      style={{ color: 'var(--text)' }}
    >
      {msg}
    </motion.div>
  );
}

function Shell({ page, children }: { page: string; children: React.ReactNode | ((showToast: (msg: string) => void) => React.ReactNode) }) {
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <motion.div
          key={page}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {typeof children === 'function' ? children(showToast) : children}
        </motion.div>
      </AnimatePresence>
      {toast && <Toast msg={toast} />}
    </AppShell>
  );
}

function AppRoutes() {
  const { user } = useAuth();
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const t = window.setTimeout(() => setBooting(false), 1700);
    return () => window.clearTimeout(t);
  }, []);

  if (booting) {
    return <SplashScreen shopName={user?.role === 'super_admin' ? undefined : undefined} />;
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to={user ? (user.role === 'super_admin' ? '/admin' : '/app/dashboard') : '/login'} replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route path="/app/dashboard" element={user ? <Shell page="dashboard">{(toast) => <DashboardPage storeId={user.store_id} userId={user.id} onToast={toast} />}</Shell> : <Navigate to="/login" replace />} />
      <Route path="/app/inventory" element={user ? <Shell page="inventory">{(toast) => <InventoryPage storeId={user.store_id} userId={user.id} onToast={toast} />}</Shell> : <Navigate to="/login" replace />} />
      <Route path="/app/repair-jobs" element={user ? <Gate page="repair-jobs"><Shell page="repair-jobs">{(toast) => <RepairsRoute onToast={toast} />}</Shell></Gate> : <Navigate to="/login" replace />} />
      <Route path="/app/udhaari" element={user ? <Gate page="udhaari"><Shell page="udhaari">{(toast) => <UdhaariRoute onToast={toast} />}</Shell></Gate> : <Navigate to="/login" replace />} />
      <Route path="/app/daily-diary" element={user ? <Gate page="daily-diary"><Shell page="daily-diary">{(toast) => <DiaryRoute onToast={toast} />}</Shell></Gate> : <Navigate to="/login" replace />} />
      <Route path="/app/staff" element={user ? <Gate page="staff"><Shell page="staff">{(toast) => <StaffPage onToast={toast} />}</Shell></Gate> : <Navigate to="/login" replace />} />
      <Route path="/app/reports" element={user ? <Gate page="reports"><Shell page="reports">{(toast) => <ReportsPage onToast={toast} />}</Shell></Gate> : <Navigate to="/login" replace />} />
      <Route path="/app/profile" element={user ? <Shell page="profile">{(toast) => <ProfilePage onToast={toast} />}</Shell> : <Navigate to="/login" replace />} />

      <Route path="/admin" element={user?.role === 'super_admin' ? <AdminPage /> : <Navigate to="/login" replace />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function RepairsRoute({ onToast }: { onToast: (m: string) => void }) {
  const { user } = useAuth();
  const [createOpen, setCreateOpen] = useState(false);
  return (
    <RepairsPage
      storeId={user?.store_id ?? null}
      userId={user?.id ?? null}
      onToast={onToast}
      createOpen={createOpen}
      onCreateClose={() => setCreateOpen(false)}
      onCreateToggle={() => setCreateOpen(true)}
    />
  );
}

function UdhaariRoute({ onToast }: { onToast: (m: string) => void }) {
  const { user } = useAuth();
  const [createOpen, setCreateOpen] = useState(false);
  return (
    <UdhaariPage
      storeId={user?.store_id ?? null}
      userId={user?.id ?? null}
      onToast={onToast}
      createOpen={createOpen}
      onCreateClose={() => setCreateOpen(false)}
      onCreateToggle={() => setCreateOpen(true)}
    />
  );
}

function DiaryRoute({ onToast }: { onToast: (m: string) => void }) {
  const { user } = useAuth();
  const [expenseOpen, setExpenseOpen] = useState(false);
  return (
    <DiaryPage
      storeId={user?.store_id ?? null}
      userId={user?.id ?? null}
      onToast={onToast}
      expenseOpen={expenseOpen}
      onExpenseClose={() => setExpenseOpen(false)}
      onExpenseToggle={() => setExpenseOpen(true)}
    />
  );
}

export default function App() {
  return (
    <UIProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </UIProvider>
  );
}
