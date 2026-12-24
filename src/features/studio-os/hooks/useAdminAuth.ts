import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  beginAdminCacheSession,
  invalidateAdminBookingCache,
  invalidateAdminSlotLocksCache,
} from '../../../lib/adminCache';
import { invalidateAdminCustomersCache } from '../../../lib/customerService';
import {
  invalidateServicesCache,
} from '../../../lib/servicesCatalog';
import {
  invalidateStudioSettingsCache,
  seedDefaultStudioSettingsOnce,
} from '../../../lib/studioSettings';
import { getSupabaseClient } from '../../../lib/supabaseClient';
import { createAuthVerificationTracker } from './adminSessionState';
import { clearCatalogueDraftSession } from '../../../lib/catalogueDraftSession';
import { clearAllPendingAdminReschedules } from '../../../lib/bookingService';

export { createAuthVerificationTracker };

export function clearAllAdminCaches(): void {
  beginAdminCacheSession();
  clearCatalogueDraftSession();
  clearAllPendingAdminReschedules();
  invalidateAdminBookingCache();
  invalidateAdminSlotLocksCache();
  invalidateAdminCustomersCache();
  invalidateServicesCache();
  invalidateStudioSettingsCache();
}

export function useAdminAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [verifiedUserId, setVerifiedUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');
  const [loginBusy, setLoginBusy] = useState<boolean>(false);

  const trackerRef = useRef(createAuthVerificationTracker());
  const lastIdentityIdRef = useRef<string | null>(null);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    let active = true;

    const verifyUserAndAdmin = async (currentUser: User | null) => {
      if (!active) return;
      const nextUserId = currentUser?.id ?? null;

      if (lastIdentityIdRef.current !== nextUserId) {
        clearAllAdminCaches();
        lastIdentityIdRef.current = nextUserId;
        setVerifiedUserId(null);
      }

      setUser(currentUser);

      if (!currentUser || !nextUserId) {
        trackerRef.current.invalidate();
        clearAllAdminCaches();
        setVerifiedUserId(null);
        setAuthReady(true);
        return;
      }

      const verificationEpoch = trackerRef.current.beginVerification(nextUserId);
      setAuthReady(false);

      try {
        const { data, error } = await supabase
          .from('admins')
          .select('user_id')
          .eq('user_id', nextUserId)
          .maybeSingle();

        if (!active || !trackerRef.current.isResultValid(verificationEpoch, nextUserId)) {
          return;
        }

        if (error || data?.user_id !== nextUserId) {
          clearAllAdminCaches();
          setVerifiedUserId(null);
        } else {
          setVerifiedUserId(nextUserId);
        }
      } catch {
        if (!active || !trackerRef.current.isResultValid(verificationEpoch, nextUserId)) {
          return;
        }
        clearAllAdminCaches();
        setVerifiedUserId(null);
      } finally {
        if (active && trackerRef.current.isResultValid(verificationEpoch, nextUserId)) {
          setAuthReady(true);
        }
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
      trackerRef.current.invalidate();
      listener.subscription.unsubscribe();
    };
  }, []);

  const isAuthorizedOwner = Boolean(
    user?.id && verifiedUserId !== null && verifiedUserId === user.id
  );

  useEffect(() => {
    if (!authReady || !isAuthorizedOwner) return;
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
    trackerRef.current.invalidate();
    lastIdentityIdRef.current = null;
    clearAllAdminCaches();
    setVerifiedUserId(null);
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
