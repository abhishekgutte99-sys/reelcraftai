import { useState } from 'react';
import { Bookmark, BookmarkCheck, Play, Wand2 } from 'lucide-react';
import { ReelIdea } from '../types/reel.ts';

interface ReelCardProps {
  idea: ReelIdea;
  isSaved: boolean;
  checkedCount?: number;
  onPreview: (idea: ReelIdea) => void;
  onToggleSave: (idea: ReelIdea) => void;
  onRemix: (idea: ReelIdea) => void;
}

const ACCENT_SURFACE: Record<ReelIdea['accentHue'], { bg: string; bar: string; label: string }> = {
  violet: {
    bg: 'from-violet-500/18 via-zinc-900/5 to-rose-500/10 dark:from-violet-600/22 dark:via-[#15151B] dark:to-rose-500/12',
    bar: 'bg-violet-500',
    label: 'text-violet-600 dark:text-violet-400',
  },
  rose: {
    bg: 'from-rose-500/16 via-zinc-900/5 to-amber-500/10 dark:from-rose-600/22 dark:via-[#15151B] dark:to-amber-500/10',
    bar: 'bg-rose-500',
    label: 'text-rose-600 dark:text-rose-400',
  },
  amber: {
    bg: 'from-amber-500/18 via-zinc-900/5 to-orange-500/10 dark:from-amber-500/20 dark:via-[#15151B] dark:to-rose-500/10',
    bar: 'bg-amber-500',
    label: 'text-amber-600 dark:text-amber-400',
  },
  emerald: {
    bg: 'from-emerald-500/16 via-zinc-900/5 to-sky-500/10 dark:from-emerald-500/20 dark:via-[#15151B] dark:to-zinc-900',
    bar: 'bg-emerald-500',
    label: 'text-emerald-600 dark:text-emerald-400',
  },
  sky: {
    bg: 'from-sky-500/16 via-zinc-900/5 to-violet-500/10 dark:from-sky-500/20 dark:via-[#15151B] dark:to-violet-500/12',
    bar: 'bg-sky-500',
    label: 'text-sky-600 dark:text-sky-400',
  },
  indigo: {
    bg: 'from-indigo-500/18 via-zinc-900/5 to-violet-500/10 dark:from-indigo-500/22 dark:via-[#15151B] dark:to-violet-500/12',
    bar: 'bg-indigo-500',
    label: 'text-indigo-600 dark:text-indigo-400',
  },
};

export function ReelCard({
  idea,
  isSaved,
  checkedCount = 0,
  onPreview,
  onToggleSave,
  onRemix,
}: ReelCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const accent = ACCENT_SURFACE[idea.accentHue] || ACCENT_SURFACE.violet;
  const totalShots = idea.shots.length;
  const difficultyColor =
    idea.difficulty === 'Beginner'
      ? 'text-emerald-600 dark:text-emerald-400'
      : idea.difficulty === 'Intermediate'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-rose-600 dark:text-rose-400';

  const showPhoto = Boolean(idea.thumbnailUrl && !imgFailed);

  return (
    <article className="group rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 dark:hover:border-zinc-700">
      {/* Visual Preview Header: Either Generated Photo or Bespoke Film-Timeline Storyboard */}
      <button
        type="button"
        onClick={() => onPreview(idea)}
        className="relative aspect-[4/3] w-full text-left overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-500"
      >
        {showPhoto ? (
          <>
            <img
              src={idea.thumbnailUrl}
              alt={idea.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-zinc-100 font-mono tabular-nums">
              <span>{idea.shots.length} beats</span>
              <span>{idea.durationLabel}</span>
            </div>
          </>
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${accent.bg} p-4 flex flex-col justify-between relative`}
          >
            {/* Subtle timeline ruler aesthetic */}
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
              <span>0:00</span>
              <span className="h-px flex-1 mx-3 bg-zinc-300/70 dark:bg-zinc-700/80" />
              <span>{idea.durationLabel}</span>
            </div>

            {/* Proportional Shot Sequence Blocks */}
            <div className="space-y-2.5 my-auto py-3">
              <div className="flex items-center gap-1 h-2 w-full">
                {idea.shots.map((shot, idx) => (
                  <div
                    key={shot.id}
                    style={{ flexGrow: Math.max(shot.durationSec, 2) }}
                    className={`h-full rounded-sm ${
                      idx === 0
                        ? accent.bar
                        : idx === idea.shots.length - 1
                          ? 'bg-zinc-400/50 dark:bg-zinc-600'
                          : 'bg-zinc-300 dark:bg-zinc-700/80'
                    }`}
                  />
                ))}
              </div>
              <p className="font-mono text-[11px] text-zinc-600 dark:text-zinc-300 line-clamp-2 leading-relaxed">
                {idea.shots[0]?.onScreenText}
              </p>
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
              <span>{totalShots} shot segments</span>
              <span className={`font-sans font-medium ${accent.label}`}>Storyboard</span>
            </div>
          </div>
        )}
      </button>

      {/* Card Body */}
      <div className="p-5 flex flex-col flex-1 gap-3">
        {/* Clean Unboxed Metadata Line (Zero-Pill Rule) */}
        <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="font-medium text-zinc-700 dark:text-zinc-300">{idea.niche}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{idea.durationLabel}</span>
          <span aria-hidden="true">·</span>
          <span className={`font-medium ${difficultyColor}`}>{idea.difficulty}</span>
          {idea.isTrending && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-rose-600 dark:text-rose-400 font-medium">Trending</span>
            </>
          )}
        </div>

        {/* Title */}
        <h3 className="font-display text-[17px] leading-snug font-bold text-zinc-900 dark:text-zinc-100 text-balance">
          <button
            type="button"
            onClick={() => onPreview(idea)}
            className="text-left hover:text-violet-600 dark:hover:text-violet-400 transition-colors focus-visible:outline-none focus-visible:underline"
          >
            {idea.title}
          </button>
        </h3>

        {/* Opening Hook Preview */}
        <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-2">
          <span className="font-medium text-amber-600 dark:text-amber-400">Hook: </span>
          {idea.hookPreview}
        </p>

        {/* Subtle filming checklist progress if started */}
        {checkedCount > 0 && (
          <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium tabular-nums">
            Filming checklist: {checkedCount}/{totalShots} shots done
          </div>
        )}

        {/* Action Footer */}
        <div className="mt-auto pt-4 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onPreview(idea)}
            className="min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Preview Template
          </button>

          <button
            type="button"
            onClick={() => onRemix(idea)}
            aria-label={`Remix ${idea.title} with AI`}
            title="Remix with AI"
            className="min-h-[40px] min-w-[40px] px-2.5 inline-flex items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-700/80 text-zinc-600 dark:text-zinc-300 hover:border-violet-500/50 hover:text-violet-600 dark:hover:text-violet-400 transition-colors shrink-0"
          >
            <Wand2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(idea)}
            aria-label={isSaved ? `Remove ${idea.title} from saved` : `Save ${idea.title}`}
            title={isSaved ? 'Saved' : 'Save template'}
            className={`min-h-[40px] min-w-[40px] px-2.5 inline-flex items-center justify-center rounded-lg border transition-colors shrink-0 ${
              isSaved
                ? 'border-violet-500/50 bg-violet-500/10 text-violet-600 dark:text-violet-400'
                : 'border-zinc-200 dark:border-zinc-700/80 text-zinc-600 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-zinc-600'
            }`}
          >
            {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </article>
  );
}
