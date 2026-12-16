import { useState, useEffect, useLayoutEffect, Suspense, lazy } from 'react';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { BookingProvider, useBooking } from './context/BookingContext.jsx';
import { Header } from './components/Header.jsx';
import { Footer } from './components/Footer.jsx';
import { SearchModal } from './components/SearchModal.jsx';
import { LocationModal } from './components/LocationModal.jsx';
import { TrailerModal } from './components/TrailerModal.jsx';
import { AuthModal } from './components/AuthModal.jsx';
import { HeroCarousel } from './components/HeroCarousel.jsx';
import { CategoryNav } from './components/CategoryNav.jsx';
import { FilterPanel } from './components/FilterPanel.jsx';
import { MovieRail } from './components/MovieRail.jsx';
import { FeaturedEventSection } from './components/FeaturedEventSection.jsx';
import { MovieDetailView } from './components/MovieDetailView.jsx';
import { PersonProfileView } from './components/PersonProfileView.jsx';
import { EventDetailView } from './components/EventDetailView.jsx';
import { BookingProgress } from './components/BookingFlow/BookingProgress.jsx';
import { StepDateVenue } from './components/BookingFlow/StepDateVenue.jsx';
import { StepSeatSelection } from './components/BookingFlow/StepSeatSelection.jsx';
import { StepCheckout } from './components/BookingFlow/StepCheckout.jsx';
import { StepDigitalTicket } from './components/BookingFlow/StepDigitalTicket.jsx';
const ProfileView = lazy(() => import('./components/ProfileView.jsx').then(mod => ({default:mod.ProfileView})));
import { CinematicIntro } from './components/CinematicIntro.jsx';
import { MobileBottomNav } from './components/MobileBottomNav.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { RefreshCw, AlertCircle } from 'lucide-react';

const GroupBooking = lazy(()=>import('./components/GroupBooking.jsx').then(m=>({default:m.GroupBooking})));
import './styles/groups.css';

const AdminPortal = lazy(() =>
  import('./components/Admin/AdminPortal.jsx').then((mod) => ({ default: mod.AdminPortal }))
);

