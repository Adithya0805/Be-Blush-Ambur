import type { PortalLanguage } from '../onboarding/types';
import heroBridalImg from '../assets/images/hero_bridal_portrait_1796104924796.webp';
import muhurthamBridalImg from '../assets/images/bridal_gold_silk_saree_1796104924799.webp';
import hydraGlowImg from '../assets/images/korean_hydrafacial_spa_1796104926601.webp';
import sareeJewelleryImg from '../assets/images/saree_temple_jewellery_styling_1797324811710.webp';
import academyBatchImg from '../assets/images/academy_bridal_mentorship_1796104926756.webp';

export interface HomeServiceRitual {
  id: string;
  title: string;
  price: string;
  duration: string;
  bookingServiceId: string;
}

export interface HomeAcademyTrack {
  id: string;
  kicker: string;
  title: string;
  highlights: string;
  note: string;
}

export interface HomeLookbookFrame {
  id: string;
  title: string;
  categoryLabel: string;
  image: string;
  imageAlt: string;
}

export interface HomeReviewCard {
  id: string;
  name: string;
  detail: string;
  quote: string;
}

export interface LuxuryHomeCopy {
  hero: {
    kicker: string;
    headlineLine1: string;
    headlineLine2: string;
    subtext: string;
    infoStrip: string;
    primaryCta: string;
    secondaryCta: string;
    floatingBadge: string;
    portraitAlt: string;
  };
  menu: {
    kicker: string;
    heading: string;
    tabs: {
      salon: string;
      academy: string;
    };
    bookLabel: string;
    salonCta: string;
    academyCta: string;
    rituals: HomeServiceRitual[];
    courses: HomeAcademyTrack[];
  };
  sanctuary: {
    kicker: string;
    heading: string;
    subtext: string;
    cta: string;
    items: HomeLookbookFrame[];
  };
  reviews: {
    kicker: string;
    heading: string;
    items: HomeReviewCard[];
  };
  offerBanner: {
    kicker: string;
    heading: string;
    subtext: string;
    placeholder: string;
    cta: string;
    successMsg: string;
    errorMsg: string;
  };
}

export const COMPACT_HERO_IMAGE = heroBridalImg;

export const ACADEMY_ENQUIRY_WHATSAPP_URL = `https://wa.me/918825438080?text=${encodeURIComponent(
  'Hi BE BLUSH Ambur! I would like to enquire about upcoming Beauty Academy batches, syllabus, fees, and EMI options.'
)}`;

