import { useState, useEffect } from 'react';

// ISO-2 country code mapping for international cricket teams
const COUNTRY_CODE_MAP: Record<string, string> = {
  // Top cricket nations
  india: 'in',
  ind: 'in',
  australia: 'au',
  aus: 'au',
  pakistan: 'pk',
  pak: 'pk',
  'new zealand': 'nz',
  nz: 'nz',
  england: 'gb-eng',
  eng: 'gb-eng',
  'south africa': 'za',
  sa: 'za',
  rsa: 'za',
  'sri lanka': 'lk',
  sl: 'lk',
  afghanistan: 'af',
  afg: 'af',
  bangladesh: 'bd',
  ban: 'bd',
  'west indies': 'wi',
  wi: 'wi',

  // Associate & Emerging cricket nations
  nepal: 'np',
  nep: 'np',
  namibia: 'na',
  nam: 'na',
  nab: 'na',
  netherlands: 'nl',
  ned: 'nl',
  scotland: 'gb-sct',
  sco: 'gb-sct',
  'united arab emirates': 'ae',
  uae: 'ae',
  canada: 'ca',
  can: 'ca',
  oman: 'om',
  oma: 'om',
  ireland: 'ie',
  ire: 'ie',
  zimbabwe: 'zw',
  zim: 'zw',
  'united states': 'us',
  usa: 'us',
  'united states of america': 'us',
  'papua new guinea': 'pg',
  png: 'pg',
  kenya: 'ke',
  uganda: 'ug',
  namib: 'na',
  italy: 'it',
  kuwait: 'kw',
  'hong kong': 'hk',
  singapore: 'sg',
  malaysia: 'my',
};

// Fallback high-res flags for entities that are not simple ISO codes (e.g. West Indies)
const SPECIAL_FLAG_MAP: Record<string, string> = {
  wi: 'https://gcdnimages.entitysport.com/assets/uploads/2023/05/West-Indies.png',
  'west indies': 'https://gcdnimages.entitysport.com/assets/uploads/2023/05/West-Indies.png',
};

export function getTeamFlagUrl(teamName?: string, shortName?: string, fallbackLogoUrl?: string): string {
  const normName = (teamName || '').trim().toLowerCase();
  const normShort = (shortName || '').trim().toLowerCase();

  // Check special map first
  if (SPECIAL_FLAG_MAP[normShort] || SPECIAL_FLAG_MAP[normName]) {
    return SPECIAL_FLAG_MAP[normShort] || SPECIAL_FLAG_MAP[normName];
  }

  // Check ISO country code
  const code =
    COUNTRY_CODE_MAP[normShort] ||
    COUNTRY_CODE_MAP[normName] ||
    COUNTRY_CODE_MAP[normShort.replace(/[- ](a|u19|women|w)$/i, '')] ||
    COUNTRY_CODE_MAP[normName.replace(/[- ](a|u19|women|w)$/i, '')];
  if (code && code !== 'wi') {
    return `https://flagcdn.com/w80/${code}.png`;
  }

  // Use provided API logo URL if it exists
  if (fallbackLogoUrl && fallbackLogoUrl.startsWith('http')) {
    return fallbackLogoUrl;
  }

  return '';
}

interface TeamFlagProps {
  teamName?: string;
  shortName?: string;
  logoUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  alt?: string;
}

/**
 * Strict Uniform-Size Team Flag Component
 * Every flag occupies the exact same bounding box so team rows align identically.
 * Uses object-contain so NO flag is cropped or cut off.
 * Zero borders applied.
 */
export default function TeamFlag({
  teamName,
  shortName,
  logoUrl,
  size = 'md',
  className = '',
  alt,
}: TeamFlagProps) {
  const initialUrl = getTeamFlagUrl(teamName, shortName, logoUrl);
  const [imgSrc, setImgSrc] = useState<string>(initialUrl);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const updated = getTeamFlagUrl(teamName, shortName, logoUrl);
    setImgSrc(updated);
    setHasError(false);
  }, [teamName, shortName, logoUrl]);

  const displayAlt = alt || teamName || shortName || 'Team Flag';
  const label = (shortName || teamName || '?').slice(0, 3).toUpperCase();

  const dims = {
    xs: { w: 24, h: 16, cls: 'w-6 h-4' },
    sm: { w: 28, h: 18, cls: 'w-7 h-4.5' },
    md: { w: 32, h: 22, cls: 'w-8 h-5.5' },
    lg: { w: 40, h: 28, cls: 'w-10 h-7' },
    xl: { w: 56, h: 38, cls: 'w-14 h-9.5' },
  }[size];
  const containerClasses = dims.cls;

  if (hasError || !imgSrc) {
    return (
      <div
        className={`inline-flex items-center justify-center font-bold tracking-wider rounded-[2px] bg-slate-800 text-slate-200 shrink-0 select-none text-[10px] ${containerClasses} ${className}`}
        title={displayAlt}
      >
        {label}
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center justify-center shrink-0 ${containerClasses} ${className}`}>
      <img
        src={imgSrc}
        alt={displayAlt}
        width={dims.w}
        height={dims.h}
        loading="lazy"
        decoding="async"
        onError={() => {
          if (logoUrl && imgSrc !== logoUrl) {
            setImgSrc(logoUrl);
          } else {
            setHasError(true);
          }
        }}
        className="max-w-full max-h-full w-auto h-auto object-contain rounded-[1px] select-none"
      />
    </div>
  );
}
