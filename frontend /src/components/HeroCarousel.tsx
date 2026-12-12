import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform, useReducedMotion } from 'motion/react';
import { useBooking } from '../context/BookingContext';
import { Play, Ticket, ChevronRight, ChevronLeft } from 'lucide-react';
import { formatCardGenres } from '../utils/responsive';
import { RatingBadge } from './Rating';

export const HeroCarousel: React.FC = () => {
  const { movies, startBooking, setViewState, setTrailerModalUrl } = useBooking();
  const featuredMovies = movies.filter((m) => m.featured);
  const [currentIndex, setCurrentIndex] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  const containerRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? ['0%', '0%'] : ['0%', '14%']);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.9], prefersReducedMotion ? [1, 1] : [1, 0.15]);

  // Auto slide every 7s
  useEffect(() => {
    if (featuredMovies.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % featuredMovies.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [featuredMovies.length]);

  const current = featuredMovies[currentIndex] || movies[0];

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + featuredMovies.length) % featuredMovies.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % featuredMovies.length);
  };

  const primaryFormat = current.formats.find((fmt) => !fmt.toLowerCase().includes('dolby')) || current.formats[0];
  const heroGenres = formatCardGenres(current.genre, 2);

  return (
    <section
      id="hero-section"
      ref={containerRef}
      className="relative w-full min-h-[370px] xs:min-h-[395px] sm:min-h-[430px] md:min-h-[490px] lg:min-h-[min(64vh,580px)] flex items-end overflow-hidden bg-black pb-6 sm:pb-8 md:pb-10 pt-20 sm:pt-24 md:pt-28"
    >
      {/* Background Cinematic Backdrop */}
      <motion.div style={{ y: bgY }} className="absolute inset-0 z-0 bg-black">
        <AnimatePresence mode="wait">
          <motion.img
            key={current.id + '-bg'}
            src={current.backdrop}
            alt={current.title}
            referrerPolicy="no-referrer"
            initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.04 }}
            animate={{ opacity: 0.78, scale: prefersReducedMotion ? 1 : 1.01 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="w-full h-full object-cover object-[center_22%] md:object-center"
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/65 md:via-black/45 to-black/35" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-transparent" />
        <div className="absolute bottom-0 inset-x-0 h-8 bg-gradient-to-b from-transparent to-[var(--bg-primary)]" />
      </motion.div>

      {/* Main Content Container */}
      <motion.div
        style={{ opacity: contentOpacity }}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 cine-container"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-end"
          >
            {/* Left Editorial Content */}
            <div className="md:col-span-8 lg:col-span-8 space-y-3 md:space-y-4 min-w-0">
              {/* Single Quiet Unboxed Metadata Line */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-[13px] text-zinc-300 tabular-nums">
                <RatingBadge
                  value={current.rating}
                  maxScale={10}
                  variant="inline"
                  size="md"
                  className="text-zinc-100"
                />
                {heroGenres && (
                  <>
                    <span className="text-white/35" aria-hidden="true">·</span>
                    <span>{heroGenres}</span>
                  </>
                )}
                <span className="text-white/35" aria-hidden="true">·</span>
                <span>{current.duration}</span>
                {primaryFormat && (
                  <>
                    <span className="text-white/35" aria-hidden="true">·</span>
                    <span className="text-zinc-200">{primaryFormat}</span>
                  </>
                )}
              </div>

              {/* Clean Film Title (tappable to open details) */}
              <h1 className="type-hero text-white">
                <button
                  type="button"
                  onClick={() => setViewState({ type: 'movie-detail', movieId: current.id })}
                  className="text-left hover:text-zinc-200 transition-colors cursor-pointer"
                >
                  {current.title.split(':')[0]}
                  {current.title.includes(':') && (
                    <span className="block font-serif-editorial font-normal text-zinc-300 text-[clamp(1.05rem,2.2vw,1.9rem)] leading-[1.18] tracking-normal mt-0.5">
                      {current.title.split(':')[1]}
                    </span>
                  )}
                </button>
              </h1>

              {/* Short Synopsis Preview */}
              <p className="type-body text-zinc-300 line-clamp-2 max-w-xl">
                {current.synopsis}
              </p>

              {/* Focused Action Row: Primary Book CTA + Quiet Trailer Action */}
              <div className="pt-1 flex items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => startBooking(current, 'movie')}
                  className="px-5 sm:px-6 py-2.5 sm:py-3 min-h-[44px] rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Ticket className="w-4 h-4 fill-current shrink-0" />
                  <span>Book Tickets</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTrailerModalUrl(current.trailerUrl || 'demo')}
                  className="px-4 sm:px-5 py-2.5 sm:py-3 min-h-[44px] rounded-button bg-white/10 hover:bg-white/18 border border-white/15 text-white type-button text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current text-[var(--brand-orange)] shrink-0" />
                  <span>Trailer</span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewState({ type: 'movie-detail', movieId: current.id })}
                  className="hidden sm:inline-flex px-3 py-2.5 min-h-[44px] items-center text-sm font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  Details
                </button>
              </div>

              {/* Minimal Mobile Slide Indicator Dots */}
              <div className="flex md:hidden items-center gap-2 pt-1">
                {featuredMovies.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className="py-1.5 px-0.5 cursor-pointer flex items-center"
                    aria-label={`View ${m.title}`}
                  >
                    <span
                      className={`block h-1.5 rounded-full transition-all ${
                        idx === currentIndex ? 'w-6 bg-[var(--brand-orange)]' : 'w-2 bg-white/30'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Right Hero Poster Preview & Subtle Controls (Tablet & Desktop) */}
            <div className="md:col-span-4 hidden md:flex flex-col items-end space-y-3">
              <motion.button
                type="button"
                onClick={() => setViewState({ type: 'movie-detail', movieId: current.id })}
                whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
                className="relative w-40 lg:w-44 xl:w-48 aspect-[2/3] rounded-card overflow-hidden border border-white/15 shadow-2xl group cursor-pointer text-left isolate"
                aria-label={`View full details for ${current.title}`}
              >
                <img
                  src={current.poster}
                  alt={current.title}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (e.currentTarget.src !== current.backdrop) {
                      e.currentTarget.src = current.backdrop;
                    }
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-70" />
              </motion.button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="w-8 h-8 rounded-circle bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer flex items-center justify-center"
                  aria-label="Previous Featured Film"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-1.5 px-1">
                  {featuredMovies.map((m, idx) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      className="py-1.5 px-0.5 cursor-pointer flex items-center"
                      aria-label={`Slide ${idx + 1}: ${m.title}`}
                    >
                      <span
                        className={`block h-1.5 rounded-full transition-all ${
                          idx === currentIndex ? 'w-5 bg-[var(--brand-orange)]' : 'w-1.5 bg-white/30 hover:bg-white/55'
                        }`}
                      />
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="w-8 h-8 rounded-circle bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer flex items-center justify-center"
                  aria-label="Next Featured Film"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </section>
  );
};
