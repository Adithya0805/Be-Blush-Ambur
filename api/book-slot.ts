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

  const requestHash = createHash('sha256')
    .update(
      JSON.stringify({
        date,
        hour,
        chair,
        serviceId,
        serviceIds: serviceIds ? [...serviceIds].sort() : null,
        customerPhone,
        customerName,
        notes,
      })
    )
    .digest('hex');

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

  const { data, error } = await supabase.rpc('create_booking_request', {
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
    p_request_hash: requestHash,
  });

  if (error) {
    const safeMsg = toSafeBookingError(error.message);
    console.warn('[api/book-slot] Booking rejected:', { code: error.code ?? 'rpc_error', chair, date });
    const status = safeMsg.includes('Idempotency key conflict') ? 409 : 400;
    res.status(status).json({ error: safeMsg });
    return;
  }

  res.status(200).json({ data });
}
