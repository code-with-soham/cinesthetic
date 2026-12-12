import { useBooking } from '../context/BookingContext.jsx';
import { Compass, Film, Sparkles, Ticket, User } from 'lucide-react';
import {
  resolveActiveMobileTab,
  shouldShowMobileBottomNav,
} from '../utils/responsive.js';

export const MobileBottomNav = () => {
  const {
    viewState,
    setViewState,
    selectedCategory,
    setSelectedCategory,
    myTickets,
  } = useBooking();

  if (!shouldShowMobileBottomNav(viewState.type)) {
    return null;
  }

  const profileTab = viewState.type === 'profile' ? viewState.activeTab : undefined;
  const activeTab = resolveActiveMobileTab(viewState.type, selectedCategory, profileTab);

  const tabs = [
    {
      id: 'discover',
      label: 'Discover',
      icon: <Compass size={20} strokeWidth={activeTab === 'discover' ? 2.2 : 1.75} />,
      onSelect: () => {
        setSelectedCategory('all');
        setViewState({ type: 'home' });
      },
    },
    {
      id: 'movies',
      label: 'Movies',
      icon: <Film size={20} strokeWidth={activeTab === 'movies' ? 2.2 : 1.75} />,
      onSelect: () => {
        setSelectedCategory('movies');
        setViewState({ type: 'home' });
      },
    },
    {
      id: 'live',
      label: 'Live',
      icon: <Sparkles size={20} strokeWidth={activeTab === 'live' ? 2.2 : 1.75} />,
      onSelect: () => {
        setSelectedCategory('events');
        setViewState({ type: 'home' });
      },
    },
    {
      id: 'tickets',
      label: 'Tickets',
      icon: <Ticket size={20} strokeWidth={activeTab === 'tickets' ? 2.2 : 1.75} />,
      badge: myTickets.length > 0 ? myTickets.length : undefined,
      onSelect: () => {
        setViewState({ type: 'profile', activeTab: 'tickets' });
      },
    },
    {
      id: 'profile',
      label: 'Profile',
      icon: <User size={20} strokeWidth={activeTab === 'profile' ? 2.2 : 1.75} />,
      onSelect: () => {
        setViewState({ type: 'profile', activeTab: 'settings' });
      },
    },
  ];

  return (
    <nav
      id="mobile-bottom-nav"
      aria-label="Mobile primary navigation"
      className="cine-mobile-nav"
    >
      <div className="cine-mobile-nav-grid">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={tab.onSelect}
              aria-label={tab.badge ? `${tab.label} (${tab.badge})` : tab.label}
              aria-current={isActive ? 'page' : undefined}
              className={`cine-mobile-nav-tab ${
                isActive ? 'cine-mobile-nav-tab--active' : ''
              }`}
            >
              {isActive && (
                <span aria-hidden="true" className="cine-mobile-nav-indicator" />
              )}

              <span style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {tab.icon}
                {tab.badge !== undefined && (
                  <span className="cine-mobile-nav-badge">{tab.badge}</span>
                )}
              </span>

              <span
                style={{
                  fontSize: '10px',
                  lineHeight: 1.2,
                  letterSpacing: '-0.005em',
                  whiteSpace: 'nowrap',
                  fontWeight: isActive ? 600 : 500,
                }}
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
