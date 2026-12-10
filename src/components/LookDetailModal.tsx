import React from 'react';
import { X, MapPin, CheckCircle2, Heart, MessageCircle, Calendar, Clock } from 'lucide-react';
import { GalleryLook } from '../data/blushData';
import { ResilientImage } from './ResilientImage';
import { EyeArtistryVisual } from './EyeArtistryVisual';

interface LookDetailModalProps {
  look: GalleryLook | null;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onClose: () => void;
  onBookLook: (look: GalleryLook) => void;
}

export const LookDetailModal: React.FC<LookDetailModalProps> = ({
  look,
  isSaved,
  onToggleSave,
  onClose,
  onBookLook,
}) => {
  if (!look) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#002b26]/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="look-detail-title"
    >
      <div
        className="bg-surface-container-lowest rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-[#d6ad45]/30 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 relative aspect-[4/3] md:aspect-auto md:min-h-[430px] bg-[#003b35]">
            {look.customVisual === 'eye-artistry' ? (
              <EyeArtistryVisual />
            ) : (
              <ResilientImage
                src={look.image || ''}
                alt={look.imageAlt}
                fallbackTitle={look.title}
                className="w-full h-full object-cover"
              />
            )}
            <button
              type="button"
              onClick={() => onToggleSave(look.id)}
              aria-label={isSaved ? 'Remove look from saved' : 'Save look'}
              className="absolute top-3.5 left-3.5 w-11 h-11 rounded-full bg-white/92 backdrop-blur-sm flex items-center justify-center shadow-sm hover:scale-105 transition-transform cursor-pointer"
            >
              <Heart
                className={`w-5 h-5 ${
                  isSaved ? 'fill-[#d6ad45] text-[#d6ad45]' : 'text-[#003b35]'
                }`}
              />
            </button>
          </div>

          <div className="md:col-span-7 p-6 md:p-8 flex flex-col justify-between bg-white">
            <div>
              <div className="flex items-start justify-between gap-4 mb-2">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#9e781f]">
                  <span>{look.kicker}</span>
                  <span aria-hidden="true">·</span>
                  <span>{look.finishBadge}</span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close look details"
                  className="w-10 h-10 -mt-1.5 -mr-1.5 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <h3
                id="look-detail-title"
                className="font-serif-display text-2xl sm:text-[1.65rem] font-semibold text-[#003b35] leading-snug mb-2.5"
              >
                {look.title}
              </h3>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-on-surface-variant mb-4">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#9e781f]" />
                  {look.location}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#003b35]" />
                  {look.durationOrTier}
                </span>
              </div>

              <p className="text-sm text-on-surface-variant leading-relaxed mb-5">
                {look.description}
              </p>

              <div className="mb-5">
                <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#003b35] mb-2.5">
                  Included In This Session
                </h4>
                <ul className="space-y-2">
                  {look.inclusions.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-on-surface">
                      <CheckCircle2 className="w-4 h-4 text-[#9e781f] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {look.isReferenceSample && (
                <p className="text-[11px] text-on-surface-variant bg-surface-container-low border border-outline-variant/40 rounded-xl px-3.5 py-2 mb-5">
                  Curated BE BLUSH studio reference visual. Consultation and look customization are
                  tailored to each client in Ambur.
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-outline-variant/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs text-on-surface-variant">{look.priceUnitLabel}</div>
                <div className="font-serif-display text-2xl font-bold text-[#003b35] tabular-nums">
                  {look.priceLabel}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <a
                  href={`https://wa.me/918825438080?text=${encodeURIComponent(look.whatsappText)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] px-4 py-2.5 rounded-full border border-[#003b35]/25 bg-surface-container-low hover:border-[#003b35] text-[#003b35] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-[#003b35]" />
                  <span>WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => onBookLook(look)}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-sm whitespace-nowrap cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Book This Look</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
