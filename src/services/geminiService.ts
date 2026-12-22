import {
  AdaptedTemplatePayload,
  GeneratedConcept,
  GeneratedPack,
  GeneratorInput,
  ReelIdea,
  ShotSegment,
} from '../types/reel.ts';

export class ApiRequestError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = 'ApiRequestError';
    this.code = code;
    this.status = status;
  }
}

export async function generateReelIdeas(input: GeneratorInput): Promise<GeneratedPack> {
  const response = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiRequestError(
      payload?.error || 'Could not generate ideas from the server.',
      payload?.code || 'UPSTREAM_ERROR',
      response.status,
    );
  }

  return {
    mode: 'ai',
    model: payload.model || 'gemini-2.5-flash',
    concepts: Array.isArray(payload.data?.concepts) ? payload.data.concepts : [],
    hookVariations: Array.isArray(payload.data?.hookVariations) ? payload.data.hookVariations : [],
    captionPack: payload.data?.captionPack ?? {
      caption: '',
      hashtags: [],
      ctaLine: '',
    },
  };
}

export async function adaptReelTemplate(
  template: ReelIdea,
  customTopic: string,
): Promise<{ mode: 'ai'; model: string; data: AdaptedTemplatePayload }> {
  const response = await fetch('/api/adapt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customTopic,
      template: {
        title: template.title,
        hookPreview: template.hookPreview,
        niche: template.niche,
        durationLabel: template.durationLabel,
        shots: template.shots,
      },
    }),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiRequestError(
      payload?.error || 'Could not adapt this template right now.',
      payload?.code || 'UPSTREAM_ERROR',
      response.status,
    );
  }

  return {
    mode: 'ai',
    model: payload.model || 'gemini-2.5-flash',
    data: payload.data,
  };
}

function slugTag(raw: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join('');
  return clean ? `#${clean}` : '#reelcraft';
}

