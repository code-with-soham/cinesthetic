import { RotateCcw, X } from 'lucide-react';
import { countActiveFilters } from '../utils/responsive.js';

export const FilterPanel = ({
  filters,
  setFilters,
  availableLanguages,
  availableGenres,
  availableFormats,
  onClose,
}) => {
  const toggleLanguage = (lang) => {
    setFilters((prev) => ({
      ...prev,
      languages: prev.languages.includes(lang)
        ? prev.languages.filter((l) => l !== lang)
        : [...prev.languages, lang],
    }));
  };

  const toggleGenre = (genre) => {
    setFilters((prev) => ({
      ...prev,
      genres: prev.genres.includes(genre)
        ? prev.genres.filter((g) => g !== genre)
        : [...prev.genres, genre],
    }));
  };

  const toggleFormat = (fmt) => {
    setFilters((prev) => ({
      ...prev,
      formats: prev.formats.includes(fmt)
        ? prev.formats.filter((f) => f !== fmt)
        : [...prev.formats, fmt],
    }));
  };

  const resetFilters = () => {
    setFilters((prev) => ({
      ...prev,
      languages: [],
      genres: [],
      formats: [],
      sortBy: 'popularity',
    }));
  };

  const activeCount = countActiveFilters(filters);

  return (
    <div id="homepage-filter-drawer" className="cine-filter-drawer">
      <div className="cine-container" style={{ paddingBlock: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
          <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>
            Filter screenings {activeCount > 0 ? `(${activeCount} active)` : ''}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {activeCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="cine-btn cine-btn-ghost"
                style={{ minHeight: '34px', padding: '0.375rem 0.625rem', color: 'var(--brand-orange)' }}
              >
                <RotateCcw size={12} />
                <span>Clear all</span>
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="cine-dialog-close"
                style={{ width: '34px', height: '34px' }}
                aria-label="Close filters"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        <div className="cine-filter-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-muted)' }}>Language</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
              {availableLanguages.map((lang) => {
                const selected = filters.languages.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleLanguage(lang)}
                    className={`cine-filter-chip ${selected ? 'cine-filter-chip--selected' : ''}`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-muted)' }}>Format</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
              {availableFormats.map((fmt) => {
                const selected = filters.formats.includes(fmt);
                return (
                  <button
                    key={fmt}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleFormat(fmt)}
                    className={`cine-filter-chip ${selected ? 'cine-filter-chip--selected' : ''}`}
                  >
                    {fmt}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-muted)' }}>Genre</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
              {availableGenres.map((genre) => {
                const selected = filters.genres.includes(genre);
                return (
                  <button
                    key={genre}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleGenre(genre)}
                    className={`cine-filter-chip ${selected ? 'cine-filter-chip--selected' : ''}`}
                  >
                    {genre}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
