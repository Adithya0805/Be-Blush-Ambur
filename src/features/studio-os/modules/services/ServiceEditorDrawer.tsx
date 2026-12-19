import React, { useId, useState } from 'react';
import { SERVICE_MENU_CATEGORIES, type ServiceCategoryId, type WaxingVariantId } from '../../../../data/serviceMenuData';
import { generateServiceId, getLocalizedCategoryLabel, formatServicePriceDisplay, type CatalogServiceRecord } from '../../../../lib/serviceCatalogRules';
import { validateBookingDurationMinutes } from '../../../../lib/bookingRules';
import { AdminButton, AdminDrawer, AdminInput, AdminSelect } from '../../components/ui';
import { groupLabel, servicesCopy } from './servicesI18n';

type Props = { lang:'en'|'ta'; initial:CatalogServiceRecord|null; category:string; rows:readonly CatalogServiceRecord[]; disabled:boolean; onClose:()=>void; onSave:(record:CatalogServiceRecord)=>void };
const groupIds = ['hydrafacial','keratin','hd-bridal','hair-arch'];

export function ServiceEditorDrawer({lang,initial,category,rows,disabled,onClose,onSave}:Props) {
 const c = servicesCopy[lang];
 const formId = useId();
 const cat = SERVICE_MENU_CATEGORIES.find(x=>x.id===category) ?? SERVICE_MENU_CATEGORIES[0];
 const [form,setForm] = useState(() => ({
   name:initial?.name ?? '', nameTa:initial?.nameTa ?? '', categoryId:initial?.categoryId ?? cat.id,
   subgroupTitle:initial?.subgroupTitle ?? cat.subgroups[0]?.title ?? '',
   price:initial ? String(initial.price) : '', estimatedMinutes:initial ? String(initial.estimatedMinutes) : '',
   isOnwards:Boolean(initial?.isOnwards), qualifier:initial?.qualifier ?? '',
   waxingVariant:initial?.waxingVariant ?? '', bookingServiceId:initial?.bookingServiceId ?? '',
   benefitHint:initial?.benefitHint ?? '', benefitHintTa:initial?.benefitHintTa ?? '',
   published:initial?.published ?? false, isRegularEssential:initial?.isRegularEssential ?? false,
   isEffectivePick:initial?.isEffectivePick ?? false,
   sortOrder:String(initial?.sortOrder ?? Math.min(10000,Math.max(0,...rows.map(r=>r.sortOrder))+10))
 }));
 const [dirty,setDirty]=useState(false);
 const [error,setError]=useState('');
 const set = <K extends keyof typeof form>(key:K,value:(typeof form)[K])=>{ setForm(prev=>({...prev,[key]:value}));setDirty(true);setError(''); };
 const close=()=>{if(!dirty||window.confirm(c.unsaved))onClose();};
 const changeCategory=(id:ServiceCategoryId)=>{
   const selected=SERVICE_MENU_CATEGORIES.find(x=>x.id===id);
   setForm(prev=>({...prev,categoryId:id,subgroupTitle:selected?.subgroups[0]?.title??'',waxingVariant:id==='skincare'?prev.waxingVariant:''}));
   setDirty(true);setError('');
 };
 const duration=Number(form.estimatedMinutes);
 const durationValid=form.estimatedMinutes.trim()!==''&&Number.isInteger(duration)&&duration>=5&&duration<=480;
 const bookingDuration=validateBookingDurationMinutes(duration);
 const submit=(event:React.FormEvent)=>{
   event.preventDefault();
   if(disabled) {setError(c.unavailable);return;}
   const price=Number(form.price),sortOrder=Number(form.sortOrder);
   const categoryMeta=SERVICE_MENU_CATEGORIES.find(x=>x.id===form.categoryId);
   if(form.name.trim().length<2||form.name.trim().length>80||form.nameTa.trim().length>100||
      !categoryMeta||!form.subgroupTitle.trim()||form.subgroupTitle.trim().length>60||
      form.price.trim()===''||!Number.isInteger(price)||price<0||price>500000||!durationValid||
      !form.sortOrder.trim()||!Number.isInteger(sortOrder)||sortOrder<0||sortOrder>10000||
      !form.bookingServiceId.trim()||form.bookingServiceId.length>40||
      form.qualifier.length>40||form.benefitHint.length>140||form.benefitHintTa.length>160){setError(c.invalid);return;}
   const id=initial?.id??generateServiceId(form.name);
   if(!initial&&rows.some(x=>x.id===id)){setError(c.duplicate);return;}
   const record:CatalogServiceRecord={
     ...initial,id,name:form.name.trim(),nameTa:form.nameTa.trim()||undefined,
     categoryId:form.categoryId,categoryLabel:initial&&initial.categoryId===form.categoryId?initial.categoryLabel:categoryMeta.shortLabel,
     subgroupTitle:form.subgroupTitle.trim(),price,priceDisplay:formatServicePriceDisplay(price,form.isOnwards),
     estimatedMinutes:duration,isOnwards:form.isOnwards,qualifier:form.qualifier.trim()||undefined,
     waxingVariant:(form.waxingVariant||undefined) as WaxingVariantId|undefined,
     bookingServiceId:form.bookingServiceId,benefitHint:form.benefitHint.trim()||undefined,
     benefitHintTa:form.benefitHintTa.trim()||undefined,published:form.published,
     isRegularEssential:form.isRegularEssential,isEffectivePick:form.isEffectivePick,sortOrder
   };
   try {onSave(record);} catch(err){setError(err instanceof Error?err.message:c.invalid);}
 };
 const groups=Array.from(new Set([...groupIds,...(initial?.bookingServiceId?[initial.bookingServiceId]:[])]));
 const section='text-xs font-semibold uppercase tracking-wide text-[#64748B] border-b border-[#E2E8E5] pb-2';
 const area='w-full rounded-lg border border-[#E2E8E5] p-3 text-sm focus:ring-2 focus:ring-[#0B3D2E]';
 return <AdminDrawer open title={initial?c.edit+' · '+initial.name:c.add} subtitle={c.draftOnly} closeLabel={c.close} onClose={close}
   footer={<div className="flex gap-2"><AdminButton variant="outline" className="flex-1" onClick={close}>{c.cancel}</AdminButton><AdminButton className="flex-1" type="submit" form={formId} disabled={disabled}>{c.save}</AdminButton></div>}>
   <form id={formId} onSubmit={submit} className="space-y-5">
     <h3 className={section}>{c.details}</h3>
     <AdminInput label={c.nameEn} required maxLength={80} value={form.name} onChange={e=>set('name',e.target.value)}/>
     <AdminInput label={c.nameTa} maxLength={100} value={form.nameTa} onChange={e=>set('nameTa',e.target.value)}/>
     <AdminSelect label={c.category} value={form.categoryId} onChange={e=>changeCategory(e.target.value as ServiceCategoryId)}>
       {SERVICE_MENU_CATEGORIES.map(x=><option key={x.id} value={x.id}>{getLocalizedCategoryLabel(x.id,x.shortLabel,lang)}</option>)}
     </AdminSelect>
     <AdminInput label={c.subgroup} required maxLength={60} value={form.subgroupTitle} onChange={e=>set('subgroupTitle',e.target.value)}/>
     {form.categoryId==='skincare'&&<AdminSelect label={c.waxing} value={form.waxingVariant} onChange={e=>set('waxingVariant',e.target.value as WaxingVariantId|'')}>
       <option value="">{c.none}</option>{['hot','flavour','rollon'].map(x=><option key={x} value={x}>{x}</option>)}
     </AdminSelect>}
     <h3 className={section}>{c.price}</h3>
     <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><AdminInput label={c.price+' (INR)'} type="number" required min={0} max={500000} step={1} value={form.price} onChange={e=>set('price',e.target.value)}/>
       <AdminSelect label={c.priceType} value={form.isOnwards?'starting':'fixed'} onChange={e=>set('isOnwards',e.target.value==='starting')}><option value="fixed">{c.fixed}</option><option value="starting">{c.starting}</option></AdminSelect></div>
     <AdminInput label={c.qualifier} maxLength={40} value={form.qualifier} onChange={e=>set('qualifier',e.target.value)}/>
     <p className="text-xs text-[#64748B]">{c.priceHint}</p>
     <h3 className={section}>{c.duration}</h3>
     <AdminInput label={c.duration+' ('+c.mins+')'} type="number" required min={5} max={480} step={1} value={form.estimatedMinutes} onChange={e=>set('estimatedMinutes',e.target.value)}/>
     {durationValid&&<div className={'rounded-lg border p-3 text-xs font-medium '+(bookingDuration.valid?'bg-[#F6F7F5] border-[#E2E8E5]':'bg-amber-50 border-amber-200 text-amber-900')}>{bookingDuration.valid?c.online+': '+bookingDuration.slotCount+' '+c.slots:c.enquiry}</div>}
     <AdminSelect label={c.group} required value={form.bookingServiceId} onChange={e=>set('bookingServiceId',e.target.value)}><option value="">{c.required}</option>{groups.map(id=><option key={id} value={id}>{groupLabel(id,lang)}</option>)}</AdminSelect>
     <h3 className={section}>{c.visibility}</h3>
     <label className="block text-xs font-semibold">{c.benefitEn}<textarea className={area} rows={3} maxLength={140} value={form.benefitHint} onChange={e=>set('benefitHint',e.target.value)}/></label>
     <label className="block text-xs font-semibold">{c.benefitTa}<textarea className={area} rows={3} maxLength={160} value={form.benefitHintTa} onChange={e=>set('benefitHintTa',e.target.value)}/></label>
     <AdminInput label={c.order} type="number" required min={0} max={10000} step={1} value={form.sortOrder} onChange={e=>set('sortOrder',e.target.value)}/>
     {([['published',c.visible],['isRegularEssential',c.regular],['isEffectivePick',c.effective]] as const).map(([key,label])=><label key={key} className="flex min-h-[44px] items-center gap-3 text-sm"><input type="checkbox" className="size-5 accent-[#0B3D2E]" checked={form[key]} onChange={e=>set(key,e.target.checked)}/>{label}</label>)}
     {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
   </form>
 </AdminDrawer>;
}
