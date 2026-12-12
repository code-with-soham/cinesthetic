import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useBooking } from '../context/BookingContext';
import { Movie } from '../types';
import { Ticket, Heart } from 'lucide-react';
import { formatCardGenres } from '../utils/responsive';
import { RatingBadge } from './Rating';

interface MovieCardProps {
  movie: Movie;
  badgeText?: string;
  index?: number;
}

const FALLBACK_POSTERS: Record<string, string> = {
  'dune-part-two': 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1000&auto=format&fit=crop',
  'oppenheimer': 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?q=80&w=1000&auto=format&fit=crop',
  'interstellar': 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=1000&auto=format&fit=crop',
  'the-dark-knight': 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?q=80&w=1000&auto=format&fit=crop',
  'the-batman': 'https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?q=80&w=1000&auto=format&fit=crop',
  'parasite': 'https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=1000&auto=format&fit=crop',
  'spider-man-across-the-spider-verse': 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?q=80&w=1000&auto=format&fit=crop',
  'avatar-the-way-of-water': 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=1000&auto=format&fit=crop',
  'closet': 'https://images.unsplash.com/photo-1509281373149-e957c6296406?q=80&w=1000&auto=format&fit=crop',
};

export const MovieCard: React.FC<MovieCardProps> = ({ movie, badgeText, index = 0 }) => {
  const { setViewState, startBooking, savedItemIds, toggleFavorite } = useBooking();
  const isSaved = savedItemIds.includes(movie.id);
  const [imgSrc, setImgSrc] = useState(movie.poster);

  useEffect(() => {
    setImgSrc(movie.poster);
  }, [movie.poster]);

  const handleImageError = () => {
    const fallback = FALLBACK_POSTERS[movie.id] || 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=1000&auto=format&fit=crop';
    if (imgSrc !== fallback) {
      setImgSrc(fallback);
    }
  };

  const openDetails = () => setViewState({ type: 'movie-detail', movieId: movie.id });
  const genreLine = formatCardGenres(movie.genre, 2);

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-30px' }}
      transition={{ duration: 0.35, delay: (index % 6) * 0.03, ease: [0.21, 0.47, 0.32, 0.98] }}
      className="group relative rounded-[14px] md:rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] overflow-hidden transition-colors duration-200 hover:border-[var(--border-strong)] flex flex-col h-full min-w-0 isolate"
    >
      {/* Poster Image Container (2:3 Aspect Ratio — Visual Priority) */}
      <div
        onClick={openDetails}
        className="relative w-full aspect-[2/3] overflow-hidden rounded-t-[14px] md:rounded-t-card bg-zinc-900 cursor-pointer isolate"
      >
        <img
          src={imgSrc}
          alt={movie.title}
          referrerPolicy="no-referrer"
          decoding="async"
          onError={handleImageError}
          className="w-full h-full object-cover [@media(hover:hover)]:group-hover:scale-104 transition-transform duration-500 ease-out"
          loading="lazy"
        />

        {/* Subtle Bottom Scrim for Depth */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25 opacity-75" />

        {/* Top Bar: Minimal Rating & Accessible Favorite */}
        <div className="absolute top-2 left-2 right-2 flex items-center justify-between z-10 pointer-events-none">
          <div className="flex items-center gap-1 min-w-0">
            <RatingBadge
              value={movie.rating > 0 ? movie.rating : movie.tmdbRating?.score}
              maxScale={10}
              variant="overlay"
            />
            {badgeText && (
              <span className="px-1.5 py-0.5 rounded-badge bg-black/70 backdrop-blur-sm border border-white/10 text-zinc-200 text-[10px] truncate">
                {badgeText}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(movie.id);
            }}
            className={`min-w-[34px] min-h-[34px] rounded-circle backdrop-blur-sm transition-colors cursor-pointer pointer-events-auto flex items-center justify-center shrink-0 ${
              isSaved
                ? 'bg-[var(--brand-orange)] text-black'
                : 'bg-black/55 text-zinc-200 hover:text-white hover:bg-black/75'
            }`}
            aria-label={isSaved ? `Remove ${movie.title} from wishlist` : `Save ${movie.title} to wishlist`}
            aria-pressed={isSaved}
          >
            <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Desktop Hover Overlay — Quiet, Focused Quick Actions */}
        <div className="hidden [@media(hover:hover)]:flex absolute inset-0 rounded-t-card bg-black/70 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex-col items-center justify-center p-4 gap-2 z-20">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              startBooking(movie, 'movie');
            }}
            className="w-full py-2.5 px-3 rounded-button bg-[var(--brand-orange)] text-black type-button text-xs sm:text-[13px] flex items-center justify-center gap-1.5 hover:bg-[var(--brand-orange-hover)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Ticket className="w-3.5 h-3.5 fill-current shrink-0" />
            <span>Book Tickets</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openDetails();
            }}
            className="w-full py-2 px-3 rounded-button bg-white/12 hover:bg-white/20 text-zinc-100 font-medium text-xs transition-colors cursor-pointer"
          >
            Details
          </button>
        </div>
      </div>

      {/* Minimal Card Caption: Title + Concise Unboxed Genre */}
      <div className="p-2.5 xs:p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-1.5 min-w-0">
        <button
          type="button"
          onClick={openDetails}
          className="text-left cursor-pointer space-y-0.5 min-w-0"
        >
          <h3 className="type-card-title text-[13.5px] sm:text-[15px] text-[var(--text-primary)] group-hover:text-[var(--brand-orange)] transition-colors line-clamp-1">
            {movie.title}
          </h3>
          {genreLine && (
            <p className="text-[11.5px] sm:text-xs text-[var(--text-muted)] line-clamp-1">
              {genreLine}
            </p>
          )}
        </button>

        {/* Quiet 1-Tap Touch Booking Link (no noisy orange fill wall on mobile grids) */}
        <div className="flex [@media(hover:hover)]:hidden items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => startBooking(movie, 'movie')}
            className="text-xs font-medium text-[var(--brand-orange)] hover:text-[var(--brand-orange-hover)] py-1 pr-2 cursor-pointer inline-flex items-center gap-1"
            aria-label={`Book tickets for ${movie.title}`}
          >
            <span>Book tickets</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
};
