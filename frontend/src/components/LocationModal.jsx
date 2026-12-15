import { useState, useEffect, useRef } from 'react';
import { useBooking } from '../context/BookingContext.jsx';
import { MapPin, X, Navigation, Search, Check } from 'lucide-react';
import { detectState } from '../utils/location.js';
import { CITIES } from '../data/mockData.js';

export const LocationModal = () => {
  const { isLocationOpen, setIsLocationOpen, selectedCity, setSelectedCity } = useBooking();
  const [searchCity, setSearchCity] = useState('');
  const [isDetecting, setIsDetecting] = useState(false);

  const [error, setError] = useState('');
  const request = useRef(0);

  useEffect(() => {
    if (!isLocationOpen) return;
    setError('');
    setSearchCity('');
    setIsDetecting(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e) => {
      if (e.key === 'Escape') setIsLocationOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      request.current++;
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

  const handleDetectLocation = async () => {
    const id = ++request.current;
    setError('');
    setIsDetecting(true);
    try {
      const state = await detectState();
      if (id !== request.current) return;
      setSelectedCity(state);
      setIsLocationOpen(false);
    } catch (err) {
      if (id === request.current) setError(err.message);
    } finally {
      if (id === request.current) setIsDetecting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Select your state"
      className="cine-modal-backdrop"
      onClick={() => setIsLocationOpen(false)}
    >
      <div
        className="cine-modal-panel cine-modal-panel--wide"
        style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '0.75rem',
            borderBottom: '1px solid var(--border-subtle)',
            paddingBottom: '1rem',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <h3 className="font-display" style={{ fontWeight: 600, fontSize: '1.125rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MapPin size={20} style={{ color: 'var(--brand-orange)', flexShrink: 0 }} />
              <span>Select Your State</span>
            </h3>
            <p className="font-serif-editorial" style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Explore cinemas, live tours &amp; showtimes across states of India
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsLocationOpen(false)}
            className="cine-dialog-close"
            aria-label="Close location selector"
          >
            <X size={20} />
          </button>
        </div>

        <button
          type="button"
          onClick={handleDetectLocation}
          disabled={isDetecting}
          className="cine-btn cine-btn-secondary"
          style={{ width: '100%', minHeight: '46px', color: 'var(--brand-orange)' }}
        >
          <Navigation size={16} className={isDetecting ? 'cine-spin' : ''} />
          <span>{isDetecting ? 'Detecting your state in India...' : 'Auto-Detect Current State in India'}</span>
        </button>

        <p role="status" style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: -8 }}>
          {error || 'Your coordinates stay on this device. Only the selected state is saved.'}
        </p>
        <div style={{ position: 'relative' }}>
          <Search
            size={16}
            style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            value={searchCity}
            onChange={(e) => setSearchCity(e.target.value)}
            placeholder="Search state or city (e.g. West Bengal, Kolkata)..."
            className="cine-input"
            style={{ paddingLeft: '2.5rem', minHeight: '44px' }}
          />
        </div>

        {filteredCities.length === 0 && (
          <div style={{ paddingBlock: '2rem', textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>
            No Indian states found matching &ldquo;{searchCity}&rdquo;. Try searching for another state or city.
          </div>
        )}

        {popularStates.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="type-meta" style={{ fontSize: '11px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
                Major States of India
              </span>
              <span className="type-meta" style={{ fontSize: '10px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--brand-orange)' }}>
                India
              </span>
            </div>
            <div className="cine-state-grid">
              {popularStates.map((city) => {
                const isSelected = selectedCity === city.name;
                return (
                  <button
                    key={city.name}
                    type="button"
                    onClick={() => {
                      request.current++;
                      setSelectedCity(city.name);
                      setIsLocationOpen(false);
                    }}
                    className={`cine-state-card ${isSelected ? 'cine-state-card--selected' : ''}`}
                  >
                    {city.image && (
                      <div style={{ position: 'absolute', inset: 0, opacity: 0.2 }}>
                        <img
                          src={city.image}
                          alt={city.name}
                          referrerPolicy="no-referrer"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      </div>
                    )}
                    <div style={{ position: 'relative', zIndex: 10, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.375rem' }}>
                      <div style={{ minWidth: 0 }}>
                        <h4 className="cine-truncate" style={{ fontWeight: 500, fontSize: '13px', color: 'var(--text-primary)' }}>
                          {city.name}
                        </h4>
                        <p className="cine-truncate" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          {city.state || 'India'}
                        </p>
                      </div>
                      {isSelected && <Check size={16} style={{ color: 'var(--brand-orange)', flexShrink: 0, marginTop: '2px' }} />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {otherStates.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingTop: '0.25rem' }}>
            <span className="type-meta" style={{ fontSize: '11px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
              All Other States &amp; Territories
            </span>
            <div className="cine-state-grid" style={{ maxHeight: '12rem', overflowY: 'auto', paddingRight: '0.25rem' }}>
              {otherStates.map((city) => {
                const isSelected = selectedCity === city.name;
                return (
                  <button
                    key={city.name}
                    type="button"
                    onClick={() => {
                      request.current++;
                      setSelectedCity(city.name);
                      setIsLocationOpen(false);
                    }}
                    className={`cine-state-card ${isSelected ? 'cine-state-card--selected' : ''}`}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: '44px', padding: '0.625rem' }}
                  >
                    <div style={{ minWidth: 0, paddingRight: '0.25rem' }}>
                      <div className="cine-truncate" style={{ fontSize: '12px', fontWeight: 500 }}>{city.name}</div>
                      {city.state && (
                        <div className="cine-truncate" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                          {city.state}
                        </div>
                      )}
                    </div>
                    {isSelected && <Check size={14} style={{ color: 'var(--brand-orange)', flexShrink: 0 }} />}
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
