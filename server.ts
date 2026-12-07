import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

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
  };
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

  // Lightweight per-IP rate limiter for public AI Bridal Stylist endpoint
  const stylistRateMap = new Map<string, number[]>();
  const STYLIST_WINDOW_MS = 10 * 60 * 1000;
  const STYLIST_MAX_REQUESTS = 18;

  const ALLOWED_SERVICE_IDS = new Set([
    'hd-bridal',
    'hydrafacial',
    'keratin',
    'master-bridal',
    'cosmetology-course',
    'hair-arch',
  ]);

  app.post('/api/ai/bridal-stylist', async (req: Request, res: Response) => {
    const clientIp = String(req.ip || req.socket.remoteAddress || 'unknown');
    const now = Date.now();
    const recent = (stylistRateMap.get(clientIp) || []).filter((ts) => now - ts < STYLIST_WINDOW_MS);
    if (recent.length >= STYLIST_MAX_REQUESTS) {
      res.status(429).json({
        ok: false,
        error: 'Too many look consultations in a short time. Please try again in a few minutes.',
      });
      return;
    }
    recent.push(now);
    stylistRateMap.set(clientIp, recent);

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      res.status(503).json({
        ok: false,
        error: 'AI Bridal Stylist requires GEMINI_API_KEY configured on the server.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const ceremonyType = sanitizeText(body.ceremonyType, 60);
    const outfitColor = sanitizeText(body.outfitColor, 60);
    const skinTone = sanitizeText(body.skinTone, 40);
    const finishStyle = sanitizeText(body.finishStyle, 50);
    const notes = sanitizeText(body.notes, 220);

    if (!ceremonyType || !outfitColor || !skinTone || !finishStyle) {
      res.status(400).json({
        ok: false,
        error: 'Please choose your ceremony, outfit color story, skin undertone, and preferred finish.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const userPrompt = [
        `Design a bespoke South Indian / modern luxury bridal or beauty look consultation for a client visiting BE BLUSH Beauty Salon & Academy in Ambur, Tamil Nadu.`,
        `Ceremony / Goal: ${ceremonyType}`,
        `Outfit Color Story: ${outfitColor}`,
        `Skin Tone & Undertone: ${skinTone}`,
        `Preferred Makeup Finish: ${finishStyle}`,
        notes ? `Client Special Preferences: ${notes}` : '',
        `Choose recommendedServiceId strictly from: hd-bridal (HD Bridal Makeup ₹25,000), hydrafacial (HydraFacial Glow ₹3,500), keratin (Keratin Hair Spa ₹5,500+), master-bridal (Master Bridal Artistry 30-Day Diploma ₹45,000), cosmetology-course (Advanced Cosmetology 16-Day Course ₹35,000), hair-arch (Pro Hair Architecture / Reception Floral Styling ₹6,500–₹18,000).`,
        `Return valid 6-digit hex color codes (#RRGGBB) for the 4 makeup colorStory swatches (Eye Lid, Lip Shade, Cheek Blush, Jewellery / Floral Accent).`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction:
            'You are the Senior Creative Director and Bridal Cosmetologist at BE BLUSH Beauty Salon & Academy in Ambur, Tamil Nadu (17+ years of mastery in South Indian Kanchipuram bridal looks, Christian bridal glam, reception floral buns, and Korean HydraFacial prep). Respond in refined, warm, actionable beauty editorial copy tailored for Indian lighting, humidity, and photography.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              lookTitle: {
                type: Type.STRING,
                description: 'Evocative 4-7 word signature look title.',
              },
              tagline: {
                type: Type.STRING,
                description: 'One concise editorial sentence capturing the mood and glow.',
              },
              colorStory: {
                type: Type.ARRAY,
                description: 'Exactly 4 signature color swatches for Eye, Lip, Blush, and Accent.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    role: { type: Type.STRING, description: 'Eye Lid, Lip Shade, Cheek Blush, or Floral/Jewel Accent' },
                    shadeName: { type: Type.STRING, description: 'Editorial shade name (e.g. Burnished Rose Gold)' },
                    hex: { type: Type.STRING, description: 'Valid 6-character hex color starting with #' },
                  },
                  required: ['role', 'shadeName', 'hex'],
                },
              },
              makeupBlueprint: {
                type: Type.STRING,
                description: 'Specific 2-3 sentence breakdown of base, eye artistry, and lip formulation.',
              },
              hairAndFlowerStyling: {
                type: Type.STRING,
                description: 'Specific hairstyle, saree/veil draping, jewellery and fresh flower recommendation.',
              },
              skincarePrepTimeline: {
                type: Type.ARRAY,
                description: 'Exactly 3 concrete pre-event skincare or hair prep milestones.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    timing: { type: Type.STRING, description: 'e.g. 2 Weeks Before, 3 Days Before, Ceremony Morning' },
                    step: { type: Type.STRING, description: 'Actionable studio or home ritual.' },
                  },
                  required: ['timing', 'step'],
                },
              },
              recommendedServiceId: {
                type: Type.STRING,
                description: 'One of: hd-bridal, hydrafacial, keratin, master-bridal, cosmetology-course, hair-arch',
              },
              recommendedPackageName: {
                type: Type.STRING,
                description: 'Name of the matching BE BLUSH package or course.',
              },
              estimatedBudget: {
                type: Type.STRING,
                description: 'Estimated budget range in INR using ₹ symbol.',
              },
              proTip: {
                type: Type.STRING,
                description: 'One insider artist tip for long-lasting glow in South Indian wedding lighting.',
              },
            },
            required: [
              'lookTitle',
              'tagline',
              'colorStory',
              'makeupBlueprint',
              'hairAndFlowerStyling',
              'skincarePrepTimeline',
              'recommendedServiceId',
              'recommendedPackageName',
              'estimatedBudget',
              'proTip',
            ],
          },
        },
      });

      const rawText = response.text;
      if (!rawText) {
        res.status(502).json({
          ok: false,
          error: 'The AI Stylist returned an empty response. Please try again.',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        lookTitle?: string;
        tagline?: string;
        colorStory?: Array<{ role?: string; shadeName?: string; hex?: string }>;
        makeupBlueprint?: string;
        hairAndFlowerStyling?: string;
        skincarePrepTimeline?: Array<{ timing?: string; step?: string }>;
        recommendedServiceId?: string;
        recommendedPackageName?: string;
        estimatedBudget?: string;
        proTip?: string;
      };

      const safeHex = (val: unknown, fallback: string): string => {
        const str = String(val || '').trim();
        return /^#[0-9A-Fa-f]{6}$/.test(str) ? str : fallback;
      };

      const defaultHexes = ['#C98F46', '#A63A50', '#E28C88', '#2E6F4E'];
      const colorStory = (Array.isArray(parsed.colorStory) ? parsed.colorStory.slice(0, 4) : []).map(
        (swatch, idx) => ({
          role: sanitizeText(swatch.role, 32) || `Accent ${idx + 1}`,
          shadeName: sanitizeText(swatch.shadeName, 48) || 'Atelier Rose',
          hex: safeHex(swatch.hex, defaultHexes[idx % defaultHexes.length]),
        })
      );

      const recommendedServiceId = ALLOWED_SERVICE_IDS.has(String(parsed.recommendedServiceId || ''))
        ? String(parsed.recommendedServiceId)
        : 'hd-bridal';

      res.json({
        ok: true,
        consultation: {
          lookTitle: sanitizeText(parsed.lookTitle, 90) || 'Signature Couture Glow',
          tagline: sanitizeText(parsed.tagline, 180) || '',
          colorStory,
          makeupBlueprint: sanitizeText(parsed.makeupBlueprint, 450) || '',
          hairAndFlowerStyling: sanitizeText(parsed.hairAndFlowerStyling, 360) || '',
          skincarePrepTimeline: (Array.isArray(parsed.skincarePrepTimeline)
            ? parsed.skincarePrepTimeline.slice(0, 3)
            : []
          ).map((item) => ({
            timing: sanitizeText(item.timing, 40) || 'Pre-Event',
            step: sanitizeText(item.step, 180) || '',
          })),
          recommendedServiceId,
          recommendedPackageName:
            sanitizeText(parsed.recommendedPackageName, 80) || 'HD Bridal Makeup',
          estimatedBudget: sanitizeText(parsed.estimatedBudget, 48) || '₹25,000',
          proTip: sanitizeText(parsed.proTip, 220) || '',
        },
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to generate consultation right now.';
      const status = /429|quota|rate/i.test(errMsg) ? 429 : 502;
      res.status(status).json({
        ok: false,
        error:
          status === 429
            ? 'AI Stylist is momentarily busy. Please wait a few seconds and try again.'
            : 'Unable to reach the AI Bridal Stylist right now. Please try again shortly.',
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
