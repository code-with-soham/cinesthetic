import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useBooking } from '../context/BookingContext.jsx';
import { Ticket, Heart } from 'lucide-react';
import { computeCommunitySummary } from '../utils/ratings.js';
import { RatingBadge } from './Rating/index.js';



export const EventCard = ({ event, index = 0 }) => {
  const { setViewState, startBooking, savedItemIds, toggleFavorite, getItemReviews } = useBooking();
  const isSaved = savedItemIds.includes(event.id);
  const [imgSrc, setImgSrc] = useState(event.image);
  const communityRating = computeCommunitySummary(getItemReviews(event.id));

  useEffect(() => {
    setImgSrc(event.image);
  }, [event.image]);

  const openDetails = () => setViewState({ type: 'event-detail', eventId: event.id });

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-30px' }}
      transition={{ duration: 0.35, delay: (index % 5) * 0.03, ease: [0.21, 0.47, 0.32, 0.98] }}
      className="cine-media-card"
    >
      <div onClick={openDetails} className="cine-media-poster-wrap cine-media-poster-wrap--event">
        <img
          src={imgSrc}
          alt={event.title}
          referrerPolicy="no-referrer"
          decoding="async"
          onError={() => {
            if (imgSrc !== event.backdrop) setImgSrc(event.backdrop);
          }}
          className="cine-media-poster-img"
          loading="lazy"
        />

        <div className="cine-media-scrim" />

        <div className="cine-media-topbar">
          <div className="cine-event-datestamp">
            <span className="font-display" style={{ fontWeight: 600, fontSize: '0.875rem', lineHeight: 1, color: 'var(--brand-orange)' }}>
              {event.dateDay}
            </span>
            <span className="type-meta" style={{ fontSize: '9px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#d4d4d8', marginTop: '2px' }}>
              {event.dateMonth}
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(event.id);
            }}
            className={`cine-fav-btn ${isSaved ? 'cine-fav-btn--saved' : ''}`}
            aria-label={isSaved ? `Remove ${event.title} from favorites` : `Save ${event.title} to favorites`}
            aria-pressed={isSaved}
          >
            <Heart size={14} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>

        {communityRating.count > 0 && communityRating.average !== null && (
          <div style={{ position: 'absolute', bottom: '0.625rem', left: '0.625rem', zIndex: 10, pointerEvents: 'none' }}>
            <RatingBadge value={communityRating.average} maxScale={5} variant="overlay" />
          </div>
        )}

        <div className="cine-hover-overlay">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              startBooking(event, 'event');
            }}
            className="cine-btn cine-btn-primary"
            style={{ width: '100%', minHeight: '38px', fontSize: '12.5px' }}
          >
            <Ticket size={14} fill="currentColor" />
            <span>{event.scheduled ? 'Get tickets' : 'View details'}</span>
          </button>

          {event.scheduled && <button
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
          <h3 className="type-card-title cine-media-title cine-line-clamp-1">{event.title}</h3>
          <p className="cine-truncate" style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
            {event.artist} · {event.category}
          </p>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', paddingTop: '0.25rem', fontSize: '12px', fontVariantNumeric: 'tabular-nums' }}>
          <span className="cine-truncate" style={{ color: 'var(--text-muted)' }}>
            {event.city}
          </span>
          <span style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)', flexShrink: 0 }}>
            {event.scheduled ? '₹' + event.startingPrice : event.fullDate}
          </span>
        </div>

        <div className="cine-touch-book-row">
          <button
            type="button"
            onClick={() => startBooking(event, 'event')}
            className="cine-touch-book-link"
            aria-label={`${event.scheduled ? 'Get tickets for' : 'Details for'} ${event.title}`}
          >
            <span>{event.scheduled ? 'Get tickets' : 'View details'}</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
};
