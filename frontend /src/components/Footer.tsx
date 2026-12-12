import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useBooking } from '../context/BookingContext';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, ArrowUp, ArrowUpRight, Twitter, Instagram, Github } from 'lucide-react';

export const Footer: React.FC = () => {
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
      behavior: 'smooth'
    });
  };

  const navigateToSection = (sectionId: string, category?: string) => {
    if (category) {
      setSelectedCategory(category as any);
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
    <footer id="footer-section" className="relative mt-10 sm:mt-14 md:mt-20 lg:mt-24 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)] pt-8 sm:pt-10 md:pt-14 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:pb-[max(2.5rem,env(safe-area-inset-bottom))] transition-colors">
      <div className="cine-container">
        {/* Adaptive 1-Col Mobile -> 2-Col Tablet -> 4-Col Desktop Editorial Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 pb-10 sm:pb-12 border-b border-[var(--border-subtle)]">
          
          {/* Brand Manifesto & Verified Network */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-badge bg-[var(--brand-orange)] flex items-center justify-center font-semibold text-black text-sm shadow-sm shrink-0">
                C
              </div>
              <span className="font-display font-semibold tracking-[-0.02em] text-lg text-[var(--text-primary)]">
                CINESTHETIC<span className="text-[var(--brand-orange)]">.</span>
              </span>
            </div>
            
            <p className="type-body text-[13px] text-[var(--text-secondary)] max-w-md">
              The premier entertainment ticketing destination for certified Laser IMAX 3D, Dolby Atmos auditoriums, and curated live cultural performances.
            </p>

            <div className="pt-1 flex items-center gap-2 text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
              <span className="text-[var(--text-secondary)] font-normal">120+ Certified Audiophile Venues Connected</span>
            </div>
          </div>

          {/* Quick Discovery Navigation */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-[11px] font-mono font-medium uppercase tracking-[0.12em] text-[var(--brand-orange)]">
              Browse Screenings
            </h4>
            <ul className="space-y-1 text-[13px] font-normal text-[var(--text-secondary)]">
              <li>
                <button
                  onClick={() => navigateToSection('now-showing-section', 'movies')}
                  className="hover:text-[var(--brand-orange)] transition-colors flex items-center gap-1.5 cursor-pointer py-1.5 text-left min-h-[36px]"
                >
                  <span>Now Showing in Cinemas</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateToSection('concerts-section', 'concerts')}
                  className="hover:text-[var(--brand-orange)] transition-colors flex items-center gap-1.5 cursor-pointer py-1.5 text-left min-h-[36px]"
                >
                  <span>Live Concerts & Standup</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateToSection('curated-live-section', 'experiences')}
                  className="hover:text-[var(--brand-orange)] transition-colors flex items-center gap-1.5 cursor-pointer py-1.5 text-left min-h-[36px]"
                >
                  <span>Curated Live Highlights</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                </button>
              </li>
              <li>
                <button
                  onClick={() => navigateToSection('coming-soon-section')}
                  className="hover:text-[var(--brand-orange)] transition-colors flex items-center gap-1.5 cursor-pointer py-1.5 text-left min-h-[36px]"
                >
                  <span>Coming Soon & Pre-Book</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                </button>
              </li>
            </ul>
          </div>

          {/* Cinema Technologies */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-[11px] font-mono font-medium uppercase tracking-[0.12em] text-[var(--brand-orange)]">
              Cinema Formats
            </h4>
            <ul className="space-y-2.5 text-xs text-[var(--text-secondary)] font-mono font-normal">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand-orange)]/70 shrink-0" />
                <span>IMAX with Laser 3D (4K Twin)</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand-orange)]/70 shrink-0" />
                <span>Dolby Atmos 64-Channel Sound</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand-orange)]/70 shrink-0" />
                <span>4DX Motion & Sensory Effects</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand-orange)]/70 shrink-0" />
                <span>VIP Recliner & Gourmet Lounges</span>
              </li>
            </ul>
          </div>

          {/* Customer Assurance & Trust */}
          <div className="sm:col-span-2 lg:col-span-2 space-y-3">
            <h4 className="text-[11px] font-mono font-medium uppercase tracking-[0.12em] text-[var(--brand-orange)]">
              Ticketing Guarantee
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5 text-xs text-[var(--text-secondary)]">
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span className="text-xs leading-snug">100% Guaranteed Reserved Seating</span>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span className="text-xs leading-snug">Instant Digital QR & Wallet Passes</span>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span className="text-xs leading-snug">Instant Refunds on Show Cancellations</span>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Bar: Copyright, Security, and Social Links */}
        <div className="pt-6 sm:pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
          <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center md:justify-start gap-2 sm:gap-3 text-center sm:text-left">
            <span>© 2026 CINESTHETIC Entertainment Inc.</span>
            <span className="hidden sm:inline" aria-hidden="true">•</span>
            <span>256-Bit SSL Encrypted Booking Engine</span>
            <span className="hidden sm:inline" aria-hidden="true">•</span>
            <button
              type="button"
              onClick={() => {
                if (isAdmin) {
                  setViewState({ type: 'admin', initialTab: 'venues' });
                } else {
                  openAuthModal('admin');
                }
              }}
              className="text-[var(--brand-orange)] hover:underline cursor-pointer inline-flex items-center justify-center gap-1 min-h-[36px] px-1"
            >
              <span>Admin Operations Portal</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <a 
              href="https://twitter.com" 
              target="_blank" 
              rel="noopener noreferrer" 
              aria-label="Twitter"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-circle hover:bg-[var(--surface-elevated)] hover:text-[var(--brand-orange)] transition-colors"
            >
              <Twitter className="w-4 h-4" />
            </a>
            <a 
              href="https://instagram.com" 
              target="_blank" 
              rel="noopener noreferrer" 
              aria-label="Instagram"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-circle hover:bg-[var(--surface-elevated)] hover:text-[var(--brand-orange)] transition-colors"
            >
              <Instagram className="w-4 h-4" />
            </a>
            <a 
              href="https://github.com" 
              target="_blank" 
              rel="noopener noreferrer" 
              aria-label="GitHub"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-circle hover:bg-[var(--surface-elevated)] hover:text-[var(--brand-orange)] transition-colors"
            >
              <Github className="w-4 h-4" />
            </a>
          </div>
        </div>

      </div>

      {/* Floating Back to Top Button (Tablet & Desktop only — keeps mobile free of floating button clutter) */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.85, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 12 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={scrollToTop}
            aria-label="Scroll to top"
            className="hidden md:flex fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-[var(--gutter-x)] z-40 items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] px-3.5 py-2.5 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-strong)] text-[var(--text-primary)] shadow-2xl hover:border-[var(--brand-orange)] hover:bg-[var(--brand-orange)] hover:text-black transition-all cursor-pointer backdrop-blur-md group"
          >
            <ArrowUp className="w-4 h-4 transition-transform group-hover:-translate-y-0.5" />
            <span className="type-button text-xs">Top</span>
          </motion.button>
        )}
      </AnimatePresence>
    </footer>
  );
};
