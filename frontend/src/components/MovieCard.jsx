import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useBooking } from '../context/BookingContext.jsx';
import { Ticket, Heart } from 'lucide-react';
import { formatCardGenres } from '../utils/responsive.js';
import { RatingBadge } from './Rating/index.js';



export const MovieCard = ({ movie, badgeText, index = 0 }) => {
  const { setViewState, startBooking, savedItemIds, toggleFavorite } = useBooking();
  const isSaved = savedItemIds.includes(movie.id);
  const [imgSrc, setImgSrc] = useState(movie.poster);

  useEffect(() => {
    setImgSrc(movie.poster);
  }, [movie.poster]);

  const handleImageError = () => {
    const fallback = movie.backdrop;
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
      className="cine-media-card"
    >
      <div onClick={openDetails} className="cine-media-poster-wrap">
        <img
          src={imgSrc}
          alt={movie.title}
          referrerPolicy="no-referrer"
          decoding="async"
          onError={handleImageError}
          className="cine-media-poster-img"
          loading="lazy"
        />

        <div className="cine-media-scrim" />

        <div className="cine-media-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', minWidth: 0 }}>
            <RatingBadge
              value={movie.rating > 0 ? movie.rating : movie.tmdbRating?.score}
              maxScale={10}
              variant="overlay"
            />
            {badgeText && (
              <span
                className="cine-truncate"
                style={{
                  padding: '0.125rem 0.375rem',
                  borderRadius: 'var(--radius-badge)',
                  backgroundColor: 'rgba(0,0,0,0.72)',
                  backdropFilter: 'blur(6px)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: '#e4e4e7',
                  fontSize: '10px',
                }}
              >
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
            className={`cine-fav-btn ${isSaved ? 'cine-fav-btn--saved' : ''}`}
            aria-label={isSaved ? `Remove ${movie.title} from wishlist` : `Save ${movie.title} to wishlist`}
            aria-pressed={isSaved}
          >
            <Heart size={14} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>

        <div className="cine-hover-overlay">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              startBooking(movie, 'movie');
            }}
            className="cine-btn cine-btn-primary"
            style={{ width: '100%', minHeight: '38px', fontSize: '12.5px' }}
          >
            <Ticket size={14} fill="currentColor" />
            <span>{movie.scheduled ? 'Book tickets' : 'View details'}</span>
          </button>

          {movie.scheduled && <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openDetails();
            }}
            className="cine-btn cine-btn-glass"
            style={{ width: '100%', minHeight: '34px', fontSize: '12px' }}
          >
            Details
          </button>}
        </div>
      </div>

      <div className="cine-media-caption">
        <button
          type="button"
          onClick={openDetails}
          style={{ textAlign: 'left', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}
        >
          <h3 className="type-card-title cine-media-title cine-line-clamp-1">{movie.title}</h3>
          {genreLine && (
            <p className="cine-line-clamp-1" style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
              {genreLine}
            </p>
          )}
        </button>

        <div className="cine-touch-book-row">
          <button
            type="button"
            onClick={() => startBooking(movie, 'movie')}
            className="cine-touch-book-link"
            aria-label={`${movie.scheduled ? 'Book tickets for' : 'Details for'} ${movie.title}`}
          >
            <span>{movie.scheduled ? 'Book tickets' : 'View details'}</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
};
