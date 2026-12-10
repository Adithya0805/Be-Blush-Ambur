import React from 'react';
import { motion } from 'motion/react';
import { Clock, ArrowRight } from 'lucide-react';
import type { SalonService } from '../data/blushData';
import { ResilientImage } from './ResilientImage';
import { LUXURY_EASE } from './EditorialMotion';

interface ServiceHighlightCardProps {
  service: SalonService;
  bookLabel: string;
  onBook: (inquiryValue: string) => void;
}

export const ServiceHighlightCard: React.FC<ServiceHighlightCardProps> = ({
  service,
  bookLabel,
  onBook,
}) => {
  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.24, ease: LUXURY_EASE }}
      className="luxury-card-surface group relative h-full porcelain-canvas border border-outline-variant/55 hover:border-[#d6ad45] overflow-hidden flex flex-col"
    >
      <div className="relative w-full aspect-[4/3] overflow-hidden bg-surface-container">
        <ResilientImage
          src={service.image}
          alt={service.imageAlt}
          fallbackTitle={service.title}
          className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.045]"
        />
      </div>

      <div className="p-6 flex flex-col flex-1 justify-between gap-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-tertiary mb-2">
            {service.tag}
            <span aria-hidden="true" className="mx-1.5 text-outline-variant">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-on-surface-variant font-medium normal-case tracking-normal tabular-nums">
              <Clock className="w-3 h-3" />
              {service.duration}
            </span>
          </p>

          <h3 className="font-editorial text-xl sm:text-[1.4rem] font-semibold text-on-surface group-hover:text-primary transition-colors leading-snug mb-2">
            {service.title}
          </h3>

          <p className="text-sm text-on-surface-variant leading-relaxed line-clamp-3">
            {service.description}
          </p>
        </div>

        <div className="pt-4 border-t border-outline-variant/45 flex items-center justify-between gap-3">
          <span className="font-editorial text-xl font-semibold text-primary tabular-nums">
            {service.priceLabel}
          </span>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => onBook(service.inquiryValue)}
            className="editorial-btn-outline min-h-[40px] px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>{bookLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
};
