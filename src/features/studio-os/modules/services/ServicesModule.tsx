import React, { useMemo, useState } from 'react';
import { Plus, RefreshCw, Eye, Pencil, Download, Layers3, ListChecks, AlertCircle, Send } from 'lucide-react';
import type { PortalLanguage } from '../../../../onboarding/types';
import { SERVICE_MENU_CATEGORIES } from '../../../../data/serviceMenuData';
import { getLocalizedCategoryLabel, getLocalizedServiceName, formatServicePriceLocalized, MAX_CATALOG_SERVICES, type CatalogServiceRecord } from '../../../../lib/serviceCatalogRules';
import { hasLegacyCatalogueDraft } from '../../../../lib/servicesCatalog';
import { planCatalogueChanges } from '../../../../lib/catalogueChangePlan';
import { useCatalogueDraftWorkspace } from '../../hooks/useCatalogueDraftWorkspace';
import { AdminButton, AdminCard, AdminSearchInput, AdminSelect, AdminStatusBadge } from '../../components/ui';
import { catalogueCsv, catalogueQuality, selectCatalogueRows, type CatalogueDurationFilter, type CatalogueFilter, type CatalogueResourceFilter, type CatalogueSort } from './servicesRules';
import { groupLabel, reviewDrawerCopy, servicesCopy } from './servicesI18n';
import { ServiceEditorDrawer } from './ServiceEditorDrawer';
import { ServicePreviewDrawer } from './ServicePreviewDrawer';
import { ServiceReviewDrawer } from './ServiceReviewDrawer';

