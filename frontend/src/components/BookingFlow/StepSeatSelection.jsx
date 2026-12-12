import { Fragment, useMemo, useEffect, useRef, useState } from 'react';
import { useBooking } from '../../context/BookingContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { bookingService } from '../../services/bookingService.js';
import { ArrowRight, Maximize2, ZoomIn, Loader2, AlertCircle } from 'lucide-react';
import { computeSeatMapScale } from '../../utils/responsive.js';

const NATURAL_ROW_WIDTH = 620;

const FALLBACK_ROWS = [
  { row: 'A', tier: 'VIP Recliner', price: 550, count: 8 },
  { row: 'B', tier: 'VIP Recliner', price: 550, count: 8 },
  { row: 'C', tier: 'Premium', price: 380, count: 12 },
  { row: 'D', tier: 'Premium', price: 380, count: 12 },
  { row: 'E', tier: 'Premium', price: 380, count: 12 },
  { row: 'F', tier: 'Executive', price: 280, count: 14 },
  { row: 'G', tier: 'Executive', price: 280, count: 14 },
  { row: 'H', tier: 'Executive', price: 280, count: 14 },
  { row: 'J', tier: 'Economy', price: 180, count: 14 },
  { row: 'K', tier: 'Economy', price: 180, count: 14 },
];

