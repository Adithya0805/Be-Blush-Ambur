import type { PortalLanguage } from '../onboarding/types';

export interface SiteCopy {
  nav: {
    home: string;
    about: string;
    services: string;
    bridal: string;
    gallery: string;
    academy: string;
    contact: string;
    bookAppointment: string;
    bookNow: string;
    whatsapp: string;
    adminPortal: string;
    clientOnboarding: string;
    teamReview: string;
  };
  hero: {
    locationLine: string;
    headline: string;
    supportingText: string;
    primaryCta: string;
    secondaryCta: string;
    portraitCaption: string;
  };
  homeSummary: {
    backToHome: string;
    highlightsKicker: string;
    highlightsTitle: string;
    highlightsSubtitle: string;
    highlights: Array<{
      key: 'services' | 'bridal' | 'academy';
      tag: string;
      title: string;
      summary: string;
      cta: string;
      meta: string;
    }>;
    bridalPreviewKicker: string;
    bridalPreviewTitle: string;
    bridalPreviewBody: string;
    bridalPreviewCta: string;
    bridalPreviewSecondary: string;
    finalCtaKicker: string;
    finalCtaTitle: string;
    finalCtaSubtitle: string;
    finalCtaGallery: string;
    finalCtaContact: string;
  };
  about: {
    kicker: string;
    title: string;
    storyParagraph1: string;
    storyParagraph2: string;
    pillars: Array<{ title: string; detail: string }>;
    teamHeading: string;
    teamSubtext: string;
    teamReferenceLabel: string;
  };
  services: {
    kicker: string;
    title: string;
    subtitle: string;
    featuredHeading: string;
    fullMenuHeading: string;
    bookThisService: string;
    durationLabel: string;
  };
  bridal: {
    kicker: string;
    title: string;
    subtitle: string;
    packagesHeading: string;
    beforeAfterHeading: string;
    beforeAfterSubtext: string;
    sampleNotice: string;
    beforeLabel: string;
    afterLabel: string;
    bookBridalCta: string;
    enquireWhatsappCta: string;
  };
  gallery: {
    kicker: string;
    title: string;
    subtitle: string;
    previewCta: string;
    searchPlaceholder: string;
    allStyles: string;
    bridalMakeup: string;
    hairStyling: string;
    skinCare: string;
    transformations: string;
    salonExperience: string;
    saved: string;
    viewDetails: string;
    loadMore: string;
    showFewer: string;
    bookLook: string;
    noResultsTitle: string;
    resetFilters: string;
  };
  academy: {
    kicker: string;
    title: string;
    subtitle: string;
    learningHeading: string;
    learningPoints: Array<{ title: string; detail: string }>;
    enrolCta: string;
    whatsappEnquiry: string;
    curriculumLabel: string;
  };
  booking: {
    kicker: string;
    title: string;
    subtitle: string;
    step1: string;
    step2: string;
    step3: string;
    step4: string;
    step5: string;
    selectServicePrompt: string;
    selectDatePrompt: string;
    selectSlotPrompt: string;
    enterDetailsPrompt: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    phoneHelper: string;
    notesLabel: string;
    notesPlaceholder: string;
    confirmCta: string;
    lockingCta: string;
    available: string;
    selected: string;
    onHold: string;
    booked: string;
    passed: string;
    studioClosed: string;
    errSelectSlot: string;
    errPastSlot: string;
    errSlotTaken: string;
    errName: string;
    errPhone: string;
    confirmedTitle: string;
    confirmedBadge: string;
    notifyWhatsappCta: string;
    bookAnotherCta: string;
    ownerPortalLink: string;
    startHourBadge: string;
    autoLinkedBadge: string;
    needsConsecutiveLabel: string;
    closesAtNineLabel: string;
    errBlockTaken: string;
    autoMultiSlotPrefix: string;
    singleSlotFitPrefix: string;
    bagSelectionLabel: string;
    switchToSingleService: string;
  };
  contact: {
    kicker: string;
    title: string;
    subtitle: string;
    addressLabel: string;
    hoursLabel: string;
    hoursValue: string;
    phoneLabel: string;
    whatsappLabel: string;
    formTitle: string;
    formSubtitle: string;
    nameLabel: string;
    phoneFieldLabel: string;
    serviceFieldLabel: string;
    servicePlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    submitCta: string;
    cancelCta: string;
    successPrefix: string;
    sendAnother: string;
    errName: string;
    errPhone: string;
    errService: string;
  };
  footer: {
    description: string;
    quickLinksTitle: string;
    servicesTitle: string;
    contactTitle: string;
    portalsTitle: string;
    copyright: string;
    privacy: string;
    terms: string;
  };
}

