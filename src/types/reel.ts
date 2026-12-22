export type NicheCategory =
  | 'Trending'
  | 'Tech & AI'
  | 'College Life'
  | 'Fashion & Lifestyle'
  | 'Food & Cafes'
  | 'Music & Lyrics'
  | 'Fitness'
  | 'Business/Startup'
  | 'POV/Comedy'
  | 'Transitions';

export type DurationBucket = 'under-15' | '15-30' | '30-60';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Pro';

export type AudioVibe =
  | 'Trending Beat'
  | 'Voiceover / Storytelling'
  | 'Lo-Fi / Aesthetic'
  | 'Raw / ASMR';

export type Platform = 'Instagram Reels' | 'YouTube Shorts' | 'TikTok';

export interface ShotSegment {
  id: string;
  timeRange: string;
  durationSec: number;
  beat: string;
  visualAction: string;
  cameraAngle: string;
  lightingTip: string;
  onScreenText: string;
  voiceoverLine: string;
}

export interface ReelIdea {
  id: string;
  title: string;
  niche: Exclude<NicheCategory, 'Trending'>;
  isTrending?: boolean;
  durationLabel: string;
  durationSec: number;
  durationBucket: DurationBucket;
  difficulty: DifficultyLevel;
  audioVibe: AudioVibe;
  bpmCue: string;
  platforms: Platform[];
  hookPreview: string;
  fullScript: string;
  caption: string;
  hashtags: string[];
  shots: ShotSegment[];
  thumbnailUrl?: string;
  accentHue: 'violet' | 'rose' | 'amber' | 'emerald' | 'sky' | 'indigo';
  source?: 'curated' | 'ai' | 'offline-template' | 'remix';
  savedAt?: string;
}

export interface GeneratorInput {
  topic: string;
  audience: string;
  tone: 'Funny' | 'Cinematic' | 'Educational' | 'Emotional' | 'Aesthetic';
  goal: 'Reach / Virality' | 'Followers' | 'Saves' | 'Product Sales';
  equipment: 'Phone Only' | 'Phone + Gimbal' | 'DSLR';
}

export interface GeneratedConcept {
  title: string;
  angle: string;
  hookPreview: string;
  durationLabel: string;
  durationBucket: DurationBucket;
  difficulty: DifficultyLevel;
  audioVibe: AudioVibe;
  bpmCue: string;
  fullScript: string;
  caption: string;
  hashtags: string[];
  shots: ShotSegment[];
}

export interface GeneratedPack {
  mode: 'ai' | 'offline-template';
  model?: string;
  notice?: string;
  concepts: GeneratedConcept[];
  hookVariations: string[];
  captionPack: {
    caption: string;
    hashtags: string[];
    ctaLine: string;
  };
}

export interface AdaptedTemplatePayload {
  title: string;
  hookPreview: string;
  fullScript: string;
  caption: string;
  hashtags: string[];
  bpmCue: string;
  shots: ShotSegment[];
}

export interface FilterState {
  search: string;
  niche: NicheCategory | 'All';
  duration: DurationBucket | 'all';
  difficulty: DifficultyLevel | 'all';
  audioVibe: AudioVibe | 'all';
  platform: Platform | 'all';
  sort: 'featured' | 'shortest' | 'easiest' | 'longest';
}

export type AppView = 'explore' | 'generate' | 'saved';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}
