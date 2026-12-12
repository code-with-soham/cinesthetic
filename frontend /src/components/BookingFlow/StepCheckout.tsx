import React, { useState, useEffect } from 'react';
import { useBooking } from '../../context/BookingContext';
import { CreditCard, Plus, Minus, Check, ShieldCheck } from 'lucide-react';

interface StepCheckoutProps {
  onCompleteBooking: () => void;
}

export const StepCheckout: React.FC<StepCheckoutProps> = () => {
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
    foodAddons,
    updateFoodQuantity,
    applyPromoCode,
    discountPercentage,
    completePayment,
    selectedCity,
    setViewState
  } = useBooking();

  const [inputCode, setInputCode] = useState('');
  const [codeError, setCodeError] = useState(false);
  const [codeSuccess, setCodeSuccess] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'apple' | 'google' | 'upi'>('card');
  const [isProcessing, setIsProcessing] = useState(false);

  const isMovie = bookingItem?.type === 'movie';
  const itemData = bookingItem?.data;

  // Calculation Math
  const ticketBasePrice = isMovie
    ? selectedSeats.reduce((sum, s) => sum + s.price, 0)
    : selectedSeats.length * ((itemData as any)?.startingPrice || 65);

  const foodTotal = foodAddons.reduce((sum, f) => sum + f.price * f.quantity, 0);
  const subtotal = (ticketBasePrice || 40) + foodTotal;
  const discountAmount = (subtotal * discountPercentage) / 100;
  const convenienceFee = 4.5;
  const grandTotal = Math.max(0, subtotal - discountAmount + convenienceFee);

  const handleApplyCode = (e: React.FormEvent) => {
    e.preventDefault();
    const success = applyPromoCode(inputCode);
    if (success) {
      setCodeSuccess(true);
      setCodeError(false);
    } else {
      setCodeError(true);
      setCodeSuccess(false);
    }
  };

  const handlePayNow = () => {
    setIsProcessing(true);
    const mappedMethod: 'card' | 'upi' | 'wallet' =
      paymentMethod === 'card' ? 'card' : paymentMethod === 'upi' ? 'upi' : 'wallet';
    setTimeout(() => {
      completePayment(mappedMethod);
      setIsProcessing(false);
    }, 1200);
  };

  if (!bookingItem || !itemData) {
    return (
      <div className="cine-container py-16 text-center space-y-4">
        <h3 className="font-display font-medium text-lg text-[var(--text-primary)]">
          No active booking draft
        </h3>
        <p className="text-sm text-[var(--text-secondary)]">
          Select a movie or live event from the catalogue to start booking seats.
        </p>
        <button
          type="button"
          onClick={() => setViewState({ type: 'home' })}
          className="px-5 py-2.5 min-h-[44px] rounded-button bg-[var(--brand-orange)] text-black type-button text-xs cursor-pointer"
        >
          Browse Catalogue
        </button>
      </div>
    );
  }

  return (
    <div className="cine-container py-5 sm:py-6 md:py-8 pb-32 md:pb-24 space-y-6 sm:space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Column: Booking Details & Gourmet Food Addons */}
        <div className="lg:col-span-7 space-y-6 sm:space-y-8 min-w-0">
          {/* Order Summary Header Card */}
          <div className="rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-4 sm:p-6 space-y-4">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--brand-orange)] font-medium tabular-nums">
              01 / Order Summary
            </h3>

            <div className="flex items-start gap-3.5 sm:gap-4 pb-4 border-b border-[var(--border-subtle)]">
              <img
                src={isMovie ? (itemData as any).poster : (itemData as any).image}
                alt={itemData.title}
                className="w-16 h-24 object-cover rounded-button shadow-md shrink-0"
              />
              <div className="space-y-1 min-w-0 flex-1">
                <span className="inline-block px-2 py-0.5 rounded-badge bg-[var(--brand-orange)]/15 text-[var(--brand-orange)] font-mono text-[10px] font-medium uppercase tracking-[0.08em]">
                  {isMovie ? 'Cinema Pass' : 'Live Event Ticket'}
                </span>
                <h4 className="font-display font-medium text-base sm:text-lg text-[var(--text-primary)] leading-snug">
                  {itemData?.title}
                </h4>
                <p className="text-xs text-[var(--text-muted)]">
                  {isMovie ? selectedVenue?.name : (itemData as any).venueName}, {selectedCity}
                </p>
                <p className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
                  {isMovie ? selectedShowtime?.time : (itemData as any).time} ({selectedShowtime?.format || 'IMAX'})
                </p>
              </div>
            </div>

            {/* Seats summary */}
            <div className="flex items-center justify-between gap-2 flex-wrap text-xs font-mono tabular-nums">
              <span className="text-[var(--text-muted)]">Reserved Seats:</span>
              <span className="font-medium text-[var(--brand-orange)]">
                {selectedSeats.length > 0 ? selectedSeats.map((s) => s.id).join(', ') : '2 Passes'}
              </span>
            </div>
          </div>

          {/* Gourmet Food & Beverage Add-ons */}
          <div className="rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-4 sm:p-6 space-y-4">
            <div className="border-b border-[var(--border-subtle)] pb-3">
              <h3 className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--brand-orange)] font-medium tabular-nums">
                02 / Gourmet Cinema Snacks & Drinks
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Prepared fresh and delivered to your seat
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              {foodAddons.map((food) => (
                <div
                  key={food.id}
                  className="flex items-center gap-3 p-3 rounded-tab bg-[var(--surface-elevated)] border border-[var(--border-subtle)] min-w-0"
                >
                  <img
                    src={food.image}
                    alt={food.name}
                    loading="lazy"
                    decoding="async"
                    className="w-14 h-14 object-cover rounded-badge shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h5 className="font-medium text-[13px] text-[var(--text-primary)] truncate">
                      {food.name}
                    </h5>
                    <span className="font-mono text-xs text-[var(--brand-orange)] font-medium block mt-0.5 tabular-nums">
                      ₹{food.price}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 bg-[var(--bg-primary)] p-1 rounded-button border border-[var(--border-subtle)] shrink-0">
                    <button
                      type="button"
                      onClick={() => updateFoodQuantity(food.id, -1)}
                      aria-label={`Remove one ${food.name}`}
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-badge flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] cursor-pointer transition-colors"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono text-xs font-medium w-5 text-center tabular-nums">
                      {food.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateFoodQuantity(food.id, 1)}
                      aria-label={`Add one ${food.name}`}
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-badge flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--brand-orange)] hover:bg-[var(--surface-elevated)] cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Payment & Checkout Summary Box */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-[132px]">
          <div className="rounded-card bg-[var(--surface-card)] border border-[var(--border-strong)] p-4 sm:p-6 space-y-5 sm:space-y-6 shadow-xl">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--brand-orange)] font-medium border-b border-[var(--border-subtle)] pb-3 tabular-nums">
              03 / Payment Summary
            </h3>

            {/* Promo Code Form */}
            <form onSubmit={handleApplyCode} className="space-y-2">
              <label
                htmlFor="checkout-promo-code"
                className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-[0.1em] block"
              >
                Promo Code / Coupon
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="checkout-promo-code"
                  type="text"
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value)}
                  placeholder="e.g. CINE2026"
                  className="w-full min-w-0 min-h-[44px] px-3 py-2 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)] uppercase font-mono focus:outline-none focus:border-[var(--brand-orange)]"
                />
                <button
                  type="submit"
                  className="px-4 min-h-[44px] rounded-button bg-[var(--surface-elevated)] hover:bg-[var(--brand-orange)] hover:text-black border border-[var(--border-subtle)] type-button text-[13px] transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  Apply
                </button>
              </div>
              {codeSuccess && (
                <p className="text-[11px] font-mono text-emerald-400 flex items-center gap-1 tabular-nums">
                  <Check className="w-3 h-3" /> Promo applied: {discountPercentage}% off
                </p>
              )}
              {codeError && (
                <p className="text-[11px] font-mono text-rose-400">
                  Invalid code. Try "CINE2026" for 15% discount.
                </p>
              )}
            </form>

            {/* Price breakdown list */}
            <div className="space-y-2.5 text-xs font-mono border-y border-[var(--border-subtle)] py-4 tabular-nums">
              <div className="flex items-center justify-between gap-2 text-[var(--text-secondary)]">
                <span>Tickets ({selectedSeats.length || 2}):</span>
                <span>₹{ticketBasePrice.toFixed(2)}</span>
              </div>

              {foodTotal > 0 && (
                <div className="flex items-center justify-between gap-2 text-[var(--text-secondary)]">
                  <span>Gourmet Add-ons:</span>
                  <span>₹{foodTotal.toFixed(2)}</span>
                </div>
              )}

              {discountAmount > 0 && (
                <div className="flex items-center justify-between gap-2 text-emerald-400 font-medium">
                  <span>Promo Discount ({discountPercentage}%):</span>
                  <span>-₹{discountAmount.toFixed(2)}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 text-[var(--text-muted)]">
                <span>Convenience Fee & Taxes:</span>
                <span>₹{convenienceFee.toFixed(2)}</span>
              </div>

              <div className="flex items-center justify-between gap-2 font-sans font-medium text-sm text-[var(--text-primary)] border-t border-[var(--border-subtle)] pt-3">
                <span>Final Total</span>
                <span className="font-sans font-semibold text-xl tracking-[-0.02em] text-[var(--brand-orange)] tabular-nums">
                  ₹{grandTotal.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-2.5">
              <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--text-muted)] block">
                Select Payment Method
              </span>
              <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                {[
                  { id: 'card', label: 'Card', fullLabel: 'Credit Card', icon: <CreditCard className="w-4 h-4 shrink-0" /> },
                  { id: 'apple', label: 'Apple Pay', fullLabel: 'Apple Pay', icon: <span className="font-medium shrink-0">Pay</span> },
                  { id: 'google', label: 'Google Pay', fullLabel: 'Google Pay', icon: <span className="font-medium shrink-0">GPay</span> },
                  { id: 'upi', label: 'UPI', fullLabel: 'UPI / NetBank', icon: <span className="font-medium shrink-0">UPI</span> }
                ].map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id as any)}
                    aria-pressed={paymentMethod === pm.id}
                    className={`flex items-center justify-center xs:justify-start gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-3 min-h-[46px] rounded-button border text-xs sm:text-[13px] font-medium transition-all cursor-pointer min-w-0 ${
                      paymentMethod === pm.id
                        ? 'bg-[var(--brand-orange)] text-black border-[var(--brand-orange)] shadow-md font-semibold'
                        : 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--text-muted)]'
                    }`}
                  >
                    {pm.icon}
                    <span className="truncate xs:hidden">{pm.label}</span>
                    <span className="truncate hidden xs:inline">{pm.fullLabel}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Pay Action Button */}
            <button
              type="button"
              onClick={handlePayNow}
              disabled={isProcessing}
              className="w-full py-3.5 sm:py-4 min-h-[50px] px-4 rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-sm tabular-nums flex items-center justify-center gap-2 transition-all shadow-[0_0_25px_rgba(255,77,0,0.45)] cursor-pointer disabled:opacity-70"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{isProcessing ? 'Confirming Payment...' : `Pay ₹${grandTotal.toFixed(2)} & Get Ticket`}</span>
            </button>

            <p className="text-[10px] text-[var(--text-muted)] text-center font-mono tracking-[0.06em] uppercase">
              256-Bit Encrypted Secure Payment Checkout
            </p>
          </div>
        </div>
      </div>
      {/* Mobile Sticky Bottom Checkout Pay Bar (< 768px) */}
      <div
        id="mobile-checkout-sticky-bar"
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-[var(--surface-card)]/95 backdrop-blur-lg border-t border-[var(--border-strong)] py-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] shadow-[0_-8px_24px_rgba(0,0,0,0.65)]"
      >
        <div className="cine-container flex items-center justify-between gap-3">
          <div className="tabular-nums shrink-0">
            <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-[var(--text-muted)] block leading-none">
              Final Total
            </span>
            <span className="font-sans font-semibold text-lg text-[var(--brand-orange)]">
              ₹{grandTotal.toFixed(2)}
            </span>
          </div>

          <button
            type="button"
            onClick={handlePayNow}
            disabled={isProcessing}
            className="flex-1 min-h-[46px] px-4 py-3 rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-sm tabular-nums flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-[0_0_20px_rgba(255,77,0,0.4)] cursor-pointer disabled:opacity-70 whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{isProcessing ? 'Confirming...' : 'Pay & Get Ticket'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
