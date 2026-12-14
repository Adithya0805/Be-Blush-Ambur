import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, MessageCircle, PhoneCall } from 'lucide-react';
import { ACADEMY_COURSES } from '../../data/blushData';
import type { PortalLanguage } from '../../onboarding/types';
import { SITE_COPY } from '../../data/siteI18n';
import { HOME_IMAGES } from '../../data/reineHomeData';
import { ResilientImage } from '../ResilientImage';
import {
  EditorialImageReveal,
  EditorialReveal,
  EditorialSubPageHero,
  GoldHairlineRule,
  LUXURY_EASE,
  ParallaxMediaFrame,
  StaggerGroup,
  StaggerItem,
} from '../EditorialMotion';

interface AcademyPageProps {
  lang: PortalLanguage;
  onBackHome: () => void;
  onOpenBooking?: (preselectedService?: string) => void;
}

export const AcademyPage: React.FC<AcademyPageProps> = ({
  lang,
  onBackHome,
}) => {
  const copy = SITE_COPY[lang];

  return (
    <div className="w-full porcelain-canvas min-h-screen">
      <EditorialSubPageHero
        kicker={copy.academy.kicker}
        title={copy.academy.title}
        subtitle={copy.academy.subtitle}
        imageSrc={HOME_IMAGES.academyStudio}
        imageAlt="BE BLUSH Pro Beauty Academy live practical mentorship studio in Ambur"
        backLabel={copy.homeSummary.backToHome}
        onBackHome={onBackHome}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <motion.a
              href="https://wa.me/918825438080?text=Hi%20BE%20BLUSH%20Ambur!%20I%20would%20like%20to%20enquire%20about%20Beauty%20Academy%20courses%2C%20fees%2C%20and%20upcoming%20batch%20dates."
              target="_blank"
              rel="noreferrer"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.18, ease: LUXURY_EASE }}
              className="editorial-btn-outline-light min-h-[48px] px-7 py-3 text-xs font-semibold uppercase tracking-[0.18em] inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-[#d6ad45]" />
              <span>{lang === 'ta' ? 'வாட்ஸ்அப் அகாடமி விசாரணை' : 'Enquire on WhatsApp'}</span>
            </motion.a>
            <a
              href="tel:+918825438080"
              className="min-h-[48px] px-6 py-3 border border-white/35 hover:border-[#d6ad45] text-[#f8f5ec] hover:text-[#d6ad45] text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <PhoneCall className="w-4 h-4 text-[#d6ad45]" />
              <span>{lang === 'ta' ? 'அழைக்கவும்' : 'Call Admissions'}</span>
            </a>
          </div>
        }
      />

      {/* Overlapping White Editorial Mentorship Card */}
      <section className="max-w-[1220px] mx-auto px-5 sm:px-8 lg:px-10 py-20 sm:py-24">
        <div className="relative grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 relative z-10 lg:-mr-12">
            <ParallaxMediaFrame offset={12}>
              <EditorialImageReveal className="aspect-[4/5] w-full overflow-hidden bg-surface-container shadow-[0_26px_55px_-28px_rgba(0,40,35,0.34)]">
                <ResilientImage
                  src={HOME_IMAGES.academyStudio}
                  alt="Hands-on bridal makeup demonstration at BE BLUSH Academy Ambur"
                  fallbackTitle="BE BLUSH Academy Studio"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out hover:scale-[1.03]"
                />
              </EditorialImageReveal>
            </ParallaxMediaFrame>
          </div>

          <EditorialReveal
            delay={0.08}
            className="relative z-20 lg:col-span-7 bg-white shadow-[0_24px_64px_-28px_rgba(0,40,35,0.16)] border border-outline-variant/35 px-6 py-10 sm:px-11 sm:py-14 lg:pl-20 lg:pr-14 lg:py-16 -mt-6 mx-3 sm:mx-6 lg:mt-0 lg:mx-0"
          >
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-tertiary font-semibold mb-3">
              {lang === 'ta' ? 'நேரடி பயிற்சி முறை' : 'Practical Studio Mentorship'}
            </p>
            <h2 className="font-editorial text-[clamp(1.85rem,3.6vw,2.75rem)] leading-[1.15] font-medium text-on-surface text-balance mb-5">
              {copy.academy.learningHeading}
            </h2>
            <GoldHairlineRule className="w-20 mb-7" />

            <div className="space-y-5">
              {copy.academy.learningPoints.map((pt, idx) => (
                <div key={pt.title} className="flex items-start gap-4">
                  <span className="font-editorial text-2xl italic font-medium text-tertiary tabular-nums leading-none mt-0.5">
                    0{idx + 1}
                  </span>
                  <div>
                    <h3 className="font-editorial text-xl font-semibold text-on-surface mb-1">
                      {pt.title}
                    </h3>
                    <p className="text-sm text-on-surface-variant leading-relaxed">{pt.detail}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 pt-6 border-t border-outline-variant/50 flex flex-wrap items-center gap-3">
              <a
                href="tel:+918825438080"
                className="editorial-btn-solid min-h-[46px] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 tabular-nums whitespace-nowrap"
              >
                <PhoneCall className="w-3.5 h-3.5 text-[#e6c770]" />
                <span>{lang === 'ta' ? 'அகாடமி அழைப்பு' : 'Call Admissions'}</span>
              </a>
              <a
                href="https://wa.me/918825438080?text=Hi%20BE%20BLUSH,%20please%20send%20the%20Beauty%20Academy%20syllabus%20and%20fee%20details."
                target="_blank"
                rel="noreferrer"
                className="editorial-btn-outline min-h-[46px] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{lang === 'ta' ? 'கட்டண விவரம் பெறுக' : 'Get Fee Brochure'}</span>
              </a>
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* 3 Architectural Diploma Tracks */}
      <section className="w-full bg-white py-20 sm:py-24 border-t border-outline-variant/45">
        <div className="max-w-[1260px] mx-auto px-5 sm:px-8 lg:px-10">
          <EditorialReveal className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-[11px] uppercase tracking-[0.22em] text-tertiary font-semibold mb-3">
              {lang === 'ta' ? 'சான்றிதழ் படிப்புகள்' : 'Certified Beauty Tracks · Ambur'}
            </p>
            <h2 className="font-editorial text-[clamp(2rem,4.2vw,3.3rem)] leading-[1.1] font-medium text-on-surface text-balance">
              {lang === 'ta'
                ? 'உங்கள் தொழில் பயணத்திற்கு ஏற்ற படிப்பைத் தேர்ந்தெடுங்கள்'
                : 'Choose Your Professional Diploma Track'}
            </h2>
          </EditorialReveal>

          <StaggerGroup className="grid grid-cols-1 lg:grid-cols-3 gap-7 lg:gap-8">
            {ACADEMY_COURSES.map((course, idx) => (
              <StaggerItem key={course.id}>
                <motion.article
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.24, ease: LUXURY_EASE }}
                  className="luxury-card-surface group relative h-full porcelain-canvas border border-outline-variant/55 hover:border-[#d6ad45] flex flex-col p-7 sm:p-9"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.16em] mb-4">
                    <span className="font-semibold text-tertiary tabular-nums">
                      0{idx + 1} · {course.tier}
                    </span>
                    <span className="text-on-surface-variant font-medium tabular-nums">
                      {course.duration}
                    </span>
                  </div>

                  <h3 className="font-editorial text-2xl sm:text-[1.75rem] leading-tight font-semibold text-on-surface group-hover:text-primary transition-colors mb-2">
                    {course.title}
                  </h3>

                  <p className="font-editorial text-3xl font-semibold text-primary tabular-nums mb-4">
                    {course.tuitionLabel}
                  </p>

                  <p className="text-sm text-on-surface-variant leading-relaxed mb-7">
                    {course.description}
                  </p>

                  <div className="mb-8 pt-5 border-t border-outline-variant/50 flex-1">
                    <p className="text-[11px] uppercase tracking-[0.18em] font-semibold text-tertiary mb-3.5">
                      {copy.academy.curriculumLabel}
                    </p>
                    <ul className="space-y-3 text-sm text-on-surface-variant">
                      {course.highlights.map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-5 border-t border-outline-variant/50">
                    <motion.a
                      href={`https://wa.me/918825438080?text=${encodeURIComponent(
                        `${course.whatsappText} Please share fees, syllabus & next batch dates.`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      whileTap={{ scale: 0.98 }}
                      className="editorial-btn-solid flex-1 min-h-[46px] py-2.5 px-4 text-xs font-semibold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#e6c770]" />
                      <span>{lang === 'ta' ? 'வாட்ஸ்அப்பில் விசாரிக்க' : 'WhatsApp Enquiry'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </motion.a>
                    <a
                      href="tel:+918825438080"
                      className="editorial-btn-outline min-h-[46px] py-2.5 px-4 text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>{lang === 'ta' ? 'அழைக்க' : 'Call'}</span>
                    </a>
                  </div>
                </motion.article>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </section>
    </div>
  );
};
