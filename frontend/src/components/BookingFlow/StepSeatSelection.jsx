import { SeatLens } from './SeatLens.jsx';
import { centreAisle } from '../../utils/seatFinder.js';
import { Fragment, useMemo, useEffect, useRef, useState } from 'react';
import { useBooking } from '../../context/BookingContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { bookingService } from '../../services/bookingService.js';
import { ArrowRight, Maximize2, ZoomIn, Loader2, AlertCircle } from 'lucide-react';
import { computeSeatMapScale } from '../../utils/responsive.js';

import { seatAlternatives } from '../../utils/recovery.js';
import { WandSparkles } from 'lucide-react';

const NATURAL_ROW_WIDTH = 620;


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
    setSelectedSeats,
    setHoldUntil,
  } = useBooking();
  const { isAuthenticated, openAuthModal } = useAuth();

  const mapContainerRef = useRef(null);
  const activeRequest = useRef(null);
  const [containerWidth, setContainerWidth] = useState(NATURAL_ROW_WIDTH);
  const [viewMode, setViewMode] = useState('fit');

  const [inventorySeats, setInventorySeats] = useState(null);
  const [seatsLoading, setSeatsLoading] = useState(false);
  const [holdLoading, setHoldLoading] = useState(false);
  const selection = useRef(selectedSeats);
  selection.current = selectedSeats;
  const [lost, setLost] = useState([]);
  const recoveryPanel = useRef(null);
  const generation = useRef(0);
  useEffect(() => {
    if (lost.length) recoveryPanel.current?.scrollIntoView({behavior:'smooth',block:'center'});
  }, [lost]);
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
  }, [seatsLoading]);

  const showId = selectedShowtime?._id || selectedShowtime?.id;

  useEffect(() => {
    if (!showId || !/^[a-f0-9]{24}$/i.test(String(showId))) {
      setInventorySeats(null);
      return;
    }

    let cancelled = false;
    setSeatsLoading(true);
    setSeatError(null);

    setLost([]);
    const refresh = async () => {
      const epoch = ++generation.current;
      try {
        const records = await bookingService.getShowSeats(showId);
        if (cancelled || activeRequest.current || epoch !== generation.current) return;
        setInventorySeats(records);
        setSeatError(records.length ? null : 'No seats have been published for this show.');
        const original = selection.current;
        if (original.some(s=>!records.some(r=>r.seatId._id===s._id && r.status==='AVAILABLE'))) {
          setLost(original);
          setSelectedSeats([]);
        }
      } catch (err) {
        if (!cancelled && !activeRequest.current && epoch === generation.current) {
          setSeatError(err.message);
          // Preserve the selection on connectivity failures. The server rechecks it at checkout.
        }
      } finally {
        if (!cancelled) setSeatsLoading(false);
      }
    };
    void refresh();
    const interval = setInterval(refresh, 8000);
    return () => {
      activeRequest.current = null;
      clearInterval(interval);
      cancelled = true;
    };
  }, [showId]);

  const fitScale = useMemo(
    () => computeSeatMapScale(containerWidth, NATURAL_ROW_WIDTH, 0.5),
    [containerWidth]
  );
  const isNarrowViewport = fitScale < 0.98 && !inventorySeats?.some(r => r.seatId.seatNumber > 14);
  const activeScale = isNarrowViewport && viewMode === 'fit' ? fitScale : 1;

  // Build seat matrix from live backend ShowInventory only
  const seatTiers = useMemo(() => {
    const basePrice = Number(selectedShowtime?.price);

    if (inventorySeats && inventorySeats.length > 0) {
      const grouped = new Map();
      const now = Date.now();

      for (const inv of inventorySeats) {
        const seatDoc = inv.seatId || {};
        const row = String(seatDoc.rowLabel || 'A');
        const number = Number(seatDoc.seatNumber || 1);
        const seatType = String(seatDoc.seatType || 'REGULAR').toUpperCase();
        const tierLabel = seatType === 'PREMIUM' ? 'Premium' : 'Executive';
        const seatPrice = seatType === 'PREMIUM' ? Math.round(Math.round(basePrice * 100) * 1.5) / 100 : basePrice;
        const label = `${row}${number}`;
        const seatDbId = seatDoc._id || inv._id || label;

        const isHeldActive =
          inv.status === 'HELD' &&
          (!inv.holdUntil || new Date(inv.holdUntil).getTime() > now);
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

    return [];
  }, [inventorySeats, selectedShowtime]);

  const options = useMemo(()=>seatAlternatives(seatTiers,lost),[seatTiers,lost]);
  const totalSeatPrice = selectedSeats.reduce((sum, s) => sum + s.price, 0);

  const handleProceed = async (requested = selectedSeats) => {
    setSeatError(null);
    const dbSeatIds = requested
      .map((s) => s._id)
      .filter((id) => id && /^[a-f0-9]{24}$/i.test(String(id)));

    if (showId && /^[a-f0-9]{24}$/i.test(String(showId)) && dbSeatIds.length > 0) {
      if (!isAuthenticated) {
        setSeatError('Please sign in to lock and reserve these seats.');
        openAuthModal('user');
        return;
      }

      if (activeRequest.current) return;
      generation.current++;
      activeRequest.current = dbSeatIds;
      setHoldLoading(true);
      try {
        const hold = await bookingService.holdSeats(showId, dbSeatIds);
        if (activeRequest.current !== dbSeatIds) {
          // Navigation won the race with the hold response.
          await bookingService.releaseSeats(showId, dbSeatIds).catch(() => {});
          return;
        }
        setSelectedSeats(requested);
        setHoldUntil(hold.holdUntil);
      } catch (err) {
        if (activeRequest.current !== dbSeatIds) return;
        if (err.status === 409 && !err.message.includes('show is no longer')) {
          setSelectedSeats([]);
          setInventorySeats(null);
          setLost(requested);
          try {
            const latest = await bookingService.getShowSeats(showId);
            if (activeRequest.current === dbSeatIds) setInventorySeats(latest);
          } catch (error) { setSeatError(error.message); }
        } else setSeatError(err.message);
        activeRequest.current = null;
        return;
      } finally {
        setHoldLoading(false);
      }
    } else return;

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

      {!lost.length && !seatsLoading && seatTiers.length > 0 && (
        <SeatLens key={showId} rows={seatTiers} selected={selectedSeats}
          disabled={holdLoading} onSelect={setSelectedSeats} />
      )}

      {lost.length>0 && <section ref={recoveryPanel} className="party-box recovery" aria-live="polite">
        <div className="party-line"><span className="party-label"><WandSparkles size={16}/> Smart seat recovery</span>
          <button className="party-link" disabled={holdLoading} onClick={()=>setLost([])}>Choose manually</button></div>
        <h3>Let’s keep {lost.length===1?'you close':'everyone together'}</h3>
        <p>{lost.map(s=>s.id).join(', ')} changed before checkout. These alternatives stay within your original seat budget.</p>
        <div className="recovery-grid">
          {options.map(({block,total,reason})=><button key={block[0].id} className="party-choice" disabled={holdLoading}
            onClick={()=>handleProceed(block)}>
            <span>{reason} · {block[0].tier}</span>
            <strong>{block.map(s=>s.id).join(' · ')}</strong>
            <b>Hold for ₹{total} <ArrowRight size={14}/></b>
          </button>)}
        </div>
        {!options.length && <p>{!inventorySeats?'Checking availability…':'No adjacent match right now. Pick seats on the map or try another show.'}</p>}
      </section>}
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
                    height: `${Math.ceil((seatTiers.length * 52 + 140) * activeScale)}px`,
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
                const midIndex = centreAisle(tierGroup.seats);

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
                          const hasAisleAfter = seatIdx === midIndex - 1;

                          return (
                            <Fragment key={seat.id}>
                              <button
                                type="button"
                                disabled={isReserved || holdLoading}
                                onClick={() => {setLost([]);toggleSeatSelection(seat)}}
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
              onClick={()=>handleProceed()}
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
