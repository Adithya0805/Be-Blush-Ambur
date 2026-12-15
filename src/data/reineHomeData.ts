import type { AppRoute } from './blushData';
import type { PortalLanguage } from '../onboarding/types';
import heroBackdropImg from '../assets/images/hero_bridal_portrait_1796104924796.jpg';
import bridalGoldImg from '../assets/images/bridal_gold_silk_saree_1796104924799.jpg';
import hydraSpaImg from '../assets/images/korean_hydrafacial_spa_1796104926601.jpg';
import floralBunImg from '../assets/images/reception_floral_bun_1796104927102.jpg';
import pastelBridalImg from '../assets/images/bridal_pastel_christian_1796104925420.jpg';
import academyStudioImg from '../assets/images/academy_bridal_mentorship_1796104926756.jpg';
import heroGirlDesktopImg from '../assets/images/hero_full_desktop_1797322381907.jpg';
import heroGirlMobileImg from '../assets/images/hero_full_mobile_1797322383329.jpg';

export interface HomeDottedMenuItem {
  id: string;
  name: string;
  price: string;
  duration: string;
  bookingServiceId: string;
}

export interface HomeAccordionItem {
  id: string;
  title: string;
  body: string;
}

export interface HomeReviewItem {
  id: string;
  quote: string;
  name: string;
  location: string;
  service: string;
  dateLabel: string;
}

export interface HomeJournalArticle {
  id: string;
  category: string;
  dateLabel: string;
  title: string;
  excerpt: string;
  image: string;
  imageAlt: string;
  bookingServiceId: string;
  takeaways: string[];
  bodyParagraphs: string[];
}

export interface HomeRitualPillar {
  id: 'facials' | 'waxing' | 'bridal' | 'hair';
  title: string;
  subtitle: string;
  targetRoute: AppRoute;
}

export interface HomeSpaceCard {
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
    items: HomeAccordionItem[];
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
    leftColumn: HomeDottedMenuItem[];
    rightColumn: HomeDottedMenuItem[];
    cta: string;
    bookItemLabel: string;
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
    captions: string[];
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
    items: HomeReviewItem[];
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
    cards: HomeSpaceCard[];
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
    successTitle: string;
    successBody: string;
    whatsappCta: string;
    errorInvalid: string;
  };
  instagram: {
    kicker: string;
    handle: string;
    viewGallery: string;
    tiles: Array<{
      id: string;
      image: string;
      alt: string;
      label: string;
      isReel?: boolean;
    }>;
  };
}

export const HOME_IMAGES = {
  heroBackdrop: heroBackdropImg,
  heroGirlDesktop: heroGirlDesktopImg,
  heroGirlMobile: heroGirlMobileImg,
  bridalGold: bridalGoldImg,
  hydraSpa: hydraSpaImg,
  floralBun: floralBunImg,
  pastelBridal: pastelBridalImg,
  academyStudio: academyStudioImg,
} as const;