interface Props {lang:PortalLanguage;reloadSignal:number;onToast:(message:string)=>void}
const PAGE_SIZE=20;
export function ServicesModule({lang,reloadSignal,onToast}:Props) {
 const c=servicesCopy[lang];
 const state=useCatalogueDraftWorkspace(reloadSignal);
 const w=state.workspace;
 const ready=Boolean(w&&!state.loading&&!state.error);
 const [search,setSearch]=useState('');
 const [category,setCategory]=useState('all');
 const [filter,setFilter]=useState<CatalogueFilter>('all');
 const [sort,setSort]=useState<CatalogueSort>('order');
 const [priceType,setPriceType]=useState<'all'|'fixed'|'starting'>('all');
 const [resource,setResource]=useState<CatalogueResourceFilter>('all');
 const [durationBucket,setDurationBucket]=useState<CatalogueDurationFilter>('all');
 const [page,setPage]=useState(1);
 const [editor,setEditor]=useState<{initial:CatalogServiceRecord|null}|null>(null);
 const [previewId,setPreviewId]=useState<string|null>(null);
 const [reviewOpen,setReviewOpen]=useState(false);
 const [legacy]=useState(hasLegacyCatalogueDraft);
 const rows=w?.draft??[];
 const current=w?.current??[];
 const liveById=useMemo(()=>new Map(current.map(r=>[r.id,r])),[current]);
 const plan=useMemo(()=>w?planCatalogueChanges(w.base,w.draft,w.current):null,[w]);
 const changedIds=useMemo(()=>new Set([...(plan?.changes.map(x=>x.id)??[]),...(plan?.issues.map(x=>x.id)??[])]),[plan]);
 const publishedIds=useMemo(()=>new Set(current.filter(x=>x.published).map(x=>x.id)),[current]);
 const filtered=useMemo(()=>selectCatalogueRows(rows,{search,category,filter,sort,priceType,resource,durationBucket,changedIds,publishedIds,lang}),[rows,search,category,filter,sort,priceType,resource,durationBucket,changedIds,publishedIds,lang]);
 const pages=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE)),activePage=Math.min(page,pages);
 const visible=filtered.slice((activePage-1)*PAGE_SIZE,activePage*PAGE_SIZE);
 const pending=changedIds.size;
 const metrics=[{label:c.published,value:publishedIds.size},{label:c.draft,value:pending},{label:c.categories,value:new Set(rows.map(r=>r.categoryId)).size},{label:c.review,value:rows.filter(r=>catalogueQuality(r).length>0).length}];
 const setFilters=()=>{setSearch('');setCategory('all');setFilter('all');setSort('order');setPriceType('all');setResource('all');setDurationBucket('all');setPage(1);};
 const stage=(next:CatalogServiceRecord[])=>{state.stage(next);onToast(c.updated);};
 const save=(record:CatalogServiceRecord)=>{
   if(!w||!ready)throw new Error(c.unavailable);
   if(editor?.initial) {
     if(!rows.some(r=>r.id===record.id))throw new Error(c.unavailable);
     stage(rows.map(r=>r.id===record.id?record:r));
   } else {
     if(rows.length>=MAX_CATALOG_SERVICES)throw new Error(c.limit);
     if(rows.some(r=>r.id===record.id)||liveById.has(record.id))throw new Error(c.duplicate);
     stage([...rows,record]);
   }
   setEditor(null);
 };
 const toggle=(row:CatalogServiceRecord)=>{
   if(!ready||(row.published&&!window.confirm(c.confirmHide)))return;
   try{stage(rows.map(r=>r.id===row.id?{...r,published:!r.published}:r));}catch(err){onToast(err instanceof Error?err.message:c.unavailable);}
 };
 const discard=()=>{if(!ready||!window.confirm(c.discardConfirm))return;try{state.discard();onToast(c.unchanged);}catch(err){onToast(err instanceof Error?err.message:c.unavailable);}};
 const exportRows=()=>{
   if(!ready||!filtered.length)return;
   const url=URL.createObjectURL(new Blob([catalogueCsv(filtered)],{type:'text/csv;charset=utf-8;'}));
   const link=document.createElement('a');link.href=url;link.download='beblush-filtered-draft-catalogue.csv';link.click();
   window.setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 const status=(r:CatalogServiceRecord)=><div className="flex flex-wrap items-center gap-1.5">
   <AdminStatusBadge tone={publishedIds.has(r.id)?'success':'neutral'} label={publishedIds.has(r.id)?c.published:c.hidden}/>
   {changedIds.has(r.id)&&<AdminStatusBadge tone="warning" label={c.proposed+' · '+(r.published?c.visible:c.notVisible)}/>}
 </div>;
 const controls=(r:CatalogServiceRecord)=><div className="flex flex-wrap gap-1.5">
   <AdminButton variant="outline" size="sm" disabled={!ready} onClick={()=>setEditor({initial:r})} icon={<Pencil className="size-3.5"/>}>{c.edit}</AdminButton>
   <AdminButton variant="ghost" size="sm" onClick={()=>setPreviewId(r.id)} icon={<Eye className="size-3.5"/>}>{c.preview}</AdminButton>
   <AdminButton variant="ghost" size="sm" disabled={!ready} onClick={()=>toggle(r)}>{r.published?c.hide:c.show}</AdminButton>
 </div>;
 const categoryOptions=[{id:'all',label:c.all},...SERVICE_MENU_CATEGORIES.map(x=>({id:x.id,label:getLocalizedCategoryLabel(x.id,x.shortLabel,lang)}))];
 return <div className="min-w-0 space-y-4">
   <header className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
     <div><h1 className="text-xl sm:text-2xl font-semibold text-[#172421]">{c.title}</h1><p className="text-sm text-[#64748B] mt-1">{c.subtitle}</p></div>
     <div className="flex flex-wrap gap-2">
       <AdminButton variant="outline" loading={state.loading} onClick={()=>void state.refresh()} icon={<RefreshCw className="size-4"/>}>{c.refresh}</AdminButton>
       <AdminButton disabled={!ready||rows.length>=MAX_CATALOG_SERVICES} onClick={()=>setEditor({initial:null})} icon={<Plus className="size-4"/>}>{c.add}</AdminButton>
     </div>
   </header>
   <div className="rounded-xl border border-[#C9A96E]/50 bg-[#FAF7F0] p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
     <div><p className="font-semibold text-sm text-[#664915]">{c.draftOnly}</p><p className="text-xs text-[#64748B] mt-1">{c.session}</p></div>
     <div className="flex flex-wrap gap-2"><AdminButton variant="outline" onClick={()=>setReviewOpen(true)} disabled={!w} icon={<ListChecks className="size-4"/>}>{c.reviewChanges} ({pending})</AdminButton><AdminButton variant="outline" onClick={discard} disabled={!ready||pending===0}>{c.discard}</AdminButton><AdminButton disabled icon={<Send className="size-4"/>}>{c.blocked}</AdminButton></div>
   </div>
   {legacy&&<p role="status" className="text-xs p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900">{c.legacy}</p>}
   {state.error&&<div role="alert" className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-900 space-y-2"><p className="font-semibold">{c.unavailable}</p><p className="break-words">{state.error}</p><AdminButton variant="outline" onClick={()=>void state.refresh()}>{c.retry}</AdminButton></div>}
   {Boolean(plan?.issues.length)&&<div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex gap-2"><AlertCircle className="size-4 shrink-0 mt-0.5"/>{c.conflict}</div>}
   <div className="grid grid-cols-2 xl:grid-cols-4 gap-2 sm:gap-3">{metrics.map(m=><AdminCard key={m.label} className="p-3 sm:p-4 min-w-0"><p className="text-xs text-[#64748B] font-medium break-words">{m.label}</p><p className="text-2xl font-semibold tabular-nums text-[#062619] mt-1">{ready?m.value:'—'}</p></AdminCard>)}</div>
   {w&&pending>0&&<p className="text-xs text-[#64748B]">{c.snapshot}</p>}
   <div className="grid gap-4 xl:grid-cols-[210px_minmax(0,1fr)] items-start">
     <aside className="hidden xl:block bg-white border border-[#E2E8E5] rounded-xl p-3">
       <h2 className="text-xs font-semibold text-[#64748B] flex gap-2 items-center px-2 pb-2"><Layers3 className="size-4"/>{c.category}</h2>
       {categoryOptions.map(opt=><button type="button" key={opt.id} aria-pressed={category===opt.id} onClick={()=>{setCategory(opt.id);setPage(1);}} className={'w-full min-h-[44px] px-2 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 font-medium focus-visible:ring-2 focus-visible:ring-[#0B3D2E] '+(category===opt.id?'bg-[#0B3D2E] text-white':'hover:bg-[#F6F7F5] text-[#172421]')}><span className="break-words">{opt.label}</span><span className="tabular-nums shrink-0">{ready?(opt.id==='all'?rows.length:rows.filter(x=>x.categoryId===opt.id).length):'—'}</span></button>)}
     </aside>
     <section className="bg-white border border-[#E2E8E5] rounded-xl min-w-0 overflow-hidden">
       <div className="p-3 sm:p-4 space-y-3 border-b border-[#E2E8E5]">
         <AdminSearchInput value={search} onChange={v=>{setSearch(v);setPage(1);}} placeholder={c.search} ariaLabel={c.search}/>
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
           <AdminSelect className="xl:hidden" aria-label={c.category} value={category} onChange={e=>{setCategory(e.target.value);setPage(1);}}>{categoryOptions.map(opt=><option key={opt.id} value={opt.id}>{opt.label}</option>)}</AdminSelect>
           <AdminSelect aria-label={c.visibility} value={filter} onChange={e=>{setFilter(e.target.value as CatalogueFilter);setPage(1);}}><option value="all">{c.all}</option><option value="published">{c.published}</option><option value="hidden">{c.hidden}</option><option value="changed">{c.changed}</option><option value="review">{c.quality}</option></AdminSelect>
           <AdminSelect aria-label={c.priceType} value={priceType} onChange={e=>{setPriceType(e.target.value as typeof priceType);setPage(1);}}><option value="all">{c.priceType}</option><option value="fixed">{c.fixed}</option><option value="starting">{c.starting}</option></AdminSelect>
           <AdminSelect aria-label={lang==='ta'?'இருக்கை வகை':'Resource'} value={resource} onChange={e=>{setResource(e.target.value as CatalogueResourceFilter);setPage(1);}}><option value="all">{lang==='ta'?'அனைத்து இருக்கைகள்':'All resources'}</option><option value="salon">{lang==='ta'?'சலூன் இருக்கை':'Salon chair'}</option><option value="bridal">{lang==='ta'?'மணப்பெண் அறை':'Bridal suite'}</option></AdminSelect>
           <AdminSelect aria-label={c.duration} value={durationBucket} onChange={e=>{setDurationBucket(e.target.value as CatalogueDurationFilter);setPage(1);}}><option value="all">{c.duration}</option><option value="short">{lang==='ta'?'≤ 30 நிமி':'≤ 30 min'}</option><option value="medium">{lang==='ta'?'31–90 நிமி':'31–90 min'}</option><option value="long">{lang==='ta'?'91–360 நிமி':'91–360 min'}</option><option value="enquiry">{lang==='ta'?'> 360 நிமி (விசாரணை)':'> 360 min (enquiry)'}</option></AdminSelect>
           <AdminSelect aria-label={c.sort} value={sort} onChange={e=>{setSort(e.target.value as CatalogueSort);setPage(1);}}><option value="order">{c.order}</option><option value="name">{c.name}</option><option value="price">{c.price}</option><option value="duration">{c.duration}</option></AdminSelect>
         </div>
         <div className="flex flex-wrap justify-between items-center gap-2"><p className="text-xs text-[#64748B]">{ready?filtered.length+' '+c.of+' '+rows.length:c.unknown}</p><div className="flex flex-wrap gap-2"><AdminButton variant="ghost" size="sm" onClick={setFilters}>{c.reset}</AdminButton><AdminButton variant="outline" size="sm" disabled={!ready||!filtered.length} onClick={exportRows} icon={<Download className="size-3.5"/>}>{c.export}</AdminButton></div></div>
       </div>
       {state.loading?<div role="status" className="p-8 text-sm text-[#64748B]">{c.loading}</div>:!w?<div className="p-8 text-sm text-[#64748B]">{c.unavailable}</div>:state.error?<div className="p-8 text-sm text-[#64748B]">{c.unavailable}</div>:!visible.length?<div className="p-10 text-center text-sm text-[#64748B]">{rows.length?c.noResults:c.empty}</div>:<>
       <div className="hidden lg:block overflow-x-auto"><table className="w-full text-left text-xs"><thead className="bg-[#F6F7F5] text-[#64748B]"><tr>{[c.name,c.price,c.duration,c.visibility,c.actions].map(h=><th key={h} scope="col" className="p-3 font-semibold whitespace-nowrap">{h}</th>)}</tr></thead><tbody className="divide-y divide-[#E2E8E5]">{visible.map(r=><tr key={r.id} className="align-top hover:bg-[#F6F7F5]/60">
         <td className="p-3 min-w-[135px] max-w-[260px] break-words"><p className="text-sm font-semibold text-[#172421]">{getLocalizedServiceName(r,lang)}</p><p className="text-xs text-[#64748B] mt-1">{getLocalizedCategoryLabel(r.categoryId,r.categoryLabel,lang)} · {groupLabel(r.bookingServiceId,lang)}</p>{catalogueQuality(r).length>0&&<p className="text-xs text-amber-800 mt-1">{catalogueQuality(r).length} {c.issues}</p>}</td>
         <td className="p-3 font-semibold tabular-nums">{formatServicePriceLocalized(r.price,Boolean(r.isOnwards),lang)}</td><td className="p-3 whitespace-nowrap">{r.estimatedMinutes} {c.mins}</td><td className="p-3">{status(r)}</td><td className="p-3 min-w-[150px]">{controls(r)}</td>
       </tr>)}</tbody></table></div>
       <div className="lg:hidden divide-y divide-[#E2E8E5]">{visible.map(r=><article key={r.id} className="p-3 space-y-2"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="font-semibold text-sm break-words">{getLocalizedServiceName(r,lang)}</h3><p className="text-xs text-[#64748B] break-words mt-1">{getLocalizedCategoryLabel(r.categoryId,r.categoryLabel,lang)} · {r.estimatedMinutes} {c.mins}</p></div><p className="font-semibold text-sm text-[#0B3D2E] text-right">{formatServicePriceLocalized(r.price,Boolean(r.isOnwards),lang)}</p></div>{status(r)}{controls(r)}</article>)}</div>
       <div className="border-t border-[#E2E8E5] p-3 flex flex-wrap gap-2 items-center justify-between"><span className="text-xs text-[#64748B]">{c.showRows} {(activePage-1)*PAGE_SIZE+1}–{Math.min(activePage*PAGE_SIZE,filtered.length)} {c.of} {filtered.length}</span><div className="flex gap-2"><AdminButton variant="outline" size="sm" disabled={activePage<=1} onClick={()=>setPage(activePage-1)}>{c.prev}</AdminButton><AdminButton variant="outline" size="sm" disabled={activePage>=pages} onClick={()=>setPage(activePage+1)}>{c.next}</AdminButton></div></div>
       </>}
     </section>
   </div>
   {editor&&<ServiceEditorDrawer key={editor.initial?.id??'new'} lang={lang} initial={editor.initial} category={category} rows={rows} disabled={!ready} onClose={()=>setEditor(null)} onSave={save}/>}
   {previewId&&<ServicePreviewDrawer key={previewId} lang={lang} current={liveById.get(previewId)??null} draft={rows.find(r=>r.id===previewId)??null} onClose={()=>setPreviewId(null)}/>}
   {reviewOpen&&<ServiceReviewDrawer
     open={reviewOpen}
     lang={lang}
     plan={plan}
     base={w?.base??[]}
     current={w?.current??[]}
     draft={w?.draft??[]}
     ready={ready}
     onClose={()=>setReviewOpen(false)}
     onDiscardItem={(serviceId)=>{try{state.discardItem(serviceId);onToast(reviewDrawerCopy[lang].itemDiscarded);}catch(err){onToast(err instanceof Error?err.message:c.unavailable);}}}
     onRebaseItem={(serviceId)=>{try{state.rebaseItem(serviceId);onToast(reviewDrawerCopy[lang].itemRebased);}catch(err){onToast(err instanceof Error?err.message:c.unavailable);}}}
   />}
 </div>;
}
