# Booking Recovery & Race-Protection Verification

## Fixed Sequence in `src/hooks/useBookingFlow.ts`
1. **Synchronous ref lock (`submittingRef.current = true`)** acquired BEFORE any `await` or validation return (stops rapid double-clicks from issuing duplicate authoritative fetches or booking calls).
2. **Unresolved attempt recovery FIRST (`unresolvedAttemptRef.current`)**:
   - Stores the **exact original request payload and idempotency key** in memory only (zero customer PII persisted to web storage).
   - If an attempt failed with a network drop, timeout, or unknown outcome, the next click recovers using the **original payload and idempotency key** even if the service's price, duration, or visibility changed afterward.
   - Cleared only on success or definite business rejections (where no booking row was created).
3. **Authoritative pre-submission revalidation** (`fetchAuthoritativePublishedServices()`) runs strictly for genuinely **new** attempts, with exact record-count checking (`{ count: 'exact' }`) and superseded-ticket rejection.
4. **Verified empty catalogue handling**: `catalogueSyncStatus.source === 'verified_empty'` bypasses the loading early-return so previously selected services are properly flagged as `unpublished` (`allUnpublished: true`) instead of silently passing.
5. **Lock release**: `submittingRef.current = false` and `setSubmitting(false)` execute unconditionally in `finally`.
