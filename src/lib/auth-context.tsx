import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { Membership, Viewer } from '@/lib/types';

interface AuthState {
  /** undefined while the first session check is still in flight. */
  session: Session | null | undefined;
  viewer: Viewer | null;
  /** True while (re)loading the viewer's profile + memberships. */
  loadingViewer: boolean;
  signOut: () => Promise<void>;
  refreshViewer: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

/**
 * Loads who the signed-in user is and what institutes they belong to —
 * from the database via RLS, exactly like the web app's getViewer().
 * The teacher and parent stacks key their role-based routing off this.
 */
async function loadViewer(): Promise<Viewer | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: memberships }] = await Promise.all([
    supabase.from('profiles').select('full_name, email, is_founder').eq('id', user.id).maybeSingle(),
    supabase.rpc('my_memberships'),
  ]);

  return {
    id: user.id,
    email: (profile?.email as string | undefined) ?? user.email ?? null,
    fullName: (profile?.full_name as string | undefined) || (user.email ?? 'EduDesk user'),
    isFounder: Boolean(profile?.is_founder),
    memberships: (memberships ?? []) as Membership[],
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const [loadingViewer, setLoadingViewer] = useState(false);

  async function refreshViewer() {
    setLoadingViewer(true);
    try {
      setViewer(await loadViewer());
    } finally {
      setLoadingViewer(false);
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session === undefined) return;
    if (session === null) {
      setViewer(null);
      return;
    }
    refreshViewer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user.id]);

  const value = useMemo<AuthState>(
    () => ({
      session,
      viewer,
      loadingViewer,
      refreshViewer,
      signOut: async () => {
        await supabase.auth.signOut();
      },
    }),
    [session, viewer, loadingViewer],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

/** Where a signed-in user lands, by role priority — mirrors landingPath() on web. */
export function primaryMembership(viewer: Viewer | null): Membership | null {
  if (!viewer) return null;
  const order = ['teacher', 'parent'] as const;
  for (const role of order) {
    const m = viewer.memberships.find((x) => x.role === role);
    if (m) return m;
  }
  return null;
}