export function buildOfflineConcepts(input: GeneratorInput, reason?: string): GeneratedPack {
  const topic = input.topic.trim() || 'your creative workflow';
  const audience = input.audience.trim() || 'curious creators';
  const eqTip =
    input.equipment === 'Phone Only'
      ? 'handheld 1x lens on locked exposure'
      : input.equipment === 'Phone + Gimbal'
        ? 'gentle forward gimbal glide at chest height'
        : '50mm shallow depth of field at 24fps';

  const toneWord = input.tone.toLowerCase();
  const baseTag = slugTag(topic);

  const concepts: GeneratedConcept[] = [
    {
      title: `The 3-Beat ${topic} Breakdown`,
      angle: `A ${toneWord} before-and-after structure tailored to ${audience} that proves the payoff in the opening three seconds.`,
      hookPreview: `Most ${audience} overthink ${topic}. Watch this 20-second reset instead.`,
      durationLabel: '20s',
      durationBucket: '15-30',
      difficulty: input.equipment === 'DSLR' ? 'Intermediate' : 'Beginner',
      audioVibe: input.tone === 'Aesthetic' ? 'Lo-Fi / Aesthetic' : 'Voiceover / Storytelling',
      bpmCue: input.tone === 'Cinematic' ? '88 BPM atmospheric pulse' : '104 BPM clean rhythmic bed',
      fullScript: `Most ${audience} overthink ${topic}. Here is the simple 3-step version that actually fits a busy week. First, strip out the distracting setup and focus on the single core outcome. Second, show the messy middle step clearly so viewers trust the process. Third, land the finished result in natural light and give one clear next step.`,
      caption: `Saved yourself hours on ${topic}. Keep this 3-beat outline ready for your next shoot.`,
      hashtags: [baseTag, '#shortformvideo', '#creatortips', '#videotemplate'],
      shots: [
        {
          id: 'off-1-s1',
          timeRange: '0:00–0:03',
          durationSec: 3,
          beat: 'Hook',
          visualAction: `Open with the finished result of ${topic} moving cleanly across the frame.`,
          cameraAngle: eqTip,
          lightingTip: 'Natural window light from a 45-degree side angle.',
          onScreenText: `Stop overthinking ${topic}`,
          voiceoverLine: `Most ${audience} overthink ${topic}. Watch this instead.`,
        },
        {
          id: 'off-1-s2',
          timeRange: '0:03–0:10',
          durationSec: 7,
          beat: 'Build-up',
          visualAction: `Show two quick real-time clips demonstrating step one and step two on ${topic}.`,
          cameraAngle: 'Locked side framing with one tight detail punch-in',
          lightingTip: 'Keep shadows natural and drop exposure slightly for crisp highlights.',
          onScreenText: 'Step 1 · Step 2',
          voiceoverLine: 'Start with the smallest working step, then show the messy middle honestly.',
        },
        {
          id: 'off-1-s3',
          timeRange: '0:10–0:16',
          durationSec: 6,
          beat: 'Reveal',
          visualAction: `Cut back to the polished ${topic} payoff with clean pacing and breath.`,
          cameraAngle: 'Slow horizontal drift revealing context',
          lightingTip: 'Warm accent edge or daylight bounce on hero subject.',
          onScreenText: 'Clean result · repeatable',
          voiceoverLine: 'Once the rhythm clicks, the final result sells itself.',
        },
        {
          id: 'off-1-s4',
          timeRange: '0:16–0:20',
          durationSec: 4,
          beat: 'CTA',
          visualAction: `Hold steady frame with one direct visual prompt supporting ${input.goal.toLowerCase()}.`,
          cameraAngle: 'Eye-level clean portrait frame',
          lightingTip: 'Even soft ambient fill.',
          onScreenText: 'Save this template',
          voiceoverLine: `Save this checklist before you tackle ${topic} again.`,
        },
      ],
    },
    {
      title: `My Honest Mistake With ${topic}`,
      angle: `Contrarian micro-story built to spark comments and drive ${input.goal.toLowerCase()} among ${audience}.`,
      hookPreview: `I wasted weeks getting ${topic} backwards until I switched one habit.`,
      durationLabel: '26s',
      durationBucket: '15-30',
      difficulty: 'Beginner',
      audioVibe: 'Voiceover / Storytelling',
      bpmCue: '96 BPM muted bass pulse under clear dialogue',
      fullScript: `I wasted weeks getting ${topic} backwards until I switched one tiny habit. Early on I chased perfection before sharing or testing. Once I flipped the sequence—test first, polish second—everything moved twice as fast. Try the simpler order once and notice how much easier it gets.`,
      caption: `Learned this the slow way so you don’t have to. Which part of ${topic} trips you up most?`,
      hashtags: [baseTag, '#lessonslearned', '#creatorgrowth', '#reelideas'],
      shots: [
        {
          id: 'off-2-s1',
          timeRange: '0:00–0:03',
          durationSec: 3,
          beat: 'Hook',
          visualAction: `Tight close-up looking straight into lens while setting down props related to ${topic}.`,
          cameraAngle: 'Medium close-up at eye level',
          lightingTip: 'Soft window light facing subject directly.',
          onScreenText: 'Don’t make this mistake',
          voiceoverLine: `I wasted weeks getting ${topic} backwards.`,
        },
        {
          id: 'off-2-s2',
          timeRange: '0:03–0:13',
          durationSec: 10,
          beat: 'Problem',
          visualAction: 'Illustrate the old clunky method using 2 candid B-roll moments.',
          cameraAngle: 'Handheld documentary perspective',
          lightingTip: 'Slightly cooler shadows reinforce the friction.',
          onScreenText: 'Old way: polish too early',
          voiceoverLine: 'I kept polishing details nobody even cared about yet.',
        },
        {
          id: 'off-2-s3',
          timeRange: '0:13–0:21',
          durationSec: 8,
          beat: 'Shift',
          visualAction: `Snap cut to the streamlined ${topic} approach running smoothly.`,
          cameraAngle: eqTip,
          lightingTip: 'Brighter warm lighting highlights the breakthrough.',
          onScreenText: 'New way: test first',
          voiceoverLine: 'Switching the order cut my effort in half overnight.',
        },
        {
          id: 'off-2-s4',
          timeRange: '0:21–0:26',
          durationSec: 5,
          beat: 'CTA',
          visualAction: 'Relaxed finish with direct question for comment engagement.',
          cameraAngle: 'Chest-up steady frame',
          lightingTip: 'Balanced natural fill.',
          onScreenText: 'Drop your experience below',
          voiceoverLine: `Have you run into this with ${topic}? Tell me below.`,
        },
      ],
    },
    {
      title: `Silent Visual Loop: ${topic}`,
      angle: `Ultra-short saveable visual edit featuring crisp pacing and ambient audio texture.`,
      hookPreview: `Zero talking—just four satisfying frames from ${topic}.`,
      durationLabel: '14s',
      durationBucket: 'under-15',
      difficulty: 'Intermediate',
      audioVibe: 'Raw / ASMR',
      bpmCue: 'Ambient sound cues + subtle 112 BPM tail fade',
      fullScript: `Let real-world sounds carry the pacing. Capture four distinct distances around ${topic}: tight texture macro, mid-shot motion, wide room context, and a loop-friendly ending matching frame one.`,
      caption: `Four clean frames of ${topic}. Watch the ending loop straight back into frame one.`,
      hashtags: [baseTag, '#aestheticreels', '#visualstorytelling', '#asmrvideo'],
      shots: [
        {
          id: 'off-3-s1',
          timeRange: '0:00–0:03',
          durationSec: 3,
          beat: 'Macro Hook',
          visualAction: `Extreme close-up capturing the crispest tactile detail of ${topic}.`,
          cameraAngle: '2x telephoto macro lens',
          lightingTip: 'Strong directional edge light for texture.',
          onScreenText: 'Sound on',
          voiceoverLine: '[Audio: crisp natural room/action foley]',
        },
        {
          id: 'off-3-s2',
          timeRange: '0:03–0:07',
          durationSec: 4,
          beat: 'Motion Cut',
          visualAction: `Smooth left-to-right movement highlighting ${topic} in action.`,
          cameraAngle: eqTip,
          lightingTip: 'Lock exposure before rolling.',
          onScreenText: `${topic}`,
          voiceoverLine: '[Audio: continuous subtle motion texture]',
        },
        {
          id: 'off-3-s3',
          timeRange: '0:07–0:11',
          durationSec: 4,
          beat: 'Context',
          visualAction: 'Wide calm establishing frame showing the full space.',
          cameraAngle: 'Wide 0.5x or 1x tripod lock',
          lightingTip: 'Balanced natural light.',
          onScreenText: 'Save this framing guide',
          voiceoverLine: '[Audio: ambient tail]',
        },
        {
          id: 'off-3-s4',
          timeRange: '0:11–0:14',
          durationSec: 3,
          beat: 'Loop Exit',
          visualAction: 'Return gently to the macro subject angle from shot 1.',
          cameraAngle: 'Matched macro frame',
          lightingTip: 'Consistent color temperature.',
          onScreenText: 'Replay for the cut',
          voiceoverLine: '[Audio: seamless loop fade]',
        },
      ],
    },
  ];

  return {
    mode: 'offline-template',
    notice:
      reason ||
      'Offline Template Mode is active (sample structured template logic — configure GEMINI_API_KEY on the server for live AI generations).',
    concepts,
    hookVariations: [
      `Stop scrolling if ${topic} still feels way harder than it should.`,
      `I gave myself one weekend to simplify ${topic}. Here is what stuck.`,
      `Three tiny details completely change how ${audience} see ${topic}.`,
    ],
    captionPack: {
      caption: `A practical ${toneWord} reel breakdown for ${topic}, built for ${audience}. Save this outline before you hit record.`,
      hashtags: [baseTag, '#reelcraft', '#contentcreator', '#videotemplate'],
      ctaLine: 'Save this template and tag someone filming this week.',
    },
  };
}

