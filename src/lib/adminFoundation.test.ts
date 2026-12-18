import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAuthVerificationTracker,
  deriveAggregateFreshnessState,
} from '../features/studio-os/hooks/adminSessionState';

test('createAuthVerificationTracker rejects stale verification responses across logout and identity switch', () => {
  const tracker = createAuthVerificationTracker();

  const epochA = tracker.beginVerification('user-a');
  assert.equal(tracker.isResultValid(epochA, 'user-a'), true);

  // Rapid account switch to user-b invalidates user-a in-flight verification
  const epochB = tracker.beginVerification('user-b');
  assert.equal(tracker.isResultValid(epochA, 'user-a'), false);
  assert.equal(tracker.isResultValid(epochB, 'user-b'), true);
  assert.equal(tracker.isResultValid(epochB, 'user-a'), false);

  // Logout invalidates all pending verifications
  tracker.invalidate();
  assert.equal(tracker.isResultValid(epochB, 'user-b'), false);
});

test('deriveAggregateFreshnessState surfaces partial waitlist/locks sync failures as error, never connected', () => {
  assert.equal(
    deriveAggregateFreshnessState({
      enabled: true,
      isOnline: true,
      fromCache: false,
      syncErrors: { bookings: '', waitlist: 'Waitlist failed', locks: '' },
      hasBookingsLoaded: true,
    }),
    'error'
  );

  assert.equal(
    deriveAggregateFreshnessState({
      enabled: true,
      isOnline: true,
      fromCache: false,
      syncErrors: { bookings: '', waitlist: '', locks: 'Slot locks failed' },
      hasBookingsLoaded: true,
    }),
    'error'
  );

  assert.equal(
    deriveAggregateFreshnessState({
      enabled: false,
      isOnline: true,
      fromCache: false,
      syncErrors: { bookings: '', waitlist: '', locks: '' },
      hasBookingsLoaded: true,
    }),
    'disconnected'
  );

  assert.equal(
    deriveAggregateFreshnessState({
      enabled: true,
      isOnline: true,
      fromCache: false,
      syncErrors: { bookings: '', waitlist: '', locks: '' },
      hasBookingsLoaded: true,
    }),
    'connected'
  );
});
