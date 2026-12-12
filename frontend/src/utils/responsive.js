export const RESPONSIVE_BREAKPOINTS = {
  smallMobileMax: 374,
  standardMobileMin: 375,
  largeMobileMin: 481,
  tabletMin: 768,
  smallDesktopMin: 1024,
  desktopMin: 1280,
  largeDesktopMin: 1536,
};

export function classifyViewport(width) {
  if (width < RESPONSIVE_BREAKPOINTS.standardMobileMin) return 'small-mobile';
  if (width < RESPONSIVE_BREAKPOINTS.largeMobileMin) return 'standard-mobile';
  if (width < RESPONSIVE_BREAKPOINTS.tabletMin) return 'large-mobile';
  if (width < RESPONSIVE_BREAKPOINTS.smallDesktopMin) return 'tablet';
  if (width < RESPONSIVE_BREAKPOINTS.desktopMin) return 'small-desktop';
  if (width < RESPONSIVE_BREAKPOINTS.largeDesktopMin) return 'desktop';
  return 'large-desktop';
}

export function computeSeatMapScale(containerWidth, naturalRowWidth, minScale = 0.56) {
  if (containerWidth <= 0 || naturalRowWidth <= 0) return 1;
  if (containerWidth >= naturalRowWidth) return 1;
  const ratio = (containerWidth - 16) / naturalRowWidth;
  return Math.max(minScale, Math.min(1, Number(ratio.toFixed(3))));
}

export const CONTAINER_MAX_WIDTH_PX = 1320;

export function getExpectedGutterPx(viewportWidth) {
  if (viewportWidth >= 1440) return 96;
  if (viewportWidth >= 1280) return 80;
  if (viewportWidth >= 1024) return 56;
  if (viewportWidth >= 768) return 44;
  if (viewportWidth >= 480) return 32;
  return 24;
}

export const RADIUS_TOKENS = {
  card: '16px',
  modal: '16px',
  tab: '12px',
  input: '12px',
  button: '10px',
  badge: '6px',
  circle: '50%',
};

export const MOBILE_CARD_RADIUS_PX = 14;

export function resolveActiveMobileTab(viewType, selectedCategory, profileActiveTab) {
  if (viewType === 'ticket-success') return 'tickets';
  if (viewType === 'profile') {
    return profileActiveTab === 'tickets' ? 'tickets' : 'profile';
  }
  if (viewType === 'admin') return 'profile';
  if (viewType === 'event-detail') return 'live';
  if (viewType === 'movie-detail' || viewType === 'person-detail') return 'movies';
  if (viewType === 'home') {
    if (selectedCategory === 'movies') return 'movies';
    if (
      selectedCategory === 'events' ||
      selectedCategory === 'concerts' ||
      selectedCategory === 'comedy' ||
      selectedCategory === 'experiences'
    ) {
      return 'live';
    }
  }
  return 'discover';
}

export function shouldShowMobileBottomNav(viewType) {
  return (
    viewType !== 'booking-flow' &&
    viewType !== 'movie-detail' &&
    viewType !== 'event-detail'
  );
}

export function shouldBypassIntro(search, prefersReducedMotion) {
  if (prefersReducedMotion) return true;
  if (!search) return false;
  const params = new URLSearchParams(search);
  return params.get('autostart') === '1' || params.get('skipIntro') === '1';
}

export function formatCardGenres(genres, maxCount = 2) {
  return genres
    .filter((g) => g.trim().length > 0)
    .slice(0, maxCount)
    .join(' · ');
}

export function countActiveFilters(filters) {
  return filters.languages.length + filters.genres.length + filters.formats.length;
}