const MainAppContent = () => {
  const {
    viewState,
    setViewState,
    movies,
    events,
    catalogLoading,
    catalogError,
    refreshCatalog,
    selectedCategory,
    bookingItem,
    clearBookingDraft,
  } = useBooking();

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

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
      nextTitle = bookingItem?.data?.title
        ? `Book ${bookingItem.data.title} | CINESTHETIC`
        : 'Seat Booking | CINESTHETIC';
      shouldIndex = false;
    } else if (viewState.type === 'ticket-success') {
      nextTitle = 'Digital Cinema Pass | CINESTHETIC';
      shouldIndex = false;
    } else if (viewState.type === 'group') {
      nextTitle='Watch together | CINESTHETIC';
      shouldIndex=false;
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

  useLayoutEffect(() => {
    const scrollToTop = () => {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      const topAnchor = document.getElementById('app-top-anchor');
      if (topAnchor) {
        topAnchor.scrollIntoView({ behavior: 'instant', block: 'start' });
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

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState({
    category: 'all',
    languages: [],
    genres: [],
    formats: [],
    searchQuery: '',
    sortBy: 'popularity',
    priceRange: [0, 5000],
  });

  const availableLanguages = Array.from(new Set(movies.flatMap((m) => m.language || [])));
  const availableGenres = Array.from(new Set(movies.flatMap((m) => m.genre || [])));
  const availableFormats = Array.from(new Set(movies.flatMap((m) => m.formats || [])));
  const activeFilterCount =
    filters.languages.length + filters.genres.length + filters.formats.length;

  const filteredMovies = movies.filter((m) => {
    if (selectedCategory !== 'all' && selectedCategory !== 'movies') return false;
    if (filters.languages.length > 0 && !(m.language || []).some((l) => filters.languages.includes(l))) {
      return false;
    }
    if (filters.genres.length > 0 && !(m.genre || []).some((g) => filters.genres.includes(g))) {
      return false;
    }
    if (filters.formats.length > 0 && !(m.formats || []).some((f) => filters.formats.includes(f))) {
      return false;
    }
    return true;
  });

  const filteredEvents = events.filter((e) => {
    if (selectedCategory === 'movies') return false;
    if (selectedCategory === 'all' || selectedCategory === 'events') return true;
    return e.category === selectedCategory || (selectedCategory === 'experiences' && e.category === 'theatre');
  });

  const nowShowingMovies = filteredMovies.filter((m) => !m.comingSoon);
  const comingSoonMovies = filteredMovies.filter((m) => m.comingSoon).sort((a, b) => a.releaseDate.localeCompare(b.releaseDate));
  const featuredEvent = filteredEvents.find((e) => e.featured) || filteredEvents[0];
  const hasNoFilteredResults =
    !catalogLoading &&
    nowShowingMovies.length === 0 &&
    comingSoonMovies.length === 0 &&
    filteredEvents.length === 0;

  return (
    <div className="cine-app-shell">
      <div id="app-top-anchor" className="cine-top-anchor" />

      <Header />

      <main className="cine-main">
        {viewState.type === 'home' && (
          <div>
            <HeroCarousel />

            {import.meta.env.CATALOG_PREVIEW && (
              <div className="cine-container" role="status" style={{ paddingBlock: '0.65rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <span className="cine-badge cine-badge-orange">Preview</span>{' '}
                Browse films and events. Sign-in and ticket sales are currently unavailable.
              </div>
            )}
            <CategoryNav
              filtersOpen={filtersOpen}
              onToggleFilters={() => setFiltersOpen((prev) => !prev)}
              activeFilterCount={activeFilterCount}
            />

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

            {catalogError && (
              <div className="cine-container" style={{ paddingTop: '1.5rem' }}>
                <div className="cine-alert cine-alert-error" style={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <AlertCircle size={16} />
                    <span>Unable to reach backend catalogue ({catalogError}).</span>
                  </div>
                  <button type="button" onClick={() => void refreshCatalog()} className="cine-btn cine-btn-secondary" style={{ minHeight: '34px' }}>
                    <RefreshCw size={14} />
                    <span>Retry</span>
                  </button>
                </div>
              </div>
            )}

            {hasNoFilteredResults && (
              <div className="cine-container" style={{ paddingBlock: '3rem' }}>
                <div className="cine-empty-box">
                  <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem' }}>
                    No matching screenings or events
                  </h3>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', maxWidth: '28rem' }}>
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
                    className="cine-btn cine-btn-primary"
                  >
                    Reset Filters
                  </button>
                </div>
              </div>
            )}

            {nowShowingMovies.length > 0 && (
              <MovieRail
                id="now-showing-section"
                sectionNumber="01"
                title="Recent releases"
                subtitle="Explore Hindi, Tamil, Telugu, Malayalam, Kannada and Bengali films"
                items={nowShowingMovies}
                type="movie"
                mobileLayout="grid"
              />
            )}

            {featuredEvent && selectedCategory !== 'movies' && (
              <FeaturedEventSection id="curated-live-section" event={featuredEvent} />
            )}

            {filteredEvents.length > 0 && (
              <MovieRail
                id="concerts-section"
                sectionNumber="03"
                title="Live in India"
                subtitle="Music, stand-up, art and festivals"
                items={filteredEvents}
                type="event"
                mobileLayout="rail"
              />
            )}

            {comingSoonMovies.length > 0 && (
              <MovieRail
                id="coming-soon-section"
                sectionNumber="04"
                title="Coming Soon"
                subtitle="Upcoming releases in India"
                items={comingSoonMovies}
                type="movie"
                mobileLayout="rail"
              />
            )}
          </div>
        )}

        {viewState.type === 'movie-detail' && <MovieDetailView movieId={viewState.movieId} />}

        {viewState.type === 'person-detail' && (
          <PersonProfileView
            personId={viewState.personId}
            personName={viewState.personName}
            tmdbPersonId={viewState.tmdbPersonId}
            fromMovieId={viewState.fromMovieId}
          />
        )}

        {viewState.type === 'event-detail' && <EventDetailView eventId={viewState.eventId} />}

        {viewState.type === 'booking-flow' && (
          <div style={{ paddingTop: '56px' }}>
            <BookingProgress
              currentStep={viewState.step}
              title={bookingItem?.data?.title || 'Seat Booking'}
              onBack={() => {
                if (viewState.step === 1) {
                  clearBookingDraft();
                  setViewState({ type: 'home' });
                } else {
                  setViewState({
                    type: 'booking-flow',
                    itemId: viewState.itemId,
                    itemType: viewState.itemType,
                    step: viewState.step - 1,
                  });
                }
              }}
              onStepClick={(s) => {
                setViewState({
                  type: 'booking-flow',
                  itemId: viewState.itemId,
                  itemType: viewState.itemType,
                  step: s,
                });
              }}
            />

            {viewState.step === 1 && (
              <StepDateVenue
                onProceedToSeats={() => {
                  setViewState({
                    type: 'booking-flow',
                    itemId: viewState.itemId,
                    itemType: viewState.itemType,
                    step: 2,
                  });
                }}
              />
            )}

            {viewState.step === 2 && (
              <StepSeatSelection
                onProceedToCheckout={() => {
                  setViewState({
                    type: 'booking-flow',
                    itemId: viewState.itemId,
                    itemType: viewState.itemType,
                    step: 3,
                  });
                }}
              />
            )}

            {viewState.step === 3 && (
              <StepCheckout
                onCompleteBooking={() => {
                  // Handled in BookingContext.completePayment
                }}
              />
            )}
          </div>
        )}

        {viewState.type === 'ticket-success' && <StepDigitalTicket ticket={viewState.ticket} />}

        {viewState.type === 'group' && <Suspense fallback={<div className="cine-container">Opening group…</div>}><GroupBooking code={viewState.code}/></Suspense>}
        {viewState.type === 'profile' && <Suspense fallback={<div className="cine-container party-page">Opening tickets…</div>}><ProfileView initialTab={viewState.activeTab} /></Suspense>}

        {viewState.type === 'admin' && (
          <Suspense
            fallback={
              <div className="cine-admin-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div className="type-meta" style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
                  Loading Admin Operations Studio...
                </div>
              </div>
            }
          >
            <AdminPortal initialTab={viewState.initialTab} />
          </Suspense>
        )}
      </main>

      <SearchModal />
      <LocationModal />
      <TrailerModal />
      <AuthModal />

      <Footer />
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
