import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useBooking } from '../context/BookingContext.jsx';
import { Ticket, Heart } from 'lucide-react';
import { formatCardGenres } from '../utils/responsive.js';
import { RatingBadge } from './Rating/index.js';

const FALLBACK_POSTERS = {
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

export const MovieCard = ({ movie, badgeText, index = 0 }) => {
  const { setViewState, startBooking, savedItemIds, toggleFavorite } = useBooking();
  const isSaved = savedItemIds.includes(movie.id);
  const [imgSrc, setImgSrc] = useState(movie.poster);

  useEffect(() => {
    setImgSrc(movie.poster);
  }, [movie.poster]);

  const handleImageError = () => {
    const fallback =
      FALLBACK_POSTERS[movie.id] ||
      'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=1000&auto=format&fit=crop';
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
            <span>Book Tickets</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openDetails();
            }}
            className="cine-btn cine-btn-glass"
            style={{ width: '100%', minHeight: '34px', fontSize: '12px' }}
          >
            Details
          </button>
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
