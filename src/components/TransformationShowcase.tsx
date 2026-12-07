import React, { useState } from 'react';
import { motion } from 'motion/react';
import { SlidersHorizontal, ArrowRight, Sparkles } from 'lucide-react';
import { ResilientImage } from './ResilientImage';

interface TransformationShowcaseProps {
  onOpenGallery: () => void;
  onOpenBooking: (serviceId: string) => void;
}

interface ColorStoryLook {
  id: string;
  label: string;
  title: string;
  caption: string;
  accentFrom: string;
  accentTo: string;
  pigments: string[];
  image: string;
  serviceId: string;
  metric: string;
}

const SIGNATURE_LOOKS: ColorStoryLook[] = [
  {
    id: 'royal-gold',
    label: 'Muhurtham Gold',
    title: 'Kanchipuram Silk & Temple Radiance',
    caption:
      'Humidity-locked HD airbrush base paired with burnished bronze lids and fresh jasmine jada weaving.',
    accentFrom: '#b83b5e',
    accentTo: '#c98f46',
    pigments: ['#9B1B30', '#D4A048', '#E09B8C', '#3A1D1B'],
    image: '/src/assets/images/bridal_gold_silk_saree_1796104924799.jpg',
    serviceId: 'hd-bridal',
    metric: '14-Hr Dewy Hold',
  },
  {
    id: 'pastel-airbrush',
    label: 'Pastel Airbrush',
    title: 'Luminous Glass-Skin Christian Couture',
    caption:
      'Micro-mist silicone airbrush complexion, champagne shimmer creases, and featherlight lash artistry.',
    accentFrom: '#8a4853',
    accentTo: '#d99ba5',
    pigments: ['#E8C5C8', '#C98F46', '#A85867', '#5E3B42'],
    image: '/src/assets/images/bridal_pastel_christian_1796104925420.jpg',
    serviceId: 'hd-bridal',
    metric: 'Flash-Safe Finish',
  },
  {
    id: 'korean-glow',
    label: 'Korean HydraFacial',
    title: 'Clinical Aqua-Vortex Pre-Bridal Glow',
    caption:
      'Zero-downtime botanical peptide infusion and cryo-lymphatic sculpting for mirror-clear wedding skin.',
    accentFrom: '#266b4e',
    accentTo: '#579c73',
    pigments: ['#266B4E', '#9AD595', '#F3D8D0', '#C98F46'],
    image: '/src/assets/images/korean_hydrafacial_spa_1796104926601.jpg',
    serviceId: 'hydrafacial',
    metric: '90-Min Glass Skin',
  },
  {
    id: 'floral-updo',
    label: 'Floral Architecture',
    title: 'Cascading Reception Bun & Real Blossoms',
    caption:
      'Architectural 3D volume styling with 100% human hair extensions, baby breath, and pastel garden roses.',
    accentFrom: '#6c2d5c',
    accentTo: '#d96b63',
    pigments: ['#6C2D5C', '#D96B63', '#F5D8DC', '#346A35'],
    image: '/src/assets/images/reception_floral_bun_1796104927102.jpg',
    serviceId: 'hair-arch',
    metric: 'Real Floral Craft',
  },
];