export const SITE_COPY: Record<PortalLanguage, SiteCopy> = {
  en: {
    nav: {
      home: 'Home',
      about: 'About',
      services: 'Services',
      bridal: 'Bridal',
      gallery: 'Gallery',
      academy: 'Academy',
      contact: 'Contact',
      bookAppointment: 'Book Appointment',
      bookNow: 'Book Now',
      whatsapp: 'WhatsApp',
      adminPortal: 'Owner Admin',
      clientOnboarding: 'Client Onboarding',
      teamReview: 'Team Review',
    },
    hero: {
      locationLine: 'BE BLUSH Beauty Salon & Academy · Krishnapuram, Ambur',
      headline: 'Your Beauty. Your Confidence.',
      supportingText:
        'Discover the art of beauty with personalised salon experiences and professional beauty education at BE BLUSH.',
      primaryCta: 'Book Your Appointment',
      secondaryCta: 'Explore Our Services',
      portraitCaption: 'Curated Bridal Artistry · BE BLUSH Ambur',
    },
    homeSummary: {
      backToHome: 'Back to Home',
      highlightsKicker: 'Curated Experiences',
      highlightsTitle: 'Three Dedicated Worlds of Beauty',
      highlightsSubtitle:
        'Explore each experience in its own calm, focused space — from everyday salon rituals to bespoke bridal artistry and beauty education.',
      highlights: [
        {
          key: 'services',
          tag: 'Salon Menu',
          title: 'Salon & Skin Services',
          summary:
            'Explore our full 8-category Ambur rate card spanning hair, skin care, spa therapy, waxing, and grooming.',
          cta: 'View All Services',
          meta: '8 Categories · Transparent Pricing',
        },
        {
          key: 'bridal',
          tag: 'Bridal Atelier',
          title: 'Bridal Makeup & Styling',
          summary:
            'Tailored HD, Dewy, Signature, and Airbrush bridal packages crafted for South Indian muhurtham and receptions.',
          cta: 'Explore Bridal Atelier',
          meta: 'Starting ₹5,000 · Personalised Trials',
        },
        {
          key: 'academy',
          tag: 'Beauty Education',
          title: 'BE BLUSH Beauty Academy',
          summary:
            'Hands-on cosmetology, hair, skin, and bridal artistry diploma courses mentored in Krishnapuram, Ambur.',
          cta: 'Explore Academy Courses',
          meta: '3 Diploma Tracks · Practical Studio Training',
        },
      ],
      bridalPreviewKicker: 'Signature Bridal Atelier',
      bridalPreviewTitle: 'Unhurried Elegance for Your Wedding Morning',
      bridalPreviewBody:
        'From dawn silk saree pre-pleating and temple jewellery setting to long-wearing HD and airbrush finishes, every bridal session is privately scheduled around your ceremony timeline.',
      bridalPreviewCta: 'Enter Bridal Atelier',
      bridalPreviewSecondary: 'Check Bridal Dates',
      finalCtaKicker: 'Krishnapuram, Ambur · Open Daily 9:00 AM – 9:00 PM',
      finalCtaTitle: 'Ready for Your Next Visit to BE BLUSH?',
      finalCtaSubtitle:
        'Reserve your preferred hourly slot online with instant confirmation, or browse our gallery and studio location.',
      finalCtaGallery: 'View Artistry Gallery',
      finalCtaContact: 'Contact & Directions',
    },
    about: {
      kicker: 'About BE BLUSH',
      title: 'Personalised Beauty Care & Career Education in Ambur',
      storyParagraph1:
        'BE BLUSH Beauty Salon & Academy brings thoughtful, unhurried beauty care and structured cosmetology education together under one roof in Krishnapuram, Ambur.',
      storyParagraph2:
        'Whether you are preparing for your wedding morning, visiting for everyday threading, hair, and skin rituals, or beginning a professional career in beauty artistry, our team focuses on clean studio hygiene, skin-respectful products, and transparent pricing.',
      pillars: [
        {
          title: 'Personalised Consultation',
          detail: 'Every bridal look, facial, and hair treatment starts with understanding your skin tone, hair texture, and occasion timeline.',
        },
        {
          title: 'Hygienic Studio Experience',
          detail: 'Calm, welcoming service spaces in Ambur with sanitised tools and attentive care from arrival to finishing touch.',
        },
        {
          title: 'Practical Academy Mentorship',
          detail: 'Structured training combining live demonstrations, guided practice, and salon workflow readiness for aspiring artists.',
        },
      ],
      teamHeading: 'Our Studio & Artistry Team',
      teamSubtext:
        'Dedicated bridal artists, hair and skin specialists, and academy mentors welcoming clients daily at S.K. Road, Krishnapuram.',
      teamReferenceLabel: 'Curated Studio Reference · Real Team Photos Coming Soon',
    },
    services: {
      kicker: 'Salon Services & Transparent Rate Card',
      title: 'Curated Treatments & Full Ambur Rate Card',
      subtitle:
        'Browse our signature highlights or select multiple services from all 8 salon categories to book your exact session.',
      featuredHeading: 'Signature Salon Experiences',
      fullMenuHeading: 'Complete Salon Service Menu',
      bookThisService: 'Book Service',
      durationLabel: 'Est. Duration',
    },
    bridal: {
      kicker: 'BE BLUSH Bridal Atelier',
      title: 'Timeless South Indian & Contemporary Bridal Artistry',
      subtitle:
        'From dawn muhurtham silk drapes and temple jewellery setting to dewy reception airbrush finishes, every bridal look is tailored for comfort and photography longevity.',
      packagesHeading: 'Signature Bridal & Event Packages',
      beforeAfterHeading: 'Bridal Transformation Showcase',
      beforeAfterSubtext:
        'Preview skin prep, complexion balance, and traditional styling progression across bridal looks.',
      sampleNotice:
        'Curated Studio Reference — Actual client before-and-after photography will replace these reference previews once uploaded by the salon.',
      beforeLabel: 'Prep & Consultation',
      afterLabel: 'Finished Bridal Look',
      bookBridalCta: 'Book Bridal Consultation',
      enquireWhatsappCta: 'Enquire on WhatsApp',
    },
    gallery: {
      kicker: 'Visual Portfolio',
      title: 'The BE BLUSH Artistry Gallery',
      subtitle:
        'Explore bridal makeup, hair styling, skin care rituals, makeup transformations, and studio moments curated for BE BLUSH Ambur.',
      previewCta: 'Explore Full Gallery',
      searchPlaceholder: 'Search bridal, hair, facial, reception...',
      allStyles: 'All Categories',
      bridalMakeup: 'Bridal Makeup',
      hairStyling: 'Hair Styling',
      skinCare: 'Skin Care',
      transformations: 'Makeup Transformations',
      salonExperience: 'Salon Experience',
      saved: 'Saved',
      viewDetails: 'View Look',
      loadMore: 'Load More Looks',
      showFewer: 'Show Fewer Looks',
      bookLook: 'Book This Look',
      noResultsTitle: 'No matching gallery items',
      resetFilters: 'Reset Filters',
    },
    academy: {
      kicker: 'BE BLUSH Beauty Academy',
      title: 'Launch Your Career in Professional Beauty Artistry',
      subtitle:
        'Hands-on training designed for aspiring makeup artists, hair stylists, and cosmetologists in Ambur and surrounding towns.',
      learningHeading: 'What Students Experience',
      learningPoints: [
        {
          title: 'Guided Practical Sessions',
          detail: 'Learn skin prep, shade matching, traditional saree draping, and styling techniques step by step.',
        },
        {
          title: 'Structured Curriculum',
          detail: 'Clear modules covering hygiene, product selection, client consultation, and real-world salon routines.',
        },
        {
          title: 'Supportive Mentorship',
          detail: 'Direct trainer feedback in small learning groups so every student builds real confidence.',
        },
      ],
      enrolCta: 'Enrol / Book Counselling',
      whatsappEnquiry: 'Course WhatsApp Enquiry',
      curriculumLabel: 'Curriculum Highlights',
    },
    booking: {
      kicker: 'Live Studio Schedule · 9:00 AM – 9:00 PM',
      title: 'Book Your Appointment',
      subtitle:
        'Reserve your preferred hour in five quick steps. Live slots sync in real time and include WhatsApp confirmation and 24-hour / 2-hour reminders.',
      step1: 'Service',
      step2: 'Date',
      step3: 'Time Slot',
      step4: 'Details',
      step5: 'Confirm',
      selectServicePrompt: '1. Select Your Service or Course',
      selectDatePrompt: '2. Choose Appointment Date',
      selectSlotPrompt: '3. Select Available Hourly Slot',
      enterDetailsPrompt: '4. Enter Your Contact Details',
      fullNameLabel: 'Full Name',
      fullNamePlaceholder: 'Enter your full name',
      phoneLabel: 'WhatsApp Mobile Number',
      phonePlaceholder: '+91 98765 43210',
      phoneHelper: 'Used for booking confirmation and 24-hour / 2-hour WhatsApp reminders.',
      notesLabel: 'Notes (Optional)',
      notesPlaceholder: 'Selected services, saree colour, or preferred timing...',
      confirmCta: 'Confirm Appointment Hold',
      lockingCta: 'Locking Your Slot...',
      available: 'Available',
      selected: 'Selected',
      onHold: 'On Hold',
      booked: 'Booked',
      passed: 'Passed',
      studioClosed: 'Closed',
      errSelectSlot: 'Please select an available hourly time slot first.',
      errPastSlot: 'That time slot has already passed. Please choose an upcoming hour.',
      errSlotTaken: 'That slot was just reserved. Please select another available hour.',
      errName: 'Please enter your full name (at least 2 characters).',
      errPhone: 'Please enter a valid 10-digit WhatsApp mobile number.',
      confirmedTitle: 'Appointment Slot Reserved',
      confirmedBadge: 'Step 5 Complete · Instant Hold Active',
      notifyWhatsappCta: 'Send Confirmation via WhatsApp',
      bookAnotherCta: 'Book Another Appointment',
      ownerPortalLink: 'Owner Admin Desk',
      startHourBadge: 'Start',
      autoLinkedBadge: 'Auto-included',
      needsConsecutiveLabel: 'Consecutive hrs needed',
      closesAtNineLabel: 'Closes at 9:00 PM',
      errBlockTaken: 'One of the consecutive hours in your selected block was just reserved. Please pick another open start time.',
      autoMultiSlotPrefix: 'Auto-holds consecutive slots',
      singleSlotFitPrefix: 'Fits in 1 hourly slot (up to 1 hr 15 min grace)',
      bagSelectionLabel: 'From Your Salon Booking Bag',
      switchToSingleService: 'Switch to quick service',
    },
    contact: {
      kicker: 'Visit BE BLUSH',
      title: 'Contact & Studio Location',
      subtitle:
        'Visit us at S.K. Road, Krishnapuram, Ambur or reach out on phone and WhatsApp for bridal trials, salon slots, and academy admissions.',
      addressLabel: 'Salon & Academy Address',
      hoursLabel: 'Business Hours',
      hoursValue: '9:00 AM – 9:00 PM Daily (Live Slots Available)',
      phoneLabel: 'Phone & Direct Booking',
      whatsappLabel: 'Chat on WhatsApp',
      formTitle: 'Send an Enquiry',
      formSubtitle: 'Ask about bridal availability, service combinations, or upcoming academy batches.',
      nameLabel: 'Full Name',
      phoneFieldLabel: 'Phone / WhatsApp Number',
      serviceFieldLabel: 'Service or Course',
      servicePlaceholder: 'Choose a service or course',
      messageLabel: 'Message',
      messagePlaceholder: 'Share your wedding date, service preference, or course question...',
      submitCta: 'Submit Enquiry',
      cancelCta: 'Clear',
      successPrefix: 'Thank you,',
      sendAnother: 'Send Another',
      errName: 'Please enter your full name.',
      errPhone: 'Please provide a valid 10-digit phone number.',
      errService: 'Please select a service or course.',
    },
    footer: {
      description:
        'Modern luxury beauty salon and professional beauty academy in Krishnapuram, Ambur, Tamil Nadu.',
      quickLinksTitle: 'Explore',
      servicesTitle: 'Salon & Academy',
      contactTitle: 'Contact',
      portalsTitle: 'Management Portals',
      copyright: '© 2026 BE BLUSH Beauty Salon & Academy. All rights reserved.',
      privacy: 'Privacy Policy',
      terms: 'Terms of Service',
    },
  },
  ta: {
    nav: {
      home: 'முகப்பு',
      about: 'எங்களைப் பற்றி',
      services: 'சேவைகள்',
      bridal: 'மணப்பெண்',
      gallery: 'படத்தொகுப்பு',
      academy: 'அகாடமி',
      contact: 'தொடர்பு',
      bookAppointment: 'முன்பதிவு செய்',
      bookNow: 'முன்பதிவு',
      whatsapp: 'வாட்ஸ்அப்',
      adminPortal: 'நிர்வாகம்',
      clientOnboarding: 'தகவல் சேகரிப்பு',
      teamReview: 'குழு மதிப்பாய்வு',
    },
    hero: {
      locationLine: 'BE BLUSH பியூட்டி சலூன் & அகாடமி · கிருஷ்ணாபுரம், ஆம்பூர்',
      headline: 'உங்கள் அழகு. உங்கள் தன்னம்பிக்கை.',
      supportingText:
        'BE BLUSH-இல் தனிப்பயனாக்கப்பட்ட சலூன் அனுபவம் மற்றும் தொழில்முறை அழகுக்கலை பயிற்சியுடன் அழகின் கலையை உணருங்கள்.',
      primaryCta: 'உங்கள் நேரத்தை முன்பதிவு செய்',
      secondaryCta: 'சேவைகளைப் பார்வையிடு',
      portraitCaption: 'மணப்பெண் அலங்காரம் · BE BLUSH ஆம்பூர்',
    },
    homeSummary: {
      backToHome: 'முகப்புக்குத் திரும்பு',
      highlightsKicker: 'சிறப்பு அனுபவங்கள்',
      highlightsTitle: 'அழகுக்கலையின் மூன்று தனித்துவ உலகங்கள்',
      highlightsSubtitle:
        'ஒவ்வொரு பிரிவையும் அதன் தனிப் பக்கத்தில் தெளிவாகப் பார்வையிடுங்கள் — சலூன் சேவைகள், மணப்பெண் அலங்காரம் மற்றும் அழகுக்கலை அகாடமி.',
      highlights: [
        {
          key: 'services',
          tag: 'சலூன் பட்டியல்',
          title: 'சலூன் & சரும சேவைகள்',
          summary:
            'கூந்தல், சரும பராமரிப்பு, ஸ்பா, வாக்சிங் மற்றும் அனைத்து 8 பிரிவுகளின் முழு ஆம்பூர் கட்டணப் பட்டியல்.',
          cta: 'அனைத்து சேவைகளையும் பார்',
          meta: '8 பிரிவுகள் · தெளிவான கட்டணம்',
        },
        {
          key: 'bridal',
          tag: 'மணப்பெண் அரங்கம்',
          title: 'மணப்பெண் அலங்காரம் & ஸ்டைலிங்',
          summary:
            'முகூர்த்தம் மற்றும் வரவேற்பு நிகழ்ச்சிகளுக்கு ஏற்ற HD, Dewy, Signature மற்றும் Airbrush மணப்பெண் தொகுப்புகள்.',
          cta: 'மணப்பெண் தொகுப்புகளைப் பார்',
          meta: '₹5,000 முதல் · தனிப்பயன் ஆலோசனை',
        },
        {
          key: 'academy',
          tag: 'அழகுக்கலை கல்வி',
          title: 'BE BLUSH அழகுக்கலை அகாடமி',
          summary:
            'ஆம்பூர் கிருஷ்ணாபுரத்தில் நேரடி செயல்முறை பயிற்சியுடன் கூடிய 3 டிப்ளமோ அழகுக்கலை வகுப்புகள்.',
          cta: 'அகாடமி வகுப்புகளைப் பார்',
          meta: '3 டிப்ளமோ வகுப்புகள் · நேரடி பயிற்சி',
        },
      ],
      bridalPreviewKicker: 'சிறப்பு மணப்பெண் அலங்காரம்',
      bridalPreviewTitle: 'உங்கள் திருமண நாளின் நேர்த்தியான அழகு',
      bridalPreviewBody:
        'பட்டுப்புடவை கட்டுதல், நகை அணிவித்தல் முதல் நீடித்து நிலைக்கும் HD மற்றும் Airbrush அலங்காரம் வரை ஒவ்வொரு மணப்பெண்ணுக்கும் தனிப்பட்ட கவனம்.',
      bridalPreviewCta: 'மணப்பெண் பக்கத்தைத் திற',
      bridalPreviewSecondary: 'மணப்பெண் தேதி முன்பதிவு',
      finalCtaKicker: 'கிருஷ்ணாபுரம், ஆம்பூர் · தினமும் காலை 9:00 – இரவு 9:00',
      finalCtaTitle: 'BE BLUSH-இல் உங்கள் அடுத்த நேரத்தை முன்பதிவு செய்யலாமா?',
      finalCtaSubtitle:
        'உடனடி உறுதிப்படுத்தலுடன் ஆன்லைனில் உங்கள் நேரத்தைத் தேர்வு செய்யுங்கள் அல்லது எங்கள் படத்தொகுப்பு மற்றும் முகவரியைப் பாருங்கள்.',
      finalCtaGallery: 'படத்தொகுப்பைப் பார்',
      finalCtaContact: 'தொடர்பு & முகவரி',
    },
    about: {
      kicker: 'BE BLUSH பற்றி',
      title: 'ஆம்பூரில் தனிப்பயன் அழகு சேவைகள் & அழகுக்கலை கல்வி',
      storyParagraph1:
        'BE BLUSH பியூட்டி சலூன் & அகாடமி, ஆம்பூர் கிருஷ்ணாபுரத்தில் நேர்த்தியான அழகு சேவைகளையும் தொழில்முறை அழகுக்கலை பயிற்சியையும் ஒரே இடத்தில் வழங்குகிறது.',
      storyParagraph2:
        'திருமண அலங்காரம், அன்றாட த்ரெட்டிங், முடி மற்றும் சரும பராமரிப்பு அல்லது அழகுக்கலை தொழில் பயிற்சி என எதுவாக இருந்தாலும் சுத்தம், தரமான தயாரிப்புகள் மற்றும் தெளிவான கட்டணத்திற்கு முக்கியத்துவம் அளிக்கிறோம்.',
      pillars: [
        {
          title: 'தனிப்பயன் ஆலோசனை',
          detail: 'உங்கள் சருமம், கூந்தல் தன்மை மற்றும் நிகழ்ச்சி நேரத்திற்கு ஏற்ப ஒவ்வொரு சேவையும் திட்டமிடப்படுகிறது.',
        },
        {
          title: 'சுத்தமான ஸ்டுடியோ அனுபவம்',
          detail: 'கிருமி நீக்கம் செய்யப்பட்ட கருவிகள் மற்றும் அமைதியான சூழலில் கவனமான சலூன் பராமரிப்பு.',
        },
        {
          title: 'நடைமுறை அகாடமி பயிற்சி',
          detail: 'நேரடி செயல்முறை விளக்கம் மற்றும் வழிகாட்டுதலுடன் மாணவர்களுக்கு முழுமையான பயிற்சி.',
        },
      ],
      teamHeading: 'எங்கள் ஸ்டுடியோ & கலைஞர்கள் குழு',
      teamSubtext:
        'ஆம்பூர் எஸ்.கே. ரோடு, கிருஷ்ணாபுரத்தில் மணப்பெண் அலங்காரம், கூந்தல், சரும பராமரிப்பு மற்றும் பயிற்சி வழிகாட்டிகள் உங்களை வரவேற்கின்றனர்.',
      teamReferenceLabel: 'மாதிரி ஸ்டுடியோ படம் · உண்மையான குழு படங்கள் விரைவில் இணைக்கப்படும்',
    },
    services: {
      kicker: 'சலூன் சேவைகள் & தெளிவான கட்டணப் பட்டியல்',
      title: 'சிறப்பு சேவைகள் & முழு ஆம்பூர் கட்டணப் பட்டியல்',
      subtitle:
        'எங்கள் முக்கிய சேவைகளைப் பார்க்கவும் அல்லது 8 பிரிவுகளிலும் விருப்பமான சேவைகளைத் தேர்வு செய்து முன்பதிவு செய்யவும்.',
      featuredHeading: 'சிறப்பு சலூன் சேவைகள்',
      fullMenuHeading: 'முழு சலூன் சேவைப் பட்டியல்',
      bookThisService: 'முன்பதிவு செய்',
      durationLabel: 'நேரம்',
    },
    bridal: {
      kicker: 'BE BLUSH மணப்பெண் அலங்காரம்',
      title: 'தென்னிந்திய பாரம்பரியம் & நவீன மணப்பெண் அலங்காரம்',
      subtitle:
        'முகூர்த்த பட்டுப்புடவை கட்டுதல், நகை அணிவித்தல் மற்றும் நீடித்து நிலைக்கும் ஏர்பிரஷ்/HD அலங்காரம் வரை ஒவ்வொரு மணப்பெண்ணுக்கும் தனித்துவமான கவனம்.',
      packagesHeading: 'மணப்பெண் & விசேஷ தொகுப்புகள்',
      beforeAfterHeading: 'மணப்பெண் அலங்கார முன்னோட்டம்',
      beforeAfterSubtext: 'சரும தயாரிப்பு முதல் இறுதி மணப்பெண் தோற்றம் வரையிலான மாற்றத்தைக் காண்க.',
      sampleNotice:
        'மாதிரி ஸ்டுடியோ முன்னோட்டம் — சலூன் உண்மையான வாடிக்கையாளர் படங்களைப் பதிவேற்றியதும் இவை மாற்றப்படும்.',
      beforeLabel: 'ஆலோசனை & தயாரிப்பு',
      afterLabel: 'இறுதி மணப்பெண் தோற்றம்',
      bookBridalCta: 'மணப்பெண் ஆலோசனை முன்பதிவு',
      enquireWhatsappCta: 'வாட்ஸ்அப்பில் கேட்கவும்',
    },
    gallery: {
      kicker: 'படத்தொகுப்பு',
      title: 'BE BLUSH அழகுக்கலை படத்தொகுப்பு',
      subtitle:
        'மணப்பெண் அலங்காரம், கூந்தல் அலங்காரம், சரும பராமரிப்பு மற்றும் ஸ்டுடியோ அனுபவங்களைப் பார்வையிடுங்கள்.',
      previewCta: 'முழு படத்தொகுப்பைப் பார்',
      searchPlaceholder: 'மணப்பெண், கூந்தல், பேஷியல் தேடு...',
      allStyles: 'அனைத்தும்',
      bridalMakeup: 'மணப்பெண் அலங்காரம்',
      hairStyling: 'கூந்தல் அலங்காரம்',
      skinCare: 'சரும பராமரிப்பு',
      transformations: 'அலங்கார மாற்றங்கள்',
      salonExperience: 'சலூன் அனுபவம்',
      saved: 'சேமித்தவை',
      viewDetails: 'விவரம் பார்',
      loadMore: 'மேலும் காண்க',
      showFewer: 'குறைவாகக் காட்டு',
      bookLook: 'இந்த தோற்றத்தை முன்பதிவு செய்',
      noResultsTitle: 'பொருத்தமான படங்கள் இல்லை',
      resetFilters: 'வடிகட்டியை மீட்டமை',
    },
    academy: {
      kicker: 'BE BLUSH அழகுக்கலை அகாடமி',
      title: 'தொழில்முறை அழகுக்கலை வாழ்க்கையைத் தொடங்குங்கள்',
      subtitle:
        'ஆம்பூர் மற்றும் சுற்றுவட்டாரப் பெண்களுக்கான நேரடி செயல்முறை அழகுக்கலை மற்றும் மணப்பெண் அலங்காரப் பயிற்சி வகுப்புகள்.',
      learningHeading: 'மாணவர்கள் கற்றுக்கொள்வது',
      learningPoints: [
        {
          title: 'நேரடி செயல்முறை பயிற்சி',
          detail: 'சரும தயாரிப்பு, மேக்கப் நுணுக்கங்கள் மற்றும் பாரம்பரிய புடவை கட்டுதல் படிப்படியாகக் கற்பிக்கப்படும்.',
        },
        {
          title: 'ஒழுங்கமைக்கப்பட்ட பாடத்திட்டம்',
          detail: 'சுகாதாரம், தயாரிப்பு தேர்வு, வாடிக்கையாளர் ஆலோசனை மற்றும் சலூன் நடைமுறைகள் முழுமையாக.',
        },
        {
          title: 'தனிப்பட்ட வழிகாட்டுதல்',
          detail: 'ஒவ்வொரு மாணவரும் தன்னம்பிக்கை பெற நேரடி பயிற்சியாளர் ஆலோசனை.',
        },
      ],
      enrolCta: 'சேர்க்கை / ஆலோசனை முன்பதிவு',
      whatsappEnquiry: 'வாட்ஸ்அப்பில் பாட விவரம்',
      curriculumLabel: 'முக்கிய பாடப்பகுதிகள்',
    },
    booking: {
      kicker: 'நேரடி முன்பதிவு நேரம் · காலை 9:00 – இரவு 9:00',
      title: 'உங்கள் நேரத்தை முன்பதிவு செய்யுங்கள்',
      subtitle:
        'ஐந்து எளிய படிகளில் உங்கள் விருப்பமான நேரத்தைத் தேர்வு செய்யுங்கள். வாட்ஸ்அப் உறுதிப்படுத்தல் மற்றும் 24 மணி / 2 மணி நேர நினைவூட்டல்கள் அடங்கும்.',
      step1: 'சேவை',
      step2: 'தேதி',
      step3: 'நேரம்',
      step4: 'விவரம்',
      step5: 'உறுதி',
      selectServicePrompt: '1. சேவை அல்லது பயிற்சி வகுப்பைத் தேர்வு செய்க',
      selectDatePrompt: '2. முன்பதிவு தேதியைத் தேர்வு செய்க',
      selectSlotPrompt: '3. காலியாக உள்ள நேரத்தைத் தேர்வு செய்க',
      enterDetailsPrompt: '4. உங்கள் தொடர்பு விவரங்களை உள்ளிடவும்',
      fullNameLabel: 'முழுப் பெயர்',
      fullNamePlaceholder: 'உங்கள் பெயரை உள்ளிடவும்',
      phoneLabel: 'வாட்ஸ்அப் மொபைல் எண்',
      phonePlaceholder: '+91 98765 43210',
      phoneHelper: 'முன்பதிவு உறுதிப்படுத்தல் மற்றும் 24 மணி / 2 மணி நேர வாட்ஸ்அப் நினைவூட்டல்களுக்கு.',
      notesLabel: 'குறிப்புகள் (விருப்பம்)',
      notesPlaceholder: 'தேர்ந்தெடுத்த சேவைகள், புடவை நிறம் அல்லது கூடுதல் தகவல்...',
      confirmCta: 'முன்பதிவை உறுதி செய்',
      lockingCta: 'நேரம் பதிவு செய்யப்படுகிறது...',
      available: 'காலி',
      selected: 'தேர்ந்தெடுக்கப்பட்டது',
      onHold: 'காத்திருப்பு',
      booked: 'முன்பதிவானது',
      passed: 'கடந்தது',
      studioClosed: 'மூடியுள்ளது',
      errSelectSlot: 'முதலில் காலியாக உள்ள ஒரு நேரத்தைத் தேர்வு செய்யவும்.',
      errPastSlot: 'இந்த நேரம் ஏற்கனவே கடந்துவிட்டது. வரவிருக்கும் நேரத்தைத் தேர்வு செய்க.',
      errSlotTaken: 'இந்த நேரம் இப்போது பதிவு செய்யப்பட்டுவிட்டது. வேறொரு நேரத்தைத் தேர்வு செய்க.',
      errName: 'உங்கள் முழுப் பெயரை உள்ளிடவும் (குறைந்தது 2 எழுத்துகள்).',
      errPhone: 'சரியான 10 இலக்க வாட்ஸ்அப் மொபைல் எண்ணை உள்ளிடவும்.',
      confirmedTitle: 'உங்கள் நேரம் பதிவு செய்யப்பட்டது',
      confirmedBadge: 'படி 5 நிறைவு · உடனடி முன்பதிவு',
      notifyWhatsappCta: 'வாட்ஸ்அப்பில் ஸ்டுடியோவுக்குத் தெரிவி',
      bookAnotherCta: 'மற்றொரு நேரம் முன்பதிவு செய்',
      ownerPortalLink: 'உரிமையாளர் நிர்வாகம்',
      startHourBadge: 'தொடக்கம்',
      autoLinkedBadge: 'தானாக இணைக்கப்பட்டது',
      needsConsecutiveLabel: 'தொடர் நேரம் தேவை',
      closesAtNineLabel: 'இரவு 9:00 மூடும்',
      errBlockTaken: 'தேர்ந்தெடுத்த தொடர் நேரங்களில் ஒன்று இப்போது பதிவு செய்யப்பட்டுவிட்டது. வேறொரு நேரத்தைத் தேர்வு செய்க.',
      autoMultiSlotPrefix: 'தொடர் நேரங்கள் தானாக ஒதுக்கப்படும்',
      singleSlotFitPrefix: '1 மணி நேரத்தில் அடங்கும் (1 மணி 15 நிமிடம் வரை)',
      bagSelectionLabel: 'உங்கள் சேவைப் பட்டியலிலிருந்து',
      switchToSingleService: 'ஒற்றை சேவைக்கு மாறு',
    },
    contact: {
      kicker: 'BE BLUSH-ஐ அணுகவும்',
      title: 'தொடர்பு & ஸ்டுடியோ முகவரி',
      subtitle:
        'ஆம்பூர் கிருஷ்ணாபுரம் எஸ்.கே. ரோடு ஸ்டுடியோவை நேரில் அணுகவும் அல்லது தொலைபேசி மற்றும் வாட்ஸ்அப்பில் தொடர்பு கொள்ளவும்.',
      addressLabel: 'சலூன் & அகாடமி முகவரி',
      hoursLabel: 'வேலை நேரம்',
      hoursValue: 'தினமும் காலை 9:00 – இரவு 9:00 (நேரடி முன்பதிவு)',
      phoneLabel: 'தொலைபேசி & நேரடி முன்பதிவு',
      whatsappLabel: 'வாட்ஸ்அப்பில் உரையாடு',
      formTitle: 'விசாரணை அனுப்பவும்',
      formSubtitle: 'மணப்பெண் தேதி, சேவை விவரம் அல்லது அகாடமி வகுப்புகள் பற்றி கேளுங்கள்.',
      nameLabel: 'முழுப் பெயர்',
      phoneFieldLabel: 'தொலைபேசி / வாட்ஸ்அப் எண்',
      serviceFieldLabel: 'சேவை அல்லது பயிற்சி',
      servicePlaceholder: 'சேவை அல்லது பயிற்சியைத் தேர்வு செய்க',
      messageLabel: 'செய்தி',
      messagePlaceholder: 'திருமண தேதி, சேவை விருப்பம் அல்லது கேள்வியை எழுதுங்கள்...',
      submitCta: 'விசாரணை அனுப்பு',
      cancelCta: 'அழி',
      successPrefix: 'நன்றி,',
      sendAnother: 'மற்றொன்று அனுப்பு',
      errName: 'உங்கள் முழுப் பெயரை உள்ளிடவும்.',
      errPhone: 'சரியான 10 இலக்க தொலைபேசி எண்ணை உள்ளிடவும்.',
      errService: 'ஒரு சேவை அல்லது பயிற்சியைத் தேர்வு செய்யவும்.',
    },
    footer: {
      description:
        'ஆம்பூர் கிருஷ்ணாபுரத்தில் நவீன அழகு சலூன் மற்றும் தொழில்முறை அழகுக்கலை அகாடமி.',
      quickLinksTitle: 'வழிகாட்டி',
      servicesTitle: 'சலூன் & அகாடமி',
      contactTitle: 'தொடர்பு',
      portalsTitle: 'மேலாண்மை பக்கங்கள்',
      copyright: '© 2026 BE BLUSH Beauty Salon & Academy. அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.',
      privacy: 'தனியுரிமைக் கொள்கை',
      terms: 'சேவை விதிமுறைகள்',
    },
  },
};
