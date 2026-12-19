import assert from 'node:assert/strict';
import { test } from 'node:test';
import { catalogueQuality, selectCatalogueRows, catalogueCsv } from '../features/studio-os/modules/services/servicesRules';
import type { CatalogServiceRecord } from './serviceCatalogRules';
const row = (id:string, name:string, price:number):CatalogServiceRecord => ({id,name,nameTa:'சேவை',price,priceDisplay:'₹'+price,published:true,categoryId:'skincare',categoryLabel:'Skin',subgroupTitle:'Facials',estimatedMinutes:60,bookingServiceId:'hydrafacial',benefitHint:'Care',isRegularEssential:false,isEffectivePick:false,sortOrder:10});
const a=row('aa','Facial',200),b=row('bb','Hair',100);
const opts={search:'',category:'all',filter:'all' as const,sort:'order' as const,priceType:'all' as const,changedIds:new Set(['bb']),publishedIds:new Set(['aa']),lang:'en' as const};
test('catalogue search, live visibility, changed filters and stable ID order',()=>{
 assert.deepEqual(selectCatalogueRows([b,a],opts).map(x=>x.id),['aa','bb']);
 assert.deepEqual(selectCatalogueRows([a,b],{...opts,search:'சேவை'}).map(x=>x.id),['aa','bb']);
 assert.deepEqual(selectCatalogueRows([a,b],{...opts,filter:'published'}).map(x=>x.id),['aa']);
 assert.deepEqual(selectCatalogueRows([a,b],{...opts,filter:'changed'}).map(x=>x.id),['bb']);
 assert.deepEqual(selectCatalogueRows([a,b],{...opts,sort:'price'}).map(x=>x.id),['bb','aa']);
});
test('quality distinguishes enquiry-only and invalid durations',()=>{
 assert.deepEqual(catalogueQuality(a),[]);
 assert.ok(catalogueQuality({...a,estimatedMinutes:420}).includes('enquiry-only'));
 assert.ok(catalogueQuality({...a,estimatedMinutes:0}).includes('invalid-duration'));
 assert.ok(catalogueQuality({...a,nameTa:undefined}).includes('missing-tamil'));
});
test('filtered export uses UTF-8 BOM and escapes formula prefixes',()=>{
 const csv=catalogueCsv([{...a,name:'  =1+1'}]);
 assert.ok(csv.startsWith('\uFEFF'));
 assert.ok(csv.includes('"\'  =1+1"'));
 assert.ok(!csv.includes('bb'));
});