export const TransformationShowcase: React.FC<TransformationShowcaseProps> = ({
  onOpenGallery,
  onOpenBooking,
}) => {
  const [activeId, setActiveId] = useState<string>(SIGNATURE_LOOKS[0].id);
  const [comparePos, setComparePos] = useState<number>(52);

  const activeLook =
    SIGNATURE_LOOKS.find((item) => item.id === activeId) ?? SIGNATURE_LOOKS[0];

  return (
    <section className="w-full max-w-[1440px] mx-auto px-5 lg:px-12 py-16 lg:py-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10">
        <div className="max-w-2xl">
          <span className="text-xs uppercase tracking-[0.16em] text-accent-berry font-semibold inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Signature Color Stories · Studio Visual Lab</span>
          </span>
          <h2 className="font-serif-display text-3xl lg:text-4xl font-semibold text-on-surface mt-2 text-balance">
            Drag to Experience Studio Lighting &amp; Bridal Finish
          </h2>
        </div>

        <button
          type="button"
          onClick={onOpenGallery}
          className="text-sm font-semibold text-primary hover:text-accent-berry transition-colors inline-flex items-center gap-1.5 self-start md:self-auto cursor-pointer"
        >
          <span>Explore All 9 Lookbook Portraits</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
        {/* Left: Interactive Lighting / Finish Split Comparison Stage */}
        <div className="lg:col-span-7">
          <div className="relative aspect-[16/11] w-full rounded-3xl overflow-hidden border border-outline-variant/35 shadow-[0_18px_46px_rgba(30,27,28,0.12)] bg-surface-container select-none">
            {/* Base Layer: Full Couture Studio Color & Glow */}
            <ResilientImage
              src={activeLook.image}
              alt={activeLook.title}
              fallbackTitle={activeLook.title}
              className="w-full h-full object-cover"
            />

            {/* Clipped Layer: Soft Daylight Raw Preview */}
            <div
              className="absolute inset-0 overflow-hidden pointer-events-none"
              style={{ clipPath: `inset(0 ${100 - comparePos}% 0 0)` }}
            >
              <ResilientImage
                src={activeLook.image}
                alt={`${activeLook.title} natural daylight tone`}
                fallbackTitle={activeLook.title}
                className="w-full h-full object-cover saturate-[0.58] contrast-[0.94] brightness-[1.03]"
              />
            </div>

            {/* Vertical Divider Handle */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_16px_rgba(0,0,0,0.45)] pointer-events-none"
              style={{ left: `${comparePos}%` }}
            >
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-white text-primary shadow-lg flex items-center justify-center border border-outline-variant/30">
                <SlidersHorizontal className="w-4 h-4" />
              </div>
            </div>

            {/* Subtle Corner Captions */}
            <span className="absolute top-4 left-4 text-[11px] font-semibold uppercase tracking-wider text-white bg-black/45 backdrop-blur-md px-3 py-1 rounded-full pointer-events-none">
              Natural Daylight Prep
            </span>
            <span
              className="absolute top-4 right-4 text-[11px] font-semibold uppercase tracking-wider text-white px-3 py-1 rounded-full shadow-md pointer-events-none"
              style={{
                background: `linear-gradient(120deg, ${activeLook.accentFrom}, ${activeLook.accentTo})`,
              }}
            >
              BE BLUSH Studio Finish
            </span>

            {/* Accessible Range Slider Overlay */}
            <input
              type="range"
              min={8}
              max={92}
              value={comparePos}
              onChange={(e) => setComparePos(Number(e.target.value))}
              aria-label="Slide to compare natural prep and studio bridal finish"
              className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
            />
          </div>
        </div>

        {/* Right: Interactive Color-Story Switcher & CTA */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Vibrant Mood Selector Tabs */}
          <div className="grid grid-cols-2 gap-2.5">
            {SIGNATURE_LOOKS.map((item) => {
              const active = item.id === activeLook.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveId(item.id)}
                  className={`p-3.5 rounded-2xl text-left border transition-all cursor-pointer ${
                    active
                      ? 'text-white border-transparent shadow-md'
                      : 'bg-surface-container-low border-outline-variant/30 text-on-surface hover:bg-surface-container'
                  }`}
                  style={
                    active
                      ? {
                          background: `linear-gradient(125deg, ${item.accentFrom}, ${item.accentTo})`,
                        }
                      : undefined
                  }
                >
                  <div className="flex items-center gap-1 mb-1.5">
                    {item.pigments.slice(0, 3).map((hex) => (
                      <span
                        key={hex}
                        className="w-3 h-3 rounded-full border border-white/50"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-bold block">{item.label}</span>
                  <span
                    className={`text-[11px] block mt-0.5 ${
                      active ? 'text-white/85' : 'text-on-surface-variant'
                    }`}
                  >
                    {item.metric}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Look Editorial Details */}
          <motion.div
            key={activeLook.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="bg-surface-container-low p-6 rounded-2xl border border-outline-variant/30"
          >
            <h3 className="font-serif-display text-2xl font-semibold text-on-surface mb-2">
              {activeLook.title}
            </h3>
            <p className="text-sm text-on-surface-variant leading-relaxed mb-4">
              {activeLook.caption}
            </p>

            <div className="flex items-center justify-between pt-4 border-t border-outline-variant/25">
              <div className="flex items-center gap-2">
                {activeLook.pigments.map((hex) => (
                  <span
                    key={hex}
                    className="w-6 h-6 rounded-full border border-black/15 shadow-sm"
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => onOpenBooking(activeLook.serviceId)}
                className="px-5 py-2.5 rounded-full bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Book This Look</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
