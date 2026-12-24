# Catalogue Conflict Resolution

## Three-Way Comparison Model
The pure planner (`src/lib/catalogueChangePlan.ts`) compares three complete snapshots:
- **Base** (`session.base`): snapshot loaded when the admin started editing.
- **Current** (`session.current`): latest verified snapshot returned by refresh.
- **Draft** (`session.draft`): local administrator edits in session memory.

## Session-Scoped Draft Helpers (`src/lib/catalogueDraftSession.ts`)
- `refreshCatalogueDraft(session, freshRows)`:
  - Clean workspace → rebases to `freshRows`.
  - Dirty workspace → keeps `base` and `draft` intact and updates only `current`.
- `discardCatalogueDraftItem(session, serviceId)`:
  - Discards only the selected service's draft edit (or removes a newly staged draft) while preserving every unrelated draft edit.
- `rebaseCatalogueDraftItemToCurrent(session, serviceId)`:
  - Advances only that conflicting service's `base` to `current` while keeping the admin's `draft` edit so they can consciously re-review and re-confirm against the latest live server record.

## Review Drawer UX (`ServiceReviewDrawer.tsx`)
- Bilingual (English & Tamil) field labels and conflict explanations.
- Displays 3-way comparison cards (**Original base**, **Latest live server**, **Your local draft**) for conflicts.
- Raw technical database errors are never shown directly to ordinary administrators.
- Drafts persist across refresh, failed publication, network interruption, and conflict detection within the verified admin session, and are cleared immediately on session epoch change / logout.
