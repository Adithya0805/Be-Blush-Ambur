import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Load Firebase projectId from provisioned config
interface FirebaseClientConfig {
  projectId: string;
}

function loadFirebaseProjectId(): string {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as FirebaseClientConfig;
      if (parsed.projectId) return parsed.projectId;
    }
  } catch {
    // Fallback if config is unavailable
  }
  return process.env.FIREBASE_PROJECT_ID || '';
}

const FIREBASE_PROJECT_ID = loadFirebaseProjectId();
const ADMIN_EMAIL = (process.env.WHATSAPP_ADMIN_EMAIL || 'adithyaadhi0805@gmail.com').toLowerCase();

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

interface AuthenticatedRequest extends Request {
  adminUser?: {
    uid: string;
    email: string;
  };
}

async function requireVerifiedAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ ok: false, error: 'Missing Authorization Bearer token.' });
      return;
    }

    const idToken = authHeader.slice(7).trim();
    if (!idToken || idToken.length > 4096) {
      res.status(401).json({ ok: false, error: 'Invalid token format.' });
      return;
    }

    if (!FIREBASE_PROJECT_ID) {
      res.status(503).json({ ok: false, error: 'Firebase project configuration not found on server.' });
      return;
    }

    const { payload } = await jwtVerify(idToken, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
      audience: FIREBASE_PROJECT_ID,
    });

    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
    const emailVerified = payload.email_verified === true;
    const uid = typeof payload.sub === 'string' ? payload.sub : '';

    if (!uid || !emailVerified || email !== ADMIN_EMAIL) {
      res.status(403).json({ ok: false, error: 'Verified salon owner credentials required.' });
      return;
    }

    req.adminUser = { uid, email };
    next();
  } catch {
    res.status(401).json({ ok: false, error: 'Unable to verify Firebase ID token.' });
  }
}

function sanitizePhone(raw: unknown): string {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length >= 10 && digits.length <= 15) return digits;
  return '';
}

function sanitizeText(raw: unknown, maxLen: number): string {
  return String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function getWhatsAppConfig() {
  const accessToken = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const rawVersion = (process.env.WHATSAPP_API_VERSION || 'v22.0').trim();
  const apiVersion = /^v[0-9]+\.[0-9]+$/.test(rawVersion) ? rawVersion : 'v22.0';
  const confirmationTemplate = sanitizeText(
    process.env.WHATSAPP_CONFIRMATION_TEMPLATE || 'beblush_slot_confirmation',
    64
  );
  const reminderTemplate = sanitizeText(
    process.env.WHATSAPP_REMINDER_TEMPLATE || 'beblush_slot_reminder',
    64
  );
  const languageCode = sanitizeText(process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en', 12) || 'en';

  const studioPhone = sanitizePhone(process.env.WHATSAPP_STUDIO_PHONE || '918825438080') || '918825438080';

  const configured = Boolean(
    accessToken &&
      phoneNumberId &&
      /^[0-9]{6,32}$/.test(phoneNumberId)
  );

  return {
    configured,
    accessToken,
    phoneNumberId,
    apiVersion,
    confirmationTemplate,
    reminderTemplate,
    languageCode,
    studioPhone,
  };
}

// Lightweight per-IP rate limiter for public booking WhatsApp dispatch (12 req / 10 min)
const publicBookingRateMap = new Map<string, { count: number; resetAt: number }>();

function isPublicBookingRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = publicBookingRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    publicBookingRateMap.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return false;
  }
  if (entry.count >= 12) return true;
  entry.count += 1;
  return false;
}

