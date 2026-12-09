interface SportsLoaderProps {
  label?: string;
  subtext?: string;
  fullScreen?: boolean;
}

export default function SportsLoader({
  label,
  subtext,
  fullScreen = false,
}: SportsLoaderProps) {
  const content = (
    <div className="flex flex-col items-center justify-center p-6 select-none">
      <div className="px-5 py-4 rounded-2xl bg-gradient-to-br from-[#0f172b] to-[#0a101d] border border-slate-800 shadow-lg flex flex-col items-center gap-3.5">
        <img
          src="/logo-sm.png"
          alt="BIG X SPORTS 360"
          width={149}
          height={48}
          className="h-10 sm:h-11 w-auto object-contain animate-pulse"
        />
        <div className="w-32 h-1 rounded-full bg-white/10 overflow-hidden">
          <div className="w-1/2 h-full rounded-full bg-gradient-to-r from-red-600 via-red-400 to-red-600 animate-pulse" />
        </div>
      </div>

      {(label || subtext) && (
        <div className="text-center mt-3">
          {label && (
            <p className="text-slate-800 font-bold text-xs sm:text-sm tracking-tight">
              {label}
            </p>
          )}
          {subtext && (
            <p className="text-slate-400 text-[11px] font-medium mt-0.5">
              {subtext}
            </p>
          )}
        </div>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0b1120]/95 backdrop-blur-xs flex items-center justify-center">
        {content}
      </div>
    );
  }

  return (
    <div className="w-full py-16 sm:py-24 flex items-center justify-center">
      {content}
    </div>
  );
}
