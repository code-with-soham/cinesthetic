import { useEffect, useMemo } from 'react';
import { useBooking } from '../../context/BookingContext.jsx';
import { MapPin, Info, ArrowRight, Film } from 'lucide-react';

import { StartGroup } from '../GroupLinks.jsx';

export const StepDateVenue = ({ onProceedToSeats }) => {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  const {
    bookingItem,
    selectedDate,
    setSelectedDate,
    selectedVenue,
    setSelectedVenue,
    selectedShowtime,
    setSelectedShowtime,
    venues,
    selectedCity,
  } = useBooking();

  const slots = useMemo(() => venues.flatMap(v => v.showtimes)
    .filter(st => st.eventId === bookingItem?.data.id && new Date(st.startTime) > new Date())
    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime)), [venues, bookingItem]);
  const dates = [...new Set(slots.map(st => st.date))].map(full => ({
    full, label: full.split(' ').slice(1).join(' '), day: full.split(' ')[0],
  }));
  const itemVenues = venues.map(venue => ({
    ...venue, showtimes: venue.showtimes.filter(st => slots.includes(st) && st.date === selectedDate),
  })).filter(venue => venue.showtimes.length)
    .sort((a, b) => Number(b.city === selectedCity) - Number(a.city === selectedCity));

  return (
    <div className="cine-container" style={{ paddingBlock: '1.75rem 9rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {slots.length>0 && <StartGroup eventId={bookingItem.data.id}/>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
          <h3 className="cine-section-eyebrow">01 / Select Screening Date</h3>
          <span className="type-meta" style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
            Screening Schedule
          </span>
        </div>

        <div className="cine-date-strip no-scrollbar cine-bleed-x">
          {dates.map((d) => {
            const isSelected = selectedDate === d.full;
            return (
              <button
                key={d.full}
                type="button"
                onClick={() => {
                  setSelectedDate(d.full);
                  setSelectedVenue(null);
                  setSelectedShowtime(null);
                }}
                aria-pressed={isSelected}
                className={`cine-date-pill ${isSelected ? 'cine-date-pill--selected' : ''}`}
              >
                <span
                  className="type-meta"
                  style={{
                    fontSize: '10px',
                    fontWeight: 500,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: isSelected ? 'rgba(0,0,0,0.8)' : 'var(--text-muted)',
                  }}
                >
                  {d.label}
                </span>
                <span style={{ fontWeight: 600, fontSize: '1.375rem', lineHeight: 1, marginTop: '0.25rem' }}>
                  {d.day}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
            borderBottom: '1px solid var(--border-subtle)',
            paddingBottom: '0.75rem',
          }}
        >
          <h3 className="cine-section-eyebrow">
            02 / Available Venues &amp; Showtimes (IST)
          </h3>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}>
            <Info size={14} />
            <span>Showtimes live from venue schedule</span>
          </span>
        </div>

        {itemVenues.length === 0 ? (
          <div className="cine-empty-box">
            <Film size={32} style={{ color: 'var(--text-muted)', opacity: 0.6 }} />
            <p style={{ fontSize: '0.95rem', fontWeight: 500 }}>No venues or showtimes currently scheduled</p>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Administrators can schedule shows in the Admin Studio under Shows &amp; Venues.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {itemVenues.map((venue) => {
              const isVenueSelected = selectedVenue?.id === venue.id;

              return (
                <div
                  key={venue.id}
                  className={`cine-venue-card ${isVenueSelected ? 'cine-venue-card--selected' : ''}`}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', flexWrap: 'wrap' }}>
                        <h4 className="font-display" style={{ fontWeight: 500, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                          {venue.name}
                        </h4>
                        <span className="cine-badge cine-badge-orange">{venue.distance || venue.city}</span>
                      </div>
                      <p style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                        <MapPin size={14} style={{ flexShrink: 0 }} />
                        <span>{venue.address || `${venue.city}, ${venue.state || 'India'}`}</span>
                      </p>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                      {(venue.amenities || []).map((am) => (
                        <span
                          key={am}
                          className="cine-badge cine-badge-muted"
                          style={{ backgroundColor: 'var(--bg-primary)' }}
                        >
                          {am}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
                        Select Preferred Showtime
                      </span>
                      <div className="type-meta" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '10px', color: 'var(--text-muted)' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: 'var(--color-emerald)' }} />
                          Open
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: 'var(--brand-orange)' }} />
                          Filling
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ width: '6px', height: '6px', borderRadius: '999px', backgroundColor: 'var(--color-red)' }} />
                          Few Left
                        </span>
                      </div>
                    </div>

                    {(!venue.showtimes || venue.showtimes.length === 0) ? (
                      <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No shows at this venue yet.</p>
                    ) : (
                      <div className="cine-showtime-grid">
                        {venue.showtimes.map((st) => {
                          const isStSelected = isVenueSelected && selectedShowtime?.id === st.id;

                          let statusBg = 'var(--color-emerald)';
                          let statusText = 'Available';
                          if (st.status === 'filling-fast') {
                            statusBg = 'var(--brand-orange)';
                            statusText = 'Filling Fast';
                          } else if (st.status === 'almost-full') {
                            statusBg = 'var(--color-red)';
                            statusText = 'Almost Full';
                          }

                          return (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => {
                                setSelectedVenue(venue);
                                setSelectedShowtime(st);
                              }}
                              aria-pressed={isStSelected}
                              className={`cine-showtime-btn ${isStSelected ? 'cine-showtime-btn--selected' : ''}`}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '0.5rem' }}>
                                <span className="type-meta" style={{ fontWeight: 500, fontSize: '13px' }}>
                                  {st.time}
                                </span>
                                <span
                                  style={{ width: '8px', height: '8px', borderRadius: '999px', backgroundColor: statusBg, flexShrink: 0 }}
                                  title={statusText}
                                />
                              </div>

                              <span
                                className="type-meta cine-truncate"
                                style={{
                                  fontSize: '11px',
                                  marginTop: '0.25rem',
                                  maxWidth: '100%',
                                  color: isStSelected ? 'rgba(0,0,0,0.82)' : 'var(--text-muted)',
                                }}
                              >
                                {st.format} • ₹{st.price}
                              </span>

                              <span
                                className="type-meta cine-truncate"
                                style={{
                                  fontSize: '10px',
                                  marginTop: '2px',
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.06em',
                                  maxWidth: '100%',
                                  color: isStSelected ? 'rgba(0,0,0,0.72)' : 'var(--text-secondary)',
                                }}
                              >
                                {st.auditorium}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedVenue && selectedShowtime && itemVenues.some(v => v.showtimes.some(st => st.id === selectedShowtime.id)) && (
        <div className="cine-sticky-cta-bar">
          <div
            className="cine-container"
            style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}
          >
            <div style={{ minWidth: 0 }}>
              <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', display: 'block' }}>
                Selected Showtime
              </span>
              <div className="cine-truncate" style={{ fontSize: '13px', fontWeight: 500 }}>
                {selectedVenue.name} —{' '}
                <span style={{ color: 'var(--brand-orange)' }}>
                  {selectedShowtime.time} ({selectedShowtime.format})
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedToSeats}
              className="cine-btn cine-btn-primary cine-btn-primary-glow"
              style={{ minHeight: '46px', paddingInline: '1.5rem', fontSize: '0.875rem' }}
            >
              <span>Select Seats</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
