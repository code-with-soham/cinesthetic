import React from 'react';
import { FilterOptions } from '../types';
import { RotateCcw, X } from 'lucide-react';
import { countActiveFilters } from '../utils/responsive';

interface FilterPanelProps {
  filters: FilterOptions;
  setFilters: React.Dispatch<React.SetStateAction<FilterOptions>>;
  availableLanguages: string[];
  availableGenres: string[];
  availableFormats: string[];
  onClose?: () => void;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  filters,
  setFilters,
  availableLanguages,
  availableGenres,
  availableFormats,
  onClose,
}) => {
  const toggleLanguage = (lang: string) => {
    setFilters((prev) => ({
      ...prev,
      languages: prev.languages.includes(lang)
        ? prev.languages.filter((l) => l !== lang)
        : [...prev.languages, lang],
    }));
  };

  const toggleGenre = (genre: string) => {
    setFilters((prev) => ({
      ...prev,
      genres: prev.genres.includes(genre)
        ? prev.genres.filter((g) => g !== genre)
        : [...prev.genres, genre],
    }));
  };

  const toggleFormat = (fmt: string) => {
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
    <div
      id="homepage-filter-drawer"
      className="bg-[var(--surface-card)] border-b border-[var(--border-subtle)] transition-colors"
    >
      <div className="cine-container py-4 md:py-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Filter screenings {activeCount > 0 ? `(${activeCount} active)` : ''}
          </span>
          <div className="flex items-center gap-2">
            {activeCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-button text-xs font-medium text-[var(--brand-orange)] hover:bg-[var(--brand-orange)]/10 cursor-pointer min-h-[34px]"
              >
                <RotateCcw className="w-3 h-3 shrink-0" />
                <span>Clear all</span>
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="flex items-center justify-center p-1.5 rounded-button text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] cursor-pointer min-h-[34px] min-w-[34px]"
                aria-label="Close filters"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          {/* Languages */}
          <div className="space-y-2">
            <span className="text-[11px] font-medium text-[var(--text-muted)] block">
              Language
            </span>
            <div className="flex flex-wrap gap-1.5">
              {availableLanguages.map((lang) => {
                const selected = filters.languages.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleLanguage(lang)}
                    className={`px-3 py-1.5 min-h-[34px] rounded-button text-xs border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[var(--brand-orange)] text-black border-[var(--brand-orange)] font-medium'
                        : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Formats */}
          <div className="space-y-2">
            <span className="text-[11px] font-medium text-[var(--text-muted)] block">
              Format
            </span>
            <div className="flex flex-wrap gap-1.5">
              {availableFormats.map((fmt) => {
                const selected = filters.formats.includes(fmt);
                return (
                  <button
                    key={fmt}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleFormat(fmt)}
                    className={`px-3 py-1.5 min-h-[34px] rounded-button text-xs border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[var(--brand-orange)] text-black border-[var(--brand-orange)] font-medium'
                        : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {fmt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Genres */}
          <div className="space-y-2">
            <span className="text-[11px] font-medium text-[var(--text-muted)] block">
              Genre
            </span>
            <div className="flex flex-wrap gap-1.5">
              {availableGenres.map((genre) => {
                const selected = filters.genres.includes(genre);
                return (
                  <button
                    key={genre}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleGenre(genre)}
                    className={`px-3 py-1.5 min-h-[34px] rounded-button text-xs border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[var(--brand-orange)] text-black border-[var(--brand-orange)] font-medium'
                        : 'bg-[var(--bg-primary)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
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
