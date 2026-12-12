import React, { useState, useEffect } from 'react';
import { useBooking } from '../context/BookingContext';
import { MapPin, X, Navigation, Search, Check } from 'lucide-react';
import { CITIES } from '../data/mockData';

export const LocationModal: React.FC = () => {
  const { isLocationOpen, setIsLocationOpen, selectedCity, setSelectedCity } = useBooking();
  const [searchCity, setSearchCity] = useState('');
  const [isDetecting, setIsDetecting] = useState(false);

  useEffect(() => {
    if (!isLocationOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsLocationOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isLocationOpen, setIsLocationOpen]);

  if (!isLocationOpen) return null;

  const filteredCities = CITIES.filter(
    (c) =>
      c.name.toLowerCase().includes(searchCity.toLowerCase()) ||
      (c.state && c.state.toLowerCase().includes(searchCity.toLowerCase())) ||
      c.country.toLowerCase().includes(searchCity.toLowerCase())
  );

  const popularStates = filteredCities.filter((c) => c.popular);
  const otherStates = filteredCities.filter((c) => !c.popular);

  const handleDetectLocation = () => {
    setIsDetecting(true);
    setTimeout(() => {
      setSelectedCity('Maharashtra');
      setIsDetecting(false);
      setIsLocationOpen(false);
    }, 600);
  };

  return (
    <div 
      role="dialog"
      aria-modal="true"
      aria-label="Select your state"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto"
      onClick={() => setIsLocationOpen(false)}
    >
      <div 
        className="w-full max-w-2xl rounded-t-modal sm:rounded-modal bg-[var(--surface-card)] border-t sm:border border-[var(--border-strong)] shadow-2xl overflow-hidden p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6 space-y-5 max-h-[90vh] overflow-y-auto my-0 sm:my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Sheet Grab Indicator */}
        <div className="sm:hidden w-10 h-1 rounded-full bg-[var(--border-strong)] mx-auto -mt-1" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="min-w-0">
            <h3 className="font-display font-semibold text-lg tracking-[-0.015em] text-[var(--text-primary)] flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[var(--brand-orange)] shrink-0" />
              <span>Select Your State</span>
            </h3>
            <p className="font-serif-editorial text-[13px] text-[var(--text-muted)] mt-0.5">
              Explore cinemas, live tours & showtimes across states of India
            </p>
          </div>
          <button
            onClick={() => setIsLocationOpen(false)}
            className="p-2 rounded-circle text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Close location selector"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Auto Detect Button */}
        <button
          onClick={handleDetectLocation}
          disabled={isDetecting}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-button bg-[var(--surface-elevated)] hover:bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--brand-orange)]/40 type-button text-xs sm:text-[13px] text-[var(--brand-orange)] transition-all cursor-pointer min-h-[46px]"
        >
          <Navigation className={`w-4 h-4 shrink-0 ${isDetecting ? 'animate-spin' : ''}`} />
          <span>{isDetecting ? 'Detecting your state in India...' : 'Auto-Detect Current State in India'}</span>
        </button>

        {/* Search City / State Input */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={searchCity}
            onChange={(e) => setSearchCity(e.target.value)}
            placeholder="Search state or city (e.g. Maharashtra, Mumbai)..."
            className="w-full pl-10 pr-4 py-3 min-h-[44px] rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-orange)] transition-colors"
          />
        </div>

        {/* Search empty state */}
        {filteredCities.length === 0 && (
          <div className="py-8 text-center text-xs text-[var(--text-muted)]">
            No Indian states found matching "{searchCity}". Try searching for another state or city.
          </div>
        )}

        {/* Popular States of India Cards */}
        {popularStates.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-medium uppercase tracking-[0.1em] text-[var(--text-muted)]">
                Major States of India
              </span>
              <span className="text-[10px] font-mono font-medium uppercase tracking-[0.1em] text-[var(--brand-orange)]">India</span>
            </div>
            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
              {popularStates.map((city) => {
                const isSelected = selectedCity === city.name;
                return (
                  <button
                    key={city.name}
                    onClick={() => {
                      setSelectedCity(city.name);
                      setIsLocationOpen(false);
                    }}
                    className={`relative group overflow-hidden isolate rounded-tab border p-3 min-h-[56px] text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[var(--brand-orange)] bg-[var(--brand-orange)]/10 ring-1 ring-[var(--brand-orange)]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)] hover:border-[var(--text-muted)]'
                    }`}
                  >
                    {city.image && (
                      <div className="absolute inset-0 opacity-20 group-hover:opacity-30 transition-opacity">
                        <img src={city.image} alt={city.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="relative z-10 flex items-start justify-between gap-1.5">
                      <div className="min-w-0">
                        <h4 className="font-medium text-[13px] tracking-[-0.005em] text-[var(--text-primary)] truncate">{city.name}</h4>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">{city.state || 'India'}</p>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-[var(--brand-orange)] shrink-0 mt-0.5" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Other States & Union Territories */}
        {otherStates.length > 0 && (
          <div className="space-y-3 pt-1">
            <span className="text-[11px] font-mono font-medium uppercase tracking-[0.1em] text-[var(--text-muted)] block">
              All Other States & Territories
            </span>
            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
              {otherStates.map((city) => {
                const isSelected = selectedCity === city.name;
                return (
                  <button
                    key={city.name}
                    onClick={() => {
                      setSelectedCity(city.name);
                      setIsLocationOpen(false);
                    }}
                    className={`flex items-center justify-between p-2.5 min-h-[44px] rounded-button border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[var(--brand-orange)] bg-[var(--brand-orange)]/10 text-[var(--brand-orange)] font-medium'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-elevated)] hover:border-[var(--border-strong)] text-[var(--text-primary)]'
                    }`}
                  >
                    <div className="min-w-0 pr-1">
                      <div className="text-xs font-medium truncate">{city.name}</div>
                      {city.state && <div className="text-[10px] text-[var(--text-muted)] truncate">{city.state}</div>}
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[var(--brand-orange)] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
