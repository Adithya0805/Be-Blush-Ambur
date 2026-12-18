# BE BLUSH 2.0 — Current vs Proposed Booking Workflow

## 1. Current Booking Workflow (As-Is)
1. **Discovery**: Customer browses `HomePage`, `ServicesPage`, or `BridalPage` and adds items to an e-commerce-style `BookingBagSheet`.
2. **Bag Review**: Customer opens `BookingBagSheet` to review items and click "Proceed to Booking".
3. **Booking Page (`LiveSlotsPage.tsx`)**:
   - Must choose between `Studio Visit` and `Special Events & Bridal` tabs.
   - Re-encounters `StudioServicePicker` / bag summary.
   - Picks date (`CompactDatePicker`) and hour (`SlotTimeGrid`), with frontend using `estimatedMinutes - 15` grace math while DB enforces strict `ceil(minutes / 60)`.
   - Enters Name, Phone, optional Notes.
   - Sees two competing CTAs: `RESERVE & SEND ON WHATSAPP` and `CHAT DIRECTLY ON WHATSAPP`.
4. **Outcome**: If a 75m or 135m service was chosen, DB rejects `p_slot_count` with an error; if >360m was chosen, slots are silently capped at 6.

## 2. Proposed Express Booking Workflow (To-Be)

### Entry Points
- **Direct `/book` or "Book Now"**: Opens `ExpressBookingPage` at Stage 1 (with popular services shown immediately).
- **From a Service Card (Home / Services / Bridal)**: Opens `ExpressBookingPage` with that service **preselected**; customer can immediately tap "Continue" or jump to Stage 2.

### Stage 1 — Select Service
1. Owner-curated **Popular Services** appear at the top (no blank search screen).
2. Instant **English & Tamil search** + optional "Browse full menu" toggle.
3. Tap to add/remove one or more services; compact bottom/inline bar shows count, total price, estimated duration, and **Choose Time →**.
4. If total duration exceeds the maximum single-booking limit, display a clear bilingual message recommending splitting or contacting the studio (never silently truncate).

### Stage 2 — Select Time
1. Quick date selector: **Today**, **Tomorrow**, and **Choose Date**.
2. **Earliest Available Slot** is highlighted at the top for 1-tap selection.
3. Only valid consecutive start times are shown (accounting for DB-authoritative `slot_count`, holidays, blocked slots, past hours, and non-expired holds).
4. Eligible chair (`salon` / `bridal`) is selected automatically.
5. If no slots fit on the chosen date, show nearest available alternatives or contextual **Join Waitlist**.

### Stage 3 — Complete Booking
1. Compact summary: Selected Services, Date & Time Window, Estimated Duration, Estimated Total, **Pay at Studio (₹0 Advance)**.
2. Inputs: **Full Name** and **Mobile Number (+91)** only; **Add optional note** collapsed by default.
3. Single primary button: **Request Appointment** (disabled while submitting to prevent duplicates).

### Confirmation & Recovery
- Displays **Booking Reference** (`BB-YYMMDD-XXXX`), live status badge (`Request Received — Held for 3 hours` vs `Confirmed`), **My Booking** button (reschedule/cancel), **Add to Calendar (.ics)**, and optional **Send on WhatsApp** button.
- If a network timeout occurs after submission, preserves form/selection state and offers a safe retry + "Check My Booking" recovery path.
