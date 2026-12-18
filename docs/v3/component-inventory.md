# Studio OS Phase 1A — Component & Module Inventory

| File | Responsibility | Status |
|---|---|---|
| `src/components/AdminDashboard.tsx` | Thin wrapper delegating to `StudioOsApp` | Updated |
| `src/features/studio-os/StudioOsApp.tsx` | Main Studio OS root, auth gate, shell wiring, lazy font loading, module routing, walk-in & confirm modals | New |
| `src/features/studio-os/types/index.ts` | Shared `StudioModuleId`, `StudioNavItem`, `DataFreshnessState`, `StudioNotificationItem` types | New |
| `src/features/studio-os/config/studioConfig.ts` | Centralized Studio OS config & `StudioSettingsRecord` helpers | New |
| `src/features/studio-os/config/navigation.ts` | Grouped sidebar & mobile primary/secondary navigation definitions (`Planned` flags) | New |
| `src/features/studio-os/i18n/studioOsI18n.ts` | Complete English & Tamil UI strings for shell, auth, freshness, notifications, and planned states | New |
| `src/features/studio-os/styles/studio-os.css` | Scoped `.studio-os-root` CSS tokens, card/scroll helpers, reduced-motion rules | New |
| `src/features/studio-os/hooks/useAdminAuth.ts` | Supabase Auth session check, `admins` table verification, login/logout, cache clearing | New |
| `src/features/studio-os/hooks/useAdminRealtime.ts` | Bookings/waitlist/slot locks subscription, 5 freshness states, `online`/`offline`, notifications | New |
| `src/features/studio-os/hooks/useAdminActions.ts` | Booking confirm/reject/complete/cancel, slot block/unblock, waitlist dismiss, decision banner | New |
| `src/features/studio-os/components/StudioAdminLogin.tsx` | Emerald Executive owner sign-in, session check, unauthorized rejection screen, EN/TA toggle | New |
| `src/features/studio-os/components/NotificationCentreDrawer.tsx` | Action-required & informational notification drawer with module navigation & manual refresh | New |
| `src/features/studio-os/components/layout/StudioOsShell.tsx` | Responsive desktop/mobile shell container | New |
| `src/features/studio-os/components/layout/StudioSidebar.tsx` | Desktop `248px`/`72px` collapsible sidebar with grouped nav & pending badge | New |
| `src/features/studio-os/components/layout/StudioCommandBar.tsx` | Desktop top command bar with IST date, freshness pill, EN/TA, notifications, `+ New Booking` | New |
| `src/features/studio-os/components/layout/MobileNavigation.tsx` | `MobileHeader` + 5-item `MobileNavigation` bottom bar | New |
| `src/features/studio-os/components/layout/MobileMoreSheet.tsx` | Accessible bottom sheet for secondary & planned modules on mobile | New |
| `src/features/studio-os/components/ui/AdminButton.tsx` | Typed primary/secondary/ghost/danger button primitive | New |
| `src/features/studio-os/components/ui/AdminCard.tsx` | Surface card primitive | New |
| `src/features/studio-os/components/ui/AdminHeaders.tsx` | `AdminPageHeader` & `AdminSectionHeader` | New |
| `src/features/studio-os/components/ui/AdminFormControls.tsx` | `AdminInput`, `AdminSelect`, `AdminSearchInput`, `AdminFilterBar` | New |
| `src/features/studio-os/components/ui/AdminStatusBadge.tsx` | Semantic status badge with readable text labels | New |
| `src/features/studio-os/components/ui/AdminDataTable.tsx` | Responsive table primitive with empty/loading support | New |
| `src/features/studio-os/components/ui/AdminOverlay.tsx` | `AdminDrawer`, `AdminDialog`, `AdminToast`, `AdminTooltip` | New |
| `src/features/studio-os/components/ui/index.ts` | Barrel export for UI primitives | New |
| `src/features/studio-os/components/feedback/AdminFeedback.tsx` | `AdminEmptyState`, `AdminErrorState`, `AdminSkeleton` | New |
| `src/features/studio-os/components/feedback/DataFreshnessIndicator.tsx` | Live/Refreshing/Cached/Disconnected/Error badge + refresh button | New |
