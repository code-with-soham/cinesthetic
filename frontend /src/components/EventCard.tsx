import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useBooking } from '../context/BookingContext';
import { Event } from '../types';
import { Ticket, Heart } from 'lucide-react';
import { computeCommunitySummary } from '../utils/ratings';
import { RatingBadge } from './Rating';

interface EventCardProps {
  event: Event;
  index?: number;
}

const FALLBACK_EVENT_IMAGE =
  'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?q=80&w=1000&auto=format&fit=crop';

export const EventCard: React.FC<EventCardProps> = ({ event, index = 0 }) => {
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
      className="group relative rounded-[14px] md:rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] overflow-hidden transition-colors duration-200 hover:border-[var(--border-strong)] flex flex-col h-full min-w-0 isolate"
    >
      {/* Event Image Banner (4:5 Ratio) */}
      <div
        onClick={openDetails}
        className="relative w-full aspect-[4/5] overflow-hidden rounded-t-[14px] md:rounded-t-card bg-zinc-900 cursor-pointer isolate"
      >
        <img
          src={imgSrc}
          alt={event.title}
          referrerPolicy="no-referrer"
          decoding="async"
          onError={() => {
            if (imgSrc !== FALLBACK_EVENT_IMAGE) setImgSrc(FALLBACK_EVENT_IMAGE);
          }}
          className="w-full h-full object-cover [@media(hover:hover)]:group-hover:scale-104 transition-transform duration-500 ease-out"
          loading="lazy"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/25 opacity-75" />

        {/* Top Bar: Quiet Date Stamp & Favorite Button */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between z-10 pointer-events-none">
          <div className="flex flex-col items-center justify-center px-2 py-1 rounded-badge bg-black/75 backdrop-blur-sm text-white tabular-nums">
            <span className="font-display font-semibold text-sm leading-none text-[var(--brand-orange)]">
              {event.dateDay}
            </span>
            <span className="font-mono text-[9px] font-medium uppercase tracking-[0.06em] text-zinc-300 mt-0.5">
              {event.dateMonth}
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(event.id);
            }}
            className={`min-w-[34px] min-h-[34px] rounded-circle backdrop-blur-sm transition-colors cursor-pointer pointer-events-auto flex items-center justify-center shrink-0 ${
              isSaved
                ? 'bg-[var(--brand-orange)] text-black'
                : 'bg-black/55 text-zinc-200 hover:text-white hover:bg-black/75'
            }`}
            aria-label={isSaved ? `Remove ${event.title} from favorites` : `Save ${event.title} to favorites`}
            aria-pressed={isSaved}
          >
            <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Community Rating Overlay — Shown ONLY when genuine community ratings exist */}
        {communityRating.count > 0 && communityRating.average !== null && (
          <div className="absolute bottom-2.5 left-2.5 z-10 pointer-events-none">
            <RatingBadge value={communityRating.average} maxScale={5} variant="overlay" />
          </div>
        )}

        {/* Desktop Hover Overlay */}
        <div className="hidden [@media(hover:hover)]:flex absolute inset-0 rounded-t-card bg-black/70 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex-col items-center justify-center p-4 gap-2 z-20">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              startBooking(event, 'event');
            }}
            className="w-full py-2.5 px-3 rounded-button bg-[var(--brand-orange)] text-black type-button text-[13px] flex items-center justify-center gap-1.5 hover:bg-[var(--brand-orange-hover)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Ticket className="w-3.5 h-3.5 fill-current shrink-0" />
            <span>Get Tickets</span>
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

      {/* Concise Editorial Info Below Image */}
      <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between gap-2 min-w-0">
        <button
          type="button"
          onClick={openDetails}
          className="text-left cursor-pointer space-y-0.5 min-w-0"
        >
          <h3 className="type-card-title text-[14px] sm:text-[15px] text-[var(--text-primary)] group-hover:text-[var(--brand-orange)] transition-colors line-clamp-1">
            {event.title}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] truncate capitalize">
            {event.artist} · {event.category}
          </p>
        </button>

        <div className="flex items-center justify-between gap-2 pt-1 text-xs tabular-nums">
          <span className="text-[var(--text-muted)] truncate">{event.city}</span>
          <span className="font-sans font-semibold text-[13px] text-[var(--text-primary)] shrink-0">
            ₹{event.startingPrice}
          </span>
        </div>

        {/* Quiet 1-Tap Touch Booking Link */}
        <div className="flex [@media(hover:hover)]:hidden items-center pt-0.5">
          <button
            type="button"
            onClick={() => startBooking(event, 'event')}
            className="text-xs font-medium text-[var(--brand-orange)] hover:text-[var(--brand-orange-hover)] py-1 pr-2 cursor-pointer inline-flex items-center gap-1"
            aria-label={`Get tickets for ${event.title}`}
          >
            <span>Get tickets</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
};
