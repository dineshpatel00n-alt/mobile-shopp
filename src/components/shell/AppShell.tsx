import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Package, Wrench, BookOpenText, NotebookPen, Users,
  BarChart3, UserCircle, Shield, LogOut, Moon, Sun, Volume2, VolumeX,
} from 'lucide-react';
import { useUI } from '@/context/UIContext';
import { useAuth } from '@/context/AuthContext';
import { ShopLogo } from '@/components/ui/ShopLogo';
import { LangSwitcher } from '@/components/ui/LangSwitcher';
import { NotificationCenter } from '@/components/shell/NotificationCenter';
import { can } from '@/lib/permissions';

const NAV = [
  { to: '/app/dashboard', icon: LayoutDashboard, key: 'dashboard' },
  { to: '/app/inventory', icon: Package, key: 'inventory' },
  { to: '/app/repair-jobs', icon: Wrench, key: 'repair_jobs' },
  { to: '/app/udhaari', icon: BookOpenText, key: 'udhaari' },
  { to: '/app/daily-diary', icon: NotebookPen, key: 'daily_diary' },
  { to: '/app/staff', icon: Users, key: 'staff' },
  { to: '/app/reports', icon: BarChart3, key: 'reports' },
  { to: '/app/profile', icon: UserCircle, key: 'profile' },
];

export function navAllowed(
  key: string,
  role: string | undefined,
  flags: Record<string, boolean | number> | undefined
): boolean {
  const isOwner = role === 'owner' || role === 'super_admin';
  const on = (f: string) => flags?.[f] !== false;
  switch (key) {
    case 'staff': return isOwner;
    case 'repair_jobs': return on('repair_jobs') && (isOwner || role === 'staff');
    case 'udhaari': return on('udhaari');
    case 'reports': return on('reports');
    case 'daily_diary': return isOwner || role === 'staff';
    default: return true;
  }
}

export function routeAllowed(
  page: string,
  user: { role: string; permissions: Record<string, boolean> } | null,
  flags: Record<string, boolean | number> | undefined
): boolean {
  if (!user) return false;
  if (user.role !== 'staff' && user.role !== 'owner' && user.role !== 'super_admin') return false;
  const role = user.role as 'owner' | 'staff' | 'super_admin';
  const keyByPage: Record<string, string> = {
    'repair-jobs': 'repair_jobs',
    udhaari: 'udhaari',
    'daily-diary': 'daily_diary',
    staff: 'staff',
    reports: 'reports',
  };
  const key = keyByPage[page];
  if (!key) return true;
  if (!navAllowed(key, role, flags)) return false;
  if (role !== 'staff') return true;
  const permByPage: Record<string, Parameters<typeof can>[1]> = {
    'repair-jobs': 'can_manage_repairs',
    udhaari: 'can_manage_udhaari',
    'daily-diary': 'can_add_expenses',
    inventory: 'can_manage_inventory',
    reports: 'can_view_reports',
  };
  const perm = permByPage[page];
  return !perm || can({ role, permissions: user.permissions }, perm);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t, dark, toggleDark, soundOn, toggleSound } = useUI();
  const { store, user, signOut } = useAuth();
  const nav = useNavigate();
  const visibleNav = NAV.filter((n) => navAllowed(n.key, user?.role, store?.feature_flags));

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }}>
      {/* Header */}
      <header
        className="glass sticky top-0 z-50 px-4 py-2.5 flex items-center gap-3"
      >
        <ShopLogo logoUrl={store?.logo_url ?? null} shopName={store?.shop_name || 'Shop'} size={36} />
        <div className="min-w-0 flex-1">
          <p className="font-display font-bold text-sm truncate">{store?.shop_name || 'RepairPay'}</p>
          <p className="text-[10px] truncate" style={{ color: 'var(--muted)' }}>
            {user?.name} · {user?.role === 'owner' ? 'Owner' : user?.role === 'staff' ? 'Staff' : 'Admin'}
          </p>
        </div>
        <LangSwitcher />
        <NotificationCenter />
        <button onClick={toggleSound} className="p-2 rounded-lg" style={{ color: 'var(--muted)' }} aria-label="Sound">
          {soundOn ? <Volume2 size={17} /> : <VolumeX size={17} />}
        </button>
        <button onClick={toggleDark} className="p-2 rounded-lg" style={{ color: 'var(--muted)' }} aria-label="Theme">
          {dark ? <Sun size={17} /> : <Moon size={17} />}
        </button>
        <button
          onClick={() => { signOut(); nav('/login', { replace: true }); }}
          className="p-2 rounded-lg"
          style={{ color: 'var(--danger)' }}
          aria-label="Logout"
        >
          <LogOut size={17} />
        </button>
      </header>

      {/* Desktop icon rail */}
      <aside
        className="hidden lg:flex fixed left-0 top-[57px] bottom-0 w-16 flex-col items-center py-4 gap-1 z-40 border-r"
        style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
      >
        {visibleNav.map((n) => (
          <RailIcon key={n.to} to={n.to} icon={n.icon} label={t(n.key)} />
        ))}
      </aside>

      {/* Content */}
      <main className="lg:pl-16 max-w-5xl mx-auto">{children}</main>

      {/* Mobile floating pill nav */}
      <nav className="lg:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-24px)] max-w-md">
        <div className="glass-strong rounded-full px-2 py-1.5 shadow-glass-dark flex items-center justify-between overflow-x-auto">
          {visibleNav.slice(0, 5).map((n) => (
            <PillIcon key={n.to} to={n.to} icon={n.icon} label={t(n.key)} />
          ))}
        </div>
      </nav>
    </div>
  );
}

