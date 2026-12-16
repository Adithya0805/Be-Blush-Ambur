import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
} from 'lucide-react';
import type { PortalLanguage } from '../../onboarding/types';
import { formatHourLabel, formatPrettyDate, getTodayDateString } from '../../lib/bookingRules';
import {
  formatChairWindowLabel,
  getLocalizedHolidayLabel,
  toTelHref,
  useStudioSettings,
} from '../../lib/studioSettings';
import { StudioMapCard } from '../StudioMapCard';
import {
  EditorialReveal,
  GoldShimmerAura,
  LUXURY_EASE,
  StaggerGroup,
  StaggerItem,
} from '../EditorialMotion';

interface ContactPageProps {
  lang: PortalLanguage;
  onBackHome: () => void;
  onOpenBooking: (preselectedService?: string, serviceDisplayName?: string) => void;
}

const GOOGLE_MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=S.K.+Road+Krishnapuram+Ambur+Tamil+Nadu+635802';

export const ContactPage: React.FC<ContactPageProps> = ({ lang, onBackHome, onOpenBooking }) => {
  const isTa = lang === 'ta';
  const studioSettings = useStudioSettings();
  const todayStr = getTodayDateString();
  const upcomingHolidays = useMemo(
    () => studioSettings.holidays.filter((h) => h.date >= todayStr).slice(0, 3),
    [studioSettings.holidays, todayStr]
  );

  const serviceOptions = useMemo(
    () => [
      {
        value: 'HD / Airbrush Bridal Makeup',
        label: isTa ? 'HD / ஏர்பிரஷ் மணப்பெண் அலங்காரம்' : 'HD / Airbrush Bridal Makeup',
      },
      {
        value: 'Korean Glass-Skin / HydraFacial',
        label: isTa ? 'கொரியன் கிளாஸ் ஸ்கின் / ஹைட்ரா ஃபேஷியல்' : 'Korean Glass-Skin / HydraFacial',
      },
      {
        value: 'Hair Spa / Keratin / Haircut',
        label: isTa ? 'ஹேர் ஸ்பா / கெராட்டின் / ஹேர்கட்' : 'Hair Spa / Keratin / Haircut',
      },
      {
        value: 'Saree Pre-Pleating & Draping',
        label: isTa ? 'புடவை ப்ரீ-ப்ளீட்டிங் & டிராப்பிங்' : 'Saree Pre-Pleating & Draping',
      },
      {
        value: 'Threading / Waxing / Grooming',
        label: isTa ? 'த்ரெடிங் / வாக்ஸிங் / சலூன் சேவைகள்' : 'Threading / Waxing / Salon Grooming',
      },
      {
        value: 'Beauty Academy Course (7/16/30 Days)',
        label: isTa ? 'பியூட்டி அகாடமி பயிற்சி (7/16/30 நாட்கள்)' : 'Beauty Academy Course (7/16/30 Days)',
      },
    ],
    [isTa]
  );

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [interest, setInterest] = useState(serviceOptions[0].value);
  const [errorText, setErrorText] = useState('');
  const [submittedPayload, setSubmittedPayload] = useState<{
    name: string;
    phone: string;
    interest: string;
    whatsappUrl: string;
  } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = fullName.trim();
    const cleanedPhone = phone.replace(/[^\d+]/g, '').trim();

    if (cleanedName.length < 2) {
      setErrorText(
        isTa
          ? 'தயவுசெய்து உங்கள் முழுப் பெயரை உள்ளிடவும்.'
          : 'Please enter your name.'
      );
      return;
    }

    const digitsOnly = cleanedPhone.replace(/\D/g, '');
    if (digitsOnly.length < 10) {
      setErrorText(
        isTa
          ? 'சரியான 10 இலக்க மொபைல் / வாட்ஸ்அப் எண்ணை உள்ளிடவும்.'
          : 'Please enter a valid 10-digit phone or WhatsApp number.'
      );
      return;
    }

    setErrorText('');
    const message = [
      'Hi BE BLUSH Ambur,',
      `Name: ${cleanedName}`,
      `Phone: ${cleanedPhone}`,
      `Enquiry For: ${interest}`,
      'Please share available slots / details.',
    ].join('\n');

    setSubmittedPayload({
      name: cleanedName,
      phone: cleanedPhone,
      interest,
      whatsappUrl: `https://wa.me/${studioSettings.whatsappNumber}?text=${encodeURIComponent(message)}`,
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#13221B] pb-28 md:pb-16">
      {/* Deep Forest Emerald Contact Header with Shimmer Aura */}
      <section className="relative overflow-hidden emerald-sparkle-banner pt-[96px] sm:pt-[104px] md:pt-[116px] pb-8 md:pb-10 px-4 sm:px-6 lg:px-8 border-b border-[#D4AF37]/25">
        <GoldShimmerAura />
        <div className="relative z-10 max-w-5xl mx-auto">
          <motion.button
            type="button"
            whileHover={{ x: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={onBackHome}
            className="mb-4 inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-sm border border-[#D4AF37]/45 bg-[#062619]/80 hover:bg-[#0B3524] text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E5C158] hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span>{isTa ? 'முகப்புக்குத் திரும்பு' : 'Back to Home'}</span>
          </motion.button>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: LUXURY_EASE }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#E5C158] mb-2">
              {isTa ? 'BE BLUSH ஸ்டுடியோ • ஆம்பூர்' : 'VISIT BE BLUSH • AMBUR'}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl md:text-5xl font-semibold text-white leading-tight">
              {isTa ? 'தொடர்பு & ஸ்டுடியோ முகவரி' : 'Contact & Studio Location'}
            </h1>
            <p className="text-sm text-[#D8E2DC] mt-2 max-w-xl">
              {isTa
                ? 'அழைப்பு, வாட்ஸ்அப் அல்லது நேரடி வருகை — ஆம்பூர் கிருஷ்ணாபுரத்தில் உங்கள் சேவைக்கு காத்திருக்கிறோம்.'
                : 'Call, WhatsApp, or visit our Krishnapuram studio in Ambur for bridal consultations, salon slots, or academy admissions.'}
            </p>
          </motion.div>

          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onOpenBooking()}
            className="metallic-gold-btn luxury-gold-cta min-h-[44px] px-5 py-2.5 rounded-sm text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 self-start md:self-auto cursor-pointer"
          >
            <Calendar className="w-4 h-4" />
            <span>{isTa ? 'நேரடி ஸ்லாட் புக்' : 'Book Live Slot'}</span>
          </motion.button>
          </div>
        </div>
      </section>

      {/* Main Content: 1-Col Mobile / Balanced 2-Col Desktop */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 md:pt-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Staggered 1-Tap Action Cards */}
        <StaggerGroup className="lg:col-span-6 space-y-4">
          <StaggerItem>
            <div className="bg-white border border-[#E2D7C5] hover:border-[#D4AF37] rounded-sm p-5 space-y-4 transition-colors">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9E7828] mb-1">
                  {isTa ? 'ஸ்டுடியோ முகவரி' : 'STUDIO ADDRESS'}
                </p>
                <h2 className="font-editorial text-2xl font-semibold text-[#13221B]">
                  {studioSettings.studioName}
                </h2>
                <p className="text-sm text-[#4E5852] mt-1 flex items-start gap-1.5">
                  <MapPin className="w-4 h-4 text-[#9E7828] shrink-0 mt-0.5" />
                  <span>{studioSettings.addressLine}</span>
                </p>
              </div>

              <StudioMapCard />

              <motion.a
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                href={studioSettings.mapsUrl || GOOGLE_MAPS_URL}
                target="_blank"
                rel="noreferrer"
                className="min-h-[44px] w-full px-4 py-2.5 rounded-sm border border-[#062619] text-[#062619] hover:bg-[#062619] hover:text-[#E5C158] text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>{isTa ? 'கூகுள் மேப்ஸில் திறக்க' : 'Open in Google Maps'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </motion.a>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="bg-white border border-[#E2D7C5] hover:border-[#D4AF37] rounded-sm p-5 transition-colors">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9E7828] mb-3">
                {isTa ? 'நேரடி அழைப்பு & வாட்ஸ்அப்' : 'DIRECT CALL & WHATSAPP'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <motion.a
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  href={toTelHref(studioSettings.phonePrimary)}
                  className="min-h-[48px] px-4 py-2.5 rounded-sm bg-[#FAF8F4] border border-[#E2D7C5] hover:border-[#D4AF37] flex items-center gap-2.5 text-sm font-semibold text-[#13221B] transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#9E7828] shrink-0" />
                  <span className="tabular-nums">{studioSettings.phonePrimary}</span>
                </motion.a>
                {studioSettings.phoneSecondary && (
                  <motion.a
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    href={toTelHref(studioSettings.phoneSecondary)}
                    className="min-h-[48px] px-4 py-2.5 rounded-sm bg-[#FAF8F4] border border-[#E2D7C5] hover:border-[#D4AF37] flex items-center gap-2.5 text-sm font-semibold text-[#13221B] transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#9E7828] shrink-0" />
                    <span className="tabular-nums">{studioSettings.phoneSecondary}</span>
                  </motion.a>
                )}
              </div>

              <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <motion.a
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  href={`https://wa.me/${studioSettings.whatsappNumber}?text=Hi%20BE%20BLUSH%20Ambur%2C%20I%20would%20like%20to%20enquire%20about%20an%20appointment.`}
                  target="_blank"
                  rel="noreferrer"
                  className="metallic-gold-btn luxury-gold-cta min-h-[44px] px-4 py-2 rounded-sm text-xs font-bold uppercase tracking-[0.13em] inline-flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{isTa ? 'வாட்ஸ்அப்' : 'WhatsApp Now'}</span>
                </motion.a>
                {studioSettings.instagramUrl && studioSettings.instagramHandle && (
                  <motion.a
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    href={studioSettings.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[44px] px-4 py-2 rounded-sm border border-[#E2D7C5] hover:border-[#062619] text-xs font-semibold text-[#13221B] inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Instagram className="w-4 h-4 text-[#9E7828]" />
                    <span>{studioSettings.instagramHandle}</span>
                  </motion.a>
                )}
              </div>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="bg-white border border-[#E2D7C5] hover:border-[#D4AF37] rounded-sm p-5 transition-colors">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9E7828] mb-3 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>{isTa ? 'செயல்பாட்டு நேரம்' : 'WORKING HOURS'}</span>
              </p>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EFE8DC]">
                  <span className="text-[#4E5852]">
                    {isTa ? 'திங்கள் – ஞாயிறு (சலூன்)' : 'Monday – Sunday (Salon)'}
                  </span>
                  <span className="font-semibold text-[#13221B] tabular-nums">
                    {formatChairWindowLabel(
                      studioSettings.salonOpenHour,
                      studioSettings.salonCloseHour
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#4E5852]">
                    {isTa ? 'மணப்பெண் முகூர்த்த ஸ்லாட்கள்' : 'Bridal Muhurtham Bookings'}
                  </span>
                  <span className="font-semibold text-[#062619] tabular-nums">
                    {isTa
                      ? `${formatHourLabel(studioSettings.bridalOpenHour)} முதல்`
                      : `From ${formatHourLabel(studioSettings.bridalOpenHour)}`}
                  </span>
                </div>
                {upcomingHolidays.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-[#EFE8DC] space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9E7828]">
                      {isTa ? 'வரவிருக்கும் விடுமுறை நாட்கள்' : 'UPCOMING HOLIDAY CLOSURES'}
                    </p>
                    {upcomingHolidays.map((h) => (
                      <div
                        key={`${h.date}_${h.chairScope}`}
                        className="flex items-center justify-between gap-2 text-xs bg-[#FAF8F4] border border-[#E2D7C5] rounded-sm px-2.5 py-1.5"
                      >
                        <span className="font-semibold text-[#13221B]">
                          {getLocalizedHolidayLabel(h, lang)}
                        </span>
                        <span className="text-[#6B7670] tabular-nums">
                          {formatPrettyDate(h.date, lang)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </StaggerItem>
        </StaggerGroup>

        {/* Right Column: Compact 3-Field Quick WhatsApp Inquiry Form with Smooth State Transition */}
        <EditorialReveal
          delay={0.08}
          className="lg:col-span-6 bg-white border border-[#E2D7C5] rounded-sm p-5 sm:p-7"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9E7828] mb-1.5">
            {isTa ? 'உடனடி பதில்' : 'FAST STUDIO RESPONSE'}
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13221B]">
            {isTa ? 'விரைவு வாட்ஸ்அப் விசாரணை' : 'Quick WhatsApp Inquiry'}
          </h2>
          <p className="text-sm text-[#4E5852] mt-1.5 mb-6">
            {isTa
              ? '3 விவரங்களை நிரப்பினால் உங்கள் வாட்ஸ்அப் செய்தி தயாராகும்.'
              : 'Share 3 quick details and launch a pre-filled WhatsApp message straight to our Ambur desk.'}
          </p>

          <AnimatePresence mode="wait">
            {submittedPayload ? (
              <motion.div
                key="contact-confirmed"
                initial={{ opacity: 0, scale: 0.97, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: -8 }}
                transition={{ duration: 0.28, ease: LUXURY_EASE }}
                className="bg-[#FAF8F4] border border-[#D4AF37] rounded-sm p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-[#062619] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-editorial text-2xl font-semibold text-[#13221B]">
                      {isTa ? 'உங்கள் செய்தி தயார்!' : 'Your Inquiry Is Ready!'}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#4E5852] mt-1">
                      {isTa
                        ? 'கீழே உள்ள பொத்தானைத் தட்டி BE BLUSH ஆம்பூர் வாட்ஸ்அப்பில் உடனே அனுப்பவும்.'
                        : 'Tap the button below to send your details directly to BE BLUSH Ambur on WhatsApp.'}
                    </p>
                  </div>
                </div>

                <div className="bg-white border border-[#E2D7C5] rounded-sm p-4 text-xs sm:text-sm space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-[#6B7670]">{isTa ? 'பெயர்:' : 'Name:'}</span>
                    <span className="font-semibold text-[#13221B]">
                      {submittedPayload.name}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#6B7670]">{isTa ? 'மொபைல்:' : 'Phone:'}</span>
                    <span className="font-semibold text-[#13221B] tabular-nums">
                      {submittedPayload.phone}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[#6B7670]">{isTa ? 'சேவை:' : 'Service:'}</span>
                    <span className="font-semibold text-[#062619] text-right">
                      {submittedPayload.interest}
                    </span>
                  </div>
                </div>

                <motion.a
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  href={submittedPayload.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="metallic-gold-btn luxury-gold-cta min-h-[48px] w-full px-5 py-3 rounded-sm text-xs font-bold uppercase tracking-[0.15em] inline-flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{isTa ? 'வாட்ஸ்அப்பில் அனுப்புக' : 'Send on WhatsApp'}</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.a>

                <button
                  type="button"
                  onClick={() => {
                    setSubmittedPayload(null);
                    setFullName('');
                    setPhone('');
                  }}
                  className="w-full min-h-[40px] text-xs font-semibold text-[#4E5852] hover:text-[#062619] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isTa ? 'மற்றொரு விசாரணை அனுப்ப' : 'Edit or send another inquiry'}</span>
                </button>
              </motion.div>
            ) : (
              <motion.form
                key="contact-form"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: LUXURY_EASE }}
                onSubmit={handleSubmit}
                className="space-y-4"
                noValidate
              >
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#4E5852] mb-1.5"
                  >
                    {isTa ? 'உங்கள் பெயர் *' : 'Full Name *'}
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={isTa ? 'உதா: பிரியா ரமேஷ்' : 'e.g., Priya Ramesh'}
                    required
                    className="w-full h-12 px-3.5 bg-[#FAF8F4] border border-[#D9CEBC] focus:border-[#062619] focus:bg-white rounded-sm text-sm text-[#13221B] outline-none transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-phone"
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#4E5852] mb-1.5"
                  >
                    {isTa ? 'மொபைல் / வாட்ஸ்அப் எண் *' : 'Phone / WhatsApp Number *'}
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    required
                    className="w-full h-12 px-3.5 bg-[#FAF8F4] border border-[#D9CEBC] focus:border-[#062619] focus:bg-white rounded-sm text-sm text-[#13221B] outline-none transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-service"
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#4E5852] mb-1.5"
                  >
                    {isTa ? 'சேவை அல்லது பயிற்சி *' : 'Service or Course *'}
                  </label>
                  <select
                    id="contact-service"
                    value={interest}
                    onChange={(e) => setInterest(e.target.value)}
                    className="w-full h-12 px-3.5 bg-[#FAF8F4] border border-[#D9CEBC] focus:border-[#062619] focus:bg-white rounded-sm text-sm text-[#13221B] outline-none transition-colors"
                  >
                    {serviceOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <AnimatePresence>
                  {errorText && (
                    <motion.p
                      role="alert"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.2, ease: LUXURY_EASE }}
                      className="text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 rounded-sm"
                    >
                      {errorText}
                    </motion.p>
                  )}
                </AnimatePresence>

                <motion.button
                  type="submit"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  className="metallic-gold-btn luxury-gold-cta min-h-[48px] w-full px-5 py-3 rounded-sm text-xs font-bold uppercase tracking-[0.15em] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>
                    {isTa ? 'வாட்ஸ்அப் செய்தியை உருவாக்கு' : 'Prepare WhatsApp Inquiry'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>
        </EditorialReveal>
      </section>
    </div>
  );
};
