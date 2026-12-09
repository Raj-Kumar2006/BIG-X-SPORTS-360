interface SportsLoaderProps {
  label?: string;
  subtext?: string;
  fullScreen?: boolean;
}

export default function SportsLoader({
  label = 'Loading Live Sports...',
  subtext = 'Fetching the latest scores & updates',
  fullScreen = false,
}: SportsLoaderProps) {
  const content = (
    <div className="flex flex-col items-center justify-center p-6 select-none animate-in fade-in duration-300">
      {/* Sleek Cricket Seam Spinning Ball / Pulse Ring */}
      <div className="relative w-14 h-14 sm:w-16 sm:h-16 mb-3.5 flex items-center justify-center">
        {/* Outer glowing pulsing ring */}
        <div className="absolute inset-0 rounded-full bg-red-600/15 animate-ping" />
        
        {/* Rotating gradient track */}
        <div className="absolute inset-0 rounded-full border-[2.5px] border-red-100 border-t-red-600 animate-spin" />
        
        {/* Center Cricket Ball Accent */}
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-red-600 to-red-800 shadow-md flex items-center justify-center relative overflow-hidden">
          {/* Seam line */}
          <div className="absolute inset-y-0 w-[2px] bg-white/70 rotate-45 transform" />
          <span className="text-white font-black text-xs sm:text-sm tracking-tighter z-10 drop-shadow-xs">360</span>
        </div>
      </div>

      {/* Brand title & label */}
      <div className="text-center">
        <p className="text-gray-900 font-extrabold text-sm sm:text-base tracking-tight">
          {label}
        </p>
        {subtext && (
          <p className="text-gray-400 text-xs font-medium mt-0.5">
            {subtext}
          </p>
        )}
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 bg-white/95 backdrop-blur-xs flex items-center justify-center">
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
