import React from 'react';
import { APP_VERSION } from '../data/catalog';

interface AppLogoProps {
  compact?: boolean;
}

export const AppLogo: React.FC<AppLogoProps> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-2.5 min-w-0 shrink-0 select-none">
      <div className="w-10 h-10 rounded-[10px] overflow-hidden border-2 border-[#B9B28E] shadow-[0_2px_0_#ABA37D] bg-[#FAF8F0] shrink-0 flex items-center justify-center">
        <img
          src="/icon.svg"
          alt="Mosaico Studio"
          className="w-full h-full object-cover"
        />
      </div>
      <div className="flex items-baseline gap-2 min-w-0">
        <span
          className={`font-extrabold tracking-tight text-[#4A4634] whitespace-nowrap ${
            compact ? 'text-base' : 'text-lg'
          }`}
        >
          Mosaico Studio
        </span>
        <span className="font-mono-num text-xs font-bold text-[#6C664C] whitespace-nowrap">
          v{APP_VERSION}
        </span>
      </div>
    </div>
  );
};
