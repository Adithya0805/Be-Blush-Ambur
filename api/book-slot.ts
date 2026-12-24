import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

interface VercelReq {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: Record<string, unknown>;
}

interface VercelRes {
  setHeader?: (name: string, value: string) => void;
  status: (code: number) => { json: (data: unknown) => void };
}

const MAX_BODY_BYTES = 16_384;
const SERVICE_ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const IDEMPOTENCY_KEY_RE = /^[a-zA-Z0-9_-]{8,128}$/;

function stripControlChars(raw: string): string {
  return raw.replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

function normalizeIndianPhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const digits = raw.replace(/\D/g, '');
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return digits;
  return null;
}

function getClientIp(req: VercelReq): string {
  const vercelIp = req.headers?.['x-vercel-forwarded-for'];
  const rawVercel = Array.isArray(vercelIp) ? vercelIp[0] : vercelIp;
  if (typeof rawVercel === 'string' && rawVercel.trim()) {
    return rawVercel.split(',')[0].trim().slice(0, 64);
  }
  const realIp = req.headers?.['x-real-ip'];
  const rawReal = Array.isArray(realIp) ? realIp[0] : realIp;
  if (typeof rawReal === 'string' && rawReal.trim()) {
    return rawReal.trim().slice(0, 64);
  }
  const xff = req.headers?.['x-forwarded-for'];
  const rawXff = Array.isArray(xff) ? xff[0] : xff;
  if (typeof rawXff === 'string' && rawXff.trim()) {
    return rawXff.split(',')[0].trim().slice(0, 64);
  }
  return 'unknown';
}

function hashRateLimitKey(raw: string): string {
  return createHash('sha256').update(raw).digest('hex').slice(0, 32);
}

function getTodayKolkataDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function isValidCalendarDate(dateStr: string): boolean {
  if (!DATE_RE.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function toSafeBookingError(rawMessage: string): string {
  const msg = rawMessage || '';
  if (
    msg.startsWith('CATALOGUE_CHANGED:') ||
    msg.includes('Selected service is unknown or unpublished') ||
    msg.includes('Online bookings are limited to 360 minutes') ||
    msg.includes('Slot count cannot be smaller') ||
    msg.includes('Maximum 2 active holds') ||
    msg.includes('That time slot was just reserved') ||
    msg.includes('Selected time is outside studio operating hours') ||
    msg.includes('Studio is closed on this date') ||
    msg.includes('Cannot book a time slot in the past') ||
    msg.includes('One of the selected hours is blocked') ||
    msg.includes('Bridal and special-event services require') ||
    msg.includes('Regular salon services must be booked') ||
    msg.includes('Idempotency key conflict') ||
    msg.includes('Please enter your full name') ||
    msg.includes('Please enter a valid 10-digit Indian mobile')
  ) {
    return msg;
  }
  return 'Unable to complete booking request right now. Please try again.';
}

interface ExpectedServiceSnapshot {
  id: string;
  price: number;
  is_onwards: boolean;
  estimated_minutes: number;
}

function validateExpectedBookingSnapshots(
  body: Record<string, unknown>,
  requestedIds: string[]
):
  | {
      ok: true;
      expectedPriceInr: number;
      expectedDurationMinutes: number;
      expectedServices: ExpectedServiceSnapshot[];
    }
  | { ok: false; error: string } {
  const expectedPriceInr = Number(body.p_expected_price_inr);
  if (
    body.p_expected_price_inr === undefined ||
    body.p_expected_price_inr === null ||
    typeof body.p_expected_price_inr !== 'number' ||
    !Number.isInteger(expectedPriceInr) ||
    expectedPriceInr < 0 ||
    expectedPriceInr > 5_000_000
  ) {
    return { ok: false, error: 'Accepted total price snapshot is required.' };
  }

  const expectedDurationMinutes = Number(body.p_expected_duration_minutes);
  if (
    body.p_expected_duration_minutes === undefined ||
    body.p_expected_duration_minutes === null ||
    typeof body.p_expected_duration_minutes !== 'number' ||
    !Number.isInteger(expectedDurationMinutes) ||
    expectedDurationMinutes < 5 ||
    expectedDurationMinutes > 360
  ) {
    return { ok: false, error: 'Accepted total duration snapshot is required (5 to 360 minutes).' };
  }

  if (!Array.isArray(body.p_expected_services) || body.p_expected_services.length === 0) {
    return { ok: false, error: 'Accepted per-service snapshots are required.' };
  }

  const requestedSet = new Set(requestedIds);
  const seen = new Set<string>();
  const cleaned: ExpectedServiceSnapshot[] = [];

  for (const rawItem of body.p_expected_services) {
    if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) {
      return { ok: false, error: 'Invalid per-service snapshot format.' };
    }
    const item = rawItem as Record<string, unknown>;
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const price = item.price;
    const isOnwards = item.is_onwards;
    const estimatedMinutes = item.estimated_minutes;

    if (!SERVICE_ID_RE.test(id) || seen.has(id) || !requestedSet.has(id)) {
      return { ok: false, error: 'Accepted service snapshots must match selected services.' };
    }
    if (
      typeof price !== 'number' ||
      !Number.isInteger(price) ||
      price < 0 ||
      price > 500_000 ||
      typeof isOnwards !== 'boolean' ||
      typeof estimatedMinutes !== 'number' ||
      !Number.isInteger(estimatedMinutes) ||
      estimatedMinutes < 5 ||
      estimatedMinutes > 480
    ) {
      return { ok: false, error: 'Invalid price or duration in accepted service snapshot.' };
    }

    seen.add(id);
    cleaned.push({
      id,
      price,
      is_onwards: isOnwards,
      estimated_minutes: estimatedMinutes,
    });
  }

  if (cleaned.length !== requestedSet.size) {
    return { ok: false, error: 'Accepted service snapshot count does not match selected services.' };
  }

  cleaned.sort((a, b) => a.id.localeCompare(b.id));
  return {
    ok: true,
    expectedPriceInr,
    expectedDurationMinutes,
    expectedServices: cleaned,
  };
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const contentLength = Number(req.headers?.['content-length'] ?? 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    res.status(413).json({ error: 'Request payload too large.' });
    return;
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    res.status(500).json({ error: 'Server booking configuration is incomplete.' });
    return;
  }

  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    res.status(400).json({ error: 'Invalid request body.' });
    return;
  }

  if (JSON.stringify(body).length > MAX_BODY_BYTES) {
    res.status(413).json({ error: 'Request payload too large.' });
    return;
  }

  const date = typeof body.p_date === 'string' ? body.p_date.trim() : '';
  if (!isValidCalendarDate(date) || date < getTodayKolkataDate()) {
    res.status(400).json({ error: 'Please select a valid today or future date.' });
    return;
  }

  const chair = body.p_chair === 'bridal' ? 'bridal' : body.p_chair === 'salon' ? 'salon' : null;
  if (!chair) {
    res.status(400).json({ error: 'Invalid chair selection.' });
    return;
  }

  const hour = Number(body.p_time);
  const minHour = chair === 'bridal' ? 4 : 9;
  if (!Number.isInteger(hour) || hour < minHour || hour > 20) {
    res.status(400).json({ error: 'Selected time is outside studio operating hours.' });
    return;
  }

  const slotCount =
    body.p_slot_count === undefined || body.p_slot_count === null
      ? null
      : Number(body.p_slot_count);
  if (slotCount !== null && (!Number.isInteger(slotCount) || slotCount < 1 || slotCount > 6)) {
    res.status(400).json({
      error: 'Online bookings are limited to 360 minutes (6 hours) per appointment.',
    });
    return;
  }

  const serviceId = typeof body.p_service_id === 'string' ? body.p_service_id.trim() : '';
  if (!SERVICE_ID_RE.test(serviceId)) {
    res.status(400).json({ error: 'Selected service is unknown or unpublished.' });
    return;
  }

  let serviceIds: string[] | null = null;
  if (body.p_service_ids !== undefined && body.p_service_ids !== null) {
    if (!Array.isArray(body.p_service_ids) || body.p_service_ids.length > 25) {
      res.status(400).json({ error: 'Invalid service selection.' });
      return;
    }
    const cleaned = body.p_service_ids
      .filter((id): id is string => typeof id === 'string')
      .map((id) => id.trim())
      .filter(Boolean);
    if (cleaned.length === 0 || cleaned.some((id) => !SERVICE_ID_RE.test(id))) {
      res.status(400).json({ error: 'Selected service is unknown or unpublished.' });
      return;
    }
    serviceIds = Array.from(new Set(cleaned));
  }

  const customerName =
    typeof body.p_customer_name === 'string' ? stripControlChars(body.p_customer_name) : '';
  if (customerName.length < 2 || customerName.length > 80) {
    res.status(400).json({ error: 'Please enter your full name (2 to 80 characters).' });
    return;
  }

  const customerPhone = normalizeIndianPhone(body.p_customer_phone);
  if (!customerPhone) {
    res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    return;
  }

  const notes =
    typeof body.p_notes === 'string' ? stripControlChars(body.p_notes).slice(0, 400) : '';

  let idempotencyKey: string | null = null;
  if (body.p_idempotency_key !== undefined && body.p_idempotency_key !== null) {
    if (
      typeof body.p_idempotency_key !== 'string' ||
      !IDEMPOTENCY_KEY_RE.test(body.p_idempotency_key.trim())
    ) {
      res.status(400).json({ error: 'Invalid idempotency key.' });
      return;
    }
    idempotencyKey = body.p_idempotency_key.trim();
  }

  // Server-controlled Booking Request V2 feature flag (DISABLED by default).
  const useBookingRpcV2 = process.env.ENABLE_BOOKING_RPC_V2 === 'true';
  const requestedIds = serviceIds && serviceIds.length > 0 ? serviceIds : [serviceId];
  const hasAnySnapshotField =
    (body.p_expected_price_inr !== undefined && body.p_expected_price_inr !== null) ||
    (body.p_expected_duration_minutes !== undefined && body.p_expected_duration_minutes !== null) ||
    (body.p_expected_services !== undefined && body.p_expected_services !== null);

  let v2Snapshots:
    | {
        expectedPriceInr: number;
        expectedDurationMinutes: number;
        expectedServices: ExpectedServiceSnapshot[];
      }
    | null = null;
  let snapshotValidationError: string | null = null;

  if (hasAnySnapshotField || useBookingRpcV2) {
    const validated = validateExpectedBookingSnapshots(body, requestedIds);
    if (validated.ok) {
      v2Snapshots = {
        expectedPriceInr: validated.expectedPriceInr,
        expectedDurationMinutes: validated.expectedDurationMinutes,
        expectedServices: validated.expectedServices,
      };
    } else {
      snapshotValidationError = validated.error;
      // If there is no idempotency key (definitely a new request) or caller sent
      // malformed snapshot fields, fail immediately before touching the database.
      if (hasAnySnapshotField || !idempotencyKey) {
        res.status(400).json({ error: validated.error });
        return;
      }
    }
  }

  const basePayload: Record<string, unknown> = {
    date,
    hour,
    chair,
    serviceId,
    serviceIds: serviceIds ? [...serviceIds].sort() : null,
    customerPhone,
    customerName,
    notes,
  };
  const baseRequestHash = createHash('sha256').update(JSON.stringify(basePayload)).digest('hex');
  const v2RequestHash = v2Snapshots
    ? createHash('sha256')
        .update(
          JSON.stringify({
            ...basePayload,
            expectedPriceInr: v2Snapshots.expectedPriceInr,
            expectedDurationMinutes: v2Snapshots.expectedDurationMinutes,
            expectedServices: v2Snapshots.expectedServices,
          })
        )
        .digest('hex')
    : null;

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Distributed fail-closed rate limiting across serverless instances (hashed keys, zero PII stored)
  const clientIpHash = hashRateLimitKey(`ip:${getClientIp(req)}`);
  const { data: ipLimit, error: ipLimitErr } = await supabase.rpc('check_rate_limit', {
    p_bucket: 'book_slot_ip',
    p_key: clientIpHash,
    p_max_hits: 15,
    p_window_seconds: 900,
  });
  if (ipLimitErr || !ipLimit) {
    console.warn('[api/book-slot] Rate-limit check failed (fail-closed)');
    res.status(503).json({
      error: 'Booking service is temporarily busy. Please try again in a moment.',
    });
    return;
  }
  if (ipLimit.allowed === false) {
    res.setHeader?.('Retry-After', String(ipLimit.retry_after_seconds ?? 60));
    res.status(429).json({
      error: 'Too many booking attempts. Please wait a few minutes before trying again.',
    });
    return;
  }

  const phoneHash = hashRateLimitKey(`phone:${customerPhone}`);
  const { data: phoneLimit, error: phoneLimitErr } = await supabase.rpc('check_rate_limit', {
    p_bucket: 'book_slot_phone',
    p_key: phoneHash,
    p_max_hits: 8,
    p_window_seconds: 900,
  });
  if (phoneLimitErr || !phoneLimit) {
    console.warn('[api/book-slot] Phone rate-limit check failed (fail-closed)');
    res.status(503).json({
      error: 'Booking service is temporarily busy. Please try again in a moment.',
    });
    return;
  }
  if (phoneLimit.allowed === false) {
    res.setHeader?.('Retry-After', String(phoneLimit.retry_after_seconds ?? 60));
    res.status(429).json({
      error: 'Too many booking attempts for this mobile number. Please wait a few minutes.',
    });
    return;
  }

  // Cross-version durable idempotency lookup (trusted server-side service_role).
  // Identifies the original booking contract (v1 vs v2) BEFORE dispatching so
  // unresolved attempts recover safely across ENABLE_BOOKING_RPC_V2 activations
  // and rollbacks, while rejecting any genuinely different payload with HTTP 409.
  // New V1 bookings ALWAYS store baseRequestHash, even when the updated frontend
  // includes valid V2 snapshot fields while ENABLE_BOOKING_RPC_V2 is disabled.
  let dispatchRpc: 'v1' | 'v2' = useBookingRpcV2 ? 'v2' : 'v1';
  let dispatchHash = useBookingRpcV2 ? (v2RequestHash ?? baseRequestHash) : baseRequestHash;

  if (idempotencyKey) {
    const { data: existingIdem, error: idemLookupErr } = await supabase
      .from('booking_idempotency')
      .select('idempotency_key, request_hash, contract_version, base_request_hash, expires_at')
      .eq('idempotency_key', idempotencyKey)
      .maybeSingle();

    if (idemLookupErr) {
      console.warn('[api/book-slot] Idempotency lookup failed (fail-closed)');
      res.status(503).json({
        error: 'Booking service is temporarily busy. Please try again in a moment.',
      });
      return;
    }

    const isActiveIdem =
      existingIdem &&
      typeof existingIdem.expires_at === 'string' &&
      new Date(existingIdem.expires_at).getTime() > Date.now();

    if (isActiveIdem) {
      const origContract: 'v1' | 'v2' = existingIdem.contract_version === 'v2' ? 'v2' : 'v1';

      if (origContract === 'v1') {
        if ((existingIdem.request_hash ?? '') !== baseRequestHash) {
          res.status(409).json({
            error: 'Idempotency key conflict: request parameters do not match the original booking attempt.',
          });
          return;
        }
        // Recover using the original V1 contract hash & RPC (never creates a new booking).
        dispatchRpc = 'v1';
        dispatchHash = baseRequestHash;
      } else {
        // Original attempt was V2:
        // - If snapshots were supplied, verify the FULL V2 request hash (catches tampered snapshots).
        // - If no snapshots were supplied (e.g. legacy client retry after rollback), verify base_request_hash.
        if (v2RequestHash) {
          if ((existingIdem.request_hash ?? '') !== v2RequestHash) {
            res.status(409).json({
              error: 'Idempotency key conflict: request parameters do not match the original booking attempt.',
            });
            return;
          }
          dispatchRpc = 'v2';
          dispatchHash = v2RequestHash;
        } else {
          if (
            !existingIdem.base_request_hash ||
            existingIdem.base_request_hash !== baseRequestHash
          ) {
            res.status(409).json({
              error: 'Idempotency key conflict: request parameters do not match the original booking attempt.',
            });
            return;
          }
          dispatchRpc = 'v2';
          dispatchHash = existingIdem.request_hash;
        }
      }
    } else if (useBookingRpcV2 && !v2Snapshots) {
      // Truly new booking attempt under V2 MUST provide valid snapshots.
      res.status(400).json({
        error: snapshotValidationError ?? 'Accepted total price snapshot is required.',
      });
      return;
    }
  } else if (useBookingRpcV2 && !v2Snapshots) {
    res.status(400).json({
      error: snapshotValidationError ?? 'Accepted total price snapshot is required.',
    });
    return;
  }

  // IMPORTANT: Never fall back automatically to legacy `create_booking_request`
  // after a V2 error or ambiguous outcome for a new booking attempt.
  const { data, error } =
    dispatchRpc === 'v2'
      ? await supabase.rpc('create_booking_request_v2', {
          p_date: date,
          p_time: hour,
          p_chair: chair,
          p_slot_count: slotCount,
          p_service_id: serviceId,
          p_service_ids: serviceIds,
          p_customer_name: customerName,
          p_customer_phone: customerPhone,
          p_notes: notes,
          p_idempotency_key: idempotencyKey,
          p_request_hash: dispatchHash,
          p_expected_price_inr: v2Snapshots?.expectedPriceInr ?? null,
          p_expected_duration_minutes: v2Snapshots?.expectedDurationMinutes ?? null,
          p_expected_services: v2Snapshots?.expectedServices ?? null,
          p_base_request_hash: baseRequestHash,
        })
      : await supabase.rpc('create_booking_request', {
          p_date: date,
          p_time: hour,
          p_chair: chair,
          p_slot_count: slotCount,
          p_service_id: serviceId,
          p_service_ids: serviceIds,
          p_customer_name: customerName,
          p_customer_phone: customerPhone,
          p_notes: notes,
          p_idempotency_key: idempotencyKey,
          p_request_hash: dispatchHash,
        });

  if (error) {
    const safeMsg = toSafeBookingError(error.message);
    console.warn('[api/book-slot] Booking rejected:', {
      code: error.code ?? 'rpc_error',
      rpc: dispatchRpc,
      chair,
      date,
    });
    const isConflict =
      safeMsg.includes('Idempotency key conflict') ||
      safeMsg.startsWith('CATALOGUE_CHANGED:');
    const status = isConflict ? 409 : 400;
    const responseBody: Record<string, unknown> = { error: safeMsg };
    if (safeMsg.startsWith('CATALOGUE_CHANGED:')) {
      responseBody.code = 'CATALOGUE_CHANGED';
    }
    res.status(status).json(responseBody);
    return;
  }

  res.status(200).json({ data });
}
