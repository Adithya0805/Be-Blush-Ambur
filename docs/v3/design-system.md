# BE BLUSH 3.0 — Studio OS Design System

## 1. Visual Identity ("Luxury SaaS")
Deep emerald authority paired with crisp white/light-neutral operational surfaces and restrained champagne gold accents.

### Colour Tokens (Scoped to Studio OS)
- **Primary Brand / Active**: `#062619` (Dark Emerald) & `#0B3D2E` (Deep Emerald)
- **Surface Canvas**: `#F6F7F5` (Light Neutral Workspace)
- **Card / Panel Surface**: `#FFFFFF` (Crisp White)
- **Subtle Elevated Surface**: `#FAF7F0` (Warm Ivory for highlights/headers)
- **Restrained Gold Accent**: `#C9A96E` (Active indicator, primary highlight, premium badges — never heavy gradients)
- **Primary Text**: `#141D19`
- **Muted / Secondary Text**: `#5C6962`
- **Border / Hairline**: `#E4E7E4`
- **Semantic Statuses**:
  - `Held / Pending`: `#FEF6E6` bg / `#8A5A00` text / `#E8C97A` border
  - `Confirmed`: `#ECFDF3` bg / `#0F6B3E` text / `#A7E3C1` border
  - `Completed`: `#EFF6FF` bg / `#1E40AF` text / `#BFDBFE` border
  - `Rejected / Cancelled / Expired`: `#FEF2F2` bg / `#991B1B` text / `#FECACA` border

## 2. Typography & Icons
- **Latin UI Font**: `Inter` (loaded cleanly for Studio OS, `400`, `500`, `600`, `700`, `tabular-nums` for prices/times/counts).
- **Tamil Font**: `Noto Sans Tamil` (`400`, `500`, `600`, `700`) with `leading-relaxed` so Tamil glyphs never clip.
- **Icons**: `lucide-react` (`1.75px` stroke, `16px` inline, `20px` nav).

## 3. Layout & Navigation Shell
- **Desktop (`>= 1024px`)**:
  - Fixed left sidebar (`240px` expanded / `72px` collapsed) grouped into:
    - *Operations*: Business Overview, Appointments, Live Calendar, Waitlist, Bridal Studio
    - *Growth & Catalog*: Customers, Services, Finance & Reports
    - *Website & System*: Website Content, Studio Settings, Security
  - Sticky top utility bar (`60px`): Active module title, Data Freshness pill (`Live` / `Cached` + last synced time), **Notification Centre** bell + unread badge, `+ Walk-In` primary button, `EN / தமிழ்` toggle.
- **Mobile (`< 1024px`)**:
  - Sticky compact top bar (`56px`): Studio OS mark, module title, Notification bell, `+ Walk-In`, `EN / தமிழ்`.
  - Fixed bottom navigation (`5` primary items with `>= 44px` targets + safe-area inset): `Overview`, `Appointments`, `Calendar`, `Customers`, `More` (opens clean bottom sheet/drawer for `Waitlist`, `Services`, `Bridal Studio`, `Finance & Reports`, `Website Content`, `Studio Settings`, `Security`).

## 4. Component Primitives
- **Cards**: `rounded-lg border border-[#E4E7E4] bg-white p-4 sm:p-5` (no heavy drop shadows).
- **Tables (Desktop) / Stacked Cards (Mobile)**: Responsive switch at `md:` (`768px`) so mobile never scrolls horizontally.
- **Drawers & Modals**: Slide-over right drawer on desktop (`max-w-lg`) / bottom sheet on mobile for Walk-In, Customer Detail, and Notification Centre.
- **Interactive States**: Minimum `44x44px` touch targets, visible `:focus-visible` emerald outline (`ring-2 ring-[#0B3D2E]`), disabled/loading spinners preventing double-submit.
