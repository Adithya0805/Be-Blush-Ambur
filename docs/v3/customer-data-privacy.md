# Studio OS Phase 2A — Customer Data Privacy & Caching

1. **Zero Persistent PII Storage**:
   - `adminCache.ts` and `customerService.ts` store zero customer names, phone numbers, notes, or booking PII in `localStorage` or `sessionStorage`.
   - `clearLegacyPrivateBrowserCaches()` deletes legacy keys (`beblush_admin_customers_cache_v1`, `beblush_admin_range_v1:*`, `beblush_admin_locks_v1:*`) on session start, logout, and cache invalidation.
2. **Session-Epoch Isolation**:
   - `beginAdminCacheSession()` increments `adminCacheSessionEpoch` and clears all in-memory maps on logout, identity switch, or auth failure.
   - `setCachedBookingsRange`, `setCachedSlotLocksRange`, and `writeCustomersCache` reject writes whose captured `expectedEpoch !== adminCacheSessionEpoch`.
3. **Beauty Passport Boundaries**:
   - Uses strictly stored operational data (`completed` service names, `preferredChair`, `tags`, `notes`). No facial scanning, skin/hair diagnostics, customer photos, or AI profiling.
4. **No PII in Application Logs**: Zero `console.log` of customer phone numbers, names, or private notes.
