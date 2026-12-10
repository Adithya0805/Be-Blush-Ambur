import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { PortalLanguage } from '../onboarding/types';
import { BrandLogo } from './BrandLogo';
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
    }, 2150);

    const finishTimer = window.setTimeout(() => {
      onFinish();
    }, 2880);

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
          {/* Left & Right Luxury Emerald Atelier Curtains that glide apart */}
          <motion.div
            initial={{ x: '0%' }}
            animate={{ x: isParting ? '-100%' : '0%' }}
            transition={{ duration: 0.72, ease: CURTAIN_EASE }}
            className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-br from-[#00211d] via-[#003630] to-[#002622] border-r border-[#d6ad45]/45 will-change-transform"
          />
          <motion.div
            initial={{ x: '0%' }}
            animate={{ x: isParting ? '100%' : '0%' }}
            transition={{ duration: 0.72, ease: CURTAIN_EASE }}
            className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-bl from-[#00211d] via-[#003630] to-[#002622] border-l border-[#d6ad45]/45 will-change-transform"
          />

          {/* Glowing Vertical Center Gold Seam before doors part */}
          <motion.div
            aria-hidden="true"
            initial={{ scaleY: 0, opacity: 0 }}
            animate={{
              scaleY: isParting ? 1 : 1,
              opacity: isParting ? 0 : 0.75,
            }}
            transition={{ duration: isParting ? 0.25 : 0.7, ease: LUXURY_EASE }}
            className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1.5px] bg-gradient-to-b from-transparent via-[#e8c76c] to-transparent pointer-events-none"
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
                  'radial-gradient(circle, rgba(214,173,69,0.34) 0%, rgba(214,173,69,0.14) 38%, rgba(0,59,53,0) 72%)',
              }}
            />
          </motion.div>

          {/* Subtle Shimmering Stardust Glints */}
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
            {GLINT_POINTS.map((pt, idx) => (
              <motion.span
                key={idx}
                initial={{ opacity: 0, scale: 0 }}
                animate={{
                  opacity: isParting ? 0 : [0, 0.9, 0.25, 0.85],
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
                className="absolute rounded-full bg-[#f5dc93] shadow-[0_0_12px_rgba(245,220,147,0.9)]"
              />
            ))}
          </div>

          {/* Centerpiece Brand Emblem & Golden Reveal Choreography */}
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
            <div className="relative flex items-center justify-center mb-4 sm:mb-5">
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.72, rotate: -18 }}
                animate={{ opacity: 1, scale: 1, rotate: 18 }}
                transition={{ duration: 2.1, ease: LUXURY_EASE }}
                className="absolute w-52 h-52 sm:w-68 sm:h-68 rounded-full border border-[#d6ad45]/30 pointer-events-none"
              />
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.8, rotate: 24 }}
                animate={{ opacity: 1, scale: 1, rotate: -14 }}
                transition={{ duration: 2.2, ease: LUXURY_EASE }}
                className="absolute w-44 h-44 sm:w-56 sm:h-56 rounded-full border border-[#d6ad45]/20 border-dashed pointer-events-none"
              />

              {/* Luminous Official Logo + Diagonal Champagne Gold Sheen Sweep */}
              <motion.div
                initial={{ opacity: 0, scale: 0.86, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.14, ease: LUXURY_EASE }}
                className="relative overflow-hidden rounded-3xl px-4 py-2"
              >
                <div className="drop-shadow-[0_0_26px_rgba(214,173,69,0.48)]">
                  <BrandLogo variant="intro" />
                </div>

                {/* Diagonal Golden Light Sweep Across Logo */}
                <motion.span
                  aria-hidden="true"
                  initial={{ x: '-140%' }}
                  animate={{ x: '220%' }}
                  transition={{ duration: 1.05, delay: 0.55, ease: LUXURY_EASE }}
                  className="absolute inset-y-0 -left-1/3 w-1/2 -skew-x-24 bg-gradient-to-r from-transparent via-[#fff3cc]/45 to-transparent pointer-events-none"
                />
              </motion.div>
            </div>

            {/* Golden Hairline Divider */}
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.42, ease: LUXURY_EASE }}
              className="w-28 sm:w-36 h-px bg-gradient-to-r from-transparent via-[#d6ad45] to-transparent mb-4"
            />

            {/* Location Kicker */}
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.5, ease: LUXURY_EASE }}
              className="text-[11px] sm:text-xs uppercase tracking-[0.24em] text-[#d6ad45] font-semibold mb-2"
            >
              {lang === 'ta' ? 'கிருஷ்ணாபுரம் · ஆம்பூர்' : 'KRISHNAPURAM · AMBUR'}
            </motion.p>

            {/* Editorial Serif Signature Tagline */}
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.62, ease: LUXURY_EASE }}
              className="font-serif-display text-xl sm:text-2xl md:text-[1.7rem] text-[#f8f5ec] tracking-wide font-medium"
            >
              {lang === 'ta' ? 'உங்கள் அழகு. உங்கள் தன்னம்பிக்கை.' : 'Your Beauty. Your Confidence.'}
            </motion.p>

            {/* Sleek Champagne Gold Progress Hairline */}
            <div className="mt-7 w-36 sm:w-44 h-[2px] rounded-full bg-white/12 overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.95, delay: 0.15, ease: LUXURY_EASE }}
                style={{ transformOrigin: '0% 50%' }}
                className="h-full w-full bg-gradient-to-r from-[#b88c27] via-[#f1d27c] to-[#d6ad45]"
              />
            </div>
          </motion.div>

          {/* Subtle Accessible Skip Control */}
          {!isParting && (
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.35, delay: 0.4 }}
              whileTap={{ scale: 0.96 }}
              onClick={handleSkip}
              className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 min-h-[40px] px-4 py-1.5 rounded-full border border-[#d6ad45]/35 bg-[#002622]/70 hover:bg-[#003b35] hover:border-[#d6ad45] text-[11px] sm:text-xs font-medium tracking-wider uppercase text-[#f8f5ec]/85 hover:text-[#d6ad45] transition-colors cursor-pointer"
            >
              {lang === 'ta' ? 'தவிர்' : 'Skip'}
            </motion.button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
