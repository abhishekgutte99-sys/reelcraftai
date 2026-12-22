import { useState } from 'react';
import { Moon, ShieldCheck, Sun, Trash2, X } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  theme: 'dark' | 'light';
  savedCount: number;
  onClose: () => void;
  onToggleTheme: () => void;
  onClearAllData: () => void;
}

export function SettingsModal({
  isOpen,
  theme,
  savedCount,
  onClose,
  onToggleTheme,
  onClearAllData,
}: SettingsModalProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Studio settings"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#121216] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-zinc-900 dark:text-zinc-100">
            Settings & Privacy
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Appearance */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Appearance
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Switch between obsidian dark mode and crisp daylight mode.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="min-h-[40px] px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#09090B] text-xs font-medium text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-2 hover:border-zinc-400 dark:hover:border-zinc-500 transition-colors whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  Light Mode
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-violet-500" />
                  Dark Mode
                </>
              )}
            </button>
          </div>

          {/* Local privacy note */}
          <div className="pt-5 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              Local-First Privacy
            </div>
            <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Your saved templates ({savedCount}) and filming checklists are stored privately inside
              your browser’s localStorage. Gemini prompts are processed securely on the server with
              API keys kept off the client bundle.
            </p>
          </div>

          {/* Clear Data */}
          <div className="pt-5 border-t border-zinc-100 dark:border-zinc-800/80">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="w-full min-h-[42px] px-4 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/60 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Clear All Local Data
              </button>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                  This removes all saved templates and filming progress from this browser.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="flex-1 min-h-[40px] px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setConfirmClear(false);
                      onClose();
                    }}
                    className="flex-1 min-h-[40px] px-3 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-500 transition-colors"
                  >
                    Yes, Clear Everything
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
