import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  BellPlus,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  RotateCw,
  X,
} from 'lucide-react';
import {
  buildWaitlistStudioWhatsAppUrl,
  ChairId,
  createWaitlistRequest,
  formatPrettyDate,
  formatWaitlistWindowLabel,
  getChairLabel,
  WaitlistRequestRecord,
  WaitlistWindow,
} from '../../lib/bookingService';
import { LUXURY_EASE } from '../EditorialMotion';
import type { PortalLanguage } from '../../onboarding/types';
import { useStudioSettings } from '../../lib/studioSettings';
import { QuotaFallbackNotice } from './QuotaFallbackNotice';

interface WaitlistCardProps {
  lang: PortalLanguage;
  date: string;
  chairId: ChairId;
  initialWindow: WaitlistWindow;
  serviceId: string;
  serviceIds?: string[];
  serviceName: string;
  priceLabel: string;
  estimatedMinutes: number;
  slotCount: number;
  initialName?: string;
  initialPhone?: string;
  onClose: () => void;
}

export const WaitlistCard: React.FC<WaitlistCardProps> = ({
  lang,
  date,
  chairId,
  initialWindow,
  serviceId,
  serviceIds,
  serviceName,
  priceLabel,
  estimatedMinutes,
  slotCount,
  initialName = '',
  initialPhone = '',
  onClose,
}) => {
  const studioSettings = useStudioSettings();
  const [preferredWindow, setPreferredWindow] = useState<WaitlistWindow>(initialWindow);
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<WaitlistRequestRecord | null>(null);

  useEffect(() => {
    setPreferredWindow(
      initialWindow === 'muhurtham' && chairId !== 'bridal' ? 'morning' : initialWindow
    );
  }, [initialWindow, chairId]);

  const windowOptions: WaitlistWindow[] =
    chairId === 'bridal'
      ? ['muhurtham', 'morning', 'afternoon', 'evening', 'any']
      : ['morning', 'afternoon', 'evening', 'any'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const rec = await createWaitlistRequest({
        date,
        chairId,
        preferredWindow,
        serviceId,
        serviceIds,
        serviceName,
        priceLabel,
        estimatedMinutes,
        slotCount,
        customerName: name,
        customerPhone: phone,
        notes,
      });
      setCreated(rec);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join waitlist right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: LUXURY_EASE }}
      className="bg-white border border-[#d6ad45] p-5 sm:p-6 shadow-[0_24px_56px_-28px_rgba(0,40,35,0.22)]"
    >
      <div className="flex items-start justify-between gap-3 pb-4 border-b border-outline-variant/45 mb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] font-semibold text-[#8c6b1c]">
            <BellPlus className="w-3.5 h-3.5" />
            <span>Priority Waitlist · {getChairLabel(chairId, lang)}</span>
          </span>
          <h3 className="font-editorial text-2xl font-medium text-on-surface mt-1">
            {lang === 'ta'
              ? 'ஸ்லாட் காலியானால் உடனே தெரிவிக்க'
              : 'Get Notified First When a Slot Opens'}
          </h3>
          <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
            {formatPrettyDate(date)} · {serviceName} ({priceLabel})
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close waitlist form"
          className="w-8 h-8 border border-outline-variant/60 hover:border-[#003b35] text-on-surface-variant hover:text-on-surface flex items-center justify-center cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {created ? (
        <div className="space-y-4">
          <div className="p-4 bg-[#FAF7F4] border border-[#d6ad45]/60 flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-[#003b35] shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed text-on-surface">
              <strong className="block text-sm text-[#002823] mb-0.5">
                You&apos;re on the Priority Waitlist, {created.customerName}
              </strong>
              We&apos;ve logged your request for <strong>{formatPrettyDate(created.date)}</strong> (
              {formatWaitlistWindowLabel(created.preferredWindow, lang)}). Our Ambur studio desk
              will message you on WhatsApp the moment an opening appears.
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <a
              href={buildWaitlistStudioWhatsAppUrl(created, studioSettings.whatsappNumber)}
              target="_blank"
              rel="noreferrer"
              className="flex-1 min-h-[46px] px-5 py-2.5 bg-[#d6ad45] hover:bg-[#c59b34] text-[#002823] text-xs uppercase tracking-[0.14em] font-semibold inline-flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Ping Studio Desk on WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] px-4 py-2.5 border border-outline-variant/70 text-xs uppercase tracking-[0.14em] font-semibold text-on-surface cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <span className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface mb-2">
              Preferred Time Window
            </span>
            <div className="flex flex-wrap gap-2">
              {windowOptions.map((win) => {
                const active = preferredWindow === win;
                return (
                  <button
                    key={win}
                    type="button"
                    onClick={() => setPreferredWindow(win)}
                    className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#002823] text-[#e6c770] border-[#d6ad45]'
                        : 'bg-[#FAF7F4] text-on-surface-variant border-outline-variant/55 hover:border-[#003b35]'
                    }`}
                  >
                    {formatWaitlistWindowLabel(win, lang)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="waitlist-name"
                className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface mb-1"
              >
                Your Name
              </label>
              <input
                id="waitlist-name"
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Priya Ramesh"
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#FAF7F4] border border-outline-variant/65 text-sm text-on-surface focus:outline-none focus:border-[#003b35] focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="waitlist-phone"
                className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface mb-1"
              >
                WhatsApp Mobile
              </label>
              <input
                id="waitlist-phone"
                type="tel"
                required
                maxLength={16}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98765 43210"
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#FAF7F4] border border-outline-variant/65 text-sm tabular-nums text-on-surface focus:outline-none focus:border-[#003b35] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="waitlist-notes"
              className="block text-[11px] uppercase tracking-[0.14em] font-semibold text-on-surface mb-1"
            >
              Optional Note (Event time / flexibility)
            </label>
            <input
              id="waitlist-notes"
              type="text"
              maxLength={200}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Flexible after 11 AM or reception at 6 PM"
              className="w-full min-h-[42px] px-3.5 py-2 bg-[#FAF7F4] border border-outline-variant/65 text-xs text-on-surface focus:outline-none focus:border-[#003b35] focus:bg-white"
            />
          </div>

          {error && (
            <QuotaFallbackNotice
              lang={lang}
              errorMessage={error}
              whatsappContextText={`Hi BE BLUSH Ambur, please add me to the priority waitlist on ${formatPrettyDate(
                date,
                lang
              )} for ${serviceName} (${priceLabel}). Name: ${name}, Phone: ${phone}`}
            />
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] px-5 py-2.5 bg-[#002823] hover:bg-[#003b35] text-[#e6c770] text-xs uppercase tracking-[0.15em] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
          >
            {submitting ? (
              <>
                <RotateCw className="w-4 h-4 animate-spin" />
                <span>Adding to Priority Waitlist...</span>
              </>
            ) : (
              <>
                <BellPlus className="w-4 h-4" />
                <span>Join Priority Waitlist (Free)</span>
              </>
            )}
          </button>
        </form>
      )}
    </motion.div>
  );
};
