import React, { useState, useEffect } from 'react';
import { Plus, LayoutGrid, List } from 'lucide-react';
import { cn } from '../../lib/utils';

export type AdminLayoutMode = 'grid' | 'list';

const LAYOUT_STORAGE_KEY = 'bigx_admin_layout_mode';

export function useAdminLayoutMode(): [AdminLayoutMode, (mode: AdminLayoutMode) => void] {
  const [mode, setMode] = useState<AdminLayoutMode>(() => {
    try {
      const saved = localStorage.getItem(LAYOUT_STORAGE_KEY);
      return saved === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  });

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LAYOUT_STORAGE_KEY && (e.newValue === 'grid' || e.newValue === 'list')) {
        setMode(e.newValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const updateMode = (next: AdminLayoutMode) => {
    setMode(next);
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, next);
    } catch {
      // ignore storage quota errors
    }
  };

  return [mode, updateMode];
}

interface AdminViewToggleProps {
  mode: AdminLayoutMode;
  onChange: (mode: AdminLayoutMode) => void;
}

export function AdminViewToggle({ mode, onChange }: AdminViewToggleProps) {
  return (
    <div
      className="inline-flex items-center bg-[#0b1120] border border-[#1b2538] rounded-md p-0.5"
      role="group"
      aria-label="Layout view switch"
    >
      <button
        type="button"
        onClick={() => onChange('grid')}
        className={cn(
          'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer',
          mode === 'grid'
            ? 'bg-[#dc2626] text-white'
            : 'text-slate-400 hover:text-white'
        )}
        title="Grid View"
      >
        <LayoutGrid className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Grid</span>
      </button>
      <button
        type="button"
        onClick={() => onChange('list')}
        className={cn(
          'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer',
          mode === 'list'
            ? 'bg-[#dc2626] text-white'
            : 'text-slate-400 hover:text-white'
        )}
        title="List View"
      >
        <List className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">List</span>
      </button>
    </div>
  );
}

export const ADMIN_CARD_CLASS =
  'bg-[#0b1120] border border-[#1b2538] rounded-lg shadow-[0_8px_24px_-12px_rgba(0,0,0,0.8)]';

export const ADMIN_INTERACTIVE_CARD_CLASS =
  'bg-[#0b1120] hover:bg-[#0f172a] border border-[#1b2538] hover:border-[#2e3f5e] rounded-lg transition-colors duration-150 shadow-[0_8px_20px_-12px_rgba(0,0,0,0.75)]';

export const ADMIN_INPUT_CLASS =
  'w-full px-3.5 py-2.5 bg-[#060913] border border-[#1e293b] rounded-md text-white text-sm placeholder-slate-500 focus:outline-none focus:border-[#dc2626] focus:ring-1 focus:ring-[#dc2626]/30 transition-colors';

export const ADMIN_MODAL_PANEL_CLASS =
  'bg-[#0b1120] border border-[#24324d] rounded-lg shadow-2xl';

export const ADMIN_PRIMARY_BTN_CLASS =
  'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-xs sm:text-sm font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed';

export const ADMIN_SECONDARY_BTN_CLASS =
  'inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium text-slate-300 hover:text-white bg-[#131d31] hover:bg-[#1a2740] border border-[#23304a] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed';

interface AdminPageHeroProps {
  description: string;
  count?: number;
  countLabel?: string;
  actionLabel?: string;
  onAction?: () => void;
  rightSlot?: React.ReactNode;
  eyebrow?: string;
  title?: string;
  activeCount?: number;
  icon?: React.ElementType;
}

export function AdminPageHero({
  description,
  count,
  countLabel = 'items',
  actionLabel,
  onAction,
  rightSlot,
}: AdminPageHeroProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#162033]">
      <p className="text-slate-400 text-xs sm:text-sm flex items-center flex-wrap gap-x-2 gap-y-1">
        {typeof count === 'number' && (
          <span className="inline-flex items-baseline gap-1 px-2 py-0.5 rounded bg-[#0b1120] border border-[#1b2538] text-white font-semibold text-xs">
            <span className="font-barlow text-sm font-bold tabular-nums">{count}</span>
            <span className="text-slate-400 font-medium">
              {count === 1 ? countLabel.replace(/s$/, '') : countLabel}
            </span>
          </span>
        )}
        <span>{description}</span>
      </p>

      {(actionLabel && onAction) || rightSlot ? (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {rightSlot}
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className={ADMIN_PRIMARY_BTN_CLASS}
            >
              <Plus className="h-4 w-4" />
              <span>{actionLabel}</span>
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}

interface AdminEmptyStageProps {
  icon: React.ElementType;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function AdminEmptyStage({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: AdminEmptyStageProps) {
  return (
    <div className={cn(ADMIN_CARD_CLASS, 'py-20 px-6 text-center')}>
      <div className="mx-auto max-w-sm flex flex-col items-center">
        <div className="w-12 h-12 rounded-lg bg-[#111a2e] border border-[#23304a] flex items-center justify-center text-[#f87171] mb-4">
          <Icon className="h-5 w-5" />
        </div>

        <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">{title}</h3>
        <p className="text-slate-400 text-xs sm:text-sm mt-1.5 leading-relaxed">
          {description}
        </p>

        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className={cn(ADMIN_PRIMARY_BTN_CLASS, 'mt-6 px-5')}
          >
            <Plus className="h-4 w-4" />
            <span>{actionLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
}
