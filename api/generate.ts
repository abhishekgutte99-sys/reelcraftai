/**
 * Vercel Serverless Function: POST /api/generate
 *
 * Set GEMINI_API_KEY in Vercel Project Settings > Environment Variables.
 * This keeps the API key strictly server-side in production.
 */
import { GoogleGenAI } from '@google/genai';
import {
  ALLOWED_EQUIPMENT,
  ALLOWED_GOALS,
  ALLOWED_TONES,
  MAX_PROMPT_LENGTH,
  generatePackJsonSchema,
  sanitizeAllowlist,
  sanitizeText,
} from '../shared/reelSchema.ts';

interface VercelLikeRequest {
  method?: string;
  body?: Record<string, unknown>;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    res.status(503).json({
      code: 'KEY_MISSING',
      error:
        'No GEMINI_API_KEY is configured on the server yet. Add it in Vercel Environment Variables or continue using Offline Template Mode.',
    });
    return;
  }

  const topic = sanitizeText(req.body?.topic, MAX_PROMPT_LENGTH);
  const audience = sanitizeText(req.body?.audience, MAX_PROMPT_LENGTH);
  const tone = sanitizeAllowlist(req.body?.tone, ALLOWED_TONES, 'Cinematic');
  const goal = sanitizeAllowlist(req.body?.goal, ALLOWED_GOALS, 'Reach / Virality');
  const equipment = sanitizeAllowlist(req.body?.equipment, ALLOWED_EQUIPMENT, 'Phone Only');

  if (topic.length < 2) {
    res.status(400).json({ code: 'INVALID_INPUT', error: 'Please enter a niche or topic.' });
    return;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-2.5-flash',
      input: [
        'Design a complete short-form video idea pack for Instagram Reels, TikTok, and YouTube Shorts.',
        `Niche / Topic: ${topic}`,
        `Target Audience: ${audience || 'General short-form viewers'}`,
        `Tone: ${tone}`,
        `Primary Goal: ${goal}`,
        `Equipment Available: ${equipment}`,
        'Return exactly 3 distinct concepts with 4–6 timestamped shots each, 3 alternative hooks, and a caption pack with 3–5 hashtags.',
      ].join('\n'),
      system_instruction:
        'You are a senior short-form video director. Output strictly valid JSON matching the schema.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: generatePackJsonSchema,
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ code: 'EMPTY_RESPONSE', error: 'Empty response from Gemini.' });
      return;
    }

    res.status(200).json({ mode: 'ai', model: 'gemini-2.5-flash', data: JSON.parse(rawText) });
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (msg.includes('429') || msg.includes('resource_exhausted')) {
      res.status(429).json({
        code: 'RATE_LIMITED',
        error: 'Rate limit reached. Wait a moment or continue using Offline Template Mode.',
      });
      return;
    }
    res.status(502).json({
      code: 'UPSTREAM_ERROR',
      error: 'Unable to reach Gemini right now. Please try again or use Offline Template Mode.',
    });
  }
}
