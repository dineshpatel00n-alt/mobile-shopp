import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { AppUser, Store } from '@/lib/types';
import { clearSession, loadSession, saveSession, type Session } from '@/lib/session';

interface AuthContext {
  user: AppUser | null;
  store: Store | null;
  signIn: (s: Session) => void;
  signOut: () => void;
}

const Ctx = createContext<AuthContext | null>(null);

export function useAuth(): AuthContext {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth outside provider');
  return v;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => loadSession());

  const value = useMemo<AuthContext>(
    () => ({
      user: session?.user ?? null,
      store: session?.store ?? null,
      signIn: (s: Session) => {
        saveSession(s);
        setSession(s);
      },
      signOut: () => {
        clearSession();
        setSession(null);
      },
    }),
    [session]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