export function buildOfflineAdaptedTemplate(
  base: ReelIdea,
  customTopic: string,
): AdaptedTemplatePayload {
  const cleanTopic = customTopic.trim();
  const shortTopic = cleanTopic.length > 42 ? `${cleanTopic.slice(0, 42).trim()}…` : cleanTopic;
  const tag = slugTag(cleanTopic);

  const rewrittenShots: ShotSegment[] = base.shots.map((shot, idx) => {
    if (idx === 0) {
      return {
        ...shot,
        visualAction: `Open immediately on ${cleanTopic} matching the original framing: ${shot.visualAction}`,
        onScreenText: shortTopic,
        voiceoverLine: `If you want better results with ${shortTopic}, start with this first cut.`,
      };
    }
    if (idx === base.shots.length - 1) {
      return {
        ...shot,
        visualAction: `Finish on a clean final frame of ${cleanTopic} ready for comments or saves.`,
        onScreenText: 'Save this template',
        voiceoverLine: `Save this ${base.durationLabel} structure for your next ${shortTopic} reel.`,
      };
    }
    return {
      ...shot,
      visualAction: `Adapt beat for ${cleanTopic}: ${shot.visualAction}`,
      voiceoverLine: `Keep this ${shot.durationSec}s beat tight while demonstrating ${shortTopic}.`,
    };
  });

  return {
    title: `${shortTopic} — ${base.niche} Format`,
    hookPreview: `If you’re creating content around ${shortTopic}, try this ${base.durationLabel} rhythm first.`,
    fullScript: `If you’re creating content around ${shortTopic}, try this ${base.durationLabel} rhythm first. Keep the opening cut sharp and visual so viewers stay through the build-up. Use your middle shots to show the concrete twist (${cleanTopic}), and close directly with a saveable takeaway.`,
    caption: `Adapted from "${base.title}" for ${cleanTopic}. Save this shot list before filming.`,
    hashtags: [tag, ...base.hashtags.slice(0, 3)],
    bpmCue: base.bpmCue,
    shots: rewrittenShots,
  };
}

