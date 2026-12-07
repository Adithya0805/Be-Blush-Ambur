import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  GraduationCap,
  Check,
  CalendarCheck,
  MessageCircle,
  Percent,
  IndianRupee,
} from 'lucide-react';

interface PackageEstimatorProps {
  onBookSlot: (serviceId: string) => void;
}

interface BridalAddon {
  id: string;
  label: string;
  detail: string;
  price: number;
  serviceId: string;
  accent: string;
}

const BRIDAL_ITEMS: BridalAddon[] = [
  {
    id: 'muhurtham',
    label: 'Muhurtham HD / Airbrush Bridal',
    detail: '14-hr sweat-proof base, saree box-pleating & temple jewellery setting',
    price: 25000,
    serviceId: 'hd-bridal',
    accent: '#b83b5e',
  },
  {
    id: 'reception',
    label: 'Evening Reception Couture Glam',
    detail: 'Stage-light sculpted glam, soft smokey rose-gold lids & drape',
    price: 22000,
    serviceId: 'hd-bridal',
    accent: '#c98f46',
  },
  {
    id: 'hydrafacial-pack',
    label: 'Pre-Bridal Korean HydraFacial (2 Sessions)',
    detail: 'Vortex glow infusion + LED barrier therapy 14 & 3 days prior',
    price: 6500,
    serviceId: 'hydrafacial',
    accent: '#266b4e',
  },
  {
    id: 'floral-bun',
    label: 'Reception Floral Bun & Human Hair Extensions',
    detail: 'Textured 3D updo with fresh baby breath & pastel roses',
    price: 6500,
    serviceId: 'hair-arch',
    accent: '#8a4853',
  },
  {
    id: 'keratin-spa',
    label: 'Botanical Keratin Mirror-Shine Hair Revival',
    detail: 'Formaldehyde-free frizz lock for effortless bridal styling',
    price: 5500,
    serviceId: 'keratin',
    accent: '#6c2d5c',
  },
];

