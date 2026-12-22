export const MAX_PROMPT_LENGTH = 200;
export const MAX_REMIX_LENGTH = 1000;

export const ALLOWED_TONES = [
  'Funny',
  'Cinematic',
  'Educational',
  'Emotional',
  'Aesthetic',
] as const;

export const ALLOWED_GOALS = [
  'Reach / Virality',
  'Followers',
  'Saves',
  'Product Sales',
] as const;

export const ALLOWED_EQUIPMENT = [
  'Phone Only',
  'Phone + Gimbal',
  'DSLR',
] as const;

export function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

export function sanitizeAllowlist<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) {
    return value as T;
  }
  return fallback;
}

export const shotSegmentSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', description: 'Short unique shot id like s1, s2, s3.' },
    timeRange: { type: 'string', description: 'Timestamp range like 0:00–0:03.' },
    durationSec: { type: 'number', description: 'Cut duration in seconds.' },
    beat: { type: 'string', description: 'Beat label like Hook, Build-up, Reveal, or CTA.' },
    visualAction: { type: 'string', description: 'Exact shot direction and subject action.' },
    cameraAngle: { type: 'string', description: 'Framing and camera movement tip.' },
    lightingTip: { type: 'string', description: 'Practical lighting setup note.' },
    onScreenText: { type: 'string', description: 'Short bold text overlay cue for this beat.' },
    voiceoverLine: { type: 'string', description: 'Spoken line or sound cue during this shot.' },
  },
  required: [
    'id',
    'timeRange',
    'durationSec',
    'beat',
    'visualAction',
    'cameraAngle',
    'lightingTip',
    'onScreenText',
    'voiceoverLine',
  ],
};

export const generatePackJsonSchema = {
  type: 'object',
  properties: {
    concepts: {
      type: 'array',
      description: '3 distinct short-form Reel concepts.',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Scroll-stopping reel title (max 65 chars).' },
          angle: { type: 'string', description: 'One-sentence angle explaining why viewers watch to the end.' },
          hookPreview: { type: 'string', description: 'Opening 3-second spoken or visual hook.' },
          durationLabel: { type: 'string', description: 'Estimated duration like 18s or 32s.' },
          durationBucket: {
            type: 'string',
            enum: ['under-15', '15-30', '30-60'],
          },
          difficulty: {
            type: 'string',
            enum: ['Beginner', 'Intermediate', 'Pro'],
          },
          audioVibe: {
            type: 'string',
            enum: ['Trending Beat', 'Voiceover / Storytelling', 'Lo-Fi / Aesthetic', 'Raw / ASMR'],
          },
          bpmCue: { type: 'string', description: 'Suggested audio pacing and BPM cue.' },
          fullScript: { type: 'string', description: 'Complete shooting script and voiceover text.' },
          caption: { type: 'string', description: 'Publish-ready short caption with a subtle prompt.' },
          hashtags: {
            type: 'array',
            items: { type: 'string' },
            description: '3 to 5 targeted hashtags without leading # or with #.',
          },
          shots: {
            type: 'array',
            items: shotSegmentSchema,
            description: '4 to 6 timestamped shots covering Hook through CTA.',
          },
        },
        required: [
          'title',
          'angle',
          'hookPreview',
          'durationLabel',
          'durationBucket',
          'difficulty',
          'audioVibe',
          'bpmCue',
          'fullScript',
          'caption',
          'hashtags',
          'shots',
        ],
      },
    },
    hookVariations: {
      type: 'array',
      items: { type: 'string' },
      description: '3 distinct scroll-stopping hook variations for the top concept.',
    },
    captionPack: {
      type: 'object',
      properties: {
        caption: { type: 'string' },
        hashtags: { type: 'array', items: { type: 'string' } },
        ctaLine: { type: 'string' },
      },
      required: ['caption', 'hashtags', 'ctaLine'],
    },
  },
  required: ['concepts', 'hookVariations', 'captionPack'],
};

export const adaptTemplateJsonSchema = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    hookPreview: { type: 'string' },
    fullScript: { type: 'string' },
    caption: { type: 'string' },
    hashtags: {
      type: 'array',
      items: { type: 'string' },
    },
    bpmCue: { type: 'string' },
    shots: {
      type: 'array',
      items: shotSegmentSchema,
    },
  },
  required: ['title', 'hookPreview', 'fullScript', 'caption', 'hashtags', 'bpmCue', 'shots'],
};
