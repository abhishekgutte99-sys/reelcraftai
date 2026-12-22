import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Check,
  Copy,
  Play,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  GeneratedPack,
  GeneratorInput,
  ReelIdea,
} from '../types/reel.ts';
import {
  ApiRequestError,
  buildOfflineConcepts,
  conceptToReelIdea,
  generateReelIdeas,
} from '../services/geminiService.ts';
import {
  ALLOWED_EQUIPMENT,
  ALLOWED_GOALS,
  ALLOWED_TONES,
  MAX_PROMPT_LENGTH,
} from '../../shared/reelSchema.ts';

interface AIGeneratorPanelProps {
  onSaveIdea: (idea: ReelIdea) => void;
  onOpenInStudio: (idea: ReelIdea) => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function AIGeneratorPanel({
  onSaveIdea,
  onOpenInStudio,
  onNotify,
}: AIGeneratorPanelProps) {
  const [form, setForm] = useState<GeneratorInput>({
    topic: '',
    audience: '',
    tone: 'Cinematic',
    goal: 'Reach / Virality',
    equipment: 'Phone Only',
  });
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [pack, setPack] = useState<GeneratedPack | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [errorState, setErrorState] = useState<{ code: string; message: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.topic.trim().length < 2) {
      onNotify('Enter a niche or topic to generate reel concepts.', 'warning');
      return;
    }
    if (cooldown > 0 || loading) return;

    setLoading(true);
    setErrorState(null);
    setCooldown(5);
    try {
      const result = await generateReelIdeas({
        ...form,
        topic: form.topic.trim(),
        audience: form.audience.trim(),
      });
      setPack(result);
      setSelectedIndex(0);
      onNotify('Generated 3 custom reel concepts with Gemini.', 'success');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setErrorState({ code: err.code, message: err.message });
      } else {
        setErrorState({
          code: 'NETWORK_ERROR',
          message:
            'Could not reach the server API. You can switch to Offline Template Mode below to preview structured concepts.',
        });
      }
    } finally {
      setLoading(false);
    }
  }

  function handleUseOfflineFallback(reason?: string) {
    const safeForm: GeneratorInput = {
      ...form,
      topic: form.topic.trim() || 'Day in the life of a solo designer',
      audience: form.audience.trim() || 'independent creators',
    };
    const fallback = buildOfflineConcepts(safeForm, reason);
    setPack(fallback);
    setSelectedIndex(0);
    setErrorState(null);
    onNotify('Loaded sample pack in Offline Template Mode.', 'info');
  }

  async function copyText(key: string, text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify(`${label} copied`, 'success');
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      onNotify('Clipboard access blocked.', 'error');
    }
  }

  const activeConcept = pack?.concepts[selectedIndex] ?? null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12 pb-28 md:pb-16">
      <div className="mb-8 max-w-2xl">
        <h1 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100 text-balance">
          AI Idea & Template Studio
        </h1>
        <p className="mt-2.5 text-sm md:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Describe your niche, audience, and gear to generate three structured Reel concepts, a
          timestamped shot list, three hook variations, and publish-ready captions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Input Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 p-5 md:p-6 space-y-5"
        >
          {/* Topic */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="gen-topic"
                className="font-semibold text-zinc-800 dark:text-zinc-200"
              >
                Niche or Topic *
              </label>
              <span className="font-mono tabular-nums text-zinc-400">
                {form.topic.length}/{MAX_PROMPT_LENGTH}
              </span>
            </div>
            <input
              id="gen-topic"
              type="text"
              maxLength={MAX_PROMPT_LENGTH}
              required
              value={form.topic}
              onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))}
              placeholder="e.g. Weekend film photography on a budget"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            />
          </div>

          {/* Audience */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="gen-audience"
                className="font-semibold text-zinc-800 dark:text-zinc-200"
              >
                Target Audience
              </label>
              <span className="font-mono tabular-nums text-zinc-400">
                {form.audience.length}/{MAX_PROMPT_LENGTH}
              </span>
            </div>
            <input
              id="gen-audience"
              type="text"
              maxLength={MAX_PROMPT_LENGTH}
              value={form.audience}
              onChange={(e) => setForm((f) => ({ ...f, audience: e.target.value }))}
              placeholder="e.g. College beginners & solo creators"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            />
          </div>

          {/* Tone Selector */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              Tone
            </span>
            <div className="flex flex-wrap gap-2">
              {ALLOWED_TONES.map((tone) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, tone }))}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    form.tone === tone
                      ? 'border-violet-500 bg-violet-500/12 text-violet-700 dark:text-violet-300'
                      : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090B] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                >
                  {tone}
                </button>
              ))}
            </div>
          </div>

          {/* Goal & Equipment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Primary Goal
              </span>
              <select
                value={form.goal}
                onChange={(e) =>
                  setForm((f) => ({ ...f, goal: e.target.value as GeneratorInput['goal'] }))
                }
                className="w-full min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                {ALLOWED_GOALS.map((goal) => (
                  <option key={goal} value={goal}>
                    {goal}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 block">
              <span className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Equipment
              </span>
              <select
                value={form.equipment}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    equipment: e.target.value as GeneratorInput['equipment'],
                  }))
                }
                className="w-full min-h-[44px] px-3 rounded-xl bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                {ALLOWED_EQUIPMENT.map((eq) => (
                  <option key={eq} value={eq}>
                    {eq}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="pt-2 space-y-2.5">
            <button
              type="submit"
              disabled={loading || cooldown > 0}
              className="w-full min-h-[46px] px-5 rounded-xl bg-gradient-to-r from-violet-600 to-rose-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] transition-all"
            >
              <Sparkles className="w-4 h-4" />
              {loading
                ? 'Generating 3 concepts…'
                : cooldown > 0
                  ? `Generate Reel Pack (${cooldown}s)`
                  : 'Generate Reel Pack'}
            </button>

            <button
              type="button"
              onClick={() => handleUseOfflineFallback()}
              className="w-full min-h-[40px] px-4 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 transition-colors"
            >
              Preview with Offline Template Mode
            </button>
          </div>
        </form>

        {/* Right: Results Workspace */}
        <div className="lg:col-span-7 space-y-5">
          {/* API Error Banner with Transparent Fallback Action */}
          {errorState && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 space-y-3 animate-fade-slide-up">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    Live AI generation paused
                  </h3>
                  <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                    {errorState.message}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleUseOfflineFallback(errorState.message)}
                className="min-h-[40px] px-4 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-500 transition-colors"
              >
                Continue in Offline Template Mode
              </button>
            </div>
          )}

          {/* Loading Skeleton */}
          {loading && (
            <div className="space-y-4 animate-pulse" aria-label="Generating reel templates">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-28 rounded-xl bg-zinc-200/70 dark:bg-zinc-800/70"
                  />
                ))}
              </div>
              <div className="h-64 rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
              <div className="h-28 rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
            </div>
          )}

          {/* Empty State */}
          {!loading && !pack && !errorState && (
            <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700/80 bg-zinc-50/50 dark:bg-[#121216]/50 p-10 md:p-14 text-center space-y-3">
              <div className="mx-auto w-11 h-11 rounded-xl bg-violet-500/10 text-violet-500 flex items-center justify-center">
                <Wand2 className="w-5 h-5" />
              </div>
              <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-100">
                Your custom shot list will appear here
              </h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
                Enter your niche on the left to produce 3 distinct concepts, timestamped camera
                directions, 3 alternative hooks, and a publish-ready caption pack.
              </p>
            </div>
          )}

          {/* Populated Pack */}
          {!loading && pack && (
            <div className="space-y-5 animate-fade-slide-up">
              {/* Transparent Mode Notice */}
              {pack.mode === 'offline-template' && (
                <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
                  <strong>Offline Template Mode Active:</strong> Showing sample structured template
                  logic. Configure <code className="font-mono">GEMINI_API_KEY</code> on the server
                  for live Gemini generations.
                </div>
              )}

              {/* 3 Concept Switcher Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {pack.concepts.map((concept, idx) => {
                  const isSelected = idx === selectedIndex;
                  return (
                    <button
                      key={concept.title + idx}
                      type="button"
                      onClick={() => setSelectedIndex(idx)}
                      className={`text-left rounded-xl p-4 border transition-all flex flex-col gap-1.5 ${
                        isSelected
                          ? 'border-violet-500 bg-violet-500/[0.08] dark:bg-violet-500/[0.12]'
                          : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] hover:border-zinc-400 dark:hover:border-zinc-600'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                        <span>Concept 0{idx + 1}</span>
                        <span>{concept.durationLabel}</span>
                      </div>
                      <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-snug line-clamp-2">
                        {concept.title}
                      </h3>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2">
                        {concept.angle}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Selected Concept Detail Card */}
              {activeConcept && (
                <div className="rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 p-5 md:p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800">
                    <div className="space-y-1">
                      <div className="flex items-center flex-wrap gap-x-2 text-xs text-zinc-500 dark:text-zinc-400">
                        <span className="font-medium text-violet-600 dark:text-violet-400">
                          {pack.mode === 'ai'
                            ? `Generated (${pack.model || 'gemini-2.5-flash'})`
                            : 'Offline Template Logic'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {activeConcept.durationLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{activeConcept.difficulty}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeConcept.audioVibe}</span>
                      </div>
                      <h2 className="font-display text-xl font-bold text-zinc-900 dark:text-zinc-100">
                        {activeConcept.title}
                      </h2>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const idea = conceptToReelIdea(activeConcept, form.topic, pack.mode);
                          onOpenInStudio(idea);
                        }}
                        className="min-h-[40px] px-3.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Open Studio
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const idea = conceptToReelIdea(activeConcept, form.topic, pack.mode);
                          onSaveIdea(idea);
                        }}
                        className="min-h-[40px] px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-300 inline-flex items-center gap-1.5 hover:border-violet-500/50 transition-colors whitespace-nowrap"
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        Save
                      </button>
                    </div>
                  </div>

                  {/* Shot Timeline */}
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                      Timestamped Shot Breakdown
                    </h4>
                    <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
                      {activeConcept.shots.map((shot) => (
                        <div
                          key={shot.id}
                          className="p-3.5 flex flex-col sm:flex-row gap-2 sm:gap-4"
                        >
                          <div className="sm:w-28 shrink-0">
                            <div className="font-mono text-xs font-medium tabular-nums text-violet-600 dark:text-violet-400">
                              {shot.timeRange}
                            </div>
                            <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                              {shot.beat}
                            </div>
                          </div>
                          <div className="flex-1 text-xs space-y-1 text-zinc-600 dark:text-zinc-300 leading-relaxed">
                            <p className="text-zinc-900 dark:text-zinc-100">{shot.visualAction}</p>
                            <p>
                              <span className="text-zinc-400">Camera:</span> {shot.cameraAngle}{' '}
                              <span aria-hidden="true">·</span>{' '}
                              <span className="text-zinc-400">Text:</span> “{shot.onScreenText}”
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 3 Hook Variations & Caption Pack */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 p-5 space-y-3">
                  <h4 className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    3 Scroll-Stopping Hooks
                  </h4>
                  <ul className="space-y-2.5">
                    {pack.hookVariations.map((hook, idx) => (
                      <li
                        key={idx}
                        className="flex items-start justify-between gap-2 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300 pb-2.5 last:pb-0 border-b last:border-b-0 border-zinc-100 dark:border-zinc-800/80"
                      >
                        <span>
                          <span className="font-mono text-amber-600 dark:text-amber-400 mr-1.5">
                            0{idx + 1}.
                          </span>
                          {hook}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(`hk-${idx}`, hook, `Hook ${idx + 1}`)}
                          aria-label={`Copy hook ${idx + 1}`}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 shrink-0"
                        >
                          {copiedKey === `hk-${idx}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      Caption & Hashtag Pack
                    </h4>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          'cap-pack',
                          `${pack.captionPack.caption}\n\n${pack.captionPack.hashtags.join(' ')}`,
                          'Caption pack',
                        )
                      }
                      className="text-xs font-medium text-violet-600 dark:text-violet-400 inline-flex items-center gap-1 hover:underline"
                    >
                      {copiedKey === 'cap-pack' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                    {pack.captionPack.caption}
                  </p>
                  <p className="font-mono text-xs text-violet-600 dark:text-violet-400">
                    {pack.captionPack.hashtags
                      .map((h) => (h.startsWith('#') ? h : `#${h}`))
                      .join(' ')}
                  </p>
                  {pack.captionPack.ctaLine && (
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                      CTA: {pack.captionPack.ctaLine}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
