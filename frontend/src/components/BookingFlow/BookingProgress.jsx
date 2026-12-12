import { Fragment } from 'react';
import { ArrowLeft, Check } from 'lucide-react';

export const BookingProgress = ({ currentStep, onStepClick, onBack, title }) => {
  const steps = [
    { num: 1, label: 'Date & Showtime', shortLabel: 'Date' },
    { num: 2, label: 'Seat Selection', shortLabel: 'Seats' },
    { num: 3, label: 'Checkout & Perks', shortLabel: 'Checkout' },
  ];

  return (
    <div className="cine-booking-progress">
      <div
        className="cine-container"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0, flex: '1 1 auto' }}>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go Back"
              className="cine-btn cine-btn-secondary"
              style={{ width: '40px', minWidth: '40px', minHeight: '40px', padding: 0 }}
              title="Go Back"
            >
              <ArrowLeft size={16} />
            </button>
          )}
          <div style={{ minWidth: 0 }}>
            <h2 className="font-display cine-truncate" style={{ fontWeight: 500, fontSize: '0.95rem' }}>
              {title}
            </h2>
            <span
              className="type-meta cine-truncate"
              style={{
                fontSize: '10px',
                color: 'var(--brand-orange)',
                textTransform: 'uppercase',
                fontWeight: 500,
                letterSpacing: '0.1em',
                display: 'block',
              }}
            >
              Step 0{currentStep} of 03
            </span>
          </div>
        </div>

        <div className="cine-rail-swipe-hint" style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', flexShrink: 0 }} role="list" aria-label="Booking steps">
          {steps.map((s) => {
            const isDone = s.num < currentStep;
            const isCurrent = s.num === currentStep;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => isDone && onStepClick?.(s.num)}
                disabled={!isDone}
                aria-label={`Step ${s.num}: ${s.label}`}
                aria-current={isCurrent ? 'step' : undefined}
                className={`cine-step-pill ${
                  isCurrent ? 'cine-step-pill--current' : isDone ? 'cine-step-pill--done' : ''
                }`}
                style={{ minHeight: '32px', minWidth: '32px', padding: '0.25rem 0.5rem' }}
              >
                {isDone ? <Check size={14} strokeWidth={2.5} /> : s.num}
              </button>
            );
          })}
        </div>

        <div className="cine-detail-desktop-only" style={{ alignItems: 'center', gap: '0.5rem', flexShrink: 0 }} role="list" aria-label="Booking steps">
          {steps.map((s, idx) => {
            const isDone = s.num < currentStep;
            const isCurrent = s.num === currentStep;

            return (
              <Fragment key={s.num}>
                <button
                  type="button"
                  onClick={() => isDone && onStepClick?.(s.num)}
                  disabled={!isDone}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`cine-step-pill ${
                    isCurrent ? 'cine-step-pill--current' : isDone ? 'cine-step-pill--done' : ''
                  }`}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px' }}>
                    {isDone ? <Check size={12} strokeWidth={2.5} /> : s.num}
                  </span>
                  <span>{s.label}</span>
                </button>

                {idx < steps.length - 1 && (
                  <div
                    style={{
                      height: '2px',
                      width: '20px',
                      backgroundColor: isDone ? 'rgba(16, 185, 129, 0.5)' : 'var(--border-subtle)',
                    }}
                  />
                )}
              </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
