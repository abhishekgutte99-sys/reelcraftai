import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  Check,
  CheckSquare,
  Copy,
  Download,
  FileJson,
  FileText,
  Music2,
  RotateCcw,
  Square,
  Wand2,
  X,
} from 'lucide-react';
import { ReelIdea } from '../types/reel.ts';
import {
  ApiRequestError,
  adaptReelTemplate,
  buildOfflineAdaptedTemplate,
  downloadTextFile,
  formatTemplateAsMarkdown,
  formatTemplateAsText,
} from '../services/geminiService.ts';
import { MAX_REMIX_LENGTH } from '../../shared/reelSchema.ts';

interface TemplateStudioModalProps {
  idea: ReelIdea | null;
  initialTab?: 'storyboard' | 'assets' | 'adapt';
  isSaved: boolean;
  completedShotIds: string[];
  onClose: () => void;
  onToggleSave: (idea: ReelIdea) => void;
  onSaveAdapted: (idea: ReelIdea) => void;
  onToggleShot: (templateId: string, shotId: string) => void;
  onResetChecklist: (templateId: string) => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

const BEAT_COLORS = [
  'bg-violet-500',
  'bg-rose-500',
  'bg-amber-500',
  'bg-emerald-500',
  'bg-sky-500',
  'bg-indigo-500',
];

export function TemplateStudioModal({
  idea,
  initialTab = 'storyboard',
  isSaved,
  completedShotIds,
  onClose,
  onToggleSave,
  onSaveAdapted,
  onToggleShot,
  onResetChecklist,
  onNotify,
}: TemplateStudioModalProps) {
  const [activeTab, setActiveTab] = useState<'storyboard' | 'assets' | 'adapt'>(initialTab);
  const [workingIdea, setWorkingIdea] = useState<ReelIdea | null>(idea);
  const [customTopic, setCustomTopic] = useState('');
  const [isAdapting, setIsAdapting] = useState(false);
  const [adaptError, setAdaptError] = useState<{ code: string; message: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedShotId, setSelectedShotId] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    setWorkingIdea(idea);
    setActiveTab(initialTab);
    setAdaptError(null);
    setCustomTopic('');
    setSelectedShotId(idea?.shots[0]?.id ?? null);
  }, [idea, initialTab]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  useEffect(() => {
    if (!idea) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [idea, onClose]);

  const totalSec = useMemo(() => {
    if (!workingIdea) return 1;
    return workingIdea.shots.reduce((sum, s) => sum + Math.max(s.durationSec, 1), 0);
  }, [workingIdea]);

  if (!idea || !workingIdea) return null;

  const doneCount = workingIdea.shots.filter((s) => completedShotIds.includes(s.id)).length;
  const progressPct = Math.round((doneCount / Math.max(workingIdea.shots.length, 1)) * 100);

  const overlayCueText = workingIdea.shots
    .map((s) => `${s.timeRange} [${s.beat}]: "${s.onScreenText}"`)
    .join('\n');

  const captionFullText = `${workingIdea.caption}\n\n${workingIdea.hashtags.join(' ')}`;

  async function handleCopy(key: string, text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify(`${label} copied to clipboard`, 'success');
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      onNotify('Clipboard access was blocked by the browser.', 'error');
    }
  }

