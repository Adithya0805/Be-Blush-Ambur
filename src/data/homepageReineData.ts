import type { PortalLanguage } from '../onboarding/types';
import type { AppRoute } from './blushData';
import heroBannerDesktopImg from '../assets/images/hero_full_desktop_1797322381907.jpg';
import heroBannerMobileImg from '../assets/images/hero_full_mobile_1797322383329.jpg';
import editorialBridalImg from '../assets/images/hero_bridal_portrait_1796104924796.jpg';
import academyStudioImg from '../assets/images/academy_bridal_mentorship_1796104926756.jpg';

export const HERO_BANNER_DESKTOP = heroBannerDesktopImg;
export const HERO_BANNER_MOBILE = heroBannerMobileImg;
export const EDITORIAL_BRIDAL_PORTRAIT = editorialBridalImg;
export const ACADEMY_SPOTLIGHT_IMAGE = academyStudioImg;

export const BE_BLUSH_WHATSAPP_BOOK = `https://wa.me/918825438080?text=${encodeURIComponent(
  'Hi BE BLUSH Ambur, I would like to book an appointment or enquire about your services.'
)}`;

export const BE_BLUSH_WHATSAPP_ACADEMY = `https://wa.me/918825438080?text=${encodeURIComponent(
  'Hi BE BLUSH Ambur! I would like details about upcoming Beauty Academy batches, syllabus, fees, and EMI options.'
)}`;

export type PillarIconKey = 'facials' | 'bridal' | 'hair' | 'academy';

export interface HomePillarItem {
  id: string;
  icon: PillarIconKey;
  title: string;
  description: string;
  route: AppRoute;
}

export interface HomePriceRow {
  id: string;
  name: string;
  duration: string;
  price: string;
  bookingServiceId: string;
}

export interface HomeAcademyCourse {
  id: string;
  durationTag: string;
  title: string;
  detail: string;
}

export interface HomeTestimonial {
  id: string;
  name: string;
  location: string;
  service: string;
  quote: string;
}

export interface HomepageReineCopy {
  nav: {
    home: string;
    services: string;
    bridal: string;
    academy: string;
    gallery: string;
    contact: string;
    bookOnline: string;
    mobileBookSlot: string;
    mobileWhatsapp: string;
  };
  hero: {
    kicker: string;
    headlineStart: string;
    headlineAccent: string;
    subtext: string;
    infoStrip: string;
    primaryCta: string;
    secondaryCta: string;
    bannerAlt: string;
  };
  intro: {
    kicker: string;
    heading: string;
    body: string;
    cta: string;
    portraitAlt: string;
  };
  pillars: {
    kicker: string;
    heading: string;
    items: HomePillarItem[];
    promiseKicker: string;
    promiseHeading: string;
    bullets: string[];
    scheduleKicker: string;
    scheduleHeading: string;
    hoursRows: Array<{ label: string; value: string }>;
    scheduleCta: string;
  };
  menu: {
    kicker: string;
    heading: string;
    subheading: string;
    rows: HomePriceRow[];
    cta: string;
  };
  academy: {
    kicker: string;
    heading: string;
    subtext: string;
    courses: HomeAcademyCourse[];
    primaryCta: string;
    secondaryCta: string;
    imageAlt: string;
    emiNote: string;
  };
  promo: {
    kicker: string;
    heading: string;
    subtext: string;
    cta: string;
  };
  reviews: {
    kicker: string;
    heading: string;
    items: HomeTestimonial[];
  };
  footer: {
    tagline: string;
    exploreTitle: string;
    hoursTitle: string;
    contactTitle: string;
    regularHoursLabel: string;
    regularHoursValue: string;
    muhurthamLabel: string;
    muhurthamValue: string;
    copyright: string;
    privacy: string;
    terms: string;
  };
}

