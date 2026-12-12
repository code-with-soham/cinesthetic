import React from 'react';
import { ArrowLeft, Check } from 'lucide-react';

interface BookingProgressProps {
  currentStep: number;
  onStepClick?: (step: number) => void;
  onBack?: () => void;
  title: string;
}

export const BookingProgress: React.FC<BookingProgressProps> = ({
  currentStep,
  onStepClick,
  onBack,
  title
}) => {
  const steps = [
    { num: 1, label: 'Date & Showtime', shortLabel: 'Date' },
    { num: 2, label: 'Seat Selection', shortLabel: 'Seats' },
    { num: 3, label: 'Checkout & Perks', shortLabel: 'Checkout' }
  ];

  return (
    <div className="bg-[var(--surface-elevated)]/95 backdrop-blur-md border-b border-[var(--border-subtle)] py-2.5 md:py-3.5 sticky top-[52px] md:top-[60px] z-30 transition-colors">
      <div className="cine-container flex items-center justify-between gap-3 md:gap-4">
        {/* Title & Back Button */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 md:flex-initial">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go Back"
              className="w-10 h-10 shrink-0 rounded-button bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--brand-orange)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-all cursor-pointer"
              title="Go Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div className="min-w-0">
            <h2 className="font-display font-medium text-sm sm:text-base text-[var(--text-primary)] truncate">
              {title}
            </h2>
            <span className="text-[10px] font-mono text-[var(--brand-orange)] uppercase font-medium tracking-[0.1em] tabular-nums block truncate">
              Step 0{currentStep} of 03
              <span className="md:hidden text-[var(--text-muted)]">
                {' '}· {steps[currentStep - 1]?.shortLabel}
              </span>
            </span>
          </div>
        </div>

        {/* Compact Mobile Stepper (< md) */}
        <div className="flex md:hidden items-center gap-1.5 shrink-0" role="list" aria-label="Booking steps">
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
                className={`h-8 min-w-[32px] px-2 rounded-button font-mono text-[11px] font-medium tabular-nums flex items-center justify-center transition-all ${
                  isCurrent
                    ? 'bg-[var(--brand-orange)] text-black font-semibold shadow-[0_0_12px_rgba(255,77,0,0.4)]'
                    : isDone
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 cursor-pointer'
                    : 'bg-[var(--surface-card)] text-[var(--text-muted)] border border-[var(--border-subtle)] opacity-60'
                }`}
              >
                {isDone ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : s.num}
              </button>
            );
          })}
        </div>

        {/* Full Step Indicator Bar (md and up) */}
        <div className="hidden md:flex items-center gap-2 lg:gap-3 shrink-0" role="list" aria-label="Booking steps">
          {steps.map((s, idx) => {
            const isDone = s.num < currentStep;
            const isCurrent = s.num === currentStep;

            return (
              <React.Fragment key={s.num}>
                <button
                  type="button"
                  onClick={() => isDone && onStepClick?.(s.num)}
                  disabled={!isDone}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-tab type-nav text-xs whitespace-nowrap transition-all ${
                    isCurrent
                      ? 'bg-[var(--brand-orange)] text-black font-semibold shadow-[0_0_15px_rgba(255,77,0,0.4)]'
                      : isDone
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 cursor-pointer hover:bg-emerald-500/25'
                      : 'bg-[var(--surface-card)] text-[var(--text-muted)] border border-[var(--border-subtle)] opacity-60'
                  }`}
                >
                  <span className="w-4 h-4 rounded-circle flex items-center justify-center text-[10px] font-mono font-medium tabular-nums">
                    {isDone ? <Check className="w-3 h-3 stroke-[2.5]" /> : s.num}
                  </span>
                  <span>{s.label}</span>
                </button>

                {idx < steps.length - 1 && (
                  <div className={`h-0.5 w-4 lg:w-6 ${isDone ? 'bg-emerald-500/50' : 'bg-[var(--border-subtle)]'}`} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
