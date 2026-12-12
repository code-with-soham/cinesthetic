import React from 'react';
import { useBooking } from '../context/BookingContext';
import { CategoryType } from '../types';
import { SlidersHorizontal } from 'lucide-react';

interface CategoryNavProps {
  filtersOpen?: boolean;
  onToggleFilters?: () => void;
  activeFilterCount?: number;
}

export const CategoryNav: React.FC<CategoryNavProps> = ({
  filtersOpen = false,
  onToggleFilters,
  activeFilterCount = 0,
}) => {
  const { selectedCategory, setSelectedCategory, setViewState } = useBooking();

  const categories: { id: CategoryType; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'movies', label: 'Movies' },
    { id: 'concerts', label: 'Concerts' },
    { id: 'comedy', label: 'Comedy' },
    { id: 'experiences', label: 'Curated' },
  ];

  return (
    <div
      id="category-nav-section"
      className="relative md:sticky md:top-[56px] z-30 bg-[var(--bg-primary)]/95 backdrop-blur-md border-b border-[var(--border-subtle)] transition-colors"
    >
      <div className="cine-container flex items-center justify-between gap-3 py-2 md:py-0">
        {/* Primary Category Navigation — Clean scrollable chips on mobile, quiet underline tabs on desktop */}
        <div
          role="tablist"
          aria-label="Browse categories"
          className="flex items-center gap-1.5 md:gap-6 overflow-x-auto no-scrollbar scroll-smooth snap-x py-0.5 md:py-0 flex-1 min-w-0"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {categories.map((cat) => {
            const isActive =
              selectedCategory === cat.id ||
              (selectedCategory === 'events' && cat.id === 'all');
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={(e) => {
                  setSelectedCategory(cat.id);
                  setViewState({ type: 'home' });
                  e.currentTarget.scrollIntoView({
                    behavior: 'smooth',
                    block: 'nearest',
                    inline: 'center',
                  });
                }}
                className={`relative px-3.5 md:px-0 py-1.5 md:py-3.5 min-h-[36px] md:min-h-[46px] rounded-button md:rounded-none text-[13px] md:text-[13.5px] whitespace-nowrap transition-colors cursor-pointer shrink-0 snap-start ${
                  isActive
                    ? 'bg-[var(--brand-orange)] text-black font-semibold md:bg-transparent md:text-[var(--text-primary)]'
                    : 'bg-[var(--surface-elevated)]/80 text-[var(--text-secondary)] font-medium hover:text-[var(--text-primary)] md:bg-transparent'
                }`}
              >
                {cat.label}
                {/* Clean vermilion-orange underline indicator on desktop */}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="hidden md:block absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--brand-orange)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* On-Demand Filter Toggle (Collapses secondary filter controls out of default view) */}
        {onToggleFilters && (
          <button
            id="homepage-filters-toggle"
            type="button"
            onClick={onToggleFilters}
            aria-expanded={filtersOpen}
            aria-controls="homepage-filter-drawer"
            className={`flex items-center gap-1.5 px-2.5 md:px-3 py-1.5 rounded-button text-xs md:text-[13px] font-medium transition-colors cursor-pointer min-h-[36px] shrink-0 whitespace-nowrap border ${
              filtersOpen || activeFilterCount > 0
                ? 'border-[var(--brand-orange)]/60 text-[var(--brand-orange)] bg-[var(--brand-orange)]/10'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent hover:bg-[var(--surface-elevated)]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden xs:inline">Filters</span>
            {activeFilterCount > 0 && (
              <span className="font-mono text-[11px] tabular-nums">
                ({activeFilterCount})
              </span>
            )}
          </button>
        )}
      </div>
    </div>
  );
};
