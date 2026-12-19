import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planCatalogueChanges } from './catalogueChangePlan.js';
import type { CatalogServiceRecord } from './serviceCatalogRules';

function row(id: string, price = 100, published = true): CatalogServiceRecord {
  return { id, name: id, price, priceDisplay: '₹' + price, published, estimatedMinutes: 60, categoryId: 'skincare', categoryLabel: 'Skin', subgroupTitle: 'Facials', bookingServiceId: 'hydrafacial', isRegularEssential: false, isEffectivePick: false, sortOrder: 10 };
}
const a = row('a'), b = row('b'), c = row('c');

test("unchanged", () => assert.equal((()=>planCatalogueChanges([a],[a],[a]).upserts.length===0)(), true));
test("modified and new only", () => assert.equal((()=>{let r=planCatalogueChanges([a],[{...a,price:200},b],[a]);return r.canPublish&&r.upserts.length===2&&r.changes[0].fields.join()==="price"})(), true));
test("unrelated concurrent row preserved", () => assert.equal((()=>{let r=planCatalogueChanges([a],[{...a,price:200}],[a,c]);return r.canPublish&&r.upserts.length===1&&r.upserts[0].id==="a"})(), true));
test("missing row blocked", () => assert.equal((()=>{let r=planCatalogueChanges([a,b],[a],[a,b]);return !r.canPublish&&r.upserts.length===0&&r.issues[0].kind==="missing-from-draft"})(), true));
test("unpublish not delete", () => assert.equal((()=>{let r=planCatalogueChanges([a],[{...a,published:false}],[a]);return r.canPublish&&r.changes[0].kind==="unpublish"&&r.upserts[0].published===false})(), true));
test("concurrent edit blocked", () => assert.equal((()=>{let r=planCatalogueChanges([a],[{...a,price:200}],[{...a,price:300}]);return !r.canPublish&&r.upserts.length===0&&r.issues[0].kind==="changed-on-server"})(), true));
test("duplicate blocked", () => assert.equal((()=>!planCatalogueChanges([a],[a,a],[a]).canPublish)(), true));
test("new ID collision blocked", () => assert.equal((()=>!planCatalogueChanges([a],[a,b],[a,b]).canPublish)(), true));
test("remote deletion blocked", () => assert.equal((()=>!planCatalogueChanges([a],[{...a,price:200}],[]).canPublish)(), true));
test("already-applied change no-op", () => assert.equal((()=>{let x={...a,price:200};return planCatalogueChanges([a],[x],[x]).upserts.length===0})(), true));
test("unchanged server edits not overwritten", () => assert.equal((()=>planCatalogueChanges([a],[a],[{...a,price:300}]).upserts.length===0)(), true));
test("invalid ID blocked", () => assert.equal((()=>!planCatalogueChanges([], [row("")], []).canPublish)(), true));
