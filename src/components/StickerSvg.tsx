import React from 'react';
import { STICKER_CATALOG } from '../data/catalog';

interface StickerSvgProps {
  stickerId: string;
  size?: number;
}

export const StickerSvg: React.FC<StickerSvgProps> = ({ stickerId, size = 48 }) => {
  const def = STICKER_CATALOG.find((s) => s.id === stickerId) || STICKER_CATALOG[0];

  return (
    <svg
      width={size}
      height={size}
      viewBox="-50 -50 100 100"
      className="block select-none pointer-events-none drop-shadow-[0_2px_4px_rgba(74,70,52,0.28)]"
      aria-label={def.label}
    >
      <circle cx="0" cy="0" r="44" fill={def.accent} stroke="#FFFFFF" strokeWidth="6" />
      {stickerId === 'heart' && (
        <path
          d="M0 24 C-38 2, -34 -30, 0 -10 C34 -30, 38 2, 0 24 Z"
          fill={def.color}
        />
      )}
      {stickerId === 'star' && (
        <polygon
          points="0,-28 8,-10 27,-9 12,4 17,24 0,13 -17,24 -12,4 -27,-9 -8,-10"
          fill={def.color}
        />
      )}
      {stickerId === 'sun' && (
        <g fill={def.color} stroke={def.color} strokeWidth="5" strokeLinecap="round">
          <circle cx="0" cy="0" r="14" stroke="none" />
          <line x1="0" y1="-28" x2="0" y2="-21" />
          <line x1="0" y1="21" x2="0" y2="28" />
          <line x1="-28" y1="0" x2="-21" y2="0" />
          <line x1="21" y1="0" x2="28" y2="0" />
          <line x1="-20" y1="-20" x2="-15" y2="-15" />
          <line x1="15" y1="15" x2="20" y2="20" />
          <line x1="20" y1="-20" x2="15" y2="-15" />
          <line x1="-15" y1="15" x2="-20" y2="20" />
        </g>
      )}
      {stickerId === 'flower' && (
        <g>
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <circle
              key={deg}
              cx={Math.cos((deg * Math.PI) / 180) * 14}
              cy={Math.sin((deg * Math.PI) / 180) * 14}
              r="11"
              fill={def.color}
            />
          ))}
          <circle cx="0" cy="0" r="9.5" fill="#FFE082" />
        </g>
      )}
      {stickerId === 'camera' && (
        <g>
          <rect x="-24" y="-15" width="48" height="32" rx="7" fill={def.color} />
          <rect x="-11" y="-23" width="22" height="10" rx="4" fill={def.color} />
          <circle cx="0" cy="1" r="10" fill="#FFFFFF" />
          <circle cx="0" cy="1" r="5.5" fill={def.color} />
        </g>
      )}
      {stickerId === 'crown' && (
        <polygon
          points="-24,17 -24,-12 -10,2 0,-20 10,2 24,-12 24,17"
          fill={def.color}
        />
      )}
      {stickerId === 'leaf' && (
        <g>
          <path
            d="M-20 20 Q-24 -22 20 -20 Q22 24 -20 20 Z"
            fill={def.color}
          />
          <line
            x1="-16"
            y1="16"
            x2="10"
            y2="-10"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
      )}
      {stickerId === 'smile' && (
        <g fill={def.color} stroke={def.color}>
          <circle cx="-10" cy="-6" r="3.8" stroke="none" />
          <circle cx="10" cy="-6" r="3.8" stroke="none" />
          <path
            d="M-15 5 Q0 22 15 5"
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>
      )}
      {!['heart', 'star', 'sun', 'flower', 'camera', 'crown', 'leaf', 'smile'].includes(
        stickerId
      ) && (
        <path
          d="M0 -26 Q5 -5 26 0 Q5 5 0 26 Q-5 5 -26 0 Q-5 -5 0 -26 Z"
          fill={def.color}
        />
      )}
    </svg>
  );
};
