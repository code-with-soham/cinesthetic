import { useState, useEffect } from 'react';
import { useBooking } from '../../context/BookingContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { Plus, Minus, Check, ShieldCheck, AlertCircle, LogIn } from 'lucide-react';

export const StepCheckout = () => {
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
    foodAddons,
    updateFoodQuantity,
    applyPromoCode,
    discountPercentage,
    completePayment,
    holdUntil,
    checkoutLocked,
    setViewState,
  } = useBooking();
  const { isAuthenticated, openAuthModal } = useAuth();

  const [inputCode, setInputCode] = useState('');
  const [codeError, setCodeError] = useState(false);
  const [codeSuccess, setCodeSuccess] = useState(false);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((new Date(holdUntil).getTime() - now) / 1000));
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState(null);

  const isMovie = bookingItem?.type === 'movie';
  const itemData = bookingItem?.data;

  const ticketBasePrice = selectedSeats.reduce((sum, s) => sum + s.price, 0);
  const foodTotal = foodAddons.reduce((sum, f) => sum + f.price * f.quantity, 0);
  const subtotal = ticketBasePrice + foodTotal;
  const discountAmount = Math.round(Math.round(subtotal * 100) * discountPercentage / 100) / 100;
  const convenienceFee = 4.5;
  const grandTotal = Math.round((subtotal - discountAmount + convenienceFee) * 100) / 100;

  const handleApplyCode = (e) => {
    e.preventDefault();
    if (checkoutLocked || isProcessing) return;
    const success = applyPromoCode(inputCode);
    if (success) {
      setCodeSuccess(true);
      setCodeError(false);
    } else {
      setCodeError(true);
      setCodeSuccess(false);
    }
  };

  const handlePayNow = async () => {
    setCheckoutError(null);
    if (!isAuthenticated) {
      setCheckoutError('Please sign in to complete your booking and receive your pass.');
      openAuthModal('user');
      return;
    }

    setIsProcessing(true);
    try {
      await completePayment(grandTotal);
    } catch (err) {
      setCheckoutError(err?.message || 'Payment could not be processed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!bookingItem || !itemData) {
    return (
      <div className="cine-container" style={{ paddingBlock: '4rem', textAlign: 'center' }}>
        <div className="cine-empty-box" style={{ maxWidth: '30rem', marginInline: 'auto' }}>
          <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem' }}>
            No active booking draft
          </h3>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            Select a movie or live event from the catalogue to start booking seats.
          </p>
          <button
            type="button"
            onClick={() => setViewState({ type: 'home' })}
            className="cine-btn cine-btn-primary"
          >
            Browse Catalogue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="cine-container" style={{ paddingBlock: '1.75rem 8rem' }}>
      <div className="cine-checkout-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', minWidth: 0 }}>
          <div className="cine-card" style={{ padding: '1.375rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <h3 className="cine-section-eyebrow">01 / Order Summary</h3>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-subtle)' }}>
              <img
                src={isMovie ? itemData.poster : itemData.image}
                alt={itemData.title}
                style={{ width: '64px', height: '96px', objectFit: 'cover', borderRadius: 'var(--radius-button)', flexShrink: 0 }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', minWidth: 0, flex: 1 }}>
                <span className="cine-badge cine-badge-orange" style={{ alignSelf: 'flex-start' }}>
                  {isMovie ? 'Cinema Pass' : 'Live Event Ticket'}
                </span>
                <h4 className="font-display" style={{ fontWeight: 500, fontSize: '1.05rem', lineHeight: 1.3 }}>
                  {itemData.title}
                </h4>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  {selectedVenue?.name}, {selectedVenue?.city}
                </p>
                <p className="type-meta" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {selectedShowtime?.date} · {selectedShowtime?.time} IST ({selectedShowtime?.format || 'IMAX'})
                </p>
              </div>
            </div>

            <div className="type-meta" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap', fontSize: '12px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Reserved Seats:</span>
              <span style={{ fontWeight: 500, color: 'var(--brand-orange)' }}>
                {selectedSeats.map((s) => s.id).join(', ')}
              </span>
            </div>
          </div>

          {foodAddons.length > 0 && <div className="cine-card" style={{ padding: '1.375rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <h3 className="cine-section-eyebrow">02 / Venue refreshments</h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Optional items offered by this venue
              </p>
            </div>

            <div className="cine-addons-grid">
              {foodAddons.map((food) => (
                <div key={food.id} className="cine-addon-card">

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h5 className="cine-truncate" style={{ fontWeight: 500, fontSize: '13px' }}>
                      {food.name}
                    </h5>
                    <span className="type-meta" style={{ fontSize: '12px', color: 'var(--brand-orange)', fontWeight: 500, display: 'block', marginTop: '2px' }}>
                      ₹{food.price}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      backgroundColor: 'var(--bg-primary)',
                      padding: '0.25rem',
                      borderRadius: 'var(--radius-button)',
                      border: '1px solid var(--border-subtle)',
                      flexShrink: 0,
                    }}
                  >
                    <button
                      type="button"
                      disabled={checkoutLocked || isProcessing} onClick={() => updateFoodQuantity(food.id, -1)}
                      aria-label={`Remove one ${food.name}`}
                      className="cine-btn-ghost"
                      style={{ width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', borderRadius: 'var(--radius-badge)' }}
                    >
                      <Minus size={14} />
                    </button>
                    <span className="type-meta" style={{ fontSize: '12px', fontWeight: 500, width: '20px', textAlign: 'center' }}>
                      {food.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={checkoutLocked || isProcessing} onClick={() => updateFoodQuantity(food.id, 1)}
                      aria-label={`Add one ${food.name}`}
                      className="cine-btn-ghost"
                      style={{ width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', borderRadius: 'var(--radius-badge)' }}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>}
        </div>

        <div style={{ position: 'sticky', top: '120px' }}>
          <div className="cine-card" style={{ padding: '1.375rem', borderColor: 'var(--border-strong)', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <h3 className="cine-section-eyebrow" style={{ borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.75rem' }}>
              {foodAddons.length ? '03' : '02'} / Payment Summary
            </h3>

            {!isAuthenticated && (
              <div className="cine-alert cine-alert-amber" style={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <span>Sign in required to confirm your reservation.</span>
                <button
                  type="button"
                  onClick={() => openAuthModal('user')}
                  className="cine-btn cine-btn-amber"
                  style={{ minHeight: '34px', padding: '0.25rem 0.75rem', fontSize: '11px' }}
                >
                  <LogIn size={12} />
                  <span>Sign In</span>
                </button>
              </div>
            )}

            {checkoutError && (
              <div role="alert" className="cine-alert cine-alert-error">
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{checkoutError}</span>
              </div>
            )}

            <form onSubmit={handleApplyCode} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label
                htmlFor="checkout-promo-code"
                className="type-meta"
                style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}
              >
                Promo Code / Coupon
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  id="checkout-promo-code"
                  disabled={isProcessing || checkoutLocked}
                  type="text"
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value)}
                  placeholder="e.g. CINE2026"
                  className="cine-input type-meta"
                  style={{ textTransform: 'uppercase', fontSize: '12px' }}
                />
                <button
                  type="submit"
                  disabled={isProcessing || checkoutLocked}
                  className="cine-btn cine-btn-secondary"
                  style={{ minHeight: '42px', paddingInline: '1rem' }}
                >
                  Apply
                </button>
              </div>
              {codeSuccess && (
                <p className="type-meta" style={{ fontSize: '11px', color: 'var(--color-emerald-light)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Check size={12} /> Promo applied: {discountPercentage}% off
                </p>
              )}
              {codeError && (
                <p className="type-meta" style={{ fontSize: '11px', color: 'var(--color-red-light)' }}>
                  Invalid code. Try &ldquo;CINE2026&rdquo; for 15% discount.
                </p>
              )}
            </form>

            <div
              className="type-meta"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.625rem',
                fontSize: '12px',
                borderBlock: '1px solid var(--border-subtle)',
                paddingBlock: '1rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>Tickets ({selectedSeats.length}):</span>
                <span>₹{ticketBasePrice.toFixed(2)}</span>
              </div>

              {foodTotal > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>Refreshments</span>
                  <span>₹{foodTotal.toFixed(2)}</span>
                </div>
              )}

              {discountAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-emerald-light)', fontWeight: 500 }}>
                  <span>Promo Discount ({discountPercentage}%):</span>
                  <span>-₹{discountAmount.toFixed(2)}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
                <span>Convenience Fee &amp; Taxes:</span>
                <span>₹{convenienceFee.toFixed(2)}</span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontFamily: 'var(--font-sans)',
                  fontWeight: 500,
                  fontSize: '0.875rem',
                  color: 'var(--text-primary)',
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: '0.75rem',
                }}
              >
                <span>Final Total</span>
                <span style={{ fontWeight: 600, fontSize: '1.25rem', color: 'var(--brand-orange)' }}>
                  ₹{grandTotal.toFixed(2)}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
                Razorpay · Test mode
              </span>
              <p style={{ fontSize: '0.875rem', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
                Choose <strong>Netbanking</strong>, select any bank, then choose <strong>Success</strong> on the simulated bank page.
                No money moves. Do not scan a QR code or enter real banking details.
              </p>
              <p role="status">
                {seconds ? `Seats held for ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
                  : 'Hold expired. Go back to select seats again.'}
              </p>
              {checkoutLocked && <p>Order created. Retry this order or go back to change your selection.</p>}
            </div>

            <button
              type="button"
              onClick={handlePayNow}
              disabled={isProcessing || (!seconds && !checkoutLocked)}
              className="cine-btn cine-btn-primary cine-btn-primary-glow"
              style={{ width: '100%', minHeight: '50px', fontSize: '0.875rem' }}
            >
              <ShieldCheck size={16} />
              <span>
                {isProcessing ? 'Confirming Payment...' : `Test payment · ₹${grandTotal.toFixed(2)}`}
              </span>
            </button>
          </div>
        </div>
      </div>

      <div id="mobile-checkout-sticky-bar" className="cine-sticky-cta-bar cine-mobile-only-sticky">
        <div className="cine-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
          <div style={{ fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
            <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', display: 'block', lineHeight: 1 }}>
              Final Total
            </span>
            <span style={{ fontWeight: 600, fontSize: '1.125rem', color: 'var(--brand-orange)' }}>
              ₹{grandTotal.toFixed(2)}
            </span>
          </div>

          <button
            type="button"
            onClick={handlePayNow}
            disabled={isProcessing || (!seconds && !checkoutLocked)}
            className="cine-btn cine-btn-primary cine-btn-primary-glow"
            style={{ flex: 1, minHeight: '46px', fontSize: '0.875rem' }}
          >
            <ShieldCheck size={16} />
            <span>{isProcessing ? 'Confirming...' : 'Test payment'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
