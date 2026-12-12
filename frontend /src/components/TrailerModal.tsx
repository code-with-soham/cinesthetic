import React, { useEffect } from 'react';
import { useBooking } from '../context/BookingContext';
import { X, ExternalLink, Film } from 'lucide-react';

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getYouTubeEmbedUrl(url: string | null): string | null {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);

  if (match && /^[a-zA-Z0-9_-]{11}$/.test(match[2])) {
    return `https://www.youtube-nocookie.com/embed/${match[2]}?autoplay=1&rel=0&modestbranding=1`;
  }
  return null;
}

function getYouTubeWatchUrl(url: string | null): string | null {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  if (match && /^[a-zA-Z0-9_-]{11}$/.test(match[2])) {
    return `https://www.youtube.com/watch?v=${match[2]}`;
  }
  return isSafeHttpUrl(url) ? url : null;
}

export const TrailerModal: React.FC = () => {
  const { trailerModalUrl, setTrailerModalUrl, movies } = useBooking();

  useEffect(() => {
    if (!trailerModalUrl) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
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
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6 bg-black/95 backdrop-blur-xl animate-in fade-in duration-300"
      onClick={() => setTrailerModalUrl(null)}
    >
      <div 
        className="relative w-full max-w-5xl rounded-modal overflow-hidden bg-black border border-white/20 shadow-[0_0_50px_rgba(0,0,0,0.9)] flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-2 px-3.5 sm:px-6 py-2.5 sm:py-3 bg-zinc-950 border-b border-white/10 text-xs text-zinc-300">
          <div className="flex items-center gap-2 min-w-0">
            <Film className="w-4 h-4 text-[var(--brand-orange)] shrink-0" />
            <span className="font-sans font-medium text-[13px] tracking-[-0.01em] text-white truncate">
              {activeMovie ? `${activeMovie.title} — Official Trailer` : 'Official Cinematic Trailer'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeMovie?.imdbUrl && (
              <a
                href={activeMovie.imdbUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-button bg-[#F5C518]/20 hover:bg-[#F5C518]/30 text-[#F5C518] font-mono text-[11px] font-medium border border-[#F5C518]/40 transition-colors"
                title="View on IMDb"
              >
                <span>IMDb</span>
                <ExternalLink className="w-3 h-3 text-[#F5C518]" />
              </a>
            )}
            {watchUrl && (
              <a
                href={watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-button bg-white/10 hover:bg-white/20 text-white type-button text-xs transition-colors"
              >
                <span>Watch on YouTube</span>
                <ExternalLink className="w-3 h-3 text-[var(--brand-orange)]" />
              </a>
            )}
            <button
              onClick={() => setTrailerModalUrl(null)}
              className="min-w-[40px] min-h-[40px] rounded-circle bg-white/10 hover:bg-[var(--brand-orange)] hover:text-black text-white transition-all cursor-pointer flex items-center justify-center"
              aria-label="Close Trailer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Video Player Container */}
        <div className="w-full aspect-video bg-black relative flex items-center justify-center">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={activeMovie?.title || 'Movie Trailer'}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <div className="p-6 sm:p-8 text-center space-y-3">
              <p className="text-sm text-zinc-400">Trailer preview link updated. Watch on YouTube directly:</p>
              {watchUrl && (
                <a
                  href={watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-button bg-[var(--brand-orange)] text-black type-button text-xs"
                >
                  Open YouTube Trailer
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Footer info bar (exposes external links cleanly on mobile too) */}
        <div className="px-3.5 sm:px-5 py-2.5 bg-zinc-950 border-t border-white/10 flex flex-wrap items-center justify-between text-[10.5px] sm:text-[11px] font-mono uppercase tracking-[0.06em] text-zinc-400 gap-2">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="text-[var(--brand-orange)] font-medium">4K UHD</span>
            <span aria-hidden="true">•</span>
            <span>IMAX Enhanced</span>
          </div>

          <div className="flex sm:hidden items-center gap-2">
            {activeMovie?.imdbUrl && (
              <a
                href={activeMovie.imdbUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-badge bg-[#F5C518]/20 text-[#F5C518] border border-[#F5C518]/40 normal-case"
              >
                <span>IMDb</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {watchUrl && (
              <a
                href={watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-badge bg-white/10 text-white normal-case"
              >
                <span>YouTube</span>
                <ExternalLink className="w-3 h-3 text-[var(--brand-orange)]" />
              </a>
            )}
          </div>

          <span className="hidden sm:inline text-zinc-500 text-[10px] tracking-[0.1em]">CINESTHETIC Ticketing & Media</span>
        </div>
      </div>
    </div>
  );
};