function buildFallbackMessage(params: {
  type: 'confirmation' | 'reminder_24h' | 'reminder_2h';
  customerName: string;
  serviceName: string;
  slotDisplay: string;
  referenceCode: string;
}): string {
  const { type, customerName, serviceName, slotDisplay, referenceCode } = params;
  if (type === 'confirmation') {
    return (
      `Hello ${customerName}, your appointment at BE BLUSH Beauty Salon & Academy (S.K. Road, Krishnapuram, Ambur) is CONFIRMED!\n\n` +
      `Service: ${serviceName}\n` +
      `Slot: ${slotDisplay}\n` +
      `Ref: ${referenceCode}\n\n` +
      `We will send you WhatsApp reminders 24 hours and 2 hours before your slot. Call +91 88254 38080 for any changes.`
    );
  }
  const windowLabel = type === 'reminder_24h' ? 'in 24 hours' : 'in 2 hours';
  return (
    `Hi ${customerName}, gentle reminder from BE BLUSH Ambur! Your ${serviceName} appointment is coming up ${windowLabel}.\n\n` +
    `Slot: ${slotDisplay}\n` +
    `Ref: ${referenceCode}\n` +
    `Location: S.K. Road, Krishnapuram, Ambur\n\n` +
    `Please arrive 10 minutes early. Reply here or call +91 88254 38080 if you need assistance.`
  );
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Public WhatsApp channel mode check (exposes no secrets)
  app.get('/api/whatsapp/public-mode', (_req: Request, res: Response) => {
    const cfg = getWhatsAppConfig();
    res.json({
      ok: true,
      mode: cfg.configured ? 'cloud_api' : 'direct_whatsapp',
    });
  });

  // Public Booking Notification: Direct WhatsApp link today, seamless Meta Cloud API upgrade once secrets are set
  app.post('/api/whatsapp/booking-notify', async (req: Request, res: Response) => {
    const clientIp = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
      .split(',')[0]
      .trim();
    if (isPublicBookingRateLimited(clientIp)) {
      res.status(429).json({
        ok: false,
        mode: 'direct_whatsapp',
        deliveredVia: 'direct_link',
        error: 'Too many booking notification requests. Please try again in a few minutes.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const rawEventType = String(body.eventType || 'booking');
    const eventType: 'booking' | 'reschedule' | 'waitlist' =
      rawEventType === 'reschedule' || rawEventType === 'waitlist' ? rawEventType : 'booking';
    const referenceCode = sanitizeText(body.referenceCode, 32);
    const customerName = sanitizeText(body.customerName, 80);
    const customerPhone = sanitizePhone(body.customerPhone);
    const serviceName = sanitizeText(body.serviceName, 100);
    const priceLabel = sanitizeText(body.priceLabel, 40);
    const chairLabel = sanitizeText(body.chairLabel, 40);
    const slotDisplay = sanitizeText(body.slotDisplay, 110);
    const notes = sanitizeText(body.notes, 280);

    if (
      (eventType !== 'waitlist' && !/^BB-[A-Z0-9-]{4,28}$/.test(referenceCode)) ||
      !customerName ||
      !customerPhone ||
      !serviceName ||
      !slotDisplay
    ) {
      res.status(400).json({ ok: false, error: 'Missing or invalid booking notification details.' });
      return;
    }

    const cfg = getWhatsAppConfig();
    const messageText =
      eventType === 'waitlist'
        ? `Hello BE BLUSH Ambur, please add me to the Priority Waitlist!\n\n` +
          `Guest: ${customerName}\n` +
          `Phone: +${customerPhone}\n` +
          `${chairLabel ? `Chair: ${chairLabel}\n` : ''}` +
          `Service: ${serviceName}${priceLabel ? ` (${priceLabel})` : ''}\n` +
          `Preferred Date & Window: ${slotDisplay}` +
          `${notes ? `\nNotes: ${notes}` : ''}\n\n` +
          `Please message me if a slot opens up.`
        : eventType === 'reschedule'
        ? `Hello BE BLUSH Ambur, I just rescheduled my appointment online!\n\n` +
          `Booking Ref: ${referenceCode}\n` +
          `Guest: ${customerName}\n` +
          `Phone: +${customerPhone}\n` +
          `${chairLabel ? `Chair: ${chairLabel}\n` : ''}` +
          `Service: ${serviceName}${priceLabel ? ` (${priceLabel})` : ''}\n` +
          `New Window: ${slotDisplay}\n` +
          `Payment: No Advance Fee · Pay at Studio` +
          `${notes ? `\nNotes: ${notes}` : ''}\n\n` +
          `Please note my updated timing.`
        : `Hello BE BLUSH Ambur, I just reserved a live appointment slot!\n\n` +
          `Booking Ref: ${referenceCode}\n` +
          `Guest: ${customerName}\n` +
          `Phone: +${customerPhone}\n` +
          `${chairLabel ? `Chair: ${chairLabel}\n` : ''}` +
          `Service: ${serviceName}${priceLabel ? ` (${priceLabel})` : ''}\n` +
          `Reserved Window: ${slotDisplay}\n` +
          `Payment: No Advance Fee · Pay at Studio` +
          `${notes ? `\nNotes: ${notes}` : ''}\n\n` +
          `Please confirm my appointment.`;
    const whatsappUrl = `https://wa.me/${cfg.studioPhone}?text=${encodeURIComponent(messageText)}`;

    if (!cfg.configured || eventType === 'waitlist') {
      res.json({
        ok: true,
        mode: cfg.configured ? 'cloud_api' : 'direct_whatsapp',
        deliveredVia: 'direct_link',
        whatsappUrl,
        messageText,
      });
      return;
    }

    // Meta WhatsApp Cloud API is configured -> dispatch instant official template confirmation to guest
    const metaPayload = {
      messaging_product: 'whatsapp',
      to: customerPhone,
      type: 'template',
      template: {
        name: cfg.confirmationTemplate,
        language: { code: cfg.languageCode },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: customerName },
              { type: 'text', text: serviceName },
              { type: 'text', text: slotDisplay },
              { type: 'text', text: referenceCode },
            ],
          },
        ],
      },
    };

    try {
      const endpoint = `https://graph.facebook.com/${cfg.apiVersion}/${cfg.phoneNumberId}/messages`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(metaPayload),
      });
      const data = (await response.json()) as {
        messages?: Array<{ id?: string }>;
        error?: { message?: string };
      };

      if (!response.ok) {
        res.json({
          ok: true,
          mode: 'cloud_api',
          deliveredVia: 'direct_link',
          whatsappUrl,
          messageText,
          note: data.error?.message || 'Cloud API template pending; direct WhatsApp link ready.',
        });
        return;
      }

      res.json({
        ok: true,
        mode: 'cloud_api',
        deliveredVia: 'api',
        messageId: data.messages?.[0]?.id || null,
        whatsappUrl,
        messageText,
      });
    } catch {
      res.json({
        ok: true,
        mode: 'cloud_api',
        deliveredVia: 'direct_link',
        whatsappUrl,
        messageText,
        note: 'Direct WhatsApp link ready while Cloud API reconnects.',
      });
    }
  });

  // Health & WhatsApp Cloud API Status (Verified Admin only)
  app.get('/api/whatsapp/status', requireVerifiedAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const cfg = getWhatsAppConfig();
    res.json({
      ok: true,
      configured: cfg.configured,
      apiVersion: cfg.apiVersion,
      phoneNumberIdMasked: cfg.phoneNumberId
        ? `${cfg.phoneNumberId.slice(0, 4)}••••${cfg.phoneNumberId.slice(-3)}`
        : null,
      confirmationTemplate: cfg.confirmationTemplate,
      reminderTemplate: cfg.reminderTemplate,
      languageCode: cfg.languageCode,
      mode: cfg.configured ? 'cloud_api' : 'fallback_1click',
    });
  });

  // Dispatch WhatsApp Confirmation or 24h / 2h Reminder (Verified Admin only)
  app.post('/api/whatsapp/send', requireVerifiedAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const rawType = String(body.type || '');
    if (rawType !== 'confirmation' && rawType !== 'reminder_24h' && rawType !== 'reminder_2h') {
      res.status(400).json({ ok: false, error: 'Invalid message type.' });
      return;
    }

    const to = sanitizePhone(body.to);
    const customerName = sanitizeText(body.customerName, 80);
    const serviceName = sanitizeText(body.serviceName, 80);
    const slotDisplay = sanitizeText(body.slotDisplay, 80);
    const referenceCode = sanitizeText(body.referenceCode, 32);

    if (!to || !customerName || !serviceName || !slotDisplay || !referenceCode) {
      res.status(400).json({ ok: false, error: 'Missing required recipient or appointment fields.' });
      return;
    }

    const fallbackText = buildFallbackMessage({
      type: rawType,
      customerName,
      serviceName,
      slotDisplay,
      referenceCode,
    });
    const whatsappUrl = `https://wa.me/${to}?text=${encodeURIComponent(fallbackText)}`;

    const cfg = getWhatsAppConfig();
    if (!cfg.configured) {
      res.json({
        ok: true,
        deliveredVia: 'fallback',
        fallbackRequired: true,
        whatsappUrl,
        messageText: fallbackText,
        note: 'Meta WhatsApp Cloud API secrets are not set yet. Use the 1-click WhatsApp link to send immediately.',
      });
      return;
    }

    const templateName =
      rawType === 'confirmation' ? cfg.confirmationTemplate : cfg.reminderTemplate;

    const timingLabel =
      rawType === 'reminder_24h'
        ? '24 hours before your slot'
        : rawType === 'reminder_2h'
        ? '2 hours before your slot'
        : 'Confirmed';

    const metaPayload = {
      messaging_product: 'whatsapp',
      to,
      type: 'template',
      template: {
        name: templateName,
        language: { code: cfg.languageCode },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: customerName },
              { type: 'text', text: serviceName },
              { type: 'text', text: slotDisplay },
              { type: 'text', text: rawType === 'confirmation' ? referenceCode : timingLabel },
            ],
          },
        ],
      },
    };

    try {
      // Strictly fixed Meta Graph API host (prevents SSRF)
      const endpoint = `https://graph.facebook.com/${cfg.apiVersion}/${cfg.phoneNumberId}/messages`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(metaPayload),
      });

      const data = (await response.json()) as {
        messages?: Array<{ id?: string }>;
        error?: { message?: string; code?: number };
      };

      if (!response.ok) {
        res.status(502).json({
          ok: false,
          deliveredVia: 'fallback',
          fallbackRequired: true,
          whatsappUrl,
          messageText: fallbackText,
          error: data.error?.message || 'Meta WhatsApp Cloud API rejected the template request.',
        });
        return;
      }

      res.json({
        ok: true,
        deliveredVia: 'api',
        fallbackRequired: false,
        messageId: data.messages?.[0]?.id || null,
        whatsappUrl,
      });
    } catch {
      res.status(502).json({
        ok: false,
        deliveredVia: 'fallback',
        fallbackRequired: true,
        whatsappUrl,
        messageText: fallbackText,
        error: 'Unable to reach Meta Graph API. You can send via the 1-click WhatsApp link instead.',
      });
    }
  });

  // Test Connection Endpoint (Verified Admin only)
  app.post('/api/whatsapp/test', requireVerifiedAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const to = sanitizePhone(body.to);
    if (!to) {
      res.status(400).json({ ok: false, error: 'Enter a valid 10-digit WhatsApp number (e.g. 9876543210).' });
      return;
    }

    const cfg = getWhatsAppConfig();
    const sampleText =
      'Hello from BE BLUSH Ambur! This is a test WhatsApp slot confirmation and reminder message.';
    const whatsappUrl = `https://wa.me/${to}?text=${encodeURIComponent(sampleText)}`;

    if (!cfg.configured) {
      res.json({
        ok: true,
        deliveredVia: 'fallback',
        fallbackRequired: true,
        whatsappUrl,
        note: 'Add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in Settings -> Secrets to enable automatic Cloud API delivery.',
      });
      return;
    }

    try {
      const endpoint = `https://graph.facebook.com/${cfg.apiVersion}/${cfg.phoneNumberId}/messages`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          type: 'template',
          template: {
            name: 'hello_world',
            language: { code: 'en_US' },
          },
        }),
      });

      const data = (await response.json()) as {
        messages?: Array<{ id?: string }>;
        error?: { message?: string };
      };

      if (!response.ok) {
        res.status(502).json({
          ok: false,
          deliveredVia: 'fallback',
          fallbackRequired: true,
          whatsappUrl,
          error: data.error?.message || 'Meta Cloud API test failed.',
        });
        return;
      }

      res.json({
        ok: true,
        deliveredVia: 'api',
        fallbackRequired: false,
        messageId: data.messages?.[0]?.id || null,
      });
    } catch {
      res.status(502).json({
        ok: false,
        deliveredVia: 'fallback',
        fallbackRequired: true,
        whatsappUrl,
        error: 'Network error contacting Meta Graph API.',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BE BLUSH server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
