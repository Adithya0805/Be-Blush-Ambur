import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { PortalLanguage } from '../onboarding/types';
import { BeBlushOfficialLogo } from './BeBlushOfficialLogo';
import { LUXURY_EASE } from './EditorialMotion';

interface OpeningGlowIntroProps {
  visible: boolean;
  lang: PortalLanguage;
  onFinish: () => void;
}

const GLINT_POINTS = [
  { top: '22%', left: '24%', delay: 0.25, size: 6 },
  { top: '28%', left: '74%', delay: 0.42, size: 7 },
  { top: '68%', left: '22%', delay: 0.52, size: 5 },
  { top: '72%', left: '77%', delay: 0.34, size: 6 },
  { top: '18%', left: '52%', delay: 0.6, size: 5 },
  { top: '78%', left: '48%', delay: 0.48, size: 6 },
  { top: '44%', left: '16%', delay: 0.7, size: 5 },
  { top: '48%', left: '84%', delay: 0.56, size: 5 },
];

const CURTAIN_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];

export const OpeningGlowIntro: React.FC<OpeningGlowIntroProps> = ({
  visible,
  lang,
  onFinish,
}) => {
  const [phase, setPhase] = useState<'glow' | 'parting'>('glow');

  // Lock background scrolling only while the full-screen intro is active
  useEffect(() => {
    if (!visible) return;
    setPhase('glow');

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Respect OS reduced-motion preference immediately
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      document.body.style.overflow = prevOverflow;
      onFinish();
      return;
    }

    const partTimer = window.setTimeout(() => {
      setPhase('parting');
      document.body.style.overflow = prevOverflow;
    }, 2050);

    const finishTimer = window.setTimeout(() => {
      onFinish();
    }, 2780);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        window.clearTimeout(partTimer);
        window.clearTimeout(finishTimer);
        document.body.style.overflow = prevOverflow;
        onFinish();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(partTimer);
      window.clearTimeout(finishTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [visible, onFinish]);

  const handleSkip = () => {
    document.body.style.overflow = '';
    setPhase('parting');
    window.setTimeout(() => {
      onFinish();
    }, 520);
  };

  const isParting = phase === 'parting';

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="be-blush-opening-glow"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: LUXURY_EASE }}
          aria-label="BE BLUSH Beauty Salon & Academy welcome presentation"
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[100] overflow-hidden select-none pointer-events-auto"
        >
          {/* Left & Right Luxury Deep Forest Emerald Curtains that glide apart */}
          <motion.div
            initial={{ x: '0%' }}
            animate={{ x: isParting ? '-100%' : '0%' }}
            transition={{ duration: 0.72, ease: CURTAIN_EASE }}
            className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-br from-[#041A11] via-[#062619] to-[#0B3524] border-r border-[#D4AF37]/45 will-change-transform"
          />
          <motion.div
            initial={{ x: '0%' }}
            animate={{ x: isParting ? '100%' : '0%' }}
            transition={{ duration: 0.72, ease: CURTAIN_EASE }}
            className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-bl from-[#041A11] via-[#062619] to-[#0B3524] border-l border-[#D4AF37]/45 will-change-transform"
          />

          {/* Glowing Vertical Center Gold Seam before curtains part */}
          <motion.div
            aria-hidden="true"
            initial={{ scaleY: 0, opacity: 0 }}
            animate={{
              scaleY: 1,
              opacity: isParting ? 0 : 0.82,
            }}
            transition={{ duration: isParting ? 0.25 : 0.7, ease: LUXURY_EASE }}
            className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1.5px] bg-gradient-to-b from-transparent via-[#E5C158] to-transparent pointer-events-none"
          />

          {/* Radiant Champagne Gold Ambient Aura Bloom */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.45 }}
            animate={{
              opacity: isParting ? 0 : 1,
              scale: isParting ? 1.55 : 1.08,
            }}
            transition={{ duration: isParting ? 0.5 : 1.15, ease: LUXURY_EASE }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
          >
            <div
              className="w-[340px] h-[340px] sm:w-[520px] sm:h-[520px] rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(229,193,88,0.34) 0%, rgba(212,175,55,0.14) 38%, rgba(6,38,25,0) 72%)',
              }}
            />
          </motion.div>

          {/* Shimmering Stardust Glints */}
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
            {GLINT_POINTS.map((pt, idx) => (
              <motion.span
                key={idx}
                initial={{ opacity: 0, scale: 0 }}
                animate={{
                  opacity: isParting ? 0 : [0, 0.95, 0.25, 0.9],
                  scale: isParting ? 0.4 : [0.3, 1.15, 0.8, 1],
                }}
                transition={{
                  duration: isParting ? 0.25 : 1.8,
                  delay: isParting ? 0 : pt.delay,
                  ease: LUXURY_EASE,
                }}
                style={{
                  top: pt.top,
                  left: pt.left,
                  width: pt.size,
                  height: pt.size,
                }}
                className="absolute rounded-full bg-[#FFF2C2] shadow-[0_0_12px_rgba(245,220,147,0.95)]"
              />
            ))}
          </div>

          {/* Centerpiece Official Brand Emblem & Golden Reveal Choreography */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{
              opacity: isParting ? 0 : 1,
              scale: isParting ? 1.06 : 1,
              y: isParting ? -14 : 0,
            }}
            transition={{ duration: isParting ? 0.36 : 0.65, ease: LUXURY_EASE }}
            className="relative z-10 w-full h-full flex flex-col items-center justify-center px-6 text-center"
          >
            {/* Concentric Golden Orbital Hairline Rings */}
            <div className="relative flex items-center justify-center mb-5 sm:mb-6">
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.72, rotate: -18 }}
                animate={{ opacity: 1, scale: 1, rotate: 18 }}
                transition={{ duration: 2.1, ease: LUXURY_EASE }}
                className="absolute w-56 h-56 sm:w-72 sm:h-72 rounded-full border border-[#D4AF37]/30 pointer-events-none"
              />
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.8, rotate: 24 }}
                animate={{ opacity: 1, scale: 1, rotate: -14 }}
                transition={{ duration: 2.2, ease: LUXURY_EASE }}
                className="absolute w-48 h-48 sm:w-60 sm:h-60 rounded-full border border-[#D4AF37]/20 border-dashed pointer-events-none"
              />

              {/* Luminous Official Logo + Diagonal Champagne Gold Sheen Sweep */}
              <motion.div
                initial={{ opacity: 0, scale: 0.84, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.14, ease: LUXURY_EASE }}
                className="relative overflow-hidden rounded-sm px-5 py-3"
              >
                <div className="drop-shadow-[0_0_28px_rgba(229,193,88,0.52)] scale-110 sm:scale-125">
                  <BeBlushOfficialLogo variant="footer" />
                </div>

                {/* Diagonal Golden Light Sweep Across Logo */}
                <motion.span
                  aria-hidden="true"
                  initial={{ x: '-140%' }}
                  animate={{ x: '220%' }}
                  transition={{ duration: 1.05, delay: 0.5, ease: LUXURY_EASE }}
                  className="absolute inset-y-0 -left-1/3 w-1/2 -skew-x-24 bg-gradient-to-r from-transparent via-[#FFF4CC]/45 to-transparent pointer-events-none"
                />
              </motion.div>
            </div>

            {/* Golden Hairline Divider */}
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.4, ease: LUXURY_EASE }}
              className="w-28 sm:w-36 h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mb-4"
            />

            {/* Location Kicker */}
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.48, ease: LUXURY_EASE }}
              className="text-[11px] sm:text-xs uppercase tracking-[0.26em] text-[#E5C158] font-semibold mb-2"
            >
              {lang === 'ta' ? 'கிருஷ்ணாபுரம் · ஆம்பூர்' : 'KRISHNAPURAM · AMBUR'}
            </motion.p>

            {/* Editorial Serif Signature Tagline */}
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.58, ease: LUXURY_EASE }}
              className="font-editorial text-2xl sm:text-3xl text-[#FDFBF7] tracking-wide font-medium"
            >
              {lang === 'ta' ? 'உங்கள் அழகு. உங்கள் தன்னம்பிக்கை.' : 'Your Beauty. Your Confidence.'}
            </motion.p>

            {/* Sleek Champagne Gold Progress Hairline */}
            <div className="mt-7 w-36 sm:w-44 h-[2px] rounded-sm bg-white/15 overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.85, delay: 0.15, ease: LUXURY_EASE }}
                style={{ transformOrigin: '0% 50%' }}
                className="h-full w-full bg-gradient-to-r from-[#B88A24] via-[#FFF2C2] to-[#D4AF37]"
              />
            </div>
          </motion.div>

          {/* Subtle Accessible Skip Control */}
          {!isParting && (
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.35, delay: 0.35 }}
              whileTap={{ scale: 0.96 }}
              onClick={handleSkip}
              className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 min-h-[40px] px-4 py-1.5 rounded-sm border border-[#D4AF37]/45 bg-[#062619]/80 hover:bg-[#0B3524] hover:border-[#E5C158] text-[11px] sm:text-xs font-semibold tracking-wider uppercase text-[#FDFBF7]/90 hover:text-[#E5C158] transition-colors cursor-pointer"
            >
              {lang === 'ta' ? 'தவிர்' : 'Skip'}
            </motion.button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
