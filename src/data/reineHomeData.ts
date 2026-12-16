import type { AppRoute } from './blushData';
import type { PortalLanguage } from '../onboarding/types';
import heroBackdropImg from '../assets/images/hero_bridal_portrait_1796104924796.webp';
import heroGirlDesktopImg from '../assets/images/hero_full_desktop_1797322381907.webp';
import heroGirlMobileImg from '../assets/images/hero_full_mobile_1797322383329.webp';
import bridalGoldImg from '../assets/images/bridal_gold_silk_saree_1796104924799.webp';
import pastelBridalImg from '../assets/images/bridal_pastel_christian_1796104925420.webp';
import hydraSpaImg from '../assets/images/korean_hydrafacial_spa_1796104926601.webp';
import floralBunImg from '../assets/images/reception_floral_bun_1796104927102.webp';
import academyStudioImg from '../assets/images/academy_bridal_mentorship_1796104926756.webp';

export const HOME_IMAGES = {
  heroBackdrop: heroBackdropImg,
  heroGirlDesktop: heroGirlDesktopImg,
  heroGirlMobile: heroGirlMobileImg,
  bridalGold: bridalGoldImg,
  pastelBridal: pastelBridalImg,
  hydraSpa: hydraSpaImg,
  floralBun: floralBunImg,
  academyStudio: academyStudioImg,
} as const;

export interface HomeRitualPillar {
  id: 'facials' | 'waxing' | 'bridal' | 'hair';
  title: string;
  subtitle: string;
  targetRoute: AppRoute;
}

export interface HomeJournalArticle {
  id: string;
  category: string;
  dateLabel: string;
  title: string;
  excerpt: string;
  image: string;
  imageAlt: string;
  bodyParagraphs: string[];
  takeaways: string[];
  bookingServiceId: string;
}

export interface ReineHomeCopy {
  hero: {
    kicker: string;
    headlineLine1: string;
    headlineLine2: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    scrollLabel: string;
  };
  aboutSplit: {
    kicker: string;
    title: string;
    body: string;
    cta: string;
  };
  rituals: {
    kicker: string;
    title: string;
    subtitle: string;
    items: HomeRitualPillar[];
  };
  accordionSplit: {
    kicker: string;
    title: string;
    items: Array<{ id: string; title: string; body: string }>;
  };
  workingHours: {
    kicker: string;
    title: string;
    body: string;
    bookHint: string;
    rows: Array<{ day: string; hours: string }>;
  };
  menuLedger: {
    kicker: string;
    title: string;
    subtitle: string;
    bookItemLabel: string;
    cta: string;
    leftColumn: Array<{
      id: string;
      name: string;
      duration: string;
      price: string;
      bookingServiceId: string;
    }>;
    rightColumn: Array<{
      id: string;
      name: string;
      duration: string;
      price: string;
      bookingServiceId: string;
    }>;
  };
  peacefulSplit: {
    kicker: string;
    title: string;
    body: string;
    cta: string;
  };
  seals: Array<{ top: string; main: string; bottom: string }>;
  collage: {
    kicker: string;
    title: string;
    cta: string;
    captions: [string, string, string, string, string, string];
  };
  offerBanner: {
    kicker: string;
    title: string;
    highlight: string;
    subtitle: string;
    cta: string;
  };
  reviews: {
    kicker: string;
    title: string;
    items: Array<{
      id: string;
      name: string;
      service: string;
      location: string;
      quote: string;
    }>;
  };
  academyOverlap: {
    kicker: string;
    title: string;
    points: string[];
    primaryCta: string;
    secondaryCta: string;
  };
  spaces: {
    kicker: string;
    title: string;
    cards: Array<{
      id: string;
      title: string;
      address: string;
      subline: string;
      image: string;
      imageAlt: string;
      primaryLabel: string;
      primaryRoute: AppRoute;
      secondaryLabel: string;
      secondaryAction: 'booking' | 'contact';
    }>;
  };
  journal: {
    kicker: string;
    title: string;
    readMore: string;
    closeLabel: string;
    bookRitualLabel: string;
    articles: HomeJournalArticle[];
  };
  vipBanner: {
    kicker: string;
    title: string;
    subtitle: string;
    placeholder: string;
    cta: string;
    privacyNote: string;
    errorInvalid: string;
    successTitle: string;
    successBody: string;
    whatsappCta: string;
  };
  instagram: {
    kicker: string;
    handle: string;
    viewGallery: string;
    tiles: Array<{
      id: string;
      label: string;
      alt: string;
      image: string;
      isReel?: boolean;
    }>;
  };
}

