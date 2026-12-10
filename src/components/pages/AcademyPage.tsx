import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, GraduationCap, MessageCircle, Sparkles } from 'lucide-react';
import { ACADEMY_COURSES } from '../../data/blushData';
import type { PortalLanguage } from '../../onboarding/types';
import { SITE_COPY } from '../../data/siteI18n';
import {
  EditorialReveal,
  LUXURY_EASE,
  StaggerGroup,
  StaggerItem,
  SubPageBanner,
} from '../EditorialMotion';

interface AcademyPageProps {
  lang: PortalLanguage;
  onBackHome: () => void;
  onOpenBooking: (preselectedService?: string) => void;
}

export const AcademyPage: React.FC<AcademyPageProps> = ({
  lang,
  onBackHome,
  onOpenBooking,
}) => {
  const copy = SITE_COPY[lang];

  return (
    <div className="w-full bg-surface min-h-screen">
      <SubPageBanner
        kicker={copy.academy.kicker}
        title={copy.academy.title}
        subtitle={copy.academy.subtitle}
        backLabel={copy.homeSummary.backToHome}
        onBackHome={onBackHome}
        action={
          <button
            type="button"
            onClick={() => onOpenBooking('master-diploma')}
            className="min-h-[46px] px-6 py-3 rounded-full bg-[#d6ad45] hover:bg-[#c59b34] text-[#003b35] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <GraduationCap className="w-4 h-4" />
            <span>{copy.academy.enrolCta}</span>
          </button>
        }
      />

      <section className="max-w-[1440px] mx-auto px-5 lg:px-12 py-14 lg:py-20">
        {/* Student Practical Experience Band */}
        <EditorialReveal className="mb-12 bg-[#e3ece2]/75 border border-[#b7c7b5] rounded-2xl p-6 sm:p-8">
          <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-primary mb-4">
            {copy.academy.learningHeading}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {copy.academy.learningPoints.map((pt) => (
              <div key={pt.title} className="flex items-start gap-2.5 text-sm text-on-surface">
                <Sparkles className="w-4 h-4 text-tertiary shrink-0 mt-1" />
                <div>
                  <strong className="block font-semibold text-on-surface mb-1">{pt.title}</strong>
                  <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                    {pt.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </EditorialReveal>

        {/* 3 Preserved Academy Diploma Tracks */}
        <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-7">
          {ACADEMY_COURSES.map((course) => (
            <StaggerItem key={course.id}>
              <motion.article
                whileHover={{ y: -3 }}
                transition={{ duration: 0.2, ease: LUXURY_EASE }}
                className="h-full bg-surface-container-lowest rounded-2xl border border-outline-variant/60 hover:border-[#d6ad45] flex flex-col p-6 sm:p-7 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 text-xs mb-3">
                  <span className="font-semibold text-secondary">{course.tier}</span>
                  <span className="text-on-surface-variant font-medium tabular-nums">
                    {course.duration} · {course.tuitionLabel}
                  </span>
                </div>

                <h3 className="font-serif-display text-xl sm:text-2xl font-semibold text-on-surface mb-2.5">
                  {course.title}
                </h3>

                <p className="text-sm text-on-surface-variant leading-relaxed mb-6">
                  {course.description}
                </p>

                <div className="mb-7 flex-1">
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-tertiary mb-2.5">
                    {copy.academy.curriculumLabel}
                  </p>
                  <ul className="space-y-2.5 text-xs sm:text-sm text-on-surface-variant">
                    {course.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-5 border-t border-outline-variant/45">
                  <button
                    type="button"
                    onClick={() => onOpenBooking(course.inquiryValue)}
                    className="flex-1 min-h-[44px] py-2.5 px-4 rounded-full bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {copy.academy.enrolCta}
                  </button>
                  <a
                    href={`https://wa.me/918825438080?text=${encodeURIComponent(
                      course.whatsappText
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[44px] py-2.5 px-4 rounded-full bg-surface-container-low hover:bg-secondary-container text-primary text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-secondary" />
                    <span>{copy.nav.whatsapp}</span>
                  </a>
                </div>
              </motion.article>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </section>
    </div>
  );
};
