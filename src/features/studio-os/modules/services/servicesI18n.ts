import type { QualityIssue } from './servicesRules';

export const servicesCopy = {
 en: {
 title:'Services & catalogue', subtitle:'Manage service information, pricing and visibility in a private draft workspace.',
 add:'Add service', refresh:'Refresh catalogue', published:'Live published', draft:'Pending changes', categories:'Categories in draft', review:'Needs review', search:'Search name, category or service ID',
 all:'All services', hidden:'Not live', changed:'Changed', quality:'Quality review', category:'Category', priceType:'Price type', fixed:'Fixed', starting:'Starting from', sort:'Sort by', order:'Display order', name:'Name', price:'Price', duration:'Duration', group:'Booking group', visibility:'Visibility', actions:'Actions', proposed:'Proposed', live:'Live', draftOnly:'Draft only — live publishing disabled', liveReady:'Atomic catalogue publishing enabled', liveReadyHint:'Draft changes are reviewed and verified atomically before updating the live catalogue.', publishAction:'Publish changes', publishingNow:'Publishing changes…', publishSuccess:'Catalogue changes published and verified.', session:'Changes are retained during this administrator session, not after browser reload or sign-out.',
 legacy:'An older draft is preserved separately and has not been imported because its base revision is unknown.', unavailable:'Catalogue could not be verified. Editing and export are disabled.', loading:'Verifying catalogue…', noResults:'No services match these filters.', empty:'No service records in the verified catalogue.', reset:'Reset filters', edit:'Edit', preview:'Preview', hide:'Stage hide', show:'Stage show', discard:'Discard changes', discardConfirm:'Discard all draft changes and return to the latest verified catalogue?', blocked:'Publishing disabled', reviewChanges:'Review changes', conflict:'Conflicts require review before publishing.', before:'Live before', after:'Proposed after', newService:'New service', noChanges:'No pending changes.', pending:'Not published', visible:'Visible', notVisible:'Hidden', updated:'Saved to draft', save:'Save to draft', cancel:'Cancel', close:'Close', nameEn:'English name', nameTa:'Tamil name', subgroup:'Service subgroup', benefitEn:'Benefit / description hint (English)', benefitTa:'Benefit / description hint (Tamil)', qualifier:'Price qualifier', waxing:'Waxing variant', none:'None', regular:'Regular essential', effective:'Effective pick', online:'Required online booking slots', enquiry:'Over 360 minutes: special enquiry / split booking', mins:'min', slots:'hourly slots', invalid:'Check required fields, valid whole-number price, and duration between 5 and 480 minutes.', duplicate:'A generated service ID already exists. Try again.', limit:'Catalogue limit reached.', unsaved:'Discard unsaved form changes?', export:'Export filtered draft CSV', prev:'Previous', next:'Next', showRows:'Showing', of:'of', previewTitle:'Service preview', noLive:'Not in the live catalogue', noDraft:'Not in the draft', previewNote:'Admin-only preview. This is not a live customer page.', liveNow:'Live catalogue', proposedNow:'Draft catalogue', qualityTitle:'Catalogue quality', issues:'review suggestions', noIssues:'No review suggestions for this service.', confirmHide:'Stage this service as hidden? Existing bookings will not be changed.', details:'Details', snapshot:'The draft retains its original base while edits are pending. New server changes are reviewed against it.', unknown:'Unavailable', new:'New', edited:'Edited', archived:'Hide proposed', retry:'Retry', oldDraft:'Legacy draft', priceHint:'Current catalogue supports fixed and starting prices; no new payment fields.', required:'Required', unchanged:'Unchanged',
 },
 ta: {
 title:'சேவைகள் மற்றும் பட்டியல்', subtitle:'சேவை விவரங்கள், விலை மற்றும் காட்சிநிலையை தனிப்பட்ட வரைவில் நிர்வகிக்கவும்.',
 add:'சேவை சேர்க்க', refresh:'பட்டியலைப் புதுப்பி', published:'வெளியிடப்பட்டவை', draft:'நிலுவை மாற்றங்கள்', categories:'வரைவுப் பிரிவுகள்', review:'சரிபார்க்க வேண்டும்', search:'பெயர், பிரிவு அல்லது சேவை எண்ணைத் தேடவும்',
 all:'அனைத்து சேவைகள்', hidden:'வெளியிடப்படாதவை', changed:'மாற்றப்பட்டவை', quality:'தர ஆய்வு', category:'பிரிவு', priceType:'விலை வகை', fixed:'நிலையான விலை', starting:'ஆரம்ப விலை', sort:'வரிசைப்படுத்து', order:'காட்சி வரிசை', name:'பெயர்', price:'விலை', duration:'கால அளவு', group:'முன்பதிவு குழு', visibility:'காட்சி நிலை', actions:'செயல்கள்', proposed:'வரைவு', live:'நேரலை', draftOnly:'வரைவு மட்டும் — வெளியீடு முடக்கப்பட்டுள்ளது', liveReady:'பாதுகாப்பான பட்டியல் வெளியீடு இயக்கப்பட்டுள்ளது', liveReadyHint:'மாற்றங்கள் முழுமையாக சரிபார்க்கப்பட்டு ஒன்றாக நேரலைப் பட்டியலில் வெளியிடப்படும்.', publishAction:'மாற்றங்களை வெளியிடு', publishingNow:'மாற்றங்கள் வெளியிடப்படுகின்றன…', publishSuccess:'பட்டியல் மாற்றங்கள் வெளியிடப்பட்டு சரிபார்க்கப்பட்டன.', session:'இந்த நிர்வாக அமர்வில் மட்டும் மாற்றங்கள் இருக்கும். பக்கத்தை மீண்டும் ஏற்றினால் அல்லது வெளியேறினால் அழியும்.',
 legacy:'பழைய வரைவு பாதுகாக்கப்பட்டுள்ளது; அதன் அடிப்படை பதிப்பு தெரியாததால் சேர்க்கப்படவில்லை.', unavailable:'பட்டியலைச் சரிபார்க்க முடியவில்லை. திருத்தமும் ஏற்றுமதியும் முடக்கப்பட்டுள்ளன.', loading:'பட்டியல் சரிபார்க்கப்படுகிறது…', noResults:'வடிகட்டிகளுக்குப் பொருந்தும் சேவைகள் இல்லை.', empty:'சரிபார்க்கப்பட்ட பட்டியலில் சேவைகள் இல்லை.', reset:'வடிகட்டிகளை மீட்டமை', edit:'திருத்து', preview:'முன்னோட்டம்', hide:'மறைக்க வரைவு', show:'காட்ட வரைவு', discard:'மாற்றங்களை கைவிடு', discardConfirm:'அனைத்து வரைவு மாற்றங்களையும் கைவிட்டு சரிபார்க்கப்பட்ட பட்டியலுக்குத் திரும்பவா?', blocked:'வெளியீடு முடக்கப்பட்டுள்ளது', reviewChanges:'மாற்றங்களை ஆய்வு செய்', conflict:'வெளியிடுவதற்கு முன் முரண்பாடுகளைச் சரிபார்க்கவும்.', before:'முந்தைய நேரலை', after:'புதிய வரைவு', newService:'புதிய சேவை', noChanges:'நிலுவை மாற்றங்கள் இல்லை.', pending:'வெளியிடப்படவில்லை', visible:'காண்பிக்கப்படும்', notVisible:'மறைக்கப்பட்டது', updated:'வரைவில் சேமிக்கப்பட்டது', save:'வரைவில் சேமி', cancel:'ரத்து', close:'மூடு', nameEn:'ஆங்கிலப் பெயர்', nameTa:'தமிழ்ப் பெயர்', subgroup:'துணைப் பிரிவு', benefitEn:'சேவை குறிப்பு (ஆங்கிலம்)', benefitTa:'சேவை குறிப்பு (தமிழ்)', qualifier:'விலை குறிப்பு', waxing:'வாக்ஸ் வகை', none:'இல்லை', regular:'வழக்கமான சேவை', effective:'சிறப்பு தேர்வு', online:'ஆன்லைன் முன்பதிவு நேரங்கள்', enquiry:'360 நிமிடங்களுக்கு மேல்: சிறப்பு விசாரணை / பிரித்து முன்பதிவு', mins:'நிமி', slots:'மணி நேரங்கள்', invalid:'பெயர், முழு எண் விலை மற்றும் 5–480 நிமிட கால அளவைச் சரிபார்க்கவும்.', duplicate:'சேவை அடையாளம் ஏற்கனவே உள்ளது. மீண்டும் முயலவும்.', limit:'பட்டியல் வரம்பை அடைந்துள்ளது.', unsaved:'சேமிக்காத படிவ மாற்றங்களை கைவிடவா?', export:'வடிகட்டிய வரைவு CSV', prev:'முந்தைய', next:'அடுத்த', showRows:'காண்பிக்கப்படுகிறது', of:'இல்', previewTitle:'சேவை முன்னோட்டம்', noLive:'நேரலைப் பட்டியலில் இல்லை', noDraft:'வரைவில் இல்லை', previewNote:'நிர்வாக முன்னோட்டம் மட்டும். இது நேரலை வாடிக்கையாளர் பக்கம் அல்ல.', liveNow:'நேரலைப் பட்டியல்', proposedNow:'வரைவுப் பட்டியல்', qualityTitle:'பட்டியல் தர ஆய்வு', issues:'ஆய்வு குறிப்புகள்', noIssues:'இந்த சேவைக்கு ஆய்வுக் குறிப்புகள் இல்லை.', confirmHide:'சேவையை மறைக்கும் வரைவு உருவாக்கவா? முன்பதிவுகள் மாற்றப்படாது.', details:'விவரங்கள்', snapshot:'நிலுவை மாற்றங்கள் இருக்கும்போது அசல் அடிப்படை பாதுகாக்கப்படும். புதிய சேவையக மாற்றங்கள் அதனுடன் ஒப்பிடப்படும்.', unknown:'கிடைக்கவில்லை', new:'புதியது', edited:'திருத்தப்பட்டது', archived:'மறைக்க முன்மொழிவு', retry:'மீண்டும் முயல்', oldDraft:'பழைய வரைவு', priceHint:'நிலையான மற்றும் ஆரம்ப விலை மட்டும் ஆதரிக்கப்படுகிறது.', required:'அவசியம்', unchanged:'மாற்றமில்லை',
 }
} as const;
export type ServiceCopy = typeof servicesCopy.en | typeof servicesCopy.ta;
export const qualityCopy: Record<'en'|'ta',Record<QualityIssue,string>> = {
 en: {'missing-tamil':'Tamil name missing','missing-benefit':'Service hint missing','invalid-price':'Invalid price','invalid-duration':'Invalid duration','enquiry-only':'Exceeds online booking duration','missing-group':'Booking group missing'},
 ta: {'missing-tamil':'தமிழ்ப் பெயர் இல்லை','missing-benefit':'சேவை குறிப்பு இல்லை','invalid-price':'தவறான விலை','invalid-duration':'தவறான கால அளவு','enquiry-only':'ஆன்லைன் நேர வரம்பு மீறல்','missing-group':'முன்பதிவு குழு இல்லை'}
};
export const fieldLabelCopy: Record<'en'|'ta', Record<string, string>> = {
 en: {
  name: 'English name',
  nameTa: 'Tamil name',
  categoryId: 'Category',
  categoryLabel: 'Category label',
  subgroupTitle: 'Subgroup',
  price: 'Price (INR)',
  isOnwards: 'Starting price',
  qualifier: 'Price qualifier',
  waxingVariant: 'Waxing variant',
  bookingServiceId: 'Booking group',
  estimatedMinutes: 'Duration (min)',
  isRegularEssential: 'Regular essential',
  isEffectivePick: 'Effective pick',
  benefitHint: 'Benefit hint (EN)',
  benefitHintTa: 'Benefit hint (TA)',
  published: 'Visibility',
  sortOrder: 'Display order',
 },
 ta: {
  name: 'ஆங்கிலப் பெயர்',
  nameTa: 'தமிழ்ப் பெயர்',
  categoryId: 'பிரிவு',
  categoryLabel: 'பிரிவு தலைப்பு',
  subgroupTitle: 'துணைப் பிரிவு',
  price: 'விலை (INR)',
  isOnwards: 'ஆரம்ப விலை',
  qualifier: 'விலை குறிப்பு',
  waxingVariant: 'வாக்ஸ் வகை',
  bookingServiceId: 'முன்பதிவு குழு',
  estimatedMinutes: 'கால அளவு (நிமி)',
  isRegularEssential: 'வழக்கமான சேவை',
  isEffectivePick: 'சிறப்பு தேர்வு',
  benefitHint: 'சேவை குறிப்பு (ஆங்கிலம்)',
  benefitHintTa: 'சேவை குறிப்பு (தமிழ்)',
  published: 'காட்சி நிலை',
  sortOrder: 'காட்சி வரிசை',
 },
};
export const conflictKindCopy: Record<'en'|'ta', Record<string, string>> = {
 en: {
  'invalid-id': 'Service ID format is invalid.',
  'duplicate-id': 'Duplicate service ID detected in snapshot.',
  'missing-from-draft': 'An existing service is missing from your draft. Deletion is blocked.',
  'id-already-exists': 'Another administrator created a service with this same ID.',
  'removed-on-server': 'This service is no longer present on the server.',
  'changed-on-server': 'Another administrator modified this service after your draft started.',
 },
 ta: {
  'invalid-id': 'சேவை அடையாள எண் வடிவம் தவறானது.',
  'duplicate-id': 'நகல் சேவை அடையாள எண் கண்டறியப்பட்டது.',
  'missing-from-draft': 'ஏற்கனவே உள்ள சேவை வரைவில் இல்லை. நீக்கம் தடை செய்யப்பட்டுள்ளது.',
  'id-already-exists': 'இதே அடையாள எண்ணுடன் மற்றொரு நிர்வாகி சேவையை உருவாக்கியுள்ளார்.',
  'removed-on-server': 'இந்த சேவை சேவையகத்தில் இப்போது இல்லை.',
  'changed-on-server': 'உங்கள் வரைவு தொடங்கிய பிறகு மற்றொரு நிர்வாகி இந்த சேவையை மாற்றியுள்ளார்.',
 },
};
export const reviewDrawerCopy: Record<'en'|'ta', {
  discardItem: string;
  rebaseItem: string;
  baseLabel: string;
  serverLabel: string;
  draftLabel: string;
  confirmCheck: string;
  publishDisabledHint: string;
  publishEnabledHint: string;
  publishingLockHint: string;
  reconcileTitle: string;
  reconcileAction: string;
  requestRefLabel: string;
  editingLockedBanner: string;
  outcomeUnauthorized: string;
  outcomeConflict: string;
  outcomeValidation: string;
  outcomeRpcUnavailable: string;
  outcomeNetworkPre: string;
  outcomeNetworkUnknown: string;
  outcomeUnknown: string;
  outcomeRefreshFailed: string;
  outcomeReconciliation: string;
  outcomeSuccess: string;
  slotsRequired: string;
  changedFieldsLabel: string;
  summaryNew: string;
  summaryEdited: string;
  summaryHidden: string;
  summaryConflicts: string;
  validationErrorsTitle: string;
  itemDiscarded: string;
  itemRebased: string;
}> = {
 en: {
  discardItem: 'Discard this draft change',
  rebaseItem: 'Keep my draft & re-confirm on latest',
  baseLabel: 'Original base',
  serverLabel: 'Latest live server',
  draftLabel: 'Your local draft',
  confirmCheck: 'I have reviewed all changed prices, durations, slots, and visibility settings.',
  publishDisabledHint: 'Live atomic publishing remains disabled until the approved PostgreSQL publishing RPC is deployed and verified.',
  publishEnabledHint: 'Publishing applies all approved changes atomically, verifies persisted records, and refreshes the live public menu. Drafts are cleared only after verification succeeds.',
  publishingLockHint: 'Publishing in progress — editing and closing are temporarily locked.',
  reconcileTitle: 'Reconciliation required before further edits',
  reconcileAction: 'Reconcile / retry same request',
  requestRefLabel: 'Request ID',
  editingLockedBanner: 'A previous publish attempt has an unconfirmed outcome. Open Review changes to reconcile using the same request ID before making more edits.',
  outcomeUnauthorized: 'Your administrator session is not authorized to publish catalogue changes. Drafts are preserved.',
  outcomeConflict: 'Another administrator updated one or more services. Review the latest live values before publishing again. Drafts are preserved.',
  outcomeValidation: 'One or more draft services failed validation. Fix the highlighted fields and review again.',
  outcomeRpcUnavailable: 'Atomic catalogue publishing is currently unavailable. Drafts are preserved and no legacy fallback was used.',
  outcomeNetworkPre: 'Could not verify the latest catalogue before publishing due to a connection issue. Drafts are preserved.',
  outcomeNetworkUnknown: 'The connection dropped before publication could be confirmed. Reconcile using the same request ID before retrying.',
  outcomeUnknown: 'The publish response could not be confirmed. Reconcile using the same request ID before retrying.',
  outcomeRefreshFailed: 'Changes were saved on the server, but refreshing the catalogue or public cache failed. Reconcile to verify before editing further.',
  outcomeReconciliation: 'Authoritative server records did not match the approved draft payload. Drafts are preserved — reconcile before continuing.',
  outcomeSuccess: 'All approved catalogue changes were published, verified against the database, and synchronized with the public menu.',
  slotsRequired: 'Hourly slots',
  changedFieldsLabel: 'Changed fields',
  summaryNew: 'New',
  summaryEdited: 'Modified',
  summaryHidden: 'Hide proposed',
  summaryConflicts: 'Conflicts',
  validationErrorsTitle: 'Validation checks failed',
  itemDiscarded: 'Discarded draft change for this service. Unrelated edits preserved.',
  itemRebased: 'Updated base to the latest verified record. Review your draft edit before publishing.',
 },
 ta: {
  discardItem: 'இந்த வரைவு மாற்றத்தைக் கைவிடு',
  rebaseItem: 'என் வரைவை வைத்து சமீபத்திய பதிப்பில் உறுதிசெய்',
  baseLabel: 'அசல் அடிப்படை',
  serverLabel: 'சமீபத்திய நேரலை',
  draftLabel: 'உங்கள் வரைவு',
  confirmCheck: 'விலை, கால அளவு, மணி நேரங்கள் மற்றும் காட்சிநிலை மாற்றங்களைச் சரிபார்த்தேன்.',
  publishDisabledHint: 'அங்கீகரிக்கப்பட்ட PostgreSQL வெளியீட்டு RPC பயன்படுத்தப்பட்டு சரிபார்க்கப்படும் வரை நேரலை வெளியீடு முடக்கப்பட்டுள்ளது.',
  publishEnabledHint: 'வெளியீடு அனைத்து அங்கீகரிக்கப்பட்ட மாற்றங்களையும் ஒன்றாகச் சேமித்து, தரவுத்தளப் பதிவுகளைச் சரிபார்த்து, பொது மெனுவைப் புதுப்பிக்கும். சரிபார்ப்பு முடிந்த பின்னரே வரைவுகள் அழிக்கப்படும்.',
  publishingLockHint: 'வெளியீடு நடைபெறுகிறது — திருத்தமும் மூடுவதும் தற்காலிகமாகப் பூட்டப்பட்டுள்ளன.',
  reconcileTitle: 'மேலும் திருத்தும் முன் சரிபார்ப்பு தேவை',
  reconcileAction: 'அதே கோரிக்கை எண்ணுடன் மீண்டும் சரிபார்',
  requestRefLabel: 'கோரிக்கை எண்',
  editingLockedBanner: 'முந்தைய வெளியீட்டு முயற்சியின் முடிவு உறுதிசெய்யப்படவில்லை. மேலும் திருத்தும் முன் மாற்றங்கள் ஆய்வைத் திறந்து அதே கோரிக்கை எண்ணுடன் சரிபார்க்கவும்.',
  outcomeUnauthorized: 'இந்த நிர்வாக அமர்வுக்குப் பட்டியலை வெளியிடும் அனுமதி இல்லை. வரைவுகள் பாதுகாக்கப்பட்டுள்ளன.',
  outcomeConflict: 'மற்றொரு நிர்வாகி ஒன்று அல்லது அதற்கு மேற்பட்ட சேவைகளை மாற்றியுள்ளார். சமீபத்திய மதிப்புகளைச் சரிபார்க்கவும். வரைவுகள் பாதுகாக்கப்பட்டுள்ளன.',
  outcomeValidation: 'சில வரைவு சேவைகள் சரிபார்ப்பில் தோல்வியடைந்தன. பிழைகளைத் திருத்தி மீண்டும் ஆய்வு செய்யவும்.',
  outcomeRpcUnavailable: 'பாதுகாப்பான பட்டியல் வெளியீட்டுச் சேவை தற்போது கிடைக்கவில்லை. வரைவுகள் பாதுகாக்கப்பட்டுள்ளன.',
  outcomeNetworkPre: 'இணைப்புச் சிக்கலால் சமீபத்திய பட்டியலைச் சரிபார்க்க முடியவில்லை. வரைவுகள் பாதுகாக்கப்பட்டுள்ளன.',
  outcomeNetworkUnknown: 'வெளியீட்டை உறுதிசெய்யும் முன் இணைப்புத் துண்டிக்கப்பட்டது. மீண்டும் முயலும் முன் அதே கோரிக்கை எண்ணுடன் சரிபார்க்கவும்.',
  outcomeUnknown: 'வெளியீட்டு பதிலை உறுதிசெய்ய முடியவில்லை. அதே கோரிக்கை எண்ணுடன் மீண்டும் சரிபார்க்கவும்.',
  outcomeRefreshFailed: 'மாற்றங்கள் சேவையகத்தில் சேமிக்கப்பட்டன, ஆனால் பட்டியல் புதுப்பிப்பு தோல்வியடைந்தது. தொடரும் முன் சரிபார்க்கவும்.',
  outcomeReconciliation: 'சேவையகப் பதிவுகள் அங்கீகரிக்கப்பட்ட வரைவுடன் பொருந்தவில்லை. வரைவுகள் பாதுகாக்கப்பட்டுள்ளன.',
  outcomeSuccess: 'அனைத்து மாற்றங்களும் வெளியிடப்பட்டு, தரவுத்தளத்தில் சரிபார்க்கப்பட்டு, பொது மெனுவில் புதுப்பிக்கப்பட்டன.',
  slotsRequired: 'மணி நேரங்கள்',
  changedFieldsLabel: 'மாற்றப்பட்ட விவரங்கள்',
  summaryNew: 'புதியவை',
  summaryEdited: 'திருத்தப்பட்டவை',
  summaryHidden: 'மறைக்க முன்மொழிவு',
  summaryConflicts: 'முரண்பாடுகள்',
  validationErrorsTitle: 'சரிபார்ப்பு பிழைகள்',
  itemDiscarded: 'இந்த சேவையின் வரைவு மாற்றம் கைவிடப்பட்டது. மற்ற மாற்றங்கள் பாதுகாக்கப்பட்டுள்ளன.',
  itemRebased: 'சமீபத்திய சேவையகப் பதிப்பு அடிப்படையாக அமைக்கப்பட்டது. மாற்றத்தை மீண்டும் சரிபார்க்கவும்.',
 },
};
export function groupLabel(id:string,lang:'en'|'ta'):string {
 const labels:Record<string,[string,string]> = {
 'hydrafacial':['Salon skin / spa / nails','சருமம் / ஸ்பா / நகங்கள்'],
 'keratin':['Salon hair','கூந்தல் பராமரிப்பு'],
 'hd-bridal':['Bridal / makeup','மணப்பெண் / ஒப்பனை'],
 'hair-arch':['Event hair styling','நிகழ்ச்சி கூந்தல் அலங்காரம்']
 };
 return labels[id]?.[lang === 'ta' ? 1 : 0] ?? id;
}
