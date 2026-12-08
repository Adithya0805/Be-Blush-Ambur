import React, { useState } from 'react';
import {
  ArrowRight,
  GraduationCap,
  Sparkles,
  Star,
  Award,
  Handshake,
  BadgeCheck,
  CreditCard,
  CheckCircle2,
  MapPin,
  Clock,
  Phone,
  Camera,
  Send,
  MessageCircle,
  Images,
  ListChecks,
} from 'lucide-react';
import {
  ACADEMY_COURSES,
  HERO_IMAGE,
  INQUIRY_OPTIONS,
  OfferingTab,
  TESTIMONIALS,
} from '../data/blushData';
import { ResilientImage } from './ResilientImage';
import { StudioMapCard } from './StudioMapCard';
import { SalonRateCard, SelectedMenuPayload } from './SalonRateCard';

interface HomePageProps {
  activeTab: OfferingTab;
  onTabChange: (tab: OfferingTab) => void;
  onOpenGallery: () => void;
  onOpenBooking: (preselectedService?: string) => void;
  onBookSelectedServices: (payload: SelectedMenuPayload) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  activeTab,
  onTabChange,
  onOpenGallery,
  onOpenBooking,
  onBookSelectedServices,
}) => {
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [serviceType, setServiceType] = useState('');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState(false);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleOpenRateCard = () => {
    onTabChange('salon');
    setTimeout(() => scrollToSection('offerings'), 50);
  };

  const handleExploreCourses = () => {
    onTabChange('academy');
    setTimeout(() => scrollToSection('offerings'), 50);
  };

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phoneNumber.replace(/\D/g, '');
    if (fullName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (digits.length < 10) {
      setFormError('Please provide a valid 10-digit phone number.');
      return;
    }
    if (!serviceType) {
      setFormError('Please select a service or course.');
      return;
    }
    setFormError('');
    setFormSuccess(true);
  };

  const handleResetForm = () => {
    setFullName('');
    setPhoneNumber('');
    setServiceType('');
    setMessage('');
    setFormError('');
    setFormSuccess(false);
  };

  return (
    <div className="flex flex-col w-full">
      {/* WARM SOUTH INDIAN BRIDAL GOLD & BLUSH HERO */}
      <section className="relative w-full bridal-hero-wash overflow-hidden border-b border-outline-variant/25">
        <div className="max-w-[1440px] mx-auto px-5 lg:px-12 pt-10 pb-16 lg:pt-14 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Editorial Headline & Actions */}
            <div className="lg:col-span-7 flex flex-col items-start">
              <p className="text-xs uppercase tracking-[0.15em] text-tertiary font-semibold mb-4">
                B Blush Beauty Salon &amp; Academy · Krishnapuram, Ambur
              </p>

              <h1 className="font-serif-display text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.12] tracking-tight font-semibold text-on-surface text-balance mb-5 max-w-2xl">
                Bridal Artistry, Salon Care &amp; Beauty Academy in{' '}
                <span className="italic text-bridal-gold">Ambur</span>
              </h1>

              <p className="text-base md:text-lg text-on-surface-variant leading-relaxed mb-8 max-w-xl">
                Trusted by Ambur brides and families for 17+ years. Transparent salon pricing from
                daily threading and facials to South Indian bridal airbrush makeup, saree draping,
                and certified academy diplomas.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => onOpenBooking('hd-bridal')}
                  className="px-7 py-3.5 bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold rounded-full shadow-[0_8px_22px_rgba(138,59,75,0.26)] transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <span>Book Live Slot</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleOpenRateCard}
                  className="px-6 py-3.5 bg-surface-container-lowest border border-tertiary/40 text-on-surface text-sm font-semibold rounded-full hover:bg-tertiary-fixed/65 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <ListChecks className="w-4 h-4 text-tertiary" />
                  <span>View Rate Card</span>
                </button>

                <button
                  type="button"
                  onClick={handleExploreCourses}
                  className="px-5 py-3.5 text-secondary text-sm font-semibold rounded-full hover:bg-secondary-container/45 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Academy</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenGallery}
                  className="px-4 py-3.5 text-sm font-semibold text-primary hover:text-on-surface transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Images className="w-4 h-4" />
                  <span>Lookbook</span>
                </button>
              </div>

              {/* Local Trust Stats Strip */}
              <div className="grid grid-cols-3 gap-4 sm:gap-6 mt-11 w-full max-w-lg bg-surface-container-lowest/90 border border-outline-variant/35 p-5 rounded-2xl">
                <div>
                  <div className="font-serif-display text-xl sm:text-2xl font-bold text-primary tabular-nums">
                    1,800+
                  </div>
                  <div className="text-[11px] text-on-surface-variant uppercase tracking-wider mt-0.5">
                    Brides Styled
                  </div>
                </div>
                <div>
                  <div className="font-serif-display text-xl sm:text-2xl font-bold text-tertiary tabular-nums">
                    115
                  </div>
                  <div className="text-[11px] text-on-surface-variant uppercase tracking-wider mt-0.5">
                    Salon Services
                  </div>
                </div>
                <div>
                  <div className="font-serif-display text-xl sm:text-2xl font-bold text-secondary tabular-nums">
                    17+ Yrs
                  </div>
                  <div className="text-[11px] text-on-surface-variant uppercase tracking-wider mt-0.5">
                    In Ambur
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Editorial Arched Bridal Portrait & Local Rating Card */}
            <div className="lg:col-span-5 relative flex justify-center mt-4 lg:mt-0">
              <div className="relative w-full max-w-[400px] aspect-[4/5] rounded-t-[14rem] rounded-b-2xl overflow-hidden shadow-[0_18px_42px_rgba(138,59,75,0.14)] bg-gradient-to-b from-tertiary-fixed via-surface-container-lowest to-primary-fixed p-2 border border-tertiary/25">
                <div className="w-full h-full rounded-t-[13.5rem] rounded-b-xl overflow-hidden relative">
                  <ResilientImage
                    src={HERO_IMAGE.src}
                    alt={HERO_IMAGE.alt}
                    fallbackTitle="BE BLUSH Bridal Couture"
                    className="w-full h-full object-cover object-center transition-transform duration-500 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-on-surface/35 via-transparent to-transparent pointer-events-none" />
                </div>
              </div>

              <div className="absolute -bottom-3 sm:bottom-6 left-2 sm:-left-4 bg-surface-container-lowest/95 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-[0_10px_28px_rgba(31,24,25,0.08)] border border-outline-variant/35 flex items-center gap-3 z-20">
                <div className="w-9 h-9 rounded-full bg-secondary-container flex items-center justify-center shrink-0">
                  <Star className="w-4 h-4 fill-secondary text-secondary" />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-baseline gap-1 tabular-nums">
                    <span className="font-serif-display text-base font-bold text-on-surface">
                      4.9
                    </span>
                    <span className="text-xs text-on-surface-variant">/ 5.0</span>
                  </div>
                  <span className="text-[11px] text-on-surface-variant font-medium">
                    Top Rated in Ambur
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COMPLETE SALON RATE CARD & ACADEMY COURSES SECTION */}
      <section
        id="offerings"
        className="w-full py-16 lg:py-20 bg-surface-container-low/75 border-b border-outline-variant/25 scroll-mt-20"
      >
        <div className="max-w-[1440px] mx-auto px-5 lg:px-12">
          <div className="max-w-3xl mx-auto text-center mb-10">
            <span className="text-xs uppercase tracking-[0.15em] text-tertiary font-semibold">
              Transparent Local Pricing
            </span>
            <h2 className="font-serif-display text-3xl lg:text-4xl font-semibold text-on-surface mt-2 mb-3 text-balance">
              Salon Service Menu &amp; Academy Courses
            </h2>
            <p className="text-sm md:text-base text-on-surface-variant max-w-xl mx-auto leading-relaxed">
              Explore all 8 salon categories with exact Ambur rates—add services to build your
              appointment list, or switch to our certified beauty academy courses.
            </p>

            {/* Primary Dual-Tab Control */}
            <div
              className="inline-flex p-1.5 bg-surface-container-highest rounded-full mt-7"
              role="tablist"
              aria-label="Salon menu and academy courses"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'salon'}
                onClick={() => onTabChange('salon')}
                className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  activeTab === 'salon'
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>Salon Menu</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'academy'}
                onClick={() => onTabChange('academy')}
                className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all inline-flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  activeTab === 'academy'
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                <span>Academy Courses</span>
              </button>
            </div>
          </div>

          {activeTab === 'salon' ? (
            <SalonRateCard onBookSelectedServices={onBookSelectedServices} />
          ) : (
            <div role="tabpanel" className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {ACADEMY_COURSES.map((course) => (
                <article
                  key={course.id}
                  className="bg-surface-container-lowest rounded-2xl border border-outline-variant/35 flex flex-col p-6 hover:-translate-y-1 transition-transform duration-200"
                >
                  <div className="flex items-center justify-between text-xs mb-3">
                    <span className="font-semibold uppercase tracking-wider text-secondary">
                      {course.tier}
                    </span>
                    <span className="text-on-surface-variant font-medium tabular-nums">
                      {course.duration} · {course.tuitionLabel}
                    </span>
                  </div>

                  <h3 className="font-serif-display text-xl font-semibold text-on-surface mb-2">
                    {course.title}
                  </h3>

                  <p className="text-sm text-on-surface-variant leading-relaxed mb-5">
                    {course.description}
                  </p>

                  <ul className="flex flex-col gap-2 mb-6 text-xs text-on-surface-variant flex-1">
                    {course.checklist.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex items-center gap-2 pt-3 border-t border-outline-variant/25">
                    <button
                      type="button"
                      onClick={() => onOpenBooking(course.inquiryValue)}
                      className="flex-1 py-2.5 px-4 bg-primary text-on-primary text-xs font-semibold rounded-full hover:bg-primary-container transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Apply Now
                    </button>
                    <a
                      href={`https://wa.me/918825438080?text=${encodeURIComponent(
                        course.whatsappText
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="py-2.5 px-4 bg-surface-container-low hover:bg-secondary-container/50 text-secondary text-xs font-semibold rounded-full inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* WHY AMBUR CHOOSES BE BLUSH */}
      <section className="w-full max-w-[1440px] mx-auto px-5 lg:px-12 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-surface-container-low p-6 rounded-2xl border border-outline-variant/30">
            <div className="w-11 h-11 rounded-xl bg-primary-fixed flex items-center justify-center mb-4 text-primary">
              <Award className="w-5 h-5" />
            </div>
            <h3 className="font-serif-display text-lg font-semibold text-on-surface mb-1.5">
              17+ Years Experience
            </h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Decades of trusted bridal artistry and beauty academy mentorship nurturing hundreds of
              professionals across Tamil Nadu.
            </p>
          </div>

          <div className="bg-surface-container-low p-6 rounded-2xl border border-outline-variant/30">
            <div className="w-11 h-11 rounded-xl bg-secondary-container flex items-center justify-center mb-4 text-secondary">
              <Handshake className="w-5 h-5" />
            </div>
            <h3 className="font-serif-display text-lg font-semibold text-on-surface mb-1.5">
              100% Practical Training
            </h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Hands-on live masterclasses with real bridal models ensuring you master every contour
              and brushstroke with confidence.
            </p>
          </div>

          <div className="bg-surface-container-low p-6 rounded-2xl border border-outline-variant/30">
            <div className="w-11 h-11 rounded-xl bg-tertiary-fixed flex items-center justify-center mb-4 text-tertiary">
              <BadgeCheck className="w-5 h-5" />
            </div>
            <h3 className="font-serif-display text-lg font-semibold text-on-surface mb-1.5">
              Certified Courses
            </h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Recognized diploma and certification programs empowering aspiring makeup artists to
              launch independent studio brands.
            </p>
          </div>

          <div className="bg-surface-container-low p-6 rounded-2xl border border-outline-variant/30">
            <div className="w-11 h-11 rounded-xl bg-secondary-fixed flex items-center justify-center mb-4 text-on-secondary-fixed-variant">
              <CreditCard className="w-5 h-5" />
            </div>
            <h3 className="font-serif-display text-lg font-semibold text-on-surface mb-1.5">
              Easy EMI Options
            </h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Accessible, zero-stress installment payment plans available across all academy
              programs to turn career ambitions into reality.
            </p>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS SECTION */}
      <section className="w-full py-16 lg:py-20 bg-surface-container-low/60 border-y border-outline-variant/25">
        <div className="max-w-[1440px] mx-auto px-5 lg:px-12">
          <div className="max-w-2xl mb-10">
            <span className="text-xs uppercase tracking-[0.14em] text-secondary font-semibold">
              Client &amp; Alumni Voices
            </span>
            <h2 className="font-serif-display text-3xl lg:text-4xl font-semibold text-on-surface mt-2">
              Loved by Brides &amp; Students
            </h2>
            <p className="text-sm md:text-base text-on-surface-variant mt-2">
              From wedding milestones to career launches, hear from our community in Ambur.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((item) => {
              const avatarClass =
                item.avatarTone === 'primary'
                  ? 'bg-primary-fixed text-on-primary-fixed'
                  : item.avatarTone === 'secondary'
                  ? 'bg-secondary-container text-secondary'
                  : 'bg-tertiary-fixed text-tertiary';

              return (
                <article
                  key={item.id}
                  className="bg-surface-container-lowest p-6 md:p-7 rounded-2xl border border-outline-variant/35 flex flex-col justify-between"
                >
                  <div>
                    <div
                      className="flex items-center gap-1 text-tertiary mb-4"
                      aria-label="5 out of 5 stars"
                    >
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-tertiary text-tertiary" />
                      ))}
                    </div>
                    <p className="text-base text-on-surface italic leading-relaxed mb-6">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                  </div>

                  <div className="flex items-center gap-3 pt-4 border-t border-outline-variant/20">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${avatarClass}`}
                    >
                      {item.initials}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-on-surface">{item.name}</span>
                      <span className="text-xs text-on-surface-variant">{item.role}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SPLIT LOCATION & INQUIRY SECTION */}
      <section
        id="inquiry"
        className="w-full max-w-[1440px] mx-auto px-5 lg:px-12 py-16 lg:py-20 scroll-mt-20"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Side: Salon & Academy Details */}
          <div className="lg:col-span-5 flex flex-col">
            <span className="text-xs uppercase tracking-[0.14em] text-primary font-semibold">
              Connect With Us
            </span>
            <h2 className="font-serif-display text-3xl lg:text-4xl font-semibold text-on-surface mt-2 mb-4 text-balance">
              Visit the Salon in Ambur
            </h2>
            <p className="text-sm md:text-base text-on-surface-variant leading-relaxed mb-7">
              Whether planning your wedding timeline, booking a weekend facial, or joining a beauty
              diploma batch, our senior team is ready to welcome you.
            </p>

            <div className="flex flex-col gap-3.5 mb-7">
              <div className="flex items-start gap-3.5 p-4 rounded-xl bg-surface-container-low border border-outline-variant/30">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <span className="text-sm font-semibold text-on-surface block">
                    Salon &amp; Academy Campus
                  </span>
                  <p className="text-sm text-on-surface-variant">
                    S.K. Road, Krishnapuram, Ambur, Tamil Nadu 635802
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-xl bg-surface-container-low border border-outline-variant/30">
                <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-secondary" />
                </div>
                <div>
                  <span className="text-sm font-semibold text-on-surface block">Working Hours</span>
                  <p className="text-sm text-on-surface-variant tabular-nums">
                    9:00 AM – 10:00 PM Daily (Appointments Recommended)
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-xl bg-surface-container-low border border-outline-variant/30">
                <div className="w-10 h-10 rounded-full bg-tertiary-fixed flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5 text-tertiary" />
                </div>
                <div>
                  <span className="text-sm font-semibold text-on-surface block">
                    Direct Appointments
                  </span>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                    <a
                      href="tel:+918825438080"
                      className="text-sm text-primary font-medium hover:underline"
                    >
                      +91 88254 38080
                    </a>
                    <a
                      href="tel:+919344348207"
                      className="text-sm text-primary font-medium hover:underline"
                    >
                      +91 93443 48207
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-on-surface transition-colors w-fit"
            >
              <Camera className="w-4 h-4" />
              <span>Follow our bridal transformations @beblush_ambur</span>
            </a>
          </div>

          {/* Right Side: Studio Map & Send Inquiry Form */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <StudioMapCard />

            <div className="bg-surface-container-low p-6 md:p-8 rounded-2xl border border-outline-variant/35">
              <h3 className="font-serif-display text-2xl font-semibold text-on-surface mb-1">
                Send Inquiry
              </h3>
              <p className="text-xs md:text-sm text-on-surface-variant mb-6">
                Receive our bridal lookbook or course syllabus brochure within 24 hours.
              </p>

              <form onSubmit={handleInquirySubmit} className="flex flex-col gap-4" noValidate>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col">
                    <label
                      htmlFor="fullName"
                      className="text-xs font-medium text-on-surface-variant mb-1"
                    >
                      Full Name
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full px-4 py-2.5 bg-surface-container-lowest border border-outline-variant/45 rounded-lg text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div className="flex flex-col">
                    <label
                      htmlFor="phoneNumber"
                      className="text-xs font-medium text-on-surface-variant mb-1"
                    >
                      Phone Number
                    </label>
                    <input
                      id="phoneNumber"
                      type="tel"
                      required
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-4 py-2.5 bg-surface-container-lowest border border-outline-variant/45 rounded-lg text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex flex-col">
                  <label
                    htmlFor="serviceType"
                    className="text-xs font-medium text-on-surface-variant mb-1"
                  >
                    Service or Course
                  </label>
                  <select
                    id="serviceType"
                    required
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className="w-full px-4 py-2.5 bg-surface-container-lowest border border-outline-variant/45 rounded-lg text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="" disabled>
                      Select service or course
                    </option>
                    {INQUIRY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col">
                  <div className="flex justify-between items-center mb-1">
                    <label
                      htmlFor="inquiryMessage"
                      className="text-xs font-medium text-on-surface-variant"
                    >
                      Message
                    </label>
                    <span className="text-xs text-on-surface-variant tabular-nums">
                      {message.length} / 280
                    </span>
                  </div>
                  <textarea
                    id="inquiryMessage"
                    rows={3}
                    maxLength={280}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write your inquiry here (wedding date, course queries, timing preference)..."
                    className="w-full px-4 py-2.5 bg-surface-container-lowest border border-outline-variant/45 rounded-lg text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                  />
                </div>

                {formError && (
                  <p className="text-xs font-medium text-error" role="alert">
                    {formError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="px-4 py-2 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold rounded-full shadow-[0_4px_14px_rgba(138,59,75,0.25)] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <span>Submit Inquiry</span>
                    <Send className="w-4 h-4" />
                  </button>
                </div>

                {formSuccess && (
                  <div
                    role="status"
                    className="p-4 bg-secondary-container text-on-secondary-fixed rounded-xl text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-secondary shrink-0" />
                      <span>
                        Thank you, {fullName}! Your inquiry has been forwarded to our senior
                        coordinator.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetForm}
                      className="text-xs font-semibold text-secondary underline self-end sm:self-center cursor-pointer"
                    >
                      Send Another
                    </button>
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
