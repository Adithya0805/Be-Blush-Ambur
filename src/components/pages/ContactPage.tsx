import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  MapPin,
  Clock,
  Phone,
  MessageCircle,
  Camera,
  Send,
  CheckCircle2,
  CalendarCheck,
} from 'lucide-react';
import { INQUIRY_OPTIONS } from '../../data/blushData';
import type { PortalLanguage } from '../../onboarding/types';
import { SITE_COPY } from '../../data/siteI18n';
import { HOME_IMAGES } from '../../data/reineHomeData';
import { StudioMapCard } from '../StudioMapCard';
import {
  EditorialReveal,
  EditorialSubPageHero,
  GoldHairlineRule,
  LUXURY_EASE,
} from '../EditorialMotion';

interface ContactPageProps {
  lang: PortalLanguage;
  onBackHome: () => void;
  onOpenBooking: (preselectedService?: string) => void;
}

export const ContactPage: React.FC<ContactPageProps> = ({
  lang,
  onBackHome,
  onOpenBooking,
}) => {
  const copy = SITE_COPY[lang];

  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [serviceType, setServiceType] = useState('');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState(false);

  const selectedServiceLabel =
    INQUIRY_OPTIONS.find((opt) => opt.value === serviceType)?.label ?? serviceType;

  const whatsappFollowUpHref = `https://wa.me/918825438080?text=${encodeURIComponent(
    `Hi BE BLUSH Ambur, I am ${fullName.trim()} (${phoneNumber.trim()}). I enquired about ${selectedServiceLabel}.${
      message.trim() ? ` Notes: ${message.trim()}` : ''
    }`
  )}`;

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phoneNumber.replace(/\D/g, '');
    if (fullName.trim().length < 2) {
      setFormError(copy.contact.errName);
      return;
    }
    if (digits.length < 10) {
      setFormError(copy.contact.errPhone);
      return;
    }
    if (!serviceType) {
      setFormError(copy.contact.errService);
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
    <div className="w-full porcelain-canvas min-h-screen">
      <EditorialSubPageHero
        kicker={copy.contact.kicker}
        title={copy.contact.title}
        subtitle={copy.contact.subtitle}
        imageSrc={HOME_IMAGES.pastelBridal}
        imageAlt="BE BLUSH Krishnapuram studio hospitality and contact in Ambur"
        backLabel={copy.homeSummary.backToHome}
        onBackHome={onBackHome}
        action={
          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.18, ease: LUXURY_EASE }}
            onClick={() => onOpenBooking()}
            className="editorial-btn-outline-light min-h-[48px] px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>{copy.nav.bookAppointment}</span>
          </motion.button>
        }
      />

      <section className="max-w-[1260px] mx-auto px-5 sm:px-8 lg:px-10 py-16 sm:py-22 lg:py-26">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left: Architectural Ambur Studio Details & Hours Ledger */}
          <EditorialReveal className="lg:col-span-5 flex flex-col gap-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-tertiary font-semibold mb-2.5">
                {lang === 'ta' ? 'ஸ்டுடியோ முகவரி & தொடர்பு' : 'Krishnapuram Studio Desk'}
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-on-surface leading-tight mb-4">
                {lang === 'ta' ? 'ஆம்பூரில் எங்களை நேரில் சந்திக்கவும்' : 'Visit BE BLUSH in Ambur'}
              </h2>
              <GoldHairlineRule className="w-20" />
            </div>

            <div className="bg-white border border-outline-variant/50 divide-y divide-outline-variant/45 shadow-[0_18px_48px_-30px_rgba(0,40,35,0.14)]">
              <div className="flex items-start gap-4 p-6">
                <MapPin className="w-5 h-5 text-tertiary shrink-0 mt-0.5" />
                <div>
                  <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-primary block mb-1">
                    {copy.contact.addressLabel}
                  </span>
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=S.K.+Road+Krishnapuram+Ambur+Tamil+Nadu+635802"
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm sm:text-[15px] text-on-surface-variant hover:text-primary leading-relaxed transition-colors block"
                  >
                    S.K. Road, Krishnapuram, Ambur, Tamil Nadu 635802
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4 p-6">
                <Clock className="w-5 h-5 text-tertiary shrink-0 mt-0.5" />
                <div className="flex-1">
                  <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-primary block mb-1">
                    {copy.contact.hoursLabel}
                  </span>
                  <p className="text-sm sm:text-[15px] text-on-surface-variant tabular-nums">
                    {copy.contact.hoursValue}
                  </p>
                  <p className="text-xs text-tertiary mt-1">
                    {lang === 'ta'
                      ? 'முகூர்த்த மணப்பெண்: காலை 4:00 AM முதல் (முன்பதிவு)'
                      : 'Early-morning Muhurtham bridal from 4:00 AM by booking'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-6">
                <Phone className="w-5 h-5 text-tertiary shrink-0 mt-0.5" />
                <div>
                  <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-primary block mb-1.5">
                    {copy.contact.phoneLabel}
                  </span>
                  <div className="flex flex-wrap gap-x-5 gap-y-1.5 tabular-nums">
                    <a
                      href="tel:+918825438080"
                      className="text-sm sm:text-[15px] text-primary font-semibold hover:text-tertiary transition-colors"
                    >
                      +91 88254 38080
                    </a>
                    <a
                      href="tel:+919344348207"
                      className="text-sm sm:text-[15px] text-primary font-semibold hover:text-tertiary transition-colors"
                    >
                      +91 93443 48207
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <a
                href="https://wa.me/918825438080?text=Hi%20BE%20BLUSH,%20I%20would%20like%20to%20enquire%20about%20an%20appointment."
                target="_blank"
                rel="noreferrer"
                className="editorial-btn-solid min-h-[46px] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{copy.contact.whatsappLabel}</span>
              </a>

              <a
                href="https://www.instagram.com/beblush_ambur/"
                target="_blank"
                rel="noreferrer"
                className="editorial-btn-outline min-h-[46px] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>@beblush_ambur</span>
              </a>
            </div>
          </EditorialReveal>

          {/* Right: Studio Map & Validated Editorial Bilingual Inquiry Card */}
          <EditorialReveal delay={0.08} className="lg:col-span-7 flex flex-col gap-7">
            <StudioMapCard />

            <div className="bg-white p-7 sm:p-10 border border-outline-variant/50 shadow-[0_24px_60px_-30px_rgba(0,40,35,0.16)]">
              <p className="text-[11px] uppercase tracking-[0.2em] text-tertiary font-semibold mb-2">
                {lang === 'ta' ? 'நேரடி செய்தி' : 'Direct Studio Enquiry'}
              </p>
              <h2 className="font-editorial text-3xl font-medium text-on-surface mb-1.5">
                {copy.contact.formTitle}
              </h2>
              <p className="text-sm text-on-surface-variant mb-7">{copy.contact.formSubtitle}</p>

              <form onSubmit={handleInquirySubmit} className="flex flex-col gap-5" noValidate>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="flex flex-col">
                    <label
                      htmlFor="contactFullName"
                      className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface mb-2"
                    >
                      {copy.contact.nameLabel}
                    </label>
                    <input
                      id="contactFullName"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={copy.booking.fullNamePlaceholder}
                      className="w-full min-h-[46px] px-4 py-2.5 porcelain-canvas border border-outline-variant/70 text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:border-primary transition-colors"
                    />
                  </div>

                  <div className="flex flex-col">
                    <label
                      htmlFor="contactPhone"
                      className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface mb-2"
                    >
                      {copy.contact.phoneFieldLabel}
                    </label>
                    <input
                      id="contactPhone"
                      type="tel"
                      required
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full min-h-[46px] px-4 py-2.5 porcelain-canvas border border-outline-variant/70 text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:border-primary tabular-nums transition-colors"
                    />
                  </div>
                </div>

                <div className="flex flex-col">
                  <label
                    htmlFor="contactServiceType"
                    className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface mb-2"
                  >
                    {copy.contact.serviceFieldLabel}
                  </label>
                  <select
                    id="contactServiceType"
                    required
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className="w-full min-h-[46px] px-4 py-2.5 porcelain-canvas border border-outline-variant/70 text-sm text-on-surface focus:outline-none focus:border-primary transition-colors"
                  >
                    <option value="" disabled>
                      {copy.contact.servicePlaceholder}
                    </option>
                    {INQUIRY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col">
                  <div className="flex justify-between items-center mb-2">
                    <label
                      htmlFor="contactInquiryMessage"
                      className="text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface"
                    >
                      {copy.contact.messageLabel}
                    </label>
                    <span className="text-xs text-on-surface-variant tabular-nums">
                      {message.length} / 280
                    </span>
                  </div>
                  <textarea
                    id="contactInquiryMessage"
                    rows={3}
                    maxLength={280}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={copy.contact.messagePlaceholder}
                    className="w-full px-4 py-3 porcelain-canvas border border-outline-variant/70 text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:border-primary resize-none transition-colors"
                  />
                </div>

                <AnimatePresence>
                  {formError && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: LUXURY_EASE }}
                      className="text-xs font-semibold text-error"
                      role="alert"
                    >
                      {formError}
                    </motion.p>
                  )}
                </AnimatePresence>

                <div className="flex items-center justify-end gap-4 pt-2">
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="min-h-[44px] px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
                  >
                    {copy.contact.cancelCta}
                  </button>
                  <motion.button
                    type="submit"
                    whileHover={{ y: -1.5 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ duration: 0.16, ease: LUXURY_EASE }}
                    className="editorial-btn-solid min-h-[48px] px-8 py-3 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <span>{copy.contact.submitCta}</span>
                    <Send className="w-3.5 h-3.5" />
                  </motion.button>
                </div>

                <AnimatePresence>
                  {formSuccess && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.28, ease: LUXURY_EASE }}
                      role="status"
                      className="p-5 bg-secondary-container text-on-secondary-fixed text-sm flex flex-col gap-3 border border-primary/20"
                    >
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
                        <span>
                          {copy.contact.successPrefix} <strong>{fullName}</strong>! Our studio team
                          will respond shortly.
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <a
                          href={whatsappFollowUpHref}
                          target="_blank"
                          rel="noreferrer"
                          className="editorial-btn-solid min-h-[42px] px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>
                            {lang === 'ta' ? 'வாட்ஸ்அப்பில் அனுப்புக' : 'Send directly on WhatsApp'}
                          </span>
                        </a>
                        <button
                          type="button"
                          onClick={handleResetForm}
                          className="text-xs font-semibold uppercase tracking-[0.12em] text-primary underline cursor-pointer"
                        >
                          {copy.contact.sendAnother}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </form>
            </div>
          </EditorialReveal>
        </div>
      </section>
    </div>
  );
};
