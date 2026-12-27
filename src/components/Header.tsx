import React from 'react';
import type { ViewId } from '../types';

interface HeaderProps {
  activeView: ViewId;
  currentCity: string;
  isSignedIn: boolean;
  userName: string;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigate: (view: ViewId) => void;
  onOpenLocation: () => void;
  onOpenAi: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: ViewId; label: string }[] = [
  { id: 'movies', label: 'Movies' },
  { id: 'theatres', label: 'Theatres' },
  { id: 'food-counter', label: 'Food Counter' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'pass', label: 'My Passes' },
  { id: 'rewards', label: 'Rewards' },
];

export const Header: React.FC<HeaderProps> = ({
  activeView,
  currentCity,
  isSignedIn,
  userName,
  theme,
  onToggleTheme,
  onNavigate,
  onOpenLocation,
  onOpenAi,
  onSignOut,
}) => {
  const firstName = userName.split(' ')[0] || 'Account';
  return (
    <header className="sticky top-0 z-30 bg-midnight-black/95 backdrop-blur border-b border-dark-outline-variant">
      <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-wrap">
          <button
            type="button"
            onClick={() => onNavigate('movies')}
            className="flex items-center gap-2 shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-metallic-gold rounded cursor-pointer"
          >
            <span className="w-9 h-9 rounded bg-cinema-red flex items-center justify-center text-on-cinema-red">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                theaters
              </span>
            </span>
            <div className="flex flex-col">
              <span className="font-headline text-title-lg text-dark-on-surface tracking-widest leading-none">
                FULL HOUSE
              </span>
              <span className="font-label text-[11px] text-metallic-gold tracking-wider mt-0.5">
                YOUR CINEMA. YOUR EXPERIENCE.
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenLocation}
            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-dark-surface-container-high border border-metallic-gold text-metallic-gold hover:bg-dark-surface-container-highest transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              my_location
            </span>
            <span className="font-label text-label-lg whitespace-nowrap">{currentCity}</span>
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              expand_more
            </span>
          </button>
        </div>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-5">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`font-label text-label-lg py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                  isActive
                    ? 'text-metallic-gold border-metallic-gold'
                    : 'text-dark-on-surface-variant border-transparent hover:text-dark-on-surface'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded bg-dark-surface-container-high text-dark-on-surface border border-dark-outline-variant hover:border-metallic-gold transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-metallic-gold text-title-md" aria-hidden="true">
              {theme === 'dark' ? 'light_mode' : 'dark_mode'}
            </span>
            <span className="font-label text-label-sm hidden xl:inline">
              {theme === 'dark' ? 'Light' : 'Dark'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenAi}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded bg-dark-surface-container-high text-dark-on-surface border border-dark-outline-variant hover:border-metallic-gold transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-metallic-gold text-title-lg" aria-hidden="true">
              auto_awesome
            </span>
            <span className="font-label text-label-lg hidden sm:inline">Cinema AI</span>
          </button>

          {isSignedIn ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('signin')}
                title="Switch role or account"
                className="shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded border border-metallic-gold bg-dark-surface-container-low text-metallic-gold hover:bg-dark-surface-container-high transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  person
                </span>
                <span className="font-label text-label-lg">{firstName}</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded border border-dark-outline-variant text-dark-on-surface-variant hover:border-cinema-red hover:text-cinema-red transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  logout
                </span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('signin')}
              className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-cinema-red text-on-cinema-red hover:bg-light-primary transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                login
              </span>
              <span className="font-label text-label-lg">Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden border-t border-dark-outline-variant/60 px-4 py-2 flex items-center justify-around gap-2 overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`font-label text-label-sm py-1 px-2 whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                isActive
                  ? 'text-metallic-gold border-metallic-gold'
                  : 'text-dark-on-surface-variant border-transparent'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
