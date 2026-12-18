import React, { useState } from 'react';
import { ArrowLeft, Loader2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { BeBlushOfficialLogo } from '../../../components/BeBlushOfficialLogo';
import { LanguageSwitcher } from '../../../components/LanguageSwitcher';
import type { PortalLanguage } from '../../../onboarding/types';
import { getStudioOsCopy } from '../i18n/studioOsI18n';
import { AdminButton, AdminInput } from './ui';

interface StudioAdminLoginProps {
  lang: PortalLanguage;
  authReady: boolean;
  userEmail?: string | null;
  isSignedInUnauthorized: boolean;
  authError: string;
  loginBusy: boolean;
  onChangeLang: (lang: PortalLanguage) => void;
  onSignIn: (email: string, password: string) => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onBackToWebsite: () => void;
}

export const StudioAdminLogin: React.FC<StudioAdminLoginProps> = ({
  lang,
  authReady,
  userEmail,
  isSignedInUnauthorized,
  authError,
  loginBusy,
  onChangeLang,
  onSignIn,
  onSignOut,
  onBackToWebsite,
}) => {
  const copy = getStudioOsCopy(lang);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSignIn(email, password);
  };

  return (
    <div className="studio-os-root min-h-screen bg-[#F6F7F5] flex flex-col">
      {/* Compact Top Bar */}
      <header className="px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToWebsite}
          className="min-h-[44px] px-3 py-2 rounded-lg border border-[#E2E8E5] bg-white text-xs font-semibold text-[#172421] hover:bg-[#F6F7F5] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{copy.auth.backToWebsite}</span>
        </button>

        <LanguageSwitcher lang={lang} onChange={onChangeLang} />
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md studio-os-card p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <BeBlushOfficialLogo className="h-10 w-auto" />
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#062619] text-[#C9A96E] text-[10px] font-bold uppercase tracking-[0.14em]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{copy.auth.kicker}</span>
            </span>
          </div>

          {!authReady ? (
            <div className="py-8 flex flex-col items-center gap-3 text-center">
              <Loader2 className="w-6 h-6 text-[#0B3D2E] animate-spin" />
              <p className="text-sm font-medium text-[#64748B]">{copy.auth.checkingSession}</p>
            </div>
          ) : isSignedInUnauthorized ? (
            <div className="space-y-4 text-center">
              <div className="w-11 h-11 rounded-full bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center mx-auto">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-xl font-semibold text-[#172421]">
                  {copy.auth.restrictedTitle}
                </h1>
                {userEmail && (
                  <p className="text-xs font-semibold text-[#0B3D2E]">{userEmail}</p>
                )}
                <p className="text-sm text-[#64748B] leading-relaxed">{copy.auth.restrictedBody}</p>
              </div>
              <AdminButton
                variant="primary"
                className="w-full"
                onClick={() => void onSignOut()}
              >
                {copy.auth.switchAccount}
              </AdminButton>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="text-center space-y-1">
                <h1 className="text-2xl font-semibold text-[#172421]">{copy.auth.title}</h1>
                <p className="text-sm text-[#64748B] leading-relaxed">{copy.auth.subtitle}</p>
              </div>

              <AdminInput
                id="studio-os-email"
                type="email"
                required
                autoComplete="email"
                label={copy.auth.emailLabel}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@beblush.in"
              />

              <AdminInput
                id="studio-os-password"
                type="password"
                required
                autoComplete="current-password"
                label={copy.auth.passwordLabel}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />

              {authError && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#DC2626]"
                >
                  {authError}
                </div>
              )}

              <AdminButton
                type="submit"
                variant="primary"
                loading={loginBusy}
                className="w-full min-h-[46px]"
              >
                {loginBusy ? copy.auth.signingIn : copy.auth.signInButton}
              </AdminButton>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};
