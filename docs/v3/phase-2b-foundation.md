# Studio OS Phase 2B.0 — Catalogue Safety Foundation

Baseline: 0b5645d (Phase 2A). Phase 2B implementation has started, not completed.

## Verified source findings
- AdminServicesTab calls persistCatalog from edit, visibility toggle, reorder, delete and seed actions; these are immediate writes, not isolated drafts.
- publishAdminServicesCatalog upserts a submitted list then deletes omitted IDs. It can also report live success without a configured Supabase client. It does not verify an exact returned ID set.
- Existing draft buffer stores only a proposed list, without a verified base revision. Force refresh can replace the visible draft. The sanitizer caps the catalogue at 350 and normalizes fields; truncation or coercion must never be accepted as a complete publish snapshot.
- Existing supported fields include name/nameTa, category/subgroup, price/isOnwards/qualifier, benefit hints, booking_service_id, estimated_minutes, published and sort_order. Do not invent description, consultation-price or resource columns.

## Delivered in this checkpoint
- Pure catalogueChangePlan helper: compare complete base, draft and fresh server snapshots; produce changed-record upserts only, reject missing IDs, duplicate IDs and conflicting server edits, preserve unrelated external changes, explicitly classify unpublishing instead of deletion.
- Unit-test source for 12 scenarios. The identical pure algorithm passed 12 checks in the ChatGPT JavaScript execution environment. Full TypeScript, application build, repository test suite, Vercel preview and live Supabase tests have not been executed.
- No existing runtime entry points were changed. The helper is not yet connected to publishing. Existing production and development editor behavior remains unchanged.

## Next implementation checkpoints
1. **2B.1 — Draft integration:** use only local draft mutations in the new ServicesModule; keep a complete verified base snapshot tied to the admin session. Safely handle old draft buffers without base evidence. Disallow publish when data is cached, truncated, missing, invalid or offline. Reversible unpublish only; no deletes. Validate raw values before normalization, preserve historical booking snapshots.
2. **2B.2 — Catalogue UX:** responsive category navigation, search, filtering, service editor, supported pricing/duration fields, change review, localized preview and quality checks. Reuse existing IDs, category definitions and booking rules. Do not invent unsupported schema fields.
3. **2B.3 — Safe publishing:** wire planner into a fresh read + reviewed changed-record write; verify exact returned IDs and re-read authoritative records before clearing drafts. Block unsupported destructive and seed paths. Compare-and-write is still subject to a concurrency race without a server-side atomic compare-and-set operation; document this and require an approved solution before production release. Test partial failures and public catalogue/booking synchronization with mocks or isolated staging.
4. **2B.4 — Verification:** run full lint/unit/build/mocked E2E, capture mobile/desktop EN/TA screenshots, compare bundle sizes and document remaining blockers. No live writes, migrations, main merge or production promotion.

## Existing release blockers
Atomic admin rescheduling, isolated live database test coverage, and a safe catalogue publishing contract remain unverified. Keep production baseline d107928 unchanged.
