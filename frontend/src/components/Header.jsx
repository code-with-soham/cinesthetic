import { useState, useEffect } from 'react';
import { useBooking } from '../context/BookingContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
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

export const Header = () => {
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
  const { currentUser, isAdmin, openAuthModal, authLoading, authError, retrySession } = useAuth();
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

  return (
    <header
      className={`cine-header ${
        isTransparentHeroHeader ? 'cine-header--transparent' : 'cine-header--solid'
      }`}
    >
      <div className="cine-container cine-header-inner">
        <button
          type="button"
          onClick={() => {
            setSelectedCategory('all');
            setViewState({ type: 'home' });
          }}
          className="cine-brand-btn"
          aria-label="CINESTHETIC Home"
        >
          <span className="cine-brand-mark">C</span>
          <span className="cine-brand-wordmark">CINESTHETIC</span>
        </button>

        <div className="cine-header-actions">
          <button
            id="header-search-btn"
            type="button"
            onClick={() => setIsSearchOpen(true)}
            className="cine-header-btn"
            aria-label="Search movies and events"
            title="Search (⌘K)"
          >
            <Search size={16} />
            <span className="cine-header-label-md">Search</span>
          </button>

          <button
            id="header-location-btn"
            type="button"
            onClick={() => setIsLocationOpen(true)}
            className="cine-header-btn"
            title={`Selected state: ${selectedCity} — Change location`}
            aria-label={`Selected state: ${selectedCity}. Change location`}
          >
            <MapPin size={14} style={{ color: 'var(--brand-orange)', flexShrink: 0 }} />
            <span className="cine-header-city-label">{selectedCity}</span>
            <ChevronDown size={14} className="cine-header-label-md" style={{ opacity: 0.6 }} />
          </button>

          <span aria-hidden="true" className="cine-header-divider" />

          <button
            id="header-tickets-btn"
            type="button"
            onClick={() => setViewState({ type: 'profile', activeTab: 'tickets' })}
            className={`cine-header-btn cine-header-btn--desktop-only ${
              viewState.type === 'profile' && viewState.activeTab === 'tickets'
                ? 'cine-header-btn--active'
                : ''
            }`}
            style={{ fontWeight: 500 }}
            aria-label={`My Tickets (${myTickets.length})`}
          >
            <Ticket size={16} />
            <span>Tickets</span>
            {myTickets.length > 0 && (
              <span className="type-meta" style={{ fontSize: '11px', color: 'var(--brand-orange)' }}>
                {myTickets.length}
              </span>
            )}
          </button>

          {isAdmin && (
            <button
              id="header-admin-studio-btn"
              type="button"
              onClick={() => setViewState({ type: 'admin', initialTab: 'venues' })}
              className={`cine-header-btn cine-header-btn--desktop-only cine-header-btn--icon-md ${
                viewState.type === 'admin' ? 'cine-header-btn--active' : ''
              }`}
              title="Operations Admin Studio"
              aria-label="Admin Operations Studio"
            >
              <Shield size={16} />
            </button>
          )}

          <button
            id="header-theme-btn"
            type="button"
            onClick={toggleTheme}
            className="cine-header-btn cine-header-btn--desktop-only cine-header-btn--icon-md"
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            aria-label={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {authLoading ? (
            <span className="cine-header-btn" role="status">Restoring session…</span>
          ) : authError ? (
            <button type="button" className="cine-header-btn" onClick={retrySession}>Retry session</button>
          ) : currentUser ? (
            <button
              id="header-user-profile-btn"
              type="button"
              onClick={() => setViewState({ type: 'profile', activeTab: 'settings' })}
              className="cine-header-avatar-btn"
              title={`Account: ${currentUser.fullName}`}
              aria-label={`Account profile: ${currentUser.fullName}`}
            >
              <span className="cine-header-avatar-badge">
                {currentUser.fullName ? currentUser.fullName.slice(0, 2).toUpperCase() : 'KH'}
              </span>
            </button>
          ) : (
            <button
              id="header-signin-btn"
              type="button"
              onClick={() => openAuthModal('user')}
              className="cine-header-btn"
              style={{
                fontWeight: 500,
                color: isTransparentHeroHeader ? '#ffffff' : 'var(--text-primary)',
              }}
              aria-label="Sign in to account"
            >
              <User size={16} style={{ color: 'var(--brand-orange)', flexShrink: 0 }} />
              <span className="cine-header-label-md">{import.meta.env.CATALOG_PREVIEW ? 'Preview' : 'Sign In'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
