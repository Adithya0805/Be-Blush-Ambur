import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  invalidateAdminBookingCache,
  invalidateAdminSlotLocksCache,
} from '../../../lib/adminCache';
import { invalidateAdminCustomersCache } from '../../../lib/customerService';
import {
  invalidateServicesCache,
  seedDefaultServicesToSupabase,
} from '../../../lib/servicesCatalog';
import {
  invalidateStudioSettingsCache,
  seedDefaultStudioSettingsOnce,
} from '../../../lib/studioSettings';
import { getSupabaseClient } from '../../../lib/supabaseClient';

function clearAllAdminCaches(): void {
  invalidateAdminBookingCache();
  invalidateAdminSlotLocksCache();
  invalidateAdminCustomersCache();
  invalidateServicesCache();
  invalidateStudioSettingsCache();
}

export function useAdminAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdminVerified, setIsAdminVerified] = useState<boolean>(false);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');
  const [loginBusy, setLoginBusy] = useState<boolean>(false);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    let active = true;

    const verifyUserAndAdmin = async (currentUser: User | null) => {
      if (!active) return;
      setUser(currentUser);
      if (!currentUser) {
        clearAllAdminCaches();
        setIsAdminVerified(false);
        setAuthReady(true);
        return;
      }
      try {
        const { data, error } = await supabase
          .from('admins')
          .select('user_id')
          .eq('user_id', currentUser.id)
          .maybeSingle();
        if (!active) return;
        if (error) {
          setIsAdminVerified(false);
        } else {
          setIsAdminVerified(Boolean(data?.user_id));
        }
      } catch {
        if (!active) return;
        setIsAdminVerified(false);
      } finally {
        if (active) setAuthReady(true);
      }
    };

    void supabase.auth.getSession().then(({ data }) => {
      void verifyUserAndAdmin(data.session?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      void verifyUserAndAdmin(session?.user ?? null);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const isAuthorizedOwner = Boolean(user?.id && isAdminVerified);

  useEffect(() => {
    if (!authReady || !isAuthorizedOwner) return;
    void seedDefaultServicesToSupabase().catch(() => {});
    void seedDefaultStudioSettingsOnce().catch(() => {});
  }, [authReady, isAuthorizedOwner]);

  const signIn = useCallback(async (email: string, password: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthError('Supabase client is not configured.');
      return false;
    }
    setAuthError('');
    setLoginBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setAuthError(error.message);
        return false;
      }
      return true;
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
      return false;
    } finally {
      setLoginBusy(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    clearAllAdminCaches();
    setIsAdminVerified(false);
    setUser(null);
    setAuthError('');
    if (supabase) {
      await supabase.auth.signOut();
    }
  }, []);

  return {
    user,
    authReady,
    isAuthorizedOwner,
    authError,
    setAuthError,
    loginBusy,
    signIn,
    signOut,
  };
}