export const LUXURY_HOME_COPY: Record<PortalLanguage, LuxuryHomeCopy> = {
  en: {
    hero: {
      kicker: 'BE BLUSH BEAUTY SALON & ACADEMY • KRISHNAPURAM, AMBUR',
      headlineLine1: 'Timeless Radiance,',
      headlineLine2: 'Crafted For You',
      subtext:
        'South Indian Muhurtham bridal artistry, Korean glass-skin facials, Keratin hair care, and practical beauty academy training in the heart of Ambur.',
      infoStrip: 'S.K. Road, Krishnapuram, Ambur • Open 9:00 AM–9:00 PM (Muhurtham from 4:00 AM)',
      primaryCta: 'ONLINE BOOKING',
      secondaryCta: 'EXPLORE 115+ SERVICES',
      floatingBadge: '4:00 AM Muhurtham Slots • 4.9★ Ambur',
      portraitAlt:
        'South Indian bride in crimson and gold Kanchipuram silk saree with antique temple jewellery and luminous bridal makeup at BE BLUSH Ambur',
    },
    menu: {
      kicker: 'INDULGE YOURSELF',
      heading: 'Your Sanctuary of Beauty',
      tabs: {
        salon: 'SALON MENU (115+)',
        academy: 'BEAUTY ACADEMY',
      },
      bookLabel: 'Book',
      salonCta: 'VIEW ALL 115+ PRICES & COMBOS',
      academyCta: 'ENQUIRE ACADEMY BATCHES ON WHATSAPP',
      rituals: [
        {
          id: 'hd-bridal',
          title: 'HD Bridal Makeup',
          price: '₹10,000',
          duration: '3 hrs',
          bookingServiceId: 'hd-bridal',
        },
        {
          id: 'airbrush-bridal',
          title: 'Airbrush Bridal Makeup',
          price: '₹30,000',
          duration: '3.5 hrs',
          bookingServiceId: 'muhurtham-bridal',
        },
        {
          id: 'korean-glass',
          title: 'Korean Glass Facial',
          price: '₹3,000',
          duration: '75 mins',
          bookingServiceId: 'sk-korean-glass',
        },
        {
          id: 'signature-hydra',
          title: 'Signature Hydra Facial',
          price: '₹4,000',
          duration: '75–90 mins',
          bookingServiceId: 'hydrafacial',
        },
        {
          id: 'keratin-smoothing',
          title: 'Keratin Smoothing (Shoulder)',
          price: '₹4,300',
          duration: '2–2.5 hrs',
          bookingServiceId: 'keratin',
        },
        {
          id: 'kanchipuram-draping',
          title: 'Kanchipuram Saree Draping & Pre-Pleating',
          price: '₹500–₹600',
          duration: '30–45 mins',
          bookingServiceId: 'sr-draping',
        },
      ],
      courses: [
        {
          id: 'self-grooming',
          kicker: 'WORKSHOP • 7 DAYS',
          title: '7-Day Self Grooming & Saree Draping Workshop',
          highlights: 'Everyday Skin Prep • Festive Makeup • Box-Pleating Practice',
          note: 'Ideal for brides-to-be and personal grooming learners with studio certificate.',
        },
        {
          id: 'pro-bridal',
          kicker: 'MASTERCLASS • 16 DAYS',
          title: '16-Day Pro Bridal Artistry Masterclass',
          highlights: 'Live Model Practice + Vanity Kit Guidance',
          note: 'Focused on South Indian Muhurtham & Reception HD makeup, hair styling, and pre-pleating.',
        },
        {
          id: 'master-diploma',
          kicker: 'DIPLOMA • 30 DAYS',
          title: '30-Day Master Bridal & Cosmetology Diploma',
          highlights: 'Certified + Easy EMI Available',
          note: 'Complete salon-to-bridal career track with airbrush artistry, clinical skincare, and portfolio shoot.',
        },
      ],
    },
    sanctuary: {
      kicker: 'COME, RELAX AND ENJOY',
      heading: 'A private studio where you feel completely peaceful',
      subtext:
        'Private women-only bridal dressing suites, dermatologist-tested international cosmetics, and decades of South Indian skin-tone expertise crafted for Ambur celebrations.',
      cta: 'VISIT OUR GALLERY',
      items: [
        {
          id: 'muhurtham-atelier',
          title: 'South Indian Muhurtham Bridal Atelier',
          categoryLabel: 'BRIDAL ARTISTRY',
          image: muhurthamBridalImg,
          imageAlt: 'South Indian bride in gold-zari Kanchipuram silk saree and luminous Muhurtham makeup',
        },
        {
          id: 'hydra-therapy',
          title: 'Clinical Korean Hydra Glow Therapy',
          categoryLabel: 'SKIN THERAPY',
          image: hydraGlowImg,
          imageAlt: 'Clinical Korean HydraFacial glow session at BE BLUSH Ambur',
        },
        {
          id: 'saree-jewellery',
          title: 'Kanchipuram Saree & Temple Jewellery Styling',
          categoryLabel: 'DRAPING & JEWELLERY',
          image: sareeJewelleryImg,
          imageAlt: 'Kanchipuram silk saree box-pleating with antique gold temple jewellery and jasmine braid',
        },
        {
          id: 'academy-studio',
          title: 'Practical Academy Diploma Studio',
          categoryLabel: 'PRO ACADEMY',
          image: academyBatchImg,
          imageAlt: 'Hands-on bridal makeup training inside BE BLUSH Beauty Academy Ambur',
        },
      ],
    },
    reviews: {
      kicker: 'TESTIMONIALS',
      heading: 'Comments & Reviews',
      items: [
        {
          id: 'priya',
          name: 'Priya S.',
          detail: 'HD Bridal Makeup & Draping, Ambur',
          quote:
            'My 4:30 AM Muhurtham look stayed radiant and sweat-proof from morning rituals through the afternoon reception, with flawless Kanchipuram box-pleating.',
        },
        {
          id: 'kavitha',
          name: 'Kavitha R.',
          detail: 'Korean Glass Facial, Vaniyambadi',
          quote:
            'Peaceful private rooms and honest guidance — my skin felt hydrated and visibly brighter right after my first Korean Glass Facial session.',
        },
        {
          id: 'divya',
          name: 'Divya M.',
          detail: 'Master Bridal Diploma, Vellore District',
          quote:
            'Every single technique was taught on live models with personal feedback. I confidently launched my bridal makeup career right after completing the diploma.',
        },
      ],
    },
    offerBanner: {
      kicker: 'EXCLUSIVE AMBUR OFFERS',
      heading: 'Stay Glowing With BE BLUSH',
      subtext:
        'Receive seasonal bridal pre-booking alerts, Korean facial combo offers, and upcoming academy batch dates directly from our Ambur studio.',
      placeholder: 'Enter WhatsApp number or email address',
      cta: 'JOIN GLOW LIST',
      successMsg: 'Welcome to the BE BLUSH Glow List — we will share seasonal Ambur studio offers with you.',
      errorMsg: 'Please enter a valid 10-digit WhatsApp number or email address.',
    },
  },
  ta: {
    hero: {
      kicker: 'BE BLUSH அழகு நிலையம் & அகாடமி • கிருஷ்ணாபுரம், ஆம்பூர்',
      headlineLine1: 'காலம் கடந்த பேரழகு,',
      headlineLine2: 'உங்களுக்கென நுட்பமாக',
      subtext:
        'ஆம்பூரின் மையத்தில் தென்னிந்திய முகூர்த்த மணப்பெண் ஒப்பனை, கொரியன் கிளாஸ்-ஸ்கின் ஃபேஷியல், கெராட்டின் கூந்தல் பராமரிப்பு மற்றும் நேரடி அழகுக்கலை பயிற்சி.',
      infoStrip: 'எஸ்.கே. ரோடு, கிருஷ்ணாபுரம், ஆம்பூர் • காலை 9:00–இரவு 9:00 (முகூர்த்தம் அதிகாலை 4:00 முதல்)',
      primaryCta: 'நேரடி முன்பதிவு',
      secondaryCta: '115+ சேவைகளைப் பார்க்க',
      floatingBadge: 'அதிகாலை 4:00 முகூர்த்த நேரம் • 4.9★ ஆம்பூர்',
      portraitAlt:
        'காஞ்சிபுரம் பட்டுப் புடவை, பாரம்பரிய கோவில் நகைகள் மற்றும் ஒளிரும் மணப்பெண் ஒப்பனையுடன் தென்னிந்திய மணப்பெண்',
    },
    menu: {
      kicker: 'உங்களை அழகுபடுத்துங்கள்',
      heading: 'உங்கள் அழகின் அமைதிச் சோலை',
      tabs: {
        salon: 'சலூன் பட்டியல் (115+)',
        academy: 'அழகுக்கலை அகாடமி',
      },
      bookLabel: 'முன்பதிவு',
      salonCta: '115+ கட்டணங்கள் & காம்போக்களைப் பார்க்க',
      academyCta: 'அகாடமி வகுப்புகளுக்கு வாட்ஸ்அப்பில் கேட்க',
      rituals: [
        {
          id: 'hd-bridal',
          title: 'HD மணப்பெண் ஒப்பனை',
          price: '₹10,000',
          duration: '3 மணி நேரம்',
          bookingServiceId: 'hd-bridal',
        },
        {
          id: 'airbrush-bridal',
          title: 'ஏர்பிரஷ் மணப்பெண் ஒப்பனை',
          price: '₹30,000',
          duration: '3.5 மணி நேரம்',
          bookingServiceId: 'muhurtham-bridal',
        },
        {
          id: 'korean-glass',
          title: 'கொரியன் கிளாஸ் ஃபேஷியல்',
          price: '₹3,000',
          duration: '75 நிமிடம்',
          bookingServiceId: 'sk-korean-glass',
        },
        {
          id: 'signature-hydra',
          title: 'சிக்னேச்சர் ஹைட்ரா ஃபேஷியல்',
          price: '₹4,000',
          duration: '75–90 நிமிடம்',
          bookingServiceId: 'hydrafacial',
        },
        {
          id: 'keratin-smoothing',
          title: 'கெராட்டின் ஸ்மூத்திங் (தோள்பட்டை)',
          price: '₹4,300',
          duration: '2–2.5 மணி நேரம்',
          bookingServiceId: 'keratin',
        },
        {
          id: 'kanchipuram-draping',
          title: 'காஞ்சிபுரம் புடவை மடிப்பு & உடுத்தல்',
          price: '₹500–₹600',
          duration: '30–45 நிமிடம்',
          bookingServiceId: 'sr-draping',
        },
      ],
      courses: [
        {
          id: 'self-grooming',
          kicker: 'பயிற்சி • 7 நாட்கள்',
          title: '7 நாள் சுய அழகு & புடவை உடுத்தும் பயிற்சி',
          highlights: 'தினசரி சருமப் பராமரிப்பு • விழா மேக்கப் • பாக்ஸ் பிளீட்டிங்',
          note: 'மணப்பெண்கள் மற்றும் சுய அழகுப் பயிற்சி விரும்புவோருக்கு சான்றிதழுடன்.',
        },
        {
          id: 'pro-bridal',
          kicker: 'மாஸ்டர்கிளாஸ் • 16 நாட்கள்',
          title: '16 நாள் ப்ரோ பிரைடல் ஒப்பனை மாஸ்டர்கிளாஸ்',
          highlights: 'நேரடி மாடல் செய்முறை + வேனிட்டி கிட் வழிகாட்டல்',
          note: 'தென்னிந்திய முகூர்த்தம் & வரவேற்பு HD ஒப்பனை மற்றும் சிகை அலங்காரப் பயிற்சி.',
        },
        {
          id: 'master-diploma',
          kicker: 'டிப்ளமோ • 30 நாட்கள்',
          title: '30 நாள் மாஸ்டர் பிரைடல் & காஸ்மெட்டாலஜி டிப்ளமோ',
          highlights: 'சான்றிதழ் + எளிய EMI வசதி உண்டு',
          note: 'ஏர்பிரஷ் மேக்கப், சரும சிகிச்சை மற்றும் போர்ட்ஃபோலியோவுடன் முழு தொழில் பயிற்சி.',
        },
      ],
    },
    sanctuary: {
      kicker: 'அமைதியுடன் மகிழுங்கள்',
      heading: 'முழு அமைதியும் பாதுகாப்பும் தரும் பிரத்யேக ஸ்டுடியோ',
      subtext:
        'பெண்களுக்கான தனிப்பட்ட மணப்பெண் அலங்கார அறைகள், தரமான சர்வதேச அழகு சாதனங்கள் மற்றும் தமிழ்நாட்டு சரும நிறத்திற்குப் பொருத்தமான நுட்பம்.',
      cta: 'படத்தொகுப்பைப் பார்க்க',
      items: [
        {
          id: 'muhurtham-atelier',
          title: 'தென்னிந்திய முகூர்த்த மணப்பெண் ஒப்பனை',
          categoryLabel: 'மணப்பெண் ஒப்பனை',
          image: muhurthamBridalImg,
          imageAlt: 'தங்க சரிகை காஞ்சிபுரம் பட்டுப் புடவையில் தென்னிந்திய மணப்பெண்',
        },
        {
          id: 'hydra-therapy',
          title: 'கொரியன் ஹைட்ரா கிளோ சரும சிகிச்சை',
          categoryLabel: 'சருமப் பராமரிப்பு',
          image: hydraGlowImg,
          imageAlt: 'ஆம்பூர் BE BLUSH ஸ்டுடியோவில் கொரியன் ஹைட்ரா ஃபேஷியல் சிகிச்சை',
        },
        {
          id: 'saree-jewellery',
          title: 'காஞ்சிபுரம் புடவை & கோவில் நகை அலங்காரம்',
          categoryLabel: 'புடவை & நகை',
          image: sareeJewelleryImg,
          imageAlt: 'காஞ்சிபுரம் பட்டுப் புடவை மடிப்பு மற்றும் பாரம்பரிய கோவில் நகை அலங்காரம்',
        },
        {
          id: 'academy-studio',
          title: 'நேரடி அகாடமி டிப்ளமோ பயிற்சி ஸ்டுடியோ',
          categoryLabel: 'ப்ரோ அகாடமி',
          image: academyBatchImg,
          imageAlt: 'ஆம்பூர் BE BLUSH அகாடமியில் மாணவிகளின் நேரடி மணப்பெண் ஒப்பனை பயிற்சி',
        },
      ],
    },
    reviews: {
      kicker: 'வாடிக்கையாளர் கருத்துகள்',
      heading: 'பாராட்டுகள் & விமர்சனங்கள்',
      items: [
        {
          id: 'priya',
          name: 'பிரியா எஸ்.',
          detail: 'HD மணப்பெண் ஒப்பனை & புடவை உடுத்தல், ஆம்பூர்',
          quote:
            'அதிகாலை 4:30 முகூர்த்த மேக்கப் மதிய வரவேற்பு வரை புத்துணர்ச்சியுடனும் இயற்கையாகவும் இருந்தது; காஞ்சிபுரம் பட்டு மடிப்பும் மிக நேர்த்தியாக இருந்தது.',
        },
        {
          id: 'kavitha',
          name: 'கவிதா ஆர்.',
          detail: 'கொரியன் கிளாஸ் ஃபேஷியல், வாணியம்பாடி',
          quote:
            'அமைதியான சுத்தமான அறைகள் — முதல் கொரியன் கிளாஸ் ஃபேஷியல் முடிந்த உடனே சருமத்தில் அழகான பொலிவு தெரிந்தது.',
        },
        {
          id: 'divya',
          name: 'திவ்யா எம்.',
          detail: 'மாஸ்டர் பிரைடல் டிப்ளமோ, வேலூர் மாவட்டம்',
          quote:
            'ஒவ்வொரு நுட்பமும் நேரடி மாடல்களில் கற்றுக்கொடுக்கப்பட்டது; டிப்ளமோ முடித்தவுடன் என் மணப்பெண் ஒப்பனைத் தொழிலை நம்பிக்கையுடன் தொடங்கினேன்.',
        },
      ],
    },
    offerBanner: {
      kicker: 'ஆம்பூர் சிறப்புச் சலுகைகள்',
      heading: 'BE BLUSH உடன் என்றும் ஒளிருங்கள்',
      subtext:
        'பருவகால மணப்பெண் முன்பதிவுச் சலுகைகள், கொரியன் ஃபேஷியல் காம்போக்கள் மற்றும் அகாடமி புதிய வகுப்புத் தேதிகளைப் பெறுங்கள்.',
      placeholder: 'வாட்ஸ்அப் எண் அல்லது மின்னஞ்சலை உள்ளிடவும்',
      cta: 'சலுகை பட்டியலில் சேர்',
      successMsg: 'BE BLUSH சிறப்புப் பட்டியலில் இணைந்தமைக்கு நன்றி — ஆம்பூர் ஸ்டுடியோ சலுகைகளைப் பகிர்வோம்.',
      errorMsg: 'சரியான 10 இலக்க வாட்ஸ்அப் எண் அல்லது மின்னஞ்சலை உள்ளிடவும்.',
    },
  },
};
