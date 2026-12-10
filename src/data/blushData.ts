export type AppRoute =
  | 'onboarding'
  | 'review'
  | 'home'
  | 'about'
  | 'services'
  | 'bridal'
  | 'gallery'
  | 'academy'
  | 'contact'
  | 'slots'
  | 'admin';
export type OfferingTab = 'salon' | 'academy';
export type GalleryCategory =
  | 'all'
  | 'bridal'
  | 'hair'
  | 'skincare'
  | 'transformations'
  | 'salon';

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
  isReferenceSample?: boolean;
}

export const HERO_IMAGE = {
  src: '/src/assets/images/hero_bridal_portrait_1796104924796.jpg',
  alt: 'South Indian bride styled with luminous bridal makeup, antique temple gold necklace, and fresh jasmine hair styling.',
};

export const SALON_SERVICES: SalonService[] = [
  {
    id: 'hd-bridal',
    title: 'HD & Airbrush Bridal Makeup',
    tag: 'Bridal Artistry',
    priceLabel: '₹10,000 onwards',
    priceValue: 10000,
    description:
      'Personalised South Indian and contemporary bridal makeup with saree draping, jewellery placement, and long-wearing skin preparation.',
    image: '/src/assets/images/bridal_gold_silk_saree_1796104924799.jpg',
    imageAlt:
      'Traditional South Indian bride styled in silk saree with temple jewellery and luminous bridal makeup.',
    whatsappText: "Hi BE BLUSH, I'm interested in Bridal Makeup.",
    inquiryValue: 'hd-bridal',
    duration: '3 – 3.5 Hours',
    highlights: [
      'Skin-tone matched HD or airbrush complexion finish',
      'Traditional silk saree pre-pleating & pinning',
      'Jewellery & fresh floral hair setting',
    ],
  },
  {
    id: 'hydrafacial',
    title: 'Hydra Facial & Skin Glow',
    tag: 'Skin Care',
    priceLabel: '₹4,000',
    priceValue: 4000,
    description:
      'Multi-step deep cleansing, gentle exfoliation, hydration infusion, and calming barrier care tailored for pre-bridal and monthly skin health.',
    image: '/src/assets/images/korean_hydrafacial_spa_1796104926601.jpg',
    imageAlt:
      'Aesthetic skincare treatment session in a calm salon room.',
    whatsappText: "Hi BE BLUSH, I'm interested in Hydra Facial.",
    inquiryValue: 'hydrafacial',
    duration: '60 – 90 Mins',
    highlights: [
      'Deep pore cleansing & gentle exfoliation',
      'Targeted hydration serum infusion',
      'Suited for pre-bridal glow preparation',
    ],
  },
  {
    id: 'keratin',
    title: 'Keratin & Hair Styling',
    tag: 'Hair Services',
    priceLabel: '₹4,300',
    priceValue: 4300,
    description:
      'Shoulder-length Keratin smoothing, precision cuts, hair colouring, and event updos designed to leave hair manageable and glossy.',
    image: '/src/assets/images/reception_floral_bun_1796104927102.jpg',
    imageAlt:
      'Glossy styled dark hair with structured reception floral bun.',
    whatsappText: "Hi BE BLUSH, I'm interested in Keratin Hair Treatment.",
    inquiryValue: 'keratin',
    duration: '2 – 2.5 Hours',
    highlights: [
      'Frizz control and thermal protection',
      'Custom length consultation before service',
      'Aftercare guidance for lasting smoothness',
    ],
  },
  {
    id: 'cosmetology-track',
    title: 'Beauty Academy Courses',
    tag: 'Academy',
    priceLabel: 'From ₹18,000',
    priceValue: 18000,
    description:
      'Structured hands-on beauty education covering bridal makeup, cosmetology fundamentals, and professional hair architecture.',
    image: '/src/assets/images/academy_bridal_mentorship_1796104926756.jpg',
    imageAlt:
      'Beauty academy instructor mentoring a student at illuminated studio mirrors.',
    whatsappText: "Hi BE BLUSH, I'm interested in BE BLUSH Academy courses.",
    inquiryValue: 'cosmetology-course',
    duration: '7 – 30 Days',
    highlights: [
      'Guided live demonstration & practical sessions',
      'Structured course curriculum & kit guidance',
      'Counselling available at our Ambur campus',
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
      'Airbrush and HD bridal makeup, South Indian traditional saree draping, dupatta styling, flower setting, and client consultation workflow.',
    checklist: [
      'Hands-on Practical Sessions',
      'Vanity & Product Kit Guidance',
      'Instalment Discussion Available',
    ],
    whatsappText: "Hi BE BLUSH, I'm interested in Master Bridal Artistry.",
    inquiryValue: 'master-bridal',
    highlights: [
      'South Indian traditional, Muhurtham & Reception looks',
      'Saree pre-pleating, jewellery placement & flower setting',
      'Client consultation & freelance studio workflow basics',
    ],
  },
  {
    id: 'advanced-cosmetology',
    title: 'Advanced Cosmetology',
    tier: 'Structured Course',
    duration: '16 Days',
    tuitionLabel: '₹35,000',
    description:
      'Skin analysis, facial protocols, threading and waxing hygiene, hair care treatments, and day-to-day salon service standards.',
    checklist: [
      'Skin & Facial Protocol Practice',
      'Course Completion Certificate',
      'Salon Operations Fundamentals',
    ],
    whatsappText: "Hi BE BLUSH, I'm interested in Advanced Cosmetology Course.",
    inquiryValue: 'cosmetology-course',
    highlights: [
      'Skin type analysis & facial treatment routines',
      'Hygiene, sterilisation & safe client preparation',
      'Complete salon workflow & client communication',
    ],
  },
  {
    id: 'pro-hair-architecture',
    title: 'Pro Hair Architecture',
    tier: 'Focused Course',
    duration: '7 Days',
    tuitionLabel: '₹18,000',
    description:
      'Structural hair styling, bridal buns and jada preparation, textured waves, thermal styling, and salon safety fundamentals.',
    checklist: [
      'Dummy & Guided Practical Sessions',
      'Tool Selection Guidance',
      'Bridal & Event Hairstyling Focus',
    ],
    whatsappText: "Hi BE BLUSH, I'm interested in Pro Hair Architecture.",
    inquiryValue: 'hair-arch',
    highlights: [
      'Traditional bridal jada & fresh floral weaving',
      'Textured reception buns, curling & ironing techniques',
      'Humidity-resistant setting & hair preparation',
    ],
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    id: 't1',
    quote:
      'Personalised consultation, calm studio setting, and natural bridal finish that felt comfortable throughout the wedding functions.',
    name: 'Bridal Client Experience',
    role: 'Ambur, Tamil Nadu',
    initials: 'BB',
    avatarTone: 'primary',
  },
  {
    id: 't2',
    quote:
      'Hands-on practice sessions and step-by-step guidance helped build confidence in bridal draping and makeup application.',
    name: 'Academy Learner Experience',
    role: 'BE BLUSH Academy',
    initials: 'BA',
    avatarTone: 'secondary',
  },
  {
    id: 't3',
    quote:
      'Clean environment, transparent Ambur pricing, and attentive skin care rituals for everyday visits and special occasions.',
    name: 'Salon Guest Experience',
    role: 'Krishnapuram, Ambur',
    initials: 'BG',
    avatarTone: 'tertiary',
  },
];

export const GALLERY_ITEMS: GalleryLook[] = [
  {
    id: 'look-1',
    title: 'Traditional Silk Saree Bridal Makeup',
    kicker: 'Bridal Makeup',
    category: 'bridal',
    categoryLabel: 'Bridal Makeup',
    description:
      'South Indian Traditional Bridal Look featuring sculpted temple jewellery styling, authentic fresh flower braid assembly, and waterproof dewy complexion.',
    priceLabel: '₹25,000',
    priceNumeric: 25000,
    priceUnitLabel: 'Starting Package',
    rating: 4.9,
    reviewCount: 118,
    location: 'S.K. Road Studio, Ambur',
    finishBadge: 'HD Bridal',
    durationOrTier: '3.5 Hours',
    image: '/src/assets/images/bridal_gold_silk_saree_1796104924799.jpg',
    imageAlt:
      'Editorial portrait of a South Indian bride in a silk saree with temple jewellery and jasmine hair styling.',
    inclusions: [
      'Skin-tone matched HD bridal base & skin prep',
      'Traditional silk saree pre-pleating & pinning',
      'Temple jewellery placement & floral hair setting',
      'Touch-up consultation & finishing mist',
    ],
    inquiryValue: 'hd-bridal',
    whatsappText:
      "Hi BE BLUSH, I'd like details on the Traditional Silk Saree Bridal Makeup package.",
    isReferenceSample: true,
  },
  {
    id: 'look-2',
    title: 'Contemporary Pastel Bridal Makeover',
    kicker: 'Makeup Transformations',
    category: 'transformations',
    categoryLabel: 'Makeup Transformations',
    description:
      'Contemporary pastel gown and lehenga artistry with airbrush complexion finish, soft eye definition, and balanced lighting glow.',
    priceLabel: '₹28,000',
    priceNumeric: 28000,
    priceUnitLabel: 'Celebrity Package',
    rating: 5.0,
    reviewCount: 0,
    location: 'Krishnapuram, Ambur',
    finishBadge: 'Airbrush Finish',
    durationOrTier: '3.5 Hours',
    image: '/src/assets/images/bridal_pastel_christian_1796104925420.jpg',
    imageAlt:
      'Contemporary pastel bridal makeup portrait with soft glowing complexion and low bun.',
    inclusions: [
      'Airbrush complexion prep & seamless blending',
      'Soft champagne eye styling & natural lash placement',
      'Veil or dupatta anchoring & low bun styling',
      'Pre-event skin hydration preparation',
    ],
    inquiryValue: 'hd-bridal',
    whatsappText:
      "Hi BE BLUSH, I'm interested in the Contemporary Pastel Bridal Makeover.",
    isReferenceSample: true,
  },
  {
    id: 'look-3',
    title: 'BE BLUSH Studio & Academy Experience',
    kicker: 'Salon Experience',
    category: 'salon',
    categoryLabel: 'Salon Experience',
    description:
      'Guided beauty academy mentorship and calm studio environment at our Krishnapuram, Ambur salon and training wing.',
    priceLabel: '₹45,000',
    priceNumeric: 45000,
    priceUnitLabel: 'Master Bridal Course',
    rating: 4.9,
    reviewCount: 0,
    location: 'Krishnapuram, Ambur',
    finishBadge: '30-Day Course',
    durationOrTier: 'Academy Training',
    image: '/src/assets/images/academy_bridal_mentorship_1796104926756.jpg',
    imageAlt:
      'Beauty academy instructor mentoring a student at illuminated studio mirrors.',
    inclusions: [
      'Hands-on practical training in studio setting',
      'Product selection & vanity kit guidance',
      'Bridal consultation & styling workflow practice',
      'Direct trainer feedback sessions',
    ],
    inquiryValue: 'master-bridal',
    whatsappText:
      "Hi BE BLUSH, I'd like details on the Master Bridal Artistry course.",
    isReferenceSample: true,
  },
  {
    id: 'look-4',
    title: 'Hydra Facial & Pre-Bridal Skin Ritual',
    kicker: 'Skin Care',
    category: 'skincare',
    categoryLabel: 'Skin Care',
    description:
      'Multi-step deep cleansing, gentle exfoliation, and intensive hydration facial tailored for pre-bridal and monthly skin care.',
    priceLabel: '₹4,000',
    priceNumeric: 4000,
    priceUnitLabel: 'Single Session',
    rating: 4.8,
    reviewCount: 0,
    location: 'Krishnapuram, Ambur',
    finishBadge: 'Hydra Facial',
    durationOrTier: '60 – 90 Mins',
    image: '/src/assets/images/korean_hydrafacial_spa_1796104926601.jpg',
    imageAlt:
      'Client receiving a soothing Hydra Facial skin care treatment in a calm salon room.',
    inclusions: [
      'Gentle cleansing & pore preparation',
      'Hydrating serum & mask infusion',
      'Relaxing facial massage & barrier care',
      'Post-facial home care guidance',
    ],
    inquiryValue: 'hydrafacial',
    whatsappText:
      "Hi BE BLUSH, I'd like to book a Hydra Facial session.",
    isReferenceSample: true,
  },
  {
    id: 'look-5',
    title: 'Reception Floral Bun & Bridal Hair Styling',
    kicker: 'Hair Styling',
    category: 'hair',
    categoryLabel: 'Hair Styling',
    description:
      'Structured low floral buns, cascading curls, and bridal hair styling designed for lasting hold through evening celebrations.',
    priceLabel: '₹2,500',
    priceNumeric: 2500,
    priceUnitLabel: 'Advanced Hair Do',
    rating: 4.9,
    reviewCount: 0,
    location: 'Krishnapuram, Ambur',
    finishBadge: 'Floral Styling',
    durationOrTier: '60 – 90 Mins',
    image: '/src/assets/images/reception_floral_bun_1796104927102.jpg',
    imageAlt:
      'Back view of a structured bridal reception floral bun with fresh pastel blossoms.',
    inclusions: [
      'Textured low bun & volume anchoring',
      'Fresh flower placement & secure pinning',
      'Humidity-resistant setting finish',
      'Matched to saree or reception outfit neckline',
    ],
    inquiryValue: 'hair-arch',
    whatsappText:
      "Hi BE BLUSH, I'm interested in Reception Floral Bun & Bridal Hair Styling.",
    isReferenceSample: true,
  },
  {
    id: 'look-6',
    title: 'Precision Eye Artistry & Editorial Blending',
    kicker: 'Makeup Transformations',
    category: 'transformations',
    categoryLabel: 'Makeup Transformations',
    description:
      'Undertone correction, symmetrical eye blending, and custom lash work for party, reception, and bridal occasions.',
    priceLabel: '₹10,000',
    priceNumeric: 10000,
    priceUnitLabel: 'HD Makeup',
    rating: 5.0,
    reviewCount: 0,
    location: 'Krishnapuram, Ambur',
    finishBadge: 'Eye Artistry',
    durationOrTier: '2.5 Hours',
    customVisual: 'eye-artistry',
    imageAlt:
      'Editorial illustration of precision eye artistry, blending brush, and cosmetic palette.',
    inclusions: [
      'Custom undertone & eye-shape consultation',
      'Water-resistant eye definition & brow grooming',
      'Balanced complexion & lip colour pairing',
      'Comfortable lightweight wear',
    ],
    inquiryValue: 'hd-bridal',
    whatsappText:
      "Hi BE BLUSH, I'd like details on HD Makeup.",
    isReferenceSample: true,
  },
  {
    id: 'look-7',
    title: 'Muhurtham Temple Jewellery & Jasmine Jada',
    kicker: 'Bridal Makeup',
    category: 'bridal',
    categoryLabel: 'Bridal Makeup',
    description:
      'Early-morning South Indian muhurtham bridal look with velvet matte complexion, classic kohl eyes, and full temple ornament setting.',
    priceLabel: '₹25,000',
    priceNumeric: 25000,
    priceUnitLabel: 'Dewy Bridal Finish',
    rating: 5.0,
    reviewCount: 0,
    location: 'S.K. Road Studio, Ambur',
    finishBadge: 'Muhurtham Bridal',
    durationOrTier: '3.5 Hours',
    image: '/src/assets/images/hero_bridal_portrait_1796104924796.jpg',
    imageAlt:
      'Muhurtham bride wearing antique temple gold necklace and fresh jasmine braided jada.',
    inclusions: [
      'Early-morning bridal preparation',
      'Humidity-tested primer & balanced HD base',
      'Complete temple jewellery & floral jada setting',
    ],
    inquiryValue: 'hd-bridal',
    whatsappText:
      "Hi BE BLUSH, I'd like to enquire about Muhurtham Bridal Makeup.",
    isReferenceSample: true,
  },
  {
    id: 'look-8',
    title: 'Evening Reception Glam & Saree Draping',
    kicker: 'Salon Experience',
    category: 'salon',
    categoryLabel: 'Salon Experience',
    description:
      'Flash-ready evening reception makeup paired with crisp silk saree pre-pleating and comfortable box-folded draping.',
    priceLabel: '₹18,000',
    priceNumeric: 18000,
    priceUnitLabel: 'Signature Makeup',
    rating: 4.9,
    reviewCount: 0,
    location: 'Krishnapuram, Ambur',
    finishBadge: 'Reception Ready',
    durationOrTier: '3 Hours',
    image: '/src/assets/images/bridal_pastel_christian_1796104925420.jpg',
    imageAlt:
      'Evening reception makeup portrait with luminous finish and tailored styling.',
    inclusions: [
      'Photography-tested complexion setting',
      'Soft bronze & rose-gold eye finish',
      'Saree pre-pleating & neat shoulder pinning',
    ],
    inquiryValue: 'hd-bridal',
    whatsappText:
      "Hi BE BLUSH, I'm interested in Evening Reception Makeup & Saree Draping.",
    isReferenceSample: true,
  },
  {
    id: 'look-9',
    title: 'Keratin Smooth & Glossy Hair Care',
    kicker: 'Hair Styling',
    category: 'hair',
    categoryLabel: 'Hair Styling',
    description:
      'Keratin smoothing and hair spa treatments designed to reduce frizz and add smooth shine ahead of bridal events or everyday styling.',
    priceLabel: '₹4,300',
    priceNumeric: 4300,
    priceUnitLabel: 'Shoulder Length',
    rating: 4.8,
    reviewCount: 0,
    location: 'Krishnapuram, Ambur',
    finishBadge: 'Keratin Treatment',
    durationOrTier: '2.5 Hours',
    image: '/src/assets/images/reception_floral_bun_1796104927102.jpg',
    imageAlt:
      'Smooth glossy dark hair waves styled after keratin smoothing treatment.',
    inclusions: [
      'Hair texture & length consultation',
      'Keratin smoothing & thermal sealing',
      'Post-care wash & maintenance guidance',
    ],
    inquiryValue: 'keratin',
    whatsappText:
      "Hi BE BLUSH, I'd like to book a Keratin Hair Treatment.",
    isReferenceSample: true,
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
