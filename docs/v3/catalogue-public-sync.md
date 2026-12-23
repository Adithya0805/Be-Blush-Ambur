# Public Catalogue Synchronization

## Changes in `src/lib/servicesCatalog.ts`
- **No private draft leakage in public cache**: `writeCachedAllServices()` now stores strictly `filterPublishedCatalogServices(items)` in `localStorage` under `beblush_public_services_doc_v2`.
- **Single shared Realtime listener**: `ensurePublicServicesListener()` maintains one subscription per tab (`public-services-realtime`) watching `public.services` and `public.categories`.
- **Visibility-aware refresh**: Added a throttled (15-second cooldown) `document.visibilitychange` handler inside the existing singleton listener so returning browser tabs refresh published services without creating duplicate subscriptions.
- **Accurate fallback labeling**: Empty Supabase reads returning cached/default data are now explicitly marked `fromCache: true` (`source: 'fallback_empty'`), never labeled as live.
- **Explicit post-publication helper**: Exported `refreshPublicServicesFromAuthoritativeServer()` to invalidate the public cache, fetch `published = true` rows from Supabase, update cache, and notify subscribers.

## Downstream Impact
- Website service sections, Quick Services, Bridal selection, and Express Booking all consume `usePublishedServicesCatalog()` and automatically reflect updated prices, durations, and unpublishes without exposing unpublished draft records.
