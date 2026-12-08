export type AppRoute = 'onboarding' | 'review' | 'home' | 'gallery' | 'slots' | 'admin';
export type OfferingTab = 'salon' | 'academy';
export type GalleryCategory = 'all' | 'bridal' | 'reception' | 'academy' | 'skinhair';

export interface SalonService {
  id: string;
  title: string;
  tag: string;
  priceLabel: string;
  priceValue: number | null;
  description: string;
  image: string;
  imageAlt: string;
  whatsappText: string;
  inquiryValue: string;
  duration: string;
  highlights: string[];
}

export interface AcademyCourse {
  id: string;
  title: string;
  tier: string;
  duration: string;
  tuitionLabel: string;
  description: string;
  checklist: string[];
  whatsappText: string;
  inquiryValue: string;
  highlights: string[];
}

export interface Testimonial {
  id: string;
  quote: string;
  name: string;
  role: string;
  initials: string;
  avatarTone: 'primary' | 'secondary' | 'tertiary';
}

export interface GalleryLook {
  id: string;
  title: string;
  kicker: string;
  category: Exclude<GalleryCategory, 'all'>;
  categoryLabel: string;
  description: string;
  priceLabel: string;
  priceNumeric: number;
  priceUnitLabel: string;
  rating: number;
  reviewCount: number;
  location: string;
  finishBadge: string;
  durationOrTier: string;
  image?: string;
  customVisual?: 'eye-artistry' | 'bridal-drape' | 'skin-ritual';
  imageAlt: string;
  inclusions: string[];
  inquiryValue: string;
  whatsappText: string;
}

export const HERO_IMAGE = {
  src: '/src/assets/images/hero_bridal_portrait_1796104924796.jpg',
  alt: 'South Indian bride styled with luminous airbrush makeup, soft smokey rose tones, antique temple gold necklace and jasmine hair jada in warm studio lighting.',
};

export const SALON_SERVICES: SalonService[] = [
  {
    id: 'hd-bridal',
    title: 'HD Bridal Makeup',
    tag: 'Couture Bridal',
    priceLabel: '₹25,000',
    priceValue: 25000,
    description:
      'Airbrush and HD traditional looks with long-wearing base formulation, bridal draping, jewelry setting, and 14-hour dewy glow guarantee.',
    image: '/src/assets/images/bridal_gold_silk_saree_1796104924799.jpg',
    imageAlt:
      'Traditional South Indian bride styled in Kanchipuram gold silk saree with antique temple jewelry and luminous HD bridal makeup.',
    whatsappText: "Hi BE BLUSH, I'm interested in HD Bridal Makeup.",
    inquiryValue: 'hd-bridal',
    duration: '3.5 Hours',
    highlights: [
      'Waterproof & sweat-resistant HD airbrush finish',
      'Authentic saree/lehenga box-folding & draping',
      'Temple jewellery & fresh jasmine veni setting',
    ],
  },
  {
    id: 'hydrafacial',
    title: 'HydraFacial Glow',
    tag: 'Clinical Facial',
    priceLabel: '₹3,500',
    priceValue: 3500,
    description:
      'Multi-step medical dermabrasion, pore vacuuming, deep serum infusion, and LED phototherapy for instant glass-skin radiance.',
    image: '/src/assets/images/korean_hydrafacial_spa_1796104926601.jpg',
    imageAlt:
      'Aesthetic skincare treatment session showing HydraFacial vortex infusion wand gliding over radiant skin.',
    whatsappText: "Hi BE BLUSH, I'm interested in HydraFacial Glow.",
    inquiryValue: 'hydrafacial',
    duration: '90 Mins',
    highlights: [
      'Aqua-vortex gentle exfoliation & pore extraction',
      'Hyaluronic & botanical peptide serum infusion',
      'Zero downtime pre-bridal glass skin boost',
    ],
  },
  {
    id: 'keratin',
    title: 'Keratin Treatment',
    tag: 'Hair Spa',
    priceLabel: 'Custom',
    priceValue: null,
    description:
      'Formaldehyde-free protein bonding treatment providing intensive frizz control, thermal resistance, and reflective mirror-shine finish.',
    image: '/src/assets/images/reception_floral_bun_1796104927102.jpg',
    imageAlt:
      'Opulent glossy dark hair styling with cascading curls and floral bun accents in warm salon lighting.',
    whatsappText: "Hi BE BLUSH, I'm interested in Keratin Hair Treatment.",
    inquiryValue: 'keratin',
    duration: '2.5 Hours',
    highlights: [
      'Formaldehyde-free botanical keratin infusion',
      'Up to 4 months frizz-free smoothness',
      'Post-care sulfate-free maintenance consultation',
    ],
  },
  {
    id: 'cosmetology-track',
    title: 'Cosmetology Track',
    tag: '16-Day Masterclass',
    priceLabel: 'EMI Available',
    priceValue: 35000,
    description:
      'Complete skincare, trichology, salon protocol, and client consultation mastery under 17-year mentor guidance.',
    image: '/src/assets/images/academy_bridal_mentorship_1796104926756.jpg',
    imageAlt:
      'Senior cosmetology mentor guiding an academy student on a live bridal model in front of illuminated vanity mirrors.',
    whatsappText: "Hi BE BLUSH, I'm interested in Advanced Cosmetology Masterclass.",
    inquiryValue: 'cosmetology-course',
    duration: '16 Days',
    highlights: [
      '100% live model practical training',
      'Government-recognized certification',
      '0% interest easy EMI installment plans',
    ],
  },
];

