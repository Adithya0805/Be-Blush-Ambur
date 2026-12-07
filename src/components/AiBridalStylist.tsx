import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Wand2,
  Palette,
  CalendarCheck,
  MessageCircle,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Flower2,
  Sun,
} from 'lucide-react';

interface AiBridalStylistProps {
  onBookPackage: (serviceId: string) => void;
}

interface ColorSwatch {
  role: string;
  shadeName: string;
  hex: string;
}

interface TimelineStep {
  timing: string;
  step: string;
}

interface StylistConsultation {
  lookTitle: string;
  tagline: string;
  colorStory: ColorSwatch[];
  makeupBlueprint: string;
  hairAndFlowerStyling: string;
  skincarePrepTimeline: TimelineStep[];
  recommendedServiceId: string;
  recommendedPackageName: string;
  estimatedBudget: string;
  proTip: string;
}

const CEREMONY_OPTIONS = [
  { id: 'Muhurtham Dawn Wedding', label: 'Muhurtham Wedding', subtitle: 'Traditional Silk & Temple Gold' },
  { id: 'Evening Reception Glam', label: 'Evening Reception', subtitle: 'Stage Lighting & Floral Bun' },
  { id: 'Modern Christian Bridal', label: 'Christian Bridal', subtitle: 'Pastel Gown & Cathedral Veil' },
  { id: 'Engagement & Sangeet', label: 'Engagement / Sangeet', subtitle: 'Vibrant Jewel & Dewy Glow' },
  { id: 'Bridal Academy Career', label: 'Academy Career Path', subtitle: '30-Day Diploma & Portfolio' },
];

const OUTFIT_PALETTES = [
  {
    id: 'Kanchipuram Crimson & Temple Gold',
    label: 'Kanchipuram Crimson',
    swatches: ['#9B1B30', '#D4A048', '#52101B'],
  },
  {
    id: 'Royal Emerald Silk & Antique Zari',
    label: 'Royal Emerald',
    swatches: ['#1F6347', '#C99642', '#103D2B'],
  },
  {
    id: 'Champagne Ivory & Blush Pearl',
    label: 'Champagne Ivory',
    swatches: ['#F3E2CE', '#D99BA5', '#C29B61'],
  },
  {
    id: 'Peacock Teal & Magenta Border',
    label: 'Peacock Teal',
    swatches: ['#1A6B78', '#B83B68', '#D6A146'],
  },
  {
    id: 'Sunset Coral & Apricot Silk',
    label: 'Sunset Coral',
    swatches: ['#D96859', '#F0A978', '#8F3338'],
  },
  {
    id: 'Dusty Mauve & Rose Quartz Velvet',
    label: 'Dusty Mauve',
    swatches: ['#8C5873', '#D4A5B5', '#542D46'],
  },
];

const SKIN_TONES = [
  { id: 'Fair Cool / Rose Undertone', label: 'Fair · Rose', dot: '#F2D2C4' },
  { id: 'Light-Medium Golden Undertone', label: 'Wheatish · Gold', dot: '#DFB18D' },
  { id: 'Warm Honey / Olive Undertone', label: 'Warm Honey', dot: '#C28A60' },
  { id: 'Rich Caramel / Bronze Undertone', label: 'Rich Bronze', dot: '#9A6340' },
  { id: 'Deep Espresso / Warm Undertone', label: 'Deep Espresso', dot: '#6E4229' },
];

const FINISH_STYLES = [
  { id: 'Luminous Korean Glass Skin', label: 'Glass-Skin Dewy' },
  { id: 'Sweat-Proof Velvet HD Matte', label: 'Velvet HD Matte' },
  { id: 'Soft Rose-Gold Editorial Glam', label: 'Rose-Gold Glam' },
  { id: 'Classic Kohl & Sculpted Matte', label: 'Heritage Classic' },
];

