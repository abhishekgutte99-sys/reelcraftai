import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, Sparkles, X } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Navbar } from './components/Navbar.tsx';
import { FilterBar } from './components/FilterBar.tsx';
import { ReelCard } from './components/ReelCard.tsx';
import { TemplateStudioModal } from './components/TemplateStudioModal.tsx';
import { AIGeneratorPanel } from './components/AIGeneratorPanel.tsx';
import { SavedLibrary } from './components/SavedLibrary.tsx';
import { SettingsModal } from './components/SettingsModal.tsx';
import { ToastContainer } from './components/Toast.tsx';
import { QUICK_FILTER_NICHES, STARTER_TEMPLATES } from './data/starterTemplates.ts';
import { useLocalStorage } from './hooks/useLocalStorage.ts';
import {
  AppView,
  FilterState,
  NicheCategory,
  ReelIdea,
  ToastMessage,
} from './types/reel.ts';
import { MAX_PROMPT_LENGTH } from '../shared/reelSchema.ts';

const DEFAULT_FILTERS: FilterState = {
  search: '',
  niche: 'All',
  duration: 'all',
  difficulty: 'all',
  audioVibe: 'all',
  platform: 'all',
  sort: 'featured',
};

const DIFFICULTY_RANK = { Beginner: 1, Intermediate: 2, Pro: 3 } as const;

