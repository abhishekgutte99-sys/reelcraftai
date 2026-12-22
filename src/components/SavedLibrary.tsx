import { Bookmark, Copy, Download, Play, Trash2, Wand2 } from 'lucide-react';
import { ReelIdea } from '../types/reel.ts';
import { downloadTextFile } from '../services/geminiService.ts';

interface SavedLibraryProps {
  savedIdeas: ReelIdea[];
  checklists: Record<string, string[]>;
  onPreview: (idea: ReelIdea) => void;
  onRemix: (idea: ReelIdea) => void;
  onDuplicate: (idea: ReelIdea) => void;
  onDelete: (id: string) => void;
  onExplore: () => void;
  onNotify: (text: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export function SavedLibrary({
  savedIdeas,
  checklists,
  onPreview,
  onRemix,
  onDuplicate,
  onDelete,
  onExplore,
  onNotify,
}: SavedLibraryProps) {
  function handleExportBoardJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      totalTemplates: savedIdeas.length,
      templates: savedIdeas.map((idea) => ({
        ...idea,
        completedShotIds: checklists[idea.id] ?? [],
      })),
    };
    downloadTextFile(
      'reelcraft-saved-board.json',
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8',
    );
    onNotify(`Exported ${savedIdeas.length} templates as JSON`, 'success');
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12 pb-28 md:pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">
            Saved Templates
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Bookmarked ideas, custom AI drafts, and filming progress saved privately in your
            browser.
          </p>
        </div>
        {savedIdeas.length > 0 && (
          <button
            type="button"
            onClick={handleExportBoardJson}
            className="min-h-[42px] px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#121216] text-xs font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center justify-center gap-2 hover:border-violet-500/50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            Export Board JSON
          </button>
        )}
      </div>

      {savedIdeas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/50 dark:bg-[#121216]/50 p-12 md:p-16 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-xl bg-violet-500/10 text-violet-500 flex items-center justify-center">
            <Bookmark className="w-5 h-5" />
          </div>
          <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-100">
            Your creator board is empty
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
            Bookmark starter ideas from Explore or save generated scripts from AI Studio to keep
            shot lists handy on shoot day.
          </p>
          <button
            type="button"
            onClick={onExplore}
            className="min-h-[44px] px-5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            Browse Starter Ideas
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {savedIdeas.map((idea) => {
            const done = (checklists[idea.id] ?? []).filter((sid) =>
              idea.shots.some((s) => s.id === sid),
            ).length;
            const total = idea.shots.length;
            const pct = Math.round((done / Math.max(total, 1)) * 100);

            return (
              <article
                key={idea.id}
                className="rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 p-5 flex flex-col gap-3.5"
              >
                <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="font-medium text-zinc-700 dark:text-zinc-300">{idea.niche}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{idea.durationLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{idea.difficulty}</span>
                  {idea.source === 'ai' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-violet-600 dark:text-violet-400 font-medium">AI</span>
                    </>
                  )}
                  {idea.source === 'offline-template' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-600 dark:text-amber-400 font-medium">
                        Offline draft
                      </span>
                    </>
                  )}
                </div>

                <h3 className="font-display text-[17px] font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
                  <button
                    type="button"
                    onClick={() => onPreview(idea)}
                    className="text-left hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
                  >
                    {idea.title}
                  </button>
                </h3>

                <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-2">
                  {idea.hookPreview}
                </p>

                {/* Checklist progress */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                    <span className="text-zinc-500 dark:text-zinc-400">Filming progress</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                      {done}/{total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-auto pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPreview(idea)}
                    className="min-h-[40px] flex-1 px-3 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemix(idea)}
                    aria-label={`Remix ${idea.title}`}
                    title="Remix with AI"
                    className="min-h-[40px] min-w-[40px] rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-violet-500/50 hover:text-violet-600 dark:hover:text-violet-400 inline-flex items-center justify-center transition-colors"
                  >
                    <Wand2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicate(idea)}
                    aria-label={`Duplicate ${idea.title}`}
                    title="Duplicate template"
                    className="min-h-[40px] min-w-[40px] rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-500 inline-flex items-center justify-center transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(idea.id)}
                    aria-label={`Delete ${idea.title}`}
                    title="Delete template"
                    className="min-h-[40px] min-w-[40px] rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:border-rose-500/50 hover:text-rose-500 inline-flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
