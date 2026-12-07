import React, { useState } from 'react';
import { motion } from 'motion/react';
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
  Wand2,
} from 'lucide-react';
import {
  ACADEMY_COURSES,
  HERO_IMAGE,
  INQUIRY_OPTIONS,
  OfferingTab,
  SALON_SERVICES,
  TESTIMONIALS,
} from '../data/blushData';
import { ResilientImage } from './ResilientImage';
import { StudioMapCard } from './StudioMapCard';
import { AiBridalStylist } from './AiBridalStylist';
import { TransformationShowcase } from './TransformationShowcase';
import { PackageEstimator } from './PackageEstimator';

interface HomePageProps {
  activeTab: OfferingTab;
  onTabChange: (tab: OfferingTab) => void;
  onOpenGallery: () => void;
  onOpenBooking: (preselectedService?: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  activeTab,
  onTabChange,
  onOpenGallery,
  onOpenBooking,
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
      {/* SPLIT HERO SECTION WITH EDITORIAL AURORA WASH */}
      <section className="relative w-full aurora-hero-bg overflow-hidden border-b border-outline-variant/20">
        <div className="max-w-[1440px] mx-auto px-5 lg:px-12 pt-10 pb-16 lg:pt-14 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Editorial Headline & Actions */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 flex flex-col items-start"
            >
              <p className="text-xs uppercase tracking-[0.16em] text-accent-berry font-semibold mb-4">
                Beauty Salon · AI Bridal Studio · Academy · Krishnapuram, Ambur
              </p>

              <h1 className="font-serif-display text-[clamp(2.25rem,4.1vw,3.6rem)] leading-[1.1] tracking-tight font-semibold text-on-surface text-balance mb-5 max-w-2xl">
                Luxury Bridal Artistry &amp; Professional Beauty Academy in{' '}
                <span className="italic text-gradient-couture">Ambur</span>
              </h1>

              <p className="text-base md:text-lg text-on-surface-variant leading-relaxed mb-8 max-w-xl">
                Backed by 17+ years of mentor expertise in bespoke bridal makeup, AI-personalized
                color matching, Korean HydraFacial glow rituals, and certified cosmetology career
                pathways.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => onOpenBooking('hd-bridal')}
                  className="px-7 py-3.5 bg-gradient-to-r from-primary via-accent-berry to-primary text-on-primary text-sm font-semibold rounded-full shadow-[0_10px_26px_rgba(184,59,94,0.3)] hover:brightness-105 transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <span>Book Live Slot</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('ai-stylist')}
                  className="px-6 py-3.5 bg-surface-container-lowest/90 border border-accent-gold/50 text-on-surface text-sm font-semibold rounded-full hover:bg-accent-gold-soft/75 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-sm cursor-pointer"
                >
                  <Wand2 className="w-4 h-4 text-accent-gold" />
                  <span>Try AI Bridal Stylist</span>
                </button>

                <button
                  type="button"
                  onClick={handleExploreCourses}
                  className="px-5 py-3.5 text-secondary text-sm font-semibold rounded-full hover:bg-secondary-container/40 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Explore Academy</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenGallery}
                  className="px-4 py-3.5 text-sm font-semibold text-primary hover:text-accent-berry transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Images className="w-4 h-4" />
                  <span>Lookbook</span>
                </button>
              </div>