export const HOMEPAGE_REINE_COPY: Record<PortalLanguage, HomepageReineCopy> = {
  en: {
    nav: {
      home: 'HOME',
      services: 'SERVICES',
      bridal: 'BRIDAL',
      academy: 'ACADEMY',
      gallery: 'GALLERY',
      contact: 'CONTACT',
      bookOnline: 'BOOK ONLINE',
      mobileBookSlot: 'BOOK LIVE SLOT',
      mobileWhatsapp: 'WHATSAPP',
    },
    hero: {
      kicker: "IT'S A PLEASURE TO BE BEAUTIFUL • KRISHNAPURAM, AMBUR",
      headlineStart: 'Bring Out Your',
      headlineAccent: 'Inner Radiance',
      subtext:
        'South Indian Muhurtham bridal artistry, Korean glass-skin facials, Keratin hair care, and certified beauty academy training in Ambur.',
      infoStrip:
        'S.K. Road, Krishnapuram, Ambur • Open 9:00 AM–9:00 PM (Muhurtham from 4:00 AM)',
      primaryCta: 'ONLINE BOOKING',
      secondaryCta: 'EXPLORE 115+ SERVICES',
      bannerAlt:
        'BE BLUSH Professional Beauty Salon and Academy emerald and gold luxury editorial portrait',
    },
    intro: {
      kicker: 'MIND, BODY & RADIANCE',
      heading: 'Luxury salon & academy where every woman feels unique',
      body: 'Trusted across Ambur for luminous South Indian bridal transformations, Tamil Nadu skin-tone expertise, precision Kanchipuram saree pre-pleating, and hygienic private women-only suites designed for unhurried calm.',
      cta: 'DISCOVER MORE',
      portraitAlt:
        'South Indian bride in Kanchipuram silk saree with temple jewellery and HD bridal makeup at BE BLUSH Ambur',
    },
    pillars: {
      kicker: 'INDULGE YOURSELF',
      heading: 'Your Sanctuary of Beauty',
      items: [
        {
          id: 'facials',
          icon: 'facials',
          title: 'Facials & Hydra',
          description: 'Korean Glass Skin, Gold & De-Tan rituals',
          route: 'services',
        },
        {
          id: 'bridal',
          icon: 'bridal',
          title: 'Bridal Make-Up',
          description: 'HD, Airbrush & 4:00 AM Muhurtham styling',
          route: 'bridal',
        },
        {
          id: 'hair',
          icon: 'hair',
          title: 'Hair & Keratin',
          description: 'Smoothening, Hair Spa & Bridal Hairstyles',
          route: 'services',
        },
        {
          id: 'academy',
          icon: 'academy',
          title: 'Beauty Academy',
          description: 'Practical Bridal & Cosmetology Diplomas',
          route: 'academy',
        },
      ],
      promiseKicker: 'NATURALLY YOU',
      promiseHeading: 'Look effortlessly luminous with BE BLUSH',
      bullets: [
        'Certified South Indian Bridal & Skin Artists',
        'Dermatologist-Tested Cosmetics',
        'Instant Live Slot & WhatsApp Booking',
      ],
      scheduleKicker: 'TIME SCHEDULE',
      scheduleHeading: 'Working Hours',
      hoursRows: [
        { label: 'Mon – Sun', value: '9:00 AM – 9:00 PM' },
        { label: 'Bridal Muhurtham', value: 'From 4:00 AM by Reservation' },
        { label: 'Studio Address', value: 'S.K. Road, Krishnapuram, Ambur' },
      ],
      scheduleCta: 'RESERVE A LIVE SLOT',
    },
    menu: {
      kicker: 'FOCUS ON BEAUTY',
      heading: 'Our Service Menu',
      subheading:
        'Transparent Ambur studio pricing across 115+ salon rituals — select any treatment to reserve your live hour.',
      rows: [
        {
          id: 'eyebrow-threading',
          name: 'Eyebrow Threading',
          duration: '15 mins',
          price: '₹50',
          bookingServiceId: 'th-eyebrow',
        },
        {
          id: 'face-neck-detan',
          name: 'Face & Neck De-Tan',
          duration: '30 mins',
          price: '₹350',
          bookingServiceId: 'detan-face',
        },
        {
          id: 'silk-saree-draping',
          name: 'Silk Saree Draping & Pre-Pleating',
          duration: '30–45 mins',
          price: '₹500 – ₹600',
          bookingServiceId: 'sr-draping',
        },
        {
          id: 'nourishing-hair-spa',
          name: 'Nourishing Hair Spa',
          duration: '60 mins',
          price: '₹850',
          bookingServiceId: 'hair-spa',
        },
        {
          id: 'korean-glass-facial',
          name: 'Korean Glass Facial',
          duration: '75 mins',
          price: '₹3,000',
          bookingServiceId: 'sk-korean-glass',
        },
        {
          id: 'signature-hydra-facial',
          name: 'Signature Hydra Facial',
          duration: '75–90 mins',
          price: '₹4,000',
          bookingServiceId: 'hydrafacial',
        },
        {
          id: 'keratin-smoothing',
          name: 'Keratin Smoothing',
          duration: '2–2.5 hrs',
          price: '₹4,300',
          bookingServiceId: 'keratin',
        },
        {
          id: 'hd-airbrush-bridal',
          name: 'HD & Airbrush Bridal Makeup',
          duration: '3–3.5 hrs',
          price: '₹10,000 – ₹30,000',
          bookingServiceId: 'hd-bridal',
        },
      ],
      cta: 'VIEW ALL 115+ PRICES',
    },
    academy: {
      kicker: 'UNLEASH YOUR CRAFT',
      heading: 'Master Bridal & Cosmetology at BE BLUSH Academy',
      subtext:
        'Hands-on studio mentorship in Krishnapuram, Ambur with live model practice, professional vanity guidance, and certification.',
      courses: [
        {
          id: 'self-grooming',
          durationTag: '7 DAYS',
          title: '7-Day Self Grooming',
          detail: 'Daily skincare prep, festive makeup looks & Kanchipuram saree box-pleating.',
        },
        {
          id: 'pro-bridal',
          durationTag: '16 DAYS',
          title: '16-Day Pro Bridal Masterclass',
          detail: 'South Indian Muhurtham & Reception HD artistry with guided live model practice.',
        },
        {
          id: 'master-diploma',
          durationTag: '30 DAYS',
          title: '30-Day Master Bridal Diploma',
          detail: 'Complete salon, airbrush, clinical skincare & career diploma with Easy EMI options.',
        },
      ],
      primaryCta: 'EXPLORE ACADEMY',
      secondaryCta: 'ENQUIRE ON WHATSAPP',
      imageAlt: 'Hands-on bridal makeup training session inside BE BLUSH Beauty Academy Ambur',
      emiNote: 'Live Model Practice · Certified Courses · Easy EMI Options Available',
    },
    promo: {
      kicker: 'WEDDING & FESTIVE SEASON • AMBUR',
      heading: 'Bridal & Pre-Bridal Glow Combos Starting ₹1,750',
      subtext:
        'Custom skin prep, Korean glass-glow facials, silk saree pre-pleating, and 4:00 AM Muhurtham slots with ₹0 advance online hold.',
      cta: 'BOOK AN APPOINTMENT',
    },
    reviews: {
      kicker: 'TESTIMONIALS',
      heading: 'Comments & Reviews',
      items: [
        {
          id: 'priya',
          name: 'Priya S.',
          location: 'Ambur',
          service: 'HD Bridal Makeup & Draping',
          quote:
            'My 4:30 AM Muhurtham makeup stayed luminous and sweat-proof all day, and the Kanchipuram saree box-pleating looked effortlessly regal in every photograph.',
        },
        {
          id: 'kavitha',
          name: 'Kavitha R.',
          location: 'Vaniyambadi',
          service: 'Korean Glass Facial',
          quote:
            'Spotless private rooms and genuine skin guidance — my face felt deeply hydrated and visibly radiant right after my very first Korean Glass Facial.',
        },
        {
          id: 'divya',
          name: 'Divya M.',
          location: 'Vellore',
          service: '30-Day Master Bridal Diploma',
          quote:
            'Every single technique was practised on live models with personal trainer feedback. I started taking independent bridal bookings right after graduation.',
        },
      ],
    },
    footer: {
      tagline:
        'South Indian bridal artistry, Korean glass-skin facials, Keratin hair care, and certified beauty education in the heart of Ambur.',
      exploreTitle: 'EXPLORE',
      hoursTitle: 'STUDIO HOURS',
      contactTitle: 'CONTACT & LOCATION',
      regularHoursLabel: 'Mon – Sun',
      regularHoursValue: '9:00 AM – 9:00 PM',
      muhurthamLabel: 'Bridal Muhurtham',
      muhurthamValue: 'From 4:00 AM (By Reservation)',
      copyright: '© 2026 BE BLUSH Professional Beauty Salon & Academy. All rights reserved.',
      privacy: 'Privacy Policy',
      terms: 'Terms of Service',
    },
  },
  ta: {
    nav: {
      home: 'முகப்பு',
      services: 'சேவைகள்',
      bridal: 'மணப்பெண்',
      academy: 'அகாடமி',
      gallery: 'படத்தொகுப்பு',
      contact: 'தொடர்பு',
      bookOnline: 'நேரடி முன்பதிவு',
      mobileBookSlot: 'நேரம் முன்பதிவு',
      mobileWhatsapp: 'வாட்ஸ்அப்',
    },
    hero: {
      kicker: 'அழகாக இருப்பது ஓர் ஆனந்தம் • கிருஷ்ணாபுரம், ஆம்பூர்',
      headlineStart: 'உங்கள் உள்ளார்ந்த',
      headlineAccent: 'பேரழகை ஒளிரச் செய்யுங்கள்',
      subtext:
        'ஆம்பூரில் தென்னிந்திய முகூர்த்த மணப்பெண் ஒப்பனை, கொரியன் கிளாஸ்-ஸ்கின் ஃபேஷியல், கெராட்டின் கூந்தல் பராமரிப்பு மற்றும் சான்றிதழ் அழகுக்கலை பயிற்சி.',
      infoStrip:
        'எஸ்.கே. ரோடு, கிருஷ்ணாபுரம், ஆம்பூர் • காலை 9:00–இரவு 9:00 (முகூர்த்தம் அதிகாலை 4:00 முதல்)',
      primaryCta: 'நேரடி முன்பதிவு',
      secondaryCta: '115+ சேவைகளைப் பார்க்க',
      bannerAlt:
        'BE BLUSH தொழில்முறை அழகு நிலையம் & அகாடமி மரகதப் பச்சை மற்றும் தங்க நிற முகப்புப் படம்',
    },
    intro: {
      kicker: 'மனம், உடல் & பொலிவு',
      heading: 'ஒவ்வொரு பெண்ணும் தனித்துவமாக உணரும் ஆடம்பர சலூன் & அகாடமி',
      body: 'ஆம்பூரின் நம்பிக்கைக்குரிய மணப்பெண் ஸ்டுடியோவாக, தமிழ்நாட்டு சரும நிறத்திற்கு ஏற்ற நுட்பம், காஞ்சிபுரம் பட்டுப் புடவை ப்ரீ-பிளீட்டிங் மற்றும் பெண்களுக்கான சுத்தமான தனிப்பட்ட அறைகளுடன் சேவை அளிக்கிறோம்.',
      cta: 'மேலும் அறிய',
      portraitAlt:
        'ஆம்பூர் BE BLUSH ஸ்டுடியோவில் காஞ்சிபுரம் பட்டுப் புடவை மற்றும் கோவில் நகைகளுடன் தென்னிந்திய மணப்பெண்',
    },
    pillars: {
      kicker: 'உங்களை அழகுபடுத்துங்கள்',
      heading: 'உங்கள் அழகின் அமைதிச் சோலை',
      items: [
        {
          id: 'facials',
          icon: 'facials',
          title: 'ஃபேஷியல் & ஹைட்ரா',
          description: 'கொரியன் கிளாஸ் ஸ்கின், கோல்ட் & டி-டான் சிகிச்சைகள்',
          route: 'services',
        },
        {
          id: 'bridal',
          icon: 'bridal',
          title: 'மணப்பெண் ஒப்பனை',
          description: 'HD, ஏர்பிரஷ் & அதிகாலை 4:00 முகூர்த்த அலங்காரம்',
          route: 'bridal',
        },
        {
          id: 'hair',
          icon: 'hair',
          title: 'கூந்தல் & கெராட்டின்',
          description: 'ஸ்மூத்தனிங், ஹேர் ஸ்பா & மணப்பெண் சிகை அலங்காரம்',
          route: 'services',
        },
        {
          id: 'academy',
          icon: 'academy',
          title: 'அழகுக்கலை அகாடமி',
          description: 'நேரடி மணப்பெண் & காஸ்மெட்டாலஜி டிப்ளமோ வகுப்புகள்',
          route: 'academy',
        },
      ],
      promiseKicker: 'இயற்கையான அழகு',
      promiseHeading: 'BE BLUSH உடன் இயல்பாகவே ஒளிரும் தோற்றம்',
      bullets: [
        'சான்றிதழ் பெற்ற தென்னிந்திய மணப்பெண் & சரும நிபுணர்கள்',
        'சரும மருத்துவர் பரிசோதித்த தரமான அழகு சாதனங்கள்',
        'உடனடி நேரடி முன்பதிவு & வாட்ஸ்அப் உறுதிப்படுத்தல்',
      ],
      scheduleKicker: 'வேலை நேரம்',
      scheduleHeading: 'ஸ்டுடியோ நேரம்',
      hoursRows: [
        { label: 'திங்கள் – ஞாயிறு', value: 'காலை 9:00 – இரவு 9:00' },
        { label: 'மணப்பெண் முகூர்த்தம்', value: 'அதிகாலை 4:00 முதல் (முன்பதிவு)' },
        { label: 'ஸ்டுடியோ முகவரி', value: 'எஸ்.கே. ரோடு, கிருஷ்ணாபுரம், ஆம்பூர்' },
      ],
      scheduleCta: 'நேரடி முன்பதிவு செய்',
    },
    menu: {
      kicker: 'அழகில் கவனம்',
      heading: 'எங்கள் சேவைப் பட்டியல்',
      subheading:
        'ஆம்பூர் ஸ்டுடியோவின் 115+ சேவைகளுக்கான வெளிப்படையான கட்டணம் — விருப்பமான சேவையைத் தேர்ந்தெடுத்து முன்பதிவு செய்யுங்கள்.',
      rows: [
        {
          id: 'eyebrow-threading',
          name: 'புருவம் த்ரெட்டிங் (Eyebrow Threading)',
          duration: '15 நிமிடம்',
          price: '₹50',
          bookingServiceId: 'th-eyebrow',
        },
        {
          id: 'face-neck-detan',
          name: 'முகம் & கழுத்து டி-டான் (De-Tan)',
          duration: '30 நிமிடம்',
          price: '₹350',
          bookingServiceId: 'detan-face',
        },
        {
          id: 'silk-saree-draping',
          name: 'பட்டுப் புடவை உடுத்தல் & ப்ரீ-பிளீட்டிங்',
          duration: '30–45 நிமிடம்',
          price: '₹500 – ₹600',
          bookingServiceId: 'sr-draping',
        },
        {
          id: 'nourishing-hair-spa',
          name: 'ஊட்டமளிக்கும் ஹேர் ஸ்பா',
          duration: '60 நிமிடம்',
          price: '₹850',
          bookingServiceId: 'hair-spa',
        },
        {
          id: 'korean-glass-facial',
          name: 'கொரியன் கிளாஸ் ஃபேஷியல்',
          duration: '75 நிமிடம்',
          price: '₹3,000',
          bookingServiceId: 'sk-korean-glass',
        },
        {
          id: 'signature-hydra-facial',
          name: 'சிக்னேச்சர் ஹைட்ரா ஃபேஷியல்',
          duration: '75–90 நிமிடம்',
          price: '₹4,000',
          bookingServiceId: 'hydrafacial',
        },
        {
          id: 'keratin-smoothing',
          name: 'கெராட்டின் ஸ்மூத்திங்',
          duration: '2–2.5 மணி',
          price: '₹4,300',
          bookingServiceId: 'keratin',
        },
        {
          id: 'hd-airbrush-bridal',
          name: 'HD & ஏர்பிரஷ் மணப்பெண் ஒப்பனை',
          duration: '3–3.5 மணி',
          price: '₹10,000 – ₹30,000',
          bookingServiceId: 'hd-bridal',
        },
      ],
      cta: 'அனைத்து 115+ கட்டணங்களைப் பார்க்க',
    },
    academy: {
      kicker: 'உங்கள் திறமையை வளர்த்துக்கொள்ளுங்கள்',
      heading: 'BE BLUSH அகாடமியில் மணப்பெண் & அழகுக்கலை பயிற்சி',
      subtext:
        'ஆம்பூர் கிருஷ்ணாபுரத்தில் நேரடி மாடல் செய்முறை, தொழில்முறை வழிகாட்டல் மற்றும் சான்றிதழுடன் கூடிய வகுப்புகள்.',
      courses: [
        {
          id: 'self-grooming',
          durationTag: '7 நாட்கள்',
          title: '7 நாள் சுய அழகுப் பயிற்சி',
          detail: 'தினசரி சருமப் பராமரிப்பு, விழா மேக்கப் & காஞ்சிபுரம் புடவை பாக்ஸ் பிளீட்டிங்.',
        },
        {
          id: 'pro-bridal',
          durationTag: '16 நாட்கள்',
          title: '16 நாள் ப்ரோ பிரைடல் மாஸ்டர்கிளாஸ்',
          detail: 'தென்னிந்திய முகூர்த்த & வரவேற்பு HD ஒப்பனை, நேரடி மாடல் பயிற்சியுடன்.',
        },
        {
          id: 'master-diploma',
          durationTag: '30 நாட்கள்',
          title: '30 நாள் மாஸ்டர் பிரைடல் டிப்ளமோ',
          detail: 'முழு சலூன், ஏர்பிரஷ், சரும சிகிச்சை & எளிய EMI வசதியுடன் தொழில் டிப்ளமோ.',
        },
      ],
      primaryCta: 'அகாடமியைப் பார்க்க',
      secondaryCta: 'வாட்ஸ்அப்பில் கேட்க',
      imageAlt: 'ஆம்பூர் BE BLUSH அழகுக்கலை அகாடமியில் நேரடி மணப்பெண் ஒப்பனை பயிற்சி',
      emiNote: 'நேரடி மாடல் பயிற்சி · சான்றிதழ் வகுப்புகள் · எளிய EMI வசதி உண்டு',
    },
    promo: {
      kicker: 'திருமண & விழாக் காலம் • ஆம்பூர்',
      heading: 'மணப்பெண் & ப்ரீ-பிரைடல் கிளோ காம்போக்கள் ₹1,750 முதல்',
      subtext:
        'சருமத் தயாரிப்பு, கொரியன் கிளாஸ் ஃபேஷியல், பட்டுப் புடவை மடிப்பு மற்றும் அதிகாலை 4:00 முகூர்த்த முன்பதிவு — முன்பணம் ₹0.',
      cta: 'நேரம் முன்பதிவு செய்',
    },
    reviews: {
      kicker: 'வாடிக்கையாளர் கருத்துகள்',
      heading: 'பாராட்டுகள் & விமர்சனங்கள்',
      items: [
        {
          id: 'priya',
          name: 'பிரியா எஸ்.',
          location: 'ஆம்பூர்',
          service: 'HD மணப்பெண் ஒப்பனை & புடவை',
          quote:
            'அதிகாலை 4:30 முகூர்த்த மேக்கப் நாள் முழுவதும் புத்துணர்ச்சியுடன் இருந்தது; காஞ்சிபுரம் பட்டுப் புடவை மடிப்பும் மிக நேர்த்தியாக அமைந்தது.',
        },
        {
          id: 'kavitha',
          name: 'கவிதா ஆர்.',
          location: 'வாணியம்பாடி',
          service: 'கொரியன் கிளாஸ் ஃபேஷியல்',
          quote:
            'சுத்தமான தனிப்பட்ட அறைகள் மற்றும் நேர்மையான வழிகாட்டல் — முதல் கொரியன் கிளாஸ் ஃபேஷியல் முடிந்த உடனே முகம் அழகாகப் பொலிந்தது.',
        },
        {
          id: 'divya',
          name: 'திவ்யா எம்.',
          location: 'வேலூர்',
          service: '30 நாள் மாஸ்டர் பிரைடல் டிப்ளமோ',
          quote:
            'ஒவ்வொரு நுட்பமும் நேரடி மாடல்களில் கற்றுக்கொடுக்கப்பட்டது; டிப்ளமோ முடித்தவுடன் என் மணப்பெண் ஒப்பனைப் பணியைத் தன்னம்பிக்கையுடன் தொடங்கினேன்.',
        },
      ],
    },
    footer: {
      tagline:
        'ஆம்பூரின் மையத்தில் தென்னிந்திய மணப்பெண் ஒப்பனை, கொரியன் சருமப் பராமரிப்பு, கெராட்டின் கூந்தல் சிகிச்சை மற்றும் அழகுக்கலை கல்வி.',
      exploreTitle: 'வழிகாட்டி',
      hoursTitle: 'வேலை நேரம்',
      contactTitle: 'தொடர்பு & முகவரி',
      regularHoursLabel: 'திங்கள் – ஞாயிறு',
      regularHoursValue: 'காலை 9:00 – இரவு 9:00',
      muhurthamLabel: 'மணப்பெண் முகூர்த்தம்',
      muhurthamValue: 'அதிகாலை 4:00 முதல் (முன்பதிவு)',
      copyright: '© 2026 BE BLUSH தொழில்முறை அழகு நிலையம் & அகாடமி. அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.',
      privacy: 'தனியுரிமைக் கொள்கை',
      terms: 'சேவை விதிமுறைகள்',
    },
  },
};
