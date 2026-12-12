import React from 'react';
import { motion } from 'motion/react';
import { useBooking } from '../context/BookingContext';
import { Event } from '../types';
import { Ticket } from 'lucide-react';

interface FeaturedEventSectionProps {
  id?: string;
  event: Event;
}

export const FeaturedEventSection: React.FC<FeaturedEventSectionProps> = ({ id, event }) => {
  const { startBooking, setViewState } = useBooking();

  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="py-6 sm:py-8 md:py-10 border-b border-[var(--border-subtle)]/50 scroll-mt-24"
    >
      <div className="cine-container">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-8 items-center rounded-[14px] md:rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] overflow-hidden p-4 sm:p-5 md:p-6 lg:p-8">
          {/* Left Artwork */}
          <button
            type="button"
            onClick={() => setViewState({ type: 'event-detail', eventId: event.id })}
            className="md:col-span-6 lg:col-span-7 relative aspect-[16/10] md:aspect-[16/10] rounded-input overflow-hidden group cursor-pointer w-full text-left isolate"
            aria-label={`View details for ${event.title}`}
          >
            <img
              src={event.backdrop || event.image}
              alt={event.title}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          </button>

          {/* Right Concise Details */}
          <div className="md:col-span-6 lg:col-span-5 space-y-3.5 md:space-y-4 min-w-0">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[var(--brand-orange)]">
                Featured Live
              </p>
              <button
                type="button"
                onClick={() => setViewState({ type: 'event-detail', eventId: event.id })}
                className="text-left cursor-pointer group"
              >
                <h2 className="type-section-title font-semibold text-[var(--text-primary)] group-hover:text-[var(--brand-orange)] transition-colors">
                  {event.title}
                </h2>
              </button>
              <p className="text-xs sm:text-[13px] text-[var(--text-secondary)]">
                {event.artist} · {event.fullDate}
              </p>
            </div>

            <p className="type-body text-sm text-[var(--text-secondary)] line-clamp-2">
              {event.synopsis}
            </p>

            <p className="text-xs text-[var(--text-muted)]">
              {event.venueName}, {event.city} · {event.time}
            </p>

            <div className="flex items-center justify-between gap-4 pt-2 border-t border-[var(--border-subtle)]">
              <div className="tabular-nums">
                <span className="text-[11px] text-[var(--text-muted)] block">From</span>
                <span className="font-sans font-semibold text-xl tracking-[-0.02em] text-[var(--text-primary)]">
                  ₹{event.startingPrice}
                </span>
              </div>

              <button
                type="button"
                onClick={() => startBooking(event, 'event')}
                className="px-5 py-2.5 min-h-[42px] rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Ticket className="w-4 h-4 fill-current shrink-0" />
                <span>Get Tickets</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
};
