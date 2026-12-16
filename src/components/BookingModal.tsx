import React, { useEffect, useState } from 'react';
import { X, Calendar, CheckCircle2, MessageCircle } from 'lucide-react';
import { INQUIRY_OPTIONS } from '../data/blushData';
import { useStudioSettings } from '../lib/studioSettings';

interface BookingModalProps {
  isOpen: boolean;
  preselectedService?: string;
  onClose: () => void;
}

const TIME_SLOTS = [
  'Morning · 9:00 AM – 1:00 PM',
  'Afternoon · 1:00 PM – 5:00 PM',
  'Evening · 5:00 PM – 9:00 PM',
];

export const BookingModal: React.FC<BookingModalProps> = ({
  isOpen,
  preselectedService = 'hd-bridal',
  onClose,
}) => {
  const studioSettings = useStudioSettings();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [service, setService] = useState(preselectedService || 'hd-bridal');
  const [preferredDate, setPreferredDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setService(preselectedService || 'hd-bridal');
      setSubmitted(false);
      setError('');
    }
  }, [isOpen, preselectedService]);

  if (!isOpen) return null;

  const selectedLabel =
    INQUIRY_OPTIONS.find((opt) => opt.value === service)?.label ?? 'Bridal Consultation';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (digits.length < 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  const whatsappSummary = `Hi BE BLUSH, I would like to book ${selectedLabel}${
    preferredDate ? ` on ${preferredDate}` : ''
  } (${timeSlot}). Name: ${name}, Phone: ${phone}.${notes ? ` Notes: ${notes}` : ''}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div
        className="bg-surface-container-lowest rounded-2xl max-w-lg w-full p-6 md:p-7 shadow-2xl border border-outline-variant/30 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-primary">
              Ambur Central Studio
            </span>
            <h3
              id="booking-modal-title"
              className="font-serif-display text-2xl font-semibold text-on-surface mt-0.5"
            >
              Reserve Your Appointment
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="w-9 h-9 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="py-4">
            <div className="p-5 rounded-xl bg-secondary-container/60 text-on-secondary-fixed flex items-start gap-3 mb-5">
              <CheckCircle2 className="w-6 h-6 text-secondary shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold text-sm mb-1">Request Received</h4>
                <p className="text-sm text-on-secondary-container leading-relaxed">
                  Thank you, {name}. Our senior coordinator at {studioSettings.cityShort} will confirm
                  your slot for <span className="font-semibold">{selectedLabel}</span> shortly.
                </p>
              </div>
            </div>

            <div className="bg-surface-container-low rounded-xl p-4 text-xs text-on-surface-variant space-y-1.5 mb-6 tabular-nums">
              <div className="flex justify-between">
                <span>Service / Course</span>
                <span className="font-semibold text-on-surface">{selectedLabel}</span>
              </div>
              <div className="flex justify-between">
                <span>Preferred Window</span>
                <span className="font-semibold text-on-surface">{timeSlot}</span>
              </div>
              {preferredDate && (
                <div className="flex justify-between">
                  <span>Preferred Date</span>
                  <span className="font-semibold text-on-surface">{preferredDate}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Contact Number</span>
                <span className="font-semibold text-on-surface">{phone}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <a
                href={`https://wa.me/${studioSettings.whatsappNumber}?text=${encodeURIComponent(whatsappSummary)}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-2.5 px-4 rounded-full bg-secondary text-on-secondary text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-on-secondary-fixed-variant transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send Instantly on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-5 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-semibold transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="modal-name"
                  className="block text-xs font-medium text-on-surface-variant mb-1"
                >
                  Full Name
                </label>
                <input
                  id="modal-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Priya Ramesh"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-low border border-outline-variant/50 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label
                  htmlFor="modal-phone"
                  className="block text-xs font-medium text-on-surface-variant mb-1"
                >
                  Phone / WhatsApp
                </label>
                <input
                  id="modal-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-low border border-outline-variant/50 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary tabular-nums"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="modal-service"
                className="block text-xs font-medium text-on-surface-variant mb-1"
              >
                Service or Course
              </label>
              <select
                id="modal-service"
                value={service}
                onChange={(e) => setService(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-low border border-outline-variant/50 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {INQUIRY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="modal-date"
                  className="block text-xs font-medium text-on-surface-variant mb-1"
                >
                  Preferred Date
                </label>
                <input
                  id="modal-date"
                  type="date"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-low border border-outline-variant/50 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="modal-slot"
                  className="block text-xs font-medium text-on-surface-variant mb-1"
                >
                  Preferred Window
                </label>
                <select
                  id="modal-slot"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-low border border-outline-variant/50 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="modal-notes"
                className="block text-xs font-medium text-on-surface-variant mb-1"
              >
                Wedding Date or Course Notes (Optional)
              </label>
              <textarea
                id="modal-notes"
                rows={2}
                maxLength={240}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tell us about your ceremony look, skincare goals, or batch preference..."
                className="w-full px-3.5 py-2 rounded-lg bg-surface-container-low border border-outline-variant/50 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-error" role="alert">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold inline-flex items-center gap-2 transition-colors shadow-sm cursor-pointer"
              >
                <Calendar className="w-4 h-4" />
                <span>Confirm Request</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