export function conceptToReelIdea(
  concept: GeneratedConcept,
  nicheInput: string,
  source: 'ai' | 'offline-template',
): ReelIdea {
  const durationMatch = concept.durationLabel.match(/\d+/);
  const parsedSec = durationMatch ? Number(durationMatch[0]) : 20;
  const normalizedTag = concept.hashtags.map((h) => (h.startsWith('#') ? h : `#${h}`));

  return {
    id: `gen-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: concept.title,
    niche: inferNiche(nicheInput),
    durationLabel: concept.durationLabel || `${parsedSec}s`,
    durationSec: parsedSec,
    durationBucket: concept.durationBucket || '15-30',
    difficulty: concept.difficulty || 'Beginner',
    audioVibe: concept.audioVibe || 'Voiceover / Storytelling',
    bpmCue: concept.bpmCue || '98 BPM clean pulse',
    platforms: ['Instagram Reels', 'YouTube Shorts', 'TikTok'],
    hookPreview: concept.hookPreview,
    fullScript: concept.fullScript,
    caption: concept.caption,
    hashtags: normalizedTag.slice(0, 5),
    shots: concept.shots,
    accentHue: source === 'ai' ? 'violet' : 'amber',
    source,
    savedAt: new Date().toISOString(),
  };
}

function inferNiche(text: string): ReelIdea['niche'] {
  const lower = text.toLowerCase();
  if (/ai|tech|code|app|desk|gadget|software/.test(lower)) return 'Tech & AI';
  if (/college|student|study|exam|campus|dorm/.test(lower)) return 'College Life';
  if (/fashion|outfit|style|beauty|wear|skincare/.test(lower)) return 'Fashion & Lifestyle';
  if (/food|cafe|coffee|recipe|cook|bake|drink/.test(lower)) return 'Food & Cafes';
  if (/music|song|lyric|guitar|vinyl|beat/.test(lower)) return 'Music & Lyrics';
  if (/fit|gym|run|workout|health|yoga/.test(lower)) return 'Fitness';
  if (/startup|brand|business|product|sales|founder/.test(lower)) return 'Business/Startup';
  if (/comedy|funny|pov|meme|joke|skit/.test(lower)) return 'POV/Comedy';
  if (/transition|edit|capcut|cut|film/.test(lower)) return 'Transitions';
  return 'Tech & AI';
}

export function formatTemplateAsMarkdown(idea: ReelIdea): string {
  const lines = [
    `# ${idea.title}`,
    ``,
    `- **Niche:** ${idea.niche}`,
    `- **Duration:** ${idea.durationLabel}`,
    `- **Difficulty:** ${idea.difficulty}`,
    `- **Audio Vibe:** ${idea.audioVibe} (${idea.bpmCue})`,
    `- **Platforms:** ${idea.platforms.join(', ')}`,
    ``,
    `## Opening Hook (0:00–0:03)`,
    `> ${idea.hookPreview}`,
    ``,
    `## Shot-by-Shot Storyboard`,
    ...idea.shots.map(
      (s, i) =>
        `### ${i + 1}. ${s.timeRange} — ${s.beat} (${s.durationSec}s)\n` +
        `- **Action:** ${s.visualAction}\n` +
        `- **Camera:** ${s.cameraAngle}\n` +
        `- **Lighting:** ${s.lightingTip}\n` +
        `- **On-Screen Text:** ${s.onScreenText}\n` +
        `- **VO / Audio Cue:** ${s.voiceoverLine}\n`,
    ),
    `## Full Shooting Script`,
    idea.fullScript,
    ``,
    `## Caption & Hashtags`,
    idea.caption,
    ``,
    idea.hashtags.join(' '),
  ];
  return lines.join('\n');
}

export function formatTemplateAsText(idea: ReelIdea): string {
  const lines = [
    idea.title.toUpperCase(),
    `========================================`,
    `Niche: ${idea.niche} | Runtime: ${idea.durationLabel} | Difficulty: ${idea.difficulty}`,
    `Audio: ${idea.audioVibe} — ${idea.bpmCue}`,
    ``,
    `HOOK (0:00–0:03):`,
    idea.hookPreview,
    ``,
    `SHOT LIST & TIMELINE:`,
    ...idea.shots.map(
      (s, i) =>
        `[ ] Shot ${i + 1} (${s.timeRange} · ${s.beat})\n` +
        `    Action: ${s.visualAction}\n` +
        `    Camera: ${s.cameraAngle}\n` +
        `    Light:  ${s.lightingTip}\n` +
        `    Text:   "${s.onScreenText}"\n` +
        `    Audio:  ${s.voiceoverLine}`,
    ),
    ``,
    `FULL SCRIPT:`,
    idea.fullScript,
    ``,
    `CAPTION:`,
    idea.caption,
    idea.hashtags.join(' '),
  ];
  return lines.join('\n');
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
