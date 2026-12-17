export interface TurnstileVerifyResult {
  ok: boolean;
  errorCodes: string[];
}

export async function verifyTurnstileTokenServerSide(
  token: string,
  secretKey: string,
  remoteIp?: string,
  fetchImpl: typeof fetch = fetch
): Promise<TurnstileVerifyResult> {
  const cleanToken = String(token || '').trim();
  const cleanSecret = String(secretKey || '').trim();

  if (!cleanSecret) {
    return { ok: false, errorCodes: ['missing-secret-key'] };
  }
  if (!cleanToken) {
    return { ok: false, errorCodes: ['missing-input-response'] };
  }

  const body = new URLSearchParams({
    secret: cleanSecret,
    response: cleanToken,
  });
  if (remoteIp) {
    body.set('remoteip', remoteIp);
  }

  const resp = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!resp.ok) {
    return { ok: false, errorCodes: [`http-${resp.status}`] };
  }

  const json = (await resp.json()) as {
    success?: boolean;
    action?: string;
    'error-codes'?: string[];
  };
  const ok = Boolean(json.success) && (!json.action || json.action === 'book_slot');
  return {
    ok,
    errorCodes: Array.isArray(json['error-codes']) ? json['error-codes'] : [],
  };
}
