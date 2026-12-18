import type { DataFreshnessState } from '../types';

export interface AdminSyncErrors {
  bookings: string;
  waitlist: string;
  locks: string;
}

export type StreamReadiness = 'loading' | 'ready' | 'cached' | 'error' | 'disconnected';

export interface AdminDataReadiness {
  bookings: StreamReadiness;
  waitlist: StreamReadiness;
  locks: StreamReadiness;
  settings: StreamReadiness;
}

/**
 * Epoch-guarded tracker preventing stale administrator verification responses
 * from authorizing a subsequent login, logout, or account switch.
 */
export function createAuthVerificationTracker() {
  let epoch = 0;
  let activeUserId: string | null = null;
  return {
    beginVerification(userId: string | null): number {
      epoch += 1;
      activeUserId = userId;
      return epoch;
    },
    invalidate(): number {
      epoch += 1;
      activeUserId = null;
      return epoch;
    },
    isResultValid(resultEpoch: number, resultUserId: string | null): boolean {
      return (
        resultEpoch === epoch &&
        resultUserId !== null &&
        activeUserId !== null &&
        resultUserId === activeUserId
      );
    },
  };
}

export function deriveAggregateFreshnessState(params: {
  enabled: boolean;
  isOnline: boolean;
  fromCache: boolean;
  syncErrors: AdminSyncErrors;
  hasBookingsLoaded: boolean;
  hasWaitlistLoaded?: boolean;
  hasLocksLoaded?: boolean;
}): DataFreshnessState {
  if (!params.enabled || !params.isOnline) return 'disconnected';
  if (params.syncErrors.bookings || params.syncErrors.waitlist || params.syncErrors.locks) {
    return 'error';
  }
  const waitlistReady = params.hasWaitlistLoaded ?? true;
  const locksReady = params.hasLocksLoaded ?? true;
  if (!params.hasBookingsLoaded || !waitlistReady || !locksReady) return 'refreshing';
  return params.fromCache ? 'cached' : 'connected';
}
