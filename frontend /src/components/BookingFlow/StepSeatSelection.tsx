import React, { useMemo, useEffect, useRef, useState } from 'react';
import { useBooking } from '../../context/BookingContext';
import { Seat } from '../../types';
import { ArrowRight, Maximize2, ZoomIn } from 'lucide-react';
import { computeSeatMapScale } from '../../utils/responsive';

interface StepSeatSelectionProps {
  onProceedToCheckout: () => void;
}

const NATURAL_ROW_WIDTH = 620;

export const StepSeatSelection: React.FC<StepSeatSelectionProps> = ({ onProceedToCheckout }) => {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  const {
    bookingItem,
    selectedVenue,
    selectedShowtime,
    selectedSeats,
    toggleSeatSelection
  } = useBooking();

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(NATURAL_ROW_WIDTH);
  const [viewMode, setViewMode] = useState<'fit' | 'zoom'>('fit');

  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el) return;

    const updateWidth = () => setContainerWidth(el.clientWidth);
    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => updateWidth());
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const fitScale = useMemo(
    () => computeSeatMapScale(containerWidth, NATURAL_ROW_WIDTH, 0.5),
    [containerWidth]
  );
  const isNarrowViewport = fitScale < 0.98;
  const activeScale = isNarrowViewport && viewMode === 'fit' ? fitScale : 1;

  // Generate a realistic seat matrix
  const seatTiers = useMemo(() => {
    const rows = [
      { row: 'A', tier: 'VIP Recliner' as const, price: 550, count: 8 },
      { row: 'B', tier: 'VIP Recliner' as const, price: 550, count: 8 },
      { row: 'C', tier: 'Premium' as const, price: 380, count: 12 },
      { row: 'D', tier: 'Premium' as const, price: 380, count: 12 },
      { row: 'E', tier: 'Premium' as const, price: 380, count: 12 },
      { row: 'F', tier: 'Executive' as const, price: 280, count: 14 },
      { row: 'G', tier: 'Executive' as const, price: 280, count: 14 },
      { row: 'H', tier: 'Executive' as const, price: 280, count: 14 },
      { row: 'J', tier: 'Economy' as const, price: 180, count: 14 },
      { row: 'K', tier: 'Economy' as const, price: 180, count: 14 }
    ];

    const reservedSet = new Set(['B3', 'B4', 'D5', 'D6', 'E7', 'E8', 'G1', 'G2', 'H10', 'H11']);

    return rows.map((r) => {
      const seatList: Seat[] = [];
      const effectivePrice = selectedShowtime?.price ? Math.max(r.price, selectedShowtime.price) : r.price;
      for (let num = 1; num <= r.count; num++) {
        const id = `${r.row}${num}`;
        const isReserved = reservedSet.has(id);
        seatList.push({
          id,
          row: r.row,
          number: num,
          tier: r.tier,
          price: effectivePrice,
          status: isReserved ? 'reserved' : 'available'
        });
      }
      return { ...r, price: effectivePrice, seats: seatList };
    });
  }, [selectedShowtime]);

  const totalSeatPrice = selectedSeats.reduce((sum, s) => sum + s.price, 0);

  return (
    <div className="cine-container py-6 sm:py-8 pb-36 sm:pb-32 space-y-6 sm:space-y-8">
      {/* Top Screening Information Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 p-4 rounded-card bg-[var(--surface-elevated)] border border-[var(--border-subtle)]">
        <div className="min-w-0 space-y-0.5">
          <span className="text-[10px] font-mono text-[var(--brand-orange)] uppercase font-medium tracking-[0.12em] block">
            Auditorium Screening
          </span>
          <h3 className="font-display font-medium text-base text-[var(--text-primary)] truncate">
            {bookingItem?.data.title}
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            {selectedVenue?.name} • {selectedShowtime?.auditorium} ({selectedShowtime?.format})
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          <span className="px-3 py-1.5 rounded-badge bg-[var(--brand-orange)]/15 text-[var(--brand-orange)] border border-[var(--brand-orange)]/30 text-xs font-mono font-medium tabular-nums">
            {selectedShowtime?.time}
          </span>

          {isNarrowViewport && (
            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'fit' ? 'zoom' : 'fit'))}
              className="flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-button bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-primary)] hover:border-[var(--brand-orange)] transition-colors cursor-pointer"
            >
              {viewMode === 'fit' ? (
                <>
                  <ZoomIn className="w-3.5 h-3.5 text-[var(--brand-orange)]" />
                  <span>Zoom 100%</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 text-[var(--brand-orange)]" />
                  <span>Fit Screen</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Screen Curved Visual Component */}
      <div className="space-y-2.5 text-center max-w-2xl mx-auto px-2">
        <div className="cinema-screen-curve" />
        <p className="text-[10px] sm:text-[11px] font-mono tracking-[0.14em] uppercase text-[var(--text-muted)]">
          — All Eyes This Way (Cinema Screen) —
        </p>
      </div>

      {/* Seat Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs font-mono text-[var(--text-secondary)] py-2.5 border-y border-[var(--border-subtle)]">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-badge border border-[var(--border-strong)] bg-[var(--surface-elevated)]" />
          <span>Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-badge bg-[var(--brand-orange)] shadow-[0_0_10px_rgba(255,77,0,0.5)]" />
          <span className="font-medium text-[var(--brand-orange)]">Selected</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-badge bg-zinc-700/60 opacity-50" />
          <span>Reserved</span>
        </div>
      </div>

      {/* Seat Map Container (Never clips left side when scrolling) */}
      <div ref={mapContainerRef} className="w-full overflow-x-auto pb-4">
        {isNarrowViewport && viewMode === 'zoom' && (
          <p className="text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--text-muted)] text-center mb-3">
            Swipe horizontally to browse seats
          </p>
        )}

        <div
          className={activeScale < 1 ? 'mx-auto flex justify-center overflow-hidden' : 'w-max mx-auto px-2'}
          style={
            activeScale < 1
              ? {
                  width: `${Math.ceil(NATURAL_ROW_WIDTH * activeScale)}px`,
                  height: `${Math.ceil(560 * activeScale)}px`
                }
              : undefined
          }
        >
          <div
            className="space-y-2.5 w-max"
            style={
              activeScale < 1
                ? {
                    width: `${NATURAL_ROW_WIDTH}px`,
                    transform: `scale(${activeScale})`,
                    transformOrigin: 'top center'
                  }
                : undefined
            }
          >
            {seatTiers.map((tierGroup, idx) => {
              const prevTier = idx > 0 ? seatTiers[idx - 1].tier : null;
              const isNewTier = prevTier !== tierGroup.tier;
              const midIndex = Math.floor(tierGroup.seats.length / 2);

              return (
                <React.Fragment key={tierGroup.row}>
                  {isNewTier && (
                    <div className="pt-2 pb-1 text-center">
                      <span className="inline-block px-3 py-0.5 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--text-muted)] tabular-nums">
                        {tierGroup.tier} · ₹{tierGroup.price}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-center gap-2.5">
                    {/* Row Label Left */}
                    <span className="w-5 font-mono font-medium text-xs text-[var(--brand-orange)] text-right shrink-0">
                      {tierGroup.row}
                    </span>

                    {/* Seats in Row */}
                    <div className="flex items-center gap-1.5">
                      {tierGroup.seats.map((seat, seatIdx) => {
                        const isSelected = selectedSeats.some((s) => s.id === seat.id);
                        const isReserved = seat.status === 'reserved';
                        const hasAisleAfter = tierGroup.seats.length >= 12 && seatIdx === midIndex - 1;

                        return (
                          <React.Fragment key={seat.id}>
                            <button
                              type="button"
                              disabled={isReserved}
                              onClick={() => toggleSeatSelection(seat)}
                              aria-pressed={isSelected}
                              aria-label={`Seat ${seat.id}, ${seat.tier}, ₹${seat.price}${isReserved ? ', Reserved' : isSelected ? ', Selected' : ''}`}
                              className={`w-8 h-8 rounded-badge text-[11px] font-mono font-medium tabular-nums flex items-center justify-center transition-all cursor-pointer ${
                                isReserved
                                  ? 'bg-zinc-800 text-zinc-600 border border-zinc-800 cursor-not-allowed opacity-40'
                                  : isSelected
                                  ? 'bg-[var(--brand-orange)] text-black border-[var(--brand-orange)] shadow-[0_0_14px_rgba(255,77,0,0.6)] scale-105 z-10'
                                  : 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:border-[var(--brand-orange)] hover:text-[var(--text-primary)]'
                              }`}
                              title={`${seat.id} - ${seat.tier} (₹${seat.price})`}
                            >
                              {seat.number}
                            </button>
                            {hasAisleAfter && <div className="w-4 shrink-0" aria-hidden="true" />}
                          </React.Fragment>
                        );
                      })}
                    </div>

                    {/* Row Label Right */}
                    <span className="w-5 font-mono font-medium text-xs text-[var(--brand-orange)] text-left shrink-0">
                      {tierGroup.row}
                    </span>
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sticky Bottom Booking Bar */}
      {selectedSeats.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-[var(--surface-card)]/95 backdrop-blur-md border-t border-[var(--border-strong)] py-3 sm:py-4 pb-safe shadow-2xl animate-in slide-in-from-bottom duration-300">
          <div className="cine-container flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
            <div className="space-y-0.5 tabular-nums min-w-0">
              <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--brand-orange)] font-medium block">
                {selectedSeats.length} Seat{selectedSeats.length > 1 ? 's' : ''} Selected
              </span>
              <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)] min-w-0">
                <span className="font-mono text-xs sm:text-[13px] truncate">
                  {selectedSeats.map((s) => s.id).join(', ')}
                </span>
                <span className="text-[var(--text-muted)] shrink-0">•</span>
                <span className="font-sans font-semibold text-base sm:text-lg text-[var(--brand-orange)] shrink-0">
                  ₹{totalSeatPrice}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedToCheckout}
              className="w-full sm:w-auto px-6 sm:px-7 py-3 sm:py-3.5 min-h-[46px] rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-sm tabular-nums flex items-center justify-center gap-2 transition-all shadow-[0_0_25px_rgba(255,77,0,0.45)] cursor-pointer shrink-0"
            >
              <span>Continue to Checkout (₹{totalSeatPrice})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
