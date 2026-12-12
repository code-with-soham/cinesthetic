import React, { useState, useEffect, useMemo } from 'react';
import { useBooking } from '../context/BookingContext';
import {
  Clock,
  Ticket,
  Play,
  Heart,
  ArrowLeft,
  Share2,
  Check,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Film,
  Globe,
  Building2,
  Calendar,
  Tag,
  Sparkles,
  Users,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import { RatingBadge, RatingSection } from './Rating';
import { MovieCard } from './MovieCard';
import { formatRatingCount, isValidRating } from '../utils/ratings';
import {
  extractReleaseYear,
  findRelatedMovies,
  groupCrewByDepartment,
  isoToLanguageName,
  normalizeTitle,
  paginateCast,
  slugifyPersonId,
} from '../utils/metadata';
import { CastMember, CrewMember, MovieImageAsset, MovieVideo } from '../types';

interface MovieDetailViewProps {
  movieId: string;
}

const CAST_PAGE_SIZE = 10;

function getPersonInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const MovieDetailView: React.FC<MovieDetailViewProps> = ({ movieId }) => {
  const { movies, startBooking, setViewState, setTrailerModalUrl, savedItemIds, toggleFavorite } = useBooking();
  const [copied, setCopied] = useState(false);
  const [castPage, setCastPage] = useState(1);
  const [showFullCrew, setShowFullCrew] = useState(false);
  const [showProductionDetails, setShowProductionDetails] = useState(false);
  const [synopsisExpanded, setSynopsisExpanded] = useState(false);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});
  const [lightboxImage, setLightboxImage] = useState<MovieImageAsset | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    setCastPage(1);
    setShowFullCrew(false);
    setShowProductionDetails(false);
    setSynopsisExpanded(false);
    setFailedAvatars({});
    setLightboxImage(null);
  }, [movieId]);

  const movie = movies.find((m) => m.id === movieId) || movies[0];
  const isSaved = savedItemIds.includes(movie.id);

  const releaseYear = movie.releaseYear || extractReleaseYear(movie.releaseDate);
  const hasTmdbRating = Boolean(movie.tmdbRating && isValidRating(movie.tmdbRating.score, movie.tmdbRating.scale || 10));
  const imdbScore = movie.imdbRating?.score ?? (movie.rating > 0 ? movie.rating : undefined);
  const imdbVoteCount = movie.imdbRating?.voteCount ?? movie.voteCount;
  const hasImdbOrAudienceRating = isValidRating(imdbScore, 10);

  const showOriginalTitle =
    Boolean(movie.originalTitle) &&
    normalizeTitle(movie.originalTitle || '') !== normalizeTitle(movie.title);

  const displayTagline = movie.tagline || movie.subtitle;
  const isLongSynopsis = movie.synopsis.length > 340;
  const visibleSynopsis =
    isLongSynopsis && !synopsisExpanded ? `${movie.synopsis.slice(0, 340).trim()}…` : movie.synopsis;

  // Paginated cast
  const paginatedCast = useMemo(
    () => paginateCast(movie.cast || [], castPage, CAST_PAGE_SIZE),
    [movie.cast, castPage]
  );

  // Directors parsed cleanly (supports comma-separated co-directors + crew matching)
  const directorsList = useMemo(() => {
    const crewDirectors = (movie.crew || []).filter(
      (cr) => cr.job.toLowerCase() === 'director'
    );
    if (crewDirectors.length > 0) return crewDirectors;

    return (movie.director || '')
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean)
      .map(
        (name): CrewMember => ({
          id: slugifyPersonId(name),
          name,
          job: 'Director',
          department: 'Directing',
        })
      );
  }, [movie.crew, movie.director]);

  // Key crew highlights (Writers, Producers, Cinematography, Composer, Editor)
  const keyCrewHighlights = useMemo(() => {
    const priorityJobs = new Set([
      'director',
      'screenplay',
      'writer',
      'story',
      'producer',
      'director of photography',
      'original music composer',
      'music',
      'editor',
    ]);
    const list: CrewMember[] = [];
    const seen = new Set<string>();

    for (const d of directorsList) {
      const key = `${normalizeTitle(d.name)}:director`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push(d);
      }
    }

    for (const member of movie.crew || []) {
      if (!priorityJobs.has(member.job.toLowerCase())) continue;
      const key = `${normalizeTitle(member.name)}:${member.job.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(member);
      if (list.length >= 8) break;
    }

    return list;
  }, [directorsList, movie.crew]);

  const crewByDepartment = useMemo(
    () => groupCrewByDepartment(movie.crew || []),
    [movie.crew]
  );

  // Trailers & Videos (use TMDB videos when synced, else fallback to movie.trailerUrl)
  const mediaVideos: MovieVideo[] = useMemo(() => {
    if (movie.videos && movie.videos.length > 0) {
      return movie.videos.slice(0, 4);
    }
    if (movie.trailerUrl) {
      return [
        {
          id: `${movie.id}-trailer`,
          key: 'trailer',
          name: `${movie.title} — Official Trailer`,
          site: 'YouTube',
          type: 'Trailer',
          official: true,
          url: movie.trailerUrl,
        },
      ];
    }
    return [];
  }, [movie.id, movie.title, movie.trailerUrl, movie.videos]);

  const galleryStills = useMemo(
    () => (movie.galleryImages || []).slice(0, 8),
    [movie.galleryImages]
  );

  const relatedMovies = useMemo(
    () => findRelatedMovies(movie, movies, 4),
    [movie, movies]
  );

  const openPersonProfile = (person: {
    id?: string;
    name: string;
    tmdbPersonId?: number;
  }) => {
    setViewState({
      type: 'person-detail',
      personId: person.id || slugifyPersonId(person.name, person.tmdbPersonId),
      personName: person.name,
      tmdbPersonId: person.tmdbPersonId,
      fromMovieId: movie.id,
    });
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const hasMediaSection = mediaVideos.length > 0 || galleryStills.length > 0;
  let sectionIdx = 1;
  const nextSectionIdx = () => String(sectionIdx++).padStart(2, '0');

  const castSectionIdx = nextSectionIdx();
  const crewSectionIdx = nextSectionIdx();
  const mediaSectionIdx = hasMediaSection ? nextSectionIdx() : '';
  const productionSectionIdx = nextSectionIdx();
  const relatedSectionIdx = relatedMovies.length > 0 ? nextSectionIdx() : '';
  const ratingsSectionIdx = nextSectionIdx();

  const originalLanguageLabel = movie.originalLanguage
    ? isoToLanguageName(movie.originalLanguage)
    : movie.language[0] || undefined;

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] pt-16 sm:pt-20 md:pt-24 pb-28 md:pb-20">
      {/* Back Button */}
      <div className="cine-container mb-3 md:mb-6">
        <button
          type="button"
          onClick={() => setViewState({ type: 'home' })}
          className="inline-flex items-center gap-2 type-nav text-[var(--text-secondary)] hover:text-[var(--brand-orange)] transition-colors cursor-pointer min-h-[40px] pr-2"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Back to Catalogue</span>
        </button>
      </div>

      {/* Hero Cinematic Header */}
      <div className="relative w-full overflow-hidden bg-black py-6 sm:py-8 md:py-10 lg:py-12 border-y border-[var(--border-subtle)]">
        {/* Backdrop Visual */}
        <div className="absolute inset-0 z-0 opacity-40">
          <img
            src={movie.backdrop || movie.poster}
            alt={movie.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/75 to-black/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/65 to-transparent" />
        </div>

        <div className="relative z-10 cine-container">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 lg:gap-8 items-start">
            {/* Left Poster */}
            <div className="md:col-span-4 lg:col-span-3 flex justify-center md:block">
              <div className="relative w-32 xs:w-36 sm:w-44 md:w-full aspect-[2/3] rounded-[14px] md:rounded-card overflow-hidden isolate border border-white/20 shadow-2xl group bg-zinc-900">
                <img
                  src={movie.poster}
                  alt={movie.title}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (movie.backdrop && e.currentTarget.src !== movie.backdrop) {
                      e.currentTarget.src = movie.backdrop;
                    }
                  }}
                  className="w-full h-full object-cover"
                />
                {mediaVideos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setTrailerModalUrl(mediaVideos[0].url)}
                    aria-label={`Play trailer for ${movie.title}`}
                    className="absolute inset-0 flex items-center justify-center bg-black/30 sm:bg-black/40 opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <div className="w-11 h-11 md:w-14 md:h-14 rounded-circle bg-[var(--brand-orange)]/95 flex items-center justify-center text-black shadow-lg">
                      <Play className="w-4 h-4 md:w-6 md:h-6 fill-current ml-0.5" />
                    </div>
                  </button>
                )}
              </div>
            </div>

            {/* Right Meta Info */}
            <div className="md:col-span-8 lg:col-span-9 space-y-4 md:space-y-5 min-w-0">
              <div className="space-y-2.5 text-center md:text-left">
                {/* Separated Rating Badges & Key Badges */}
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 sm:gap-2.5">
                  {hasTmdbRating && movie.tmdbRating && (
                    <RatingBadge
                      value={movie.tmdbRating.score}
                      maxScale={movie.tmdbRating.scale || 10}
                      showScale
                      variant="detail"
                      sourceLabel="TMDB"
                    />
                  )}
                  {hasImdbOrAudienceRating && imdbScore !== undefined && (
                    <RatingBadge
                      value={imdbScore}
                      maxScale={10}
                      showScale
                      variant="detail"
                      sourceLabel={movie.imdbUrl || movie.imdbId ? 'IMDb' : undefined}
                    />
                  )}
                  {hasImdbOrAudienceRating && imdbVoteCount > 0 && (
                    <span className="text-xs font-mono text-zinc-300 tabular-nums">
                      {formatRatingCount(imdbVoteCount, 'audience rating')}
                    </span>
                  )}
                  {movie.certification && (
                    <span className="px-2.5 py-0.5 rounded-badge bg-zinc-800 text-zinc-200 font-mono text-xs border border-zinc-700">
                      {movie.certification}
                    </span>
                  )}
                  {releaseYear && (
                    <span className="px-2.5 py-0.5 rounded-badge bg-white/10 text-zinc-200 font-mono text-xs border border-white/15 tabular-nums">
                      {releaseYear}
                    </span>
                  )}
                </div>

                <h1 className="type-page-title text-white">
                  {movie.title}
                </h1>

                {showOriginalTitle && (
                  <p className="text-xs sm:text-sm font-mono text-zinc-400">
                    Original Title: <span className="text-zinc-200">{movie.originalTitle}</span>
                  </p>
                )}

                {displayTagline && (
                  <p className="type-editorial-quote text-sm sm:text-base text-zinc-300">
                    {displayTagline}
                  </p>
                )}
              </div>

              {/* Concise Metadata Strip */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-3 gap-y-2 text-xs font-mono text-zinc-300 border-y border-white/10 py-3 tabular-nums">
                {movie.duration && (
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[var(--brand-orange)] shrink-0" />
                    {movie.duration}
                  </span>
                )}
                {movie.genre.length > 0 && (
                  <>
                    <span className="text-white/30" aria-hidden="true">•</span>
                    <span className="font-sans text-[13px] text-zinc-200">{movie.genre.join(' / ')}</span>
                  </>
                )}
                {movie.language.length > 0 && (
                  <>
                    <span className="text-white/30" aria-hidden="true">•</span>
                    <span className="font-sans text-[13px] text-zinc-200">{movie.language.join(' • ')}</span>
                  </>
                )}
                {directorsList.length > 0 && (
                  <>
                    <span className="text-white/30" aria-hidden="true">•</span>
                    <span className="font-sans text-[13px] text-zinc-300 inline-flex flex-wrap items-center gap-1">
                      <span>Director:</span>
                      {directorsList.map((dir, i) => (
                        <React.Fragment key={dir.id}>
                          <button
                            type="button"
                            onClick={() => openPersonProfile(dir)}
                            className="text-white hover:text-[var(--brand-orange)] underline underline-offset-4 decoration-white/30 hover:decoration-[var(--brand-orange)] transition-colors cursor-pointer"
                          >
                            {dir.name}
                          </button>
                          {i < directorsList.length - 1 && <span>,</span>}
                        </React.Fragment>
                      ))}
                    </span>
                  </>
                )}
              </div>

              {/* Screening Formats */}
              {movie.formats.length > 0 && (
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-[0.1em]">Formats:</span>
                  {movie.formats.map((fmt) => (
                    <span
                      key={fmt}
                      className="px-2.5 py-1 rounded-badge bg-white/10 text-white/95 font-mono text-[11px] font-medium tracking-[0.04em] border border-white/15"
                    >
                      {fmt}
                    </span>
                  ))}
                </div>
              )}

              {/* Synopsis */}
              {movie.synopsis && (
                <div className="space-y-1.5 max-w-3xl">
                  <h2 className="text-[11px] font-mono font-medium uppercase tracking-[0.12em] text-[var(--brand-orange)]">
                    Storyline Synopsis
                  </h2>
                  <p className="type-body text-zinc-200/90">
                    {visibleSynopsis}
                  </p>
                  {isLongSynopsis && (
                    <button
                      type="button"
                      onClick={() => setSynopsisExpanded((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--brand-orange)] hover:text-[var(--brand-orange-hover)] cursor-pointer"
                    >
                      <span>{synopsisExpanded ? 'Show less' : 'Read full synopsis'}</span>
                      {synopsisExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              )}

              {/* Actions Bar */}
              <div className="pt-1 md:pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => startBooking(movie, 'movie')}
                  className="hidden md:flex w-auto px-7 py-3.5 min-h-[48px] rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-sm items-center justify-center gap-2.5 transition-all shadow-[0_0_25px_rgba(255,77,0,0.5)] cursor-pointer hover:scale-[1.02] whitespace-nowrap"
                >
                  <Ticket className="w-4 h-4 fill-current shrink-0" />
                  <span>Book Showtimes &amp; Seats</span>
                </button>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTrailerModalUrl(mediaVideos[0]?.url || movie.trailerUrl || 'demo')}
                    className="flex-1 sm:flex-none px-5 py-3 min-h-[46px] rounded-button bg-white/10 hover:bg-white/20 text-white type-button text-sm border border-white/20 flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-current text-[var(--brand-orange)] shrink-0" />
                    <span>Play Trailer</span>
                  </button>

                  {movie.imdbUrl && (
                    <a
                      href={movie.imdbUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 sm:flex-none px-4 py-3 min-h-[46px] rounded-button bg-[#F5C518]/15 hover:bg-[#F5C518]/25 text-[#F5C518] type-button text-xs sm:text-sm border border-[#F5C518]/30 flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                      title="View on IMDb"
                    >
                      <span className="bg-[#F5C518] text-black px-1.5 py-0.5 rounded-badge font-semibold text-[11px] tracking-tight">
                        IMDb
                      </span>
                      <span>Profile</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => toggleFavorite(movie.id)}
                    aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                    aria-pressed={isSaved}
                    className={`min-w-[46px] min-h-[46px] rounded-button border transition-all cursor-pointer flex items-center justify-center shrink-0 ${
                      isSaved
                        ? 'bg-[var(--brand-orange)] text-black border-[var(--brand-orange)]'
                        : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label={copied ? 'Link copied' : 'Share movie link'}
                    className="min-w-[46px] min-h-[46px] rounded-button bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all cursor-pointer flex items-center justify-center shrink-0"
                    title="Share Movie"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Details Body */}
      <div className="cine-container pt-8 sm:pt-10 md:pt-14 space-y-10 sm:space-y-12 md:space-y-14">
        {/* SECTION 01: TOP CREDITED CAST */}
        <section aria-labelledby="cast-section-heading" className="space-y-4 md:space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-[11px] font-medium text-[var(--brand-orange)] tracking-[0.12em] uppercase tabular-nums">
              <span>{castSectionIdx}</span>
              <span>/</span>
              <h2 id="cast-section-heading">Top Credited Cast</h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                {movie.cast.length} {movie.cast.length === 1 ? 'member' : 'members'}
              </span>
              <span className="md:hidden text-[10px] font-mono uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Swipe →
              </span>
            </div>
          </div>

          {movie.cast.length === 0 ? (
            <div className="p-5 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
              Cast information is not yet available for this title.
            </div>
          ) : (
            <>
              <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3 cine-bleed-x pb-1 md:pb-0 md:mx-0 md:px-0 md:overflow-visible md:grid md:grid-cols-4 lg:grid-cols-5 md:gap-4">
                {paginatedCast.items.map((member: CastMember, idx: number) => {
                  const avatarKey = member.id || `${member.name}-${idx}`;
                  const showImage = Boolean(member.avatar) && !failedAvatars[avatarKey];
                  return (
                    <button
                      key={avatarKey}
                      type="button"
                      onClick={() => openPersonProfile(member)}
                      className="w-[140px] shrink-0 snap-start md:w-auto p-3.5 sm:p-4 rounded-[14px] md:rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--brand-orange)]/60 transition-colors flex flex-col items-center text-center space-y-2.5 min-w-0 cursor-pointer group"
                    >
                      {showImage ? (
                        <img
                          src={member.avatar}
                          alt={member.name}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          onError={() =>
                            setFailedAvatars((prev) => ({ ...prev, [avatarKey]: true }))
                          }
                          className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-circle object-cover object-top border-2 border-[var(--brand-orange)]/80 group-hover:border-[var(--brand-orange)] shadow-md transition-colors"
                        />
                      ) : (
                        <div className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-circle bg-[var(--surface-elevated)] border-2 border-[var(--border-strong)] group-hover:border-[var(--brand-orange)] flex items-center justify-center font-display font-semibold text-base text-[var(--brand-orange)] transition-colors">
                          {getPersonInitials(member.name)}
                        </div>
                      )}
                      <div className="min-w-0 w-full">
                        <h3 className="font-medium text-[13px] text-[var(--text-primary)] group-hover:text-[var(--brand-orange)] transition-colors truncate">
                          {member.name}
                        </h3>
                        <p className="text-xs font-normal text-[var(--text-muted)] truncate mt-0.5">
                          {member.role || 'Cast'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {paginatedCast.hasMore && (
                <div className="flex justify-center md:justify-start pt-1">
                  <button
                    type="button"
                    onClick={() => setCastPage((p) => p + 1)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-button bg-[var(--surface-card)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 text-[var(--brand-orange)]" />
                    <span>
                      Show more cast ({paginatedCast.total - paginatedCast.items.length} remaining)
                    </span>
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* SECTION 02: DIRECTOR & KEY CREW */}
        <section aria-labelledby="crew-section-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 font-mono text-[11px] font-medium text-[var(--brand-orange)] tracking-[0.12em] uppercase tabular-nums">
              <span>{crewSectionIdx}</span>
              <span>/</span>
              <h2 id="crew-section-heading">Director &amp; Key Crew</h2>
            </div>

            {crewByDepartment.length > 0 && (
              <button
                type="button"
                onClick={() => setShowFullCrew((prev) => !prev)}
                aria-expanded={showFullCrew}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-button bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <span>{showFullCrew ? 'Hide Full Crew' : `Full Crew (${movie.crew?.length || 0})`}</span>
                {showFullCrew ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {keyCrewHighlights.map((member) => (
              <button
                key={`${member.id}-${member.job}`}
                type="button"
                onClick={() => openPersonProfile(member)}
                className="text-left p-3.5 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--brand-orange)]/60 transition-colors cursor-pointer group min-w-0 space-y-1"
              >
                <span className="inline-flex items-center gap-1 text-[10.5px] font-mono uppercase tracking-[0.08em] text-[var(--text-muted)]">
                  <Clapperboard className="w-3 h-3 text-[var(--brand-orange)] shrink-0" />
                  <span className="truncate">{member.job}</span>
                </span>
                <div className="font-medium text-sm text-[var(--text-primary)] group-hover:text-[var(--brand-orange)] transition-colors truncate">
                  {member.name}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] truncate">
                  {member.department}
                </div>
              </button>
            ))}
          </div>

          {showFullCrew && crewByDepartment.length > 0 && (
            <div className="p-4 sm:p-5 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {crewByDepartment.map((group) => (
                <div key={group.department} className="space-y-2.5 min-w-0">
                  <h3 className="text-[11px] font-mono font-medium uppercase tracking-[0.1em] text-[var(--brand-orange)] border-b border-[var(--border-subtle)] pb-1.5">
                    {group.department}
                  </h3>
                  <ul className="space-y-1.5">
                    {group.members.map((m) => (
                      <li key={`${m.id}-${m.job}`} className="flex items-baseline justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => openPersonProfile(m)}
                          className="font-medium text-[var(--text-primary)] hover:text-[var(--brand-orange)] transition-colors truncate cursor-pointer text-left"
                        >
                          {m.name}
                        </button>
                        <span className="text-[11px] text-[var(--text-muted)] shrink-0 truncate max-w-[45%]">
                          {m.job}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* SECTION 03: TRAILERS & MEDIA */}
        {hasMediaSection && (
          <section aria-labelledby="media-section-heading" className="space-y-4">
            <div className="flex items-center gap-2 font-mono text-[11px] font-medium text-[var(--brand-orange)] tracking-[0.12em] uppercase tabular-nums">
              <span>{mediaSectionIdx}</span>
              <span>/</span>
              <h2 id="media-section-heading">Trailers &amp; Media</h2>
            </div>

            {mediaVideos.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                {mediaVideos.map((vid) => (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => setTrailerModalUrl(vid.url)}
                    className="group text-left rounded-card overflow-hidden bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--brand-orange)]/60 transition-colors cursor-pointer flex flex-col"
                  >
                    <div className="relative aspect-video w-full bg-zinc-900 overflow-hidden">
                      <img
                        src={movie.backdrop || movie.poster}
                        alt={vid.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover opacity-80 group-hover:scale-103 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-12 h-12 rounded-circle bg-[var(--brand-orange)]/95 text-black flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </div>
                      </div>
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-badge bg-black/75 border border-white/15 text-[10px] font-mono uppercase tracking-[0.06em] text-zinc-200">
                        {vid.type}
                      </span>
                    </div>
                    <div className="p-3 sm:p-3.5 space-y-0.5">
                      <h3 className="text-xs sm:text-[13px] font-medium text-[var(--text-primary)] group-hover:text-[var(--brand-orange)] transition-colors line-clamp-1">
                        {vid.name}
                      </h3>
                      <p className="text-[11px] font-mono text-[var(--text-muted)]">
                        {vid.site} {vid.official ? '· Official' : ''}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {galleryStills.length > 0 && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center gap-1.5 text-xs font-mono text-[var(--text-muted)] uppercase tracking-[0.08em]">
                  <ImageIcon className="w-3.5 h-3.5 text-[var(--brand-orange)]" />
                  <span>Production Stills &amp; Backdrops</span>
                </div>
                <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3 cine-bleed-x pb-1 md:mx-0 md:px-0">
                  {galleryStills.map((img, idx) => (
                    <button
                      key={`${img.url}-${idx}`}
                      type="button"
                      onClick={() => setLightboxImage(img)}
                      className="w-56 sm:w-64 shrink-0 snap-start aspect-video rounded-card overflow-hidden bg-zinc-900 border border-[var(--border-subtle)] hover:border-[var(--brand-orange)]/60 transition-colors cursor-pointer"
                    >
                      <img
                        src={img.thumbnailUrl || img.url}
                        alt={`${movie.title} still ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover hover:scale-103 transition-transform duration-300"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* SECTION 04: PRODUCTION & RELEASE DETAILS */}
        <section aria-labelledby="production-section-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-[11px] font-medium text-[var(--brand-orange)] tracking-[0.12em] uppercase tabular-nums">
              <span>{productionSectionIdx}</span>
              <span>/</span>
              <h2 id="production-section-heading">Production &amp; Release Details</h2>
            </div>

            <button
              type="button"
              onClick={() => setShowProductionDetails((prev) => !prev)}
              aria-expanded={showProductionDetails}
              className="md:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-button bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] cursor-pointer"
            >
              <span>{showProductionDetails ? 'Hide' : 'Show'}</span>
              {showProductionDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div
            className={`${
              showProductionDetails ? 'block' : 'hidden md:block'
            } p-5 sm:p-6 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-5`}
          >
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 text-xs sm:text-[13px]">
              <div className="space-y-1">
                <dt className="text-[10.5px] font-mono uppercase tracking-[0.08em] text-[var(--text-muted)] flex items-center gap-1.5">
                  <Calendar className="w-3 h-3 text-[var(--brand-orange)]" /> Release Date
                </dt>
                <dd className="text-[var(--text-primary)] font-medium">
                  {movie.releaseDate || 'TBA'}
                  {movie.status ? ` · ${movie.status}` : ''}
                </dd>
              </div>

              <div className="space-y-1">
                <dt className="text-[10.5px] font-mono uppercase tracking-[0.08em] text-[var(--text-muted)] flex items-center gap-1.5">
                  <Clock className="w-3 h-3 text-[var(--brand-orange)]" /> Runtime
                </dt>
                <dd className="text-[var(--text-primary)] font-medium">
                  {movie.duration || 'Not listed'}
                  {movie.runtimeMinutes ? ` (${movie.runtimeMinutes} min)` : ''}
                </dd>
              </div>

              <div className="space-y-1">
                <dt className="text-[10.5px] font-mono uppercase tracking-[0.08em] text-[var(--text-muted)] flex items-center gap-1.5">
                  <Globe className="w-3 h-3 text-[var(--brand-orange)]" /> Original &amp; Available Languages
                </dt>
                <dd className="text-[var(--text-primary)] font-medium">
                  {originalLanguageLabel ? `${originalLanguageLabel}` : 'Not listed'}
                  {movie.language.length > 1 ? ` · Dubs/Subs: ${movie.language.join(', ')}` : ''}
                </dd>
              </div>

              {movie.originalTitle && (
                <div className="space-y-1">
                  <dt className="text-[10.5px] font-mono uppercase tracking-[0.08em] text-[var(--text-muted)] flex items-center gap-1.5">
                    <Film className="w-3 h-3 text-[var(--brand-orange)]" /> Original Title
                  </dt>
                  <dd className="text-[var(--text-primary)] font-medium">{movie.originalTitle}</dd>
                </div>
              )}

              {movie.productionCountries && movie.productionCountries.length > 0 && (
                <div className="space-y-1">
                  <dt className="text-[10.5px] font-mono uppercase tracking-[0.08em] text-[var(--text-muted)] flex items-center gap-1.5">
                    <Globe className="w-3 h-3 text-[var(--brand-orange)]" /> Production Countries
                  </dt>
                  <dd className="text-[var(--text-primary)] font-medium">
                    {movie.productionCountries.join(', ')}
                  </dd>
                </div>
              )}

              {movie.productionCompanies && movie.productionCompanies.length > 0 && (
                <div className="space-y-1">
                  <dt className="text-[10.5px] font-mono uppercase tracking-[0.08em] text-[var(--text-muted)] flex items-center gap-1.5">
                    <Building2 className="w-3 h-3 text-[var(--brand-orange)]" /> Production Companies
                  </dt>
                  <dd className="text-[var(--text-primary)] font-medium">
                    {movie.productionCompanies.join(', ')}
                  </dd>
                </div>
              )}
            </dl>

            {movie.keywords && movie.keywords.length > 0 && (
              <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2">
                <span className="text-[10.5px] font-mono uppercase tracking-[0.08em] text-[var(--text-muted)] flex items-center gap-1.5">
                  <Tag className="w-3 h-3 text-[var(--brand-orange)]" /> Themes &amp; Keywords
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {movie.keywords.slice(0, 12).map((kw) => (
                    <span
                      key={kw}
                      className="px-2.5 py-1 rounded-badge bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Metadata Provider Attribution Footer */}
            <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-muted)]">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[var(--brand-orange)] shrink-0" />
                <span>
                  {movie.metadataSync?.attributionText ||
                    'This product uses the TMDB API but is not endorsed or certified by TMDB.'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 tabular-nums">
                {movie.tmdbId && <span>TMDB #{movie.tmdbId}</span>}
                {movie.imdbId && <span>· IMDb {movie.imdbId}</span>}
                {movie.metadataSync?.lastSyncedAt && (
                  <span>
                    · Synced {new Date(movie.metadataSync.lastSyncedAt).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 05: RELATED MOVIES (Step 11 in editorial hierarchy) */}
        {relatedMovies.length > 0 && (
          <section aria-labelledby="related-movies-heading" className="space-y-4 md:space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-[11px] font-medium text-[var(--brand-orange)] tracking-[0.12em] uppercase tabular-nums">
                <span>{relatedSectionIdx}</span>
                <span>/</span>
                <h2 id="related-movies-heading">Related Movies on CINESTHETIC</h2>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-5">
              {relatedMovies.map((rel, idx) => (
                <MovieCard key={rel.id} movie={rel} index={idx} />
              ))}
            </div>
          </section>
        )}

        {/* SECTION 06: SEPARATED RATINGS & CINESTHETIC COMMUNITY REVIEWS (Step 12 in editorial hierarchy) */}
        <RatingSection
          itemId={movie.id}
          itemType="movie"
          itemTitle={movie.title}
          sectionIndex={ratingsSectionIdx}
          tmdbRating={movie.tmdbRating}
          externalRating={imdbScore}
          externalVoteCount={imdbVoteCount}
          externalSource={
            movie.imdbRating?.label || (movie.imdbUrl || movie.imdbId ? 'IMDb Audience Score' : 'Audience Score')
          }
        />
      </div>

      {/* Gallery Image Lightbox Modal */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Production still preview"
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl w-full rounded-modal overflow-hidden border border-white/20 bg-black shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label="Close still preview"
              className="absolute top-3 right-3 z-10 w-10 h-10 rounded-circle bg-black/70 hover:bg-[var(--brand-orange)] text-white hover:text-black flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxImage.url}
              alt={`${movie.title} still`}
              referrerPolicy="no-referrer"
              className="w-full max-h-[82vh] object-contain"
            />
          </div>
        </div>
      )}

      {/* Mobile Sticky Bottom Booking Bar (< 768px) */}
      <div
        id="mobile-movie-sticky-cta"
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-[var(--surface-card)]/95 backdrop-blur-lg border-t border-[var(--border-strong)] py-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] shadow-[0_-8px_24px_rgba(0,0,0,0.65)]"
      >
        <div className="cine-container flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => toggleFavorite(movie.id)}
            aria-label={isSaved ? `Remove ${movie.title} from wishlist` : `Save ${movie.title} to wishlist`}
            aria-pressed={isSaved}
            className={`min-w-[46px] min-h-[46px] rounded-button border transition-all cursor-pointer flex items-center justify-center shrink-0 ${
              isSaved
                ? 'bg-[var(--brand-orange)] text-black border-[var(--brand-orange)]'
                : 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => startBooking(movie, 'movie')}
            className="flex-1 min-h-[46px] px-5 py-3 rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-[0_0_20px_rgba(255,77,0,0.4)] cursor-pointer whitespace-nowrap"
          >
            <Ticket className="w-4 h-4 fill-current shrink-0" />
            <span>Book Showtimes &amp; Seats</span>
          </button>
        </div>
      </div>
    </div>
  );
};
