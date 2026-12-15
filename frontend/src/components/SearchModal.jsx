import { useState, useEffect } from 'react';
import { useBooking } from '../context/BookingContext.jsx';
import { Search, X, Film, TrendingUp } from 'lucide-react';
import { RatingBadge } from './Rating/index.js';
import { computeCommunitySummary } from '../utils/ratings.js';

export const SearchModal = () => {
  const { isSearchOpen, setIsSearchOpen, movies, events, setViewState, startBooking, getItemReviews } = useBooking();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsSearchOpen(false);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(!isSearchOpen);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen, setIsSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isSearchOpen]);

  if (!isSearchOpen) return null;

  const qLower = query.trim().toLowerCase().replace('domestay', 'doomsday');
  const filteredMovies = query.trim()
    ? movies.filter(
        (m) =>
          m.title.toLowerCase().includes(qLower) ||
          m.cast?.some(person => person.name?.toLowerCase().includes(qLower)) ||
          m.language?.some(language => language.toLowerCase().includes(qLower)) ||
          (m.genre || []).some((g) => g.toLowerCase().includes(qLower)) ||
          (m.director || '').toLowerCase().includes(qLower)
      )
    : [];

  const filteredEvents = query.trim()
    ? events.filter(
        (e) =>
          e.title.toLowerCase().includes(qLower) ||
          (e.artist || '').toLowerCase().includes(qLower) ||
          (e.city || '').toLowerCase().includes(qLower)
      )
    : [];

  const trendingTags = ['Ramayana', 'Avengers: Doomsday', 'Jailer 2', 'Bethlehem Kudumba Unit', 'Arijit Singh', 'Kapil Sharma'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search movies and events"
      className="cine-modal-backdrop"
      style={{ alignItems: 'flex-start', paddingTop: 0 }}
      onClick={() => setIsSearchOpen(false)}
    >
      <div className="cine-search-panel" onClick={(e) => e.stopPropagation()}>
        <div className="cine-search-bar">
          <Search size={20} style={{ color: 'var(--brand-orange)', flexShrink: 0 }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search movies, concerts, artists..."
            className="cine-search-input"
            autoFocus
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="cine-dialog-close"
              aria-label="Clear Query"
            >
              <X size={16} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            className="cine-btn cine-btn-secondary"
            style={{ minHeight: '42px', paddingInline: '0.875rem' }}
          >
            Close
          </button>
        </div>

        <div style={{ padding: '1.25rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.5rem', flex: 1 }}>
          {!query.trim() ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div>
                <div className="cine-section-eyebrow" style={{ marginBottom: '0.75rem' }}>
                  <TrendingUp size={14} />
                  <span>Trending Searches</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  {trendingTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setQuery(tag)}
                      className="cine-filter-chip"
                      style={{ minHeight: '38px' }}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="type-meta" style={{ fontSize: '11px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                  Top Featured Movies
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '0.75rem' }}>
                  {movies.slice(0, 4).map((movie) => (
                    <button
                      key={movie.id}
                      type="button"
                      onClick={() => {
                        setIsSearchOpen(false);
                        setViewState({ type: 'movie-detail', movieId: movie.id });
                      }}
                      className="cine-search-row"
                      style={{ textAlign: 'left', cursor: 'pointer', flexDirection: 'row', alignItems: 'center' }}
                    >
                      <img
                        src={movie.poster}
                        alt={movie.title}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          if (e.currentTarget.src !== movie.backdrop && movie.backdrop) {
                            e.currentTarget.src = movie.backdrop;
                          }
                        }}
                        style={{ width: '48px', height: '64px', objectFit: 'cover', borderRadius: 'var(--radius-badge)', flexShrink: 0 }}
                      />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <h4 className="font-display cine-truncate" style={{ fontWeight: 500, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                          {movie.title}
                        </h4>
                        <p className="cine-truncate" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          {(movie.genre || []).join(', ')}
                        </p>
                        <div className="type-meta" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem', fontSize: '11px', color: 'var(--text-secondary)' }}>
                          <RatingBadge value={movie.rating} maxScale={10} variant="inline" />
                          <span aria-hidden="true">·</span>
                          <span>{movie.duration}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {filteredMovies.length > 0 && (
                <div>
                  <h4 className="cine-section-eyebrow" style={{ marginBottom: '0.75rem' }}>
                    Movies ({filteredMovies.length})
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                    {filteredMovies.map((movie) => (
                      <div key={movie.id} className="cine-search-row">
                        <button
                          type="button"
                          onClick={() => {
                            setIsSearchOpen(false);
                            setViewState({ type: 'movie-detail', movieId: movie.id });
                          }}
                          style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', flex: 1, minWidth: 0, textAlign: 'left' }}
                        >
                          <img
                            src={movie.poster}
                            alt={movie.title}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              if (e.currentTarget.src !== movie.backdrop && movie.backdrop) {
                                e.currentTarget.src = movie.backdrop;
                              }
                            }}
                            style={{ width: '40px', height: '56px', objectFit: 'cover', borderRadius: 'var(--radius-badge)', flexShrink: 0 }}
                          />
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                              <h5 className="font-display cine-truncate" style={{ fontWeight: 500, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                                {movie.title}
                              </h5>
                              <RatingBadge value={movie.rating} maxScale={10} variant="inline" />
                            </div>
                            <p className="cine-truncate" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                              {(movie.genre || []).join(' / ')} · {movie.duration}
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setIsSearchOpen(false);
                            startBooking(movie, 'movie');
                          }}
                          className="cine-btn cine-btn-primary"
                          style={{ minHeight: '38px', paddingInline: '0.875rem' }}
                        >
                          {movie.scheduled ? 'Book Now' : 'View details'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {filteredEvents.length > 0 && (
                <div>
                  <h4 className="cine-section-eyebrow" style={{ marginBottom: '0.75rem' }}>
                    Live Events ({filteredEvents.length})
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                    {filteredEvents.map((ev) => {
                      const eventSummary = computeCommunitySummary(getItemReviews(ev.id));
                      return (
                        <div key={ev.id} className="cine-search-row">
                          <button
                            type="button"
                            onClick={() => {
                              setIsSearchOpen(false);
                              setViewState({ type: 'event-detail', eventId: ev.id });
                            }}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', flex: 1, minWidth: 0, textAlign: 'left' }}
                          >
                            <img
                              src={ev.image}
                              alt={ev.title}
                              referrerPolicy="no-referrer"
                              style={{ width: '56px', height: '40px', objectFit: 'cover', borderRadius: 'var(--radius-badge)', flexShrink: 0 }}
                            />
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                                <h5 className="font-display cine-truncate" style={{ fontWeight: 500, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                                  {ev.title}
                                </h5>
                                {eventSummary.count > 0 && eventSummary.average !== null && (
                                  <RatingBadge value={eventSummary.average} maxScale={5} showScale variant="inline" />
                                )}
                              </div>
                              <p className="cine-truncate" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                {ev.venueName}, {ev.city} · {ev.fullDate}
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setIsSearchOpen(false);
                              startBooking(ev, 'event');
                            }}
                            className="cine-btn cine-btn-primary"
                            style={{ minHeight: '38px', paddingInline: '0.875rem' }}
                          >
                            {ev.scheduled ? 'Get Tickets' : 'View details'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {filteredMovies.length === 0 && filteredEvents.length === 0 && (
                <div style={{ textAlign: 'center', paddingBlock: '3rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                  <Film size={40} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    No movies or events matching &ldquo;{query}&rdquo;
                  </p>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    Try searching for Ramayana, Arijit Singh or Kapil Sharma
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
