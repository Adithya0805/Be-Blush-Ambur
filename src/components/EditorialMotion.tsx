import React, { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { ResilientImage } from './ResilientImage';

export const LUXURY_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const LUXURY_SPRING = { type: 'spring' as const, stiffness: 360, damping: 32, mass: 0.8 };

interface PageTransitionProps {
  routeKey: string;
  children: React.ReactNode;
}

export const PageTransition: React.FC<PageTransitionProps> = ({ routeKey, children }) => {
  if (routeKey === 'slots') {
    return <div className="w-full">{children}</div>;
  }
  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.34, ease: LUXURY_EASE }}
      className="w-full will-change-transform"
    >
      {children}
    </motion.div>
  );
};

/**
 * Ultra-thin Champagne Gold hairline scroll progress bar anchored under the fixed header.
 */
export const ScrollProgressBar: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="h-[2px] w-full bg-gradient-to-r from-[#d6ad45]/70 via-[#e8c76c] to-[#d6ad45] pointer-events-none"
    />
  );
};

interface ParallaxMediaFrameProps {
  children: React.ReactNode;
  className?: string;
  offset?: number;
}

/**
 * Smooth compositor-only vertical scroll parallax for editorial photography frames.
 */
export const ParallaxMediaFrame: React.FC<ParallaxMediaFrameProps> = ({
  children,
  className = '',
  offset = 18,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <motion.div style={{ y }} className="w-full h-full will-change-transform">
        {children}
      </motion.div>
    </div>
  );
};

interface EditorialRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

export const EditorialReveal: React.FC<EditorialRevealProps> = ({
  children,
  className = '',
  delay = 0,
  y = 18,
}) => (
  <motion.div
    initial={{ opacity: 0, y }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.06 }}
    transition={{ duration: 0.56, delay, ease: LUXURY_EASE }}
    className={className}
  >
    {children}
  </motion.div>
);

/**
 * Subtle ambient floating gold shimmer orbs for Deep Forest Emerald hero & promo banners.
 * Pure compositor transform + opacity animation (pointer-events-none).
 */
export const GoldShimmerAura: React.FC = () => (
  <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none">
    <motion.div
      animate={{
        x: [0, 26, -12, 0],
        y: [0, -18, 12, 0],
        opacity: [0.18, 0.34, 0.22, 0.18],
        scale: [1, 1.12, 0.96, 1],
      }}
      transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
      className="absolute -top-20 -right-16 w-72 h-72 sm:w-96 sm:h-96 rounded-full"
      style={{
        background:
          'radial-gradient(circle, rgba(229,193,88,0.28) 0%, rgba(212,175,55,0.08) 45%, rgba(6,38,25,0) 72%)',
      }}
    />
    <motion.div
      animate={{
        x: [0, -22, 14, 0],
        y: [0, 16, -14, 0],
        opacity: [0.14, 0.28, 0.16, 0.14],
        scale: [1, 1.08, 0.95, 1],
      }}
      transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
      className="absolute -bottom-24 -left-16 w-64 h-64 sm:w-80 sm:h-80 rounded-full"
      style={{
        background:
          'radial-gradient(circle, rgba(255,240,184,0.22) 0%, rgba(197,154,56,0.06) 48%, rgba(6,38,25,0) 74%)',
      }}
    />
  </div>
);

/**
 * Tactile spring-lifted card wrapper with subtle smooth elevation on hover.
 */
export const LuxuryHoverCard: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <motion.div
    whileHover={{ y: -4 }}
    whileTap={{ scale: 0.99 }}
    transition={{ duration: 0.22, ease: LUXURY_EASE }}
    className={className}
  >
    {children}
  </motion.div>
);

interface StaggerGroupProps {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
}

export const StaggerGroup: React.FC<StaggerGroupProps> = ({
  children,
  className = '',
  staggerDelay = 0.075,
}) => (
  <motion.div
    initial="hidden"
    whileInView="visible"
    viewport={{ once: true, amount: 0.05 }}
    variants={{
      hidden: {},
      visible: {
        transition: {
          staggerChildren: staggerDelay,
        },
      },
    }}
    className={className}
  >
    {children}
  </motion.div>
);

export const StaggerItem: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <motion.div
    variants={{
      hidden: { opacity: 0, y: 18 },
      visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.5, ease: LUXURY_EASE },
      },
    }}
    className={className}
  >
    {children}
  </motion.div>
);

/**
 * Animated golden hairline accent rule that draws cleanly into view.
 */
export const GoldHairlineRule: React.FC<{ className?: string }> = ({ className = '' }) => (
  <motion.div
    aria-hidden="true"
    initial={{ scaleX: 0, opacity: 0 }}
    whileInView={{ scaleX: 1, opacity: 1 }}
    viewport={{ once: true, amount: 0.5 }}
    transition={{ duration: 0.65, ease: LUXURY_EASE }}
    style={{ transformOrigin: '0% 50%' }}
    className={`h-px bg-gradient-to-r from-[#d6ad45] via-[#d6ad45]/55 to-transparent ${className}`}
  />
);

/**
 * Figma-style masked editorial photograph reveal with subtle zoom settling.
 * Uses compositor-friendly clip-path, opacity, and transform only.
 */
export const EditorialImageReveal: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
}> = ({ children, className = '', delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, clipPath: 'inset(6% 0% 6% 0%)', scale: 1.04 }}
    whileInView={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', scale: 1 }}
    viewport={{ once: true, amount: 0.14 }}
    transition={{ duration: 0.78, delay, ease: LUXURY_EASE }}
    className={`will-change-transform ${className}`}
  >
    {children}
  </motion.div>
);

