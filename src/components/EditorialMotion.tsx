import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';

export const LUXURY_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface PageTransitionProps {
  routeKey: string;
  children: React.ReactNode;
}

export const PageTransition: React.FC<PageTransitionProps> = ({ routeKey, children }) => (
  <motion.div
    key={routeKey}
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -8 }}
    transition={{ duration: 0.32, ease: LUXURY_EASE }}
    className="w-full"
  >
    {children}
  </motion.div>
);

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
    viewport={{ once: true, amount: 0.12 }}
    transition={{ duration: 0.56, delay, ease: LUXURY_EASE }}
    className={className}
  >
    {children}
  </motion.div>
);

interface StaggerGroupProps {
  children: React.ReactNode;
  className?: string;
}

export const StaggerGroup: React.FC<StaggerGroupProps> = ({ children, className = '' }) => (
  <motion.div
    initial="hidden"
    whileInView="visible"
    viewport={{ once: true, amount: 0.1 }}
    variants={{
      hidden: {},
      visible: {
        transition: {
          staggerChildren: 0.08,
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
        transition: { duration: 0.52, ease: LUXURY_EASE },
      },
    }}
    className={className}
  >
    {children}
  </motion.div>
);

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
  <section className="w-full emerald-luxury-surface text-[#f8f5ec] border-b border-[#d6ad45]/25">
    <div className="max-w-[1440px] mx-auto px-5 lg:px-12 py-12 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: LUXURY_EASE }}
      >
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#b7c7b5] hover:text-[#d6ad45] transition-colors mb-5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{backLabel}</span>
        </button>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <p className="text-xs uppercase tracking-[0.16em] text-[#d6ad45] font-semibold mb-2.5">
              {kicker}
            </p>
            <h1 className="font-serif-display text-3xl sm:text-4xl lg:text-[2.85rem] leading-[1.12] font-semibold text-white text-balance mb-3">
              {title}
            </h1>
            <p className="text-sm sm:text-base text-[#f8f5ec]/85 leading-relaxed max-w-2xl">
              {subtitle}
            </p>
          </div>

          {action && <div className="shrink-0">{action}</div>}
        </div>
      </motion.div>
    </div>
  </section>
);
