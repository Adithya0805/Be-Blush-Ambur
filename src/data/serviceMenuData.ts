export type ServiceCategoryId =
  | 'makeup'
  | 'skincare'
  | 'hair'
  | 'spa'
  | 'threading'
  | 'handfoot'
  | 'nailart'
  | 'additional';

export type WaxingVariantId = 'hot' | 'flavour' | 'rollon';

export interface MenuServiceItem {
  id: string;
  name: string;
  price: number;
  priceDisplay: string;
  qualifier?: string;
  isOnwards?: boolean;
  bookingServiceId: string;
  waxingVariant?: WaxingVariantId;
}

export interface ServiceSubgroup {
  id: string;
  title: string;
  subtitle?: string;
  items: MenuServiceItem[];
  isWaxingGroup?: boolean;
}

export interface ServiceCategory {
  id: ServiceCategoryId;
  shortLabel: string;
  title: string;
  tagline: string;
  image?: string;
  imageAlt?: string;
  subgroups: ServiceSubgroup[];
}

export const SERVICE_MENU_CATEGORIES: ServiceCategory[] = [
  {
    id: 'makeup',
    shortLabel: 'Makeup & Draping',
    title: 'Makeup, Saree Draping & Hair Styling',
    tagline:
      'From everyday party glam to 14-hour South Indian bridal airbrush finishes, Kanchipuram box-pleating, and reception updos.',
    image: '/src/assets/images/bridal_gold_silk_saree_1796104924799.jpg',
    imageAlt: 'South Indian bride in gold Kanchipuram silk saree with HD bridal makeup at BE BLUSH Ambur',
    subgroups: [
      {
        id: 'makeup-tiers',
        title: 'Makeup Artistry',
        subtitle: 'All bridal and party finishes tailored to Ambur lighting and humidity',
        items: [
          { id: 'mk-kids', name: 'Kids Makeup', price: 2500, priceDisplay: '₹2,500', bookingServiceId: 'hd-bridal' },
          { id: 'mk-party', name: 'Party Makeup', price: 3000, priceDisplay: '₹3,000', bookingServiceId: 'hd-bridal' },
          { id: 'mk-classic', name: 'Classic Makeup', price: 5000, priceDisplay: '₹5,000', bookingServiceId: 'hd-bridal' },
          { id: 'mk-hd', name: 'HD Makeup', price: 10000, priceDisplay: '₹10,000', bookingServiceId: 'hd-bridal' },
          { id: 'mk-goddess', name: 'Goddess Makeup', price: 15000, priceDisplay: '₹15,000', bookingServiceId: 'hd-bridal' },
          { id: 'mk-glassy', name: 'Glassy Makeup', price: 15000, priceDisplay: '₹15,000', bookingServiceId: 'hd-bridal' },
          { id: 'mk-signature', name: 'Signature Makeup', price: 18000, priceDisplay: '₹18,000', bookingServiceId: 'hd-bridal' },
          { id: 'mk-nomakeup', name: 'No Makeup Look', price: 20000, priceDisplay: '₹20,000', bookingServiceId: 'hd-bridal' },
          { id: 'mk-dewy', name: 'Dewy Finish Makeup', price: 25000, priceDisplay: '₹25,000', bookingServiceId: 'hd-bridal' },
          { id: 'mk-celebrity', name: 'Celebrity Makeup', price: 28000, priceDisplay: '₹28,000', bookingServiceId: 'hd-bridal' },
          { id: 'mk-airbrush', name: 'Airbrush Makeup', price: 30000, priceDisplay: '₹30,000', bookingServiceId: 'hd-bridal' },
        ],
      },
      {
        id: 'saree-draping',
        title: 'Saree Draping & Pre-Pleating',
        subtitle: 'Crisp Kanchipuram box-folding and comfortable full-day pinning',
        items: [
          { id: 'sr-draping', name: 'Saree Draping', price: 500, priceDisplay: '₹500', bookingServiceId: 'hd-bridal' },
          {
            id: 'sr-prepleating',
            name: 'Saree Pre-Pleating',
            qualifier: 'Full Saree Ironing',
            price: 600,
            priceDisplay: '₹600',
            bookingServiceId: 'hd-bridal',
          },
          { id: 'sr-fluffy', name: 'Saree Fluffy Pleats', price: 800, priceDisplay: '₹800', bookingServiceId: 'hd-bridal' },
        ],
      },
      {
        id: 'hair-do-styling',
        title: 'Hair Do & Thermal Styling',
        subtitle: 'Bridal buns, temple jada prep, sleek ironing, and soft curls',
        items: [
          { id: 'hd-simple', name: 'Hair Do (Simple)', price: 1500, priceDisplay: '₹1,500', bookingServiceId: 'hair-arch' },
          { id: 'hd-advanced', name: 'Hair Do (Advanced)', price: 2500, priceDisplay: '₹2,500', bookingServiceId: 'hair-arch' },
          { id: 'hd-ironing', name: 'Ironing', price: 1000, priceDisplay: '₹1,000', bookingServiceId: 'hair-arch' },
          { id: 'hd-curling', name: 'Curling', price: 1300, priceDisplay: '₹1,300', bookingServiceId: 'hair-arch' },
        ],
      },
    ],
  },
  {
    id: 'skincare',
    shortLabel: 'Skin Care & Waxing',
    title: 'Skin Care, Advanced Facials, De-Tan & Waxing',
    tagline:
      'Clinical facials, Korean glass-skin hydration, full-body de-tan rituals, and hygienic Hot, Flavour, and Roll-On waxing.',
    image: '/src/assets/images/korean_hydrafacial_spa_1796104926601.jpg',
    imageAlt: 'Signature HydraFacial and clinical skin care ritual at BE BLUSH Ambur',
    subgroups: [
      {
        id: 'cleanups-facials',
        title: 'Clean-Ups & Classic Facials',
        items: [
          { id: 'sk-basic-cleanup', name: 'Basic Clean-Up', price: 600, priceDisplay: '₹600', bookingServiceId: 'hydrafacial' },
          { id: 'sk-adv-cleanup', name: 'Advanced Clean-Up', price: 750, priceDisplay: '₹750', bookingServiceId: 'hydrafacial' },
          { id: 'sk-cleanup-detan', name: 'Clean-Up & De-Tan', price: 850, priceDisplay: '₹850', bookingServiceId: 'hydrafacial' },
          { id: 'sk-detan-facial', name: 'De-Tan Facial', price: 1000, priceDisplay: '₹1,000', bookingServiceId: 'hydrafacial' },
          { id: 'sk-gold-facial', name: 'Gold Facial', price: 1200, priceDisplay: '₹1,200', bookingServiceId: 'hydrafacial' },
          { id: 'sk-acne-facial', name: 'Acne Facial', price: 2200, priceDisplay: '₹2,200', bookingServiceId: 'hydrafacial' },
          { id: 'sk-lightening-facial', name: 'Skin Lightening Facial', price: 2300, priceDisplay: '₹2,300', bookingServiceId: 'hydrafacial' },
          { id: 'sk-antiageing-facial', name: 'Anti-Ageing Facial', price: 2500, priceDisplay: '₹2,500', bookingServiceId: 'hydrafacial' },
          { id: 'sk-moroccan-facial', name: 'Moroccan Facial', price: 2700, priceDisplay: '₹2,700', bookingServiceId: 'hydrafacial' },
        ],
      },
      {
        id: 'advanced-facials',
        title: 'Advanced Clinical Facials',
        subtitle: 'Pre-bridal radiance and medical-grade vortex hydration',
        items: [
          { id: 'sk-korean-glass', name: 'Korean Glass Facial', price: 3000, priceDisplay: '₹3,000', bookingServiceId: 'hydrafacial' },
          { id: 'sk-bridal-facial', name: 'Bridal Facial', price: 3500, priceDisplay: '₹3,500', bookingServiceId: 'hydrafacial' },
          { id: 'sk-hydra-facial', name: 'Hydra Facial', price: 4000, priceDisplay: '₹4,000', bookingServiceId: 'hydrafacial' },
          { id: 'sk-adv-hydra', name: 'Advanced Hydra Facial', price: 6000, priceDisplay: '₹6,000', bookingServiceId: 'hydrafacial' },
        ],
      },
      {
        id: 'detan-rituals',
        title: 'De-Tan Treatments',
        items: [
          { id: 'dt-feet', name: 'Feet De-Tan', price: 150, priceDisplay: '₹150', bookingServiceId: 'hydrafacial' },
          { id: 'dt-underarms', name: 'Under Arms De-Tan', price: 200, priceDisplay: '₹200', bookingServiceId: 'hydrafacial' },
          { id: 'dt-back-bluelines', name: 'Back & Neck Bluelines De-Tan', price: 200, priceDisplay: '₹200', bookingServiceId: 'hydrafacial' },
          { id: 'dt-face-neck', name: 'Face & Neck De-Tan', price: 350, priceDisplay: '₹350', bookingServiceId: 'hydrafacial' },
          { id: 'dt-full-arms', name: 'Full Arms De-Tan', price: 450, priceDisplay: '₹450', bookingServiceId: 'hydrafacial' },
          { id: 'dt-half-legs', name: 'Half Legs De-Tan', price: 500, priceDisplay: '₹500', bookingServiceId: 'hydrafacial' },
          { id: 'dt-full-legs', name: 'Full Legs De-Tan', price: 750, priceDisplay: '₹750', bookingServiceId: 'hydrafacial' },
          { id: 'dt-full-body', name: 'Full Body De-Tan', price: 2600, priceDisplay: '₹2,600', bookingServiceId: 'hydrafacial' },
        ],
      },
      {
        id: 'waxing-all',
        title: 'Waxing Services',
        subtitle: 'Compare Hot Wax, Flavour Wax, and hygienic Roll-On Wax rates',
        isWaxingGroup: true,
        items: [
          // Hot Wax
          { id: 'wx-hot-upperlip', name: 'Upper Lip Waxing', qualifier: 'Hot Wax', waxingVariant: 'hot', price: 50, priceDisplay: '₹50', bookingServiceId: 'hydrafacial' },
          { id: 'wx-hot-chinsides', name: 'Chin & Sides Waxing', qualifier: 'Hot Wax', waxingVariant: 'hot', price: 80, priceDisplay: '₹80', bookingServiceId: 'hydrafacial' },
          { id: 'wx-hot-underarms', name: 'Underarms Waxing', qualifier: 'Hot Wax', waxingVariant: 'hot', price: 100, priceDisplay: '₹100', bookingServiceId: 'hydrafacial' },
          { id: 'wx-hot-face', name: 'Face Waxing', qualifier: 'Hot Wax', waxingVariant: 'hot', price: 250, priceDisplay: '₹250', bookingServiceId: 'hydrafacial' },
          { id: 'wx-hot-fullarms', name: 'Full Arms Waxing', qualifier: 'Hot Wax', waxingVariant: 'hot', price: 250, priceDisplay: '₹250', bookingServiceId: 'hydrafacial' },
          { id: 'wx-hot-halflegs', name: 'Half Legs Waxing', qualifier: 'Hot Wax', waxingVariant: 'hot', price: 250, priceDisplay: '₹250', bookingServiceId: 'hydrafacial' },
          { id: 'wx-hot-fulllegs', name: 'Full Legs Waxing', qualifier: 'Hot Wax', waxingVariant: 'hot', price: 350, priceDisplay: '₹350', bookingServiceId: 'hydrafacial' },
          { id: 'wx-hot-fullbody', name: 'Full Body Waxing', qualifier: 'Hot Wax', waxingVariant: 'hot', price: 1500, priceDisplay: '₹1,500', bookingServiceId: 'hydrafacial' },
          // Flavour Wax
          { id: 'wx-flv-upperlip', name: 'Upper Lip Waxing', qualifier: 'Flavour Wax', waxingVariant: 'flavour', price: 80, priceDisplay: '₹80', bookingServiceId: 'hydrafacial' },
          { id: 'wx-flv-chinsides', name: 'Chin & Sides Waxing', qualifier: 'Flavour Wax', waxingVariant: 'flavour', price: 100, priceDisplay: '₹100', bookingServiceId: 'hydrafacial' },
          { id: 'wx-flv-underarms', name: 'Underarms Waxing', qualifier: 'Flavour Wax', waxingVariant: 'flavour', price: 150, priceDisplay: '₹150', bookingServiceId: 'hydrafacial' },
          { id: 'wx-flv-face', name: 'Face Waxing', qualifier: 'Flavour Wax', waxingVariant: 'flavour', price: 280, priceDisplay: '₹280', bookingServiceId: 'hydrafacial' },
          { id: 'wx-flv-fullarms', name: 'Full Arms Waxing', qualifier: 'Flavour Wax', waxingVariant: 'flavour', price: 350, priceDisplay: '₹350', bookingServiceId: 'hydrafacial' },
          { id: 'wx-flv-halflegs', name: 'Half Legs Waxing', qualifier: 'Flavour Wax', waxingVariant: 'flavour', price: 400, priceDisplay: '₹400', bookingServiceId: 'hydrafacial' },
          { id: 'wx-flv-fulllegs', name: 'Full Legs Waxing', qualifier: 'Flavour Wax', waxingVariant: 'flavour', price: 750, priceDisplay: '₹750', bookingServiceId: 'hydrafacial' },
          { id: 'wx-flv-fullbody', name: 'Full Body Waxing', qualifier: 'Flavour Wax', waxingVariant: 'flavour', price: 2000, priceDisplay: '₹2,000', bookingServiceId: 'hydrafacial' },
          // Roll-On Wax
          { id: 'wx-rol-underarms', name: 'Underarms Waxing', qualifier: 'Roll-On Wax', waxingVariant: 'rollon', price: 200, priceDisplay: '₹200', bookingServiceId: 'hydrafacial' },
          { id: 'wx-rol-fullarms', name: 'Full Arms Waxing', qualifier: 'Roll-On Wax', waxingVariant: 'rollon', price: 400, priceDisplay: '₹400', bookingServiceId: 'hydrafacial' },
          { id: 'wx-rol-halflegs', name: 'Half Legs Waxing', qualifier: 'Roll-On Wax', waxingVariant: 'rollon', price: 450, priceDisplay: '₹450', bookingServiceId: 'hydrafacial' },
          { id: 'wx-rol-fulllegs', name: 'Full Legs Waxing', qualifier: 'Roll-On Wax', waxingVariant: 'rollon', price: 800, priceDisplay: '₹800', bookingServiceId: 'hydrafacial' },
          { id: 'wx-rol-fullbody', name: 'Full Body Waxing', qualifier: 'Roll-On Wax', waxingVariant: 'rollon', price: 2500, priceDisplay: '₹2,500', bookingServiceId: 'hydrafacial' },
        ],
      },
    ],
  },
  {
    id: 'hair',
    shortLabel: 'Hair Services',
    title: 'Haircuts, Colouring & Smoothing Treatments',
    tagline:
      'Precision cuts, dimensional global colour, scalp care, and shoulder-length Keratin, Hair Botox, and Nanoplastia smoothing.',
    image: '/src/assets/images/reception_floral_bun_1796104927102.jpg',
    imageAlt: 'Glossy luxury hair styling and smoothing artistry at BE BLUSH Ambur',
    subgroups: [
      {
        id: 'haircuts-styling',
        title: 'Haircuts & Styling',
        items: [
          { id: 'hr-fringe', name: 'Fringe Cut', price: 150, priceDisplay: '₹150', bookingServiceId: 'keratin' },
          { id: 'hr-kids', name: 'Kids Haircut', qualifier: 'Up to 5 Years', price: 250, priceDisplay: '₹250', bookingServiceId: 'keratin' },
          { id: 'hr-deep-cond', name: 'Deep Conditioning', price: 300, priceDisplay: '₹300', bookingServiceId: 'keratin' },
          { id: 'hr-straight', name: 'Straight Cut', price: 350, priceDisplay: '₹350', bookingServiceId: 'keratin' },
          { id: 'hr-ucut', name: 'U Cut', price: 400, priceDisplay: '₹400', bookingServiceId: 'keratin' },
          { id: 'hr-layer', name: 'Layer Cut', price: 600, priceDisplay: '₹600 onwards', isOnwards: true, bookingServiceId: 'keratin' },
          {
            id: 'hr-split',
            name: 'Hair Split (Trimming Damaged Tips)',
            qualifier: 'Depends on Length',
            price: 800,
            priceDisplay: '₹800',
            isOnwards: true,
            bookingServiceId: 'keratin',
          },
          { id: 'hr-adv-layer', name: 'Advanced Layer Cut', price: 1000, priceDisplay: '₹1,000 onwards', isOnwards: true, bookingServiceId: 'keratin' },
          { id: 'hr-creative', name: 'Creative Haircut', price: 1200, priceDisplay: '₹1,200 onwards', isOnwards: true, bookingServiceId: 'keratin' },
        ],
      },
      {
        id: 'hair-colouring',
        title: 'Hair Colouring',
        items: [
          { id: 'hc-highlights', name: 'Highlights', price: 230, priceDisplay: '₹230', bookingServiceId: 'keratin' },
          { id: 'hc-root-touchup', name: 'Root Touch-Up', price: 800, priceDisplay: '₹800', bookingServiceId: 'keratin' },
          { id: 'hc-full-colour', name: 'Full Hair Colour', price: 1800, priceDisplay: '₹1,800 onwards', isOnwards: true, bookingServiceId: 'keratin' },
          { id: 'hc-global-fashion', name: 'Global Fashion Colour', price: 2800, priceDisplay: '₹2,800 onwards', isOnwards: true, bookingServiceId: 'keratin' },
          { id: 'hc-global-highlights', name: 'Global Highlights', price: 3500, priceDisplay: '₹3,500', bookingServiceId: 'keratin' },
        ],
      },
      {
        id: 'hair-treatments',
        title: 'Hair Treatments',
        subtitle: 'Smoothing & protein therapy rates shown for shoulder-length hair',
        items: [
          { id: 'ht-dandruff', name: 'Dandruff Treatment', price: 1500, priceDisplay: '₹1,500', bookingServiceId: 'keratin' },
          { id: 'ht-hairfall', name: 'Hair Fall Treatment', price: 1600, priceDisplay: '₹1,600', bookingServiceId: 'keratin' },
          { id: 'ht-smoothening', name: 'Hair Smoothening', qualifier: 'Shoulder Length', price: 2700, priceDisplay: '₹2,700', bookingServiceId: 'keratin' },
          { id: 'ht-kerasmooth', name: 'Kera Smooth', qualifier: 'Shoulder Length', price: 3400, priceDisplay: '₹3,400', bookingServiceId: 'keratin' },
          { id: 'ht-keratin', name: 'Keratin Treatment', qualifier: 'Shoulder Length', price: 4300, priceDisplay: '₹4,300', bookingServiceId: 'keratin' },
          { id: 'ht-botox', name: 'Hair Botox', qualifier: 'Shoulder Length', price: 4700, priceDisplay: '₹4,700', bookingServiceId: 'keratin' },
          { id: 'ht-nanoplastia', name: 'Nanoplastia Treatment', qualifier: 'Shoulder Length', price: 6500, priceDisplay: '₹6,500', bookingServiceId: 'keratin' },
        ],
      },
    ],
  },
  {
    id: 'spa',
    shortLabel: 'Spa Therapy',
    title: 'Spa Therapy & Body Rituals',
    tagline:
      'Restorative head, back, and full-body massages, nourishing hair spa, and pre-wedding body polishing in a private suite.',
    subgroups: [
      {
        id: 'spa-rituals',
        title: 'Massages, Polishing & Full Body Therapy',
        items: [
          { id: 'sp-hand', name: 'Hand Massage', price: 350, priceDisplay: '₹350', bookingServiceId: 'hydrafacial' },
          { id: 'sp-foot', name: 'Foot Spa', price: 400, priceDisplay: '₹400', bookingServiceId: 'hydrafacial' },
          { id: 'sp-back-neck', name: 'Back & Neck Massage', price: 400, priceDisplay: '₹400', bookingServiceId: 'hydrafacial' },
          { id: 'sp-hotoil', name: 'Hot Oil Head Massage', price: 600, priceDisplay: '₹600', bookingServiceId: 'keratin' },
          { id: 'sp-hairspa', name: 'Hair Spa', price: 850, priceDisplay: '₹850', bookingServiceId: 'keratin' },
          { id: 'sp-pampering', name: 'Body Pampering', price: 1000, priceDisplay: '₹1,000', bookingServiceId: 'hydrafacial' },
          { id: 'sp-bodymassage', name: 'Body Massage', price: 2000, priceDisplay: '₹2,000', bookingServiceId: 'hydrafacial' },
          { id: 'sp-polishing', name: 'Body Polishing', price: 3000, priceDisplay: '₹3,000', bookingServiceId: 'hydrafacial' },
          { id: 'sp-fullbody', name: 'Full Body Therapy', price: 5000, priceDisplay: '₹5,000', bookingServiceId: 'hydrafacial' },
        ],
      },
    ],
  },
  {
    id: 'threading',
    shortLabel: 'Threading',
    title: 'Precision Threading',
    tagline: 'Gentle, balanced brow shaping and full-face threading with soothing post-care lotion.',
    subgroups: [
      {
        id: 'threading-items',
        title: 'Face & Brow Shaping',
        items: [
          { id: 'th-upperlips', name: 'Upper Lips Threading', price: 30, priceDisplay: '₹30', bookingServiceId: 'hydrafacial' },
          { id: 'th-forehead', name: 'Forehead Threading', price: 30, priceDisplay: '₹30', bookingServiceId: 'hydrafacial' },
          { id: 'th-chin', name: 'Chin Threading', price: 40, priceDisplay: '₹40', bookingServiceId: 'hydrafacial' },
          { id: 'th-sides', name: 'Sides Threading', price: 40, priceDisplay: '₹40', bookingServiceId: 'hydrafacial' },
          { id: 'th-eyebrow', name: 'Eyebrow Threading', price: 50, priceDisplay: '₹50', bookingServiceId: 'hydrafacial' },
          { id: 'th-fullface', name: 'Full Face Threading', price: 200, priceDisplay: '₹200', bookingServiceId: 'hydrafacial' },
        ],
      },
    ],
  },
  {
    id: 'handfoot',
    shortLabel: 'Hand & Foot Care',
    title: 'Hand & Foot Care',
    tagline: 'Classic, Spa, Candle Spa, and indulgent Ice Cream manicure and pedicure rituals.',
    subgroups: [
      {
        id: 'manicure-care',
        title: 'Nail Grooming & Manicures',
        items: [
          { id: 'hf-cutfile', name: 'Cut & File', price: 150, priceDisplay: '₹150', bookingServiceId: 'hydrafacial' },
          { id: 'hf-polish', name: 'Polish', price: 200, priceDisplay: '₹200', bookingServiceId: 'hydrafacial' },
          { id: 'hf-classic-mani', name: 'Classic Manicure', price: 500, priceDisplay: '₹500', bookingServiceId: 'hydrafacial' },
          { id: 'hf-spa-mani', name: 'Spa Manicure', price: 650, priceDisplay: '₹650', bookingServiceId: 'hydrafacial' },
          { id: 'hf-candle-mani', name: 'Candle Spa Manicure', price: 800, priceDisplay: '₹800', bookingServiceId: 'hydrafacial' },
          { id: 'hf-icecream-mani', name: 'Ice Cream Manicure', price: 1000, priceDisplay: '₹1,000', bookingServiceId: 'hydrafacial' },
        ],
      },
      {
        id: 'pedicure-care',
        title: 'Pedicure Rituals',
        items: [
          { id: 'hf-classic-pedi', name: 'Classic Pedicure', price: 700, priceDisplay: '₹700', bookingServiceId: 'hydrafacial' },
          { id: 'hf-spa-pedi', name: 'Spa Pedicure', price: 1000, priceDisplay: '₹1,000', bookingServiceId: 'hydrafacial' },
          { id: 'hf-candle-pedi', name: 'Candle Spa Pedicure', price: 1300, priceDisplay: '₹1,300', bookingServiceId: 'hydrafacial' },
          { id: 'hf-icecream-pedi', name: 'Ice Cream Pedicure', price: 1500, priceDisplay: '₹1,500', bookingServiceId: 'hydrafacial' },
        ],
      },
    ],
  },
  {
    id: 'nailart',
    shortLabel: 'Nail Art',
    title: 'Nail Art & Extensions',
    tagline: 'Long-wear gel polish, cat-eye shimmer, and custom bridal nail extensions.',
    subgroups: [
      {
        id: 'nailart-items',
        title: 'Gel Polish & Extensions',
        items: [
          { id: 'na-gelpolish', name: 'Only Gel Polish', price: 1200, priceDisplay: '₹1,200', bookingServiceId: 'hd-bridal' },
          { id: 'na-ext-polish', name: 'Extension with Polish', price: 1800, priceDisplay: '₹1,800', bookingServiceId: 'hd-bridal' },
          {
            id: 'na-ext-art',
            name: 'Extension Polish with Nail Art',
            price: 2000,
            priceDisplay: '₹2,000 onwards',
            isOnwards: true,
            bookingServiceId: 'hd-bridal',
          },
          { id: 'na-cateye', name: 'Cat Eye Polish', price: 3000, priceDisplay: '₹3,000', bookingServiceId: 'hd-bridal' },
          {
            id: 'na-longlasting',
            name: 'Long Lasting Extension Design with Nail Art',
            price: 3600,
            priceDisplay: '₹3,600',
            bookingServiceId: 'hd-bridal',
          },
        ],
      },
    ],
  },
  {
    id: 'additional',
    shortLabel: 'Additional',
    title: 'Additional Finishing Services',
    tagline: 'Quick salon touch-ups, blow-dry volume, layer setting, and soothing under-eye care.',
    subgroups: [
      {
        id: 'additional-items',
        title: 'Express Care & Blow Dry',
        items: [
          { id: 'ad-blastdry', name: 'Only Blast Dry', price: 200, priceDisplay: '₹200', bookingServiceId: 'keratin' },
          { id: 'ad-wash-blowdry', name: 'Hair Wash & Blow Dry', price: 450, priceDisplay: '₹450', bookingServiceId: 'keratin' },
          { id: 'ad-undereye', name: 'Under-Eye Care', price: 600, priceDisplay: '₹600', bookingServiceId: 'hydrafacial' },
          { id: 'ad-layersetting', name: 'Layer Setting', price: 600, priceDisplay: '₹600', bookingServiceId: 'keratin' },
        ],
      },
    ],
  },
];

export const ALL_MENU_SERVICES: Array<
  MenuServiceItem & { categoryId: ServiceCategoryId; categoryLabel: string; subgroupTitle: string }
> = SERVICE_MENU_CATEGORIES.flatMap((category) =>
  category.subgroups.flatMap((subgroup) =>
    subgroup.items.map((item) => ({
      ...item,
      categoryId: category.id,
      categoryLabel: category.shortLabel,
      subgroupTitle: subgroup.title,
    }))
  )
);
