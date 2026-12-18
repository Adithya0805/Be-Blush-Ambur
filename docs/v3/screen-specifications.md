# BE BLUSH 3.0 — Studio OS Screen Specifications

## 1. Business Overview (Priority 1)
- **Purpose**: Instant 5-second health check when the owner opens `/#admin`.
- **Desktop Layout**:
  - Row 1 (4 KPI Cards): `Pending Requests` (amber count, clicks to Appointments->Pending), `Today's Confirmed/Visits`, `Today's Open Salon & Bridal Hours`, `Completed Today (Est. Value)` *(explicitly labeled Pay at Studio Estimate)*.
  - Row 2 (2-Column Split): Left `Needs Action` (newest pending 3-hour holds with inline **Confirm**, **Reject**, **WhatsApp** buttons); Right `Today's Dual-Chair Timeline` (compact hourly strip for Salon Chair & Bridal Suite + quick `+ Walk-In`).
- **Mobile Layout**: Single-column stack: 2x2 KPI grid -> `Needs Action` cards (1-tap Confirm/Reject on card) -> `Today's Timeline` summary.
- **Data Definitions**: Derived strictly from `bookings`, `booking_slots`, `blocked_slots`, `site_settings`, and `waitlist` (zero fabricated metrics).

## 2. Appointment Command Centre (`Appointments` — Priority 2)
- **Purpose**: Fast triage, search, and lifecycle management of all appointments.
- **Controls**: Search (name, phone, reference `BB-*`), Date scope (`Today`, `Upcoming`, `Past 30 Days`), Status pills (`All`, `Pending Hold`, `Confirmed`, `Completed`, `Cancelled/Rejected`), Chair filter (`All`, `Salon Chair`, `Bridal Suite`).
- **Row / Card Anatomy**: Reference badge, Status pill, Customer Name + Phone (`tel:` & `wa.me`), Service(s) + Duration, Date & Time window, Chair badge, Estimated Price, Notes/Venue Address, and inline actions (**Confirm**, **Reject**, **Complete**, **Reschedule**, **Cancel**, **WhatsApp**).

## 3. Live Studio Calendar (`Live Calendar` — Priority 3)
- **Purpose**: Visual dual-chair slot control.
- **Desktop Layout**: Left `Month Grid` (booking count dots + holiday badges); Right `Selected Day Dual-Chair Grid` (`Salon Chair` 9 AM–9 PM vs `Bridal Suite` 4 AM–9 PM) with click-to-block/unblock hour, batch day-block, click open hour to open `+ Walk-In` prefilled, and click booked slot to Confirm/Complete/Reschedule/Cancel.
- **Mobile Layout**: Compact week/month toggle -> Segmented `Salon Chair` | `Bridal Suite` switcher -> vertical hourly slots with `>= 44px` tap targets.

## 4. Remaining Modules (Summary Specs)
- **Waitlist**: Filterable by `Waiting` / `Contacted` / `Booked` / `Dismissed`; shows full `service_ids` list, total `estimated_minutes`, `price_label`, preferred window, and 1-tap `Book Walk-In` prefilling customer + services.
- **Customers**: Search by name/phone/tag; KPI strip (`Total Customers`, `Repeat Visitors`, `VIP`); clicking a customer opens a slide-over CRM drawer with visit history, total estimated spend on *completed* visits, editable notes/tags, and WhatsApp/Call.
- **Services**: Search + Category + Publish status filter; inline price/duration/sort-order display, Edit modal, Add Service modal, and sticky `Unpublished Draft Changes` publish bar.
- **Bridal Studio**: Dedicated filtered view of `bridal` chair appointments (`isBridalServiceSelection` or `chair === 'bridal'`), highlighting **Studio vs Venue/Home Visit** addresses and Muhurtham (`4 AM – 8 AM`) readiness.
- **Finance & Reports**: Date presets (`This Month`, `Last 7 Days`, `Last 30 Days`, `Last Month`, `Custom`); KPIs clearly labeled **Estimated Booking Value** (Completed vs Confirmed/Held), Chair Split, Top Services, Peak Hours, CSV export (formula-escaped), and WhatsApp summary.
- **Website Content Manager**: Separated into `Promotional Offers` (EN/TA banner copy + active toggle) and `Gallery Manager` (upload with `< 200 KB` compression, publish/unpublish, delete) with draft-publish bar.
- **Notification Centre**: Slide-over drawer listing (a) unconfirmed `held` requests ordered by urgency/expiry, and (b) `waiting` waitlist requests, with direct Confirm / View / WhatsApp actions.
- **Studio Settings**: Operating hours (`Salon` & `Bridal`), Studio Phone & WhatsApp number, and Bilingual Holidays manager.
- **Security**: Displays authenticated owner email, verified `admins` row status, active protections (`RLS enabled`, `service_role`-only booking/pass RPCs, rate-limiting active), and `Sign Out` / `Clear Local Admin Cache` buttons.
