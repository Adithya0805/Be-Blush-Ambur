import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  Clock,
  GraduationCap,
  MessageCircle,
  Phone,
  Sparkles,
  Users,
} from 'lucide-react';
import type { PortalLanguage } from '../../onboarding/types';
import { HOME_IMAGES } from '../../data/reineHomeData';
import { ResilientImage } from '../ResilientImage';
import { toTelHref, useStudioSettings } from '../../lib/studioSettings';
import {
  EditorialReveal,
  GoldShimmerAura,
  LUXURY_EASE,
  LuxuryHoverCard,
  StaggerGroup,
  StaggerItem,
} from '../EditorialMotion';

interface AcademyPageProps {
  lang: PortalLanguage;
  onBackHome: () => void;
  onOpenBooking: (preselectedService?: string, serviceDisplayName?: string) => void;
}

interface AcademyCourseItem {
  id: string;
  badge?: string;
  title: string;
  duration: string;
  feeDisplay: string;
  emiNote?: string;
  summary: string;
  highlights: string[];
  syllabusModules: string[];
  whatsappMessage: string;
}

export const AcademyPage: React.FC<AcademyPageProps> = ({ lang, onBackHome, onOpenBooking }) => {
  const isTa = lang === 'ta';
  const studioSettings = useStudioSettings();
  const [expandedSyllabusIds, setExpandedSyllabusIds] = useState<string[]>([]);

  const toggleSyllabus = (courseId: string) => {
    setExpandedSyllabusIds((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId]
    );
  };

  const courses: AcademyCourseItem[] = useMemo(
    () => [
      {
        id: 'self-grooming',
        title: isTa
          ? '7-நாள் சுய அலங்காரம் & புடவை கட்டுதல் பயிற்சி'
          : '7-Day Self Grooming & Saree Draping Workshop',
        duration: isTa ? '7 நாட்கள்' : '7 Days',
        feeDisplay: '₹18,000',
        summary: isTa
          ? 'தினசரி அழகு பராமரிப்பு, ஃபங்ஷன் மேக்கப் மற்றும் காஞ்சிபுரம் பட்டுப் புடவை ப்ரீ-ப்ளீட்டிங் கற்றுக்கொள்ள சிறந்த பயிற்சி.'
          : 'Master everyday skincare prep, soft-glam festive makeup, and crisp Kanchipuram saree pre-pleating in one focused week.',
        highlights: isTa
          ? [
              'தினசரி & பார்ட்டி மேக்கப் அடிப்படைகள்',
              'பட்டுப் புடவை பாக்ஸ்-ப்ளீட்டிங் & டிராப்பிங்',
              'நேரடி செயல்முறைப் பயிற்சி & சான்றிதழ்',
            ]
          : [
              'Everyday skincare prep & festive self-makeup',
              'Kanchipuram saree box-pleating & draping',
              'Hands-on studio practice & completion certificate',
            ],
        syllabusModules: isTa
          ? [
              'சரும வகை அடையாளம் & தயாரிப்பு (Skin Prep)',
              'இயற்கையான ஃபவுண்டேஷன் & கண் அலங்காரம்',
              'காஞ்சிபுரம் பட்டுப் புடவை ப்ரீ-ப்ளீட்டிங் & அயர்னிங்',
              'எளிய கொண்டை, ஸ்ட்ரெயிட்னிங் & சாஃப்ட் கர்ல்ஸ்',
            ]
          : [
              'Skin type analysis, primer pairing & shade matching',
              'Soft-glam eyes, brow sculpting & smudge-proof kajal',
              'Kanchipuram silk saree box-pleating, ironing & pinning',
              'Quick party hairstyles, sleek blow-dry & soft curls',
            ],
        whatsappMessage:
          'Hi BE BLUSH Academy Ambur, I would like batch dates and fee details for the 7-Day Self Grooming & Saree Draping Workshop (₹18,000).',
      },
      {
        id: 'pro-bridal',
        badge: isTa ? 'மிகவும் பிரபலமானது' : 'MOST POPULAR',
        title: isTa
          ? '16-நாள் ப்ரோ மணப்பெண் அலங்கார பயிற்சி'
          : '16-Day Pro Bridal Artistry Masterclass',
        duration: isTa ? '16 நாட்கள்' : '16 Days',
        feeDisplay: '₹35,000',
        emiNote: isTa ? 'எளிய EMI வசதி' : 'Easy EMI Available',
        summary: isTa
          ? 'தென்னிந்திய முகூர்த்தம், வரவேற்பு HD மற்றும் ஏர்பிரஷ் மணப்பெண் அலங்கார நிபுணராக உருவாக முழு நேரடி பயிற்சி.'
          : 'Become a confident bridal artist with live-model training across South Indian Muhurtham, Reception HD, and Airbrush techniques.',
        highlights: isTa
          ? [
              'HD, Dewy & Airbrush மணப்பெண் அலங்காரம்',
              'மணப்பெண் பட்டுப் புடவை, நகை & பூ ஜடை அமைப்பு',
              '100% நேரடி மாடல் பயிற்சி + போர்ட்ஃபோலியோ ஷூட்',
            ]
          : [
              'HD, Dewy & Airbrush bridal artistry mastery',
              'Temple jewellery, floral jadai & Kanchipuram draping',
              '100% live model practice + bridal portfolio shoot',
            ],
        syllabusModules: isTa
          ? [
              'மணப்பெண் சருமத் தயாரிப்பு & கலர் கரெக்ஷன் (South Indian Skin Tones)',
              '14 மணி நேரம் நீடித்த HD & Airbrush பேஸ் டெக்னிக்',
              'முகூர்த்தம் & வரவேற்பு கண் அலங்காரம் + லாஷ் அமைப்பு',
              'பட்டுப் புடவை பாக்ஸ்-ஃபோல்டிங், ஒட்டியாணம் & ஜடை அலங்காரம்',
              'வாடிக்கையாளர் விலை நிர்ணயம் & இன்ஸ்டாகிராம் போர்ட்ஃபோலியோ வழிகாட்டி',
            ]
          : [
              'Color theory & color correction for South Indian skin tones',
              'Sweat-proof HD, Glass-Skin & Airbrush bridal base mastery',
              'Muhurtham & Reception eye looks, cut-crease & lash placement',
              'Kanchipuram box-folding, floral jadai & temple jewellery setting',
              'Live model bridal portfolio shoot & freelance pricing blueprint',
            ],
        whatsappMessage:
          'Hi BE BLUSH Academy Ambur, I would like upcoming batch dates and EMI details for the 16-Day Pro Bridal Artistry Masterclass (₹35,000).',
      },
      {
        id: 'master-diploma',
        title: isTa
          ? '30-நாள் மாஸ்டர் பிரைடல் & காஸ்மெட்டாலஜி டிப்ளமோ'
          : '30-Day Master Bridal & Cosmetology Diploma',
        duration: isTa ? '30 நாட்கள்' : '30 Days',
        feeDisplay: '₹45,000',
        emiNote: isTa ? 'ISO சான்றிதழ் + எளிய EMI' : 'ISO Certified + Easy EMI',
        summary: isTa
          ? 'சொந்த அழகு நிலையம் தொடங்க விரும்புவோருக்கான முழுமையான சருமம், முடி, மணப்பெண் அலங்காரம் & சலூன் நிர்வாக டிப்ளமோ.'
          : 'Complete career diploma covering clinical facials, hair treatments, advanced bridal makeup, and salon business setup.',
        highlights: isTa
          ? [
              'முழு மணப்பெண் அலங்காரம் + சருமம் & ஹேர் கெராட்டின்',
              'ஹைட்ரா ஃபேஷியல், த்ரெடிங் & வாக்ஸிங் செயல்முறை',
              'ISO சான்றிதழ் & சொந்த சலூன் தொடங்க வழிகாட்டல்',
            ]
          : [
              'Full Bridal Makeup + Hair Cutting, Coloring & Keratin',
              'HydraFacial, clinical skin care, threading & waxing',
              'ISO Diploma certificate + salon launch mentorship',
            ],
        syllabusModules: isTa
          ? [
              'முழு HD & Airbrush மணப்பெண் அலங்காரம் + புடவை டிராப்பிங்',
              'கொரியன் கிளாஸ் ஸ்கின், ஹைட்ரா ஃபேஷியல் & டி-டான் சிகிச்சைகள்',
              'அட்வான்ஸ்ட் ஹேர்கட்ஸ், ஸ்மூத்தனிங், கெராட்டின் & ஹேர் ஸ்பா',
              'த்ரெடிங், ஹாட்/ஃபிளேவர்/ரோல்-ஆன் வாக்ஸிங் & நெயில் ஆர்ட்',
              'சொந்த பியூட்டி பார்லர் அமைப்பு, கட்டண அட்டை & வாடிக்கையாளர் சேவை',
            ]
          : [
              'Complete HD & Airbrush bridal artistry + bridal hair styling',
              'HydraFacial, Korean glass-skin facials & clinical skin analysis',
              'Precision hair cuts, global coloring, Keratin & hair spa rituals',
              'Threading, Hot/Flavour/Roll-On waxing, manicure & nail art basics',
              'Salon setup, hygiene SOPs, pricing & ISO diploma assessment',
            ],
        whatsappMessage:
          'Hi BE BLUSH Academy Ambur, I would like batch schedule, syllabus, and EMI details for the 30-Day Master Bridal & Cosmetology Diploma (₹45,000).',
      },
    ],
    [isTa]
  );

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#13221B] pb-28 md:pb-16">
      {/* Deep Forest Emerald Academy Header with Shimmer Aura */}
      <section className="relative overflow-hidden emerald-sparkle-banner pt-[96px] sm:pt-[104px] md:pt-[116px] pb-10 md:pb-12 px-4 sm:px-6 lg:px-8 border-b border-[#D4AF37]/25">
        <GoldShimmerAura />
        <div className="relative z-10 max-w-6xl mx-auto">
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
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: LUXURY_EASE }}
            className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#E5C158] mb-2.5"
          >
            {isTa
              ? 'செயல்முறை அழகுக் கலைப் பயிற்சி • ஆம்பூர்'
              : 'PRACTICAL BEAUTY EDUCATION • AMBUR'}
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.06, ease: LUXURY_EASE }}
            className="font-editorial text-3xl sm:text-4xl md:text-5xl font-semibold text-white leading-tight max-w-2xl"
          >
            {isTa
              ? 'உங்கள் அழகு & மணப்பெண் அலங்காரத் தொழிலை தொடங்குங்கள்'
              : 'Launch Your Beauty & Bridal Career'}
          </motion.h1>

          {/* Staggered 3-Item Trust Strip */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, delay: 0.14, ease: LUXURY_EASE }}
            className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-3xl"
          >
            <motion.div
              whileHover={{ y: -2 }}
              transition={{ duration: 0.18, ease: LUXURY_EASE }}
              className="flex items-center gap-2.5 px-3.5 py-2.5 bg-[#0A3122]/90 border border-[#D4AF37]/35 rounded-sm text-xs text-[#F4EFE6]"
            >
              <Award className="w-4 h-4 text-[#E5C158] shrink-0" />
              <span>
                {isTa ? '17+ ஆண்டு அனுபவ பயிற்சியாளர்' : '17+ Years Mentor Expertise'}
              </span>
            </motion.div>
            <motion.div
              whileHover={{ y: -2 }}
              transition={{ duration: 0.18, ease: LUXURY_EASE }}
              className="flex items-center gap-2.5 px-3.5 py-2.5 bg-[#0A3122]/90 border border-[#D4AF37]/35 rounded-sm text-xs text-[#F4EFE6]"
            >
              <Users className="w-4 h-4 text-[#E5C158] shrink-0" />
              <span>
                {isTa ? '100% நேரடி மாடல் பயிற்சி' : '100% Live Model Practice'}
              </span>
            </motion.div>
            <motion.div
              whileHover={{ y: -2 }}
              transition={{ duration: 0.18, ease: LUXURY_EASE }}
              className="flex items-center gap-2.5 px-3.5 py-2.5 bg-[#0A3122]/90 border border-[#D4AF37]/35 rounded-sm text-xs text-[#F4EFE6]"
            >
              <GraduationCap className="w-4 h-4 text-[#E5C158] shrink-0" />
              <span>
                {isTa ? 'ISO சான்றிதழ் + எளிய EMI' : 'ISO Certified + Easy EMI'}
              </span>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Staggered 3 Course Cards with Exact Tuition Fees & Animated Syllabus Accordions */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 md:pt-10">
        <StaggerGroup className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
          {courses.map((course) => {
            const isExpanded = expandedSyllabusIds.includes(course.id);
            const isFeatured = Boolean(course.badge);

            return (
              <StaggerItem key={course.id}>
                <LuxuryHoverCard className="h-full">
                  <article
                    className={`h-full bg-white rounded-sm flex flex-col justify-between overflow-hidden border transition-shadow ${
                      isFeatured
                        ? 'border-[#D4AF37] shadow-[0_14px_34px_rgba(6,38,25,0.1)]'
                        : 'border-[#E2D7C5] hover:border-[#D4AF37]'
                    }`}
                  >
                    <div className="p-5 sm:p-6">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4E5852]">
                          <Clock className="w-3.5 h-3.5 text-[#9E7828]" />
                          {course.duration}
                        </span>
                        {course.badge && (
                          <span className="px-2.5 py-0.5 rounded-sm bg-[#062619] text-[#E5C158] text-[10px] font-bold uppercase tracking-[0.16em]">
                            {course.badge}
                          </span>
                        )}
                      </div>

                      <h2 className="font-editorial text-2xl font-semibold text-[#13221B] leading-snug mb-3">
                        {course.title}
                      </h2>

                      <div className="pb-4 mb-4 border-b border-[#EFE8DC] flex items-baseline justify-between gap-2">
                        <div>
                          <span className="text-[11px] uppercase tracking-[0.14em] text-[#6B7670] block">
                            {isTa ? 'பயிற்சி கட்டணம்' : 'Course Tuition'}
                          </span>
                          <span className="font-editorial text-3xl font-bold text-[#062619] tabular-nums">
                            {course.feeDisplay}
                          </span>
                        </div>
                        {course.emiNote && (
                          <span className="text-[11px] font-semibold text-[#9E7828] bg-[#FAF4E4] border border-[#E6D5A9] px-2.5 py-1 rounded-sm">
                            {course.emiNote}
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-[#4E5852] leading-relaxed mb-4">
                        {course.summary}
                      </p>

                      <ul className="space-y-2 mb-5">
                        {course.highlights.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-xs sm:text-sm text-[#13221B]"
                          >
                            <Check className="w-4 h-4 text-[#9E7828] shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>

                      {/* Animated Collapsible Syllabus Modules Accordion */}
                      <div className="border border-[#E2D7C5] rounded-sm bg-[#FAF8F4] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => toggleSyllabus(course.id)}
                          aria-expanded={isExpanded}
                          className="w-full min-h-[42px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-bold text-[#062619] cursor-pointer hover:bg-[#F3EDE2] transition-colors"
                        >
                          <span>
                            {isExpanded
                              ? isTa
                                ? '− பாடத்திட்டத்தை மறைக்க'
                                : '− Hide Syllabus Modules'
                              : isTa
                              ? '+ பாடத்திட்டத்தைப் பார்க்க'
                              : '+ View Syllabus Modules'}
                          </span>
                          <motion.span
                            animate={{ rotate: isExpanded ? 180 : 0 }}
                            transition={{ duration: 0.22, ease: LUXURY_EASE }}
                            className="inline-flex shrink-0"
                          >
                            <ChevronDown className="w-4 h-4 text-[#9E7828]" />
                          </motion.span>
                        </button>

                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.26, ease: LUXURY_EASE }}
                              className="overflow-hidden border-t border-[#E2D7C5]"
                            >
                              <ul className="px-3.5 pb-3.5 pt-2.5 space-y-2">
                                {course.syllabusModules.map((mod, idx) => (
                                  <li
                                    key={mod}
                                    className="text-xs text-[#4E5852] leading-relaxed flex items-start gap-2"
                                  >
                                    <span className="font-bold text-[#9E7828] tabular-nums shrink-0">
                                      0{idx + 1}.
                                    </span>
                                    <span>{mod}</span>
                                  </li>
                                ))}
                              </ul>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>

                    {/* Course Card Footer CTAs */}
                    <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-2 space-y-2.5">
                      <motion.a
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.98 }}
                        href={`https://wa.me/${studioSettings.whatsappNumber}?text=${encodeURIComponent(
                          course.whatsappMessage
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="metallic-gold-btn luxury-gold-cta min-h-[46px] w-full px-4 py-2.5 rounded-sm text-[11px] font-bold uppercase tracking-[0.13em] inline-flex items-center justify-center gap-2 text-center"
                      >
                        <MessageCircle className="w-4 h-4 shrink-0" />
                        <span>
                          {isTa
                            ? 'வாட்ஸ்அப்பில் கட்டணம் & பேட்ச் கேட்க'
                            : 'ENQUIRE FEES & BATCHES ON WHATSAPP'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </motion.a>

                      <button
                        type="button"
                        onClick={() =>
                          onOpenBooking(course.id, `${course.title} Counseling`)
                        }
                        className="w-full min-h-[38px] text-xs font-semibold text-[#062619] hover:text-[#9E7828] transition-colors cursor-pointer"
                      >
                        {isTa
                          ? 'அல்லது ஸ்டுடியோ நேரில் ஆலோசனை முன்பதிவு செய்க →'
                          : 'Or book a free in-studio counseling visit →'}
                      </button>
                    </div>
                  </article>
                </LuxuryHoverCard>
              </StaggerItem>
            );
          })}
        </StaggerGroup>

        {/* Animated Academy Studio Banner */}
        <EditorialReveal className="mt-8 bg-[#062619] text-white border border-[#D4AF37]/35 rounded-sm overflow-hidden grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 aspect-[16/10] md:aspect-auto bg-[#0A3122] overflow-hidden">
            <ResilientImage
              src={HOME_IMAGES.academyStudio}
              alt="BE BLUSH Beauty Academy hands-on bridal training studio in Ambur"
              fallbackTitle="BE BLUSH Beauty Academy"
              className="w-full h-full object-cover transition-transform duration-700 ease-out hover:scale-[1.04]"
            />
          </div>
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E5C158] mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {isTa ? 'சிறிய குழுக்கள் • நேரடி வழிகாட்டல்' : 'SMALL BATCHES • AMBUR CAMPUS'}
              </span>
            </p>
            <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-white mb-2.5">
              {isTa
                ? 'அடுத்த பேட்ச் சேர்க்கைக்கு நேரில் பேசுங்கள்'
                : 'Visit Our Krishnapuram Training Floor'}
            </h3>
            <p className="text-sm text-[#D8E2DC] leading-relaxed mb-5">
              {isTa
                ? 'தனிப்பட்ட கவனம் செலுத்த ஒவ்வொரு பேட்சிலும் குறைந்த மாணவிகள் மட்டுமே சேர்க்கப்படுவர். கட்டண தவணை (EMI) மற்றும் பயிற்சி நாட்கள் குறித்து உடனே அழைக்கவும்.'
                : 'We cap batch sizes so every student receives direct hands-on mentorship. Call our admissions desk for upcoming batch dates and EMI options.'}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <motion.a
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                href={toTelHref(studioSettings.phonePrimary)}
                className="metallic-gold-btn luxury-gold-cta min-h-[44px] px-5 py-2.5 rounded-sm text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2"
              >
                <Phone className="w-4 h-4" />
                <span>{studioSettings.phonePrimary}</span>
              </motion.a>
              <motion.a
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                href={`https://wa.me/${studioSettings.whatsappNumber}?text=Hi%20BE%20BLUSH%20Academy%2C%20please%20share%20upcoming%20batch%20dates%20and%20course%20brochure.`}
                target="_blank"
                rel="noreferrer"
                className="min-h-[44px] px-5 py-2.5 rounded-sm border border-[#D4AF37]/60 text-[#E5C158] hover:bg-[#D4AF37]/15 text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{isTa ? 'வாட்ஸ்அப்' : 'WhatsApp Admissions'}</span>
              </motion.a>
            </div>
          </div>
        </EditorialReveal>
      </section>
    </div>
  );
};
