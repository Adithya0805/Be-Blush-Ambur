import React, { useState } from 'react';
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
import { StudioMapCard } from '../StudioMapCard';
import { EditorialReveal, SubPageBanner } from '../EditorialMotion';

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
    <div className="w-full bg-surface min-h-screen">
      <SubPageBanner
        kicker={copy.contact.kicker}
        title={copy.contact.title}
        subtitle={copy.contact.subtitle}
        backLabel={copy.homeSummary.backToHome}
        onBackHome={onBackHome}
        action={
          <button
            type="button"
            onClick={() => onOpenBooking()}
            className="min-h-[46px] px-6 py-3 rounded-full bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>{copy.nav.bookAppointment}</span>
          </button>
        }
      />

      <section className="max-w-[1440px] mx-auto px-5 lg:px-12 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Ambur Studio Details */}
          <EditorialReveal className="lg:col-span-5 flex flex-col gap-4">
            <div className="flex items-start gap-3.5 p-5 rounded-2xl bg-surface-container-lowest border border-outline-variant/55">
              <div className="w-10 h-10 rounded-xl bg-primary text-[#d6ad45] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <span className="text-sm font-semibold text-on-surface block">
                  {copy.contact.addressLabel}
                </span>
                <p className="text-sm text-on-surface-variant mt-0.5">
                  S.K. Road, Krishnapuram, Ambur, Tamil Nadu 635802
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-5 rounded-2xl bg-surface-container-lowest border border-outline-variant/55">
              <div className="w-10 h-10 rounded-xl bg-secondary-container text-primary flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <span className="text-sm font-semibold text-on-surface block">
                  {copy.contact.hoursLabel}
                </span>
                <p className="text-sm text-on-surface-variant tabular-nums mt-0.5">
                  {copy.contact.hoursValue}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-5 rounded-2xl bg-surface-container-lowest border border-outline-variant/55">
              <div className="w-10 h-10 rounded-xl bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <span className="text-sm font-semibold text-on-surface block">
                  {copy.contact.phoneLabel}
                </span>
                <div className="flex flex-wrap gap-x-4 gap-y-1 tabular-nums mt-1">
                  <a
                    href="tel:+918825438080"
                    className="text-sm text-primary font-semibold hover:underline"
                  >
                    +91 88254 38080
                  </a>
                  <a
                    href="tel:+919344348207"
                    className="text-sm text-primary font-semibold hover:underline"
                  >
                    +91 93443 48207
                  </a>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="https://wa.me/918825438080?text=Hi%20BE%20BLUSH,%20I%20would%20like%20to%20enquire%20about%20an%20appointment."
                target="_blank"
                rel="noreferrer"
                className="min-h-[46px] px-6 py-2.5 rounded-full bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#d6ad45]" />
                <span>{copy.contact.whatsappLabel}</span>
              </a>

              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="min-h-[46px] px-4 py-2 text-sm font-semibold text-primary hover:text-tertiary inline-flex items-center gap-2 transition-colors"
              >
                <Camera className="w-4 h-4" />
                <span>Instagram</span>
              </a>
            </div>
          </EditorialReveal>

          {/* Right: Studio Map & Validated Bilingual Inquiry Form */}
          <EditorialReveal delay={0.08} className="lg:col-span-7 flex flex-col gap-6">
            <StudioMapCard />

            <div className="bg-surface-container-lowest p-6 sm:p-8 rounded-2xl border border-outline-variant/60">
              <h2 className="font-serif-display text-2xl font-semibold text-on-surface mb-1">
                {copy.contact.formTitle}
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant mb-6">
                {copy.contact.formSubtitle}
              </p>

              <form onSubmit={handleInquirySubmit} className="flex flex-col gap-4" noValidate>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col">
                    <label
                      htmlFor="contactFullName"
                      className="text-xs font-semibold text-on-surface mb-1.5"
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
                      className="w-full min-h-[44px] px-4 py-2.5 bg-surface border border-outline-variant/70 rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>

                  <div className="flex flex-col">
                    <label
                      htmlFor="contactPhone"
                      className="text-xs font-semibold text-on-surface mb-1.5"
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
                      className="w-full min-h-[44px] px-4 py-2.5 bg-surface border border-outline-variant/70 rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:ring-2 focus:ring-primary tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex flex-col">
                  <label
                    htmlFor="contactServiceType"
                    className="text-xs font-semibold text-on-surface mb-1.5"
                  >
                    {copy.contact.serviceFieldLabel}
                  </label>
                  <select
                    id="contactServiceType"
                    required
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className="w-full min-h-[44px] px-4 py-2.5 bg-surface border border-outline-variant/70 rounded-xl text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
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
                  <div className="flex justify-between items-center mb-1.5">
                    <label
                      htmlFor="contactInquiryMessage"
                      className="text-xs font-semibold text-on-surface"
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
                    className="w-full px-4 py-2.5 bg-surface border border-outline-variant/70 rounded-xl text-sm text-on-surface placeholder:text-on-surface-variant/55 focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                  />
                </div>

                {formError && (
                  <p className="text-xs font-semibold text-error" role="alert">
                    {formError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="min-h-[44px] px-4 py-2 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                  >
                    {copy.contact.cancelCta}
                  </button>
                  <button
                    type="submit"
                    className="min-h-[46px] px-6 py-2.5 rounded-full bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <span>{copy.contact.submitCta}</span>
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
                        {copy.contact.successPrefix} {fullName}! Our studio team will respond
                        shortly.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetForm}
                      className="text-xs font-semibold text-primary underline self-end sm:self-center cursor-pointer"
                    >
                      {copy.contact.sendAnother}
                    </button>
                  </div>
                )}
              </form>
            </div>
          </EditorialReveal>
        </div>
      </section>
    </div>
  );
};
