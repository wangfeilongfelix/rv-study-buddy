import React, { useState } from 'react';
import { getPokemonById } from '../../data/pokemon';

interface ArtworkProps {
  id: string;
  size?: number;
  className?: string;
  flip?: boolean;
  silhouette?: boolean;
  showShadow?: boolean;
}

// Glossy 3D-shaded Poké Ball SVG
export const PokeBallIcon: React.FC<{
  kind?: 'poke' | 'great' | 'master';
  size?: number;
  className?: string;
}> = ({ kind = 'poke', size = 40, className = '' }) => {
  const gradId = `pb-grad-${kind}`;
  const topStart = kind === 'master' ? '#a855f7' : kind === 'great' ? '#3b82f6' : '#f87171';
  const topEnd = kind === 'master' ? '#581c87' : kind === 'great' ? '#1d4ed8' : '#b91c1c';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={`drop-shadow-md ${className}`}>
      <defs>
        <radialGradient id={gradId} cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor={topStart} />
          <stop offset="100%" stopColor={topEnd} />
        </radialGradient>
        <radialGradient id="pb-white-3d" cx="38%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="75%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="46" fill="url(#pb-white-3d)" stroke="#1e293b" strokeWidth="5.5" />
      <path d="M4 50 A46 46 0 0 1 96 50 Z" fill={`url(#${gradId})`} stroke="#1e293b" strokeWidth="5.5" />
      {kind === 'great' && (
        <>
          <path d="M16 28 L34 38 L28 46 L10 36 Z" fill="#ef4444" />
          <path d="M84 28 L66 38 L72 46 L90 36 Z" fill="#ef4444" />
        </>
      )}
      {kind === 'master' && (
        <>
          <circle cx="23" cy="29" r="10" fill="#ec4899" />
          <circle cx="77" cy="29" r="10" fill="#ec4899" />
          <text x="50" y="34" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="900">M</text>
        </>
      )}
      <rect x="4" y="45" width="92" height="10" fill="#1e293b" />
      <circle cx="50" cy="50" r="15" fill="#ffffff" stroke="#1e293b" strokeWidth="5.5" />
      <circle cx="50" cy="50" r="7.5" fill="#e0f2fe" stroke="#64748b" strokeWidth="2.2" />
      <ellipse cx="32" cy="22" rx="11" ry="6" transform="rotate(-28 32 22)" fill="#ffffff" opacity="0.65" />
    </svg>
  );
};

// Lightweight 3D Pokémon HOME thumbnail (used in lists & HUD; live stages use Three.js WebGL Pokemon3DStage!)
export const PokemonArtwork: React.FC<ArtworkProps> = ({
  id,
  size = 96,
  className = '',
  flip = false,
  silhouette = false,
  showShadow = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const mon = getPokemonById(id);

  return (
    <div
      className="relative inline-flex flex-col items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      {!imgFailed ? (
        <img
          src={`./pokemon-3d/${mon.dexNumber}.png`}
          alt={mon.nameCn}
          width={size}
          height={size}
          draggable={false}
          onError={() => setImgFailed(true)}
          style={{
            width: size,
            height: size,
            transform: flip ? 'scaleX(-1)' : undefined,
          }}
          className={`object-contain transition-all duration-300 ${
            silhouette
              ? 'brightness-0 opacity-20'
              : 'drop-shadow-[0_10px_12px_rgba(15,23,42,0.28)]'
          } ${className}`}
        />
      ) : (
        <div
          style={{ width: size, height: size }}
          className={`rounded-full bg-amber-100 border-4 border-amber-400 flex items-center justify-center text-3xl font-black ${
            silhouette ? 'brightness-0 opacity-20' : ''
          } ${className}`}
        >
          ⚡
        </div>
      )}

      {showShadow && (
        <div
          className="rounded-full bg-slate-900/20 blur-[3px] -mt-2 pointer-events-none"
          style={{ width: size * 0.62, height: Math.max(8, size * 0.11) }}
        />
      )}
    </div>
  );
};
