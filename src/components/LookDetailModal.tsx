import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, MapPin, Check, Heart, MessageCircle, Calendar, Clock } from 'lucide-react';
import { GalleryLook } from '../data/blushData';
import { ResilientImage } from './ResilientImage';
import { EyeArtistryVisual } from './EyeArtistryVisual';
import { LUXURY_EASE } from './EditorialMotion';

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
  useEffect(() => {
    if (!look) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [look, onClose]);

  return (
    <AnimatePresence>
      {look && (
        <motion.div
          key={look.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 bg-[#001a17]/78 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="look-detail-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.28, ease: LUXURY_EASE }}
            className="bg-white max-w-3xl w-full overflow-hidden shadow-2xl border border-[#d6ad45]/35 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-5 relative aspect-[4/3] md:aspect-auto md:min-h-[450px] bg-[#002823]">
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
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.07 }}
                  whileTap={{ scale: 0.86 }}
                  onClick={() => onToggleSave(look.id)}
                  aria-label={isSaved ? 'Remove look from saved' : 'Save look'}
                  className="absolute top-3.5 left-3.5 w-10 h-10 bg-white/92 backdrop-blur-sm flex items-center justify-center shadow-sm cursor-pointer"
                >
                  <Heart
                    className={`w-4 h-4 transition-colors ${
                      isSaved ? 'fill-[#d6ad45] text-[#d6ad45]' : 'text-[#003b35]'
                    }`}
                  />
                </motion.button>
              </div>

              <div className="md:col-span-7 p-6 md:p-8 flex flex-col justify-between bg-white">
                <div>
                  <div className="flex items-start justify-between gap-4 mb-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-tertiary">
                      <span>{look.kicker}</span>
                      <span aria-hidden="true">·</span>
                      <span>{look.finishBadge}</span>
                    </div>
                    <button
                      type="button"
                      onClick={onClose}
                      aria-label="Close look details"
                      className="w-9 h-9 -mt-1.5 -mr-1.5 hover:bg-surface-container flex items-center justify-center text-on-surface-variant transition-colors cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <h3
                    id="look-detail-title"
                    className="font-editorial text-2xl sm:text-3xl font-semibold text-on-surface leading-tight mb-3"
                  >
                    {look.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-on-surface-variant mb-4">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-tertiary" />
                      {look.location}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-primary" />
                      {look.durationOrTier}
                    </span>
                  </div>

                  <p className="text-sm text-on-surface-variant leading-relaxed mb-5">
                    {look.description}
                  </p>

                  <div className="mb-5">
                    <h4 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary mb-2.5">
                      Included In This Session
                    </h4>
                    <ul className="space-y-2">
                      {look.inclusions.map((item) => (
                        <li key={item} className="flex items-start gap-2.5 text-sm text-on-surface">
                          <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {look.isReferenceSample && (
                    <p className="text-[11px] text-on-surface-variant porcelain-canvas border border-outline-variant/50 px-3.5 py-2.5 mb-5">
                      Curated BE BLUSH studio reference visual. Consultation and look customisation
                      are tailored to each guest in Ambur.
                    </p>
                  )}
                </div>

                <div className="pt-5 border-t border-outline-variant/45 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-on-surface-variant">{look.priceUnitLabel}</div>
                    <div className="font-editorial text-3xl font-semibold text-primary tabular-nums">
                      {look.priceLabel}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <a
                      href={`https://wa.me/918825438080?text=${encodeURIComponent(
                        look.whatsappText
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="editorial-btn-outline min-h-[44px] px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                    <motion.button
                      type="button"
                      whileHover={{ y: -1.5 }}
                      whileTap={{ scale: 0.97 }}
                      transition={{ duration: 0.16, ease: LUXURY_EASE }}
                      onClick={() => onBookLook(look)}
                      className="editorial-btn-solid min-h-[44px] px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Book This Look</span>
                    </motion.button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
