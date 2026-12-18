import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { errorMessage, requireSupabase } from '../lib/supabase';
import {
  cacheOfflineProfile,
  clearOfflineProfile,
  isOfflineLikeError,
  readOfflineProfile
} from '../lib/offlineSnapshot';
import { mapProfileRow, mappedEpresensiRole } from '../lib/sharedDb';
import type { Profile } from '../lib/types';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  /** true bila sesi/profil berasal dari salinan perangkat karena tidak ada internet. */
  offlineCached: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchProfile(userId: string): Promise<Profile> {
  const { data, error } = await requireSupabase()
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw new Error(errorMessage(error));
  if (!data) throw new Error('Akun ini belum memiliki profil. Hubungi administrator.');

  const mappedRole = mappedEpresensiRole((data as { role?: unknown }).role);
  if (!mappedRole) throw new Error('Akun ini tidak memiliki akses SiKANDA. Gunakan portal sekolah.');
  const profile = mapProfileRow(data as unknown as Record<string, unknown>);
  if (!profile.is_active) throw new Error('Akun ini sedang nonaktif. Hubungi administrator.');
  return profile;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [offlineCached, setOfflineCached] = useState(false);
  const offlineCachedRef = useRef(offlineCached);
  offlineCachedRef.current = offlineCached;

  const acceptProfile = useCallback((nextProfile: Profile, user: User) => {
    setProfile(nextProfile);
    setOfflineCached(false);
    cacheOfflineProfile({ userId: user.id, email: user.email ?? '', profile: nextProfile });
  }, []);

  // Salinan perangkat dipakai hanya saat jaringan benar-benar tidak ada;
  // kegagalan lain (akun nonaktif dll.) tetap berperilaku seperti semula.
  const restoreCachedProfile = useCallback((userId: string): boolean => {
    const cached = readOfflineProfile(userId);
    if (!cached) return false;
    setProfile(cached.profile);
    setOfflineCached(true);
    return true;
  }, []);

  const loadSession = useCallback(async (nextSession: Session | null) => {
    setSession(nextSession);
    if (!nextSession?.user) {
      setProfile(null);
      return;
    }
    try {
      acceptProfile(await fetchProfile(nextSession.user.id), nextSession.user);
    } catch (error) {
      if (isOfflineLikeError(error) && restoreCachedProfile(nextSession.user.id)) return;
      setProfile(null);
      await requireSupabase().auth.signOut();
      throw error;
    }
  }, [acceptProfile, restoreCachedProfile]);

  // Begitu internet kembali saat sesi berasal dari salinan, muat ulang
  // halaman agar sesi Supabase asli dipulihkan dengan bersih.
  useEffect(() => {
    const onOnline = () => {
      if (offlineCachedRef.current) window.location.reload();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, []);

  useEffect(() => {
    let active = true;
    const supabase = requireSupabase();

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      try {
        if (!data.session && typeof navigator !== 'undefined' && !navigator.onLine) {
          // Tidak ada sesi Supabase yang bisa dibaca (mis. token kedaluwarsa
          // tidak bisa diperbarui offline) — pakai salinan sesi terakhir
          // perangkat agar aplikasi tetap bisa dibuka tanpa internet.
          const cached = readOfflineProfile();
          if (cached) {
            const syntheticUser = {
              id: cached.userId,
              email: cached.email,
              app_metadata: {},
              user_metadata: {},
              aud: 'authenticated',
              created_at: ''
            } as unknown as User;
            setSession({
              user: syntheticUser,
              access_token: '',
              refresh_token: '',
              expires_in: 0,
              token_type: 'bearer'
            } as unknown as Session);
            setProfile(cached.profile);
            setOfflineCached(true);
            return;
          }
        }
        await loadSession(data.session);
      } catch {
        // Akun nonaktif/tanpa profil sudah dikeluarakan oleh loadSession.
      } finally {
        if (active) setLoading(false);
      }
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (!nextSession?.user) {
        setProfile(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      fetchProfile(nextSession.user.id)
        .then((nextProfile) => {
          if (active) acceptProfile(nextProfile, nextSession.user);
        })
        .catch((caught) => {
          if (!active) return;
          if (isOfflineLikeError(caught) && restoreCachedProfile(nextSession.user.id)) {
            setLoading(false);
            return;
          }
          setProfile(null);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadSession, acceptProfile, restoreCachedProfile]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { error } = await requireSupabase().auth.signInWithPassword({
        email: email.trim(),
        password
      });
      if (error) throw new Error(errorMessage(error));
    },
    []
  );

  const signOut = useCallback(async () => {
    const { error } = await requireSupabase().auth.signOut().catch(() => ({ error: null }));
    clearOfflineProfile();
    setOfflineCached(false);
    setProfile(null);
    setSession(null);
    if (error) throw new Error(errorMessage(error));
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!session?.user) return;
    try {
      acceptProfile(await fetchProfile(session.user.id), session.user);
    } catch (caught) {
      if (isOfflineLikeError(caught) && restoreCachedProfile(session.user.id)) return;
      throw caught;
    }
  }, [session?.user, acceptProfile, restoreCachedProfile]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      offlineCached,
      signIn,
      signOut,
      refreshProfile
    }),
    [session, profile, loading, offlineCached, signIn, signOut, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return context;
}