export const ACADEMY_COURSES: AcademyCourse[] = [
  {
    id: 'master-bridal',
    title: 'Master Bridal Artistry',
    tier: 'Professional Diploma',
    duration: '30 Days',
    tuitionLabel: '₹45,000',
    description:
      'Airbrush makeup, South Indian traditional drapes, dupatta styling, flower setting, and bridal portrait photography prep.',
    checklist: [
      'Live Model Practicals',
      'Professional Vanity Kit Included',
      '0% Interest EMI Available',
    ],
    whatsappText: "Hi BE BLUSH, I'm interested in Master Bridal Artistry.",
    inquiryValue: 'master-bridal',
    highlights: [
      'Complete South Indian, Christian & Reception bridal looks',
      'High-fashion portfolio photoshoot with pro lighting',
      'Freelance pricing & client consultation playbook',
    ],
  },
  {
    id: 'advanced-cosmetology',
    title: 'Advanced Cosmetology',
    tier: 'Certification',
    duration: '16 Days',
    tuitionLabel: '₹35,000',
    description:
      'Comprehensive skin analysis, micro-exfoliation treatments, chemical peels basics, anti-aging therapies, and sterilization protocols.',
    checklist: [
      'Clinical Device Operation',
      'Government Recognized Certificate',
      'Salon Management Modules',
    ],
    whatsappText: "Hi BE BLUSH, I'm interested in Advanced Cosmetology Course.",
    inquiryValue: 'cosmetology-course',
    highlights: [
      'HydraFacial & dermal infusion device calibration',
      'Skin undertone & dermatological safety training',
      'Hands-on salon hygiene & client workflow setup',
    ],
  },
  {
    id: 'pro-hair-architecture',
    title: 'Pro Hair Architecture',
    tier: 'Crash Course',
    duration: '7 Days',
    tuitionLabel: '₹18,000',
    description:
      'Structural hair styling, luxury bridal updos, textured waves, international chemical straightening, and salon safety.',
    checklist: [
      'Dummy + Live Model Sessions',
      'Tool Kit Guidance',
      'Placement Support',
    ],
    whatsappText: "Hi BE BLUSH, I'm interested in Pro Hair Architecture.",
    inquiryValue: 'hair-arch',
    highlights: [
      'South Indian temple jada & fresh flower weaving',
      'Messy textured reception buns & hair extensions',
      'Thermal styling & humidity-proof setting sprays',
    ],
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    id: 't1',
    quote:
      'BE BLUSH made me look like a dream on my wedding day. The airbrush makeup stayed flawless for 12 hours straight without a single smudge!',
    name: 'Priya Ramesh',
    role: 'Bride, Ambur',
    initials: 'PR',
    avatarTone: 'primary',
  },
  {
    id: 't2',
    quote:
      'The 16-day makeup masterclass gave me the hands-on confidence to start my own freelance bridal studio. Best academy in Ambur!',
    name: 'Fathima Zohra',
    role: 'Academy Graduate',
    initials: 'FZ',
    avatarTone: 'secondary',
  },
  {
    id: 't3',
    quote:
      'Absolute luxury salon experience in Krishnapuram. Their HydraFacial treatment is pure magic for glowing, revitalized skin.',
    name: 'Divya Sundar',
    role: 'Regular Client, Ambur',
    initials: 'DS',
    avatarTone: 'tertiary',
  },
];

