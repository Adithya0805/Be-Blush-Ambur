import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Heart,
  MapPin,
  MessageCircle,
  X,
} from 'lucide-react';
import { GalleryLook } from '../data/blushData';
import { ResilientImage } from './ResilientImage';
import { EyeArtistryVisual } from './EyeArtistryVisual';
import { LUXURY_EASE } from './EditorialMotion';
import { useStudioSettings } from '../lib/studioSettings';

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
  const studioSettings = useStudioSettings();
  useEffect(() => {
    if (!look) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [look, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {look && (
        <motion.div
          key={look.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[95] bg-[#041810]/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="look-detail-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.25, ease: LUXURY_EASE }}
            className="bg-[#FAF8F4] max-w-3xl w-full overflow-hidden rounded-sm shadow-2xl border border-[#D4AF37]/45 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Left Full-Bleed Image */}
              <div className="md:col-span-5 relative aspect-[4/3] md:aspect-auto md:min-h-[440px] bg-[#062619]">
                {look.customVisual === 'eye-artistry' ? (
                  <EyeArtistryVisual />
                ) : (
                  <ResilientImage
                    src={look.image || ''}
                    alt={look.imageAlt}
                    fallbackTitle={look.title}
                    className="w-full h-full object-cover object-top"
                  />
                )}
                <button
                  type="button"
                  onClick={() => onToggleSave(look.id)}
                  aria-label={isSaved ? 'Remove look from saved' : 'Save look'}
                  className="absolute top-3 left-3 w-10 h-10 rounded-sm bg-[#062619]/90 border border-[#D4AF37]/45 flex items-center justify-center shadow-sm cursor-pointer"
                >
                  <Heart
                    className={`w-4 h-4 transition-colors ${
                      isSaved ? 'fill-[#E5C158] text-[#E5C158]' : 'text-white'
                    }`}
                  />
                </button>
              </div>

              {/* Right Details */}
              <div className="md:col-span-7 p-5 sm:p-7 flex flex-col justify-between bg-white">
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9E7828]">
                      <span>{look.kicker}</span>
                      <span aria-hidden="true">•</span>
                      <span>{look.finishBadge}</span>
                    </div>
                    <button
                      type="button"
                      onClick={onClose}
                      aria-label="Close look details"
                      className="w-9 h-9 -mt-1 -mr-1 rounded-sm hover:bg-[#FAF8F4] flex items-center justify-center text-[#4E5852] hover:text-[#062619] transition-colors cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <h3
                    id="look-detail-title"
                    className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13221B] leading-tight mb-3"
                  >
                    {look.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4E5852] mb-4">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#9E7828]" />
                      {look.location}
                    </span>
                    <span aria-hidden="true">•</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#062619]" />
                      {look.durationOrTier}
                    </span>
                  </div>

                  <p className="text-sm text-[#4E5852] leading-relaxed mb-5">
                    {look.description}
                  </p>

                  <div className="mb-5">
                    <h4 className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#062619] mb-2.5">
                      Included In This Session
                    </h4>
                    <ul className="space-y-2">
                      {look.inclusions.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-sm text-[#13221B]"
                        >
                          <Check className="w-4 h-4 text-[#9E7828] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Footer Price + Emerald/Gold CTAs */}
                <div className="pt-4 border-t border-[#E2D7C5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#4E5852]">{look.priceUnitLabel}</div>
                    <div className="font-editorial text-3xl font-bold text-[#062619] tabular-nums">
                      {look.priceLabel}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <a
                      href={`https://wa.me/${studioSettings.whatsappNumber}?text=${encodeURIComponent(
                        look.whatsappText
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[44px] px-4 py-2 rounded-sm border border-[#062619] text-[#062619] hover:bg-[#062619] hover:text-[#E5C158] text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onBookLook(look)}
                      className="metallic-gold-btn min-h-[44px] flex-1 sm:flex-initial px-5 py-2 rounded-sm text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Book This Look</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
