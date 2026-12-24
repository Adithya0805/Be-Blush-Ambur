# Studio OS Phase 2A — Customer Metrics Dictionary

All calculations are pure functions in `src/features/studio-os/modules/customers/customerRules.ts`:

| Metric / Classification | Formula & Rules | Data Scope & Safeguards |
|---|---|---|
| **Saved Customers** | `totalSavedCount` from `fetchAdminCustomersPage(..., { count: 'exact' })` | Explicitly distinguishes saved CRM profiles from page row count (`pageRowCount of totalSavedCount`). |
| **Repeat Customers** | Count of customers on loaded page with `completedVisitsInPeriod >= 2` | Only `status === 'completed'` appointments within the 180-day lookback window qualify; excludes pending/cancelled/rejected. |
| **VIP Customers** | Count of profiles with `vip === true` explicitly set by an authorized administrator | Never inferred automatically. |
| **Follow-up Suggested** | `upcomingConfirmedCount === 0` AND `daysSinceLastCompleted >= 30` (default threshold) AND no opt-out tag (`opt-out`, `optout`, `do-not-contact`, `no-whatsapp`) | Deterministic reason string only; manual WhatsApp outreach requiring owner review; zero medical/treatment claims or automated messaging. |
| **Est. Service Value** | Sum of `parsePriceAmountInr(priceLabel)` over `completed` bookings in lookback window | Explicitly labelled `Est. Service Value`, distinct from cash/payment collection. |
