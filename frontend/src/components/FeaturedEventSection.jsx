import { motion } from 'motion/react';
import { useBooking } from '../context/BookingContext.jsx';
import { Ticket } from 'lucide-react';

export const FeaturedEventSection = ({ id, event }) => {
  const { startBooking, setViewState } = useBooking();

  if (!event) return null;

  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="cine-rail-section"
    >
      <div className="cine-container">
        <div className="cine-featured-card">
          <button
            type="button"
            onClick={() => setViewState({ type: 'event-detail', eventId: event.id })}
            className="cine-featured-media-btn"
            aria-label={`View details for ${event.title}`}
          >
            <img
              src={event.backdrop || event.image}
              alt={event.title}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(to top, rgba(0,0,0,0.5), transparent, transparent)',
              }}
            />
          </button>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minWidth: 0 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <p style={{ fontSize: '12px', fontWeight: 500, color: 'var(--brand-orange)' }}>
                {event.scheduled ? 'Featured Live' : 'In the spotlight'}
              </p>
              <button
                type="button"
                onClick={() => setViewState({ type: 'event-detail', eventId: event.id })}
                style={{ textAlign: 'left', cursor: 'pointer' }}
              >
                <h2 className="type-section-title" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                  {event.title}
                </h2>
              </button>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                {event.artist} · {event.fullDate}
              </p>
            </div>

            <p className="type-body cine-line-clamp-2" style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              {event.synopsis}
            </p>

            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              {event.venueName}, {event.city}{event.time && ' · ' + event.time}
            </p>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                paddingTop: '0.75rem',
                borderTop: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ fontVariantNumeric: 'tabular-nums' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>
                  {event.scheduled ? 'From' : 'Explore'}
                </span>
                <span style={{ fontWeight: 600, fontSize: '1.25rem', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
                  {event.scheduled ? '₹' + event.startingPrice : event.category === 'experiences' ? 'Curated' : event.category === 'comedy' ? 'Comedy' : 'Concerts'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => startBooking(event, 'event')}
                className="cine-btn cine-btn-primary"
                style={{ minHeight: '42px', fontSize: '0.875rem', paddingInline: '1.25rem' }}
              >
                <Ticket size={16} fill="currentColor" />
                <span>{event.scheduled ? 'Get tickets' : 'View details'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
};
