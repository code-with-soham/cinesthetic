import React, { useState, useEffect, useLayoutEffect, Suspense, lazy } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { BookingProvider, useBooking } from './context/BookingContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { SearchModal } from './components/SearchModal';
import { LocationModal } from './components/LocationModal';
import { TrailerModal } from './components/TrailerModal';
import { AuthModal } from './components/AuthModal';

const AdminPortal = lazy(() =>
  import('./components/Admin/AdminPortal').then((mod) => ({ default: mod.AdminPortal }))
);
import { HeroCarousel } from './components/HeroCarousel';
import { CategoryNav } from './components/CategoryNav';
import { FilterPanel } from './components/FilterPanel';
import { MovieRail } from './components/MovieRail';
import { FeaturedEventSection } from './components/FeaturedEventSection';
import { MovieDetailView } from './components/MovieDetailView';
import { PersonProfileView } from './components/PersonProfileView';
import { EventDetailView } from './components/EventDetailView';
import { BookingProgress } from './components/BookingFlow/BookingProgress';
import { StepDateVenue } from './components/BookingFlow/StepDateVenue';
import { StepSeatSelection } from './components/BookingFlow/StepSeatSelection';
import { StepCheckout } from './components/BookingFlow/StepCheckout';
import { StepDigitalTicket } from './components/BookingFlow/StepDigitalTicket';
import { ProfileView } from './components/ProfileView';
import { CinematicIntro } from './components/CinematicIntro';
import { MobileBottomNav } from './components/MobileBottomNav';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FilterOptions } from './types';