export interface EditorialSubPageHeroProps {
  kicker: string;
  title: string;
  italicAccent?: string;
  subtitle: string;
  imageSrc: string;
  imageAlt: string;
  backLabel: string;
  onBackHome: () => void;
  action?: React.ReactNode;
  size?: 'standard' | 'compact';
  footnote?: string;
}

/**
 * Full-bleed parallax photograph hero for all BE BLUSH public sub-pages.
 * Designed to sit flush behind the transparent-to-glass Header, matching the Homepage REINE aesthetic.
 */
export const EditorialSubPageHero: React.FC<EditorialSubPageHeroProps> = ({
  kicker,
  title,
  italicAccent,
  subtitle,
  imageSrc,
  imageAlt,
  backLabel,
  onBackHome,
  action,
  size = 'standard',
  footnote,
}) => {
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '16%']);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.09]);

  const heightClasses =
    size === 'compact'
      ? 'min-h-[340px] sm:min-h-[380px] pt-24 pb-12 sm:pt-28 sm:pb-14'
      : 'min-h-[430px] sm:min-h-[490px] lg:min-h-[540px] pt-26 pb-16 sm:pt-32 sm:pb-20';

  return (
    <section
      ref={heroRef}
      className={`relative w-full ${heightClasses} flex items-end overflow-hidden bg-[#002823] text-white border-b border-[#d6ad45]/25`}
    >
      {/* Scroll-Linked Parallax Background Image */}
      <motion.div
        style={{ y: bgY, scale: bgScale }}
        className="absolute inset-0 will-change-transform"
      >
        <ResilientImage
          src={imageSrc}
          alt={imageAlt}
          fallbackTitle={title}
          className="w-full h-full object-cover object-[center_24%] sm:object-center"
        />
      </motion.div>

      {/* Measured Editorial Scrim for Crisp WCAG AA Readability */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#001d19]/78 via-[#002621]/58 to-[#001d19]/88 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 22% 72%, rgba(214,173,69,0.14) 0%, rgba(0,36,32,0) 58%)',
        }}
      />

      <div className="relative z-10 w-full max-w-[1260px] mx-auto px-5 sm:px-8 lg:px-10">
        <motion.button
          type="button"
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          whileHover={{ x: -3 }}
          whileTap={{ scale: 0.98 }}
          transition={{ duration: 0.25, ease: LUXURY_EASE }}
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] font-medium text-[#e6c770]/90 hover:text-white transition-colors mb-5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{backLabel}</span>
        </motion.button>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-7">
          <div className="max-w-3xl">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.04, ease: LUXURY_EASE }}
              className="text-[11px] sm:text-xs uppercase tracking-[0.24em] text-[#e6c770] font-semibold mb-3"
            >
              {kicker}
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.56, delay: 0.09, ease: LUXURY_EASE }}
              className="font-editorial text-[clamp(2.3rem,5.4vw,4.15rem)] leading-[1.06] font-medium text-white text-balance mb-4"
            >
              <span>{title}</span>
              {italicAccent && (
                <span className="italic font-normal text-[#f7ecd0]"> {italicAccent}</span>
              )}
            </motion.h1>

            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.65, delay: 0.14, ease: LUXURY_EASE }}
              style={{ transformOrigin: '0% 50%' }}
              className="w-20 h-px bg-[#d6ad45]/80 mb-4"
            />

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.54, delay: 0.16, ease: LUXURY_EASE }}
              className="text-sm sm:text-base text-[#f8f5ec]/88 leading-relaxed max-w-2xl"
            >
              {subtitle}
            </motion.p>

            {footnote && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.24 }}
                className="text-xs text-[#b7c7b5] mt-3 max-w-2xl"
              >
                {footnote}
              </motion.p>
            )}
          </div>

          {action && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.2, ease: LUXURY_EASE }}
              className="shrink-0"
            >
              {action}
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
};

interface SubPageBannerProps {
  kicker: string;
  title: string;
  subtitle: string;
  backLabel: string;
  onBackHome: () => void;
  action?: React.ReactNode;
}

export const SubPageBanner: React.FC<SubPageBannerProps> = ({
  kicker,
  title,
  subtitle,
  backLabel,
  onBackHome,
  action,
}) => (
  <section className="relative w-full emerald-luxury-surface text-[#f8f5ec] border-b border-[#d6ad45]/25 overflow-hidden">
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-8 sm:py-14 lg:py-16">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, ease: LUXURY_EASE }}
      >
        <motion.button
          type="button"
          whileHover={{ x: -2 }}
          whileTap={{ scale: 0.98 }}
          transition={{ duration: 0.16, ease: LUXURY_EASE }}
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#b7c7b5] hover:text-[#d6ad45] transition-colors mb-5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{backLabel}</span>
        </motion.button>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.04, ease: LUXURY_EASE }}
              className="text-xs uppercase tracking-[0.16em] text-[#d6ad45] font-semibold mb-2.5"
            >
              {kicker}
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.08, ease: LUXURY_EASE }}
              className="font-serif-display text-3xl sm:text-4xl lg:text-[2.85rem] leading-[1.12] font-semibold text-white text-balance mb-3"
            >
              {title}
            </motion.h1>
            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.62, delay: 0.14, ease: LUXURY_EASE }}
              style={{ transformOrigin: '0% 50%' }}
              className="w-20 h-px bg-[#d6ad45]/75 mb-3.5"
            />
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.12, ease: LUXURY_EASE }}
              className="text-sm sm:text-base text-[#f8f5ec]/85 leading-relaxed max-w-2xl"
            >
              {subtitle}
            </motion.p>
          </div>

          {action && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.16, ease: LUXURY_EASE }}
              className="shrink-0"
            >
              {action}
            </motion.div>
          )}
        </div>
      </motion.div>
    </div>
  </section>
);
