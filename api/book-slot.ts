import { createClient } from '@supabase/supabase-js';
import { verifyTurnstileTokenServerSide } from '../src/lib/turnstileVerify';

interface VercelReq {
  method?: string;
  body?: Record<string, unknown>;
  headers?: Record<string, string | string[] | undefined>;
}

interface VercelRes {
  status: (code: number) => { json: (data: unknown) => void };
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const secretKey = String(process.env.TURNSTILE_SECRET_KEY || '').trim();
  if (!secretKey) {
    return res.status(503).json({
      error: 'Turnstile CAPTCHA is not configured on the server. Booking cannot proceed.',
    });
  }

  const body = req.body ?? {};
  const turnstileToken = String(body.turnstileToken || '').trim();
  const fwd = req.headers?.['x-forwarded-for'];
  const remoteIp = Array.isArray(fwd) ? fwd[0] : fwd?.split(',')[0]?.trim();

  const verification = await verifyTurnstileTokenServerSide(
    turnstileToken,
    secretKey,
    remoteIp
  );
  if (!verification.ok) {
    return res.status(400).json({
      error: 'CAPTCHA verification failed. Please complete the Turnstile check and try again.',
      codes: verification.errorCodes,
    });
  }

  const url = String(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceRoleKey) {
    return res.status(500).json({ error: 'Server Supabase service credentials missing.' });
  }

  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.rpc('create_booking_request', {
    p_date: body.p_date,
    p_time: body.p_time,
    p_chair: body.p_chair,
    p_slot_count: body.p_slot_count,
    p_service_id: body.p_service_id,
    p_service_ids: body.p_service_ids ?? null,
    p_customer_name: body.p_customer_name,
    p_customer_phone: body.p_customer_phone,
    p_notes: body.p_notes ?? '',
  });

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.status(200).json({ data });
}