const MainAppContent: React.FC = () => {
  const { 
    viewState, 
    setViewState, 
    movies, 
    events, 
    selectedCategory, 
    bookingItem,
    clearBookingDraft
  } = useBooking();

  // Disable browser automatic scroll restoration so SPA view switching always starts at top
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  // Dynamically update document title and robots indexability per active view
  useEffect(() => {
    const baseTitle = 'CINESTHETIC - Cinema & Event Platform';
    let nextTitle = baseTitle;
    let shouldIndex = true;

    if (viewState.type === 'movie-detail') {
      const movie = movies.find((m) => m.id === viewState.movieId);
      nextTitle = movie ? `${movie.title} — Tickets & Reviews | CINESTHETIC` : baseTitle;
    } else if (viewState.type === 'event-detail') {
      const event = events.find((e) => e.id === viewState.eventId);
      nextTitle = event ? `${event.title} — Live Event Passes | CINESTHETIC` : baseTitle;
    } else if (viewState.type === 'person-detail') {
      nextTitle = viewState.personName ? `${viewState.personName} — Filmography | CINESTHETIC` : baseTitle;
    } else if (viewState.type === 'booking-flow') {
      nextTitle = bookingItem?.data.title
        ? `Book ${bookingItem.data.title} | CINESTHETIC`
        : 'Seat Booking | CINESTHETIC';
      shouldIndex = false;
    } else if (viewState.type === 'ticket-success') {
      nextTitle = 'Digital Cinema Pass | CINESTHETIC';
      shouldIndex = false;
    } else if (viewState.type === 'profile') {
      nextTitle = 'My Account & Tickets | CINESTHETIC';
      shouldIndex = false;
    } else if (viewState.type === 'admin') {
      nextTitle = 'Admin Operations Studio | CINESTHETIC';
      shouldIndex = false;
    }

    document.title = nextTitle;
    const robotsMeta = document.querySelector('meta[name="robots"]');
    if (robotsMeta) {
      robotsMeta.setAttribute('content', shouldIndex ? 'index, follow' : 'noindex, nofollow');
    }
  }, [viewState, movies, events, bookingItem]);

  // Force scroll window to top whenever viewState or booking step changes
  useLayoutEffect(() => {
    const scrollToTop = () => {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      const topAnchor = document.getElementById('app-top-anchor');
      if (topAnchor) {
        topAnchor.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'start' });
      }
    };

    scrollToTop();
    const rafId = requestAnimationFrame(scrollToTop);
    const t1 = setTimeout(scrollToTop, 20);
    const t2 = setTimeout(scrollToTop, 80);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [viewState]);

  // Filter state for catalogue (collapsed by default so cinema posters take visual priority)
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<FilterOptions>({
    category: 'all',
    languages: [],
    genres: [],
    formats: [],
    searchQuery: '',
    sortBy: 'popularity',
    priceRange: [0, 5000]
  });

  // Extract unique languages, genres, formats
  const availableLanguages = Array.from(new Set(movies.flatMap((m) => m.language)));
  const availableGenres = Array.from(new Set(movies.flatMap((m) => m.genre)));
  const availableFormats = Array.from(new Set(movies.flatMap((m) => m.formats)));
  const activeFilterCount =
    filters.languages.length + filters.genres.length + filters.formats.length;

  // Filter logic
  const filteredMovies = movies.filter((m) => {
    if (selectedCategory !== 'all' && selectedCategory !== 'movies') return false;
    if (filters.languages.length > 0 && !m.language.some((l) => filters.languages.includes(l))) return false;
    if (filters.genres.length > 0 && !m.genre.some((g) => filters.genres.includes(g))) return false;
    if (filters.formats.length > 0 && !m.formats.some((f) => filters.formats.includes(f))) return false;
    return true;
  });

  const filteredEvents = events.filter((e) => {
    if (selectedCategory === 'movies') return false;
    if (selectedCategory === 'all' || selectedCategory === 'events') return true;
    return e.category === selectedCategory;
  });

  const nowShowingMovies = filteredMovies.filter((m) => !m.comingSoon);
  const comingSoonMovies = filteredMovies.filter((m) => m.comingSoon);
  const featuredEvent = events.find((e) => e.featured) || events[0];
  const hasNoFilteredResults =
    nowShowingMovies.length === 0 &&
    comingSoonMovies.length === 0 &&
    filteredEvents.length === 0;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)] transition-colors duration-300 relative">
      {/* Absolute top anchor to ensure scrolling directly to topmost pixel on navigation */}
      <div id="app-top-anchor" className="absolute top-0 left-0 w-px h-px pointer-events-none opacity-0" />
      
      {/* Fixed Sticky Editorial Header */}
      <Header />

      {/* Main Dynamic View Switching */}
      <main className="flex-1 w-full">
        
        {/* VIEW 1: HOME CATALOGUE */}
        {viewState.type === 'home' && (
          <div>
            
            {/* Focused Cinematic Hero Carousel */}
            <HeroCarousel />

            {/* Unified Primary Category Navigation & On-Demand Filter Toggle */}
            <CategoryNav
              filtersOpen={filtersOpen}
              onToggleFilters={() => setFiltersOpen((prev) => !prev)}
              activeFilterCount={activeFilterCount}
            />

            {/* On-Demand Filter Drawer (only shown when user opens Filters) */}
            {filtersOpen && (
              <FilterPanel
                filters={filters}
                setFilters={setFilters}
                availableLanguages={availableLanguages}
                availableGenres={availableGenres}
                availableFormats={availableFormats}
                onClose={() => setFiltersOpen(false)}
              />
            )}

            {/* Empty Filter State */}
            {hasNoFilteredResults && (
              <div className="cine-container py-12 md:py-16">
                <div className="rounded-[14px] md:rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-6 md:p-8 text-center space-y-3">
                  <h3 className="font-display font-medium text-lg text-[var(--text-primary)]">
                    No matching screenings or events
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                    Try adjusting your language, format, or genre filters to explore more titles.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        languages: [],
                        genres: [],
                        formats: [],
                      }))
                    }
                    className="px-5 py-2.5 rounded-button bg-[var(--brand-orange)] text-black type-button text-xs cursor-pointer min-h-[42px]"
                  >
                    Reset Filters
                  </button>
                </div>
              </div>
            )}

            {/* Now Showing in Cinemas */}
            {nowShowingMovies.length > 0 && (
              <MovieRail
                id="now-showing-section"
                sectionNumber="01"
                title="Now Showing in Cinemas"
                subtitle="IMAX, Dolby Atmos, and standard screenings near you"
                items={nowShowingMovies}
                type="movie"
                mobileLayout="grid"
              />
            )}

            {/* Featured Live Highlight */}
            {featuredEvent && selectedCategory !== 'movies' && (
              <FeaturedEventSection id="curated-live-section" event={featuredEvent} />
            )}

            {/* Live Concerts & Standup */}
            {filteredEvents.length > 0 && (
              <MovieRail
                id="concerts-section"
                sectionNumber="03"
                title="Live Concerts & Standup"
                subtitle="Tours, symphonies, and live comedy passes"
                items={filteredEvents}
                type="event"
                mobileLayout="rail"
              />
            )}

            {/* Coming Soon */}
            {comingSoonMovies.length > 0 && (
              <MovieRail
                id="coming-soon-section"
                sectionNumber="04"
                title="Coming Soon"
                subtitle="Pre-book upcoming releases"
                items={comingSoonMovies}
                type="movie"
                mobileLayout="rail"
              />
            )}

          </div>
        )}

        {/* VIEW 2: MOVIE DETAIL PAGE */}
        {viewState.type === 'movie-detail' && (
          <MovieDetailView movieId={viewState.movieId} />
        )}

        {/* VIEW 2B: CAST & CREW PERSON PROFILE PAGE */}
        {viewState.type === 'person-detail' && (
          <PersonProfileView
            personId={viewState.personId}
            personName={viewState.personName}
            tmdbPersonId={viewState.tmdbPersonId}
            fromMovieId={viewState.fromMovieId}
          />
        )}

        {/* VIEW 3: EVENT DETAIL PAGE */}
        {viewState.type === 'event-detail' && (
          <EventDetailView eventId={viewState.eventId} />
        )}

        {/* VIEW 4: BOOKING FLOW (Steps 1 to 3) */}
        {viewState.type === 'booking-flow' && (
          <div className="pt-[52px] md:pt-[62px]">
            <BookingProgress
              currentStep={viewState.step}
              title={bookingItem?.data.title || 'Seat Booking'}
              onBack={() => {
                if (viewState.step === 1) {
                  clearBookingDraft();
                  setViewState({ type: 'home' });
                } else {
                  setViewState({ 
                    type: 'booking-flow', 
                    itemId: viewState.itemId, 
                    itemType: viewState.itemType, 
                    step: (viewState.step - 1) as 1 | 2 | 3 
                  });
                }
              }}
              onStepClick={(s) => {
                setViewState({
                  type: 'booking-flow',
                  itemId: viewState.itemId,
                  itemType: viewState.itemType,
                  step: s as 1 | 2 | 3
                });
              }}
            />

            {/* STEP 1: DATE & SHOWTIME */}
            {viewState.step === 1 && (
              <StepDateVenue
                onProceedToSeats={() => {
                  setViewState({
                    type: 'booking-flow',
                    itemId: viewState.itemId,
                    itemType: viewState.itemType,
                    step: 2
                  });
                }}
              />
            )}

            {/* STEP 2: INTERACTIVE SEAT SELECTION */}
            {viewState.step === 2 && (
              <StepSeatSelection
                onProceedToCheckout={() => {
                  setViewState({
                    type: 'booking-flow',
                    itemId: viewState.itemId,
                    itemType: viewState.itemType,
                    step: 3
                  });
                }}
              />
            )}

            {/* STEP 3: CHECKOUT & PERKS */}
            {viewState.step === 3 && (
              <StepCheckout
                onCompleteBooking={() => {
                  // Payment completes in context, view switches to ticket-success
                }}
              />
            )}
          </div>
        )}

        {/* VIEW 5: DIGITAL TICKET SUCCESS */}
        {viewState.type === 'ticket-success' && (
          <StepDigitalTicket ticket={viewState.ticket} />
        )}

        {/* VIEW 6: USER PROFILE DASHBOARD */}
        {viewState.type === 'profile' && (
          <ProfileView initialTab={viewState.activeTab} />
        )}

        {/* VIEW 7: ADMIN OPERATIONS STUDIO (Code-split via React.lazy) */}
        {viewState.type === 'admin' && (
          <Suspense
            fallback={
              <div className="min-h-screen bg-[var(--bg-primary)] pt-28 flex items-center justify-center">
                <div className="text-xs font-mono uppercase tracking-[0.1em] text-[var(--text-muted)]">
                  Loading Admin Operations Studio...
                </div>
              </div>
            }
          >
            <AdminPortal initialTab={viewState.initialTab} />
          </Suspense>
        )}

      </main>

      {/* Global Modals */}
      <SearchModal />
      <LocationModal />
      <TrailerModal />
      <AuthModal />

      {/* Footer */}
      <Footer />

      {/* Mobile Native Bottom Tab Navigation (< 768px) */}
      <MobileBottomNav />

    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <BookingProvider>
            <CinematicIntro>
              <MainAppContent />
            </CinematicIntro>
          </BookingProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
