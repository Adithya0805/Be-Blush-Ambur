# BE BLUSH 3.0 — Studio OS Product Requirements

## 1. Vision
Transform the BE BLUSH owner panel into a **mobile-first salon business operating system** ("Studio OS") that gives the owner instant situational awareness, 1-tap appointment control, clean separation of studio operations vs website content, and zero regression to the live Express Booking experience.

## 2. Non-Negotiable Principles
1. **Express Booking Untouched**: Customer-facing `/#slots` and public booking APIs remain unchanged.
2. **Data Honesty**: Never fabricate metrics or present `bookings.price_inr` (estimated service total at booking under Pay at Studio) as collected cash/online payments. Clearly distinguish:
   - **Estimated Value (Held / Confirmed)**
   - **Estimated Completed Value (Completed Visits)**
3. **Bilingual EN + தமிழ்**: Every Studio OS label, status, empty state, and toast supports English and Tamil.
4. **Mobile-First + Desktop Command**: Comfortable 1-handed mobile operation (`>= 44px` touch targets, sticky bottom nav) and dense, scannable desktop workspace (left sidebar + top utility bar).

## 3. Existing vs Proposed Modules

| Module | Status | Scope |
| --- | --- | --- |
| **1. Business Overview** | **New (Refactored from Today)** | Live KPIs (Pending Holds, Today's Visits, Open Slots, Completed Est. Value), urgent hold queue, quick walk-in/block shortcuts. |
| **2. Appointments** | **Enhanced (from Today)** | Unified filterable appointment list (Pending Holds, Confirmed, Completed, Rejected/Cancelled), inline Confirm/Reject/Complete/Reschedule/WhatsApp. |
| **3. Live Calendar** | **Enhanced (from Calendar)** | Day & Month dual-chair view (`Salon Chair` / `Bridal Suite`), hour blocking, batch day-block, walk-in creation, reschedule. |
| **4. Waitlist** | **Promoted (from Today)** | Dedicated queue with multi-service details (`service_ids`), estimated duration/price, Contacted / Book Walk-In / Dismiss actions. |
| **5. Customers** | **Existing (Refactored)** | Searchable CRM directory by normalized phone, visit history, estimated completed spend, tags, notes, WhatsApp/Call. |
| **6. Services** | **Existing (Refactored)** | Bilingual service catalogue CRUD, publish/hide, sort order, price, duration, draft diff & publish bar. |
| **7. Bridal Studio** | **New Dedicated View** | Filtered view of `bridal` chair appointments (4 AM – 8 AM Muhurtham + day), Studio vs Venue/Home Visit address visibility, bridal package lookup. |
| **8. Finance and Reports** | **Enhanced (from Reports)** | Date-bounded estimated revenue (clearly labeled *Pay at Studio Estimate*), chair split, top services, peak hours, CSV export, WhatsApp summary. |
| **9. Website Content Manager** | **Promoted (from Settings)** | Offers/promo banner editor + Gallery upload (< 200 KB) & publish toggle, with live public preview link. |
| **10. Notification Centre** | **New** | Persistent in-app feed of new incoming holds, expiring holds (< 30m), and active waitlist requests derived from live DB state (no fake push claims). |
| **11. Studio Settings** | **Focused (from Settings)** | Studio phone, WhatsApp number, Salon/Bridal operating hours, holidays, and draft/publish controls. |
| **12. Security** | **New** | Signed-in owner session info, `admins` verification status, active RLS/API protection summary, sign-out & cache-reset controls. |
