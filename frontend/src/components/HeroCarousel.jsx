import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform, useReducedMotion } from 'motion/react';
import { useBooking } from '../context/BookingContext.jsx';
import { Play, Ticket, ChevronRight, ChevronLeft } from 'lucide-react';
import { formatCardGenres } from '../utils/responsive.js';
import { RatingBadge } from './Rating/index.js';

export const HeroCarousel = () => {
  const { movies, startBooking, setViewState, setTrailerModalUrl } = useBooking();
  const featuredMovies = movies.filter((m) => m.featured).sort((a,b) => (a.featureOrder || 99) - (b.featureOrder || 99));
  const [currentIndex, setCurrentIndex] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  const containerRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? ['0%', '0%'] : ['0%', '14%']);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.9], prefersReducedMotion ? [1, 1] : [1, 0.15]);

  useEffect(() => {
    if (featuredMovies.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % featuredMovies.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [featuredMovies.length]);

  const current = featuredMovies[currentIndex] || movies[0];

  if (!current) {
    return (
      <section id="hero-section" ref={containerRef} className="cine-hero" aria-busy="true">
        <div className="cine-container cine-hero-content">
          <p className="type-meta" style={{ color: '#a1a1aa' }}>
            Loading featured screenings...
          </p>
        </div>
      </section>
    );
  }

  const handlePrev = () => {
    const count = featuredMovies.length || 1;
    setCurrentIndex((prev) => (prev - 1 + count) % count);
  };

  const handleNext = () => {
    const count = featuredMovies.length || 1;
    setCurrentIndex((prev) => (prev + 1) % count);
  };

  const formats = Array.isArray(current.formats) ? current.formats : [];
  const primaryFormat = formats.find((fmt) => !fmt.toLowerCase().includes('dolby')) || formats[0];
  const heroGenres = formatCardGenres(current.genre, 2);

  return (
    <section id="hero-section" ref={containerRef} className="cine-hero">
      <motion.div style={{ y: bgY }} className="cine-hero-backdrop">
        <AnimatePresence mode="wait">
          <motion.img
            key={`${current.id}-bg`}
            src={current.backdrop || current.poster}
            alt={current.title}
            referrerPolicy="no-referrer"
            initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.04 }}
            animate={{ opacity: 0.96, scale: prefersReducedMotion ? 1 : 1.01 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
          />
        </AnimatePresence>
        <div className="cine-hero-scrim-bottom" />
        <div className="cine-hero-scrim-side" />
        <div className="cine-hero-fade-edge" />
      </motion.div>

      <motion.div
        style={{ opacity: contentOpacity }}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="cine-container cine-hero-content"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="cine-hero-grid"
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem', minWidth: 0 }}>
              <div className="cine-hero-meta">
                {current.rating > 0 ? <RatingBadge value={current.rating} maxScale={10} variant="inline" size="md" />
                  : <span>{current.originalLanguage || current.language[0]} · {current.certification || current.releaseYear}</span>}
                {heroGenres && (
                  <>
                    <span style={{ color: 'rgba(255,255,255,0.35)' }} aria-hidden="true">·</span>
                    <span>{heroGenres}</span>
                  </>
                )}
                {current.duration && (
                  <>
                    <span style={{ color: 'rgba(255,255,255,0.35)' }} aria-hidden="true">·</span>
                    <span>{current.duration}</span>
                  </>
                )}
                {primaryFormat && (
                  <>
                    <span style={{ color: 'rgba(255,255,255,0.35)' }} aria-hidden="true">·</span>
                    <span style={{ color: '#e4e4e7' }}>{primaryFormat}</span>
                  </>
                )}
              </div>

              <h1 className="type-hero" style={{ color: '#ffffff' }}>
                <button
                  type="button"
                  onClick={() => setViewState({ type: 'movie-detail', movieId: current.id })}
                  className="cine-hero-title-btn"
                >
                  {current.title.split(':')[0]}
                  {current.title.includes(':') && (
                    <span className="cine-hero-subtitle">{current.title.split(':')[1]}</span>
                  )}
                </button>
              </h1>

              <p className="type-body cine-line-clamp-2" style={{ color: '#d4d4d8', maxWidth: '36rem' }}>
                {current.synopsis}
              </p>

              <div className="cine-hero-actions">
                <button
                  type="button"
                  onClick={() => startBooking(current, 'movie')}
                  className="cine-btn cine-btn-primary"
                  style={{ minHeight: '44px', fontSize: '0.875rem', paddingInline: '1.35rem' }}
                >
                  <Ticket size={16} fill="currentColor" />
                  <span>{current.scheduled ? 'Book Tickets' : 'Explore film'}</span>
                </button>

                {current.trailerUrl && <button
                  type="button"
                  onClick={() => setTrailerModalUrl(current.trailerUrl)}
                  className="cine-btn cine-btn-glass"
                  style={{ minHeight: '44px', fontSize: '0.875rem', paddingInline: '1.125rem' }}
                >
                  <Play size={14} fill="currentColor" style={{ color: 'var(--brand-orange)' }} />
                  <span>Trailer</span>
                </button>}

                {current.scheduled && <button
                  type="button"
                  onClick={() => setViewState({ type: 'movie-detail', movieId: current.id })}
                  className="cine-header-btn--desktop-only cine-btn cine-btn-ghost"
                  style={{ minHeight: '44px', fontSize: '0.875rem', color: '#d4d4d8' }}
                >
                  Details
                </button>}
              </div>

              {featuredMovies.length > 1 && (
                <div className="cine-hero-mobile-dots">
                  {featuredMovies.map((m, idx) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      className="cine-hero-dot-btn"
                      aria-label={`View ${m.title}`}
                    >
                      <span
                        className={`cine-hero-dot ${idx === currentIndex ? 'cine-hero-dot--active' : ''}`}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="cine-hero-poster-col">
              <motion.button
                type="button"
                onClick={() => setViewState({ type: 'movie-detail', movieId: current.id })}
                whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                className="cine-hero-poster-card"
                aria-label={`View full details for ${current.title}`}
              >
                <img
                  src={current.poster}
                  alt={current.title}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (e.currentTarget.src !== current.backdrop && current.backdrop) {
                      e.currentTarget.src = current.backdrop;
                    }
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(to top, rgba(0,0,0,0.75), transparent, transparent)',
                    opacity: 0.7,
                  }}
                />
              </motion.button>

              {featuredMovies.length > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="cine-hero-nav-arrow"
                    aria-label="Previous Featured Film"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', paddingInline: '0.25rem' }}>
                    {featuredMovies.map((m, idx) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setCurrentIndex(idx)}
                        className="cine-hero-dot-btn"
                        aria-label={`Slide ${idx + 1}: ${m.title}`}
                      >
                        <span
                          className={`cine-hero-dot ${idx === currentIndex ? 'cine-hero-dot--active' : ''}`}
                        />
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleNext}
                    className="cine-hero-nav-arrow"
                    aria-label="Next Featured Film"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </section>
  );
};
