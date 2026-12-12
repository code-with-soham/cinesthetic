import React from 'react';
import { motion } from 'motion/react';
import { MovieCard } from './MovieCard';
import { EventCard } from './EventCard';
import { Movie, Event } from '../types';
import { ArrowRight } from 'lucide-react';

interface MovieRailProps {
  id?: string;
  sectionNumber: string;
  title: string;
  subtitle?: string;
  items: (Movie | Event)[];
  type: 'movie' | 'event';
  badgeText?: string;
  onViewAll?: () => void;
  mobileLayout?: 'grid' | 'rail';
}

export const MovieRail: React.FC<MovieRailProps> = ({
  id,
  title,
  subtitle,
  items,
  type,
  badgeText,
  onViewAll,
  mobileLayout = 'grid',
}) => {
  const isMobileRail = mobileLayout === 'rail';

  const containerClass = isMobileRail
    ? type === 'movie'
      ? 'flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3 xs:gap-3.5 cine-bleed-x pb-1.5 md:pb-0 md:mx-0 md:px-0 md:overflow-visible md:grid md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 md:gap-5 lg:gap-6'
      : 'flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3.5 cine-bleed-x pb-1.5 md:pb-0 md:mx-0 md:px-0 md:overflow-visible md:grid md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 md:gap-5 lg:gap-6'
    : type === 'movie'
    ? 'grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 xs:gap-3.5 sm:gap-5 lg:gap-6'
    : 'grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-5 lg:gap-6';

  const railItemWrapClass =
    type === 'movie'
      ? 'w-[52vw] xs:w-[45vw] sm:w-[34vw] max-w-[192px] shrink-0 snap-start md:w-auto md:max-w-none md:shrink'
      : 'w-[70vw] xs:w-[66vw] sm:w-[46vw] max-w-[252px] shrink-0 snap-start md:w-auto md:max-w-none md:shrink';

  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="py-6 sm:py-7 md:py-9 lg:py-10 border-b border-[var(--border-subtle)]/50 scroll-mt-24"
    >
      <div className="cine-container space-y-3.5 sm:space-y-4 md:space-y-5">
        {/* Clean Editorial Section Heading */}
        <div className="flex items-end justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h2 className="type-section-title text-[var(--text-primary)]">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[13px] sm:text-sm text-[var(--text-secondary)] max-w-xl">
                {subtitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isMobileRail && items.length > 1 && (
              <span className="md:hidden text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                Swipe →
              </span>
            )}
            {onViewAll && (
              <button
                type="button"
                onClick={onViewAll}
                className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--brand-orange)] transition-colors group cursor-pointer min-h-[36px]"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </button>
            )}
          </div>
        </div>

        {/* Adaptive Multi-Device Grid / Mobile Horizontal Rail */}
        <div className={containerClass}>
          {items.map((item, idx) => {
            const card =
              type === 'movie' ? (
                <MovieCard key={item.id} movie={item as Movie} badgeText={badgeText} index={idx} />
              ) : (
                <EventCard key={item.id} event={item as Event} index={idx} />
              );

            if (isMobileRail) {
              return (
                <div key={item.id} className={railItemWrapClass}>
                  {card}
                </div>
              );
            }
            return card;
          })}
        </div>
      </div>
    </motion.section>
  );
};
