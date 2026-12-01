import React from 'react';
import { X, Star, MapPin, CheckCircle2, Heart, MessageCircle, Calendar } from 'lucide-react';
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
      className="fixed inset-0 z-50 bg-on-surface/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="look-detail-title"
    >
      <div
        className="bg-surface-container-lowest rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-outline-variant/30 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 relative aspect-[4/3] md:aspect-auto md:min-h-[420px] bg-surface-container">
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
              className="absolute top-3 left-3 w-10 h-10 rounded-full bg-surface-container-lowest/90 backdrop-blur-sm flex items-center justify-center shadow-sm hover:scale-105 transition-transform cursor-pointer"
            >
              <Heart
                className={`w-5 h-5 ${
                  isSaved ? 'fill-primary text-primary' : 'text-on-surface-variant'
                }`}
              />
            </button>
          </div>

          <div className="md:col-span-7 p-6 md:p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-4 mb-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-secondary">
                  <span>{look.kicker}</span>
                  <span aria-hidden="true">·</span>
                  <span>{look.finishBadge}</span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close look details"
                  className="w-9 h-9 -mt-1 -mr-1 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <h3
                id="look-detail-title"
                className="font-serif-display text-2xl font-semibold text-on-surface leading-snug mb-2"
              >
                {look.title}
              </h3>

              <div className="flex flex-wrap items-center gap-3 text-xs text-on-surface-variant mb-4 tabular-nums">
                <span className="inline-flex items-center gap-1 font-semibold text-on-surface">
                  <Star className="w-3.5 h-3.5 fill-primary text-primary" />
                  {look.rating.toFixed(1)} ({look.reviewCount} reviews)
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-primary" />
                  {look.location}
                </span>
                <span aria-hidden="true">·</span>
                <span>{look.durationOrTier}</span>
              </div>

              <p className="text-sm text-on-surface-variant leading-relaxed mb-5">
                {look.description}
              </p>

              <div className="mb-6">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-2.5">
                  Included In This Session
                </h4>
                <ul className="space-y-2">
                  {look.inclusions.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-on-surface">
                      <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-4 border-t border-outline-variant/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs text-on-surface-variant">{look.priceUnitLabel}</div>
                <div className="font-serif-display text-2xl font-bold text-primary tabular-nums">
                  {look.priceLabel}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <a
                  href={`https://wa.me/918825438080?text=${encodeURIComponent(look.whatsappText)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2.5 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-secondary" />
                  <span>WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => onBookLook(look)}
                  className="px-5 py-2.5 rounded-full bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-sm whitespace-nowrap cursor-pointer"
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