const ACADEMY_PLANS = [
  {
    id: 'master-bridal',
    title: 'Master Bridal Artistry',
    duration: '30 Days · Live Model Diploma',
    tuition: 45000,
    kitValue: '₹12,000 Vanity Kit Included',
    projectedBrides: 'Recover full tuition in just 2–3 bridal bookings',
    accent: '#b83b5e',
  },
  {
    id: 'cosmetology-course',
    title: 'Advanced Cosmetology',
    duration: '16 Days · Govt Recognized Certificate',
    tuition: 35000,
    kitValue: 'Clinical Device Lab Access Included',
    projectedBrides: 'Launch skin & HydraFacial studio services immediately',
    accent: '#266b4e',
  },
  {
    id: 'hair-arch',
    title: 'Pro Hair Architecture',
    duration: '7 Days · Intensive Styling Track',
    tuition: 18000,
    kitValue: 'Tool Kit & Placement Mentorship',
    projectedBrides: 'High-demand reception updo & floral styling mastery',
    accent: '#c98f46',
  },
];

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export const PackageEstimator: React.FC<PackageEstimatorProps> = ({ onBookSlot }) => {
  const [mode, setMode] = useState<'bridal' | 'academy'>('bridal');
  const [selectedIds, setSelectedIds] = useState<string[]>(['muhurtham', 'hydrafacial-pack']);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(ACADEMY_PLANS[0].id);
  const [emiMonths, setEmiMonths] = useState<number>(6);

  const toggleItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const bridalSummary = useMemo(() => {
    const chosen = BRIDAL_ITEMS.filter((item) => selectedIds.includes(item.id));
    const subtotal = chosen.reduce((acc, item) => acc + item.price, 0);
    const discountRate = chosen.length >= 3 ? 0.15 : chosen.length === 2 ? 0.1 : 0;
    const savings = Math.round(subtotal * discountRate);
    const finalTotal = subtotal - savings;
    const primaryServiceId = chosen[0]?.serviceId || 'hd-bridal';
    return { chosen, subtotal, discountRate, savings, finalTotal, primaryServiceId };
  }, [selectedIds]);

  const activeCourse =
    ACADEMY_PLANS.find((c) => c.id === selectedCourseId) ?? ACADEMY_PLANS[0];
  const monthlyEmi = Math.round(activeCourse.tuition / emiMonths);

  const whatsappQuote =
    mode === 'bridal'
      ? `Hi BE BLUSH Ambur! I built a custom bridal bundle on your website:\n` +
        `${bridalSummary.chosen.map((i) => `- ${i.label}`).join('\n')}\n` +
        `Estimated Bundle Total: ${formatInr(bridalSummary.finalTotal)}` +
        (bridalSummary.savings > 0 ? ` (includes ${formatInr(bridalSummary.savings)} bundle savings)` : '') +
        `\nPlease share trial availability!`
      : `Hi BE BLUSH Academy! I'm interested in the ${activeCourse.title} (${formatInr(
          activeCourse.tuition
        )}) with the ${emiMonths}-month 0% EMI plan (${formatInr(monthlyEmi)}/month). Please share the next batch dates!`;

  return (
    <section className="w-full py-16 lg:py-20 aurora-promo-surface border-y border-outline-variant/25">
      <div className="max-w-[1440px] mx-auto px-5 lg:px-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <span className="text-xs uppercase tracking-[0.16em] text-accent-berry font-semibold inline-flex items-center gap-1.5">
              <IndianRupee className="w-3.5 h-3.5" />
              <span>Transparent Pricing &amp; Bundle Planner</span>
            </span>
            <h2 className="font-serif-display text-3xl lg:text-4xl font-semibold text-on-surface mt-2 text-balance">
              Build Your Bridal Package or 0% Academy EMI Plan
            </h2>
          </div>

          <div
            className="inline-flex p-1.5 bg-surface-container-lowest border border-outline-variant/35 rounded-full self-start md:self-auto shadow-sm"
            role="tablist"
            aria-label="Calculator mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'bridal'}
              onClick={() => setMode('bridal')}
              className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-all cursor-pointer ${
                mode === 'bridal'
                  ? 'bg-gradient-to-r from-primary to-accent-berry text-white shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>Bridal Bundle Builder</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'academy'}
              onClick={() => setMode('academy')}
              className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-all cursor-pointer ${
                mode === 'academy'
                  ? 'bg-gradient-to-r from-secondary to-accent-emerald text-white shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>0% Academy EMI</span>
            </button>
          </div>
        </div>

        {mode === 'bridal' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Left: Selectable Bridal Services */}
            <div className="lg:col-span-7 flex flex-col gap-3">
              {BRIDAL_ITEMS.map((item) => {
                const checked = selectedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    className={`w-full text-left p-4 md:p-5 rounded-2xl border transition-all flex items-start justify-between gap-4 cursor-pointer ${
                      checked
                        ? 'bg-surface-container-lowest border-primary shadow-[0_10px_28px_rgba(138,72,83,0.12)]'
                        : 'bg-surface-container-lowest/70 border-outline-variant/30 hover:bg-surface-container-lowest'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center mt-0.5 shrink-0 transition-colors ${
                          checked
                            ? 'text-white'
                            : 'border border-outline-variant bg-surface-container-low text-transparent'
                        }`}
                        style={checked ? { backgroundColor: item.accent } : undefined}
                      >
                        <Check className="w-4 h-4" />
                      </span>
                      <div>
                        <span className="font-serif-display text-base md:text-lg font-semibold text-on-surface block">
                          {item.label}
                        </span>
                        <span className="text-xs md:text-sm text-on-surface-variant block mt-0.5">
                          {item.detail}
                        </span>
                      </div>
                    </div>

                    <span className="font-semibold text-sm md:text-base text-primary whitespace-nowrap tabular-nums">
                      {formatInr(item.price)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right: Live Summary Card */}
            <div className="lg:col-span-5 bg-surface-container-lowest rounded-3xl p-6 md:p-7 border border-outline-variant/35 shadow-[0_16px_42px_rgba(30,27,28,0.08)]">
              <div className="flex items-center justify-between pb-4 border-b border-outline-variant/25">
                <span className="text-xs uppercase tracking-[0.14em] font-semibold text-primary">
                  Your Custom Estimate
                </span>
                <span className="text-xs font-semibold text-secondary inline-flex items-center gap-1">
                  <Percent className="w-3.5 h-3.5" />
                  <span>
                    {bridalSummary.discountRate === 0.15
                      ? '15% Royal Bundle Applied'
                      : bridalSummary.discountRate === 0.1
                      ? '10% Multi-Event Applied'
                      : 'Add 2+ to unlock 10–15% off'}
                  </span>
                </span>
              </div>

              <div className="py-5 space-y-2.5 border-b border-outline-variant/25">
                {bridalSummary.chosen.length === 0 ? (
                  <p className="text-sm text-on-surface-variant py-3">
                    Select one or more rituals on the left to calculate your bundle estimate.
                  </p>
                ) : (
                  bridalSummary.chosen.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-sm">
                      <span className="text-on-surface-variant pr-3">{item.label}</span>
                      <span className="font-medium text-on-surface tabular-nums">
                        {formatInr(item.price)}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="py-5 space-y-2">
                {bridalSummary.savings > 0 && (
                  <div className="flex items-center justify-between text-sm text-secondary font-semibold">
                    <span>Multi-Service Bundle Savings</span>
                    <span className="tabular-nums">- {formatInr(bridalSummary.savings)}</span>
                  </div>
                )}
                <div className="flex items-baseline justify-between pt-2">
                  <span className="text-sm font-semibold text-on-surface">Estimated Total</span>
                  <span className="font-serif-display text-3xl font-bold text-gradient-couture tabular-nums">
                    {formatInr(bridalSummary.finalTotal)}
                  </span>
                </div>
                <p className="text-[11px] text-on-surface-variant">
                  Includes complimentary Ambur studio consultation and automated 24h &amp; 2h
                  WhatsApp slot reminders.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  disabled={bridalSummary.chosen.length === 0}
                  onClick={() => onBookSlot(bridalSummary.primaryServiceId)}
                  className="flex-1 py-3 px-5 rounded-full bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <CalendarCheck className="w-4 h-4" />
                  <span>Reserve Live Slot</span>
                </button>
                <a
                  href={`https://wa.me/918825438080?text=${encodeURIComponent(whatsappQuote)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="py-3 px-5 rounded-full bg-secondary-container/70 hover:bg-secondary-container text-on-secondary-fixed text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-secondary" />
                  <span>WhatsApp Quote</span>
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Left: Selectable Academy Courses */}
            <div className="lg:col-span-7 flex flex-col gap-3">
              {ACADEMY_PLANS.map((plan) => {
                const active = plan.id === selectedCourseId;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setSelectedCourseId(plan.id)}
                    className={`w-full text-left p-5 rounded-2xl border transition-all flex items-start justify-between gap-4 cursor-pointer ${
                      active
                        ? 'bg-surface-container-lowest border-secondary shadow-[0_10px_28px_rgba(52,106,53,0.14)]'
                        : 'bg-surface-container-lowest/70 border-outline-variant/30 hover:bg-surface-container-lowest'
                    }`}
                  >
                    <div>
                      <span
                        className="text-[11px] uppercase tracking-wider font-bold block mb-1"
                        style={{ color: plan.accent }}
                      >
                        {plan.duration}
                      </span>
                      <span className="font-serif-display text-lg font-semibold text-on-surface block">
                        {plan.title}
                      </span>
                      <span className="text-xs text-on-surface-variant block mt-1">
                        {plan.kitValue} · {plan.projectedBrides}
                      </span>
                    </div>
                    <span className="font-serif-display text-lg font-bold text-on-surface whitespace-nowrap tabular-nums">
                      {formatInr(plan.tuition)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right: 0% EMI Calculator Card */}
            <div className="lg:col-span-5 bg-surface-container-lowest rounded-3xl p-6 md:p-7 border border-outline-variant/35 shadow-[0_16px_42px_rgba(30,27,28,0.08)]">
              <span className="text-xs uppercase tracking-[0.14em] font-semibold text-secondary block">
                Zero-Interest Career Financing
              </span>
              <h3 className="font-serif-display text-2xl font-semibold text-on-surface mt-1">
                {activeCourse.title}
              </h3>

              <div className="mt-5">
                <div className="flex justify-between text-xs font-semibold text-on-surface-variant mb-2">
                  <span>Select 0% EMI Tenure</span>
                  <span className="text-secondary tabular-nums">{emiMonths} Monthly Payments</span>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {[3, 6, 9].map((months) => (
                    <button
                      key={months}
                      type="button"
                      onClick={() => setEmiMonths(months)}
                      className={`py-2.5 rounded-xl text-xs font-semibold border transition-all tabular-nums cursor-pointer ${
                        emiMonths === months
                          ? 'bg-secondary text-on-secondary border-secondary shadow-sm'
                          : 'bg-surface-container-low text-on-surface-variant border-outline-variant/30 hover:text-on-surface'
                      }`}
                    >
                      {months} Months
                    </button>
                  ))}
                </div>
              </div>

              <div className="my-6 p-5 rounded-2xl bg-secondary-container/35 border border-secondary/20">
                <span className="text-xs text-on-secondary-fixed-variant font-medium block">
                  Your Monthly Installment (0% Interest)
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="font-serif-display text-4xl font-bold text-secondary tabular-nums">
                    {formatInr(monthlyEmi)}
                  </span>
                  <span className="text-xs text-on-surface-variant">/ month × {emiMonths}</span>
                </div>
                <p className="text-xs text-on-surface-variant mt-2">
                  {activeCourse.kitValue}. {activeCourse.projectedBrides}.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => onBookSlot(activeCourse.id)}
                  className="flex-1 py-3 px-5 rounded-full bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <CalendarCheck className="w-4 h-4" />
                  <span>Book Counseling Slot</span>
                </button>
                <a
                  href={`https://wa.me/918825438080?text=${encodeURIComponent(whatsappQuote)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="py-3 px-5 rounded-full bg-secondary-container/70 hover:bg-secondary-container text-on-secondary-fixed text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-secondary" />
                  <span>Get Syllabus</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
