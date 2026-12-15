import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useBooking } from '../context/BookingContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ShieldCheck, ArrowUp, ArrowUpRight } from 'lucide-react';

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
              Discover Indian cinema, live music, stand-up and cultural festivals.
            </p>

            <div className="type-meta" style={{ fontSize: '11px', color: 'var(--text-secondary)', paddingTop: '0.25rem' }}>
              Local test bookings only. Passes are not valid for admission.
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
                  <span>Recent Releases</span>
                  <ArrowUpRight size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateToSection('concerts-section', 'concerts')}
                  className="cine-footer-link"
                >
                  <span>Live Concerts</span>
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
                  <span>Coming Soon</span>
                  <ArrowUpRight size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                </button>
              </li>
            </ul>
          </div>

          <div className="cine-footer-col">
            <h4 className="cine-footer-heading">Explore India</h4>
            <ul className="cine-footer-format-list">
              <li className="cine-footer-format-item">
                <span className="cine-footer-dot" />
                <span>Hindi and Bengali cinema</span>
              </li>
              <li className="cine-footer-format-item">
                <span className="cine-footer-dot" />
                <span>South Indian films</span>
              </li>
              <li className="cine-footer-format-item">
                <span className="cine-footer-dot" />
                <span>Music and comedy</span>
              </li>
              <li className="cine-footer-format-item">
                <span className="cine-footer-dot" />
                <span>Festivals and workshops</span>
              </li>
            </ul>
          </div>

          <div className="cine-footer-trust-col">
            <h4 className="cine-footer-heading">My bookings</h4>
            <div className="cine-footer-trust-list">
              <div className="cine-footer-trust-item">
                <ShieldCheck size={16} style={{ color: 'var(--color-emerald)', flexShrink: 0, marginTop: '2px' }} />
                <span>Timed seat reservations</span>
              </div>
              <div className="cine-footer-trust-item">
                <ShieldCheck size={16} style={{ color: 'var(--color-emerald)', flexShrink: 0, marginTop: '2px' }} />
                <span>Downloadable QR Passes</span>
              </div>
              <div className="cine-footer-trust-item">
                <ShieldCheck size={16} style={{ color: 'var(--color-emerald)', flexShrink: 0, marginTop: '2px' }} />
                <span>Manage Bookings in My Tickets</span>
              </div>
            </div>
          </div>
        </div>

        <div className="cine-footer-bottom">
          <div className="cine-footer-legal">
            <span>© 2026 CINESTHETIC</span>
            <span className="cine-footer-sep" aria-hidden="true">•</span>
            <span>Razorpay Test Checkout</span>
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
