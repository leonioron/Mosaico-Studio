import React from 'react';
import { HardDriveDownload, Images, LayoutGrid, SlidersHorizontal } from 'lucide-react';
import type { AppTab } from '../types';
import { AppLogo } from './AppLogo';

interface NavigationProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
}

const NAV_ITEMS: {
  id: AppTab;
  label: string;
  color: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'mosaic', label: 'Mosaico', color: '#D96500', icon: LayoutGrid },
  { id: 'editor', label: 'Editor', color: '#1D78B8', icon: SlidersHorizontal },
  { id: 'gallery', label: 'Galeria', color: '#16805A', icon: Images },
  { id: 'backup', label: 'Backup', color: '#7C44B8', icon: HardDriveDownload },
];

export const TopHeader: React.FC<NavigationProps> = ({ activeTab, onChangeTab }) => {
  return (
    <header className="sticky top-0 z-40 w-full surface-bar border-b-2 pt-safe-top">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4 min-w-0">
        <AppLogo />

        {/* Desktop top navigation (4 tabs) */}
        <nav
          className="hidden md:flex items-center gap-2 shrink-0"
          aria-label="Navegação principal"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`min-h-[44px] px-4 rounded-[14px] flex items-center gap-2 font-bold text-sm transition-transform active:translate-y-[2px] whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'chip-active' : 'btn-cushion'
                }`}
              >
                <Icon
                  className="w-5 h-5 shrink-0"
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};

export const BottomNav: React.FC<NavigationProps> = ({ activeTab, onChangeTab }) => {
  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 surface-bar border-t-2 pb-safe-bottom"
      aria-label="Navegação inferior"
    >
      <div className="grid grid-cols-4 gap-1 px-2 py-1.5 max-w-lg mx-auto min-w-0">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[52px] min-w-[44px] rounded-[12px] flex flex-col items-center justify-center gap-0.5 transition-transform active:translate-y-[1px] cursor-pointer ${
                active ? 'chip-active' : 'text-[#6C664C]'
              }`}
            >
              <span
                className="w-7 h-7 rounded-[10px] flex items-center justify-center"
                style={{
                  color: active ? '#D96500' : item.color,
                  backgroundColor: active ? 'rgba(255,255,255,0.75)' : 'transparent',
                }}
              >
                <Icon className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-bold leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