function ReelCraftApp() {
  const [activeView, setActiveView] = useState<AppView>('explore');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return window.localStorage.getItem('reelcraft_theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [savedIdeas, setSavedIdeas] = useLocalStorage<ReelIdea[]>('reelcraft_saved_ideas', []);
  const [checklists, setChecklists] = useLocalStorage<Record<string, string[]>>(
    'reelcraft_checklists',
    {},
  );

  const [studioIdea, setStudioIdea] = useState<ReelIdea | null>(null);
  const [studioInitialTab, setStudioInitialTab] = useState<'storyboard' | 'assets' | 'adapt'>(
    'storyboard',
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('reelcraft_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const notify = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const savedIds = useMemo(() => new Set(savedIdeas.map((i) => i.id)), [savedIdeas]);

  const filteredTemplates = useMemo(() => {
    const q = filters.search.trim().toLowerCase();

    const list = STARTER_TEMPLATES.filter((item) => {
      if (filters.niche === 'Trending' && !item.isTrending) return false;
      if (
        filters.niche !== 'All' &&
        filters.niche !== 'Trending' &&
        item.niche !== filters.niche
      ) {
        return false;
      }
      if (filters.duration !== 'all' && item.durationBucket !== filters.duration) return false;
      if (filters.difficulty !== 'all' && item.difficulty !== filters.difficulty) return false;
      if (filters.audioVibe !== 'all' && item.audioVibe !== filters.audioVibe) return false;
      if (filters.platform !== 'all' && !item.platforms.includes(filters.platform)) return false;

      if (q) {
        const haystack = [
          item.title,
          item.niche,
          item.hookPreview,
          item.audioVibe,
          item.bpmCue,
          item.hashtags.join(' '),
          item.caption,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (filters.sort === 'shortest') {
      return [...list].sort((a, b) => a.durationSec - b.durationSec);
    }
    if (filters.sort === 'longest') {
      return [...list].sort((a, b) => b.durationSec - a.durationSec);
    }
    if (filters.sort === 'easiest') {
      return [...list].sort((a, b) => DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty]);
    }
    return [...list].sort((a, b) => Number(Boolean(b.isTrending)) - Number(Boolean(a.isTrending)));
  }, [filters]);

  function handleFilterChange(patch: Partial<FilterState>) {
    setFilters((prev) => ({ ...prev, ...patch }));
  }

  function handleResetFilters() {
    setFilters(DEFAULT_FILTERS);
  }

  function handleToggleSave(idea: ReelIdea) {
    setSavedIdeas((prev) => {
      if (prev.some((i) => i.id === idea.id)) {
        notify('Removed from Saved Templates', 'info');
        return prev.filter((i) => i.id !== idea.id);
      }
      notify('Saved to your creator board', 'success');
      return [{ ...idea, savedAt: new Date().toISOString() }, ...prev];
    });
  }

  function handleSaveNewIdea(idea: ReelIdea) {
    setSavedIdeas((prev) => {
      if (prev.some((i) => i.id === idea.id)) {
        notify('Already in your Saved Templates', 'info');
        return prev;
      }
      notify('Saved template to your creator board', 'success');
      return [{ ...idea, savedAt: new Date().toISOString() }, ...prev];
    });
  }

  function handleDuplicateSaved(idea: ReelIdea) {
    const copy: ReelIdea = {
      ...idea,
      id: `copy-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${idea.title} (Copy)`,
      savedAt: new Date().toISOString(),
    };
    setSavedIdeas((prev) => [copy, ...prev]);
    notify('Duplicated template on your board', 'success');
  }

  function handleDeleteSaved(id: string) {
    setSavedIdeas((prev) => prev.filter((i) => i.id !== id));
    notify('Deleted template from board', 'info');
  }

  function handleToggleShot(templateId: string, shotId: string) {
    setChecklists((prev) => {
      const current = prev[templateId] ?? [];
      const next = current.includes(shotId)
        ? current.filter((id) => id !== shotId)
        : [...current, shotId];
      return { ...prev, [templateId]: next };
    });
  }

  function handleResetChecklist(templateId: string) {
    setChecklists((prev) => {
      const next = { ...prev };
      delete next[templateId];
      return next;
    });
    notify('Checklist reset', 'info');
  }

  function handleClearAllData() {
    setSavedIdeas([]);
    setChecklists({});
    try {
      window.localStorage.removeItem('reelcraft_saved_ideas');
      window.localStorage.removeItem('reelcraft_checklists');
    } catch {
      // ignore
    }
    notify('All local saved data cleared', 'info');
  }

  function openStudio(idea: ReelIdea, tab: 'storyboard' | 'assets' | 'adapt' = 'storyboard') {
    setStudioInitialTab(tab);
    setStudioIdea(idea);
  }

  function navigateTo(view: AppView) {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-900 dark:bg-[#09090B] dark:text-zinc-100 transition-colors duration-200">
      <Navbar
        activeView={activeView}
        onNavigate={navigateTo}
        savedCount={savedIdeas.length}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'explore' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12 pb-28 md:pb-16 space-y-8">
            {/* Hero Section */}
            <section className="max-w-4xl mx-auto text-center space-y-6 pt-2 md:pt-6">
              <div className="space-y-3">
                <h1 className="font-display text-[clamp(2rem,4.4vw,3.4rem)] font-extrabold tracking-tight leading-[1.1] text-zinc-900 dark:text-zinc-100 text-balance">
                  Turn raw ideas into shoot-ready short-form templates.
                </h1>
                <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto leading-relaxed">
                  Explore curated hooks, timestamped shot lists, and customizable filming guides
                  built for Instagram Reels, YouTube Shorts, and TikTok.
                </p>
              </div>

              {/* Search Bar + Prominent Generate CTA */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 max-w-2xl mx-auto">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    maxLength={MAX_PROMPT_LENGTH}
                    value={filters.search}
                    onChange={(e) => handleFilterChange({ search: e.target.value })}
                    placeholder="Search reel ideas, niches, or moods..."
                    aria-label="Search reel ideas, niches, or moods"
                    className="w-full min-h-[48px] pl-10 pr-10 rounded-xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 transition-colors"
                  />
                  {filters.search && (
                    <button
                      type="button"
                      onClick={() => handleFilterChange({ search: '' })}
                      aria-label="Clear search"
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 absolute right-2 top-1/2 -translate-y-1/2"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => navigateTo('generate')}
                  className="min-h-[48px] px-5 rounded-xl bg-gradient-to-r from-violet-600 to-rose-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 shadow-lg shadow-violet-600/15"
                >
                  <Sparkles className="w-4 h-4" />
                  Generate Custom Idea with AI
                </button>
              </div>

              {/* Quick-Filter Niche Buttons */}
              <div
                className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:justify-center"
                role="group"
                aria-label="Filter ideas by niche"
              >
                {(['All', ...QUICK_FILTER_NICHES] as Array<'All' | NicheCategory>).map((niche) => {
                  const active = filters.niche === niche;
                  return (
                    <button
                      key={niche}
                      type="button"
                      onClick={() => handleFilterChange({ niche })}
                      className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                          : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121216] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-zinc-400 dark:hover:border-zinc-600'
                      }`}
                    >
                      {niche}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Filter & Sort Bar */}
            <FilterBar
              filters={filters}
              resultCount={filteredTemplates.length}
              totalCount={STARTER_TEMPLATES.length}
              onChange={handleFilterChange}
              onReset={handleResetFilters}
            />

            {/* Responsive Idea Grid */}
            {filteredTemplates.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white/60 dark:bg-[#121216]/60 p-12 text-center space-y-4">
                <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-100">
                  No starter templates match these filters
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
                  Try widening one filter, or generate a brand-new shooting guide tailored to your
                  exact niche in AI Studio.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="min-h-[42px] px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    Reset Filters
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('generate')}
                    className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-violet-600 to-rose-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Generate with AI
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTemplates.map((idea) => {
                  const checkedCount = (checklists[idea.id] ?? []).filter((sid) =>
                    idea.shots.some((s) => s.id === sid),
                  ).length;
                  return (
                    <ReelCard
                      key={idea.id}
                      idea={idea}
                      isSaved={savedIds.has(idea.id)}
                      checkedCount={checkedCount}
                      onPreview={(item) => openStudio(item, 'storyboard')}
                      onToggleSave={handleToggleSave}
                      onRemix={(item) => openStudio(item, 'adapt')}
                    />
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeView === 'generate' && (
          <AIGeneratorPanel
            onSaveIdea={handleSaveNewIdea}
            onOpenInStudio={(idea) => openStudio(idea, 'storyboard')}
            onNotify={notify}
          />
        )}

        {activeView === 'saved' && (
          <SavedLibrary
            savedIdeas={savedIdeas}
            checklists={checklists}
            onPreview={(item) => openStudio(item, 'storyboard')}
            onRemix={(item) => openStudio(item, 'adapt')}
            onDuplicate={handleDuplicateSaved}
            onDelete={handleDeleteSaved}
            onExplore={() => navigateTo('explore')}
            onNotify={notify}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="hidden md:block border-t border-zinc-200/80 dark:border-zinc-800/80 py-6">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span>ReelCraft AI · Short-form template studio</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => navigateTo('generate')}
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              AI Studio
            </button>
            <button
              type="button"
              onClick={() => navigateTo('saved')}
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              Saved Board
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              Privacy & Data
            </button>
          </div>
        </div>
      </footer>

      {/* Interactive Template Studio Modal */}
      <TemplateStudioModal
        idea={studioIdea}
        initialTab={studioInitialTab}
        isSaved={studioIdea ? savedIds.has(studioIdea.id) : false}
        completedShotIds={studioIdea ? (checklists[studioIdea.id] ?? []) : []}
        onClose={() => setStudioIdea(null)}
        onToggleSave={handleToggleSave}
        onSaveAdapted={(adapted) => {
          handleSaveNewIdea(adapted);
          setStudioIdea(adapted);
        }}
        onToggleShot={handleToggleShot}
        onResetChecklist={handleResetChecklist}
        onNotify={notify}
      />

      {/* Minimal Settings & Privacy Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        theme={theme}
        savedCount={savedIdeas.length}
        onClose={() => setSettingsOpen(false)}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onClearAllData={handleClearAllData}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ReelCraftApp />
    </ErrorBoundary>
  );
}
