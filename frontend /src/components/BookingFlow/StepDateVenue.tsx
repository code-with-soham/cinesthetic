import React, { useEffect } from 'react';
import { useBooking } from '../../context/BookingContext';
import { MapPin, Info, ArrowRight } from 'lucide-react';

interface StepDateVenueProps {
  onProceedToSeats: () => void;
}

export const StepDateVenue: React.FC<StepDateVenueProps> = ({ onProceedToSeats }) => {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  const {
    selectedDate,
    setSelectedDate,
    selectedVenue,
    setSelectedVenue,
    selectedShowtime,
    setSelectedShowtime,
    venues,
    selectedCity
  } = useBooking();

  const dates = [
    { label: 'TODAY', day: '05', full: 'TODAY 05' },
    { label: 'THU', day: '06', full: 'THU 06' },
    { label: 'FRI', day: '07', full: 'FRI 07' },
    { label: 'SAT', day: '08', full: 'SAT 08' },
    { label: 'SUN', day: '09', full: 'SUN 09' },
    { label: 'MON', day: '10', full: 'MON 10' },
    { label: 'TUE', day: '11', full: 'TUE 11' }
  ];

  return (
    <div className="cine-container py-6 sm:py-8 pb-36 sm:pb-28 space-y-6 sm:space-y-8">
      {/* 01. Date Selector Bar */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[11px] font-mono font-medium uppercase tracking-[0.12em] text-[var(--brand-orange)] tabular-nums">
            01 / Select Screening Date
          </h3>
          <span className="text-[11px] font-mono uppercase tracking-[0.1em] text-[var(--text-muted)] tabular-nums shrink-0">
            August 2026
          </span>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar py-2 cine-bleed-x sm:mx-0 sm:px-0">
          {dates.map((d) => {
            const isSelected = selectedDate === d.full;
            return (
              <button
                key={d.full}
                type="button"
                onClick={() => setSelectedDate(d.full)}
                aria-pressed={isSelected}
                className={`flex flex-col items-center justify-center shrink-0 min-w-[68px] xs:min-w-[76px] sm:min-w-[82px] py-3 sm:py-3.5 px-3 sm:px-4 rounded-tab border transition-all cursor-pointer tabular-nums ${
                  isSelected
                    ? 'bg-[var(--brand-orange)] text-black border-[var(--brand-orange)] shadow-[0_0_20px_rgba(255,77,0,0.35)]'
                    : 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className={`text-[10px] font-mono font-medium tracking-[0.08em] uppercase ${isSelected ? 'text-black/80' : 'text-[var(--text-muted)]'}`}>
                  {d.label}
                </span>
                <span className="font-sans font-semibold text-xl sm:text-2xl leading-none mt-1">
                  {d.day}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 02. Venue & Showtime Selection */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-[var(--border-subtle)] pb-3">
          <h3 className="text-[11px] font-mono font-medium uppercase tracking-[0.12em] text-[var(--brand-orange)] tabular-nums">
            02 / Available Cinemas & Showtimes ({selectedCity})
          </h3>
          <span className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>Showtimes adapt to selected date</span>
          </span>
        </div>

        <div className="space-y-4 sm:space-y-6">
          {venues.map((venue) => {
            const isVenueSelected = selectedVenue?.id === venue.id;

            return (
              <div
                key={venue.id}
                className={`rounded-card border transition-all p-4 sm:p-6 space-y-4 ${
                  isVenueSelected
                    ? 'bg-[var(--surface-card)] border-[var(--brand-orange)]/60 shadow-lg'
                    : 'bg-[var(--surface-elevated)]/60 border-[var(--border-subtle)] hover:border-[var(--text-muted)]'
                }`}
              >
                {/* Venue Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                      <h4 className="font-display font-medium text-base sm:text-lg text-[var(--text-primary)]">
                        {venue.name}
                      </h4>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-badge bg-[var(--surface-elevated)] text-[var(--brand-orange)] border border-[var(--border-subtle)] font-medium tabular-nums shrink-0">
                        {venue.distance}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-muted)] flex items-start sm:items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0 mt-0.5 sm:mt-0" />
                      <span>{venue.address}</span>
                    </p>
                  </div>

                  {/* Amenities */}
                  <div className="flex flex-wrap gap-1.5">
                    {venue.amenities.map((am) => (
                      <span
                        key={am}
                        className="px-2 sm:px-2.5 py-1 rounded-badge bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[10px] font-mono text-[var(--text-secondary)]"
                      >
                        {am}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Showtimes Grid */}
                <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--text-muted)]">
                      Select Preferred Showtime
                    </span>
                    <div className="flex items-center gap-3 text-[10px] font-mono text-[var(--text-muted)]">
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Open
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand-orange)]" />
                        Filling
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        Few Left
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:flex lg:flex-wrap gap-2.5 sm:gap-3">
                    {venue.showtimes.map((st) => {
                      const isStSelected = isVenueSelected && selectedShowtime?.id === st.id;

                      let statusColor = 'bg-emerald-500';
                      let statusText = 'Available';

                      if (st.status === 'filling-fast') {
                        statusColor = 'bg-[var(--brand-orange)]';
                        statusText = 'Filling Fast';
                      } else if (st.status === 'almost-full') {
                        statusColor = 'bg-rose-500';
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
                          className={`flex flex-col items-start px-3 sm:px-4 py-3 rounded-button border text-left transition-all cursor-pointer lg:min-w-[140px] min-h-[76px] tabular-nums ${
                            isStSelected
                              ? 'bg-[var(--brand-orange)] text-black border-[var(--brand-orange)] shadow-[0_0_20px_rgba(255,77,0,0.35)]'
                              : 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--brand-orange)]/40'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full gap-2">
                            <span className="font-mono font-medium text-xs xs:text-sm">{st.time}</span>
                            <span className={`w-2 h-2 rounded-full shrink-0 ${statusColor}`} title={statusText} />
                          </div>

                          <span className={`text-[11px] font-mono mt-1 truncate max-w-full ${isStSelected ? 'text-black/80' : 'text-[var(--text-muted)]'}`}>
                            {st.format} • ₹{st.price}
                          </span>

                          <span className={`text-[10px] font-mono mt-0.5 uppercase tracking-[0.06em] truncate max-w-full ${isStSelected ? 'text-black/70' : 'text-[var(--text-secondary)]'}`}>
                            {st.auditorium}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sticky Bottom Bar Trigger */}
      {selectedVenue && selectedShowtime && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-[var(--surface-card)]/95 backdrop-blur-md border-t border-[var(--border-strong)] py-3 sm:py-4 pb-safe shadow-2xl animate-in slide-in-from-bottom duration-300">
          <div className="cine-container flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
            <div className="min-w-0">
              <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--text-muted)] block">
                Selected Showtime
              </span>
              <div className="text-xs sm:text-[13px] font-medium text-[var(--text-primary)] tabular-nums truncate">
                {selectedVenue.name} —{' '}
                <span className="text-[var(--brand-orange)]">
                  {selectedShowtime.time} ({selectedShowtime.format})
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedToSeats}
              className="w-full sm:w-auto px-6 sm:px-7 py-3 sm:py-3.5 min-h-[46px] rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-sm flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(255,77,0,0.45)] cursor-pointer shrink-0"
            >
              <span>Select Seats</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
