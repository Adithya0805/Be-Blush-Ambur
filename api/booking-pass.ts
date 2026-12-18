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

const MAX_BODY_BYTES = 8_192;
const REFERENCE_RE = /^BB-\d{6}-[A-Z0-9]{4}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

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

function isValidCalendarDate(dateStr: string): boolean {
  if (!DATE_RE.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function toSafePassError(rawMessage: string): { status: number; error: string } {
  const msg = rawMessage || '';
  if (
    msg.includes('Booking pass not found') ||
    msg.includes('Invalid booking reference or phone')
  ) {
    return { status: 404, error: 'Booking pass not found or verification failed.' };
  }
  if (
    msg.includes('This temporary hold has expired') ||
    msg.includes('This temporary hold has already expired') ||
    msg.includes('Only active bookings can be cancelled') ||
    msg.includes('Online rescheduling closes 2 hours') ||
    msg.includes('Online cancellation closes 2 hours') ||
    msg.includes('Only active bookings can be rescheduled') ||
    msg.includes('Selected reschedule time is outside studio operating hours') ||
    msg.includes('Cannot reschedule to a past time slot') ||
    msg.includes('Studio is closed on that date') ||
    msg.includes('Selected hour is blocked') ||
    msg.includes('Selected new slot is already taken')
  ) {
    return { status: 400, error: msg };
  }
  return { status: 400, error: 'Unable to update booking pass right now. Please try again.' };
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
    res.status(500).json({ error: 'Server booking pass configuration is incomplete.' });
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

  const action =
    body.action === 'lookup' ||
    body.action === 'status' ||
    body.action === 'reschedule' ||
    body.action === 'cancel'
      ? body.action
      : null;
  if (!action) {
    res.status(400).json({ error: 'Invalid action.' });
    return;
  }

  const reference =
    typeof body.p_reference === 'string'
      ? body.p_reference.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '')
      : '';
  const phone = normalizeIndianPhone(body.p_phone);

  if (!REFERENCE_RE.test(reference) || !phone) {
    res.status(404).json({ error: 'Booking pass not found or verification failed.' });
    return;
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const clientIpHash = hashRateLimitKey(`ip:${getClientIp(req)}`);
  const isStatusPoll = action === 'status';
  const ipBucket = isStatusPoll ? 'booking_pass_status_ip' : 'booking_pass_ip';
  const refBucket = isStatusPoll ? 'booking_pass_status_ref' : 'booking_pass_ref';
  const ipMaxHits = isStatusPoll ? 60 : 20;
  const refMaxHits = isStatusPoll ? 60 : 8;

  const { data: ipLimit, error: ipLimitErr } = await supabase.rpc('check_rate_limit', {
    p_bucket: ipBucket,
    p_key: clientIpHash,
    p_max_hits: ipMaxHits,
    p_window_seconds: 900,
  });
  if (ipLimitErr || !ipLimit) {
    console.warn('[api/booking-pass] IP rate-limit check failed (fail-closed)');
    res.status(503).json({
      error: 'Booking pass service is temporarily busy. Please try again in a moment.',
    });
    return;
  }
  if (ipLimit.allowed === false) {
    res.setHeader?.('Retry-After', String(ipLimit.retry_after_seconds ?? 60));
    res.status(429).json({
      error: 'Too many pass verification attempts. Please wait a few minutes.',
    });
    return;
  }

  const refHash = hashRateLimitKey(`ref:${reference}`);
  const { data: refLimit, error: refLimitErr } = await supabase.rpc('check_rate_limit', {
    p_bucket: refBucket,
    p_key: refHash,
    p_max_hits: refMaxHits,
    p_window_seconds: 900,
  });
  if (refLimitErr || !refLimit) {
    console.warn('[api/booking-pass] Reference rate-limit check failed (fail-closed)');
    res.status(503).json({
      error: 'Booking pass service is temporarily busy. Please try again in a moment.',
    });
    return;
  }
  if (refLimit.allowed === false) {
    res.setHeader?.('Retry-After', String(refLimit.retry_after_seconds ?? 60));
    res.status(429).json({
      error: 'Too many attempts for this booking reference. Please wait a few minutes.',
    });
    return;
  }

  if (action === 'lookup' || action === 'status') {
    const { data, error } = await supabase.rpc('lookup_booking_pass', {
      p_reference: reference,
      p_phone: phone,
    });
    if (error) {
      const safe = toSafePassError(error.message);
      res.status(safe.status).json({ error: safe.error });
      return;
    }
    if (!data) {
      res.status(404).json({ error: 'Booking pass not found or verification failed.' });
      return;
    }
    res.status(200).json({ data });
    return;
  }

  if (action === 'reschedule') {
    const newDate = typeof body.p_new_date === 'string' ? body.p_new_date.trim() : '';
    const newTime = Number(body.p_new_time);
    if (!isValidCalendarDate(newDate) || !Number.isInteger(newTime) || newTime < 4 || newTime > 20) {
      res.status(400).json({ error: 'Please select a valid reschedule date and hour.' });
      return;
    }
    const { data, error } = await supabase.rpc('reschedule_booking_pass', {
      p_reference: reference,
      p_phone: phone,
      p_new_date: newDate,
      p_new_time: newTime,
    });
    if (error) {
      if (error.message.includes('expired')) {
        await supabase.rpc('release_expired_holds', { p_booking_id: null });
      }
      const safe = toSafePassError(error.message);
      res.status(safe.status).json({ error: safe.error });
      return;
    }
    res.status(200).json({ data });
    return;
  }

  // cancel
  const { data, error } = await supabase.rpc('cancel_booking_pass', {
    p_reference: reference,
    p_phone: phone,
  });
  if (error) {
    if (error.message.includes('expired')) {
      await supabase.rpc('release_expired_holds', { p_booking_id: null });
    }
    const safe = toSafePassError(error.message);
    res.status(safe.status).json({ error: safe.error });
    return;
  }
  res.status(200).json({ data });
}
