import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  ALLOWED_EQUIPMENT,
  ALLOWED_GOALS,
  ALLOWED_TONES,
  MAX_PROMPT_LENGTH,
  MAX_REMIX_LENGTH,
  adaptTemplateJsonSchema,
  generatePackJsonSchema,
  sanitizeAllowlist,
  sanitizeText,
} from './shared/reelSchema.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-2.5-flash';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Lightweight in-memory per-IP rate limiter (15 requests per 60s window)
const rateBuckets = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 15;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX) {
    rateBuckets.set(ip, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(ip, timestamps);
  return true;
}

function mapGeminiError(err: unknown): { status: number; code: string; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      message:
        'Rate limit reached for the Gemini API key. Wait a moment or check your plan in Settings > Secrets. You can switch to Offline Template Mode anytime.',
    };
  }
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      code: 'KEY_INVALID',
      message:
        'The configured Gemini API key could not be verified. Check Settings > Secrets or use Offline Template Mode.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 502,
      code: 'MODEL_UNAVAILABLE',
      message:
        'The requested Gemini model was temporarily unavailable. Please try again or use Offline Template Mode.',
    };
  }
  return {
    status: 502,
    code: 'UPSTREAM_ERROR',
    message: 'Unable to reach Gemini right now. Please try again or continue with Offline Template Mode.',
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Baseline security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/generate', async (req, res) => {
    const clientIp = req.ip || 'local';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        code: 'RATE_LIMITED',
        error: 'Too many requests in a short window. Please wait a few seconds before generating again.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'KEY_MISSING',
        error:
          'No GEMINI_API_KEY is configured on the server yet. Add it in Settings > Secrets (or Vercel Environment Variables), or continue using Offline Template Mode.',
      });
      return;
    }

    const topic = sanitizeText(req.body?.topic, MAX_PROMPT_LENGTH);
    const audience = sanitizeText(req.body?.audience, MAX_PROMPT_LENGTH);
    const tone = sanitizeAllowlist(req.body?.tone, ALLOWED_TONES, 'Cinematic');
    const goal = sanitizeAllowlist(req.body?.goal, ALLOWED_GOALS, 'Reach / Virality');
    const equipment = sanitizeAllowlist(req.body?.equipment, ALLOWED_EQUIPMENT, 'Phone Only');

    if (topic.length < 2) {
      res.status(400).json({
        code: 'INVALID_INPUT',
        error: 'Please enter a niche or topic (at least 2 characters).',
      });
      return;
    }

    const prompt = [
      'Design a complete short-form video idea pack for Instagram Reels, TikTok, and YouTube Shorts.',
      `Niche / Topic: ${topic}`,
      `Target Audience: ${audience || 'General short-form creators and curious viewers'}`,
      `Tone: ${tone}`,
      `Primary Goal: ${goal}`,
      `Equipment Available: ${equipment}`,
      'Requirements:',
      '- Return exactly 3 distinct, non-generic concepts with concrete filmable angles (no fluff, no Lorem Ipsum).',
      '- Give each concept 4 to 6 timestamped shots totaling a natural short-form runtime matching durationBucket.',
      '- Make hooks punchy and visual within the first 3 seconds.',
      '- Keep equipment advice strictly realistic for the selected equipment.',
      '- Return 3 alternative hook variations and a publish-ready caption pack with 3 to 5 targeted hashtags.',
    ].join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input: prompt,
        system_instruction:
          'You are a senior short-form video director and script editor helping independent creators shoot crisp, high-retention vertical videos. Output strictly valid JSON matching the provided schema.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: generatePackJsonSchema,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          code: 'EMPTY_RESPONSE',
          error: 'Gemini returned an empty response. Please try again or use Offline Template Mode.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({ mode: 'ai', model: MODEL_NAME, data: parsed });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ code: mapped.code, error: mapped.message });
    }
  });

  app.post('/api/adapt', async (req, res) => {
    const clientIp = req.ip || 'local';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        code: 'RATE_LIMITED',
        error: 'Too many requests in a short window. Please wait a few seconds before adapting again.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        code: 'KEY_MISSING',
        error:
          'No GEMINI_API_KEY is configured on the server yet. Add it in Settings > Secrets, or use Offline Template Mode to adapt locally.',
      });
      return;
    }

    const customTopic = sanitizeText(req.body?.customTopic, MAX_REMIX_LENGTH);
    const baseTitle = sanitizeText(req.body?.template?.title, MAX_PROMPT_LENGTH);
    const baseHook = sanitizeText(req.body?.template?.hookPreview, MAX_PROMPT_LENGTH);
    const baseNiche = sanitizeText(req.body?.template?.niche, 80);
    const baseDuration = sanitizeText(req.body?.template?.durationLabel, 24);
    const baseShots = Array.isArray(req.body?.template?.shots)
      ? req.body.template.shots.slice(0, 8).map((s: Record<string, unknown>) => ({
          timeRange: sanitizeText(s?.timeRange, 32),
          beat: sanitizeText(s?.beat, 40),
          cameraAngle: sanitizeText(s?.cameraAngle, 140),
        }))
      : [];

    if (customTopic.length < 3) {
      res.status(400).json({
        code: 'INVALID_INPUT',
        error: 'Please enter your topic, product, or twist (at least 3 characters).',
      });
      return;
    }

    const prompt = [
      'Adapt this existing short-form video shooting template to the creator’s new topic while preserving the proven pacing and rhythm.',
      `Original Title: ${baseTitle}`,
      `Original Niche: ${baseNiche}`,
      `Target Runtime: ${baseDuration}`,
      `Original Hook: ${baseHook}`,
      `Original Pacing Structure: ${JSON.stringify(baseShots)}`,
      `New Creator Topic / Product / Twist: ${customTopic}`,
      'Rewrite the title, hookPreview, fullScript, caption, hashtags (3–5), bpmCue, and every timestamped shot segment so it feels written natively for the new topic.',
    ].join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input: prompt,
        system_instruction:
          'You are an experienced vertical-video script adapter. Keep the original shot rhythm and timing intact while making every line, text overlay, lighting cue, and shot direction specific to the creator’s new topic. Output strictly valid JSON matching the schema.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: adaptTemplateJsonSchema,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          code: 'EMPTY_RESPONSE',
          error: 'Gemini returned an empty response. Please try again or adapt in Offline Template Mode.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({ mode: 'ai', model: MODEL_NAME, data: parsed });
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ code: mapped.code, error: mapped.message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req, res) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'API route not found.' });
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ReelCraft AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