              {/* Trust Stats Strip */}
              <div className="grid grid-cols-3 gap-4 sm:gap-6 mt-11 w-full max-w-lg bg-surface-container-lowest/85 backdrop-blur-md border border-outline-variant/30 p-5 rounded-2xl shadow-[0_10px_28px_rgba(138,72,83,0.06)]">
                <div>
                  <div className="font-serif-display text-xl sm:text-2xl font-bold text-accent-berry tabular-nums">
                    1,800+
                  </div>
                  <div className="text-[11px] text-on-surface-variant uppercase tracking-wider mt-0.5">
                    Brides Styled
                  </div>
                </div>
                <div>
                  <div className="font-serif-display text-xl sm:text-2xl font-bold text-accent-gold tabular-nums">
                    450+
                  </div>
                  <div className="text-[11px] text-on-surface-variant uppercase tracking-wider mt-0.5">
                    Graduates
                  </div>
                </div>
                <div>
                  <div className="font-serif-display text-xl sm:text-2xl font-bold text-secondary tabular-nums">
                    17+ Yrs
                  </div>
                  <div className="text-[11px] text-on-surface-variant uppercase tracking-wider mt-0.5">
                    Excellence
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Right Column: Editorial Arched Portrait & Floating Rating Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 relative flex justify-center mt-4 lg:mt-0"
            >
              {/* Soft Luminous Color Frame Halo */}
              <div
                aria-hidden="true"
                className="absolute -inset-3 rounded-t-[15rem] rounded-b-3xl bg-gradient-to-tr from-[#b83b5e]/20 via-[#f3c98b]/25 to-[#b5f2af]/25 blur-2xl pointer-events-none"
              />

              <div className="relative w-full max-w-[410px] aspect-[4/5] rounded-t-[14rem] rounded-b-2xl overflow-hidden shadow-[0_22px_50px_rgba(138,72,83,0.18)] bg-gradient-to-b from-[#f9ebd6] via-surface-container-lowest to-[#ffd9dd] p-2.5 border border-white/80">
                <div className="w-full h-full rounded-t-[13.5rem] rounded-b-xl overflow-hidden relative">
                  <ResilientImage
                    src={HERO_IMAGE.src}
                    alt={HERO_IMAGE.alt}
                    fallbackTitle="BE BLUSH Bridal Couture"
                    className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-on-surface/40 via-transparent to-transparent pointer-events-none" />
                </div>
              </div>

              {/* Floating Rating Badge */}
              <div className="animate-gentle-float absolute -bottom-3 sm:bottom-6 left-2 sm:-left-4 bg-surface-container-lowest/95 backdrop-blur-md px-4 py-2.5 rounded-2xl shadow-[0_12px_30px_rgba(0,0,0,0.1)] border border-outline-variant/30 flex items-center gap-3 z-20">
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
            </motion.div>
          </div>
        </div>
      </section>

      {/* AI BRIDAL LOOK & COLOR-MATCH STUDIO */}
      <AiBridalStylist onBookPackage={onOpenBooking} />

      {/* INTERACTIVE SIGNATURE COLOR STORIES & STUDIO VISUAL LAB */}
      <TransformationShowcase
        onOpenGallery={onOpenGallery}
        onOpenBooking={onOpenBooking}
      />

      {/* DUAL-TAB SERVICES & ACADEMY SECTION */}
      <section
        id="offerings"
        className="w-full py-16 lg:py-20 bg-surface-container-low/80 border-y border-outline-variant/20 scroll-mt-20"
      >
        <div className="max-w-[1440px] mx-auto px-5 lg:px-12">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <span className="text-xs uppercase tracking-[0.14em] text-primary font-semibold">
              Curated Portfolios
            </span>
            <h2 className="font-serif-display text-3xl lg:text-4xl font-semibold text-on-surface mt-2 mb-3 text-balance">
              Artistry &amp; Professional Education
            </h2>
            <p className="text-sm md:text-base text-on-surface-variant max-w-xl mx-auto leading-relaxed">
              Switch between our bespoke in-salon bridal and skincare therapies, or explore
              industry-certified curriculum designed to launch independent beauty careers.
            </p>

