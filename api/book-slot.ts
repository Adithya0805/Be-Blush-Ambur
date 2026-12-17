import { createClient } from '@supabase/supabase-js';

interface VercelReq {
  method?: string;
  body?: Record<string, unknown>;
}

interface VercelRes {
  status: (code: number) => { json: (data: unknown) => void };
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = req.body ?? {};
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
