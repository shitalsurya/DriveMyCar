import React from 'react';
import {BRAND_NAME, BRAND_TAGLINE} from '../config';
import {PWAInstallButton} from './PWAInstallButton';

interface HeaderProps {
  currentPath: '/' | '/admin';
  onNavigate: (path: '/' | '/admin') => void;
}

export const Header: React.FC<HeaderProps> = ({currentPath, onNavigate}) => {
  return (
    <header className="sticky top-0 z-40 h-14 border-b border-slate-800/90 bg-[#0A0F1C]/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-3 sm:px-6 lg:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-md"
        >
          <img
            src="/icon.svg"
            alt=""
            width={28}
            height={28}
            className="h-7 w-7 rounded-lg shrink-0"
          />
          <span className="font-display text-base font-extrabold tracking-tight text-white sm:text-lg">
            {BRAND_NAME}
          </span>
          <span className="hidden xl:inline text-xs font-medium text-slate-400">
            · {BRAND_TAGLINE}
          </span>
        </button>

        {/* Zone 2: Exact Prototype View Switcher ("Customer app" / "Dispatcher /admin") */}
        <nav
          aria-label="App view switcher"
          className="flex items-center rounded-xl border border-slate-800 bg-[#111827] p-1"
        >
          <button
            type="button"
            onClick={() => onNavigate('/')}
            aria-current={currentPath === '/' ? 'page' : undefined}
            className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:px-3.5 ${
              currentPath === '/'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Customer app
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/admin')}
            aria-current={currentPath === '/admin' ? 'page' : undefined}
            className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:px-3.5 ${
              currentPath === '/admin'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Dispatcher /admin
          </button>
        </nav>

        {/* Zone 3: Install Modal Action */}
        <div className="flex items-center shrink-0">
          <PWAInstallButton />
        </div>
      </div>
    </header>
  );
};