  async function handleAdaptAI() {
    const trimmed = customTopic.trim();
    if (trimmed.length < 3 || !workingIdea || cooldown > 0) {
      onNotify('Enter at least 3 characters for your custom topic.', 'warning');
      return;
    }
    setIsAdapting(true);
    setAdaptError(null);
    setCooldown(4);
    try {
      const result = await adaptReelTemplate(workingIdea, trimmed);
      const adapted: ReelIdea = {
        ...workingIdea,
        id: `remix-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: result.data.title || workingIdea.title,
        hookPreview: result.data.hookPreview || workingIdea.hookPreview,
        fullScript: result.data.fullScript || workingIdea.fullScript,
        caption: result.data.caption || workingIdea.caption,
        hashtags: (result.data.hashtags || workingIdea.hashtags).map((h) =>
          h.startsWith('#') ? h : `#${h}`,
        ),
        bpmCue: result.data.bpmCue || workingIdea.bpmCue,
        shots: Array.isArray(result.data.shots) && result.data.shots.length > 0
          ? result.data.shots
          : workingIdea.shots,
        source: 'ai',
        savedAt: new Date().toISOString(),
      };
      setWorkingIdea(adapted);
      setSelectedShotId(adapted.shots[0]?.id ?? null);
      setActiveTab('storyboard');
      onNotify('Template adapted with Gemini. Ready to save or shoot.', 'success');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setAdaptError({ code: err.code, message: err.message });
      } else {
        setAdaptError({
          code: 'NETWORK_ERROR',
          message: 'Network error while reaching the server. You can adapt locally with Offline Template Mode.',
        });
      }
    } finally {
      setIsAdapting(false);
    }
  }

  function handleOfflineAdapt() {
    const trimmed = customTopic.trim();
    if (trimmed.length < 3 || !workingIdea) {
      onNotify('Enter at least 3 characters to adapt offline.', 'warning');
      return;
    }
    const rewritten = buildOfflineAdaptedTemplate(workingIdea, trimmed);
    const adapted: ReelIdea = {
      ...workingIdea,
      id: `remix-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...rewritten,
      source: 'offline-template',
      savedAt: new Date().toISOString(),
    };
    setWorkingIdea(adapted);
    setAdaptError(null);
    setSelectedShotId(adapted.shots[0]?.id ?? null);
    setActiveTab('storyboard');
    onNotify('Adapted using Offline Template Mode (sample logic).', 'info');
  }

  function handleExport(format: 'txt' | 'md') {
    if (!workingIdea) return;
    const safeSlug = workingIdea.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
    if (format === 'txt') {
      downloadTextFile(`${safeSlug || 'reel-template'}.txt`, formatTemplateAsText(workingIdea));
      onNotify('Downloaded .txt shooting guide', 'success');
    } else {
      downloadTextFile(
        `${safeSlug || 'reel-template'}.md`,
        formatTemplateAsMarkdown(workingIdea),
        'text/markdown;charset=utf-8',
      );
      onNotify('Downloaded .md shooting guide', 'success');
    }
  }

  const isAdaptedDraft = workingIdea.id !== idea.id;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in p-0 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Template Studio: ${workingIdea.title}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[94vh] md:max-h-[90vh] rounded-t-3xl md:rounded-2xl bg-white dark:bg-[#0E0E12] border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag affordance */}
        <div className="md:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        </div>

        {/* Studio Header */}
        <div className="px-5 md:px-7 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400 mb-1">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                {workingIdea.niche}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{workingIdea.durationLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{workingIdea.difficulty}</span>
              <span aria-hidden="true">·</span>
              <span>{workingIdea.audioVibe}</span>
              {workingIdea.source === 'offline-template' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-600 dark:text-amber-400 font-medium">
                    Offline template draft
                  </span>
                </>
              )}
              {workingIdea.source === 'ai' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-violet-600 dark:text-violet-400 font-medium">
                    Adapted with Gemini
                  </span>
                </>
              )}
            </div>
            <h2 className="font-display text-lg md:text-2xl font-bold text-zinc-900 dark:text-zinc-100 leading-snug text-balance">
              {workingIdea.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close template studio"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Visual Proportional Beat Timeline */}
        <div className="px-5 md:px-7 py-3 bg-zinc-50/70 dark:bg-[#121216] border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 mb-2">
            <span className="font-medium">Visual Beat Timeline</span>
            <span className="font-mono tabular-nums">
              {workingIdea.shots.length} shots · {totalSec}s total
            </span>
          </div>
          <div className="flex gap-1.5 w-full overflow-x-auto no-scrollbar">
            {workingIdea.shots.map((shot, idx) => {
              const color = BEAT_COLORS[idx % BEAT_COLORS.length];
              const isSelected = selectedShotId === shot.id;
              const isDone = completedShotIds.includes(shot.id);
              const pct = Math.max((shot.durationSec / totalSec) * 100, 14);
              return (
                <button
                  key={shot.id}
                  type="button"
                  style={{ width: `${pct}%`, minWidth: '88px' }}
                  onClick={() => {
                    setSelectedShotId(shot.id);
                    setActiveTab('storyboard');
                    document.getElementById(`shot-${shot.id}`)?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'nearest',
                    });
                  }}
                  className={`group text-left rounded-lg p-2 border transition-all ${
                    isSelected
                      ? 'border-zinc-900 dark:border-zinc-100 bg-white dark:bg-[#1A1A20]'
                      : 'border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-[#0B0B0E] hover:border-zinc-400 dark:hover:border-zinc-600'
                  }`}
                >
                  <div className={`h-1.5 rounded-full mb-1.5 ${isDone ? 'bg-emerald-500' : color}`} />
                  <div className="font-mono text-[10px] tabular-nums text-zinc-500 dark:text-zinc-400">
                    {shot.timeRange}
                  </div>
                  <div className="text-[11px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {shot.beat}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="px-5 md:px-7 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-4 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-6">
            {(
              [
                { id: 'storyboard', label: 'Storyboard & Checklist' },
                { id: 'assets', label: 'Production Assets' },
                { id: 'adapt', label: 'Adapt Template' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative py-3.5 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === tab.id
                    ? 'text-zinc-900 dark:text-zinc-100'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                {tab.label}
                {activeTab === tab.id && (
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-gradient-to-r from-violet-500 to-rose-500" />
                )}
              </button>
            ))}
          </div>

          <div className="hidden sm:flex items-center gap-2 shrink-0 py-2">
            <button
              type="button"
              onClick={() => handleExport('txt')}
              className="min-h-[34px] px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              .txt
            </button>
            <button
              type="button"
              onClick={() => handleExport('md')}
              className="min-h-[34px] px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              .md
            </button>
            <button
              type="button"
              onClick={() =>
                handleCopy('json', JSON.stringify(workingIdea, null, 2), 'Template JSON')
              }
              className="min-h-[34px] px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 transition-colors"
            >
              <FileJson className="w-3.5 h-3.5" />
              JSON
            </button>
          </div>
        </div>

        {/* Scrollable Studio Body */}
        <div className="flex-1 overflow-y-auto px-5 md:px-7 py-6 space-y-6">
          {activeTab === 'storyboard' && (
            <div className="space-y-6">
              {/* Hook spotlight */}
              <div className="rounded-xl bg-amber-500/8 dark:bg-amber-500/10 border border-amber-500/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 mb-1">
                    First 3-Second Hook
                  </div>
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 leading-relaxed">
                    {workingIdea.hookPreview}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('hook', workingIdea.hookPreview, 'Opening hook')}
                  className="min-h-[38px] px-3 rounded-lg bg-white dark:bg-[#121216] border border-amber-500/30 text-xs font-medium text-zinc-800 dark:text-zinc-200 inline-flex items-center justify-center gap-1.5 shrink-0 hover:border-amber-500/60 transition-colors"
                >
                  {copiedKey === 'hook' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy hook
                    </>
                  )}
                </button>
              </div>

              {/* Filming Checklist Progress Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                      Filming Checklist Mode
                    </span>
                    <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-medium">
                      {doneCount}/{workingIdea.shots.length} shots complete ({progressPct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
                {doneCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onResetChecklist(workingIdea.id)}
                    className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 inline-flex items-center gap-1.5 self-start sm:self-end"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset checks
                  </button>
                )}
              </div>

              {/* Shot-by-Shot Storyboard List */}
              <div className="divide-y divide-zinc-200 dark:divide-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden bg-white dark:bg-[#121216]">
                {workingIdea.shots.map((shot, idx) => {
                  const isDone = completedShotIds.includes(shot.id);
                  const isSelected = selectedShotId === shot.id;
                  return (
                    <div
                      key={shot.id}
                      id={`shot-${shot.id}`}
                      onClick={() => setSelectedShotId(shot.id)}
                      className={`p-4 md:p-5 transition-colors ${
                        isDone
                          ? 'bg-emerald-500/[0.04]'
                          : isSelected
                            ? 'bg-zinc-50/70 dark:bg-zinc-900/40'
                            : ''
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleShot(workingIdea.id, shot.id);
                          }}
                          aria-label={
                            isDone ? `Mark ${shot.beat} incomplete` : `Mark ${shot.beat} filmed`
                          }
                          className={`mt-0.5 min-w-[40px] min-h-[40px] -ml-1.5 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                            isDone
                              ? 'text-emerald-500 hover:bg-emerald-500/10'
                              : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                          }`}
                        >
                          {isDone ? (
                            <CheckSquare className="w-5 h-5" />
                          ) : (
                            <Square className="w-5 h-5" />
                          )}
                        </button>

                        <div className="flex-1 min-w-0 space-y-2.5">
                          <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1">
                            <span className="font-mono text-xs font-medium tabular-nums text-violet-600 dark:text-violet-400">
                              {shot.timeRange}
                            </span>
                            <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700">
                              ·
                            </span>
                            <span
                              className={`text-sm font-bold ${
                                isDone
                                  ? 'line-through text-zinc-400 dark:text-zinc-500'
                                  : 'text-zinc-900 dark:text-zinc-100'
                              }`}
                            >
                              {idx + 1}. {shot.beat}
                            </span>
                            <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                              ({shot.durationSec}s)
                            </span>
                          </div>

                          <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">
                            {shot.visualAction}
                          </p>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-xs pt-1">
                            <div>
                              <span className="text-zinc-400 dark:text-zinc-500">Camera: </span>
                              <span className="text-zinc-700 dark:text-zinc-300">
                                {shot.cameraAngle}
                              </span>
                            </div>
                            <div>
                              <span className="text-zinc-400 dark:text-zinc-500">Lighting: </span>
                              <span className="text-zinc-700 dark:text-zinc-300">
                                {shot.lightingTip}
                              </span>
                            </div>
                            <div>
                              <span className="text-zinc-400 dark:text-zinc-500">
                                Text overlay:{' '}
                              </span>
                              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                                “{shot.onScreenText}”
                              </span>
                            </div>
                            <div>
                              <span className="text-zinc-400 dark:text-zinc-500">Audio / VO: </span>
                              <span className="text-zinc-700 dark:text-zinc-300">
                                {shot.voiceoverLine}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'assets' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Full Shooting Script */}
              <div className="rounded-2xl bg-zinc-50 dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    Full Script & Voiceover
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleCopy('script', workingIdea.fullScript, 'Script')}
                    className="min-h-[36px] px-3 rounded-lg bg-white dark:bg-[#1A1A20] border border-zinc-200 dark:border-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 hover:border-violet-500/50 transition-colors"
                  >
                    {copiedKey === 'script' ? (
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
                <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-line">
                  {workingIdea.fullScript}
                </p>
              </div>

              {/* On-Screen Overlays */}
              <div className="rounded-2xl bg-zinc-50 dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    On-Screen Text Overlay Cues
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleCopy('overlays', overlayCueText, 'Text overlays')}
                    className="min-h-[36px] px-3 rounded-lg bg-white dark:bg-[#1A1A20] border border-zinc-200 dark:border-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 hover:border-violet-500/50 transition-colors"
                  >
                    {copiedKey === 'overlays' ? (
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
                <pre className="font-mono text-xs leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap tabular-nums">
                  {overlayCueText}
                </pre>
              </div>

              {/* Caption + Hashtags */}
              <div className="rounded-2xl bg-zinc-50 dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    Caption & Hashtags
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleCopy('caption', captionFullText, 'Caption & hashtags')}
                    className="min-h-[36px] px-3 rounded-lg bg-white dark:bg-[#1A1A20] border border-zinc-200 dark:border-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 hover:border-violet-500/50 transition-colors"
                  >
                    {copiedKey === 'caption' ? (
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
                <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {workingIdea.caption}
                </p>
                <p className="font-mono text-xs text-violet-600 dark:text-violet-400">
                  {workingIdea.hashtags.join(' ')}
                </p>
              </div>

              {/* Audio Style / BPM Cue */}
              <div className="rounded-2xl bg-zinc-50 dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                    <Music2 className="w-4 h-4 text-rose-500" />
                    Suggested Audio & BPM Cue
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        'audio',
                        `${workingIdea.audioVibe} — ${workingIdea.bpmCue}`,
                        'Audio cue',
                      )
                    }
                    className="min-h-[36px] px-3 rounded-lg bg-white dark:bg-[#1A1A20] border border-zinc-200 dark:border-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 hover:border-violet-500/50 transition-colors"
                  >
                    {copiedKey === 'audio' ? (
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
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {workingIdea.audioVibe}
                </p>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">{workingIdea.bpmCue}</p>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                  Best for: {workingIdea.platforms.join(' · ')}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'adapt' && (
            <div className="max-w-2xl space-y-5">
              <div>
                <h3 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-100 mb-1">
                  Adapt This Template to Your Topic
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Keep this template’s proven {workingIdea.durationLabel} pacing while rewriting
                  every hook, on-screen cue, lighting note, and voiceover line for your own niche,
                  product, or creative twist.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="adapt-topic-input"
                    className="font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    Your topic, product, or twist
                  </label>
                  <span className="font-mono tabular-nums text-zinc-400">
                    {customTopic.length}/{MAX_REMIX_LENGTH}
                  </span>
                </div>
                <textarea
                  id="adapt-topic-input"
                  rows={4}
                  maxLength={MAX_REMIX_LENGTH}
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  placeholder="Example: Launching a handmade ceramic matcha bowl for busy college students who want calmer mornings..."
                  className="w-full rounded-xl bg-zinc-50 dark:bg-[#121216] border border-zinc-200 dark:border-zinc-700 p-3.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 resize-y"
                />
              </div>

              {adaptError && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-3">
                  <div className="flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{adaptError.message}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleOfflineAdapt}
                    className="min-h-[38px] px-4 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-500 transition-colors"
                  >
                    Adapt Using Offline Template Mode
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={isAdapting || cooldown > 0 || customTopic.trim().length < 3}
                  onClick={handleAdaptAI}
                  className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-violet-600 to-rose-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  <Wand2 className="w-4 h-4" />
                  {isAdapting
                    ? 'Adapting with Gemini…'
                    : cooldown > 0
                      ? `Adapt Template (${cooldown}s)`
                      : 'Adapt Template'}
                </button>
                <button
                  type="button"
                  disabled={customTopic.trim().length < 3}
                  onClick={handleOfflineAdapt}
                  className="min-h-[44px] px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors"
                >
                  Offline Sample Adapt
                </button>
                {isAdaptedDraft && (
                  <button
                    type="button"
                    onClick={() => {
                      setWorkingIdea(idea);
                      setSelectedShotId(idea.shots[0]?.id ?? null);
                      onNotify('Reverted to original template', 'info');
                    }}
                    className="min-h-[44px] px-3 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                  >
                    Revert original
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Studio Footer */}
        <div className="px-5 md:px-7 py-3.5 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0E0E12] flex items-center justify-between gap-3">
          <div className="flex sm:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => handleExport('txt')}
              className="min-h-[42px] px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300 inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              .txt
            </button>
          </div>
          <div className="hidden sm:block text-xs text-zinc-500 dark:text-zinc-400">
            {isAdaptedDraft
              ? 'Viewing adapted draft — save to add it to your creator board.'
              : 'Check shots as you film — progress saves automatically in your browser.'}
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={() => handleCopy('footer-script', workingIdea.fullScript, 'Script')}
              className="min-h-[42px] px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Script
            </button>
            {isAdaptedDraft ? (
              <button
                type="button"
                onClick={() => onSaveAdapted(workingIdea)}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <BookmarkCheck className="w-4 h-4" />
                Save Adapted Draft
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onToggleSave(workingIdea)}
                className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  isSaved
                    ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/30'
                    : 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90'
                }`}
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="w-4 h-4" />
                    Saved
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" />
                    Save Template
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