export const AiBridalStylist: React.FC<AiBridalStylistProps> = ({ onBookPackage }) => {
  const [ceremony, setCeremony] = useState(CEREMONY_OPTIONS[0].id);
  const [outfitColor, setOutfitColor] = useState(OUTFIT_PALETTES[0].id);
  const [skinTone, setSkinTone] = useState(SKIN_TONES[1].id);
  const [finishStyle, setFinishStyle] = useState(FINISH_STYLES[0].id);
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<StylistConsultation | null>(null);

  const selectedPalette =
    OUTFIT_PALETTES.find((p) => p.id === outfitColor) ?? OUTFIT_PALETTES[0];

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/ai/bridal-stylist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ceremonyType: ceremony,
          outfitColor,
          skinTone,
          finishStyle,
          notes: notes.trim(),
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        consultation?: StylistConsultation;
        error?: string;
      };

      if (!response.ok || !data.ok || !data.consultation) {
        setError(data.error || 'Could not craft your look right now. Please try again.');
        return;
      }

      setResult(data.consultation);
    } catch {
      setError('Network error reaching BE BLUSH AI Stylist. Please check your connection and retry.');
    } finally {
      setLoading(false);
    }
  };

  const whatsappLookText = result
    ? `Hi BE BLUSH Ambur! I tried your AI Bridal Look Stylist and loved my custom look:\n\n` +
      `Look: ${result.lookTitle}\n` +
      `Event: ${ceremony}\n` +
      `Outfit: ${outfitColor}\n` +
      `Matched Package: ${result.recommendedPackageName} (${result.estimatedBudget})\n\n` +
      `Can we schedule a studio trial or confirm availability?`
    : '';

  return (
    <section
      id="ai-stylist"
      className="relative w-full aurora-atelier-dark text-surface py-16 lg:py-22 overflow-hidden scroll-mt-20"
    >
      <div className="max-w-[1440px] mx-auto px-5 lg:px-12 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-[0.18em] text-[#f3c98b] font-semibold mb-3 inline-flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Bridal Look Studio · Personalized Color Matching</span>
            </p>
            <h2 className="font-serif-display text-3xl lg:text-5xl font-semibold text-white leading-[1.12] text-balance">
              Preview Your Bespoke Bridal Palette in Seconds
            </h2>
          </div>
          <p className="text-sm md:text-base text-surface/75 max-w-md leading-relaxed">
            Pair your Kanchipuram silk or reception gown with custom eye-to-lip pigments, floral
            hair architecture, and a pre-bridal skin prep timeline calibrated for Ambur lighting.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
          {/* Left: Interactive Color & Style Configurator */}
          <form
            onSubmit={handleGenerate}
            className="lg:col-span-6 bg-white/[0.06] backdrop-blur-md border border-white/15 rounded-3xl p-6 md:p-8 flex flex-col gap-6"
          >
            {/* 1. Ceremony Selector */}
            <div>
              <span className="text-xs uppercase tracking-[0.14em] text-[#f3c98b] font-semibold block mb-3">
                1. Choose Ceremony or Goal
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CEREMONY_OPTIONS.map((item) => {
                  const active = ceremony === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCeremony(item.id)}
                      className={`text-left px-4 py-3 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-gradient-to-r from-[#b83b5e]/85 to-[#8a4853]/90 border-[#f3c98b]/70 text-white shadow-[0_8px_22px_rgba(184,59,94,0.3)]'
                          : 'bg-white/[0.04] border-white/12 text-white/80 hover:bg-white/[0.09]'
                      }`}
                    >
                      <span className="text-sm font-semibold block">{item.label}</span>
                      <span className="text-[11px] text-white/65 block mt-0.5">{item.subtitle}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Outfit Color Story Swatches */}
            <div>
              <span className="text-xs uppercase tracking-[0.14em] text-[#f3c98b] font-semibold block mb-3">
                2. Select Outfit Color Story
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {OUTFIT_PALETTES.map((palette) => {
                  const active = outfitColor === palette.id;
                  return (
                    <button
                      key={palette.id}
                      type="button"
                      onClick={() => setOutfitColor(palette.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-white/15 border-[#f3c98b] text-white'
                          : 'bg-white/[0.04] border-white/12 text-white/80 hover:bg-white/[0.09]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-2">
                        {palette.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="w-5 h-5 rounded-full border border-white/30 shadow-sm"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-semibold block leading-tight">
                        {palette.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Undertone & Finish */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <span className="text-xs uppercase tracking-[0.14em] text-[#f3c98b] font-semibold block mb-2.5">
                  3. Skin Undertone
                </span>
                <div className="flex flex-wrap gap-2">
                  {SKIN_TONES.map((tone) => {
                    const active = skinTone === tone.id;
                    return (
                      <button
                        key={tone.id}
                        type="button"
                        onClick={() => setSkinTone(tone.id)}
                        className={`px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 border transition-all cursor-pointer ${
                          active
                            ? 'bg-white text-on-surface border-white font-semibold'
                            : 'bg-white/[0.05] text-white/85 border-white/15 hover:bg-white/10'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                          style={{ backgroundColor: tone.dot }}
                        />
                        <span>{tone.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="text-xs uppercase tracking-[0.14em] text-[#f3c98b] font-semibold block mb-2.5">
                  4. Makeup Finish
                </span>
                <div className="flex flex-wrap gap-2">
                  {FINISH_STYLES.map((style) => {
                    const active = finishStyle === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => setFinishStyle(style.id)}
                        className={`px-3 py-2 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#f3c98b] text-[#21151a] border-[#f3c98b] font-semibold'
                            : 'bg-white/[0.05] text-white/85 border-white/15 hover:bg-white/10'
                        }`}
                      >
                        {style.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Optional Note */}
            <div>
              <label
                htmlFor="stylistNotes"
                className="text-xs uppercase tracking-[0.14em] text-white/70 font-medium block mb-1.5"
              >
                Optional Preference (Jewellery, Flowers, Hair Length)
              </label>
              <input
                id="stylistNotes"
                type="text"
                maxLength={180}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Antique temple oddiyanam, fresh jasmine veni, sensitive skin..."
                className="w-full px-4 py-2.5 bg-white/[0.08] border border-white/20 rounded-xl text-sm text-white placeholder:text-white/45 focus:outline-none focus:ring-2 focus:ring-[#f3c98b]"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-error/25 border border-error/50 text-white text-xs flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-[#ffb4ab] shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 rounded-full font-semibold text-sm text-[#21151a] bg-gradient-to-r from-[#f7d8a3] via-[#f2b8c6] to-[#e8b878] hover:brightness-105 transition-all shadow-[0_10px_28px_rgba(243,201,139,0.28)] inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Crafting Your Bespoke Look Blueprint...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4" />
                  <span>Generate My AI Bridal Look Card</span>
                </>
              )}
            </button>
          </form>

          {/* Right: Live Couture Look Card Output */}
          <div className="lg:col-span-6 flex flex-col">
            <AnimatePresence mode="wait">
              {result ? (
                <motion.div
                  key={result.lookTitle}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="bg-surface-container-lowest text-on-surface rounded-3xl p-6 md:p-8 shadow-2xl border border-white/25 flex flex-col justify-between h-full"
                >
                  <div>
                    {/* Look Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-5 border-b border-outline-variant/30">
                      <div>
                        <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-accent-berry">
                          BE BLUSH AI Couture Consultation
                        </span>
                        <h3 className="font-serif-display text-2xl md:text-3xl font-semibold text-on-surface mt-1">
                          {result.lookTitle}
                        </h3>
                        <p className="text-sm text-on-surface-variant mt-1.5 leading-relaxed">
                          {result.tagline}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[11px] uppercase tracking-wider text-on-surface-variant block">
                          Matched Package
                        </span>
                        <span className="text-sm font-bold text-primary block">
                          {result.recommendedPackageName}
                        </span>
                        <span className="font-serif-display text-lg font-bold text-on-surface tabular-nums">
                          {result.estimatedBudget}
                        </span>
                      </div>
                    </div>

                    {/* 4 Interactive Color Swatches */}
                    <div className="py-5 border-b border-outline-variant/25">
                      <span className="text-xs uppercase tracking-[0.14em] font-semibold text-on-surface-variant flex items-center gap-1.5 mb-3">
                        <Palette className="w-3.5 h-3.5 text-primary" />
                        <span>Custom Pigment Color Story</span>
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {result.colorStory.map((swatch, idx) => (
                          <div
                            key={`${swatch.role}-${idx}`}
                            className="p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/25"
                          >
                            <div
                              className="w-full h-11 rounded-lg mb-2 shadow-inner border border-black/10"
                              style={{ backgroundColor: swatch.hex }}
                            />
                            <span className="text-[10px] uppercase tracking-wider text-on-surface-variant block">
                              {swatch.role}
                            </span>
                            <span className="text-xs font-semibold text-on-surface block truncate">
                              {swatch.shadeName}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Makeup & Hair Breakdown */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-b border-outline-variant/25">
                      <div>
                        <span className="text-xs font-semibold text-primary flex items-center gap-1.5 mb-1.5">
                          <Sun className="w-3.5 h-3.5" />
                          <span>Complexion &amp; Eye Artistry</span>
                        </span>
                        <p className="text-xs md:text-sm text-on-surface-variant leading-relaxed">
                          {result.makeupBlueprint}
                        </p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-secondary flex items-center gap-1.5 mb-1.5">
                          <Flower2 className="w-3.5 h-3.5" />
                          <span>Hair, Drape &amp; Florals</span>
                        </span>
                        <p className="text-xs md:text-sm text-on-surface-variant leading-relaxed">
                          {result.hairAndFlowerStyling}
                        </p>
                      </div>
                    </div>

                    {/* 3-Step Pre-Bridal Prep Timeline */}
                    <div className="py-5">
                      <span className="text-xs uppercase tracking-[0.14em] font-semibold text-on-surface-variant block mb-3">
                        Pre-Event Glow Timeline
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {result.skincarePrepTimeline.map((item, idx) => (
                          <div
                            key={`${item.timing}-${idx}`}
                            className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/20"
                          >
                            <span className="text-[11px] font-bold text-secondary block mb-1">
                              {item.timing}
                            </span>
                            <p className="text-xs text-on-surface-variant leading-relaxed">
                              {item.step}
                            </p>
                          </div>
                        ))}
                      </div>

                      {result.proTip && (
                        <div className="mt-4 p-3.5 rounded-xl bg-accent-gold-soft/75 border border-accent-gold/25 flex items-start gap-2.5">
                          <CheckCircle2 className="w-4 h-4 text-accent-gold shrink-0 mt-0.5" />
                          <p className="text-xs text-on-surface leading-relaxed">
                            <strong className="font-semibold">Senior Artist Tip:</strong>{' '}
                            {result.proTip}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Direct Conversion Actions */}
                  <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-outline-variant/30">
                    <button
                      type="button"
                      onClick={() => onBookPackage(result.recommendedServiceId)}
                      className="flex-1 py-3 px-5 rounded-full bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-[0_6px_18px_rgba(138,72,83,0.28)] whitespace-nowrap cursor-pointer"
                    >
                      <CalendarCheck className="w-4 h-4" />
                      <span>Book This Package on Live Slots</span>
                    </button>
                    <a
                      href={`https://wa.me/918825438080?text=${encodeURIComponent(whatsappLookText)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="py-3 px-5 rounded-full bg-secondary-container/75 hover:bg-secondary-container text-on-secondary-fixed text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4 text-secondary" />
                      <span>Send Look to WhatsApp</span>
                    </a>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="preview-card"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="rounded-3xl border border-white/15 bg-white/[0.05] backdrop-blur-sm p-7 md:p-9 flex flex-col justify-between h-full"
                >
                  <div>
                    <span className="text-xs uppercase tracking-[0.16em] text-[#f3c98b] font-semibold">
                      Live Moodboard Preview
                    </span>
                    <h3 className="font-serif-display text-2xl md:text-3xl font-semibold text-white mt-2 mb-3">
                      {selectedPalette.label} · {finishStyle.split(' ')[0]} Finish
                    </h3>
                    <p className="text-sm text-white/75 leading-relaxed mb-7">
                      Select your wedding attire tones on the left and tap{' '}
                      <strong className="text-white">Generate My AI Bridal Look Card</strong> to
                      receive a tailored 4-shade pigment story, South Indian drape &amp; fresh
                      flower pairing, and 3-step skincare timeline from our senior bridal stylist.
                    </p>

                    {/* Animated Live Swatch Preview Strip */}
                    <div className="grid grid-cols-3 gap-3 mb-7">
                      {selectedPalette.swatches.map((hex, index) => (
                        <div
                          key={hex}
                          className="rounded-2xl p-3 bg-white/[0.06] border border-white/12"
                        >
                          <div
                            className="h-20 rounded-xl shadow-inner border border-white/20 mb-2.5 transition-colors duration-300"
                            style={{ backgroundColor: hex }}
                          />
                          <span className="text-[11px] text-white/70 block">
                            {index === 0
                              ? 'Primary Silk Tone'
                              : index === 1
                              ? 'Zari & Shimmer Accent'
                              : 'Depth & Liner Tone'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 pt-5 border-t border-white/12 text-center">
                    <div>
                      <span className="font-serif-display text-xl font-bold text-[#f3c98b] block tabular-nums">
                        4 Shades
                      </span>
                      <span className="text-[11px] text-white/65">Eye · Lip · Cheek · Jewel</span>
                    </div>
                    <div>
                      <span className="font-serif-display text-xl font-bold text-[#f7b7c6] block tabular-nums">
                        3 Steps
                      </span>
                      <span className="text-[11px] text-white/65">Pre-Bridal Skin Plan</span>
                    </div>
                    <div>
                      <span className="font-serif-display text-xl font-bold text-[#b5f2af] block tabular-nums">
                        1-Click
                      </span>
                      <span className="text-[11px] text-white/65">Live Slot Reservation</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
};
