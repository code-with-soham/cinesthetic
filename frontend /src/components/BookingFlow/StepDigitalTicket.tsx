import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useBooking } from '../../context/BookingContext';
import { useAuth } from '../../context/AuthContext';
import { DigitalTicket } from '../../types';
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
  ChevronRight
} from 'lucide-react';

interface StepDigitalTicketProps {
  ticket: DigitalTicket;
}

const BARCODE_WEIGHTS = [
  2, 1, 3, 1, 4, 2, 1, 3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 2,
  4, 1, 3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 3, 1, 2, 4, 1, 2
];

export const StepDigitalTicket: React.FC<StepDigitalTicketProps> = ({ ticket }) => {
  const { setViewState } = useBooking();
  const { currentUser } = useAuth();
  const passHolderName = currentUser?.fullName || ticket.userEmail || 'Verified Guest';

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  const [copied, setCopied] = useState(false);
  const [isQrFullscreen, setIsQrFullscreen] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [walletSaved, setWalletSaved] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!showDetailModal && !isQrFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowDetailModal(false);
        setIsQrFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showDetailModal, isQrFullscreen]);

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleAddToWallet = () => {
    setWalletSaved(true);
    setTimeout(() => setWalletSaved(false), 3000);
  };

  const handleDownload = () => {
    setDownloading(true);
    setTimeout(() => {
      setDownloading(false);
      const element = document.createElement('a');
      const file = new Blob([JSON.stringify(ticket, null, 2)], { type: 'application/json' });
      const objectUrl = URL.createObjectURL(file);
      element.href = objectUrl;
      element.download = `Cinesthetic_Pass_${ticket.bookingRef}.json`;
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    }, 1200);
  };

  return (
    <div className="relative min-h-screen bg-[#080808] text-[#F8F8F8] pt-20 md:pt-28 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-20 overflow-x-clip selection:bg-[var(--brand-orange)] selection:text-black">
      {/* Background Ambient Scene: Cinematic Spotlight & Soft Glow */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div
          className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] sm:w-[500px] h-[320px] sm:h-[500px] rounded-full blur-[120px] sm:blur-[140px] opacity-20 pointer-events-none"
          style={{
            background: 'radial-gradient(circle, rgba(255,90,0,0.35) 0%, rgba(255,120,40,0.1) 50%, rgba(0,0,0,0) 80%)'
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.02)_0%,rgba(8,8,8,0.98)_70%)]" />
      </div>

      <div className="relative z-10 cine-container">
        <div className="max-w-xl mx-auto space-y-6">
        {/* Header Title */}
        <div className="text-center space-y-2">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[11px] font-medium uppercase tracking-[0.1em] tabular-nums max-w-full"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="truncate">Confirmed Pass • #{ticket.ticketId}</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="type-page-title text-[#F8F8F8]"
          >
            Your Cinema Pass<span className="text-[var(--brand-orange)]">.</span>
          </motion.h1>
        </div>

        {/* DIGITAL CINEMA BOARDING PASS */}
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[390px] mx-auto rounded-card isolate bg-[#0C0C0E] border border-white/15 shadow-[0_35px_80px_-20px_rgba(0,0,0,0.95),0_0_50px_rgba(255,90,0,0.2)] overflow-hidden relative group text-left transition-all duration-500"
        >
          {/* Holographic Top Gleam Effect */}
          <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[var(--brand-orange)] to-transparent z-30 animate-pulse" />

          {/* Subtle Ambient Hover Light Sheen */}
          <div className="absolute -inset-y-12 -inset-x-20 bg-gradient-to-r from-transparent via-white/5 to-transparent rotate-12 group-hover:translate-x-[500px] transition-transform duration-1000 ease-in-out pointer-events-none z-20" />

          {/* SECTION 1: TOP VIBRANT COLOR BLOCK / MOVIE POSTER HEADER */}
          <div className="relative bg-gradient-to-br from-[#FF6A00] via-[#FF5A00] to-[#D03E00] text-black p-4 xs:p-5 sm:p-6 rounded-t-card overflow-hidden space-y-3.5 sm:space-y-4 shadow-xl">
            <div className="absolute inset-0 z-0 opacity-25 mix-blend-multiply pointer-events-none">
              <img
                src={ticket.backdrop || ticket.poster}
                alt={ticket.title}
                className="w-full h-full object-cover scale-110 group-hover:scale-105 transition-transform duration-1000"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/20 pointer-events-none z-0" />

            {/* Top Brand Tag & Info Trigger */}
            <div className="relative z-10 flex items-center justify-between gap-2 font-mono text-[10px] font-medium tracking-[0.1em] uppercase">
              <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-black/85 text-white backdrop-blur-md border border-white/10 shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--brand-orange)] animate-ping" />
                <span>CINESTHETIC</span>
              </div>

              <button
                type="button"
                onClick={() => setShowDetailModal(true)}
                className="py-1.5 px-3 sm:px-3.5 rounded-button bg-black/85 hover:bg-black text-white backdrop-blur-md transition-all cursor-pointer flex items-center gap-1.5 border border-white/10 hover:border-[var(--brand-orange)]/50 group/btn"
                title="View Pass Specs"
              >
                <Info className="w-3.5 h-3.5 text-[var(--brand-orange)] group-hover/btn:rotate-12 transition-transform" />
                <span>Details</span>
              </button>
            </div>

            {/* Main Movie Headline */}
            <div className="relative z-10 py-1 space-y-1.5 text-center">
              <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-0.5 rounded-badge bg-black/20 text-black border border-black/15 text-[10px] font-mono font-medium uppercase tracking-[0.08em] max-w-full">
                <span className="truncate">{ticket.format || 'IMAX 3D Laser'}</span>
                <span>•</span>
                <span className="truncate">{ticket.auditoriumOrHall}</span>
              </div>

              <h2 className="font-display font-semibold text-xl xs:text-2xl sm:text-[26px] tracking-[-0.02em] text-black leading-tight drop-shadow-sm">
                {ticket.title}
              </h2>
            </div>

            {/* Format & Location Divider Bar */}
            <div className="relative z-10 flex items-center justify-center flex-wrap gap-x-2.5 gap-y-1 text-black font-mono font-medium text-[10px] xs:text-[11px] uppercase tracking-[0.08em] border-t border-black/20 pt-3 text-center">
              <span>{ticket.venue}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-black" />
              <span>{ticket.city}</span>
            </div>
          </div>

          {/* SECTION 2: CLEAN HIGH-CONTRAST LIGHT BOARDING PASS BODY */}
          <div className="bg-[#FAF9F6] text-black p-4 xs:p-5 sm:p-6 space-y-4 sm:space-y-5 relative z-10">
            {/* Attendee Name Header */}
            <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-3">
              <div className="min-w-0">
                <span className="text-[10px] font-mono uppercase text-zinc-500 block tracking-[0.1em] font-medium">
                  Pass Holder
                </span>
                <p className="font-sans font-semibold text-sm tracking-[-0.01em] text-zinc-900 truncate">
                  {passHolderName}
                </p>
              </div>

              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-800 text-[10px] font-mono font-medium uppercase tracking-[0.08em] border border-emerald-500/25 shadow-sm shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Valid Pass</span>
              </div>
            </div>

            {/* 3-Column Metadata Grid */}
            <div
              onClick={() => setShowDetailModal(true)}
              className="grid grid-cols-3 gap-1.5 xs:gap-2 bg-zinc-100/90 p-3 sm:p-3.5 rounded-tab border border-zinc-200/80 hover:bg-zinc-200/90 transition-colors cursor-pointer text-center shadow-inner tabular-nums"
            >
              <div className="min-w-0">
                <span className="text-[10px] font-mono text-zinc-500 uppercase block font-medium tracking-[0.08em]">Seat</span>
                <p className="font-mono font-medium text-sm sm:text-base text-black pt-0.5 break-words">
                  {ticket.seats.join(', ')}
                </p>
              </div>

              <div className="border-x border-zinc-300/80 px-1 min-w-0">
                <span className="text-[10px] font-mono text-zinc-500 uppercase block font-medium tracking-[0.08em]">Hall</span>
                <p className="font-mono font-medium text-xs sm:text-sm text-black truncate pt-0.5">
                  {ticket.auditoriumOrHall}
                </p>
              </div>

              <div className="min-w-0">
                <span className="text-[10px] font-mono text-zinc-500 uppercase block font-medium tracking-[0.08em]">Gate</span>
                <p className="font-mono font-medium text-xs sm:text-sm text-[var(--brand-orange-deep)] pt-0.5 truncate">
                  Turnstile 03
                </p>
              </div>
            </div>

            {/* 2-Column Showtime Row */}
            <div
              onClick={() => setShowDetailModal(true)}
              className="grid grid-cols-1 xs:grid-cols-2 gap-2.5 sm:gap-4 pt-1 cursor-pointer hover:opacity-90 transition-opacity tabular-nums"
            >
              <div className="bg-zinc-50 p-2.5 rounded-button border border-zinc-200/60">
                <span className="text-[10px] font-mono text-zinc-500 uppercase block font-medium tracking-[0.08em]">
                  Showtime
                </span>
                <p className="font-mono font-medium text-sm text-black flex items-center gap-1.5 pt-0.5">
                  <Clock className="w-3.5 h-3.5 text-[var(--brand-orange-deep)] shrink-0" />
                  <span className="truncate">{ticket.time}</span>
                </p>
              </div>

              <div className="bg-zinc-50 p-2.5 rounded-button border border-zinc-200/60">
                <span className="text-[10px] font-mono text-zinc-500 uppercase block font-medium tracking-[0.08em]">
                  Date
                </span>
                <p className="font-mono font-medium text-sm text-black flex items-center gap-1.5 pt-0.5">
                  <Calendar className="w-3.5 h-3.5 text-[var(--brand-orange-deep)] shrink-0" />
                  <span className="truncate">{ticket.date}</span>
                </p>
              </div>
            </div>

            {/* REALISTIC PUNCHED TICKET NOTCH & PERFORATION LINE */}
            <div className="relative flex items-center justify-between py-2 my-1">
              <div className="w-6 h-6 rounded-circle bg-[#0C0C0E] -ml-7 xs:-ml-8 sm:-ml-9 border-r border-white/20 shadow-[inset_-3px_0_6px_rgba(0,0,0,0.6)] shrink-0" />
              <div className="w-full border-b-2 border-dashed border-zinc-300" />
              <div className="w-6 h-6 rounded-circle bg-[#0C0C0E] -mr-7 xs:-mr-8 sm:-mr-9 border-l border-white/20 shadow-[inset_3px_0_6px_rgba(0,0,0,0.6)] shrink-0" />
            </div>

            {/* SECTION 3: FLUID BARCODE / QR SCANNER FOOTER */}
            <div className="pt-1 space-y-3 text-center">
              <button
                type="button"
                onClick={() => setIsQrFullscreen(true)}
                className="w-full p-3 sm:p-3.5 bg-white rounded-tab border border-zinc-300 shadow-md hover:border-[var(--brand-orange)] transition-all cursor-pointer space-y-2.5 group/barcode relative overflow-hidden block text-left"
              >
                {/* Laser Scanning Line Animation */}
                <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[var(--brand-orange)] to-transparent group-hover/barcode:animate-[bounce_2s_infinite] shadow-[0_0_8px_var(--brand-orange)] z-10" />

                <div className="h-12 sm:h-14 w-full flex items-stretch gap-[2px] px-1 pt-1 relative overflow-hidden">
                  {BARCODE_WEIGHTS.map((w, idx) => (
                    <div
                      key={idx}
                      className="h-full bg-zinc-950 group-hover/barcode:bg-[var(--brand-orange-deep)] transition-colors min-w-[1px]"
                      style={{ flexGrow: w }}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-zinc-600 font-medium px-1 pt-1 border-t border-zinc-100 tabular-nums">
                  <span className="tracking-[0.06em] truncate">REF: {ticket.bookingRef}</span>
                  <span className="flex items-center gap-1 text-[var(--brand-orange-deep)] font-medium uppercase tracking-[0.08em] shrink-0">
                    <QrCode className="w-3.5 h-3.5" />
                    Tap to Enlarge
                  </span>
                </div>
              </button>

              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-[0.12em] block font-medium">
                Scan at Entry Gate Turnstile
              </span>
            </div>
          </div>

          {/* Bottom Card Footer */}
          <div className="bg-[#111111] py-3 px-4 xs:px-5 sm:px-6 border-t border-white/10 flex items-center justify-between gap-2 text-[10px] font-mono text-[#A9A9A9] tabular-nums">
            <span className="truncate">REF: {ticket.bookingRef}</span>
            <button
              type="button"
              onClick={() => setShowDetailModal(true)}
              className="text-[var(--brand-orange)] font-medium uppercase tracking-[0.08em] flex items-center gap-1 hover:underline cursor-pointer shrink-0 py-1"
            >
              <span>Full Specs</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>

        {/* INTERACTIVE ACTION BUTTONS */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="w-full max-w-[390px] mx-auto space-y-3"
        >
          {/* Main Download Button */}
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="w-full py-3.5 px-6 rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-sm flex items-center justify-center gap-2.5 transition-all shadow-[0_0_20px_rgba(255,90,0,0.3)] cursor-pointer min-h-[48px]"
          >
            {downloading ? (
              <Zap className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>{downloading ? 'Generating Pass...' : 'Download Pass'}</span>
          </button>

          {/* Quick Action Grid */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleAddToWallet}
              className="py-3 px-2 min-h-[56px] rounded-button bg-[#111111] hover:bg-[#181818] border border-white/10 text-white type-button text-xs flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
            >
              <Ticket className="w-4 h-4 text-[var(--brand-orange)]" />
              <span className="truncate max-w-full">{walletSaved ? '✓ Saved' : 'Wallet'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsQrFullscreen(true)}
              className="py-3 px-2 min-h-[56px] rounded-button bg-[#111111] hover:bg-[#181818] border border-white/10 text-white type-button text-xs flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
            >
              <QrCode className="w-4 h-4 text-emerald-400" />
              <span>Full QR</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="py-3 px-2 min-h-[56px] rounded-button bg-[#111111] hover:bg-[#181818] border border-white/10 text-white type-button text-xs flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4 text-sky-400" />}
              <span>{copied ? 'Copied' : 'Share'}</span>
            </button>
          </div>

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => setViewState({ type: 'home' })}
              className="type-nav text-[#A9A9A9] hover:text-[var(--brand-orange)] transition-colors cursor-pointer py-2 px-4"
            >
              ← Return to Catalogue
            </button>
          </div>
        </motion.div>
        </div>
      </div>

      {/* PASS DETAILS MODAL */}
      <AnimatePresence>
        {showDetailModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowDetailModal(false)}
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 cursor-pointer"
          >
            <motion.div
              initial={{ scale: 0.96, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Pass Specifications"
              className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-modal sm:rounded-modal bg-[#111111] border border-white/15 p-5 sm:p-6 pb-safe space-y-5 text-left shadow-2xl relative text-white cursor-default"
            >
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-button bg-[var(--brand-orange)]/15 text-[var(--brand-orange)] border border-[var(--brand-orange)]/30 shrink-0">
                    <Info className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display font-medium text-lg text-white truncate">
                      Pass Specifications
                    </h3>
                    <p className="text-[10px] font-mono text-[#A9A9A9] uppercase tracking-[0.08em] tabular-nums truncate">
                      Ticket ID: #{ticket.ticketId}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowDetailModal(false)}
                  aria-label="Close specifications"
                  className="w-10 h-10 shrink-0 rounded-circle bg-white/10 text-white hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs font-sans tabular-nums">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#181818] p-3.5 rounded-tab border border-white/5">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#A9A9A9] block">
                      Booking Reference
                    </span>
                    <span className="font-mono font-medium text-white text-xs break-all">
                      {ticket.bookingRef}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#A9A9A9] block">
                      Amount Paid
                    </span>
                    <span className="font-mono font-medium text-emerald-400 text-xs">
                      ₹{ticket.totalPrice.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#181818] p-3.5 rounded-tab border border-white/5">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#A9A9A9] block">
                      Projection Format
                    </span>
                    <span className="font-mono font-medium text-white">
                      {ticket.format || 'IMAX 3D Laser'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#A9A9A9] block">
                      Audio Specification
                    </span>
                    <span className="font-mono font-medium text-white">
                      Dolby Atmos 7.1 Channel
                    </span>
                  </div>
                </div>

                <div className="bg-[#181818] p-3.5 rounded-tab border border-white/5 space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#A9A9A9] block">
                    Venue Address & Auditorium
                  </span>
                  <p className="text-white font-medium text-[13px]">
                    {ticket.venue}, {ticket.city}
                  </p>
                  <p className="text-[11px] font-mono text-[var(--brand-orange)]">
                    {ticket.auditoriumOrHall} • Recliner Zone
                  </p>
                </div>

                <div className="bg-[#181818] p-3.5 rounded-tab border border-white/5 space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#A9A9A9] block">
                    Gate Entry & Admission Policy
                  </span>
                  <p className="text-[#A9A9A9] text-xs leading-relaxed">
                    Doors open 20 minutes prior to showtime ({ticket.time}). Show your QR code at turnstile #3 for automatic gate unlock.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDetailModal(false)}
                className="w-full py-3 min-h-[44px] rounded-button bg-white/10 hover:bg-white/20 text-white type-button text-[13px] transition-colors cursor-pointer"
              >
                Close Specifications
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FULLSCREEN QR CODE MODAL */}
      <AnimatePresence>
        {isQrFullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsQrFullscreen(false)}
            className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 cursor-pointer"
          >
            <motion.div
              initial={{ scale: 0.9, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Gate Scanner QR Code"
              className="w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-modal bg-[#111111] border border-white/20 p-5 sm:p-6 space-y-5 text-center shadow-2xl relative cursor-default"
            >
              <button
                type="button"
                onClick={() => setIsQrFullscreen(false)}
                aria-label="Close QR scanner view"
                className="absolute top-3.5 right-3.5 w-10 h-10 rounded-circle bg-white/10 text-white hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-1 pt-2 px-6">
                <span className="inline-block px-3 py-1 rounded-full bg-[var(--brand-orange)]/20 text-[var(--brand-orange)] border border-[var(--brand-orange)]/40 font-mono text-[10px] font-medium uppercase tracking-[0.1em]">
                  Gate Scanner QR
                </span>
                <h3 className="font-display font-medium text-lg sm:text-xl text-white">
                  {ticket.title}
                </h3>
                <p className="text-xs font-mono text-[var(--brand-orange)] tabular-nums">
                  Seats: {ticket.seats.join(', ')}
                </p>
              </div>

              <div className="p-4 sm:p-6 bg-white rounded-card border-4 border-emerald-400 shadow-2xl inline-block">
                <QrCode className="w-40 h-40 xs:w-44 xs:h-44 sm:w-52 sm:h-52 text-black mx-auto" />
              </div>

              <p className="text-xs text-[#A9A9A9] font-mono">
                Hold phone 4 inches away from scanner turnstile.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Added to Wallet Toast Banner */}
      <AnimatePresence>
        {walletSaved && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-6 inset-x-4 max-w-sm mx-auto z-50 p-4 rounded-card bg-emerald-500 text-black type-button text-sm flex items-center justify-between shadow-2xl"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-black" />
              <span>Saved to Wallet</span>
            </div>
            <Check className="w-4 h-4" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
