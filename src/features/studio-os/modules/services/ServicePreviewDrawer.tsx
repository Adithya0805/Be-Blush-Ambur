import React, { useState } from 'react';
import type { CatalogServiceRecord } from '../../../../lib/serviceCatalogRules';
import { getLocalizedCategoryLabel, getLocalizedServiceName, getLocalizedServiceBenefit, formatServicePriceLocalized } from '../../../../lib/serviceCatalogRules';
import { validateBookingDurationMinutes } from '../../../../lib/bookingRules';
import { AdminButton, AdminDrawer, AdminStatusBadge } from '../../components/ui';
import { groupLabel, qualityCopy, servicesCopy } from './servicesI18n';
import { catalogueQuality } from './servicesRules';

export function ServicePreviewDrawer({lang,current,draft,onClose}:{lang:'en'|'ta';current:CatalogServiceRecord|null;draft:CatalogServiceRecord|null;onClose:()=>void}) {
 const c=servicesCopy[lang];
 const [previewLang,setPreviewLang]=useState(lang);
 const [mode,setMode]=useState<'mobile'|'desktop'>('mobile');
 const p=servicesCopy[previewLang];
 const panel=(row:CatalogServiceRecord|null,label:string,missing:string)=><section className="space-y-2">
   <h3 className="text-xs font-semibold text-[#64748B]">{label}</h3>
   {row?<div className="rounded-xl border border-[#E2E8E5] bg-[#F6F7F5] p-4 space-y-3 break-words">
     <div className="flex flex-wrap items-start justify-between gap-2"><h4 className="text-lg font-semibold text-[#062619]">{getLocalizedServiceName(row,previewLang)}</h4><AdminStatusBadge tone={row.published?'success':'neutral'} label={row.published?p.visible:p.notVisible}/></div>
     <p className="text-xs text-[#64748B]">{getLocalizedCategoryLabel(row.categoryId,row.categoryLabel,previewLang)} · {row.subgroupTitle}</p>
     <div className="flex flex-wrap gap-3 items-center"><strong className="text-lg text-[#0B3D2E]">{formatServicePriceLocalized(row.price,Boolean(row.isOnwards),previewLang)}</strong><span className="text-sm">{row.estimatedMinutes} {p.mins}</span></div>
     {row.qualifier&&<p className="text-xs">{row.qualifier}</p>}
     {getLocalizedServiceBenefit(row,previewLang)&&<p className="text-sm">{getLocalizedServiceBenefit(row,previewLang)}</p>}
     <p className="text-xs text-[#64748B]">{groupLabel(row.bookingServiceId,previewLang)}</p>
     <p className="text-xs">{validateBookingDurationMinutes(row.estimatedMinutes).valid? p.online+': '+validateBookingDurationMinutes(row.estimatedMinutes).slotCount:p.enquiry}</p>
   </div>:<div className="rounded-xl border border-dashed border-[#E2E8E5] p-4 text-sm text-[#64748B]">{missing}</div>}
 </section>;
 return <AdminDrawer open title={c.previewTitle} subtitle={c.previewNote} closeLabel={c.close} onClose={onClose}>
   <div className="flex flex-wrap gap-2">
     <AdminButton variant={previewLang==='en'?'primary':'outline'} aria-pressed={previewLang==='en'} onClick={()=>setPreviewLang('en')}>EN</AdminButton>
     <AdminButton variant={previewLang==='ta'?'primary':'outline'} aria-pressed={previewLang==='ta'} onClick={()=>setPreviewLang('ta')}>தமிழ்</AdminButton>
     <AdminButton variant={mode==='mobile'?'primary':'outline'} aria-pressed={mode==='mobile'} onClick={()=>setMode('mobile')}>{lang==='ta'?'கைபேசி':'Mobile'}</AdminButton>
     <AdminButton variant={mode==='desktop'?'primary':'outline'} aria-pressed={mode==='desktop'} onClick={()=>setMode('desktop')}>{lang==='ta'?'கணினி':'Desktop'}</AdminButton>
   </div>
   <div className={'space-y-4 mx-auto '+(mode==='mobile'?'max-w-[320px]':'w-full')}>
     {panel(current,c.liveNow,c.noLive)}
     {panel(draft,c.proposedNow,c.noDraft)}
   </div>
   {draft&&<section className="border-t border-[#E2E8E5] pt-4"><h3 className="font-semibold text-sm">{c.qualityTitle}</h3>
     {catalogueQuality(draft).length?<ul className="list-disc pl-5 mt-2 space-y-1 text-xs text-amber-900">{catalogueQuality(draft).map(issue=><li key={issue}>{qualityCopy[lang][issue]}</li>)}</ul>:<p className="text-sm text-[#64748B]">{c.noIssues}</p>}
   </section>}
 </AdminDrawer>;
}
