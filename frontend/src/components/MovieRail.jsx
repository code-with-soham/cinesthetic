import { motion } from 'motion/react';
import { MovieCard } from './MovieCard.jsx';
import { EventCard } from './EventCard.jsx';
import { ArrowRight } from 'lucide-react';

export const MovieRail = ({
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
    ? `cine-scroll-rail no-scrollbar cine-bleed-x ${
        type === 'movie' ? 'cine-scroll-rail--movies' : 'cine-scroll-rail--events'
      }`
    : type === 'movie'
    ? 'cine-movie-grid'
    : 'cine-event-grid';

  const railItemWrapClass =
    type === 'movie' ? 'cine-scroll-rail-item--movie' : 'cine-scroll-rail-item--event';

  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="cine-rail-section"
    >
      <div className="cine-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.125rem' }}>
        <div className="cine-rail-header">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', minWidth: 0 }}>
            <h2 className="type-section-title" style={{ color: 'var(--text-primary)' }}>
              {title}
            </h2>
            {subtitle && (
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', maxWidth: '36rem' }}>
                {subtitle}
              </p>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
            {isMobileRail && items.length > 1 && (
              <span className="cine-rail-swipe-hint" style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                Swipe →
              </span>
            )}
            {onViewAll && (
              <button
                type="button"
                onClick={onViewAll}
                className="cine-header-btn"
                style={{ fontSize: '13px', fontWeight: 500, minHeight: '36px' }}
              >
                <span>View all</span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>

        <div className={containerClass}>
          {items.map((item, idx) => {
            const card =
              type === 'movie' ? (
                <MovieCard key={item.id} movie={item} badgeText={badgeText} index={idx} />
              ) : (
                <EventCard key={item.id} event={item} index={idx} />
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
