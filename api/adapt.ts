/**
 * Vercel Serverless Function: POST /api/adapt
 *
 * Adapts an existing Reel shooting template to a custom topic server-side.
 */
import { GoogleGenAI } from '@google/genai';
import {
  MAX_PROMPT_LENGTH,
  MAX_REMIX_LENGTH,
  adaptTemplateJsonSchema,
  sanitizeText,
} from '../shared/reelSchema.ts';

interface VercelLikeRequest {
  method?: string;
  body?: {
    customTopic?: unknown;
    template?: {
      title?: unknown;
      hookPreview?: unknown;
      niche?: unknown;
      durationLabel?: unknown;
      shots?: Array<Record<string, unknown>>;
    };
  };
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
        'No GEMINI_API_KEY is configured on the server yet. Add it in Vercel Environment Variables or adapt in Offline Template Mode.',
    });
    return;
  }

  const customTopic = sanitizeText(req.body?.customTopic, MAX_REMIX_LENGTH);
  if (customTopic.length < 3) {
    res.status(400).json({ code: 'INVALID_INPUT', error: 'Please enter a topic or twist.' });
    return;
  }

  const baseTitle = sanitizeText(req.body?.template?.title, MAX_PROMPT_LENGTH);
  const baseHook = sanitizeText(req.body?.template?.hookPreview, MAX_PROMPT_LENGTH);
  const baseNiche = sanitizeText(req.body?.template?.niche, 80);
  const baseDuration = sanitizeText(req.body?.template?.durationLabel, 24);
  const baseShots = Array.isArray(req.body?.template?.shots)
    ? req.body.template.shots.slice(0, 8).map((s) => ({
        timeRange: sanitizeText(s?.timeRange, 32),
        beat: sanitizeText(s?.beat, 40),
        cameraAngle: sanitizeText(s?.cameraAngle, 140),
      }))
    : [];

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-2.5-flash',
      input: [
        'Adapt this existing short-form video shooting template to the creator’s new topic while preserving pacing.',
        `Original Title: ${baseTitle}`,
        `Original Niche: ${baseNiche}`,
        `Target Runtime: ${baseDuration}`,
        `Original Hook: ${baseHook}`,
        `Original Pacing Structure: ${JSON.stringify(baseShots)}`,
        `New Creator Topic: ${customTopic}`,
      ].join('\n'),
      system_instruction:
        'You are a vertical-video script adapter. Output strictly valid JSON matching the schema.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: adaptTemplateJsonSchema,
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
      error: 'Unable to reach Gemini right now. Please try again or adapt locally.',
    });
  }
}
