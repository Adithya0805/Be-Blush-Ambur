import React from 'react';
import { Clock, ArrowRight } from 'lucide-react';
import type { SalonService } from '../data/blushData';
import { ResilientImage } from './ResilientImage';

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
    <article className="group bg-surface-container-lowest rounded-2xl border border-outline-variant/60 overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#d6ad45]/70">
      <div className="relative w-full aspect-[4/3] overflow-hidden bg-surface-container">
        <ResilientImage
          src={service.image}
          alt={service.imageAlt}
          fallbackTitle={service.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>

      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-tertiary tracking-wide mb-1.5">
            {service.tag}
            <span aria-hidden="true" className="mx-1.5 text-outline-variant">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-on-surface-variant tabular-nums">
              <Clock className="w-3 h-3" />
              {service.duration}
            </span>
          </p>

          <h3 className="font-serif-display text-lg font-semibold text-on-surface leading-snug mb-2">
            {service.title}
          </h3>

          <p className="text-sm text-on-surface-variant leading-relaxed line-clamp-3">
            {service.description}
          </p>
        </div>

        <div className="pt-3.5 border-t border-outline-variant/45 flex items-center justify-between gap-3">
          <span className="font-serif-display text-lg font-semibold text-primary tabular-nums">
            {service.priceLabel}
          </span>

          <button
            type="button"
            onClick={() => onBook(service.inquiryValue)}
            className="min-h-[40px] px-4 py-2 rounded-full bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>{bookLabel}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#d6ad45]" />
          </button>
        </div>
      </div>
    </article>
  );
};
