import React, { useState, useEffect } from 'react';
import { useBooking } from '../context/BookingContext';
import { Search, X, Film, TrendingUp } from 'lucide-react';
import { RatingBadge } from './Rating';
import { computeCommunitySummary } from '../utils/ratings';

export const SearchModal: React.FC = () => {
  const { isSearchOpen, setIsSearchOpen, movies, events, setViewState, startBooking, getItemReviews } = useBooking();
  const [query, setQuery] = useState('');

  // Handle ESC key and Cmd/Ctrl+K shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSearchOpen(false);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(!isSearchOpen);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen, setIsSearchOpen]);

  // Lock background scroll while open
  useEffect(() => {
    if (!isSearchOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isSearchOpen]);

  if (!isSearchOpen) return null;

  const filteredMovies = query.trim()
    ? movies.filter((m) =>
        m.title.toLowerCase().includes(query.toLowerCase()) ||
        m.genre.some((g) => g.toLowerCase().includes(query.toLowerCase())) ||
        m.director.toLowerCase().includes(query.toLowerCase())
      )
    : [];

  const filteredEvents = query.trim()
    ? events.filter((e) =>
        e.title.toLowerCase().includes(query.toLowerCase()) ||
        e.artist.toLowerCase().includes(query.toLowerCase()) ||
        e.city.toLowerCase().includes(query.toLowerCase())
      )
    : [];

  const trendingTags = ['Dune: Part Two', 'Coldplay', 'Oppenheimer', 'Hans Zimmer', 'Interstellar', 'IMAX 3D'];

  return (
    <div 
      role="dialog"
      aria-modal="true"
      aria-label="Search movies and events"
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center pt-0 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto"
      onClick={() => setIsSearchOpen(false)}
    >
      <div 
        className="w-full max-w-3xl sm:rounded-modal bg-[var(--surface-card)] border-b sm:border border-[var(--border-strong)] shadow-2xl overflow-hidden flex flex-col h-full sm:h-auto max-h-full sm:max-h-[85vh] my-0 sm:my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Search Input Bar */}
        <div className="sticky top-0 z-20 flex items-center gap-2 sm:gap-3 px-[var(--gutter-x)] sm:px-6 py-3 sm:py-4 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-4 border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] backdrop-blur-md">
          <Search className="w-5 h-5 text-[var(--brand-orange)] shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search movies, concerts, artists..."
            className="w-full min-w-0 bg-transparent text-base text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none font-medium min-h-[44px]"
            autoFocus
          />
          {query && (
            <button 
              onClick={() => setQuery('')}
              className="p-2 rounded-button text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
              aria-label="Clear Query"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => setIsSearchOpen(false)}
            className="px-3 py-2 type-button text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-button bg-[var(--bg-primary)] border border-[var(--border-subtle)] min-h-[44px] flex items-center justify-center cursor-pointer shrink-0"
          >
            Close
          </button>
        </div>

        {/* Search Results / Default Trending View */}
        <div className="px-[var(--gutter-x)] sm:px-6 py-5 sm:py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] overflow-y-auto space-y-6 sm:space-y-8 flex-1">
          
          {!query.trim() ? (
            <div className="space-y-6">
              {/* Trending Searches */}
              <div>
                <div className="flex items-center gap-2 text-[11px] font-mono font-medium uppercase tracking-[0.1em] text-[var(--brand-orange)] mb-3">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Trending Searches
                </div>
                <div className="flex flex-wrap gap-2">
                  {trendingTags.map((tag) => (
                    <button
                      key={tag}
                      onClick={() => setQuery(tag)}
                      className="px-3 py-2 min-h-[38px] rounded-button bg-[var(--surface-elevated)] hover:bg-[var(--brand-orange)] hover:text-black border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] transition-all cursor-pointer"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Suggestions Showcase */}
              <div>
                <div className="text-[11px] font-mono font-medium uppercase tracking-[0.1em] text-[var(--text-muted)] mb-3">
                  Top Featured Movies
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {movies.slice(0, 4).map((movie) => (
                    <button
                      key={movie.id}
                      onClick={() => {
                        setIsSearchOpen(false);
                        setViewState({ type: 'movie-detail', movieId: movie.id });
                      }}
                      className="flex items-center gap-3 p-2.5 rounded-tab bg-[var(--surface-elevated)]/60 hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-left transition-all cursor-pointer group min-w-0"
                    >
                      <img 
                        src={movie.poster} 
                        alt={movie.title}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          if (e.currentTarget.src !== movie.backdrop) {
                            e.currentTarget.src = movie.backdrop;
                          }
                        }}
                        className="w-12 h-16 object-cover rounded-badge shadow-sm group-hover:scale-105 transition-transform shrink-0" 
                      />
                      <div className="min-w-0 flex-1">
                        <h4 className="font-display font-medium text-sm tracking-[-0.01em] text-[var(--text-primary)] truncate group-hover:text-[var(--brand-orange)] transition-colors">
                          {movie.title}
                        </h4>
                        <p className="text-xs text-[var(--text-muted)] truncate">{movie.genre.join(', ')}</p>
                        <div className="flex items-center gap-2 mt-1 text-[11px] font-mono tabular-nums text-[var(--text-secondary)]">
                          <RatingBadge
                            value={movie.rating}
                            maxScale={10}
                            variant="inline"
                            className="text-[var(--text-primary)]"
                          />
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
            <div className="space-y-6">
              
              {/* Movie Search Results */}
              {filteredMovies.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-mono font-medium uppercase tracking-[0.1em] text-[var(--brand-orange)] mb-3 tabular-nums">
                    Movies ({filteredMovies.length})
                  </h4>
                  <div className="space-y-2.5">
                    {filteredMovies.map((movie) => (
                      <div
                        key={movie.id}
                        className="flex flex-col xs:flex-row xs:items-center justify-between gap-3 p-3 rounded-tab bg-[var(--surface-elevated)] hover:bg-[var(--surface-elevated)]/80 border border-[var(--border-subtle)] transition-all"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setIsSearchOpen(false);
                            setViewState({ type: 'movie-detail', movieId: movie.id });
                          }}
                          className="flex items-center gap-3 cursor-pointer flex-1 min-w-0 text-left"
                        >
                          <img 
                            src={movie.poster} 
                            alt={movie.title}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              if (e.currentTarget.src !== movie.backdrop) {
                                e.currentTarget.src = movie.backdrop;
                              }
                            }}
                            className="w-10 h-14 object-cover rounded-badge shrink-0"
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <h5 className="font-display font-medium text-sm tracking-[-0.01em] text-[var(--text-primary)] hover:text-[var(--brand-orange)] transition-colors truncate">
                                {movie.title}
                              </h5>
                              <RatingBadge
                                value={movie.rating}
                                maxScale={10}
                                variant="inline"
                                className="text-[var(--text-primary)] shrink-0"
                              />
                            </div>
                            <p className="text-xs text-[var(--text-muted)] truncate">{movie.genre.join(' / ')} · {movie.duration}</p>
                          </div>
                        </button>

                        <button
                          onClick={() => {
                            setIsSearchOpen(false);
                            startBooking(movie, 'movie');
                          }}
                          className="w-full xs:w-auto px-3.5 py-2 min-h-[38px] rounded-button bg-[var(--brand-orange)] text-black type-button text-xs hover:bg-[var(--brand-orange-hover)] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          Book Now
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Event Search Results */}
              {filteredEvents.length > 0 && (
                <div>
                  <h4 className="text-[11px] font-mono font-medium uppercase tracking-[0.1em] text-[var(--brand-orange)] mb-3 tabular-nums">
                    Live Events ({filteredEvents.length})
                  </h4>
                  <div className="space-y-2.5">
                    {filteredEvents.map((ev) => {
                      const eventSummary = computeCommunitySummary(getItemReviews(ev.id));
                      return (
                      <div
                        key={ev.id}
                        className="flex flex-col xs:flex-row xs:items-center justify-between gap-3 p-3 rounded-tab bg-[var(--surface-elevated)] border border-[var(--border-subtle)] transition-all"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setIsSearchOpen(false);
                            setViewState({ type: 'event-detail', eventId: ev.id });
                          }}
                          className="flex items-center gap-3 cursor-pointer flex-1 min-w-0 text-left"
                        >
                          <img 
                            src={ev.image} 
                            alt={ev.title}
                            referrerPolicy="no-referrer"
                            className="w-14 h-10 object-cover rounded-badge shrink-0"
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <h5 className="font-display font-medium text-sm tracking-[-0.01em] text-[var(--text-primary)] hover:text-[var(--brand-orange)] transition-colors truncate">
                                {ev.title}
                              </h5>
                              {eventSummary.count > 0 && eventSummary.average !== null && (
                                <RatingBadge
                                  value={eventSummary.average}
                                  maxScale={5}
                                  showScale
                                  variant="inline"
                                  className="text-[var(--text-primary)] shrink-0"
                                />
                              )}
                            </div>
                            <p className="text-xs text-[var(--text-muted)] truncate">{ev.venueName}, {ev.city} · {ev.fullDate}</p>
                          </div>
                        </button>

                        <button
                          onClick={() => {
                            setIsSearchOpen(false);
                            startBooking(ev, 'event');
                          }}
                          className="w-full xs:w-auto px-3.5 py-2 min-h-[38px] rounded-button bg-[var(--brand-orange)] text-black type-button text-xs hover:bg-[var(--brand-orange-hover)] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          Get Tickets
                        </button>
                      </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {filteredMovies.length === 0 && filteredEvents.length === 0 && (
                <div className="text-center py-12 space-y-3">
                  <Film className="w-10 h-10 mx-auto text-[var(--text-muted)] opacity-50" />
                  <p className="text-sm text-[var(--text-secondary)]">No movies or events matching "{query}"</p>
                  <p className="text-xs text-[var(--text-muted)]">Try searching for "Dune", "Coldplay", "Concerts", or "IMAX"</p>
                </div>
              )}

            </div>
          )}

        </div>
      </div>
    </div>
  );
};