export const GALLERY_ITEMS: GalleryLook[] = [
  {
    id: 'look-1',
    title: 'Royal Gold Silk Saree Reception Makeup',
    kicker: 'Traditional Couture',
    category: 'bridal',
    categoryLabel: 'Bridal',
    description:
      'South Indian Traditional Bridal Look featuring sculpted temple jewellery styling, authentic fresh flower braid assembly, and waterproof dewy complexion.',
    priceLabel: '₹25,000',
    priceNumeric: 25000,
    priceUnitLabel: 'Starting Package',
    rating: 4.9,
    reviewCount: 118,
    location: 'S.K. Road Studio, Ambur',
    finishBadge: 'HD Finish',
    durationOrTier: '3.5 Hours',
    image: '/src/assets/images/bridal_gold_silk_saree_1796104924799.jpg',
    imageAlt:
      'Editorial portrait of a radiant South Indian bride in a rich crimson and pure royal gold silk Kanchipuram saree with temple jewellery and jasmine veni.',
    inclusions: [
      'Full HD sweat-resistant bridal base & skin prep',
      'Traditional Kanchipuram saree pre-pleating & pinning',
      'Temple jewellery placement & jasmine veni setting',
      'Complimentary touch-up lip & blotting kit',
    ],
    inquiryValue: 'hd-bridal',
    whatsappText:
      "Hi BE BLUSH, I'd like details on the Royal Gold Silk Saree Bridal Makeup package.",
  },
  {
    id: 'look-2',
    title: 'Modern Pastel Christian Wedding Makeover',
    kicker: 'Contemporary Chic',
    category: 'bridal',
    categoryLabel: 'Bridal',
    description:
      'Contemporary Pastel Lehengas and White Gown couture with Airbrush Finish, featherlight lashes, seamless contouring, and luminous glass skin prep.',
    priceLabel: '₹28,000',
    priceNumeric: 28000,
    priceUnitLabel: 'Signature Package',
    rating: 5.0,
    reviewCount: 94,
    location: 'Ambur Studio Flagship',
    finishBadge: 'Airbrush Pro',
    durationOrTier: '4 Hours',
    image: '/src/assets/images/bridal_pastel_christian_1796104925420.jpg',
    imageAlt:
      'Modern bridal makeup portrait featuring pastel blush embroidered gown, delicate veil, airbrush glass-skin finish, and textured low bun.',
    inclusions: [
      'Silicone-based HD airbrush complexion misting',
      'Soft champagne smokey eye & mink lash customization',
      'Cathedral veil anchoring & pearl pin styling',
      'Pre-wedding skincare & hydration prep session',
    ],
    inquiryValue: 'hd-bridal',
    whatsappText:
      "Hi BE BLUSH, I'm interested in the Modern Pastel Christian Wedding Makeover.",
  },
  {
    id: 'look-3',
    title: 'Professional Bridal Artistry Portfolio Shoot',
    kicker: 'Vocational Career Course',
    category: 'academy',
    categoryLabel: 'Academy',
    description:
      'Live Model Training by Senior Mentors with 100% Practical Focus, commercial photoshoot portfolio curation, and makeup vanity kit included.',
    priceLabel: '₹45,000',
    priceNumeric: 45000,
    priceUnitLabel: 'Course Tuition',
    rating: 4.9,
    reviewCount: 210,
    location: 'Krishnapuram Campus',
    finishBadge: 'Govt Recognized',
    durationOrTier: '30-Day Diploma',
    image: '/src/assets/images/academy_bridal_mentorship_1796104926756.jpg',
    imageAlt:
      'Senior cosmetology instructor mentoring an academy student working on a live bridal model under vanity mirror lights.',
    inclusions: [
      '100% hands-on practical training on live models',
      'Curated pro makeup brush & palette starter vanity',
      'Edited high-resolution bridal portfolio shoot',
      '0% interest EMI options & studio launch mentorship',
    ],
    inquiryValue: 'master-bridal',
    whatsappText:
      "Hi BE BLUSH, I'd like the syllabus for the Professional Bridal Artistry Diploma.",
  },
  {
    id: 'look-4',
    title: 'Signature Korean HydraFacial Treatment',
    kicker: 'Clinical Skin Ritual',
    category: 'skinhair',
    categoryLabel: 'Glow',
    description:
      'Multi-Step Deep Cleansing, micro-exfoliation, oxygen infusion, and intensive hydration facial tailored specifically for prospective brides.',
    priceLabel: '₹3,500',
    priceNumeric: 3500,
    priceUnitLabel: 'Single Session',
    rating: 4.8,
    reviewCount: 162,
    location: 'Krishnapuram Branch',
    finishBadge: '90 Mins',
    durationOrTier: 'Clinical Protocol',
    image: '/src/assets/images/korean_hydrafacial_spa_1796104926601.jpg',
    imageAlt:
      'Client receiving a Signature Korean HydraFacial treatment with aqua dermal infuser in a serene clinic room.',
    inclusions: [
      'Ultrasonic pore cleansing & gentle fruit-acid peel',
      'Aqua-vortex botanical serum & hyaluronic infusion',
      'Cooling cryo-wand lymphatic sculpting massage',
      'Red/amber LED phototherapy barrier recovery',
    ],
    inquiryValue: 'hydrafacial',
    whatsappText:
      "Hi BE BLUSH, I'd like to book a Signature Korean HydraFacial session.",
  },
  {
    id: 'look-5',
    title: 'Reception Floral Bun and Hair Extensions',
    kicker: 'Couture Hair Craft',
    category: 'reception',
    categoryLabel: 'Reception',
    description:
      'Long-Lasting Soft Curls and Cascading Floral Bun Styling incorporating 100% human hair extensions, anti-humidity hold, and organic fragrant blossoms.',
    priceLabel: '₹6,500',
    priceNumeric: 6500,
    priceUnitLabel: 'Artistry Fee',
    rating: 4.9,
    reviewCount: 86,
    location: 'Ambur Studio',
    finishBadge: 'Real Flowers',
    durationOrTier: '90 Mins',
    image: '/src/assets/images/reception_floral_bun_1796104927102.jpg',
    imageAlt:
      'Detailed back-view of an opulent bridal reception floral bun adorned with baby breath and pastel pink roses.',
    inclusions: [
      'Custom textured low bun with 3D volume padding',
      '100% human hair extensions blended to match tone',
      'Fresh baby breath, pastel roses & pearl hairpins',
      'Anti-humidity gloss lock for 12+ hour hold',
    ],
    inquiryValue: 'hair-arch',
    whatsappText:
      "Hi BE BLUSH, I'm interested in Reception Floral Bun and Hair Extensions styling.",
  },
  {
    id: 'look-6',
    title: 'HD Cut Crease Eye Makeup Student Workshop',
    kicker: 'Professional Masterclass',
    category: 'academy',
    categoryLabel: 'Academy',
    description:
      'Student Hands-On Practice Session with Easy EMI Options Available. Master color theory, precision blending, and symmetrical cut-crease techniques.',
    priceLabel: '₹35,000',
    priceNumeric: 35000,
    priceUnitLabel: 'Course Fee',
    rating: 5.0,
    reviewCount: 140,
    location: 'Ambur Academy Wing',
    finishBadge: 'Advanced Tier',
    durationOrTier: 'EMI from ₹2,900/mo',
    customVisual: 'eye-artistry',
    imageAlt:
      'Editorial illustration of precision rose-gold cut crease eye artistry, fine blending brush, and cosmetic pigment palette.',
    inclusions: [
      'Color theory & undertone correction mastery',
      'Precision half-cut & full-cut crease glitter placement',
      'Waterproof gel liner & feathered brow sculpting',
      '16-day guided student assessment & certificate',
    ],
    inquiryValue: 'cosmetology-course',
    whatsappText:
      "Hi BE BLUSH, I'd like information on the HD Cut Crease Eye Makeup Workshop.",
  },
  // Additional paginated looks revealed on "Load More Looks"
  {
    id: 'look-7',
    title: 'Muhurtham Temple Jewellery & Jasmine Jada',
    kicker: 'Heritage Bridal',
    category: 'bridal',
    categoryLabel: 'Bridal',
    description:
      'Dawn muhurtham look crafted for humid South Indian wedding halls with matte-velvet skin, kohl-rimmed eyes, and heirloom temple ornaments.',
    priceLabel: '₹26,500',
    priceNumeric: 26500,
    priceUnitLabel: 'Muhurtham Package',
    rating: 5.0,
    reviewCount: 74,
    location: 'S.K. Road Studio, Ambur',
    finishBadge: 'Sweat-Proof',
    durationOrTier: '3.5 Hours',
    image: '/src/assets/images/hero_bridal_portrait_1796104924796.jpg',
    imageAlt:
      'Muhurtham bride wearing antique temple gold necklace, maang tikka, and full jasmine braided jada.',
    inclusions: [
      'Early-morning on-venue or studio bridal prep',
      'Humidity-shield primer & velvet matte HD base',
      'Full temple oddiyanam, haram & netti chutti setting',
    ],
    inquiryValue: 'hd-bridal',
    whatsappText:
      "Hi BE BLUSH, I'd like to enquire about the Muhurtham Temple Jewellery Bridal package.",
  },
  {
    id: 'look-8',
    title: 'Velvet Rose Reception Glam & Drape',
    kicker: 'Evening Couture',
    category: 'reception',
    categoryLabel: 'Reception',
    description:
      'Sculpted editorial cheekbones, soft rose-bronze shimmer lids, and architectural silk pleating designed for evening stage lighting.',
    priceLabel: '₹22,000',
    priceNumeric: 22000,
    priceUnitLabel: 'Reception Package',
    rating: 4.9,
    reviewCount: 68,
    location: 'Ambur Studio Flagship',
    finishBadge: 'Flash-Safe HD',
    durationOrTier: '3 Hours',
    image: '/src/assets/images/bridal_pastel_christian_1796104925420.jpg',
    imageAlt:
      'Evening reception makeup look with luminous sculpted glow and soft rose-bronze eye palette.',
    inclusions: [
      'Flash-photography tested flashback-free setting',
      'Soft bronzed contour & dewy rose-berry lip',
      'Reception lehenga or silk saree pinning',
    ],
    inquiryValue: 'hd-bridal',
    whatsappText:
      "Hi BE BLUSH, I'm interested in the Velvet Rose Reception Glam package.",
  },
  {
    id: 'look-9',
    title: 'Botanical Keratin Mirror-Shine Hair Revival',
    kicker: 'Restorative Hair Care',
    category: 'skinhair',
    categoryLabel: 'Skin & Hair',
    description:
      'Intensive protein smoothing ritual designed to tame coarse curls and restore glass-like cuticle reflection prior to bridal week.',
    priceLabel: '₹5,500',
    priceNumeric: 5500,
    priceUnitLabel: 'Starting Rate',
    rating: 4.8,
    reviewCount: 91,
    location: 'Krishnapuram Branch',
    finishBadge: 'Formaldehyde-Free',
    durationOrTier: '2.5 Hours',
    image: '/src/assets/images/reception_floral_bun_1796104927102.jpg',
    imageAlt:
      'Glossy healthy hair waves after keratin protein bonding treatment.',
    inclusions: [
      'Scalp & porosity diagnostic consultation',
      'Botanical keratin sealing & thermal infusion',
      'Complimentary clarifying pre-wash & trim check',
    ],
    inquiryValue: 'keratin',
    whatsappText:
      "Hi BE BLUSH, I'd like to book a Botanical Keratin Hair Revival consultation.",
  },
];

export const INQUIRY_OPTIONS = [
  { value: 'hd-bridal', label: 'HD / Airbrush Bridal Makeup' },
  { value: 'hydrafacial', label: 'HydraFacial Glow Therapy' },
  { value: 'keratin', label: 'Keratin Hair Restoration' },
  { value: 'master-bridal', label: 'Master Bridal Artistry Course (30 Days)' },
  { value: 'cosmetology-course', label: 'Advanced Cosmetology (16 Days)' },
  { value: 'hair-arch', label: 'Pro Hair Architecture (7 Days)' },
];
