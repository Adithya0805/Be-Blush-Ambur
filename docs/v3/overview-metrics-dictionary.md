# Studio OS Phase 1B — Overview Metrics Dictionary

All calculations are pure functions in `src/features/studio-os/modules/overview/overviewMetrics.ts` using `Asia/Kolkata` (`+05:30`) date/hour boundaries.

| Metric / Widget | Formula & Filters | Exclusions / Edge Rules | Source Fields |
|---|---|---|---|
| **IST Greeting Period** | `getIstHour(nowMs)`: `4..11` = morning, `12..16` = afternoon, `17..3` = evening | Uses `Intl.DateTimeFormat(..., { timeZone: 'Asia/Kolkata' })` | `nowMs` |
| **Today's Visits** | Count where `date === todayStr && status ∈ {'confirmed', 'completed'}` | Returns `null` when `!hasLoaded` (`loading`/`unavailable`). Separately exposes `todayConfirmedCount` & `todayCompletedCount`. | `bookings.date`, `bookings.status` |
| **Pending Requests** | Count where `status === 'held'` and `!(expiresAtMs <= nowMs)` | Expired holds are excluded. Separately counts `pendingTodayCount` (`date === todayStr`) and `pendingFutureCount` (`date > todayStr`). | `bookings.status`, `bookings.expiresAtMs`, `bookings.date` |
| **Completed Today** | Count where `date === todayStr && status === 'completed'` | Returns `null` when `!hasLoaded`. | `bookings.date`, `bookings.status` |
| **Estimated Booking Value** | Sum `parsePriceAmountInr(priceLabel)` for `date === todayStr && status ∈ {'confirmed', 'completed'}` | Excludes `held`, `cancelled`, `rejected`. Never labelled as actual revenue, profit, or collected payment. `0` only when loaded data confirms zero. | `bookings.priceLabel`, `bookings.status`, `bookings.date` |
| **Action Queue** | Priority order: (1) `held` with `0 < msRemaining <= 45m`, (2) other active `held`, (3) `waitlist.status === 'waiting'`, (4) `syncErrors.{bookings,waitlist,locks}` | Expired holds (`expiresAtMs <= nowMs`) are never actionable. | `bookings`, `waitlist`, `syncErrors` |
| **Next Appointment** | Earliest `status === 'confirmed' && date === todayStr` with `istDateHourToEpochMs(date, hour) > nowMs` | Returns `null` if none remaining today; no fabricated data. | `bookings.date`, `bookings.hour`, `bookings.status` |
| **Chair Availability** | Per chair (`salon`, `bridal`): evaluates `getChairHoursFromSettings(settings, chairId)` against `findHolidayForDate` & `todayDualLocks[chairId]` | On holiday: `remainingBookableHours = 0`, `nextAvailableHour = null`. Past hours (`hour <= currentIstHour`) are never counted as remaining availability. Expired holds in `slot_locks` count as `available`. | `studioSettings`, `todayDualLocks`, `nowMs` |
| **Weekly Performance** | 7-day IST window `[shiftLocalDateStr(todayStr, -6), todayStr]` counting `confirmed`, `completed`, `cancelled` per date | Fetched via `fetchAdminBookingsByDateRange`; no artificial history or comparison percentages. | `bookings.date`, `bookings.status` |
