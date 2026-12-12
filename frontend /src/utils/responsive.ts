export type ViewportCategory =
  | 'small-mobile'
  | 'standard-mobile'
  | 'large-mobile'
  | 'tablet'
  | 'small-desktop'
  | 'desktop'
  | 'large-desktop';

export const RESPONSIVE_BREAKPOINTS = {
  smallMobileMax: 374,
  standardMobileMin: 375,
  largeMobileMin: 481,
  tabletMin: 768,
  smallDesktopMin: 1024,
  desktopMin: 1280,
  largeDesktopMin: 1536,
} as const;

export function classifyViewport(width: number): ViewportCategory {
  if (width < RESPONSIVE_BREAKPOINTS.standardMobileMin) return 'small-mobile';
  if (width < RESPONSIVE_BREAKPOINTS.largeMobileMin) return 'standard-mobile';
  if (width < RESPONSIVE_BREAKPOINTS.tabletMin) return 'large-mobile';
  if (width < RESPONSIVE_BREAKPOINTS.smallDesktopMin) return 'tablet';
  if (width < RESPONSIVE_BREAKPOINTS.desktopMin) return 'small-desktop';
  if (width < RESPONSIVE_BREAKPOINTS.largeDesktopMin) return 'desktop';
  return 'large-desktop';
}

/**
 * Computes a clean fit-to-screen scale factor for wide cinema seat maps
 * on narrow mobile screens so users can toggle between overview and zoomed tapping.
 */
export function computeSeatMapScale(
  containerWidth: number,
  naturalRowWidth: number,
  minScale = 0.56
): number {
  if (containerWidth <= 0 || naturalRowWidth <= 0) return 1;
  if (containerWidth >= naturalRowWidth) return 1;
  const ratio = (containerWidth - 16) / naturalRowWidth;
  return Math.max(minScale, Math.min(1, Number(ratio.toFixed(3))));
}

export const CONTAINER_MAX_WIDTH_PX = 1320;

/**
 * Returns the target horizontal gutter (in px) matching --gutter-x in src/index.css.
 * Mobile: 24px | Large mobile (480+): 32px | Tablet (768+): 44px
 * Laptop (1024+): 56px | Desktop (1280+): 80px | Wide Desktop (1440+): 96px.
 */
export function getExpectedGutterPx(viewportWidth: number): number {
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
} as const;

export const MOBILE_CARD_RADIUS_PX = 14;

export type MobileNavTabId = 'discover' | 'movies' | 'live' | 'tickets' | 'profile';

/**
 * Resolves which of the 5 native mobile bottom navigation tabs should be highlighted.
 */
export function resolveActiveMobileTab(
  viewType: string,
  selectedCategory: string,
  profileActiveTab?: string
): MobileNavTabId {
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

/**
 * Mobile bottom navigation is shown on top-level tabs and post-booking pass views,
 * and hidden on immersive detail/booking views that anchor a dedicated sticky booking CTA bar.
 */
export function shouldShowMobileBottomNav(viewType: string): boolean {
  return (
    viewType !== 'booking-flow' &&
    viewType !== 'movie-detail' &&
    viewType !== 'event-detail'
  );
}

/**
 * Determines whether the cinematic intro should be skipped automatically
 * (e.g., ?autostart=1 query param or prefers-reduced-motion).
 */
export function shouldBypassIntro(search: string, prefersReducedMotion: boolean): boolean {
  if (prefersReducedMotion) return true;
  if (!search) return false;
  const params = new URLSearchParams(search);
  return params.get('autostart') === '1' || params.get('skipIntro') === '1';
}

/**
 * Formats a clean, concise unboxed genre string for homepage cards (max 2 items by default).
 */
export function formatCardGenres(genres: string[], maxCount = 2): string {
  return genres
    .filter((g) => g.trim().length > 0)
    .slice(0, maxCount)
    .join(' · ');
}

/**
 * Counts currently active homepage catalogue filters across languages, genres, and formats.
 */
export function countActiveFilters(filters: {
  languages: string[];
  genres: string[];
  formats: string[];
}): number {
  return filters.languages.length + filters.genres.length + filters.formats.length;
}
