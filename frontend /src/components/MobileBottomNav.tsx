import React from 'react';
import { useBooking } from '../context/BookingContext';
import { useTheme } from '../context/ThemeContext';
import { Compass, Film, Sparkles, Ticket, User } from 'lucide-react';
import {
  MobileNavTabId,
  resolveActiveMobileTab,
  shouldShowMobileBottomNav,
} from '../utils/responsive';

export const MobileBottomNav: React.FC = () => {
  const {
    viewState,
    setViewState,
    selectedCategory,
    setSelectedCategory,
    myTickets,
  } = useBooking();
  const { theme } = useTheme();

  if (!shouldShowMobileBottomNav(viewState.type)) {
    return null;
  }

  const profileTab = viewState.type === 'profile' ? viewState.activeTab : undefined;
  const activeTab = resolveActiveMobileTab(viewState.type, selectedCategory, profileTab);

  const tabs: {
    id: MobileNavTabId;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    onSelect: () => void;
  }[] = [
    {
      id: 'discover',
      label: 'Discover',
      icon: <Compass className="w-[20px] h-[20px]" strokeWidth={activeTab === 'discover' ? 2.2 : 1.75} />,
      onSelect: () => {
        setSelectedCategory('all');
        setViewState({ type: 'home' });
      },
    },
    {
      id: 'movies',
      label: 'Movies',
      icon: <Film className="w-[20px] h-[20px]" strokeWidth={activeTab === 'movies' ? 2.2 : 1.75} />,
      onSelect: () => {
        setSelectedCategory('movies');
        setViewState({ type: 'home' });
      },
    },
    {
      id: 'live',
      label: 'Live',
      icon: <Sparkles className="w-[20px] h-[20px]" strokeWidth={activeTab === 'live' ? 2.2 : 1.75} />,
      onSelect: () => {
        setSelectedCategory('events');
        setViewState({ type: 'home' });
      },
    },
    {
      id: 'tickets',
      label: 'Tickets',
      icon: <Ticket className="w-[20px] h-[20px]" strokeWidth={activeTab === 'tickets' ? 2.2 : 1.75} />,
      badge: myTickets.length > 0 ? myTickets.length : undefined,
      onSelect: () => {
        setViewState({ type: 'profile', activeTab: 'tickets' });
      },
    },
    {
      id: 'profile',
      label: 'Profile',
      icon: <User className="w-[20px] h-[20px]" strokeWidth={activeTab === 'profile' ? 2.2 : 1.75} />,
      onSelect: () => {
        setViewState({ type: 'profile', activeTab: 'settings' });
      },
    },
  ];

  return (
    <nav
      id="mobile-bottom-nav"
      aria-label="Mobile primary navigation"
      className={`fixed bottom-0 left-0 right-0 z-40 md:hidden border-t pb-[env(safe-area-inset-bottom,0px)] transition-colors ${
        theme === 'dark'
          ? 'bg-[#0E0E10]/95 backdrop-blur-lg border-white/10 shadow-[0_-8px_24px_rgba(0,0,0,0.65)]'
          : 'bg-[#FAF8F5]/95 backdrop-blur-lg border-black/10 shadow-[0_-6px_20px_rgba(0,0,0,0.08)]'
      }`}
    >
      <div className="grid grid-cols-5 items-stretch h-[58px] max-w-lg mx-auto px-1">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={tab.onSelect}
              aria-label={tab.badge ? `${tab.label} (${tab.badge})` : tab.label}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] cursor-pointer transition-colors active:scale-[0.96] ${
                isActive
                  ? 'text-[var(--brand-orange)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {/* Subtle top active bar */}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-[2px] rounded-full bg-[var(--brand-orange)]"
                />
              )}

              <span className="relative flex items-center justify-center">
                {tab.icon}
                {tab.badge !== undefined && (
                  <span
                    className={`absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-mono font-semibold leading-none flex items-center justify-center tabular-nums ${
                      isActive
                        ? 'bg-[var(--brand-orange)] text-black'
                        : 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </span>

              <span
                className={`text-[10px] leading-tight tracking-[-0.005em] whitespace-nowrap ${
                  isActive ? 'font-semibold' : 'font-medium'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
