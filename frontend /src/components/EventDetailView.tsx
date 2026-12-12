import React, { useEffect } from 'react';
import { useBooking } from '../context/BookingContext';
import { MapPin, Calendar, Ticket, ArrowLeft, Heart } from 'lucide-react';
import { RatingBadge, RatingSection } from './Rating';
import { computeCommunitySummary } from '../utils/ratings';

interface EventDetailViewProps {
  eventId: string;
}

export const EventDetailView: React.FC<EventDetailViewProps> = ({ eventId }) => {
  const { events, startBooking, setViewState, savedItemIds, toggleFavorite, getItemReviews } = useBooking();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [eventId]);

  const event = events.find((e) => e.id === eventId) || events[0];
  const isSaved = savedItemIds.includes(event.id);
  const communityRating = computeCommunitySummary(getItemReviews(event.id));

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] pt-16 sm:pt-20 md:pt-24 pb-28 md:pb-20">
      
      {/* Back Button */}
      <div className="cine-container mb-3 md:mb-6">
        <button
          onClick={() => setViewState({ type: 'home' })}
          className="inline-flex items-center gap-2 type-nav text-[var(--text-secondary)] hover:text-[var(--brand-orange)] transition-colors cursor-pointer min-h-[40px] pr-2"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Back to Live Catalogue</span>
        </button>
      </div>

      {/* Hero Backdrop Banner */}
      <div className="relative w-full overflow-hidden bg-black py-6 sm:py-8 md:py-10 lg:py-12 border-y border-[var(--border-subtle)]">
        <div className="absolute inset-0 z-0 opacity-45">
          <img
            src={event.backdrop || event.image}
            alt={event.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/75 to-black/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/65 to-transparent" />
        </div>

        <div className="relative z-10 cine-container">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-start">
            
            {/* Left Image Card */}
            <div className="md:col-span-5 lg:col-span-4 flex justify-center md:block">
              <div className="relative w-52 xs:w-60 sm:w-64 md:w-full aspect-[4/5] rounded-card overflow-hidden isolate border border-white/20 shadow-2xl">
                <img
                  src={event.image}
                  alt={event.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3.5 left-3.5 flex flex-col items-center justify-center px-3 py-2 rounded-button bg-black/80 border border-white/20 text-white tabular-nums">
                  <span className="font-display font-semibold text-xl leading-none text-[var(--brand-orange)]">{event.dateDay}</span>
                  <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-zinc-300 mt-0.5">{event.dateMonth}</span>
                </div>
              </div>
            </div>

            {/* Right Details */}
            <div className="md:col-span-7 lg:col-span-8 space-y-5 sm:space-y-6 min-w-0">
              
              <div className="space-y-2.5 text-center md:text-left">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <span className="px-2.5 py-1 rounded-badge bg-[var(--brand-orange)] text-black font-mono font-medium text-[11px] uppercase tracking-[0.08em]">
                    {event.category}
                  </span>
                  <span className="px-2.5 py-1 rounded-badge bg-white/10 text-white/95 font-mono text-[11px] tracking-[0.04em] border border-white/15">
                    {event.ageRestriction}
                  </span>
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

                <h1 className="type-page-title text-white">
                  {event.title}
                </h1>
                <p className="text-sm sm:text-base font-medium text-[var(--brand-orange)]">
                  Featuring: {event.artist}
                </p>
              </div>

              {/* Event Specs Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 bg-white/5 border border-white/10 rounded-card p-4 text-xs text-zinc-300">
                <div className="flex items-start gap-2.5 min-w-0">
                  <Calendar className="w-4 h-4 text-[var(--brand-orange)] shrink-0 mt-0.5" />
                  <div className="tabular-nums min-w-0">
                    <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-zinc-400 block">Date & Time</span>
                    <span className="font-sans font-medium text-[13px] text-white break-words">{event.fullDate} @ {event.time}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 min-w-0">
                  <MapPin className="w-4 h-4 text-[var(--brand-orange)] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-zinc-400 block">Venue Location</span>
                    <span className="font-sans font-medium text-[13px] text-white break-words">{event.venueName}, {event.city}</span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <h3 className="text-[11px] font-mono font-medium uppercase tracking-[0.12em] text-[var(--brand-orange)]">
                  Event Description & Performance Guide
                </h3>
                <p className="type-body text-zinc-200/90">
                  {event.synopsis}
                </p>
              </div>

              {/* Price & CTA (Hidden below md where sticky thumb-zone bar anchors price & Select Passes CTA) */}
              <div className="hidden md:flex pt-4 flex-wrap items-center gap-5 border-t border-white/10">
                <div className="tabular-nums">
                  <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-zinc-400 block">Passes starting at</span>
                  <span className="font-sans font-semibold text-3xl tracking-[-0.02em] text-white">
                    ₹{event.startingPrice}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => startBooking(event, 'event')}
                    className="px-7 py-3.5 min-h-[48px] rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-sm flex items-center justify-center gap-2 transition-all shadow-[0_0_25px_rgba(255,77,0,0.5)] cursor-pointer hover:scale-[1.02] whitespace-nowrap"
                  >
                    <Ticket className="w-4 h-4 fill-current shrink-0" />
                    <span>Select Tickets & Passes</span>
                  </button>

                  <button
                    onClick={() => toggleFavorite(event.id)}
                    aria-label={isSaved ? 'Remove from favorites' : 'Save to favorites'}
                    aria-pressed={isSaved}
                    className={`min-w-[48px] min-h-[48px] rounded-button border transition-all cursor-pointer flex items-center justify-center shrink-0 ${
                      isSaved
                        ? 'bg-[var(--brand-orange)] text-black border-[var(--brand-orange)]'
                        : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>

            </div>

          </div>
        </div>
      </div>

      {/* Community Ratings & Reviews Section */}
      <div className="cine-container pt-8 sm:pt-10 md:pt-14">
        <RatingSection
          itemId={event.id}
          itemType="event"
          itemTitle={event.title}
          sectionIndex="01"
        />
      </div>

      {/* Mobile Sticky Bottom Booking Bar (< 768px) */}
      <div
        id="mobile-event-sticky-cta"
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-[var(--surface-card)]/95 backdrop-blur-lg border-t border-[var(--border-strong)] py-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] shadow-[0_-8px_24px_rgba(0,0,0,0.65)]"
      >
        <div className="cine-container flex items-center justify-between gap-3">
          <div className="tabular-nums shrink-0">
            <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-[var(--text-muted)] block leading-none">
              Passes from
            </span>
            <span className="font-sans font-semibold text-lg text-[var(--text-primary)]">
              ₹{event.startingPrice}
            </span>
          </div>

          <button
            type="button"
            onClick={() => startBooking(event, 'event')}
            className="flex-1 min-h-[46px] px-5 py-3 rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-[0_0_20px_rgba(255,77,0,0.4)] cursor-pointer whitespace-nowrap"
          >
            <Ticket className="w-4 h-4 fill-current shrink-0" />
            <span>Select Passes</span>
          </button>
        </div>
      </div>

    </div>
  );
};
