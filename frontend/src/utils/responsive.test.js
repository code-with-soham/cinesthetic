import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyViewport,
  computeSeatMapScale,
  countActiveFilters,
  formatCardGenres,
  getExpectedGutterPx,
  MOBILE_CARD_RADIUS_PX,
  RADIUS_TOKENS,
  resolveActiveMobileTab,
  shouldBypassIntro,
  shouldShowMobileBottomNav,
} from './responsive.js';

test('classifyViewport maps all 7 responsive device tiers accurately', () => {
  assert.equal(classifyViewport(320), 'small-mobile');
  assert.equal(classifyViewport(374), 'small-mobile');
  assert.equal(classifyViewport(375), 'standard-mobile');
  assert.equal(classifyViewport(430), 'standard-mobile');
  assert.equal(classifyViewport(480), 'standard-mobile');
  assert.equal(classifyViewport(481), 'large-mobile');
  assert.equal(classifyViewport(767), 'large-mobile');
  assert.equal(classifyViewport(768), 'tablet');
  assert.equal(classifyViewport(1023), 'tablet');
  assert.equal(classifyViewport(1024), 'small-desktop');
  assert.equal(classifyViewport(1279), 'small-desktop');
  assert.equal(classifyViewport(1280), 'desktop');
  assert.equal(classifyViewport(1440), 'desktop');
  assert.equal(classifyViewport(1536), 'large-desktop');
  assert.equal(classifyViewport(1920), 'large-desktop');
});

test('getExpectedGutterPx matches the global responsive container gutter progression', () => {
  assert.equal(getExpectedGutterPx(320), 24);
  assert.equal(getExpectedGutterPx(375), 24);
  assert.equal(getExpectedGutterPx(479), 24);
  assert.equal(getExpectedGutterPx(480), 32);
  assert.equal(getExpectedGutterPx(767), 32);
  assert.equal(getExpectedGutterPx(768), 44);
  assert.equal(getExpectedGutterPx(1023), 44);
  assert.equal(getExpectedGutterPx(1024), 56);
  assert.equal(getExpectedGutterPx(1279), 56);
  assert.equal(getExpectedGutterPx(1280), 80);
  assert.equal(getExpectedGutterPx(1439), 80);
  assert.equal(getExpectedGutterPx(1440), 96);
  assert.equal(getExpectedGutterPx(1920), 96);
});

test('RADIUS_TOKENS and MOBILE_CARD_RADIUS_PX enforce editorial border-radius discipline', () => {
  assert.equal(RADIUS_TOKENS.card, '16px');
  assert.equal(RADIUS_TOKENS.modal, '16px');
  assert.equal(RADIUS_TOKENS.tab, '12px');
  assert.equal(RADIUS_TOKENS.input, '12px');
  assert.equal(RADIUS_TOKENS.button, '10px');
  assert.equal(RADIUS_TOKENS.badge, '6px');
  assert.equal(RADIUS_TOKENS.circle, '50%');
  assert.equal(MOBILE_CARD_RADIUS_PX, 14);
});

test('resolveActiveMobileTab maps views and categories to the 5 mobile bottom nav tabs', () => {
  assert.equal(resolveActiveMobileTab('home', 'all'), 'discover');
  assert.equal(resolveActiveMobileTab('home', 'movies'), 'movies');
  assert.equal(resolveActiveMobileTab('home', 'events'), 'live');
  assert.equal(resolveActiveMobileTab('home', 'concerts'), 'live');
  assert.equal(resolveActiveMobileTab('home', 'comedy'), 'live');
  assert.equal(resolveActiveMobileTab('home', 'experiences'), 'live');
  assert.equal(resolveActiveMobileTab('profile', 'all', 'tickets'), 'tickets');
  assert.equal(resolveActiveMobileTab('ticket-success', 'all'), 'tickets');
  assert.equal(resolveActiveMobileTab('profile', 'all', 'settings'), 'profile');
  assert.equal(resolveActiveMobileTab('profile', 'all', 'saved'), 'profile');
  assert.equal(resolveActiveMobileTab('admin', 'all'), 'profile');
});

test('shouldShowMobileBottomNav hides bottom tabs on immersive detail and booking screens', () => {
  assert.equal(shouldShowMobileBottomNav('home'), true);
  assert.equal(shouldShowMobileBottomNav('profile'), true);
  assert.equal(shouldShowMobileBottomNav('admin'), true);
  assert.equal(shouldShowMobileBottomNav('ticket-success'), true);
  assert.equal(shouldShowMobileBottomNav('movie-detail'), false);
  assert.equal(shouldShowMobileBottomNav('event-detail'), false);
  assert.equal(shouldShowMobileBottomNav('booking-flow'), false);
});

test('computeSeatMapScale returns 1 on wide screens and clamped scale on narrow mobile screens', () => {
  assert.equal(computeSeatMapScale(900, 620), 1);
  assert.equal(computeSeatMapScale(620, 620), 1);
  assert.equal(computeSeatMapScale(375, 620), 0.579);
  assert.equal(computeSeatMapScale(320, 620), 0.56);
});

test('shouldBypassIntro respects autostart query parameter and reduced-motion preference', () => {
  assert.equal(shouldBypassIntro('?autostart=1', false), true);
  assert.equal(shouldBypassIntro('?skipIntro=1', false), true);
  assert.equal(shouldBypassIntro('', true), true);
  assert.equal(shouldBypassIntro('', false), false);
  assert.equal(shouldBypassIntro('?foo=bar', false), false);
});

test('formatCardGenres produces concise unboxed card genre metadata', () => {
  assert.equal(formatCardGenres(['Sci-Fi', 'Adventure', 'Action']), 'Sci-Fi · Adventure');
  assert.equal(formatCardGenres(['Drama']), 'Drama');
  assert.equal(formatCardGenres([]), '');
});

test('countActiveFilters sums selected language, genre, and format filters', () => {
  assert.equal(countActiveFilters({ languages: [], genres: [], formats: [] }), 0);
  assert.equal(
    countActiveFilters({ languages: ['English'], genres: ['Sci-Fi', 'Drama'], formats: ['IMAX'] }),
    4
  );
});
