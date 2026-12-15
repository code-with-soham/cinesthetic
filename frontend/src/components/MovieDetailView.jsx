import { Fragment, useState, useEffect, useMemo } from 'react';
import { useBooking } from '../context/BookingContext.jsx';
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
import { RatingBadge, RatingSection } from './Rating/index.js';
import { MovieCard } from './MovieCard.jsx';
import { formatRatingCount, isValidRating } from '../utils/ratings.js';
import {
  extractReleaseYear,
  findRelatedMovies,
  groupCrewByDepartment,
  isoToLanguageName,
  normalizeTitle,
  paginateCast,
  slugifyPersonId,
} from '../utils/metadata.js';

const CAST_PAGE_SIZE = 10;

function getPersonInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const MovieDetailView = ({ movieId }) => {
  const { movies, startBooking, setViewState, setTrailerModalUrl, savedItemIds, toggleFavorite } = useBooking();
  const [copied, setCopied] = useState(false);
  const [castPage, setCastPage] = useState(1);
  const [showFullCrew, setShowFullCrew] = useState(false);
  const [showProductionDetails, setShowProductionDetails] = useState(false);
  const [synopsisExpanded, setSynopsisExpanded] = useState(false);
  const [failedAvatars, setFailedAvatars] = useState({});
  const [lightboxImage, setLightboxImage] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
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

  const castList = movie?.cast || [];
  const crewList = movie?.crew || [];
  const paginatedCast = useMemo(
    () => paginateCast(castList, castPage, CAST_PAGE_SIZE),
    [castList, castPage]
  );

  const directorsList = useMemo(() => {
    if (!movie) return [];
    const crewDirectors = crewList.filter((cr) => (cr.job || '').toLowerCase() === 'director');
    if (crewDirectors.length > 0) return crewDirectors;

    return (movie.director || '')
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean)
      .map((name) => ({
        id: slugifyPersonId(name),
        name,
        job: 'Director',
        department: 'Directing',
      }));
  }, [crewList, movie]);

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
    const list = [];
    const seen = new Set();

    for (const d of directorsList) {
      const key = `${normalizeTitle(d.name)}:director`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push(d);
      }
    }

    for (const member of crewList) {
      if (!priorityJobs.has((member.job || '').toLowerCase())) continue;
      const key = `${normalizeTitle(member.name)}:${(member.job || '').toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(member);
      if (list.length >= 8) break;
    }

    return list;
  }, [directorsList, crewList]);

  const crewByDepartment = useMemo(() => groupCrewByDepartment(crewList), [crewList]);

  const mediaVideos = useMemo(() => {
    if (!movie) return [];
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
  }, [movie]);

  const galleryStills = useMemo(() => (movie?.galleryImages || []).slice(0, 8), [movie]);

  const relatedMovies = useMemo(() => {
    if (!movie) return [];
    return findRelatedMovies(movie, movies, 4);
  }, [movie, movies]);

  if (!movie) {
    return (
      <div className="cine-detail-page">
        <div className="cine-container">
          <button type="button" onClick={() => setViewState({ type: 'home' })} className="cine-back-link">
            <ArrowLeft size={16} />
            <span>Back to Catalogue</span>
          </button>
          <p className="type-body" style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>
            Movie not found or still loading...
          </p>
        </div>
      </div>
    );
  }

  const isSaved = savedItemIds.includes(movie.id);
  const releaseYear = movie.releaseYear || extractReleaseYear(movie.releaseDate);
  const hasTmdbRating = Boolean(
    movie.tmdbRating && isValidRating(movie.tmdbRating.score, movie.tmdbRating.scale || 10)
  );
  const imdbScore = movie.imdbRating?.score ?? (movie.rating > 0 ? movie.rating : undefined);
  const imdbVoteCount = movie.imdbRating?.voteCount ?? movie.voteCount;
  const hasImdbOrAudienceRating = isValidRating(imdbScore, 10);

  const showOriginalTitle =
    Boolean(movie.originalTitle) &&
    normalizeTitle(movie.originalTitle || '') !== normalizeTitle(movie.title);

  const displayTagline = movie.tagline || movie.subtitle;
  const isLongSynopsis = (movie.synopsis || '').length > 340;
  const visibleSynopsis =
    isLongSynopsis && !synopsisExpanded ? `${movie.synopsis.slice(0, 340).trim()}…` : movie.synopsis;

  const openPersonProfile = (person) => {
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
  const crewSectionIdx = keyCrewHighlights.length || crewByDepartment.length ? nextSectionIdx() : '';
  const mediaSectionIdx = hasMediaSection ? nextSectionIdx() : '';
  const productionSectionIdx = nextSectionIdx();
  const relatedSectionIdx = relatedMovies.length > 0 ? nextSectionIdx() : '';
  const ratingsSectionIdx = nextSectionIdx();

  const movieLangs = movie.language || [];
  const originalLanguageLabel = movie.originalLanguage
    ? isoToLanguageName(movie.originalLanguage)
    : movieLangs[0] || undefined;

  return (
    <div className="cine-detail-page">
      <div className="cine-container" style={{ marginBottom: '1rem' }}>
        <button type="button" onClick={() => setViewState({ type: 'home' })} className="cine-back-link">
          <ArrowLeft size={16} />
          <span>Back to Catalogue</span>
        </button>
      </div>

      <div className="cine-detail-hero">
        <div className="cine-detail-hero-bg">
          <img src={movie.backdrop || movie.poster} alt={movie.title} referrerPolicy="no-referrer" />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to top, #000000, rgba(0,0,0,0.75), rgba(0,0,0,0.3))',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to right, #000000, rgba(0,0,0,0.65), transparent)',
            }}
          />
        </div>

        <div className="cine-container" style={{ position: 'relative', zIndex: 10 }}>
          <div className="cine-detail-grid">
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div className="cine-detail-poster-box">
                <img
                  src={movie.poster}
                  alt={movie.title}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (movie.backdrop && e.currentTarget.src !== movie.backdrop) {
                      e.currentTarget.src = movie.backdrop;
                    }
                  }}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                {mediaVideos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setTrailerModalUrl(mediaVideos[0].url)}
                    aria-label={`Play trailer for ${movie.title}`}
                    className="cine-detail-play-overlay"
                  >
                    <div className="cine-detail-play-circle">
                      <Play size={20} fill="currentColor" style={{ marginLeft: '2px' }} />
                    </div>
                  </button>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.125rem', minWidth: 0 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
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
                    <span className="type-meta" style={{ fontSize: '12px', color: '#d4d4d8' }}>
                      {formatRatingCount(imdbVoteCount, 'audience rating')}
                    </span>
                  )}
                  {movie.certification && (
                    <span
                      className="cine-badge"
                      style={{ backgroundColor: '#27272a', color: '#e4e4e7', border: '1px solid #3f3f46' }}
                    >
                      {movie.certification}
                    </span>
                  )}
                  {releaseYear && (
                    <span
                      className="cine-badge"
                      style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#e4e4e7', border: '1px solid rgba(255,255,255,0.15)' }}
                    >
                      {releaseYear}
                    </span>
                  )}
                </div>

                <h1 className="type-page-title" style={{ color: '#ffffff' }}>
                  {movie.title}
                </h1>

                {showOriginalTitle && (
                  <p className="type-meta" style={{ fontSize: '13px', color: '#a1a1aa' }}>
                    Original Title: <span style={{ color: '#e4e4e7' }}>{movie.originalTitle}</span>
                  </p>
                )}

                {displayTagline && (
                  <p className="type-editorial-quote" style={{ fontSize: '0.95rem', color: '#d4d4d8' }}>
                    {displayTagline}
                  </p>
                )}
              </div>

              <div className="cine-detail-meta-strip">
                {movie.duration && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}>
                    <Clock size={14} style={{ color: 'var(--brand-orange)', flexShrink: 0 }} />
                    {movie.duration}
                  </span>
                )}
                {(movie.genre || []).length > 0 && (
                  <>
                    <span style={{ color: 'rgba(255,255,255,0.3)' }} aria-hidden="true">•</span>
                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: '13px', color: '#e4e4e7' }}>
                      {movie.genre.join(' / ')}
                    </span>
                  </>
                )}
                {movieLangs.length > 0 && (
                  <>
                    <span style={{ color: 'rgba(255,255,255,0.3)' }} aria-hidden="true">•</span>
                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: '13px', color: '#e4e4e7' }}>
                      {movieLangs.join(' • ')}
                    </span>
                  </>
                )}
                {directorsList.length > 0 && (
                  <>
                    <span style={{ color: 'rgba(255,255,255,0.3)' }} aria-hidden="true">•</span>
                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: '13px', color: '#d4d4d8', display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.25rem' }}>
                      <span>Director:</span>
                      {directorsList.map((dir, i) => (
                        <Fragment key={dir.id || dir.name}>
                          <button
                            type="button"
                            onClick={() => openPersonProfile(dir)}
                            style={{
                              color: '#ffffff',
                              textDecoration: 'underline',
                              textUnderlineOffset: '4px',
                              textDecorationColor: 'rgba(255,255,255,0.35)',
                              cursor: 'pointer',
                            }}
                          >
                            {dir.name}
                          </button>
                          {i < directorsList.length - 1 && <span>,</span>}
                        </Fragment>
                      ))}
                    </span>
                  </>
                )}
              </div>

              {(movie.formats || []).length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                  <span className="type-meta" style={{ fontSize: '11px', color: '#a1a1aa', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                    Formats:
                  </span>
                  {movie.formats.map((fmt) => (
                    <span
                      key={fmt}
                      className="cine-badge"
                      style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.15)' }}
                    >
                      {fmt}
                    </span>
                  ))}
                </div>
              )}

              {movie.synopsis && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', maxWidth: '48rem' }}>
                  <h2 className="cine-section-eyebrow">Storyline Synopsis</h2>
                  <p className="type-body" style={{ color: 'rgba(228, 228, 231, 0.92)' }}>
                    {visibleSynopsis}
                  </p>
                  {isLongSynopsis && (
                    <button
                      type="button"
                      onClick={() => setSynopsisExpanded((prev) => !prev)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        fontSize: '12px',
                        fontWeight: 500,
                        color: 'var(--brand-orange)',
                        cursor: 'pointer',
                        alignSelf: 'flex-start',
                      }}
                    >
                      <span>{synopsisExpanded ? 'Show less' : 'Read full synopsis'}</span>
                      {synopsisExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  )}
                </div>
              )}

              <div className="cine-detail-actions">
                <button
                  type="button"
                  disabled={!movie.scheduled} onClick={() => startBooking(movie, 'movie')}
                  className="cine-btn cine-btn-primary cine-btn-primary-glow cine-detail-desktop-only"
                  style={{ minHeight: '48px', paddingInline: '1.75rem', fontSize: '0.875rem' }}
                >
                  <Ticket size={16} fill="currentColor" />
                  <span>{movie.scheduled ? 'Book showtimes & seats' : 'No shows scheduled'}</span>
                </button>

                <button
                  type="button"
                  disabled={!mediaVideos[0]?.url && !movie.trailerUrl}
                  onClick={() => setTrailerModalUrl(mediaVideos[0]?.url || movie.trailerUrl)}
                  className="cine-btn cine-btn-glass"
                  style={{ minHeight: '46px', paddingInline: '1.25rem', fontSize: '0.875rem' }}
                >
                  <Play size={16} fill="currentColor" style={{ color: 'var(--brand-orange)' }} />
                  <span>{mediaVideos[0]?.url || movie.trailerUrl ? 'Play Trailer' : 'Trailer pending'}</span>
                </button>

                {movie.sourceUrl && <a href={movie.sourceUrl} target="_blank" rel="noopener noreferrer" className="cine-btn cine-btn-glass">India listing ↗</a>}
                {movie.imdbUrl && (
                  <a
                    href={movie.imdbUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cine-btn cine-btn-imdb"
                    style={{ minHeight: '46px', paddingInline: '1rem', fontSize: '0.8125rem' }}
                    title="View on IMDb"
                  >
                    <span
                      style={{
                        backgroundColor: 'var(--color-imdb)',
                        color: '#000000',
                        padding: '1px 6px',
                        borderRadius: 'var(--radius-badge)',
                        fontWeight: 600,
                        fontSize: '11px',
                      }}
                    >
                      IMDb
                    </span>
                    <span>Profile</span>
                    <ExternalLink size={14} />
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => toggleFavorite(movie.id)}
                  aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                  aria-pressed={isSaved}
                  className={`cine-btn ${isSaved ? 'cine-btn-primary' : 'cine-btn-glass'}`}
                  style={{ minWidth: '46px', minHeight: '46px', padding: 0 }}
                >
                  <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} />
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  aria-label={copied ? 'Link copied' : 'Share movie link'}
                  className="cine-btn cine-btn-glass"
                  style={{ minWidth: '46px', minHeight: '46px', padding: 0 }}
                  title="Share Movie"
                >
                  {copied ? <Check size={16} style={{ color: 'var(--color-emerald-light)' }} /> : <Share2 size={16} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="cine-container cine-detail-body">
        {/* SECTION 01: TOP CREDITED CAST */}
        <section aria-labelledby="cast-section-heading" style={{ display: 'flex', flexDirection: 'column', gap: '1.125rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
            <div className="cine-section-eyebrow">
              <span>{castSectionIdx}</span>
              <span>/</span>
              <h2 id="cast-section-heading">Top Credited Cast</h2>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span className="type-meta" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                {castList.length} {castList.length === 1 ? 'member' : 'members'}
              </span>
              <span className="cine-rail-swipe-hint type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
                Swipe →
              </span>
            </div>
          </div>

          {castList.length === 0 ? (
            <div className="cine-card" style={{ padding: '1.25rem', fontSize: '12px', color: 'var(--text-muted)' }}>
              Cast information is not yet available for this title.
            </div>
          ) : (
            <>
              <div className="cine-cast-rail no-scrollbar cine-bleed-x">
                {paginatedCast.items.map((member, idx) => {
                  const avatarKey = member.id || `${member.name}-${idx}`;
                  const showImage = Boolean(member.avatar) && !failedAvatars[avatarKey];
                  return (
                    <button
                      key={avatarKey}
                      type="button"
                      onClick={() => openPersonProfile(member)}
                      className="cine-cast-card"
                    >
                      {showImage ? (
                        <img
                          src={member.avatar}
                          alt={member.name}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          onError={() => setFailedAvatars((prev) => ({ ...prev, [avatarKey]: true }))}
                          className="cine-cast-avatar"
                        />
                      ) : (
                        <div className="cine-cast-initials font-display">{getPersonInitials(member.name)}</div>
                      )}
                      <div style={{ minWidth: 0, width: '100%' }}>
                        <h3 className="cine-truncate" style={{ fontWeight: 500, fontSize: '13px', color: 'var(--text-primary)' }}>
                          {member.name}
                        </h3>
                        <p className="cine-truncate" style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          {member.role || 'Cast'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {paginatedCast.hasMore && (
                <div style={{ display: 'flex', justifyContent: 'flex-start', paddingTop: '0.25rem' }}>
                  <button
                    type="button"
                    onClick={() => setCastPage((p) => p + 1)}
                    className="cine-btn cine-btn-secondary"
                    style={{ minHeight: '42px' }}
                  >
                    <Users size={14} style={{ color: 'var(--brand-orange)' }} />
                    <span>Show more cast ({paginatedCast.total - paginatedCast.items.length} remaining)</span>
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* SECTION 02: DIRECTOR & KEY CREW */}
        {crewSectionIdx && <section aria-labelledby="crew-section-heading" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
            <div className="cine-section-eyebrow">
              <span>{crewSectionIdx}</span>
              <span>/</span>
              <h2 id="crew-section-heading">Director &amp; Key Crew</h2>
            </div>

            {crewByDepartment.length > 0 && (
              <button
                type="button"
                onClick={() => setShowFullCrew((prev) => !prev)}
                aria-expanded={showFullCrew}
                className="cine-btn cine-btn-secondary"
                style={{ minHeight: '36px', padding: '0.375rem 0.75rem' }}
              >
                <span>{showFullCrew ? 'Hide Full Crew' : `Full Crew (${crewList.length})`}</span>
                {showFullCrew ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            )}
          </div>

          <div className="cine-crew-grid">
            {keyCrewHighlights.map((member) => (
              <button
                key={`${member.id || member.name}-${member.job}`}
                type="button"
                onClick={() => openPersonProfile(member)}
                className="cine-crew-card"
              >
                <span className="type-meta" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
                  <Clapperboard size={12} style={{ color: 'var(--brand-orange)', flexShrink: 0 }} />
                  <span className="cine-truncate">{member.job}</span>
                </span>
                <div className="cine-truncate" style={{ fontWeight: 500, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                  {member.name}
                </div>
                <div className="cine-truncate" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  {member.department}
                </div>
              </button>
            ))}
          </div>

          {showFullCrew && crewByDepartment.length > 0 && (
            <div className="cine-full-crew-panel">
              {crewByDepartment.map((group) => (
                <div key={group.department} style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem', minWidth: 0 }}>
                  <h3
                    className="type-meta"
                    style={{
                      fontSize: '11px',
                      fontWeight: 500,
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em',
                      color: 'var(--brand-orange)',
                      borderBottom: '1px solid var(--border-subtle)',
                      paddingBottom: '0.375rem',
                    }}
                  >
                    {group.department}
                  </h3>
                  <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                    {group.members.map((m) => (
                      <li
                        key={`${m.id || m.name}-${m.job}`}
                        style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '0.5rem', fontSize: '12px' }}
                      >
                        <button
                          type="button"
                          onClick={() => openPersonProfile(m)}
                          className="cine-truncate"
                          style={{ fontWeight: 500, color: 'var(--text-primary)', cursor: 'pointer', textAlign: 'left' }}
                        >
                          {m.name}
                        </button>
                        <span className="cine-truncate" style={{ fontSize: '11px', color: 'var(--text-muted)', flexShrink: 0, maxWidth: '45%' }}>
                          {m.job}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>}

        {/* SECTION 03: TRAILERS & MEDIA */}
        {hasMediaSection && (
          <section aria-labelledby="media-section-heading" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="cine-section-eyebrow">
              <span>{mediaSectionIdx}</span>
              <span>/</span>
              <h2 id="media-section-heading">Trailers &amp; Media</h2>
            </div>

            {mediaVideos.length > 0 && (
              <div className="cine-trailer-grid">
                {mediaVideos.map((vid) => (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => setTrailerModalUrl(vid.url)}
                    className="cine-trailer-card"
                  >
                    <div style={{ position: 'relative', aspectRatio: '16 / 9', width: '100%', backgroundColor: '#18181b', overflow: 'hidden' }}>
                      <img
                        src={movie.backdrop || movie.poster}
                        alt={vid.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.8 }}
                      />
                      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.8), rgba(0,0,0,0.25), transparent)' }} />
                      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div className="cine-detail-play-circle">
                          <Play size={20} fill="currentColor" style={{ marginLeft: '2px' }} />
                        </div>
                      </div>
                      <span
                        className="cine-badge"
                        style={{
                          position: 'absolute',
                          top: '0.625rem',
                          left: '0.625rem',
                          backgroundColor: 'rgba(0,0,0,0.75)',
                          border: '1px solid rgba(255,255,255,0.15)',
                          color: '#e4e4e7',
                        }}
                      >
                        {vid.type}
                      </span>
                    </div>
                    <div style={{ padding: '0.875rem', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <h3 className="cine-line-clamp-1" style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
                        {vid.name}
                      </h3>
                      <p className="type-meta" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {vid.site} {vid.official ? '· Official' : ''}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {galleryStills.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem', paddingTop: '0.25rem' }}>
                <div className="type-meta" style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  <ImageIcon size={14} style={{ color: 'var(--brand-orange)' }} />
                  <span>Production Stills &amp; Backdrops</span>
                </div>
                <div className="cine-gallery-rail no-scrollbar cine-bleed-x">
                  {galleryStills.map((img, idx) => (
                    <button
                      key={`${img.url}-${idx}`}
                      type="button"
                      onClick={() => setLightboxImage(img)}
                      className="cine-gallery-still-btn"
                    >
                      <img
                        src={img.thumbnailUrl || img.url}
                        alt={`${movie.title} still ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* SECTION 04: PRODUCTION & RELEASE DETAILS */}
        <section aria-labelledby="production-section-heading" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
            <div className="cine-section-eyebrow">
              <span>{productionSectionIdx}</span>
              <span>/</span>
              <h2 id="production-section-heading">Production &amp; Release Details</h2>
            </div>

            <button
              type="button"
              onClick={() => setShowProductionDetails((prev) => !prev)}
              aria-expanded={showProductionDetails}
              className="cine-rail-swipe-hint cine-btn cine-btn-secondary"
              style={{ minHeight: '34px', padding: '0.375rem 0.75rem' }}
            >
              <span>{showProductionDetails ? 'Hide' : 'Show'}</span>
              {showProductionDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>

          <div
            className="cine-card"
            style={{
              display: showProductionDetails ? 'flex' : undefined,
              padding: '1.375rem',
              flexDirection: 'column',
              gap: '1.25rem',
            }}
          >
            <dl className="cine-prod-dl">
              <div>
                <dt className="type-meta" style={{ fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '4px' }}>
                  <Calendar size={12} style={{ color: 'var(--brand-orange)' }} /> Release Date
                </dt>
                <dd style={{ fontWeight: 500 }}>
                  {movie.releaseDate || 'TBA'}
                  {movie.status ? ` · ${movie.status}` : ''}
                </dd>
              </div>

              <div>
                <dt className="type-meta" style={{ fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '4px' }}>
                  <Clock size={12} style={{ color: 'var(--brand-orange)' }} /> Runtime
                </dt>
                <dd style={{ fontWeight: 500 }}>
                  {movie.duration || 'Not listed'}
                  {movie.runtimeMinutes ? ` (${movie.runtimeMinutes} min)` : ''}
                </dd>
              </div>

              <div>
                <dt className="type-meta" style={{ fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '4px' }}>
                  <Globe size={12} style={{ color: 'var(--brand-orange)' }} /> Original &amp; Available Languages
                </dt>
                <dd style={{ fontWeight: 500 }}>
                  {originalLanguageLabel || 'Not listed'}
                  {movieLangs.length > 1 ? ` · Dubs/Subs: ${movieLangs.join(', ')}` : ''}
                </dd>
              </div>

              {movie.originalTitle && (
                <div>
                  <dt className="type-meta" style={{ fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '4px' }}>
                    <Film size={12} style={{ color: 'var(--brand-orange)' }} /> Original Title
                  </dt>
                  <dd style={{ fontWeight: 500 }}>{movie.originalTitle}</dd>
                </div>
              )}

              {movie.productionCountries && movie.productionCountries.length > 0 && (
                <div>
                  <dt className="type-meta" style={{ fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '4px' }}>
                    <Globe size={12} style={{ color: 'var(--brand-orange)' }} /> Production Countries
                  </dt>
                  <dd style={{ fontWeight: 500 }}>{movie.productionCountries.join(', ')}</dd>
                </div>
              )}

              {movie.productionCompanies && movie.productionCompanies.length > 0 && (
                <div>
                  <dt className="type-meta" style={{ fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '4px' }}>
                    <Building2 size={12} style={{ color: 'var(--brand-orange)' }} /> Production Companies
                  </dt>
                  <dd style={{ fontWeight: 500 }}>{movie.productionCompanies.join(', ')}</dd>
                </div>
              )}
            </dl>

            {movie.keywords && movie.keywords.length > 0 && (
              <div style={{ paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <span className="type-meta" style={{ fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <Tag size={12} style={{ color: 'var(--brand-orange)' }} /> Themes &amp; Keywords
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                  {movie.keywords.slice(0, 12).map((kw) => (
                    <span key={kw} className="cine-badge cine-badge-muted" style={{ textTransform: 'none', letterSpacing: 0 }}>
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div
              className="type-meta"
              style={{
                paddingTop: '1rem',
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                fontSize: '11px',
                color: 'var(--text-muted)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <Sparkles size={14} style={{ color: 'var(--brand-orange)', flexShrink: 0 }} />
                <span>
                  {movie.metadataSync?.attributionText ||
                    'This product uses the TMDB API but is not endorsed or certified by TMDB.'}
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                {movie.tmdbId && <span>TMDB #{movie.tmdbId}</span>}
                {movie.imdbId && <span>· IMDb {movie.imdbId}</span>}
                {movie.metadataSync?.lastSyncedAt && (
                  <span>· Synced {new Date(movie.metadataSync.lastSyncedAt).toLocaleDateString()}</span>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 05: RELATED MOVIES */}
        {relatedMovies.length > 0 && (
          <section aria-labelledby="related-movies-heading" style={{ display: 'flex', flexDirection: 'column', gap: '1.125rem' }}>
            <div className="cine-section-eyebrow">
              <span>{relatedSectionIdx}</span>
              <span>/</span>
              <h2 id="related-movies-heading">Related Movies on CINESTHETIC</h2>
            </div>

            <div className="cine-related-grid">
              {relatedMovies.map((rel, idx) => (
                <MovieCard key={rel.id} movie={rel} index={idx} />
              ))}
            </div>
          </section>
        )}

        {/* SECTION 06: RATINGS & REVIEWS */}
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

      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Production still preview"
          onClick={() => setLightboxImage(null)}
          className="cine-modal-backdrop"
          style={{ alignItems: 'center', padding: '1rem', backgroundColor: 'rgba(0,0,0,0.92)' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="cine-trailer-panel"
            style={{ maxWidth: '64rem' }}
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label="Close still preview"
              className="cine-dialog-close"
              style={{ position: 'absolute', top: '0.75rem', right: '0.75rem', zIndex: 10, backgroundColor: 'rgba(0,0,0,0.75)', color: '#ffffff' }}
            >
              <X size={20} />
            </button>
            <img
              src={lightboxImage.url}
              alt={`${movie.title} still`}
              referrerPolicy="no-referrer"
              style={{ width: '100%', maxHeight: '82vh', objectFit: 'contain' }}
            />
          </div>
        </div>
      )}

      <div id="mobile-movie-sticky-cta" className="cine-sticky-cta-bar cine-mobile-only-sticky">
        <div className="cine-container" style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          <button
            type="button"
            onClick={() => toggleFavorite(movie.id)}
            aria-label={isSaved ? `Remove ${movie.title} from wishlist` : `Save ${movie.title} to wishlist`}
            aria-pressed={isSaved}
            className={`cine-btn ${isSaved ? 'cine-btn-primary' : 'cine-btn-secondary'}`}
            style={{ minWidth: '46px', minHeight: '46px', padding: 0 }}
          >
            <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            disabled={!movie.scheduled} onClick={() => startBooking(movie, 'movie')}
            className="cine-btn cine-btn-primary cine-btn-primary-glow"
            style={{ flex: 1, minHeight: '46px', fontSize: '0.875rem' }}
          >
            <Ticket size={16} fill="currentColor" />
            <span>{movie.scheduled ? 'Book showtimes & seats' : 'No shows scheduled'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