export const StepSeatSelection = ({ onProceedToCheckout }) => {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  const {
    bookingItem,
    selectedVenue,
    selectedShowtime,
    selectedSeats,
    toggleSeatSelection,
  } = useBooking();
  const { isAuthenticated, openAuthModal } = useAuth();

  const mapContainerRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(NATURAL_ROW_WIDTH);
  const [viewMode, setViewMode] = useState('fit');

  const [inventorySeats, setInventorySeats] = useState(null);
  const [seatsLoading, setSeatsLoading] = useState(false);
  const [holdLoading, setHoldLoading] = useState(false);
  const [seatError, setSeatError] = useState(null);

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

  const showId = selectedShowtime?._id || selectedShowtime?.id;

  useEffect(() => {
    if (!showId || !/^[a-f0-9]{24}$/i.test(String(showId))) {
      setInventorySeats(null);
      return;
    }

    let cancelled = false;
    setSeatsLoading(true);
    setSeatError(null);

    bookingService
      .getShowSeats(showId)
      .then((records) => {
        if (!cancelled) {
          setInventorySeats(Array.isArray(records) && records.length > 0 ? records : null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setSeatError(err?.message || 'Unable to load live seat inventory for this showtime.');
          setInventorySeats(null);
        }
      })
      .finally(() => {
        if (!cancelled) setSeatsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [showId]);

  const fitScale = useMemo(
    () => computeSeatMapScale(containerWidth, NATURAL_ROW_WIDTH, 0.5),
    [containerWidth]
  );
  const isNarrowViewport = fitScale < 0.98;
  const activeScale = isNarrowViewport && viewMode === 'fit' ? fitScale : 1;

  // Build seat matrix from live backend ShowInventory when present, else structured fallback
  const seatTiers = useMemo(() => {
    const basePrice = Number(selectedShowtime?.price) || 280;

    if (inventorySeats && inventorySeats.length > 0) {
      const grouped = new Map();
      const now = Date.now();

      for (const inv of inventorySeats) {
        const seatDoc = inv.seatId || {};
        const row = String(seatDoc.rowLabel || 'A');
        const number = Number(seatDoc.seatNumber || 1);
        const seatType = String(seatDoc.seatType || 'REGULAR').toUpperCase();
        const tierLabel = seatType === 'PREMIUM' ? 'Premium' : 'Executive';
        const seatPrice = seatType === 'PREMIUM' ? Math.round(basePrice * 1.35) : basePrice;
        const label = `${row}${number}`;
        const seatDbId = seatDoc._id || inv._id || label;

        const isHeldActive =
          inv.status === 'HELD' &&
          (!inv.lockExpiresAt || new Date(inv.lockExpiresAt).getTime() > now);
        const isReserved = inv.status === 'BOOKED' || isHeldActive;

        if (!grouped.has(row)) {
          grouped.set(row, { row, tier: tierLabel, price: seatPrice, seats: [] });
        }

        grouped.get(row).seats.push({
          id: label,
          _id: seatDbId,
          row,
          number,
          tier: tierLabel,
          price: seatPrice,
          status: isReserved ? 'reserved' : 'available',
        });
      }

      return Array.from(grouped.values())
        .sort((a, b) => a.row.localeCompare(b.row))
        .map((group) => ({
          ...group,
          seats: group.seats.sort((a, b) => a.number - b.number),
        }));
    }

    const reservedSet = new Set(['B3', 'B4', 'D5', 'D6', 'E7', 'E8', 'G1', 'G2', 'H10', 'H11']);
    return FALLBACK_ROWS.map((r) => {
      const seatList = [];
      const effectivePrice = selectedShowtime?.price ? Math.max(r.price, selectedShowtime.price) : r.price;
      for (let num = 1; num <= r.count; num++) {
        const id = `${r.row}${num}`;
        seatList.push({
          id,
          row: r.row,
          number: num,
          tier: r.tier,
          price: effectivePrice,
          status: reservedSet.has(id) ? 'reserved' : 'available',
        });
      }
      return { ...r, price: effectivePrice, seats: seatList };
    });
  }, [inventorySeats, selectedShowtime]);

  const totalSeatPrice = selectedSeats.reduce((sum, s) => sum + s.price, 0);

  const handleProceed = async () => {
    setSeatError(null);
    const dbSeatIds = selectedSeats
      .map((s) => s._id)
      .filter((id) => id && /^[a-f0-9]{24}$/i.test(String(id)));

    if (showId && /^[a-f0-9]{24}$/i.test(String(showId)) && dbSeatIds.length > 0) {
      if (!isAuthenticated) {
        setSeatError('Please sign in to lock and reserve these seats.');
        openAuthModal('user');
        return;
      }

      setHoldLoading(true);
      try {
        await bookingService.holdSeats(showId, dbSeatIds);
      } catch (err) {
        setSeatError(err?.message || 'Selected seats could not be held. Please pick another seat.');
        setHoldLoading(false);
        return;
      } finally {
        setHoldLoading(false);
      }
    }

    onProceedToCheckout();
  };

  return (
    <div className="cine-container" style={{ paddingBlock: '1.75rem 9rem', display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      <div
        className="cine-card"
        style={{
          padding: '1rem',
          backgroundColor: 'var(--surface-elevated)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
        }}
      >
        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span className="cine-section-eyebrow" style={{ fontSize: '10px' }}>
            Auditorium Screening
          </span>
          <h3 className="font-display cine-truncate" style={{ fontWeight: 500, fontSize: '1rem' }}>
            {bookingItem?.data?.title}
          </h3>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {selectedVenue?.name} • {selectedShowtime?.auditorium} ({selectedShowtime?.format})
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
          <span className="cine-badge cine-badge-orange" style={{ padding: '0.375rem 0.75rem', fontSize: '12px' }}>
            {selectedShowtime?.time}
          </span>

          {isNarrowViewport && (
            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'fit' ? 'zoom' : 'fit'))}
              className="cine-btn cine-btn-secondary"
              style={{ minHeight: '34px', padding: '0.375rem 0.75rem', fontSize: '11px' }}
            >
              {viewMode === 'fit' ? (
                <>
                  <ZoomIn size={14} style={{ color: 'var(--brand-orange)' }} />
                  <span>Zoom 100%</span>
                </>
              ) : (
                <>
                  <Maximize2 size={14} style={{ color: 'var(--brand-orange)' }} />
                  <span>Fit Screen</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {seatError && (
        <div role="alert" className="cine-alert cine-alert-error">
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{seatError}</span>
        </div>
      )}

      <div style={{ textAlign: 'center', maxWidth: '42rem', marginInline: 'auto', width: '100%', paddingInline: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
        <div className="cinema-screen-curve" />
        <p className="type-meta" style={{ fontSize: '11px', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
          — All Eyes This Way (Cinema Screen) —
        </p>
      </div>

      <div
        className="type-meta"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem 1.5rem',
          fontSize: '12px',
          color: 'var(--text-secondary)',
          paddingBlock: '0.625rem',
          borderBlock: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ width: '18px', height: '18px', borderRadius: 'var(--radius-badge)', border: '1px solid var(--border-strong)', backgroundColor: 'var(--surface-elevated)' }} />
          <span>Available</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ width: '18px', height: '18px', borderRadius: 'var(--radius-badge)', backgroundColor: 'var(--brand-orange)', boxShadow: '0 0 10px rgba(255,77,0,0.5)' }} />
          <span style={{ fontWeight: 500, color: 'var(--brand-orange)' }}>Selected</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ width: '18px', height: '18px', borderRadius: 'var(--radius-badge)', backgroundColor: '#3f3f46', opacity: 0.5 }} />
          <span>Reserved</span>
        </div>
      </div>

      {seatsLoading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', paddingBlock: '3rem', color: 'var(--text-muted)' }}>
          <Loader2 size={18} className="cine-spin" />
          <span className="type-meta">Loading live auditorium seat map...</span>
        </div>
      ) : (
        <div ref={mapContainerRef} style={{ width: '100%', overflowX: 'auto', paddingBottom: '1rem' }}>
          {isNarrowViewport && viewMode === 'zoom' && (
            <p className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', textAlign: 'center', marginBottom: '0.75rem' }}>
              Swipe horizontally to browse seats
            </p>
          )}

          <div
            style={
              activeScale < 1
                ? {
                    marginInline: 'auto',
                    display: 'flex',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    width: `${Math.ceil(NATURAL_ROW_WIDTH * activeScale)}px`,
                    height: `${Math.ceil(560 * activeScale)}px`,
                  }
                : { width: 'max-content', marginInline: 'auto', paddingInline: '0.5rem' }
            }
          >
            <div
              style={
                activeScale < 1
                  ? {
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.625rem',
                      width: `${NATURAL_ROW_WIDTH}px`,
                      transform: `scale(${activeScale})`,
                      transformOrigin: 'top center',
                    }
                  : { display: 'flex', flexDirection: 'column', gap: '0.625rem', width: 'max-content' }
              }
            >
              {seatTiers.map((tierGroup, idx) => {
                const prevTier = idx > 0 ? seatTiers[idx - 1].tier : null;
                const isNewTier = prevTier !== tierGroup.tier;
                const midIndex = Math.floor(tierGroup.seats.length / 2);

                return (
                  <Fragment key={tierGroup.row}>
                    {isNewTier && (
                      <div style={{ paddingTop: '0.5rem', paddingBottom: '0.25rem', textAlign: 'center' }}>
                        <span className="cine-badge cine-badge-muted" style={{ borderRadius: '999px' }}>
                          {tierGroup.tier} · ₹{tierGroup.price}
                        </span>
                      </div>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.625rem' }}>
                      <span className="type-meta" style={{ width: '20px', fontWeight: 500, fontSize: '12px', color: 'var(--brand-orange)', textAlign: 'right', flexShrink: 0 }}>
                        {tierGroup.row}
                      </span>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                        {tierGroup.seats.map((seat, seatIdx) => {
                          const isSelected = selectedSeats.some((s) => s.id === seat.id);
                          const isReserved = seat.status === 'reserved';
                          const hasAisleAfter = tierGroup.seats.length >= 12 && seatIdx === midIndex - 1;

                          return (
                            <Fragment key={seat.id}>
                              <button
                                type="button"
                                disabled={isReserved}
                                onClick={() => toggleSeatSelection(seat)}
                                aria-pressed={isSelected}
                                aria-label={`Seat ${seat.id}, ${seat.tier}, ₹${seat.price}${
                                  isReserved ? ', Reserved' : isSelected ? ', Selected' : ''
                                }`}
                                className={`cine-seat-btn ${
                                  isReserved
                                    ? 'cine-seat-btn--reserved'
                                    : isSelected
                                    ? 'cine-seat-btn--selected'
                                    : ''
                                }`}
                                title={`${seat.id} - ${seat.tier} (₹${seat.price})`}
                              >
                                {seat.number}
                              </button>
                              {hasAisleAfter && <div style={{ width: '16px', flexShrink: 0 }} aria-hidden="true" />}
                            </Fragment>
                          );
                        })}
                      </div>

                      <span className="type-meta" style={{ width: '20px', fontWeight: 500, fontSize: '12px', color: 'var(--brand-orange)', textAlign: 'left', flexShrink: 0 }}>
                        {tierGroup.row}
                      </span>
                    </div>
                  </Fragment>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {selectedSeats.length > 0 && (
        <div className="cine-sticky-cta-bar">
          <div className="cine-container" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
            <div style={{ fontVariantNumeric: 'tabular-nums', minWidth: 0 }}>
              <span className="cine-section-eyebrow" style={{ fontSize: '10px' }}>
                {selectedSeats.length} Seat{selectedSeats.length > 1 ? 's' : ''} Selected
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: 500, minWidth: 0 }}>
                <span className="type-meta cine-truncate" style={{ fontSize: '13px' }}>
                  {selectedSeats.map((s) => s.id).join(', ')}
                </span>
                <span style={{ color: 'var(--text-muted)' }}>•</span>
                <span style={{ fontWeight: 600, fontSize: '1.125rem', color: 'var(--brand-orange)', flexShrink: 0 }}>
                  ₹{totalSeatPrice}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleProceed}
              disabled={holdLoading}
              className="cine-btn cine-btn-primary cine-btn-primary-glow"
              style={{ minHeight: '46px', paddingInline: '1.5rem', fontSize: '0.875rem' }}
            >
              {holdLoading ? (
                <>
                  <Loader2 size={16} className="cine-spin" />
                  <span>Reserving Seats...</span>
                </>
              ) : (
                <>
                  <span>Continue to Checkout (₹{totalSeatPrice})</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
