import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useBooking } from '../../context/BookingContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  Download,
  Share2,
  QrCode,
  Calendar,
  Check,
  Ticket,
  Clock,
  ShieldCheck,
  X,
  Info,
  Zap,
  ChevronRight,
} from 'lucide-react';

import QRCode from 'qrcode';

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
  const [qr, setQr] = useState('');
  useEffect(() => {
    QRCode.toDataURL(ticket.bookingRef, { width: 320 }).then(setQr);
  }, [ticket.bookingRef]);
  const [downloading, setDownloading] = useState(false);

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

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1000;
      canvas.height = 1140;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#171717';
      ctx.textAlign = 'center';
      ctx.font = 'bold 44px sans-serif';
      ctx.fillText('CINESTHETIC · TEST PASS', 500, 100);
      ctx.fillText(ticket.title, 500, 200, 920);
      ctx.font = '32px sans-serif';
      [passHolderName, ticket.venue + ' · ' + ticket.auditoriumOrHall, ticket.date + ' · ' + ticket.time + ' IST', ticket.format,
        'Seats ' + ticket.seats.join(', '), '₹' + ticket.totalPrice.toFixed(2)].forEach((line, index) =>
        ctx.fillText(line, 500, 280 + 65 * index, 920));
      const image = new Image();
      image.src = qr;
      await image.decode();
      ctx.drawImage(image, 340, 655, 320, 320);
      ctx.fillText(ticket.bookingRef, 500, 1040);
      const link = document.createElement('a');
      link.href = canvas.toDataURL();
      link.download = ticket.bookingRef + '.png';
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="cine-ticket-page">
      <div className="cine-container" style={{ position: 'relative', zIndex: 10 }}>
        <div style={{ maxWidth: '36rem', marginInline: 'auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="cine-badge cine-badge-emerald"
              style={{ borderRadius: '999px', padding: '0.375rem 0.875rem', fontSize: '11px' }}
            >
              <span>Confirmed Test Pass • #{ticket.bookingRef}</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="type-page-title"
              style={{ color: '#F8F8F8' }}
            >
              Your {ticket.type === 'event' ? 'Event' : 'Cinema'} Pass<span style={{ color: 'var(--brand-orange)' }}>.</span>
            </motion.h1>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="cine-pass-card"
          >
            <div className="cine-pass-header">
              <div style={{ position: 'relative', zIndex: 10, display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                <div className="type-meta" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                  <div style={{ padding: '0.25rem 0.75rem', borderRadius: '999px', backgroundColor: 'rgba(0,0,0,0.85)', color: '#ffffff' }}>
                    CINESTHETIC
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowDetailModal(true)}
                    className="cine-btn"
                    style={{ minHeight: '32px', padding: '0.25rem 0.75rem', backgroundColor: 'rgba(0,0,0,0.85)', color: '#ffffff', fontSize: '11px' }}
                  >
                    <Info size={14} style={{ color: 'var(--brand-orange)' }} />
                    <span>Details</span>
                  </button>
                </div>

                <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.375rem' }}>
                  <div
                    className="type-meta"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.375rem',
                      padding: '2px 10px',
                      borderRadius: 'var(--radius-badge)',
                      backgroundColor: 'rgba(0,0,0,0.2)',
                      fontSize: '10px',
                      textTransform: 'uppercase',
                    }}
                  >
                    <span>{ticket.format || 'IMAX 3D Laser'}</span>
                    <span>•</span>
                    <span>{ticket.auditoriumOrHall}</span>
                  </div>
                  <h2 className="font-display" style={{ fontWeight: 600, fontSize: '1.5rem', color: '#000000', lineHeight: 1.15 }}>
                    {ticket.title}
                  </h2>
                </div>

                <div
                  className="type-meta"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                    gap: '0.5rem',
                    fontSize: '11px',
                    textTransform: 'uppercase',
                    borderTop: '1px solid rgba(0,0,0,0.2)',
                    paddingTop: '0.75rem',
                  }}
                >
                  <span>{ticket.venue}</span>
                  {ticket.city && <span>{ticket.city}</span>}
                </div>
              </div>
            </div>

            <div className="cine-pass-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #e4e4e7', paddingBottom: '0.75rem' }}>
                <div style={{ minWidth: 0 }}>
                  <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', color: '#71717a', display: 'block' }}>
                    Pass Holder
                  </span>
                  <p className="cine-truncate" style={{ fontWeight: 600, fontSize: '0.875rem', color: '#18181b' }}>
                    {passHolderName}
                  </p>
                </div>

                <div className="cine-badge cine-badge-emerald" style={{ borderRadius: '999px', color: '#065f46' }}>
                  Test Pass
                </div>
              </div>

              <div
                onClick={() => setShowDetailModal(true)}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '0.5rem',
                  backgroundColor: '#f4f4f5',
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-tab)',
                  border: '1px solid #e4e4e7',
                  textAlign: 'center',
                  cursor: 'pointer',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <span className="type-meta" style={{ fontSize: '10px', color: '#71717a', textTransform: 'uppercase', display: 'block' }}>Seat</span>
                  <p className="type-meta" style={{ fontWeight: 600, fontSize: '0.95rem', color: '#000000' }}>
                    {(ticket.seats || []).join(', ')}
                  </p>
                </div>
                <div style={{ borderInline: '1px solid #d4d4d8', paddingInline: '0.25rem', minWidth: 0 }}>
                  <span className="type-meta" style={{ fontSize: '10px', color: '#71717a', textTransform: 'uppercase', display: 'block' }}>Hall</span>
                  <p className="type-meta cine-truncate" style={{ fontWeight: 500, fontSize: '0.8125rem', color: '#000000' }}>
                    {ticket.auditoriumOrHall}
                  </p>
                </div>
                <div style={{ minWidth: 0 }}>
                  <span className="type-meta" style={{ fontSize: '10px', color: '#71717a', textTransform: 'uppercase', display: 'block' }}>Total</span>
                  <p className="type-meta cine-truncate" style={{ fontWeight: 500, fontSize: '0.8125rem', color: 'var(--brand-orange-deep)' }}>
                    ₹{ticket.totalPrice.toFixed(2)}
                  </p>
                </div>
              </div>

              <div
                onClick={() => setShowDetailModal(true)}
                style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.625rem', cursor: 'pointer' }}
              >
                <div style={{ backgroundColor: '#fafafa', padding: '0.625rem', borderRadius: 'var(--radius-button)', border: '1px solid #e4e4e7' }}>
                  <span className="type-meta" style={{ fontSize: '10px', color: '#71717a', textTransform: 'uppercase', display: 'block' }}>Showtime</span>
                  <p className="type-meta" style={{ fontWeight: 500, fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.375rem', marginTop: '2px' }}>
                    <Clock size={14} style={{ color: 'var(--brand-orange-deep)' }} />
                    <span>{ticket.time}</span>
                  </p>
                </div>
                <div style={{ backgroundColor: '#fafafa', padding: '0.625rem', borderRadius: 'var(--radius-button)', border: '1px solid #e4e4e7' }}>
                  <span className="type-meta" style={{ fontSize: '10px', color: '#71717a', textTransform: 'uppercase', display: 'block' }}>Date</span>
                  <p className="type-meta" style={{ fontWeight: 500, fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.375rem', marginTop: '2px' }}>
                    <Calendar size={14} style={{ color: 'var(--brand-orange-deep)' }} />
                    <span>{ticket.date}</span>
                  </p>
                </div>
              </div>

              <div className="cine-pass-notch-row">
                <div className="cine-pass-notch" style={{ marginLeft: '-2rem' }} />
                <div style={{ width: '100%', borderBottom: '2px dashed #d4d4d8' }} />
                <div className="cine-pass-notch" style={{ marginRight: '-2rem' }} />
              </div>

              <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                <button type="button" onClick={() => setIsQrFullscreen(true)} className="cine-barcode-box">
                  {qr && <img src={qr} width="144" height="144" alt="Booking QR code" />}
                  <div
                    className="type-meta"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '10px',
                      color: '#52525b',
                      paddingTop: '0.5rem',
                      marginTop: '0.5rem',
                      borderTop: '1px solid #f4f4f5',
                    }}
                  >
                    <span className="cine-truncate">REF: {ticket.bookingRef}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--brand-orange-deep)', textTransform: 'uppercase', flexShrink: 0 }}>
                      <QrCode size={14} /> Tap to Enlarge
                    </span>
                  </div>
                </button>
                <span className="type-meta" style={{ fontSize: '10px', color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.12em' }}>
                  Test booking reference
                </span>
              </div>
            </div>

            <div
              className="type-meta"
              style={{
                backgroundColor: '#111111',
                padding: '0.75rem 1.25rem',
                borderTop: '1px solid rgba(255,255,255,0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '10px',
                color: '#a1a1aa',
              }}
            >
              <span className="cine-truncate">REF: {ticket.bookingRef}</span>
              <button
                type="button"
                onClick={() => setShowDetailModal(true)}
                style={{ color: 'var(--brand-orange)', display: 'inline-flex', alignItems: 'center', gap: '4px', textTransform: 'uppercase', cursor: 'pointer' }}
              >
                <span>Full Specs</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </motion.div>

          <div style={{ width: '100%', maxWidth: '390px', marginInline: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading || !qr}
              className="cine-btn cine-btn-primary cine-btn-primary-glow"
              style={{ width: '100%', minHeight: '48px', fontSize: '0.875rem' }}
            >
              {downloading ? <Zap size={16} className="cine-spin" /> : <Download size={16} />}
              <span>{downloading ? 'Generating Pass...' : 'Download Pass'}</span>
            </button>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => setViewState({ type: 'profile', activeTab: 'tickets' })}
                className="cine-btn"
                style={{ flexDirection: 'column', gap: '4px', minHeight: '56px', backgroundColor: '#111111', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }}
              >
                <Ticket size={16} style={{ color: 'var(--brand-orange)' }} />
                <span>My tickets</span>
              </button>

              <button
                type="button"
                onClick={() => setIsQrFullscreen(true)}
                className="cine-btn"
                style={{ flexDirection: 'column', gap: '4px', minHeight: '56px', backgroundColor: '#111111', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }}
              >
                <QrCode size={16} style={{ color: 'var(--color-emerald-light)' }} />
                <span>Full QR</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="cine-btn"
                style={{ flexDirection: 'column', gap: '4px', minHeight: '56px', backgroundColor: '#111111', border: '1px solid rgba(255,255,255,0.1)', color: '#ffffff' }}
              >
                {copied ? <Check size={16} style={{ color: 'var(--color-emerald-light)' }} /> : <Share2 size={16} style={{ color: '#38bdf8' }} />}
                <span>{copied ? 'Copied' : 'Share'}</span>
              </button>
            </div>

            <div style={{ paddingTop: '0.5rem', textAlign: 'center' }}>
              <button
                type="button"
                onClick={() => setViewState({ type: 'home' })}
                className="cine-back-link"
                style={{ color: '#a1a1aa' }}
              >
                ← Return to Catalogue
              </button>
            </div>
          </div>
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
                  <span style={{ fontSize: '10px', color: '#a1a1aa', display: 'block', textTransform: 'uppercase' }}>Venue &amp; Auditorium</span>
                  <p style={{ marginTop: '4px', fontFamily: 'var(--font-sans)', fontWeight: 500 }}>
                    {ticket.venue}
                  </p>
                  <p style={{ fontSize: '11px', color: 'var(--brand-orange)', marginTop: '2px' }}>
                    {ticket.auditoriumOrHall} • {ticket.format || 'IMAX 3D Laser'}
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
              aria-label="Gate Scanner QR Code"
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
                <span className="cine-badge cine-badge-orange" style={{ borderRadius: '999px' }}>Gate Scanner QR</span>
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
                Hold phone 4 inches away from scanner turnstile.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>


    </div>
  );
};
