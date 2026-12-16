import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { useBooking } from '../../context/BookingContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  Download,
  Share2,
  QrCode,
  Printer,
  Check,
  Ticket,
  X,
  Info,
} from 'lucide-react';

import { renderTicket } from '../../utils/ticketPass.js';

export const StepDigitalTicket = ({ ticket }) => {
  const { setViewState } = useBooking();
  const { currentUser } = useAuth();
  const passHolderName = currentUser?.fullName || ticket.userEmail || 'Verified Guest';

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  const [copied, setCopied] = useState(false);
  const [isQrFullscreen, setIsQrFullscreen] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [pass, setPass] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    let url;
    setPass(null);
    setFailed(false);
    renderTicket(ticket, passHolderName).then(({ file, qr }) => {
      if (!active) return;
      url = URL.createObjectURL(file);
      setPass({ url, qr });
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [ticket, passHolderName, attempt]);
  const qr = pass?.qr;

  useEffect(() => {
    if (!showDetailModal && !isQrFullscreen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowDetailModal(false);
        setIsQrFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showDetailModal, isQrFullscreen]);

  const handleShare = async () => {
    const text = [ticket.title, ticket.venue, ticket.date, ticket.time, ticket.seats.join(', ')].join(' · ');
    if (navigator.share) {
      await navigator.share({ text }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const summary = [
    'Test pass', ticket.title, ticket.format, ticket.date, ticket.time + ' IST',
    ticket.venue, ticket.auditoriumOrHall, 'Seats ' + ticket.seats.join(', '),
    passHolderName, ticket.bookingRef, 'INR ' + ticket.totalPrice.toFixed(2), 'Not valid for entry',
  ].join('. ');

  return (
    <div className="cine-ticket-page">
      {pass && createPortal(
        <div className="cine-print-sheet" aria-hidden="true"><img src={pass.url} alt="" /></div>,
        document.body
      )}
      <div className="cine-container">
        <div className="cine-pass-layout">
          <div className="cine-pass-heading">
            <h1 className="font-display">Your {ticket.type === 'event' ? 'event' : 'cinema'} pass</h1>
            <button className="cine-btn" onClick={() => setShowDetailModal(true)} type="button">
              <Info size={16} /> Details
            </button>
          </div>
          {pass ? (
            <>
              <button type="button" className="cine-pass-preview" onClick={() => setIsQrFullscreen(true)}
                title="Enlarge the booking QR code">
                <img src={pass.url} alt={summary + '. Enlarge QR code'} />
              </button>
              <div className="cine-pass-actions">
                <a className="cine-btn cine-btn-primary" download={ticket.bookingRef + '.png'} href={pass.url}>
                  <Download size={17} /> Download pass
                </a>
                <button type="button" className="cine-btn" onClick={() => window.print()}>
                  <Printer size={17} /> Print / PDF
                </button>
              </div>
            </>
          ) : failed ? (
            <div role="alert">
              <p>{summary}</p>
              <button type="button" className="cine-btn cine-btn-primary" onClick={() => setAttempt(n => n + 1)}>
                Retry pass
              </button>
            </div>
          ) : <p role="status">Preparing your pass…</p>}
          <div className="cine-pass-tools">
            <button type="button" onClick={() => setViewState({ type: 'profile', activeTab: 'tickets' })} className="cine-btn">
              <Ticket size={16} /> My tickets
            </button>
            <button type="button" disabled={!qr} onClick={() => setIsQrFullscreen(true)} className="cine-btn">
              <QrCode size={16} /> Full QR
            </button>
            <button type="button" onClick={handleShare} className="cine-btn">
              {copied ? <Check size={16} /> : <Share2 size={16} />} {copied ? 'Copied' : 'Share'}
            </button>
          </div>
          <button type="button" onClick={() => setViewState({ type: 'home' })} className="cine-back-link">
            Return to catalogue
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showDetailModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowDetailModal(false)}
            className="cine-modal-backdrop"
            style={{ backgroundColor: 'rgba(0,0,0,0.9)' }}
          >
            <motion.div
              initial={{ scale: 0.96, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Pass Specifications"
              className="cine-modal-panel"
              style={{ maxWidth: '28rem', backgroundColor: '#111111', color: '#ffffff', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '1rem' }}>
                <div>
                  <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem' }}>Pass Specifications</h3>
                  <p className="type-meta" style={{ fontSize: '10px', color: '#a1a1aa', textTransform: 'uppercase' }}>
                    Ticket ID: #{ticket.ticketId}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDetailModal(false)}
                  aria-label="Close specifications"
                  className="cine-dialog-close"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="type-meta" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem', backgroundColor: '#181818', padding: '0.875rem', borderRadius: 'var(--radius-tab)' }}>
                  <div>
                    <span style={{ fontSize: '10px', color: '#a1a1aa', display: 'block', textTransform: 'uppercase' }}>Booking Reference</span>
                    <span style={{ wordBreak: 'break-all' }}>{ticket.bookingRef}</span>
                  </div>
                  <div>
                    <span style={{ fontSize: '10px', color: '#a1a1aa', display: 'block', textTransform: 'uppercase' }}>Amount Paid</span>
                    <span style={{ color: 'var(--color-emerald-light)' }}>₹{Number(ticket.totalPrice || 0).toFixed(2)}</span>
                  </div>
                </div>

                <div style={{ backgroundColor: '#181818', padding: '0.875rem', borderRadius: 'var(--radius-tab)' }}>
                  <span style={{ fontSize: '10px', color: '#a1a1aa', display: 'block', textTransform: 'uppercase' }}>Show details</span>
                  <p style={{ marginBlock: '6px', color: '#fff', overflowWrap: 'anywhere' }}>
                    {ticket.title} · {ticket.date} · {ticket.time} IST
                  </p>
                  <p style={{ marginBottom: '12px', color: '#fff' }}>Seats {ticket.seats.join(', ')}</p>
                  <span style={{ fontSize: '10px', color: '#a1a1aa', display: 'block', textTransform: 'uppercase' }}>Venue &amp; Auditorium</span>
                  <p style={{ marginTop: '4px', fontFamily: 'var(--font-sans)', fontWeight: 500 }}>
                    {ticket.venue}
                  </p>
                  <p style={{ fontSize: '11px', color: 'var(--brand-orange)', marginTop: '2px' }}>
                    {ticket.auditoriumOrHall} • {ticket.format || 'Standard'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDetailModal(false)}
                className="cine-btn cine-btn-glass"
                style={{ width: '100%' }}
              >
                Close Specifications
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isQrFullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsQrFullscreen(false)}
            className="cine-modal-backdrop"
            style={{ alignItems: 'center', padding: '1rem', backgroundColor: 'rgba(0,0,0,0.95)' }}
          >
            <motion.div
              initial={{ scale: 0.9, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Booking QR Code"
              className="cine-modal-panel cine-modal-panel--sm"
              style={{ backgroundColor: '#111111', color: '#ffffff', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem' }}
            >
              <button
                type="button"
                onClick={() => setIsQrFullscreen(false)}
                aria-label="Close QR scanner view"
                className="cine-dialog-close"
                style={{ position: 'absolute', top: '0.875rem', right: '0.875rem' }}
              >
                <X size={18} />
              </button>

              <div style={{ paddingTop: '0.5rem' }}>
                <span className="cine-badge cine-badge-orange" style={{ borderRadius: '999px' }}>Booking QR</span>
                <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem', marginTop: '0.5rem' }}>
                  {ticket.title}
                </h3>
                <p className="type-meta" style={{ fontSize: '12px', color: 'var(--brand-orange)', marginTop: '0.25rem' }}>
                  Seats: {(ticket.seats || []).join(', ')}
                </p>
              </div>

              <div style={{ padding: '1.25rem', backgroundColor: '#ffffff', borderRadius: 'var(--radius-card)', border: '4px solid var(--color-emerald-light)' }}>
                {qr && <img src={qr} width="240" height="240" alt="Booking QR code" />}
              </div>

              <p className="type-meta" style={{ fontSize: '12px', color: '#a1a1aa' }}>
                Test pass only. This code cannot be used for entry.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>


    </div>
  );
};