export const REINE_HOME_COPY_LEGACY: Record<PortalLanguage, ReineHomeCopy> = {
  en: {
    hero: {
      kicker: 'BE BLUSH BEAUTY SALON & ACADEMY · KRISHNAPURAM, AMBUR',
      headlineLine1: 'Timeless Radiance,',
      headlineLine2: 'Crafted For You',
      subtitle:
        'South Indian Muhurtham bridal artistry, Korean glass-skin facials, Keratin hair care, and practical beauty academy training in Ambur.',
      primaryCta: 'Online Booking',
      secondaryCta: 'Explore 115+ Services',
      scrollLabel: 'Scroll',
    },
    aboutSplit: {
      kicker: 'MIND, BODY & RADIANCE',
      title: 'A luxury salon & academy where every woman feels unique',
      body: 'Private women-only bridal suites, Tamil Nadu skin-tone expertise, and transparent Ambur pricing under one calm roof.',
      cta: 'Discover More',
    },
    rituals: {
      kicker: 'INDULGE YOURSELF',
      title: 'Your Sanctuary of Beauty',
      subtitle: 'Curated treatments crafted for Ambur celebrations and everyday radiance.',
      items: [
        { id: 'facials', title: 'Facials', subtitle: 'Korean Glass & Hydra rituals', targetRoute: 'services' },
        { id: 'waxing', title: 'Waxing', subtitle: 'Hygienic Rico & Rica care', targetRoute: 'services' },
        { id: 'bridal', title: 'Bridal', subtitle: 'HD & Airbrush Muhurtham', targetRoute: 'bridal' },
        { id: 'hair', title: 'Hair Care', subtitle: 'Keratin, Spa & Styling', targetRoute: 'services' },
      ],
    },
    accordionSplit: {
      kicker: 'NATURALLY YOU',
      title: 'Look effortlessly luminous with BE BLUSH',
      items: [
        {
          id: 'artists',
          title: 'Certified Bridal & Skin Artists',
          body: 'Decades of South Indian complexion matching and long-wear Muhurtham finishes.',
        },
      ],
    },
    workingHours: {
      kicker: 'TIME SCHEDULE',
      title: 'Working Hours',
      body: 'Open daily at S.K. Road, Krishnapuram, Ambur.',
      bookHint: 'Reserve a live slot',
      rows: [
        { day: 'Mon – Sun', hours: '9:00 AM – 9:00 PM' },
        { day: 'Bridal Muhurtham', hours: 'From 4:00 AM (Pre-booked)' },
      ],
    },
    menuLedger: {
      kicker: 'FOCUS ON BEAUTY',
      title: 'Our Service Menu',
      subtitle: 'Transparent Ambur studio rate card.',
      bookItemLabel: 'Book',
      cta: 'View All 115+ Prices',
      leftColumn: [
        { id: 'eyebrow', name: 'Eyebrow Threading', duration: '15 mins', price: '₹50', bookingServiceId: 'th-eyebrow' },
      ],
      rightColumn: [
        { id: 'korean', name: 'Korean Glass Facial', duration: '75 mins', price: '₹3,000', bookingServiceId: 'sk-korean-glass' },
      ],
    },
    peacefulSplit: {
      kicker: 'PRIVATE STUDIO',
      title: 'A peaceful sanctuary in Krishnapuram, Ambur',
      body: 'Hygienic tools, dermatologist-tested products, and calm private rooms.',
      cta: 'Book Appointment',
    },
    seals: [
      { top: 'AMBUR', main: 'Bridal', bottom: 'MUHURTHAM' },
      { top: 'KOREAN', main: 'Hydra', bottom: 'GLASS SKIN' },
      { top: 'SILK', main: 'Draping', bottom: 'PRE-PLEATING' },
      { top: 'PRO', main: 'Keratin', bottom: 'HAIR CARE' },
      { top: 'CERTIFIED', main: 'Academy', bottom: 'DIPLOMA' },
    ],
    collage: {
      kicker: 'VISUAL PORTFOLIO',
      title: 'Redefine Your Beauty',
      cta: 'Visit Our Gallery',
      captions: [
        'Muhurtham Bridal',
        'Kanchipuram Silk & Temple Jewellery',
        'Korean HydraFacial',
        'Reception Airbrush',
        'Fresh Floral Bun',
        'Beauty Academy',
      ],
    },
    offerBanner: {
      kicker: 'WEDDING SEASON · AMBUR',
      title: 'Bridal & Pre-Bridal Combos',
      highlight: 'Starting ₹1,750',
      subtitle: 'Reserve your live slot online with ₹0 advance.',
      cta: 'Book An Appointment',
    },
    reviews: {
      kicker: 'TESTIMONIALS',
      title: 'Comments & Reviews',
      items: [
        {
          id: 'priya',
          name: 'Priya S.',
          service: 'HD Bridal Makeup',
          location: 'Ambur',
          quote: 'Flawless 4:30 AM Muhurtham look and Kanchipuram saree box-pleating.',
        },
      ],
    },
    academyOverlap: {
      kicker: 'BE BLUSH ACADEMY',
      title: 'Launch Your Beauty Career',
      points: ['7-Day Self Grooming', '16-Day Pro Bridal Masterclass', '30-Day Master Bridal Diploma'],
      primaryCta: 'Explore Academy',
      secondaryCta: 'View Services',
    },
    spaces: {
      kicker: 'VISIT US',
      title: 'Welcome to BE BLUSH',
      cards: [
        {
          id: 'studio',
          title: 'Salon & Bridal Studio',
          address: 'S.K. Road, Krishnapuram, Ambur',
          subline: 'Open daily 9:00 AM – 9:00 PM',
          image: HOME_IMAGES.hydraSpa,
          imageAlt: 'BE BLUSH Salon Studio',
          primaryLabel: 'Services',
          primaryRoute: 'services',
          secondaryLabel: 'Book Now',
          secondaryAction: 'booking',
        },
      ],
    },
    journal: {
      kicker: 'CARE GUIDES',
      title: 'Beauty Journal',
      readMore: 'Read Guide',
      closeLabel: 'Close',
      bookRitualLabel: 'Book This Ritual',
      articles: [],
    },
    vipBanner: {
      kicker: 'EXCLUSIVE OFFERS',
      title: 'Stay Glowing With BE BLUSH',
      subtitle: 'Receive seasonal bridal and facial offers.',
      placeholder: 'WhatsApp number or email',
      cta: 'Join Glow List',
      privacyNote: 'No spam. Ambur studio updates only.',
      errorInvalid: 'Please enter a valid phone number or email.',
      successTitle: 'Welcome to BE BLUSH',
      successBody: 'We will keep you updated with seasonal offers.',
      whatsappCta: 'Message on WhatsApp',
    },
    instagram: {
      kicker: 'FOLLOW US',
      handle: '@beblush_ambur',
      viewGallery: 'View Gallery',
      tiles: [],
    },
  },
  ta: {
    hero: {
      kicker: 'BE BLUSH அழகு நிலையம் & அகாடமி · கிருஷ்ணாபுரம், ஆம்பூர்',
      headlineLine1: 'காலம் கடந்த பேரழகு,',
      headlineLine2: 'உங்களுக்கென நுட்பமாக',
      subtitle:
        'ஆம்பூரில் தென்னிந்திய முகூர்த்த மணப்பெண் ஒப்பனை, கொரியன் கிளாஸ்-ஸ்கின் ஃபேஷியல் மற்றும் அழகுக்கலை பயிற்சி.',
      primaryCta: 'நேரடி முன்பதிவு',
      secondaryCta: '115+ சேவைகள்',
      scrollLabel: 'கீழே செல்க',
    },
    aboutSplit: {
      kicker: 'மனம், உடல் & பொலிவு',
      title: 'ஒவ்வொரு பெண்ணும் தனித்துவமாக உணரும் ஆடம்பர சலூன் & அகாடமி',
      body: 'ஆம்பூரில் தனிப்பட்ட மணப்பெண் அறைகள் மற்றும் தரமான அழகு சேவைகள்.',
      cta: 'மேலும் அறிய',
    },
    rituals: {
      kicker: 'உங்களை அழகுபடுத்துங்கள்',
      title: 'உங்கள் அழகின் அமைதிச் சோலை',
      subtitle: 'ஆம்பூர் விழாக்களுக்கும் தினசரி பராமரிப்புக்கும்.',
      items: [
        { id: 'facials', title: 'ஃபேஷியல்', subtitle: 'கொரியன் & ஹைட்ரா', targetRoute: 'services' },
        { id: 'waxing', title: 'வாக்சிங்', subtitle: 'சுத்தமான பராமரிப்பு', targetRoute: 'services' },
        { id: 'bridal', title: 'மணப்பெண்', subtitle: 'HD & ஏர்பிரஷ்', targetRoute: 'bridal' },
        { id: 'hair', title: 'கூந்தல்', subtitle: 'கெராட்டின் & ஸ்பா', targetRoute: 'services' },
      ],
    },
    accordionSplit: {
      kicker: 'இயற்கையான அழகு',
      title: 'BE BLUSH உடன் ஒளிரும் தோற்றம்',
      items: [
        {
          id: 'artists',
          title: 'சான்றிதழ் பெற்ற நிபுணர்கள்',
          body: 'தமிழ்நாட்டு சரும நிறத்திற்கு ஏற்ற நீடித்து நிலைக்கும் மணப்பெண் ஒப்பனை.',
        },
      ],
    },
    workingHours: {
      kicker: 'வேலை நேரம்',
      title: 'ஸ்டுடியோ நேரம்',
      body: 'எஸ்.கே. ரோடு, கிருஷ்ணாபுரம், ஆம்பூர்.',
      bookHint: 'நேரடி முன்பதிவு',
      rows: [
        { day: 'திங்கள் – ஞாயிறு', hours: 'காலை 9:00 – இரவு 9:00' },
        { day: 'மணப்பெண் முகூர்த்தம்', hours: 'அதிகாலை 4:00 முதல்' },
      ],
    },
    menuLedger: {
      kicker: 'அழகில் கவனம்',
      title: 'சேவைப் பட்டியல்',
      subtitle: 'வெளிப்படையான கட்டணப் பட்டியல்.',
      bookItemLabel: 'முன்பதிவு',
      cta: '115+ கட்டணங்களைப் பார்க்க',
      leftColumn: [
        { id: 'eyebrow', name: 'புருவம் த்ரெட்டிங்', duration: '15 நிமிடம்', price: '₹50', bookingServiceId: 'th-eyebrow' },
      ],
      rightColumn: [
        { id: 'korean', name: 'கொரியன் கிளாஸ் ஃபேஷியல்', duration: '75 நிமிடம்', price: '₹3,000', bookingServiceId: 'sk-korean-glass' },
      ],
    },
    peacefulSplit: {
      kicker: 'தனிப்பட்ட ஸ்டுடியோ',
      title: 'ஆம்பூர் கிருஷ்ணாபுரத்தில் அமைதியான அழகு நிலையம்',
      body: 'சுத்தமான கருவிகள் மற்றும் தரமான சர்வதேச அழகு சாதனங்கள்.',
      cta: 'முன்பதிவு செய்',
    },
    seals: [
      { top: 'ஆம்பூர்', main: 'மணப்பெண்', bottom: 'முகூர்த்தம்' },
      { top: 'கொரியன்', main: 'ஹைட்ரா', bottom: 'கிளாஸ் ஸ்கின்' },
      { top: 'பட்டு', main: 'புடவை', bottom: 'மடிப்பு' },
      { top: 'ப்ரோ', main: 'கெராட்டின்', bottom: 'கூந்தல்' },
      { top: 'சான்றிதழ்', main: 'அகாடமி', bottom: 'டிப்ளமோ' },
    ],
    collage: {
      kicker: 'படத்தொகுப்பு',
      title: 'உங்கள் அழகைப் புதுப்பிக்கவும்',
      cta: 'படத்தொகுப்பைப் பார்',
      captions: [
        'முகூர்த்த ஒப்பனை',
        'காஞ்சிபுரம் பட்டு & நகை',
        'கொரியன் ஹைட்ரா',
        'வரவேற்பு ஏர்பிரஷ்',
        'மலர் சிகை அலங்காரம்',
        'அழகுக்கலை அகாடமி',
      ],
    },
    offerBanner: {
      kicker: 'திருமண காலம் · ஆம்பூர்',
      title: 'மணப்பெண் கிளோ காம்போக்கள்',
      highlight: '₹1,750 முதல்',
      subtitle: 'முன்பணம் ₹0 உடன் ஆன்லைன் முன்பதிவு.',
      cta: 'நேரம் முன்பதிவு செய்',
    },
    reviews: {
      kicker: 'கருத்துகள்',
      title: 'பாராட்டுகள் & விமர்சனங்கள்',
      items: [
        {
          id: 'priya',
          name: 'பிரியா எஸ்.',
          service: 'HD மணப்பெண் ஒப்பனை',
          location: 'ஆம்பூர்',
          quote: 'அதிகாலை முகூர்த்த மேக்கப் நாள் முழுவதும் புத்துணர்ச்சியுடன் இருந்தது.',
        },
      ],
    },
    academyOverlap: {
      kicker: 'BE BLUSH அகாடமி',
      title: 'அழகுக்கலை வாழ்க்கையைத் தொடங்குங்கள்',
      points: ['7 நாள் சுய அழகு', '16 நாள் ப்ரோ பிரைடல்', '30 நாள் மாஸ்டர் டிப்ளமோ'],
      primaryCta: 'அகாடமியைப் பார்க்க',
      secondaryCta: 'சேவைகள்',
    },
    spaces: {
      kicker: 'ஸ்டுடியோ',
      title: 'BE BLUSH-க்கு வரவேற்கிறோம்',
      cards: [
        {
          id: 'studio',
          title: 'சலூன் & மணப்பெண் ஸ்டுடியோ',
          address: 'எஸ்.கே. ரோடு, கிருஷ்ணாபுரம், ஆம்பூர்',
          subline: 'தினமும் காலை 9:00 – இரவு 9:00',
          image: HOME_IMAGES.hydraSpa,
          imageAlt: 'BE BLUSH ஸ்டுடியோ',
          primaryLabel: 'சேவைகள்',
          primaryRoute: 'services',
          secondaryLabel: 'முன்பதிவு',
          secondaryAction: 'booking',
        },
      ],
    },
    journal: {
      kicker: 'வழிகாட்டிகள்',
      title: 'அழகுக் குறிப்புகள்',
      readMore: 'படிக்க',
      closeLabel: 'மூடு',
      bookRitualLabel: 'முன்பதிவு செய்',
      articles: [],
    },
    vipBanner: {
      kicker: 'சிறப்பு சலுகைகள்',
      title: 'BE BLUSH உடன் இணைந்திருங்கள்',
      subtitle: 'பருவகால சலுகைகளைப் பெறுங்கள்.',
      placeholder: 'வாட்ஸ்அப் எண் அல்லது மின்னஞ்சல்',
      cta: 'இணைந்திடுங்கள்',
      privacyNote: 'ஆம்பூர் ஸ்டுடியோ தகவல்கள் மட்டும்.',
      errorInvalid: 'சரியான எண் அல்லது மின்னஞ்சலை உள்ளிடவும்.',
      successTitle: 'நன்றி',
      successBody: 'சிறப்பு சலுகைகளைப் பகிர்வோம்.',
      whatsappCta: 'வாட்ஸ்அப்பில் செய்தி',
    },
    instagram: {
      kicker: 'பின்தொடரவும்',
      handle: '@beblush_ambur',
      viewGallery: 'படத்தொகுப்பு',
      tiles: [],
    },
  },
};