export const REINE_HOME_COPY: Record<PortalLanguage, ReineHomeCopy> = {
  en: {
    hero: {
      kicker: 'BE BLUSH BEAUTY SALON & ACADEMY · KRISHNAPURAM, AMBUR',
      headlineLine1: 'Timeless Radiance,',
      headlineLine2: 'Crafted For You',
      subtitle:
        'South Indian bridal artistry, Korean glass-skin facials, Keratin hair care, and practical beauty academy training in the heart of Ambur.',
      primaryCta: 'Online Booking',
      secondaryCta: 'Explore 115+ Services',
      scrollLabel: 'Scroll to explore',
    },
    aboutSplit: {
      kicker: 'Mind, Body & Radiance',
      title: 'Luxury salon in Ambur where every woman feels unhurried and radiant',
      body: 'At BE BLUSH on S.K. Road, Krishnapuram, every visit blends calm hospitality with proven beauty craftsmanship. From early-morning Tamil Muhurtham bridal styling and Kanchipuram saree pre-pleating to gentle monthly clean-ups and HydraFacial rituals, we honour South Indian skin tones and comfort first.',
      cta: 'Discover More',
    },
    rituals: {
      kicker: 'Indulge Yourself',
      title: 'Your Sanctuary of Beauty',
      subtitle:
        'Transparent Ambur rate card across everyday self-care, clinical skin therapy, and signature bridal makeovers.',
      items: [
        {
          id: 'facials',
          title: 'Facials & Hydra',
          subtitle: 'Korean Glass, Gold & De-Tan',
          targetRoute: 'services',
        },
        {
          id: 'waxing',
          title: 'Waxing & Threading',
          subtitle: 'Hot, Flavour & Gentle Roll-On',
          targetRoute: 'services',
        },
        {
          id: 'bridal',
          title: 'Bridal Make-Up',
          subtitle: 'HD, Dewy & Airbrush Artistry',
          targetRoute: 'bridal',
        },
        {
          id: 'hair',
          title: 'Hair & Nails',
          subtitle: 'Keratin, Spa, Cuts & Extensions',
          targetRoute: 'services',
        },
      ],
    },
    accordionSplit: {
      kicker: 'Naturally You',
      title: 'Look effortlessly luminous with BE BLUSH',
      items: [
        {
          id: 'artists',
          title: 'Certified South Indian Bridal & Skin Artists',
          body: 'Our stylists specialise in Indian and Tamil Nadu skin undertones, sweat-resistant Muhurtham bases, box-folded Kanchipuram silk saree draping, and authentic temple jewellery setting.',
        },
        {
          id: 'products',
          title: 'Dermatologist-Tested Salon & Bridal Cosmetics',
          body: 'We work strictly with original, skin-safe HD and Airbrush formulations alongside gentle Korean hydration serums and sterilised studio tools for zero irritation.',
        },
        {
          id: 'booking',
          title: 'Smart Live Slot & Consecutive Multi-Hour Booking',
          body: 'Select multiple services from our 115+ menu and our live booking system automatically reserves consecutive back-to-back hours with 15-minute grace protection—zero waiting time.',
        },
      ],
    },
    workingHours: {
      kicker: 'Time Schedule',
      title: 'Working Hours',
      body: 'Open all seven days at S.K. Road, Krishnapuram, Ambur. Walk-ins are warmly welcomed for regular grooming, while early-morning Muhurtham bridal slots open from 4:00 AM by prior reservation.',
      bookHint: 'Reserve a Live Slot',
      rows: [
        { day: 'Mon – Fri', hours: '9:00 AM – 9:00 PM' },
        { day: 'Saturday', hours: '9:00 AM – 9:00 PM' },
        { day: 'Sunday', hours: '9:00 AM – 9:00 PM' },
        { day: 'Bridal Muhurtham', hours: 'From 4:00 AM (By Booking)' },
      ],
    },
    menuLedger: {
      kicker: 'Focus on Beauty',
      title: 'Our Service Menu',
      subtitle:
        'A curated preview of our most booked Ambur salon rituals. Open our interactive booklet for all 115+ services and custom combos.',
      leftColumn: [
        {
          id: 'eyebrow',
          name: 'Eyebrow Threading',
          price: '₹50',
          duration: 'Service length 15 mins',
          bookingServiceId: 'hydrafacial',
        },
        {
          id: 'detan',
          name: 'Face & Neck De-Tan',
          price: '₹350',
          duration: 'Service length 30 mins',
          bookingServiceId: 'hydrafacial',
        },
        {
          id: 'gold-facial',
          name: 'Gold Facial Glow Ritual',
          price: '₹1,200',
          duration: 'Service length 60 mins',
          bookingServiceId: 'hydrafacial',
        },
        {
          id: 'korean-glass',
          name: 'Korean Glass Facial',
          price: '₹3,000',
          duration: 'Service length 75 mins',
          bookingServiceId: 'hydrafacial',
        },
        {
          id: 'hydra-facial',
          name: 'Signature Hydra Facial',
          price: '₹4,000',
          duration: 'Service length 75 – 90 mins',
          bookingServiceId: 'hydrafacial',
        },
        {
          id: 'keratin',
          name: 'Keratin Smoothing (Shoulder)',
          price: '₹4,300',
          duration: 'Service length 2 – 2.5 hrs',
          bookingServiceId: 'keratin',
        },
      ],
      rightColumn: [
        {
          id: 'saree-drape',
          name: 'Silk Saree Draping',
          price: '₹500',
          duration: 'Service length 30 mins',
          bookingServiceId: 'hd-bridal',
        },
        {
          id: 'saree-prepleat',
          name: 'Saree Pre-Pleating & Ironing',
          price: '₹600',
          duration: 'Service length 45 mins',
          bookingServiceId: 'hd-bridal',
        },
        {
          id: 'pedicure',
          name: 'Classic Pedicure Care',
          price: '₹700',
          duration: 'Service length 45 mins',
          bookingServiceId: 'hydrafacial',
        },
        {
          id: 'hair-spa',
          name: 'Nourishing Hair Spa',
          price: '₹850',
          duration: 'Service length 60 mins',
          bookingServiceId: 'keratin',
        },
        {
          id: 'hd-bridal',
          name: 'HD Bridal Makeup',
          price: '₹10,000',
          duration: 'Service length 3 hrs',
          bookingServiceId: 'hd-bridal',
        },
        {
          id: 'airbrush-bridal',
          name: 'Airbrush Bridal Makeup',
          price: '₹30,000',
          duration: 'Service length 3.5 hrs',
          bookingServiceId: 'hd-bridal',
        },
      ],
      cta: 'View All 115+ Prices',
      bookItemLabel: 'Book',
    },
    peacefulSplit: {
      kicker: 'Come, Relax and Enjoy',
      title: 'A private studio where you feel completely peaceful',
      body: 'Designed exclusively for women’s comfort in Krishnapuram, Ambur—with private bridal dressing space, soothing facial suites, hygienic sanitised tools, and gentle therapists who never rush your ritual.',
      cta: 'Book an Appointment',
    },
    seals: [
      { top: 'SOUTH INDIAN', main: 'Muhurtham', bottom: 'BRIDAL ATELIER' },
      { top: 'KRISHNAPURAM', main: 'Be Blush', bottom: 'LUXURY SALON' },
      { top: 'PRACTICAL', main: 'Academy', bottom: 'DIPLOMA STUDIO' },
      { top: 'CLINICAL', main: 'Korean Glow', bottom: 'HYDRA THERAPY' },
      { top: 'TAMIL NADU', main: 'Ambur', bottom: 'S.K. ROAD · 635802' },
    ],
    collage: {
      kicker: 'Be Even More Radiant',
      title: 'Redefine Your Beauty',
      cta: 'Visit Our Gallery',
      captions: [
        'Muhurtham Temple Bridal',
        'Kanchipuram Gold Silk Look',
        'Korean HydraFacial Suite',
        'Pastel Reception Elegance',
        'Fresh Jasmine Bridal Bun',
        'BE BLUSH Academy Studio',
      ],
    },
    offerBanner: {
      kicker: 'This Wedding & Festive Season · Ambur',
      title: 'Bridal & Pre-Bridal Glow',
      highlight: 'Custom Combos From ₹750',
      subtitle:
        'Bundle Threading, Face De-Tan, Hair Spa, or full 6-week Muhurtham skin & bridal packages with dedicated consecutive studio slots.',
      cta: 'Book an Appointment',
    },
    reviews: {
      kicker: 'Testimonials',
      title: 'Comments & Reviews',
      items: [
        {
          id: 'r1',
          quote:
            'My 5:00 AM Muhurtham HD makeup stayed fresh and skin-like till evening without turning grey. The Kanchipuram saree box-pleating felt feather-light all day.',
          name: 'Priya S.',
          location: 'Ambur, Tamil Nadu',
          service: 'HD Bridal Makeup & Draping',
          dateLabel: 'Bridal Client',
        },
        {
          id: 'r2',
          quote:
            'I booked the Korean Glass Facial and Face De-Tan before my sister’s reception. Very clean private suite, gentle staff, and transparent prices with zero hidden add-ons.',
          name: 'Kavitha R.',
          location: 'Vaniyambadi',
          service: 'Korean Glass Facial',
          dateLabel: 'Skin Care Guest',
        },
        {
          id: 'r3',
          quote:
            'Completed the 30-Day Master Bridal Artistry diploma at BE BLUSH Academy. Direct hands-on draping, flower jada practice, and kit guidance helped me take my own bookings.',
          name: 'Divya M.',
          location: 'Vellore District',
          service: 'Master Bridal Diploma',
          dateLabel: 'Academy Graduate',
        },
        {
          id: 'r4',
          quote:
            'Shoulder-length Keratin treatment completely tamed my frizz in Tamil Nadu humidity. My hair still feels silky after weeks and the stylist explained home aftercare clearly.',
          name: 'Nandhini K.',
          location: 'Krishnapuram, Ambur',
          service: 'Keratin Hair Treatment',
          dateLabel: 'Hair Care Client',
        },
        {
          id: 'r5',
          quote:
            'Loved how easy it was to pick Eyebrow Threading, Underarms Roll-On Wax, and Spa Pedicure online—the slot automatically booked consecutive time with no waiting.',
          name: 'Aishwarya V.',
          location: 'Pernambut',
          service: 'Everyday Grooming Combo',
          dateLabel: 'Regular Guest',
        },
        {
          id: 'r6',
          quote:
            'Soft pastel reception glow and fresh floral bun held perfectly through humid outdoor photos. Calm studio team that truly listens to what the bride wants.',
          name: 'Shruthi P.',
          location: 'Tirupattur',
          service: 'Reception Dewy Finish',
          dateLabel: 'Bridal Client',
        },
      ],
    },
    academyOverlap: {
      kicker: 'You Are Beautiful',
      title: 'Unleash your craft & confidence with BE BLUSH',
      points: [
        'Hands-on live studio practice in Bridal Makeup, Kanchipuram Saree Draping, Cosmetology & Hair Architecture right in Ambur.',
        'Small personal batches, vanity product guidance, and completion certification built for aspiring women beauty entrepreneurs across Vellore & Tirupattur.',
      ],
      primaryCta: 'Explore Academy',
      secondaryCta: 'Salon Menu',
    },
    spaces: {
      kicker: 'Our Destinations',
      title: 'Welcome to BE BLUSH',
      cards: [
        {
          id: 'salon-wing',
          title: 'BE BLUSH Salon & Bridal Studio',
          address: 'S.K. Road, Krishnapuram, Ambur 635802',
          subline: '115+ Hair, Skin, Nail & South Indian Bridal Rituals · Open 9 AM – 9 PM',
          image: HOME_IMAGES.hydraSpa,
          imageAlt: 'BE BLUSH Luxury Salon & Bridal Studio in Krishnapuram, Ambur',
          primaryLabel: 'Explore Services',
          primaryRoute: 'services',
          secondaryLabel: 'Book Live Slot',
          secondaryAction: 'booking',
        },
        {
          id: 'academy-wing',
          title: 'BE BLUSH Pro Beauty Academy',
          address: 'Krishnapuram, Ambur · Tirupattur District',
          subline: '7-Day, 16-Day & 30-Day Practical Bridal, Hair & Cosmetology Courses',
          image: HOME_IMAGES.academyStudio,
          imageAlt: 'BE BLUSH Pro Beauty Academy practical training mirrors in Ambur',
          primaryLabel: 'View Courses',
          primaryRoute: 'academy',
          secondaryLabel: 'Enquire Now',
          secondaryAction: 'contact',
        },
      ],
    },
    journal: {
      kicker: 'Beauty Journal',
      title: 'Bridal & Skin Care Guides',
      readMore: 'Read Guide',
      closeLabel: 'Close Guide',
      bookRitualLabel: 'Book This Ritual',
      articles: [
        {
          id: 'pre-bridal-timeline',
          category: 'Bridal Prep · Tamil Nadu',
          dateLabel: '6-Week Plan',
          title: 'Pre-Bridal HydraFacial & Glow Timeline for Muhurtham Brides',
          excerpt:
            'How to space De-Tan, Korean Glass Facial, and final brow grooming before your wedding week so skin looks naturally lit without sensitivity.',
          image: HOME_IMAGES.hydraSpa,
          imageAlt: 'Pre-bridal facial care session at BE BLUSH Ambur',
          bookingServiceId: 'hydrafacial',
          takeaways: [
            'Weeks 6–4: First HydraFacial + Face & Full-Arms De-Tan to even out sun tan.',
            'Weeks 3–2: Hair Spa or Keratin smoothing + trial saree pre-pleating check.',
            '3–4 Days Before: Final Korean Glass hydration glow, waxing, manicure & pedicure.',
          ],
          bodyParagraphs: [
            'South Indian weddings often span haldi, nalangu, early-morning Muhurtham, and evening reception under warm stage lights. Trying harsh peels in the final 48 hours can irritate skin—instead, layered hydration over 4 to 6 weeks creates a glass-smooth canvas.',
            'At BE BLUSH Krishnapuram, we pair gentle pore detoxification with barrier-calming hydration masks so your HD or Airbrush bridal foundation melts seamlessly into skin rather than sitting on dry patches.',
          ],
        },
        {
          id: 'kanchipuram-draping',
          category: 'Silk & Jewellery · Guide',
          dateLabel: 'Bridal Styling',
          title: 'Why Saree Pre-Pleating & Temple Jewellery Placement Matter',
          excerpt:
            'Discover how neat box-folded pleats and balanced oddiyanam pinning keep heavy Kanchipuram silk comfortable through long rituals.',
          image: HOME_IMAGES.bridalGold,
          imageAlt: 'South Indian bride in neatly pre-pleated Kanchipuram gold silk saree',
          bookingServiceId: 'hd-bridal',
          takeaways: [
            'Drop off your Kanchipuram saree 2 days early for steam-pressed box pre-pleating (₹600).',
            'Shoulder pallu width is measured to frame your temple kasumala & haram cleanly.',
            'Concealed safety pinning prevents shoulder slip during sitting and standing rituals.',
          ],
          bodyParagraphs: [
            'A rich Kanchipuram silk saree carries zari weight that can feel bulky if pleated hastily on the wedding morning. Pre-pleating and steam box-folding in advance shaves 25 calm minutes off your Muhurtham dressing window.',
            'Our artists also align your blouse neckline, oddiyanam waist belt, and floral jada height together so every photograph looks balanced from front and back.',
          ],
        },
        {
          id: 'humidity-makeup',
          category: 'Skin & Climate · Ambur',
          dateLabel: 'Artistry Tip',
          title: 'HD vs Airbrush Makeup in Tamil Nadu Humidity: Which Suits You?',
          excerpt:
            'Choosing the right sweat-resistant complexion finish for warm daytime Muhurthams and flash-heavy evening receptions.',
          image: HOME_IMAGES.pastelBridal,
          imageAlt: 'Luminous sweat-resistant bridal complexion finish',
          bookingServiceId: 'hd-bridal',
          takeaways: [
            'HD Bridal Makeup (₹10,000): Natural skin-like radiance ideal for normal to dry skin.',
            'Dewy / Signature Finish (₹18,000–₹25,000): Soft luminous sheen for evening photography.',
            'Airbrush Bridal (₹30,000): Feather-light mist finish with superior heat & humidity hold.',
          ],
          bodyParagraphs: [
            'In Vellore and Tirupattur district weather, skin preparation matters as much as foundation choice. We balance oil-control primers along the T-zone with undertone-accurate colour correction so makeup never oxidises or looks ashy.',
            'Book a short bridal consultation at our S.K. Road studio and we will recommend the exact finish suited to your skin type, venue lighting, and saree palette.',
          ],
        },
      ],
    },
    vipBanner: {
      kicker: 'Exclusive Ambur Offers',
      title: 'Stay Glowing With BE BLUSH',
      subtitle:
        'Receive festive combo alerts, seasonal bridal slot openings, and new academy batch dates directly on WhatsApp or email.',
      placeholder: 'Enter WhatsApp number or email',
      cta: 'Join Glow List',
      privacyNote: 'Zero spam · Only BE BLUSH seasonal offers & bridal announcements.',
      successTitle: 'You are on the BE BLUSH Glow List!',
      successBody: 'Thank you. We will share festive Ambur combos and priority bridal dates with you.',
      whatsappCta: 'Say Hi on WhatsApp',
      errorInvalid: 'Please enter a valid 10-digit WhatsApp number or email address.',
    },
    instagram: {
      kicker: 'Follow Our Studio',
      handle: '@beblush_ambur',
      viewGallery: 'Open Full Lookbook',
      tiles: [
        {
          id: 'ig-1',
          image: HOME_IMAGES.heroBackdrop,
          alt: 'Muhurtham South Indian bridal look with jasmine jada',
          label: 'Muhurtham Glow',
          isReel: true,
        },
        {
          id: 'ig-2',
          image: HOME_IMAGES.hydraSpa,
          alt: 'Korean HydraFacial soothing studio session',
          label: 'HydraFacial Suite',
        },
        {
          id: 'ig-3',
          image: HOME_IMAGES.bridalGold,
          alt: 'Traditional Kanchipuram gold silk saree bridal finish',
          label: 'Silk Saree Draping',
        },
        {
          id: 'ig-4',
          image: HOME_IMAGES.floralBun,
          alt: 'Fresh pastel floral reception hair bun',
          label: 'Floral Hair Art',
          isReel: true,
        },
        {
          id: 'ig-5',
          image: HOME_IMAGES.pastelBridal,
          alt: 'Contemporary pastel reception makeover',
          label: 'Reception Dewy Look',
        },
        {
          id: 'ig-6',
          image: HOME_IMAGES.academyStudio,
          alt: 'BE BLUSH Beauty Academy mentorship session in Ambur',
          label: 'Academy Batches',
        },
      ],
    },
  },
  ta: {
    hero: {
      kicker: 'BE BLUSH அழகு நிலையம் & அகாடமி · கிருஷ்ணாபுரம், ஆம்பூர்',
      headlineLine1: 'காலம் கடந்த அழகு,',
      headlineLine2: 'உங்களுக்காகவே வடிவமைக்கப்பட்டது',
      subtitle:
        'தென்னிந்திய மணப்பெண் ஒப்பனை, கொரியன் கிளாஸ் ஃபேஷியல், கெராட்டின் முடி பராமரிப்பு மற்றும் நேரடி அழகுக்கலை அகாடமி பயிற்சி — ஆம்பூரின் நம்பிக்கைக்குரிய ஸ்டுடியோ.',
      primaryCta: 'நேரடி முன்பதிவு',
      secondaryCta: '115+ சேவைகள் காண்க',
      scrollLabel: 'கீழே பார்க்கவும்',
    },
    aboutSplit: {
      kicker: 'அமைதி, அழகு & பொலிவு',
      title: 'ஆம்பூரில் ஒவ்வொரு பெண்ணும் தனித்துவமாக உணரும் ஆடம்பர அழகு நிலையம்',
      body: 'கிருஷ்ணாபுரம் எஸ்.கே. ரோட்டில் உள்ள BE BLUSH ஸ்டுடியோவில் சுகாதாரமான பராமரிப்பும் அனுபவமிக்க அழகுக் கலையும் இணைகின்றன. அதிகாலை முகூர்த்த மணப்பெண் ஒப்பனை, காஞ்சிபுரம் பட்டுப் புடவை மடிப்பு முதல் மாதாந்திர ஹைட்ரா ஃபேஷியல் வரை உங்கள் சருமத்திற்கு ஏற்ற பாதுகாப்பான சேவைகளை வழங்குகிறோம்.',
      cta: 'மேலும் அறிய',
    },
    rituals: {
      kicker: 'உங்களை அழகுபடுத்துங்கள்',
      title: 'உங்கள் பிரத்யேக அழகுச் சரணாலயம்',
      subtitle:
        'தினசரி பராமரிப்பு, சரும சிகிச்சை மற்றும் மணப்பெண் ஒப்பனைக்கான வெளிப்படையான ஆம்பூர் கட்டணப் பட்டியல்.',
      items: [
        {
          id: 'facials',
          title: 'ஃபேஷியல் & ஹைட்ரா',
          subtitle: 'கொரியன் கிளாஸ், கோல்ட் & டி-டான்',
          targetRoute: 'services',
        },
        {
          id: 'waxing',
          title: 'வேக்ஸிங் & த்ரெட்டிங்',
          subtitle: 'ஹாட், ஃப்ளேவர் & ரோல்-ஆன் வேக்ஸ்',
          targetRoute: 'services',
        },
        {
          id: 'bridal',
          title: 'மணப்பெண் ஒப்பனை',
          subtitle: 'HD, டியூவி & ஏர்பிரஷ் கலை',
          targetRoute: 'bridal',
        },
        {
          id: 'hair',
          title: 'முடி & நெயில் கலை',
          subtitle: 'கெராட்டின், ஹேர் ஸ்பா & நெயில் ஆர்ட்',
          targetRoute: 'services',
        },
      ],
    },
    accordionSplit: {
      kicker: 'இயற்கையான பொலிவு',
      title: 'BE BLUSH உடன் இயல்பான பேரழகு',
      items: [
        {
          id: 'artists',
          title: 'பயிற்சி பெற்ற தென்னிந்திய மணப்பெண் & சரும நிபுணர்கள்',
          body: 'தமிழ்நாட்டு சரும நிறங்களுக்கு ஏற்ற வியர்வை தாங்கும் முகூர்த்த ஒப்பனை, நேர்த்தியான காஞ்சிபுரம் பட்டுப் புடவை கட்டுதல் மற்றும் பாரம்பரிய நகை அலங்காரத்தில் நிபுணத்துவம் பெற்றவர்கள்.',
        },
        {
          id: 'products',
          title: 'சருமத்திற்கு பாதுகாப்பான உயர்தர தயாரிப்புகள்',
          body: 'அசல் சர்வதேச HD & Airbrush ஒப்பனைப் பொருட்கள், மென்மையான கொரியன் சரும சீரம்கள் மற்றும் கிருமி நீக்கம் செய்யப்பட்ட கருவிகள் மட்டுமே பயன்படுத்தப்படுகின்றன.',
        },
        {
          id: 'booking',
          title: 'நேரடி ஸ்லாட் & தொடர் மணிநேர முன்பதிவு',
          body: '115+ சேவைகளில் நீங்கள் தேர்ந்தெடுக்கும் நேரத்திற்கு ஏற்ப 15 நிமிட சலுகையுடன் தொடர் ஸ்லாட்கள் தானாகவே முன்பதிவு செய்யப்படும் — காத்திருப்பு இன்றி சேவை பெறலாம்.',
        },
      ],
    },
    workingHours: {
      kicker: 'செயல்பாட்டு நேரம்',
      title: 'ஸ்டுடியோ நேர அட்டவணை',
      body: 'ஆம்பூர் கிருஷ்ணாபுரம் எஸ்.கே. ரோட்டில் வாரத்தின் 7 நாட்களும் திறந்திருக்கும். அதிகாலை முகூர்த்த மணப்பெண் ஒப்பனைக்கு முன்பதிவு மூலம் காலை 4:00 மணி முதல் சேவை உண்டு.',
      bookHint: 'இப்போதே ஸ்லாட் பதிவு செய்க',
      rows: [
        { day: 'திங்கள் – வெள்ளி', hours: '9:00 AM – 9:00 PM' },
        { day: 'சனிக்கிழமை', hours: '9:00 AM – 9:00 PM' },
        { day: 'ஞாயிற்றுக்கிழமை', hours: '9:00 AM – 9:00 PM' },
        { day: 'முகூர்த்த மணப்பெண்', hours: 'காலை 4:00 மணி முதல் (முன்பதிவு)' },
      ],
    },
    menuLedger: {
      kicker: 'அழகுப் பட்டியல்',
      title: 'முக்கிய சேவை கட்டணங்கள்',
      subtitle:
        'ஆம்பூர் வாடிக்கையாளர்கள் அதிகம் விரும்பும் சேவைகளின் சுருக்கம். 115+ முழு பட்டியலுக்கு எங்கள் சேவை கையேட்டைப் பார்க்கவும்.',
      leftColumn: [
        {
          id: 'eyebrow',
          name: 'புருவம் த்ரெட்டிங் (Eyebrow)',
          price: '₹50',
          duration: 'நேரம் 15 நிமிடங்கள்',
          bookingServiceId: 'hydrafacial',
        },
        {
          id: 'detan',
          name: 'முகம் & கழுத்து டி-டான்',
          price: '₹350',
          duration: 'நேரம் 30 நிமிடங்கள்',
          bookingServiceId: 'hydrafacial',
        },
        {
          id: 'gold-facial',
          name: 'கோல்ட் ஃபேஷியல் பொலிவு',
          price: '₹1,200',
          duration: 'நேரம் 60 நிமிடங்கள்',
          bookingServiceId: 'hydrafacial',
        },
        {
          id: 'korean-glass',
          name: 'கொரியன் கிளாஸ் ஃபேஷியல்',
          price: '₹3,000',
          duration: 'நேரம் 75 நிமிடங்கள்',
          bookingServiceId: 'hydrafacial',
        },
        {
          id: 'hydra-facial',
          name: 'ஹைட்ரா ஃபேஷியல் சிகிச்சை',
          price: '₹4,000',
          duration: 'நேரம் 75 – 90 நிமிடங்கள்',
          bookingServiceId: 'hydrafacial',
        },
        {
          id: 'keratin',
          name: 'கெராட்டின் முடி சிகிச்சை (தோள்பட்டை)',
          price: '₹4,300',
          duration: 'நேரம் 2 – 2.5 மணி',
          bookingServiceId: 'keratin',
        },
      ],
      rightColumn: [
        {
          id: 'saree-drape',
          name: 'பட்டுப் புடவை கட்டுதல்',
          price: '₹500',
          duration: 'நேரம் 30 நிமிடங்கள்',
          bookingServiceId: 'hd-bridal',
        },
        {
          id: 'saree-prepleat',
          name: 'புடவை ப்ரீ-ப்ளீட்டிங் & அயர்னிங்',
          price: '₹600',
          duration: 'நேரம் 45 நிமிடங்கள்',
          bookingServiceId: 'hd-bridal',
        },
        {
          id: 'pedicure',
          name: 'கிளாசிக் பெடிக்யூர் பராமரிப்பு',
          price: '₹700',
          duration: 'நேரம் 45 நிமிடங்கள்',
          bookingServiceId: 'hydrafacial',
        },
        {
          id: 'hair-spa',
          name: 'ஊட்டமளிக்கும் ஹேர் ஸ்பா',
          price: '₹850',
          duration: 'நேரம் 60 நிமிடங்கள்',
          bookingServiceId: 'keratin',
        },
        {
          id: 'hd-bridal',
          name: 'HD மணப்பெண் ஒப்பனை',
          price: '₹10,000',
          duration: 'நேரம் 3 மணி',
          bookingServiceId: 'hd-bridal',
        },
        {
          id: 'airbrush-bridal',
          name: 'ஏர்பிரஷ் மணப்பெண் ஒப்பனை',
          price: '₹30,000',
          duration: 'நேரம் 3.5 மணி',
          bookingServiceId: 'hd-bridal',
        },
      ],
      cta: '115+ முழு விலைப்பட்டியல் காண்க',
      bookItemLabel: 'பதிவு',
    },
    peacefulSplit: {
      kicker: 'அமைதியும் ஆறுதலும்',
      title: 'பெண்களுக்கான அமைதியான பிரத்யேக ஸ்டுடியோ',
      body: 'கிருஷ்ணாபுரம் ஆம்பூரில் பெண்களின் முழு வசதிக்காக வடிவமைக்கப்பட்டது — தனிப்பட்ட மணப்பெண் அறை, அமைதியான ஃபேஷியல் சூட் மற்றும் அவசரமில்லாத அன்பான கவனிப்பு.',
      cta: 'அப்பாயிண்ட்மெண்ட் பதிவு செய்க',
    },
    seals: [
      { top: 'தென்னிந்திய', main: 'முகூர்த்தம்', bottom: 'மணப்பெண் கலை' },
      { top: 'கிருஷ்ணாபுரம்', main: 'Be Blush', bottom: 'ஆடம்பர சலூன்' },
      { top: 'நேரடி பயிற்சி', main: 'அகாடமி', bottom: 'டிப்ளமோ ஸ்டுடியோ' },
      { top: 'சரும சிகிச்சை', main: 'கொரியன் கிளோ', bottom: 'ஹைட்ரா ஃபேஷியல்' },
      { top: 'தமிழ்நாடு', main: 'ஆம்பூர்', bottom: 'எஸ்.கே. ரோடு · 635802' },
    ],
    collage: {
      kicker: 'இன்னும் பேரழகாக',
      title: 'உங்கள் அழகைப் புதிதாக உணருங்கள்',
      cta: 'எங்கள் கேலரியை பார்க்கவும்',
      captions: [
        'முகூர்த்த மணப்பெண் அலங்காரம்',
        'காஞ்சிபுரம் தங்கப் பட்டு தோற்றம்',
        'கொரியன் ஹைட்ரா ஃபேஷியல் சூட்',
        'வரவேற்பு பாஸ்டல் ஒப்பனை',
        'மல்லிகை மலர் கொண்டை அலங்காரம்',
        'BE BLUSH அகாடமி பயிற்சி',
      ],
    },
    offerBanner: {
      kicker: 'திருமண & பண்டிகை கால சிறப்பு · ஆம்பூர்',
      title: 'மணப்பெண் & பண்டிகை பொலிவு',
      highlight: '₹750 முதல் சிறப்பு காம்போக்கள்',
      subtitle:
        'த்ரெட்டிங், டி-டான், ஹேர் ஸ்பா அல்லது முழு மணப்பெண் தொகுப்புகளைத் தொடர் ஸ்டுடியோ ஸ்லாட்களுடன் உடனே முன்பதிவு செய்யுங்கள்.',
      cta: 'இப்போதே முன்பதிவு செய்க',
    },
    reviews: {
      kicker: 'வாடிக்கையாளர் கருத்துகள்',
      title: 'நம்பிக்கையும் பாராட்டுகளும்',
      items: [
        {
          id: 'r1',
          quote:
            'அதிகாலை 5 மணி முகூர்த்த HD ஒப்பனை மாலை வரை இயற்கையாகவும் புத்துணர்ச்சியுடனும் இருந்தது. காஞ்சிபுரம் புடவை ப்ரீ-ப்ளீட்டிங் நாள் முழுவதும் மிகவும் வசதியாக இருந்தது.',
          name: 'பிரியா எஸ்.',
          location: 'ஆம்பூர், தமிழ்நாடு',
          service: 'HD மணப்பெண் ஒப்பனை',
          dateLabel: 'மணப்பெண் வாடிக்கையாளர்',
        },
        {
          id: 'r2',
          quote:
            'என் தங்கையின் வரவேற்புக்கு முன் கொரியன் கிளாஸ் ஃபேஷியல் மற்றும் டி-டான் செய்தேன். மிகவும் சுத்தமான அறை, கனிவான அணுகுமுறை, மறைமுக கட்டணம் எதுவும் இல்லை.',
          name: 'கவிதா ஆர்.',
          location: 'வாணியம்பாடி',
          service: 'கொரியன் கிளாஸ் ஃபேஷியல்',
          dateLabel: 'சரும பராமரிப்பு',
        },
        {
          id: 'r3',
          quote:
            'BE BLUSH அகாடமியில் 30 நாள் மாஸ்டர் பிரைடல் டிப்ளமோ முடித்தேன். நேரடி புடவை கட்டுதல் மற்றும் மேக்கப் பயிற்சி எனக்கு சொந்தமாக புக்கிங் எடுக்க நம்பிக்கை தந்தது.',
          name: 'திவ்யா எம்.',
          location: 'வேலூர் மாவட்டம்',
          service: 'மாஸ்டர் பிரைடல் டிப்ளமோ',
          dateLabel: 'அகாடமி மாணவி',
        },
        {
          id: 'r4',
          quote:
            'கெராட்டின் சிகிச்சை தமிழ்நாட்டு வெப்பத்திலும் என் முடியின் வறட்சியை முற்றிலும் நீக்கிவிட்டது. வாரங்கள் கடந்தும் மென்மையாகவே உள்ளது.',
          name: 'நந்தினி கே.',
          location: 'கிருஷ்ணாபுரம், ஆம்பூர்',
          service: 'கெராட்டின் சிகிச்சை',
          dateLabel: 'முடி பராமரிப்பு',
        },
        {
          id: 'r5',
          quote:
            'ஆன்லைனில் பல சேவைகளைத் தேர்ந்தெடுத்தவுடன் தேவையான தொடர் நேரத்தைத் தானாகவே பதிவு செய்தது மிகவும் வசதியாக இருந்தது. காத்திருக்கவே இல்லை.',
          name: 'ஐஸ்வர்யா வி.',
          location: 'பேர்ணாம்பட்டு',
          service: 'தினசரி அழகு காம்போ',
          dateLabel: 'வழக்கமான வாடிக்கையாளர்',
        },
        {
          id: 'r6',
          quote:
            'மாலை வரவேற்புக்கு டியூவி ஒப்பனையும் மலர் கொண்டையும் அழகாகப் பொருந்தின. மணப்பெண்ணின் விருப்பத்தைக் கேட்டு அமைதியாக அலங்காரம் செய்தனர்.',
          name: 'ஸ்ருதி பி.',
          location: 'திருப்பத்தூர்',
          service: 'வரவேற்பு டியூவி ஒப்பனை',
          dateLabel: 'மணப்பெண் வாடிக்கையாளர்',
        },
      ],
    },
    academyOverlap: {
      kicker: 'நீங்கள் அழகானவர்',
      title: 'BE BLUSH உடன் உங்கள் திறமையையும் தன்னம்பிக்கையையும் வளருங்கள்',
      points: [
        'ஆம்பூரிலேயே மணப்பெண் ஒப்பனை, காஞ்சிபுரம் புடவை கட்டுதல், சரும சிகிச்சை மற்றும் முடி அலங்காரத்தில் நேரடி ஸ்டுடியோ பயிற்சி.',
        'வேலூர் மற்றும் திருப்பத்தூர் மாவட்ட பெண்கள் சொந்தத் தொழில் தொடங்க வழிகாட்டும் சிறிய பேட்ச் மற்றும் சான்றிதழ் பயிற்சி.',
      ],
      primaryCta: 'அகாடமி விவரம்',
      secondaryCta: 'சலூன் பட்டியல்',
    },
    spaces: {
      kicker: 'எங்கள் சேவை மையங்கள்',
      title: 'BE BLUSH உங்களை வரவேற்கிறது',
      cards: [
        {
          id: 'salon-wing',
          title: 'BE BLUSH சலூன் & மணப்பெண் ஸ்டுடியோ',
          address: 'எஸ்.கே. ரோடு, கிருஷ்ணாபுரம், ஆம்பூர் 635802',
          subline: '115+ சருமம், முடி, நெயில் & மணப்பெண் சேவைகள் · காலை 9 – இரவு 9',
          image: HOME_IMAGES.hydraSpa,
          imageAlt: 'BE BLUSH சலூன் மற்றும் மணப்பெண் ஸ்டுடியோ, ஆம்பூர்',
          primaryLabel: 'சேவைகள் காண்க',
          primaryRoute: 'services',
          secondaryLabel: 'நேரடி முன்பதிவு',
          secondaryAction: 'booking',
        },
        {
          id: 'academy-wing',
          title: 'BE BLUSH அழகுக்கலை அகாடமி',
          address: 'கிருஷ்ணாபுரம், ஆம்பூர் · திருப்பத்தூர் மாவட்டம்',
          subline: '7 நாள், 16 நாள் & 30 நாள் நேரடி மணப்பெண் & அழகுக்கலை டிப்ளமோ',
          image: HOME_IMAGES.academyStudio,
          imageAlt: 'BE BLUSH அழகுக்கலை அகாடமி பயிற்சி மையம், ஆம்பூர்',
          primaryLabel: 'படிப்புகள் காண்க',
          primaryRoute: 'academy',
          secondaryLabel: 'விசாரணை செய்க',
          secondaryAction: 'contact',
        },
      ],
    },
    journal: {
      kicker: 'அழகு வழிகாட்டி',
      title: 'மணப்பெண் & சரும பராமரிப்பு குறிப்புகள்',
      readMore: 'முழுவதும் படிக்க',
      closeLabel: 'மூடு',
      bookRitualLabel: 'இந்த சேவையைப் பதிவு செய்க',
      articles: [
        {
          id: 'pre-bridal-timeline',
          category: 'மணப்பெண் தயாரிப்பு · தமிழ்நாடு',
          dateLabel: '6 வார திட்டம்',
          title: 'முகூர்த்த மணப்பெண்களுக்கான 6 வார ஹைட்ரா ஃபேஷியல் அட்டவணை',
          excerpt:
            'திருமணத்திற்கு முன் டி-டான், கொரியன் கிளாஸ் ஃபேஷியல் மற்றும் புருவம் பராமரிப்பை சரியான இடைவெளியில் செய்வது எப்படி.',
          image: HOME_IMAGES.hydraSpa,
          imageAlt: 'மணப்பெண் முன் ஃபேஷியல் பராமரிப்பு',
          bookingServiceId: 'hydrafacial',
          takeaways: [
            'வாரம் 6–4: முதல் ஹைட்ரா ஃபேஷியல் + முகம் & கை டி-டான்.',
            'வாரம் 3–2: ஹேர் ஸ்பா அல்லது கெராட்டின் + பட்டுப் புடவை ப்ரீ-ப்ளீட்டிங் சோதனை.',
            'திருமணத்திற்கு 3–4 நாட்கள் முன்: கொரியன் கிளாஸ் பொலிவு, வேக்ஸிங் & பெடிக்யூர்.',
          ],
          bodyParagraphs: [
            'தென்னிந்திய திருமணங்களில் நலங்கு, அதிகாலை முகூர்த்தம் மற்றும் மாலை வரவேற்பு என நீண்ட நேரம் ஒப்பனை நீடிக்க வேண்டும். கடைசி நேரத்தில் கடுமையான சிகிச்சைகளைத் தவிர்த்து, 4 முதல் 6 வாரங்கள் படிப்படியாக ஈரப்பதம் அளிப்பதே சிறந்தது.',
            'ஆம்பூர் BE BLUSH ஸ்டுடியோவில் உங்கள் சரும வகைக்கு ஏற்ப மென்மையான ஹைட்ரா சிகிச்சை வழங்குவதால் HD மற்றும் Airbrush ஒப்பனை மிக இயல்பாகப் பொருந்தும்.',
          ],
        },
        {
          id: 'kanchipuram-draping',
          category: 'பட்டு & நகை · வழிகாட்டி',
          dateLabel: 'மணப்பெண் அலங்காரம்',
          title: 'காஞ்சிபுரம் புடவை ப்ரீ-ப்ளீட்டிங் & நகை அலங்காரத்தின் முக்கியத்துவம்',
          excerpt:
            'பாக்ஸ்-ஃபோல்ட் மடிப்பும் சரியான ஒட்டியாண பின்னிங்கும் கனமான பட்டுப் புடவையை நாள் முழுவதும் இலகுவாக வைத்திருக்க உதவும்.',
          image: HOME_IMAGES.bridalGold,
          imageAlt: 'காஞ்சிபுரம் தங்கப் பட்டு மணப்பெண் அலங்காரம்',
          bookingServiceId: 'hd-bridal',
          takeaways: [
            'திருமணத்திற்கு 2 நாட்கள் முன் புடவையை ப்ரீ-ப்ளீட்டிங் (₹600) செய்து வைக்கவும்.',
            'தோள்பட்டை மடிப்பு உங்கள் காசுமாலை மற்றும் ஹாரத்தை அழகாகக் காட்டும் வகையில் அமைக்கப்படும்.',
            'மறைக்கப்பட்ட பாதுகாப்பு பின்கள் நீண்ட சடங்குகளிலும் வசதி தரும்.',
          ],
          bodyParagraphs: [
            'கனமான ஜரிகை கொண்ட காஞ்சிபுரம் பட்டுப் புடவையை முன்கூட்டியே நீராவி அயர்னிங் செய்து பாக்ஸ் மடிப்பு செய்து வைத்தால், முகூர்த்த காலையில் 25 நிமிடங்கள் மிச்சமாகும்.',
            'புடவை, ஒட்டியாணம் மற்றும் மலர் ஜடை அனைத்தும் ஒன்றோடு ஒன்று பொருந்தும் வகையில் எங்கள் நிபுணர்கள் அலங்காரம் செய்கிறார்கள்.',
          ],
        },
        {
          id: 'humidity-makeup',
          category: 'சருமம் & காலநிலை · ஆம்பூர்',
          dateLabel: 'ஒப்பனை குறிப்பு',
          title: 'தமிழ்நாட்டு வெப்பத்திற்கு HD vs ஏர்பிரஷ் — எது சிறந்தது?',
          excerpt:
            'பகல் முகூர்த்தத்திற்கும் மாலை வரவேற்பு புகைப்படங்களுக்கும் வியர்வை தாங்கும் சிறந்த ஒப்பனையைத் தேர்ந்தெடுப்பது எப்படி.',
          image: HOME_IMAGES.pastelBridal,
          imageAlt: 'வியர்வை தாங்கும் மணப்பெண் ஒப்பனை',
          bookingServiceId: 'hd-bridal',
          takeaways: [
            'HD ஒப்பனை (₹10,000): இயல்பான பொலிவு — சாதாரண மற்றும் வறண்ட சருமத்திற்கு சிறந்தது.',
            'டியூவி / சிக்னேச்சர் (₹18,000–₹25,000): மாலை வரவேற்பு ஒளிப்படங்களுக்கு மென்மையான பளபளப்பு.',
            'ஏர்பிரஷ் ஒப்பனை (₹30,000): மிக லேசான உணர்வு, வெப்பம் மற்றும் வியர்வைக்கு உயர்ந்த பாதுகாப்பு.',
          ],
          bodyParagraphs: [
            'ஆம்பூர் மற்றும் வேலூர் பகுதி வெப்பத்தில் சரும தயாரிப்பு மிகவும் முக்கியம். எண்ணெய் கட்டுப்படுத்தும் பிரைமர் மற்றும் சரியான நிறத் திருத்தம் செய்வதால் ஒப்பனை கருப்பாகாமல் நீண்ட நேரம் பொலிவாக இருக்கும்.',
            'எஸ்.கே. ரோடு ஸ்டுடியோவில் நேரில் ஆலோசனை பெற்று உங்கள் சருமம் மற்றும் புடவைக்கு ஏற்ற ஒப்பனையைத் தேர்வு செய்யலாம்.',
          ],
        },
      ],
    },
    vipBanner: {
      kicker: 'சிறப்பு ஆம்பூர் சலுகைகள்',
      title: 'BE BLUSH பொலிவு பட்டியலில் இணையுங்கள்',
      subtitle:
        'பண்டிகை கால காம்போ சலுகைகள், மணப்பெண் முன்பதிவு தேதிகள் மற்றும் புதிய அகாடமி பேட்ச் தகவல்களை வாட்ஸ்அப்பில் பெறுங்கள்.',
      placeholder: 'வாட்ஸ்அப் எண் அல்லது மின்னஞ்சல்',
      cta: 'இணையுங்கள்',
      privacyNote: 'தேவையற்ற செய்திகள் இல்லை · BE BLUSH சிறப்பு சலுகைகள் மட்டுமே.',
      successTitle: 'BE BLUSH சிறப்பு பட்டியலில் இணைந்துவிட்டீர்கள்!',
      successBody: 'நன்றி. ஆம்பூர் பண்டிகை சலுகைகள் மற்றும் மணப்பெண் தேதிகளை உங்களுக்குப் பகிர்வோம்.',
      whatsappCta: 'வாட்ஸ்அப்பில் தொடர்பு கொள்ள',
      errorInvalid: 'தயவுசெய்து சரியான 10 இலக்க வாட்ஸ்அப் எண் அல்லது மின்னஞ்சலை உள்ளிடவும்.',
    },
    instagram: {
      kicker: 'எங்கள் ஸ்டுடியோ பக்கங்கள்',
      handle: '@beblush_ambur',
      viewGallery: 'முழு லுக்புக் காண்க',
      tiles: [
        {
          id: 'ig-1',
          image: HOME_IMAGES.heroBackdrop,
          alt: 'முகூர்த்த மணப்பெண் அலங்காரம்',
          label: 'முகூர்த்தப் பொலிவு',
          isReel: true,
        },
        {
          id: 'ig-2',
          image: HOME_IMAGES.hydraSpa,
          alt: 'கொரியன் ஹைட்ரா ஃபேஷியல் அறை',
          label: 'ஹைட்ரா ஃபேஷியல்',
        },
        {
          id: 'ig-3',
          image: HOME_IMAGES.bridalGold,
          alt: 'காஞ்சிபுரம் தங்கப் பட்டு மணப்பெண்',
          label: 'பட்டுப் புடவை கலை',
        },
        {
          id: 'ig-4',
          image: HOME_IMAGES.floralBun,
          alt: 'வரவேற்பு மலர் கொண்டை',
          label: 'மலர் ஜடை அலங்காரம்',
          isReel: true,
        },
        {
          id: 'ig-5',
          image: HOME_IMAGES.pastelBridal,
          alt: 'பாஸ்டல் வரவேற்பு ஒப்பனை',
          label: 'வரவேற்பு ஒப்பனை',
        },
        {
          id: 'ig-6',
          image: HOME_IMAGES.academyStudio,
          alt: 'BE BLUSH அகாடமி பயிற்சி',
          label: 'அகாடமி பேட்ச்',
        },
      ],
    },
  },
};
