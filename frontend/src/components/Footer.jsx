import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useBooking } from '../context/BookingContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ShieldCheck, ArrowUp, ArrowUpRight, Twitter, Instagram, Github } from 'lucide-react';

export const Footer = () => {
  const { viewState, setViewState, setSelectedCategory } = useBooking();
  const { isAdmin, openAuthModal } = useAuth();
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 350);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const navigateToSection = (sectionId, category) => {
    if (category) {
      setSelectedCategory(category);
    }
    if (viewState.type !== 'home') {
      setViewState({ type: 'home' });
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 100);
    } else {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  if (
    viewState.type === 'booking-flow' ||
    viewState.type === 'ticket-success' ||
    viewState.type === 'profile' ||
    viewState.type === 'admin'
  ) {
    return null;
  }

  return (
    <footer id="footer-section" className="cine-footer">
      <div className="cine-container">
        <div className="cine-footer-grid">
          <div className="cine-footer-brand-col">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
              <div className="cine-footer-logo-badge">C</div>
              <span className="font-display" style={{ fontWeight: 600, fontSize: '1.125rem', color: 'var(--text-primary)' }}>
                CINESTHETIC<span style={{ color: 'var(--brand-orange)' }}>.</span>
              </span>
            </div>

            <p className="type-body" style={{ fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '28rem' }}>
              The premier entertainment ticketing destination for certified Laser IMAX 3D, Dolby Atmos auditoriums, and curated live cultural performances.
            </p>

            <div className="type-meta" style={{ fontSize: '11px', color: 'var(--text-secondary)', paddingTop: '0.25rem' }}>
              120+ Certified Audiophile Venues Connected
            </div>
          </div>

          <div className="cine-footer-col">
            <h4 className="cine-footer-heading">Browse Screenings</h4>
            <ul className="cine-footer-link-list">
              <li>
                <button
                  type="button"
                  onClick={() => navigateToSection('now-showing-section', 'movies')}
                  className="cine-footer-link"
                >
                  <span>Now Showing in Cinemas</span>
                  <ArrowUpRight size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateToSection('concerts-section', 'concerts')}
                  className="cine-footer-link"
                >
                  <span>Live Concerts & Standup</span>
                  <ArrowUpRight size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateToSection('curated-live-section', 'experiences')}
                  className="cine-footer-link"
                >
                  <span>Curated Live Highlights</span>
                  <ArrowUpRight size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateToSection('coming-soon-section')}
                  className="cine-footer-link"
                >
                  <span>Coming Soon & Pre-Book</span>
                  <ArrowUpRight size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                </button>
              </li>
            </ul>
          </div>

          <div className="cine-footer-col">
            <h4 className="cine-footer-heading">Cinema Formats</h4>
            <ul className="cine-footer-format-list">
              <li className="cine-footer-format-item">
                <span className="cine-footer-dot" />
                <span>IMAX with Laser 3D (4K Twin)</span>
              </li>
              <li className="cine-footer-format-item">
                <span className="cine-footer-dot" />
                <span>Dolby Atmos 64-Channel Sound</span>
              </li>
              <li className="cine-footer-format-item">
                <span className="cine-footer-dot" />
                <span>4DX Motion & Sensory Effects</span>
              </li>
              <li className="cine-footer-format-item">
                <span className="cine-footer-dot" />
                <span>VIP Recliner & Gourmet Lounges</span>
              </li>
            </ul>
          </div>

          <div className="cine-footer-trust-col">
            <h4 className="cine-footer-heading">Ticketing Guarantee</h4>
            <div className="cine-footer-trust-list">
              <div className="cine-footer-trust-item">
                <ShieldCheck size={16} style={{ color: 'var(--color-emerald)', flexShrink: 0, marginTop: '2px' }} />
                <span>100% Guaranteed Reserved Seating</span>
              </div>
              <div className="cine-footer-trust-item">
                <ShieldCheck size={16} style={{ color: 'var(--color-emerald)', flexShrink: 0, marginTop: '2px' }} />
                <span>Instant Digital QR & Wallet Passes</span>
              </div>
              <div className="cine-footer-trust-item">
                <ShieldCheck size={16} style={{ color: 'var(--color-emerald)', flexShrink: 0, marginTop: '2px' }} />
                <span>Instant Refunds on Show Cancellations</span>
              </div>
            </div>
          </div>
        </div>

        <div className="cine-footer-bottom">
          <div className="cine-footer-legal">
            <span>© 2026 CINESTHETIC Entertainment Inc.</span>
            <span className="cine-footer-sep" aria-hidden="true">•</span>
            <span>256-Bit SSL Encrypted Booking Engine</span>
            <span className="cine-footer-sep" aria-hidden="true">•</span>
            <button
              type="button"
              onClick={() => {
                if (isAdmin) {
                  setViewState({ type: 'admin', initialTab: 'venues' });
                } else {
                  openAuthModal('admin');
                }
              }}
              className="cine-footer-admin-link"
            >
              <span>Admin Operations Portal</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <a
              href="https://twitter.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Twitter"
              className="cine-footer-social-btn"
            >
              <Twitter size={16} />
            </a>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="cine-footer-social-btn"
            >
              <Instagram size={16} />
            </a>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              className="cine-footer-social-btn"
            >
              <Github size={16} />
            </a>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.85, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 12 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={scrollToTop}
            aria-label="Scroll to top"
            className="cine-back-to-top"
          >
            <ArrowUp size={16} />
            <span className="type-button" style={{ fontSize: '0.75rem' }}>Top</span>
          </motion.button>
        )}
      </AnimatePresence>
    </footer>
  );
};
