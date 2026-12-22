import { Bookmark, Compass, Moon, Settings, Sparkles, Sun } from 'lucide-react';
import { AppView } from '../types/reel.ts';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  savedCount: number;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

export function Navbar({
  activeView,
  onNavigate,
  savedCount,
  theme,
  onToggleTheme,
  onOpenSettings,
}: NavbarProps) {
  return (
    <>
      {/* Desktop & Mobile Top Header (52px–64px compact) */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-[#09090B]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="font-display text-lg font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-md"
          >
            ReelCraft{' '}
            <span className="bg-gradient-to-r from-violet-500 to-rose-500 bg-clip-text text-transparent">
              AI
            </span>
          </button>

          {/* Zone 2: Clean Typography Nav Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium" aria-label="Primary navigation">
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded ${
                activeView === 'explore'
                  ? 'text-zinc-900 dark:text-zinc-100'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              Explore
              {activeView === 'explore' && (
                <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-gradient-to-r from-violet-500 to-rose-500" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('generate')}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded ${
                activeView === 'generate'
                  ? 'text-zinc-900 dark:text-zinc-100'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              AI Studio
              {activeView === 'generate' && (
                <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-gradient-to-r from-violet-500 to-rose-500" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('saved')}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded tabular-nums ${
                activeView === 'saved'
                  ? 'text-zinc-900 dark:text-zinc-100'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              Saved{savedCount > 0 ? ` (${savedCount})` : ''}
              {activeView === 'saved' && (
                <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-gradient-to-r from-violet-500 to-rose-500" />
              )}
            </button>
          </nav>

          {/* Zone 3: Primary Action + Compact Theme/Settings */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open studio settings"
              title="Settings & Privacy"
              className="w-10 h-10 rounded-lg flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
            >
              <Settings className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('generate')}
              className="hidden sm:inline-flex items-center gap-2 ml-1 px-4 py-2 rounded-lg bg-gradient-to-r from-violet-600 to-rose-500 text-white text-xs font-semibold hover:opacity-95 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#09090B]"
            >
              <Sparkles className="w-3.5 h-3.5" />
              New Idea
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar (58px compact, thumb-friendly) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-[#0C0C0F]/95 backdrop-blur-md"
      >
        <div className="grid grid-cols-3 h-[58px]">
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors min-h-[44px] ${
              activeView === 'explore'
                ? 'text-violet-600 dark:text-violet-400'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            <Compass className="w-5 h-5" />
            <span>Explore</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('generate')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors min-h-[44px] ${
              activeView === 'generate'
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            <Sparkles className="w-5 h-5" />
            <span>Generate</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('saved')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors min-h-[44px] tabular-nums ${
              activeView === 'saved'
                ? 'text-violet-600 dark:text-violet-400'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            <Bookmark className="w-5 h-5" />
            <span>Saved{savedCount > 0 ? ` (${savedCount})` : ''}</span>
          </button>
        </div>
      </nav>
    </>
  );
}
