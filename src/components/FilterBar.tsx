import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { AudioVibe, DifficultyLevel, DurationBucket, FilterState, Platform } from '../types/reel.ts';

interface FilterBarProps {
  filters: FilterState;
  resultCount: number;
  totalCount: number;
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
}

export function FilterBar({
  filters,
  resultCount,
  totalCount,
  onChange,
  onReset,
}: FilterBarProps) {
  const hasActiveFilters =
    filters.duration !== 'all' ||
    filters.difficulty !== 'all' ||
    filters.audioVibe !== 'all' ||
    filters.platform !== 'all' ||
    filters.niche !== 'All' ||
    filters.search.trim().length > 0;

  return (
    <div className="rounded-xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 p-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Duration
            </span>
            <select
              value={filters.duration}
              onChange={(e) => onChange({ duration: e.target.value as DurationBucket | 'all' })}
              className="min-h-[40px] px-3 rounded-lg bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              <option value="all">Any length</option>
              <option value="under-15">Under 15s</option>
              <option value="15-30">15–30s</option>
              <option value="30-60">30–60s</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Difficulty
            </span>
            <select
              value={filters.difficulty}
              onChange={(e) => onChange({ difficulty: e.target.value as DifficultyLevel | 'all' })}
              className="min-h-[40px] px-3 rounded-lg bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              <option value="all">All skill levels</option>
              <option value="Beginner">Beginner (Phone Only)</option>
              <option value="Intermediate">Intermediate (CapCut/VN)</option>
              <option value="Pro">Pro (Keyframes)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Audio Vibe
            </span>
            <select
              value={filters.audioVibe}
              onChange={(e) => onChange({ audioVibe: e.target.value as AudioVibe | 'all' })}
              className="min-h-[40px] px-3 rounded-lg bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              <option value="all">Any audio style</option>
              <option value="Trending Beat">Trending Beat</option>
              <option value="Voiceover / Storytelling">Voiceover / Storytelling</option>
              <option value="Lo-Fi / Aesthetic">Lo-Fi / Aesthetic</option>
              <option value="Raw / ASMR">Raw / ASMR</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Platform
            </span>
            <select
              value={filters.platform}
              onChange={(e) => onChange({ platform: e.target.value as Platform | 'all' })}
              className="min-h-[40px] px-3 rounded-lg bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              <option value="all">All platforms</option>
              <option value="Instagram Reels">Instagram Reels</option>
              <option value="YouTube Shorts">YouTube Shorts</option>
              <option value="TikTok">TikTok</option>
            </select>
          </label>
        </div>

        <div className="flex items-end justify-between lg:justify-end gap-3 pt-2 lg:pt-0 border-t lg:border-t-0 border-zinc-100 dark:border-zinc-800/80">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
              <SlidersHorizontal className="w-3 h-3" />
              Sort
            </span>
            <select
              value={filters.sort}
              onChange={(e) => onChange({ sort: e.target.value as FilterState['sort'] })}
              className="min-h-[40px] px-3 rounded-lg bg-zinc-50 dark:bg-[#09090B] border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              <option value="featured">Featured order</option>
              <option value="shortest">Shortest first</option>
              <option value="longest">Longest first</option>
              <option value="easiest">Beginner first</option>
            </select>
          </label>

          <div className="flex flex-col items-end gap-1">
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
              {resultCount} of {totalCount} templates
            </span>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={onReset}
                className="min-h-[40px] px-3 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            ) : (
              <div className="min-h-[40px] flex items-center text-[11px] text-zinc-400 dark:text-zinc-500 whitespace-nowrap">
                All filters open
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
