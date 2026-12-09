import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

interface PageHeroHeaderProps {
  badge: string;
  title: string;
  accentWord?: string;
  subtitle: string;
  backTo?: string;
  backLabel?: string;
  onBack?: () => void;
  rightSlot?: ReactNode;
  bottomSlot?: ReactNode;
}

export default function PageHeroHeader({
  badge,
  title,
  accentWord,
  subtitle,
  backTo,
  backLabel = 'Back',
  onBack,
  rightSlot,
  bottomSlot,
}: PageHeroHeaderProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0a101d] via-[#111b2e] to-[#0b1220] border border-slate-800/90 text-white shadow-md">
      {/* Subtle Stadium Accent Glow */}
      <div
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-red-600/15 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative z-10 p-5 sm:p-6 md:p-7 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {(backTo || onBack) &&
                (backTo ? (
                  <Link
                    to={backTo}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-[11px] font-bold text-slate-200 transition"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    <span>{backLabel}</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-[11px] font-bold text-slate-200 transition cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    <span>{backLabel}</span>
                  </button>
                ))}

              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-[0.07em] bg-red-600/15 text-red-400 border border-red-500/25">
                {badge}
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              {title}{' '}
              {accentWord && <span className="text-red-500">{accentWord}</span>}
            </h1>
            <p className="text-xs sm:text-[13px] text-slate-300/90 max-w-2xl leading-relaxed">
              {subtitle}
            </p>
          </div>

          {rightSlot && <div className="shrink-0">{rightSlot}</div>}
        </div>

        {bottomSlot && (
          <div className="pt-3 border-t border-white/10">{bottomSlot}</div>
        )}
      </div>
    </div>
  );
}
