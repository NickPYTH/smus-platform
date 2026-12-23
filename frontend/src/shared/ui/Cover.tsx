import type { ReactNode } from 'react';
import type { CategorySlug } from '@/shared/api';

type Palette = { bg: string; a: string; b: string; c: string };

const palettes: Record<CategorySlug, Palette> = {
  science: { bg: '#6A4DF5', a: '#A896FF', b: '#D6F24B', c: '#3A21B8' },
  learning: { bg: '#0E7FD6', a: '#8FD0FF', b: '#FFD34E', c: '#07528F' },
  sport: { bg: '#0B8F5E', a: '#7BE3B6', b: '#FFF3C4', c: '#065A3B' },
  volunteer: { bg: '#E8622C', a: '#FFC09B', b: '#FFF0DC', c: '#A93A0D' },
  culture: { bg: '#C2318B', a: '#FF9FD5', b: '#FFD34E', c: '#7C1257' },
};

const art: Record<CategorySlug, (p: Palette) => ReactNode> = {
  // Орбиты
  science: (p) => (
    <>
      <circle cx="300" cy="90" r="150" fill={p.c} opacity=".45" />
      <g fill="none" stroke={p.a} strokeWidth="5">
        <ellipse cx="290" cy="112" rx="122" ry="42" transform="rotate(-24 290 112)" />
        <ellipse cx="290" cy="112" rx="122" ry="42" transform="rotate(36 290 112)" />
        <ellipse cx="290" cy="112" rx="122" ry="42" transform="rotate(96 290 112)" />
      </g>
      <circle cx="290" cy="112" r="25" fill={p.b} />
      <circle cx="178" cy="162" r="11" fill="#fff" />
      <circle cx="391" cy="184" r="8" fill={p.b} />
      <circle cx="277" cy="-8" r="9" fill="#fff" />
    </>
  ),
  // Стопка страниц
  learning: (p) => (
    <>
      <rect x="196" y="-30" width="230" height="300" rx="36" fill={p.c} opacity=".5" transform="rotate(14 310 110)" />
      <rect x="216" y="44" width="138" height="176" rx="18" fill={p.a} transform="rotate(-10 285 130)" />
      <rect x="236" y="36" width="138" height="176" rx="18" fill="#fff" transform="rotate(5 305 124)" />
      <g transform="rotate(5 305 124)">
        <rect x="258" y="64" width="62" height="12" rx="6" fill={p.bg} />
        <rect x="258" y="92" width="94" height="8" rx="4" fill={p.a} />
        <rect x="258" y="112" width="80" height="8" rx="4" fill={p.a} />
        <circle cx="332" cy="168" r="22" fill={p.b} />
      </g>
    </>
  ),
  // Беговые дорожки
  sport: (p) => (
    <>
      <g fill="none" strokeWidth="19">
        <path d="M130 250C150 60 270 20 440 30" stroke={p.c} />
        <path d="M165 250C186 96 290 60 440 66" stroke={p.a} />
        <path d="M201 250C222 130 312 98 440 102" stroke={p.c} />
        <path d="M237 250C258 164 334 136 440 138" stroke={p.a} opacity=".6" />
      </g>
      <circle cx="238" cy="98" r="30" fill={p.b} />
      <path d="M214 84c18 4 34 18 40 40M232 69c3 20-4 40-20 52" fill="none" stroke={p.bg} strokeWidth="4" />
    </>
  ),
  // Сердце в ладонях
  volunteer: (p) => (
    <>
      <circle cx="302" cy="120" r="132" fill={p.c} opacity=".38" />
      <path d="M302 172c-60-38-76-66-76-92 0-24 18-40 39-40 16 0 29 8 37 23 8-15 21-23 37-23 21 0 39 16 39 40 0 26-16 54-76 92Z" fill={p.b} />
      <path d="M302 172c-60-38-76-66-76-92 0-24 18-40 39-40 16 0 29 8 37 23v109Z" fill={p.a} />
      <path d="M186 158c28 46 66 62 116 62s88-16 116-62" fill="none" stroke="#fff" strokeWidth="15" strokeLinecap="round" />
    </>
  ),
  // Сцена и лучи
  culture: (p) => (
    <>
      <path d="M250 -20 130 250h150L276-20Z" fill={p.a} opacity=".34" />
      <path d="M320 -20 300 250h160L346-20Z" fill={p.b} opacity=".34" />
      <ellipse cx="300" cy="214" rx="150" ry="36" fill={p.c} />
      <circle cx="262" cy="136" r="44" fill={p.b} />
      <path d="M246 130v.1M278 130v.1" stroke={p.c} strokeWidth="9" strokeLinecap="round" />
      <path d="M244 148c9 13 27 13 36 0" fill="none" stroke={p.c} strokeWidth="6" strokeLinecap="round" />
      <circle cx="342" cy="150" r="44" fill="#fff" />
      <path d="M326 144v.1M358 144v.1" stroke={p.c} strokeWidth="9" strokeLinecap="round" />
      <path d="M324 170c9-13 27-13 36 0" fill="none" stroke={p.c} strokeWidth="6" strokeLinecap="round" />
    </>
  ),
};

type Props = {
  category: CategorySlug;
  image?: string | null;
  className?: string;
  children?: ReactNode;
};

/** Обложка события: загруженное фото или рисунок категории. */
export const Cover = ({ category, image, className = '', children }: Props) => {
  const palette = palettes[category] ?? palettes.science;
  return (
    <div className={`cover ${className}`} style={{ background: palette.bg }}>
      {image ? (
        <img src={image} alt="" loading="lazy" />
      ) : (
        <svg viewBox="0 0 420 220" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
          {(art[category] ?? art.science)(palette)}
        </svg>
      )}
      {children}
    </div>
  );
};
