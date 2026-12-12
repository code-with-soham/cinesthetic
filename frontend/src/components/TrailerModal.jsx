import { useEffect } from 'react';
import { useBooking } from '../context/BookingContext.jsx';
import { X, ExternalLink, Film } from 'lucide-react';

function isSafeHttpUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getYouTubeEmbedUrl(url) {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);

  if (match && /^[a-zA-Z0-9_-]{11}$/.test(match[2])) {
    return `https://www.youtube-nocookie.com/embed/${match[2]}?autoplay=1&rel=0&modestbranding=1`;
  }
  return null;
}

function getYouTubeWatchUrl(url) {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  if (match && /^[a-zA-Z0-9_-]{11}$/.test(match[2])) {
    return `https://www.youtube.com/watch?v=${match[2]}`;
  }
  return isSafeHttpUrl(url) ? url : null;
}

export const TrailerModal = () => {
  const { trailerModalUrl, setTrailerModalUrl, movies } = useBooking();

  useEffect(() => {
    if (!trailerModalUrl) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e) => {
      if (e.key === 'Escape') setTrailerModalUrl(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', handleKey);
    };
  }, [trailerModalUrl, setTrailerModalUrl]);

  if (!trailerModalUrl) return null;

  const embedUrl = getYouTubeEmbedUrl(trailerModalUrl);
  const watchUrl = getYouTubeWatchUrl(trailerModalUrl);

  const activeMovie = movies.find(
    (m) => m.trailerUrl === trailerModalUrl || trailerModalUrl.includes(m.id)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={activeMovie ? `${activeMovie.title} Trailer` : 'Official Trailer'}
      className="cine-modal-backdrop"
      style={{ alignItems: 'center', padding: '1rem', backgroundColor: 'rgba(0,0,0,0.95)' }}
      onClick={() => setTrailerModalUrl(null)}
    >
      <div className="cine-trailer-panel" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
            padding: '0.75rem 1.25rem',
            backgroundColor: '#09090b',
            borderBottom: '1px solid rgba(255,255,255,0.1)',
            fontSize: '12px',
            color: '#d4d4d8',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
            <Film size={16} style={{ color: 'var(--brand-orange)', flexShrink: 0 }} />
            <span className="cine-truncate" style={{ fontWeight: 500, fontSize: '13px', color: '#ffffff' }}>
              {activeMovie ? `${activeMovie.title} — Official Trailer` : 'Official Cinematic Trailer'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
            {activeMovie?.imdbUrl && (
              <a
                href={activeMovie.imdbUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="cine-header-btn--desktop-only cine-btn cine-btn-imdb"
                style={{ minHeight: '34px', padding: '0.375rem 0.75rem', fontSize: '11px' }}
                title="View on IMDb"
              >
                <span>IMDb</span>
                <ExternalLink size={12} />
              </a>
            )}
            {watchUrl && (
              <a
                href={watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="cine-header-btn--desktop-only cine-btn cine-btn-glass"
                style={{ minHeight: '34px', padding: '0.375rem 0.75rem', fontSize: '12px' }}
              >
                <span>Watch on YouTube</span>
                <ExternalLink size={12} style={{ color: 'var(--brand-orange)' }} />
              </a>
            )}
            <button
              type="button"
              onClick={() => setTrailerModalUrl(null)}
              className="cine-dialog-close"
              aria-label="Close Trailer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="cine-trailer-frame-wrap">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={activeMovie?.title || 'Movie Trailer'}
              style={{ width: '100%', height: '100%', border: 0 }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <div style={{ padding: '2rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
              <p style={{ fontSize: '0.875rem', color: '#a1a1aa' }}>
                Trailer preview link updated. Watch on YouTube directly:
              </p>
              {watchUrl && (
                <a
                  href={watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cine-btn cine-btn-primary"
                  style={{ minHeight: '44px' }}
                >
                  <span>Open YouTube Trailer</span>
                  <ExternalLink size={16} />
                </a>
              )}
            </div>
          )}
        </div>

        <div
          className="type-meta"
          style={{
            padding: '0.625rem 1.25rem',
            backgroundColor: '#09090b',
            borderTop: '1px solid rgba(255,255,255,0.1)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: '#a1a1aa',
            gap: '0.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ color: 'var(--brand-orange)', fontWeight: 500 }}>4K UHD</span>
            <span aria-hidden="true">•</span>
            <span>IMAX Enhanced</span>
          </div>

          <span className="cine-header-label-md" style={{ color: '#71717a', fontSize: '10px', letterSpacing: '0.1em' }}>
            CINESTHETIC Ticketing &amp; Media
          </span>
        </div>
      </div>
    </div>
  );
};