function RailIcon({ to, icon: Icon, label }: { to: string; icon: typeof Package; label: string }) {
  return (
    <NavLink
      to={to}
      className="group relative w-11 h-11 rounded-xl flex items-center justify-center transition-colors"
      style={({ isActive }) => ({
        background: isActive ? 'color-mix(in srgb, var(--primary) 14%, transparent)' : 'transparent',
        color: isActive ? 'var(--primary)' : 'var(--muted)',
      })}
      title={label}
    >
      <Icon size={19} />
      <span
        className="absolute left-14 px-2 py-1 rounded-lg text-[11px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap glass-strong"
        style={{ color: 'var(--text)' }}
      >
        {label}
      </span>
    </NavLink>
  );
}

function PillIcon({ to, icon: Icon, label }: { to: string; icon: typeof Package; label: string }) {
  return (
    <NavLink to={to} className="flex-1 flex justify-center" aria-label={label}>
      {({ isActive }) => (
        <div className="relative flex flex-col items-center justify-center py-1 px-2 rounded-full min-w-[48px]">
          {isActive && (
            <motion.div
              layoutId="pill"
              className="absolute inset-0 rounded-full"
              style={{ background: 'var(--primary)' }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            />
          )}
          <Icon size={19} className="relative z-10" style={{ color: isActive ? '#fff' : 'var(--muted)' }} />
        </div>
      )}
    </NavLink>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { t, dark, toggleDark, setLang } = useUI();
  const { user, signOut } = useAuth();
  const nav = useNavigate();
  void setLang; void t; void dark; void toggleDark;

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }}>
      <header className="glass sticky top-0 z-50 px-4 py-2.5 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'var(--primary)' }}>
          <Shield size={17} className="text-white" />
        </div>
        <div className="flex-1">
          <p className="font-display font-bold text-sm">Super Admin</p>
          <p className="text-[10px]" style={{ color: 'var(--muted)' }}>{user?.phone}</p>
        </div>
        <LangSwitcher />
        <button onClick={toggleDark} className="p-2 rounded-lg" style={{ color: 'var(--muted)' }} aria-label="Theme">
          {dark ? <Sun size={17} /> : <Moon size={17} />}
        </button>
        <button onClick={() => { signOut(); nav('/login', { replace: true }); }} className="p-2 rounded-lg" style={{ color: 'var(--danger)' }} aria-label="Logout">
          <LogOut size={17} />
        </button>
      </header>
      <main className="max-w-5xl mx-auto">{children}</main>
    </div>
  );
}
