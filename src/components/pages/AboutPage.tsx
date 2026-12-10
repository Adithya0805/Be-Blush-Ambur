import React from 'react';
import { ArrowRight, CalendarCheck } from 'lucide-react';
import type { PortalLanguage } from '../../onboarding/types';
import { SITE_COPY } from '../../data/siteI18n';
import { ResilientImage } from '../ResilientImage';
import {
  EditorialReveal,
  StaggerGroup,
  StaggerItem,
  SubPageBanner,
} from '../EditorialMotion';

interface AboutPageProps {
  lang: PortalLanguage;
  onBackHome: () => void;
  onOpenBooking: (preselectedService?: string) => void;
  onOpenContact: () => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({
  lang,
  onBackHome,
  onOpenBooking,
  onOpenContact,
}) => {
  const copy = SITE_COPY[lang];

  return (
    <div className="w-full bg-surface min-h-screen">
      <SubPageBanner
        kicker={copy.about.kicker}
        title={copy.about.title}
        subtitle={copy.about.storyParagraph1}
        backLabel={copy.homeSummary.backToHome}
        onBackHome={onBackHome}
        action={
          <button
            type="button"
            onClick={() => onOpenBooking('hd-bridal')}
            className="min-h-[46px] px-6 py-3 rounded-full bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>{copy.nav.bookAppointment}</span>
          </button>
        }
      />

      <section className="max-w-[1440px] mx-auto px-5 lg:px-12 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          {/* Brand Narrative & 3 Studio Pillars */}
          <div className="lg:col-span-7 flex flex-col">
            <EditorialReveal>
              <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-on-surface mb-4">
                {lang === 'ta' ? 'ஆம்பூரில் எங்கள் நோக்கம்' : 'Our Studio Philosophy'}
              </h2>
              <p className="text-base text-on-surface-variant leading-relaxed mb-4 max-w-2xl">
                {copy.about.storyParagraph1}
              </p>
              <p className="text-base text-on-surface-variant leading-relaxed mb-10 max-w-2xl">
                {copy.about.storyParagraph2}
              </p>
            </EditorialReveal>

            <StaggerGroup className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {copy.about.pillars.map((pillar, idx) => (
                <StaggerItem key={pillar.title}>
                  <div className="h-full bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant/55">
                    <p className="font-editorial text-2xl font-semibold text-tertiary mb-1.5 tabular-nums">
                      0{idx + 1}.
                    </p>
                    <h3 className="font-serif-display text-lg font-semibold text-on-surface mb-2">
                      {pillar.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                      {pillar.detail}
                    </p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>

          {/* Studio & Team Showcase (Honestly Labeled Reference) */}
          <EditorialReveal delay={0.1} className="lg:col-span-5">
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/60 overflow-hidden">
              <div className="relative aspect-[4/3] bg-surface-container group overflow-hidden">
                <ResilientImage
                  src="/src/assets/images/academy_bridal_mentorship_1796104926756.jpg"
                  alt="BE BLUSH studio artistry and mentorship reference photograph"
                  fallbackTitle="BE BLUSH Studio Team"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#002b26]/80 via-transparent to-transparent pointer-events-none" />
                <p className="absolute bottom-3.5 left-4 right-4 text-[11px] font-medium text-[#f8f5ec]">
                  {copy.about.teamReferenceLabel}
                </p>
              </div>

              <div className="p-6 sm:p-7">
                <h3 className="font-serif-display text-2xl font-semibold text-on-surface mb-2.5">
                  {copy.about.teamHeading}
                </h3>
                <p className="text-sm text-on-surface-variant leading-relaxed mb-5">
                  {copy.about.teamSubtext}
                </p>
                <p className="text-xs font-medium text-secondary mb-6">
                  S.K. Road, Krishnapuram, Ambur · Open Daily 9:00 AM – 9:00 PM
                </p>
                <button
                  type="button"
                  onClick={onOpenContact}
                  className="min-h-[44px] px-5 py-2.5 rounded-full border border-primary text-primary hover:bg-primary hover:text-on-primary text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{copy.homeSummary.finalCtaContact}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </EditorialReveal>
        </div>
      </section>
    </div>
  );
};
