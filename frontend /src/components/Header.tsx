import React, { useState, useEffect } from 'react';
import { useBooking } from '../context/BookingContext';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  MapPin,
  Sun,
  Moon,
  Ticket,
  User,
  ChevronDown,
  Shield,
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    viewState,
    setViewState,
    setSelectedCategory,
    selectedCity,
    setIsLocationOpen,
    setIsSearchOpen,
    myTickets,
  } = useBooking();

  const { theme, toggleTheme } = useTheme();
  const { currentUser, isAdmin, openAuthModal } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isTransparentHeroHeader = !scrolled && viewState.type === 'home';

  const subtleControlClass = isTransparentHeroHeader
    ? 'text-zinc-200 hover:text-white hover:bg-white/10'
    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]';

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 pt-[env(safe-area-inset-top,0px)] ${
        !isTransparentHeroHeader
          ? theme === 'dark'
            ? 'bg-[#0A0A0B]/92 backdrop-blur-lg border-b border-white/[0.08] py-1.5 md:py-2'
            : 'bg-[#F7F5F2]/94 backdrop-blur-lg border-b border-black/[0.08] py-1.5 md:py-2'
          : 'bg-gradient-to-b from-black/80 via-black/40 to-transparent border-b border-transparent py-2 md:py-3'
      }`}
    >
      <div className="cine-container flex items-center justify-between gap-3">
        {/* Brand Logo — Clean, Prominent, Single-Line */}
        <button
          type="button"
          onClick={() => {
            setSelectedCategory('all');
            setViewState({ type: 'home' });
          }}
          className="flex items-center gap-2.5 group text-left cursor-pointer focus-visible:outline-none min-h-[40px] shrink-0"
          aria-label="CINESTHETIC Home"
        >
          <span className="w-7 h-7 md:w-8 md:h-8 rounded-button bg-[var(--brand-orange)] flex items-center justify-center font-semibold text-black text-sm md:text-base transition-transform duration-200 group-hover:scale-105 shrink-0">
            C
          </span>
          <span
            className={`font-display font-semibold tracking-[-0.02em] text-[15px] md:text-[17.5px] leading-none whitespace-nowrap ${
              isTransparentHeroHeader ? 'text-white' : 'text-[var(--text-primary)]'
            }`}
          >
            CINESTHETIC
          </span>
        </button>

        {/* Right Utility Actions — Calm, Restrained Hierarchy */}
        <div className="flex items-center gap-1 md:gap-1.5 shrink-0">
          {/* Search Trigger */}
          <button
            id="header-search-btn"
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className={`flex items-center justify-center md:justify-start gap-2 px-2 md:px-3 py-2 rounded-button text-[13px] transition-colors cursor-pointer min-h-[38px] min-w-[38px] md:min-h-[40px] shrink-0 ${subtleControlClass}`}
            aria-label="Search movies and events"
            title="Search (⌘K)"
          >
            <Search className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline font-normal whitespace-nowrap">
              Search
            </span>
          </button>

          {/* Location Selector Trigger */}
          <button
            id="header-location-btn"
            type="button"
            onClick={() => setIsLocationOpen(true)}
            className={`flex items-center justify-center gap-1.5 px-2 md:px-3 py-2 rounded-button text-[12.5px] md:text-[13px] transition-colors cursor-pointer min-h-[38px] min-w-[38px] md:min-h-[40px] shrink-0 ${
              isTransparentHeroHeader
                ? 'text-zinc-100 hover:bg-white/10'
                : 'text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]'
            }`}
            title={`Selected state: ${selectedCity} — Change location`}
            aria-label={`Selected state: ${selectedCity}. Change location`}
          >
            <MapPin className="w-3.5 h-3.5 text-[var(--brand-orange)] shrink-0" />
            <span className="hidden xs:inline font-medium max-w-[96px] md:max-w-[110px] truncate">
              {selectedCity}
            </span>
            <ChevronDown className="hidden md:inline w-3.5 h-3.5 opacity-60 shrink-0" />
          </button>

          {/* Subtle Divider (Desktop/Tablet) */}
          <span
            aria-hidden="true"
            className={`hidden md:block h-4 w-px mx-1 ${
              isTransparentHeroHeader ? 'bg-white/15' : 'bg-[var(--border-subtle)]'
            }`}
          />

          {/* My Tickets (Tablet & Desktop — quiet link; mobile uses Tickets bottom tab) */}
          <button
            id="header-tickets-btn"
            type="button"
            onClick={() => setViewState({ type: 'profile', activeTab: 'tickets' })}
            className={`hidden md:flex items-center gap-1.5 px-3 py-2 rounded-button text-[13px] font-medium transition-colors cursor-pointer min-h-[40px] shrink-0 whitespace-nowrap ${
              viewState.type === 'profile' && viewState.activeTab === 'tickets'
                ? 'text-[var(--brand-orange)] bg-[var(--brand-orange)]/10'
                : subtleControlClass
            }`}
            aria-label={`My Tickets (${myTickets.length})`}
          >
            <Ticket className="w-4 h-4 shrink-0" />
            <span>Tickets</span>
            {myTickets.length > 0 && (
              <span className="font-mono text-[11px] text-[var(--brand-orange)] tabular-nums">
                {myTickets.length}
              </span>
            )}
          </button>

          {/* Admin Studio (Quiet icon-only affordance on md+ for admins) */}
          {isAdmin && (
            <button
              id="header-admin-studio-btn"
              type="button"
              onClick={() => setViewState({ type: 'admin', initialTab: 'venues' })}
              className={`hidden md:flex items-center justify-center p-2 rounded-button transition-colors cursor-pointer min-h-[40px] min-w-[40px] shrink-0 ${
                viewState.type === 'admin'
                  ? 'text-[var(--brand-orange)] bg-[var(--brand-orange)]/10'
                  : subtleControlClass
              }`}
              title="Operations Admin Studio"
              aria-label="Admin Operations Studio"
            >
              <Shield className="w-4 h-4 shrink-0" />
            </button>
          )}

          {/* Theme Toggle (Quiet icon on Tablet & Desktop; mobile uses Profile Preferences) */}
          <button
            id="header-theme-btn"
            type="button"
            onClick={toggleTheme}
            className={`hidden md:flex items-center justify-center p-2 rounded-button transition-colors cursor-pointer min-h-[40px] min-w-[40px] shrink-0 ${subtleControlClass}`}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            aria-label={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          {/* Account / Profile Trigger */}
          {currentUser ? (
            <button
              id="header-user-profile-btn"
              type="button"
              onClick={() => setViewState({ type: 'profile', activeTab: 'settings' })}
              className="flex items-center justify-center p-1 rounded-circle transition-transform hover:scale-105 cursor-pointer min-h-[38px] min-w-[38px] md:min-h-[40px] md:min-w-[40px] shrink-0"
              title={`Account: ${currentUser.fullName}`}
              aria-label={`Account profile: ${currentUser.fullName}`}
            >
              <span className="w-7 h-7 md:w-8 md:h-8 rounded-circle bg-[var(--brand-orange)] text-black font-semibold text-[11px] flex items-center justify-center shrink-0">
                {currentUser.fullName ? currentUser.fullName.slice(0, 2).toUpperCase() : 'KH'}
              </span>
            </button>
          ) : (
            <button
              id="header-signin-btn"
              type="button"
              onClick={() => openAuthModal('user')}
              className={`flex items-center justify-center gap-1.5 px-2 md:px-3 py-2 rounded-button text-[13px] font-medium transition-colors cursor-pointer min-h-[38px] min-w-[38px] md:min-h-[40px] whitespace-nowrap shrink-0 ${
                isTransparentHeroHeader
                  ? 'text-white hover:bg-white/10'
                  : 'text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]'
              }`}
              aria-label="Sign in to account"
            >
              <User className="w-4 h-4 text-[var(--brand-orange)] shrink-0" />
              <span className="hidden md:inline">Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