            {/* Segmented Tab Controls */}
            <div
              className="inline-flex p-1.5 bg-surface-container-highest rounded-full mt-7"
              role="tablist"
              aria-label="Service and academy offerings"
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
            <div
              role="tabpanel"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              {SALON_SERVICES.map((service) => (
                <article
                  key={service.id}
                  className="bg-surface-container-lowest rounded-2xl overflow-hidden border border-outline-variant/30 flex flex-col group hover:-translate-y-1 transition-transform duration-200"
                >
                  <div className="aspect-[4/3] relative overflow-hidden bg-surface-container">
                    <ResilientImage
                      src={service.image}
                      alt={service.imageAlt}
                      fallbackTitle={service.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-on-surface/65 via-transparent to-transparent pointer-events-none" />
                    <span className="absolute bottom-3 left-3 text-xs font-medium text-surface tracking-wide">
                      {service.tag} · {service.duration}
                    </span>
                  </div>

                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex items-baseline justify-between gap-2 mb-2">
                      <h3 className="font-serif-display text-lg font-semibold text-on-surface">
                        {service.title}
                      </h3>
                      <span className="text-sm font-bold text-primary whitespace-nowrap tabular-nums">
                        {service.priceLabel}
                      </span>
                    </div>

                    <p className="text-sm text-on-surface-variant leading-relaxed mb-5 flex-1">
                      {service.description}
                    </p>

                    <div className="flex items-center gap-2 pt-3 border-t border-outline-variant/25">
                      <button
                        type="button"
                        onClick={() => onOpenBooking(service.inquiryValue)}
                        className="flex-1 py-2.5 px-3 bg-primary text-on-primary text-xs font-semibold rounded-full hover:bg-primary-container transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Book Session
                      </button>
                      <a
                        href={`https://wa.me/918825438080?text=${encodeURIComponent(
                          service.whatsappText
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Enquire on WhatsApp about ${service.title}`}
                        className="py-2.5 px-3.5 bg-surface-container-low hover:bg-secondary-container/50 text-secondary text-xs font-semibold rounded-full inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div role="tabpanel" className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {ACADEMY_COURSES.map((course) => (
                <article
                  key={course.id}
                  className="bg-surface-container-lowest rounded-2xl border border-outline-variant/30 flex flex-col p-6 hover:-translate-y-1 transition-transform duration-200"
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

      {/* BRIDAL BUNDLE & 0% ACADEMY EMI ESTIMATOR */}
      <PackageEstimator onBookSlot={onOpenBooking} />

      {/* FEATURE HIGHLIGHTS / WHY CHOOSE US STRIP */}
      <section className="w-full max-w-[1440px] mx-auto px-5 lg:px-12 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-surface-container-low p-6 rounded-2xl border border-outline-variant/25">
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

          <div className="bg-surface-container-low p-6 rounded-2xl border border-outline-variant/25">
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

          <div className="bg-surface-container-low p-6 rounded-2xl border border-outline-variant/25">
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

          <div className="bg-surface-container-low p-6 rounded-2xl border border-outline-variant/25">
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
      <section className="w-full py-16 lg:py-20 bg-surface-container-low/60 border-y border-outline-variant/20">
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
                  className="bg-surface-container-lowest p-6 md:p-7 rounded-2xl border border-outline-variant/30 flex flex-col justify-between"
                >
                  <div>
                    <div
                      className="flex items-center gap-1 text-primary mb-4"
                      aria-label="5 out of 5 stars"
                    >
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-primary text-primary" />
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
              Visit the Atelier in Ambur
            </h2>
            <p className="text-sm md:text-base text-on-surface-variant leading-relaxed mb-7">
              Whether planning your wedding timeline or taking the first step toward a beauty
              certification, our senior artists are ready to consult with you.
            </p>

            <div className="flex flex-col gap-3.5 mb-7">
              <div className="flex items-start gap-3.5 p-4 rounded-xl bg-surface-container-low border border-outline-variant/25">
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

              <div className="flex items-start gap-3.5 p-4 rounded-xl bg-surface-container-low border border-outline-variant/25">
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

              <div className="flex items-start gap-3.5 p-4 rounded-xl bg-surface-container-low border border-outline-variant/25">
                <div className="w-10 h-10 rounded-full bg-primary-fixed flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5 text-primary" />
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

            <div className="bg-surface-container-low p-6 md:p-8 rounded-2xl border border-outline-variant/30">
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
                    className="px-6 py-2.5 bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold rounded-full shadow-[0_4px_14px_rgba(138,72,83,0.28)] transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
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
