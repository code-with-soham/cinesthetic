import { useBooking } from '../context/BookingContext.jsx';
import { SlidersHorizontal } from 'lucide-react';

export const CategoryNav = ({
  filtersOpen = false,
  onToggleFilters,
  activeFilterCount = 0,
}) => {
  const { selectedCategory, setSelectedCategory, setViewState } = useBooking();

  const categories = [
    { id: 'all', label: 'All' },
    { id: 'movies', label: 'Movies' },
    { id: 'concerts', label: 'Concerts' },
    { id: 'comedy', label: 'Comedy' },
    { id: 'experiences', label: 'Curated' },
  ];

  return (
    <div id="category-nav-section" className="cine-cat-nav">
      <div className="cine-container cine-cat-nav-inner">
        <div role="tablist" aria-label="Browse categories" className="cine-cat-tabs no-scrollbar">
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
                className={`cine-cat-tab ${isActive ? 'cine-cat-tab--active' : ''}`}
              >
                {cat.label}
                {isActive && <span aria-hidden="true" className="cine-cat-tab-underline" />}
              </button>
            );
          })}
        </div>

        {onToggleFilters && (
          <button
            id="homepage-filters-toggle"
            type="button"
            onClick={onToggleFilters}
            aria-expanded={filtersOpen}
            aria-controls="homepage-filter-drawer"
            className={`cine-filter-toggle-btn ${
              filtersOpen || activeFilterCount > 0 ? 'cine-filter-toggle-btn--active' : ''
            }`}
          >
            <SlidersHorizontal size={14} style={{ flexShrink: 0 }} />
            <span className="cine-header-city-label">Filters</span>
            {activeFilterCount > 0 && (
              <span className="type-meta" style={{ fontSize: '11px' }}>
                ({activeFilterCount})
              </span>
            )}
          </button>
        )}
      </div>
    </div>
  );
};
