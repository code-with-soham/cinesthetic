import { useEffect } from 'react';
import { useBooking } from '../context/BookingContext.jsx';
import { MapPin, Calendar, Ticket, ArrowLeft, Heart } from 'lucide-react';
import { RatingBadge, RatingSection } from './Rating/index.js';
import { computeCommunitySummary } from '../utils/ratings.js';

export const EventDetailView = ({ eventId }) => {
  const { events, startBooking, setViewState, savedItemIds, toggleFavorite, getItemReviews } = useBooking();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [eventId]);

  const event = events.find((e) => e.id === eventId) || events[0];

  if (!event) {
    return (
      <div className="cine-detail-page">
        <div className="cine-container">
          <button
            type="button"
            onClick={() => setViewState({ type: 'home' })}
            className="cine-back-link"
          >
            <ArrowLeft size={16} />
            <span>Back to Live Catalogue</span>
          </button>
          <p className="type-body" style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>
            Event not found or still loading...
          </p>
        </div>
      </div>
    );
  }

  const isSaved = savedItemIds.includes(event.id);
  const communityRating = computeCommunitySummary(getItemReviews(event.id));

  return (
    <div className="cine-detail-page">
      <div className="cine-container" style={{ marginBottom: '1rem' }}>
        <button
          type="button"
          onClick={() => setViewState({ type: 'home' })}
          className="cine-back-link"
        >
          <ArrowLeft size={16} />
          <span>Back to Live Catalogue</span>
        </button>
      </div>

      <div className="cine-detail-hero">
        <div className="cine-detail-hero-bg">
          <img
            src={event.backdrop || event.image}
            alt={event.title}
            referrerPolicy="no-referrer"
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to top, #000000, rgba(0,0,0,0.75), rgba(0,0,0,0.3))',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to right, #000000, rgba(0,0,0,0.65), transparent)',
            }}
          />
        </div>

        <div className="cine-container" style={{ position: 'relative', zIndex: 10 }}>
          <div className="cine-detail-grid cine-detail-grid--event">
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div className="cine-detail-poster-box cine-detail-poster-box--event">
                <img
                  src={event.image}
                  alt={event.title}
                  referrerPolicy="no-referrer"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div
                  className="cine-event-datestamp"
                  style={{
                    position: 'absolute',
                    top: '0.875rem',
                    left: '0.875rem',
                    padding: '0.5rem 0.75rem',
                    borderRadius: 'var(--radius-button)',
                    border: '1px solid rgba(255,255,255,0.2)',
                  }}
                >
                  <span className="font-display" style={{ fontWeight: 600, fontSize: '1.25rem', lineHeight: 1, color: 'var(--brand-orange)' }}>
                    {event.dateDay}
                  </span>
                  <span className="type-meta" style={{ fontSize: '10px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#d4d4d8', marginTop: '2px' }}>
                    {event.dateMonth}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.375rem', minWidth: 0 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                  <span className="cine-badge" style={{ backgroundColor: 'var(--brand-orange)', color: '#000000' }}>
                    {event.category}
                  </span>
                  {event.ageRestriction && <span
                    className="cine-badge"
                    style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.15)' }}
                  >
                    {event.ageRestriction}
                  </span>}
                  {communityRating.count > 0 && communityRating.average !== null && (
                    <RatingBadge
                      value={communityRating.average}
                      maxScale={5}
                      showScale
                      variant="detail"
                      sourceLabel="Community"
                    />
                  )}
                </div>

                <h1 className="type-page-title" style={{ color: '#ffffff' }}>
                  {event.title}
                </h1>
                <p style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--brand-orange)' }}>
                  {event.artist}
                </p>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '1rem',
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 'var(--radius-card)',
                  padding: '1rem',
                  fontSize: '12px',
                  color: '#d4d4d8',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.625rem', minWidth: 0 }}>
                  <Calendar size={16} style={{ color: 'var(--brand-orange)', flexShrink: 0, marginTop: '2px' }} />
                  <div style={{ fontVariantNumeric: 'tabular-nums', minWidth: 0 }}>
                    <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#a1a1aa', display: 'block' }}>
                      Date &amp; Time
                    </span>
                    <span style={{ fontWeight: 500, fontSize: '13px', color: '#ffffff' }}>
                      {event.fullDate}{event.time && ' · ' + event.time}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.625rem', minWidth: 0 }}>
                  <MapPin size={16} style={{ color: 'var(--brand-orange)', flexShrink: 0, marginTop: '2px' }} />
                  <div style={{ minWidth: 0 }}>
                    <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#a1a1aa', display: 'block' }}>
                      Venue Location
                    </span>
                    <span style={{ fontWeight: 500, fontSize: '13px', color: '#ffffff' }}>
                      {event.venueName}, {event.city}
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <h3 className="cine-section-eyebrow">Event Description &amp; Performance Guide</h3>
                <p className="type-body" style={{ color: 'rgba(228, 228, 231, 0.92)' }}>
                  {event.synopsis}
                </p>
              </div>

              <div
                className="cine-detail-desktop-only"
                style={{
                  paddingTop: '1rem',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '1.25rem',
                  borderTop: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <div style={{ fontVariantNumeric: 'tabular-nums' }}>
                  <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#a1a1aa', display: 'block' }}>
                    {event.scheduled ? 'Passes from' : 'CINESTHETIC'}
                  </span>
                  <span style={{ fontWeight: 600, fontSize: '1.875rem', letterSpacing: '-0.02em', color: '#ffffff' }}>
                    {event.scheduled ? '₹' + event.startingPrice : 'No local shows'}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                  <button
                    type="button"
                    disabled={!event.scheduled && !event.sourceUrl}
                    onClick={() => event.scheduled ? startBooking(event, 'event') : window.open(event.sourceUrl, '_blank', 'noopener,noreferrer')}
                    className="cine-btn cine-btn-primary cine-btn-primary-glow"
                    style={{ minHeight: '48px', paddingInline: '1.75rem', fontSize: '0.875rem' }}
                  >
                    <Ticket size={16} fill="currentColor" />
                    <span>{event.scheduled ? 'Select passes' : event.sourceUrl ? 'View source ↗' : 'Schedule pending'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleFavorite(event.id)}
                    aria-label={isSaved ? 'Remove from favorites' : 'Save to favorites'}
                    aria-pressed={isSaved}
                    className={`cine-btn ${isSaved ? 'cine-btn-primary' : 'cine-btn-glass'}`}
                    style={{ minWidth: '48px', minHeight: '48px', padding: 0 }}
                  >
                    <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="cine-container" style={{ paddingTop: '2.5rem' }}>
        <RatingSection
          itemId={event.id}
          itemType="event"
          itemTitle={event.title}
          sectionIndex="01"
        />
      </div>

      <div id="mobile-event-sticky-cta" className="cine-sticky-cta-bar cine-mobile-only-sticky">
        <div className="cine-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
          <div style={{ fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
            <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', display: 'block', lineHeight: 1 }}>
              {event.scheduled ? 'Passes from' : 'CINESTHETIC'}
            </span>
            <span style={{ fontWeight: 600, fontSize: '1.125rem', color: 'var(--text-primary)' }}>
              {event.scheduled ? '₹' + event.startingPrice : 'No local shows'}
            </span>
          </div>

          <button
            type="button"
            disabled={!event.scheduled && !event.sourceUrl}
                    onClick={() => event.scheduled ? startBooking(event, 'event') : window.open(event.sourceUrl, '_blank', 'noopener,noreferrer')}
            className="cine-btn cine-btn-primary cine-btn-primary-glow"
            style={{ flex: 1, minHeight: '46px', fontSize: '0.875rem' }}
          >
            <Ticket size={16} fill="currentColor" />
            <span>{event.scheduled ? 'Select passes' : event.sourceUrl ? 'View source ↗' : 'Schedule pending'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
