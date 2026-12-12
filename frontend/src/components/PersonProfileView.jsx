import { useState, useEffect, useMemo } from 'react';
import { useBooking } from '../context/BookingContext.jsx';
import {
  buildCatalogPersonProfile,
  extractReleaseYear,
  normalizeTitle,
} from '../utils/metadata.js';
import { metadataClient } from '../services/metadataClient.js';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Film,
  Clapperboard,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Loader2,
  ArrowUpRight,
} from 'lucide-react';

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDateLabel(dateStr) {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export const PersonProfileView = ({
  personId,
  personName,
  tmdbPersonId,
  fromMovieId,
}) => {
  const { movies, setViewState } = useBooking();
  const [liveProfile, setLiveProfile] = useState(null);
  const [loadingLive, setLoadingLive] = useState(false);
  const [bioExpanded, setBioExpanded] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [failedCreditPosters, setFailedCreditPosters] = useState({});

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    setBioExpanded(false);
    setPortraitFailed(false);
    setFailedCreditPosters({});
    setLiveProfile(null);
  }, [personId, tmdbPersonId]);

  const catalogProfile = useMemo(
    () => buildCatalogPersonProfile({ personId, personName, tmdbPersonId }, movies),
    [personId, personName, tmdbPersonId, movies]
  );

  const effectiveTmdbPersonId = tmdbPersonId || catalogProfile?.tmdbPersonId;

  useEffect(() => {
    if (!effectiveTmdbPersonId) return;
    let cancelled = false;
    setLoadingLive(true);

    metadataClient
      .getPersonDetails(effectiveTmdbPersonId)
      .then((res) => {
        if (!cancelled && res.person) {
          setLiveProfile(res.person);
        }
      })
      .catch(() => {
        // Gracefully remain on local catalog filmography when TMDB credentials are not configured
      })
      .finally(() => {
        if (!cancelled) setLoadingLive(false);
      });

    return () => {
      cancelled = true;
    };
  }, [effectiveTmdbPersonId]);

  const mergedProfile = useMemo(() => {
    const linkCatalog = (credits) =>
      credits.map((item) => {
        if (item.catalogMovieId) return item;
        const matched = movies.find((m) => {
          if (item.tmdbMovieId && m.tmdbId && m.tmdbId === item.tmdbMovieId) return true;
          const mYear = m.releaseYear || extractReleaseYear(m.releaseDate);
          return (
            normalizeTitle(m.title) === normalizeTitle(item.title) &&
            (!item.releaseYear || !mYear || item.releaseYear === mYear)
          );
        });
        return matched
          ? {
              ...item,
              catalogMovieId: matched.id,
              poster: item.poster || matched.poster,
            }
          : item;
      });

    const mergeCreditLists = (primary, secondary) => {
      const seen = new Set();
      const combined = [];
      for (const item of [...linkCatalog(primary), ...linkCatalog(secondary)]) {
        const key = `${normalizeTitle(item.title)}:${item.releaseYear || ''}:${normalizeTitle(item.role)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        combined.push(item);
      }
      return combined.sort((a, b) => (b.releaseYear || 0) - (a.releaseYear || 0));
    };

    if (liveProfile && catalogProfile) {
      return {
        ...liveProfile,
        avatar: liveProfile.avatar || catalogProfile.avatar,
        actingCredits: mergeCreditLists(liveProfile.actingCredits || [], catalogProfile.actingCredits || []),
        directingCredits: mergeCreditLists(liveProfile.directingCredits || [], catalogProfile.directingCredits || []),
        otherCrewCredits: mergeCreditLists(liveProfile.otherCrewCredits || [], catalogProfile.otherCrewCredits || []),
      };
    }

    if (liveProfile) {
      return {
        ...liveProfile,
        actingCredits: linkCatalog(liveProfile.actingCredits || []),
        directingCredits: linkCatalog(liveProfile.directingCredits || []),
        otherCrewCredits: linkCatalog(liveProfile.otherCrewCredits || []),
      };
    }

    return catalogProfile;
  }, [liveProfile, catalogProfile, movies]);

  const handleBack = () => {
    if (fromMovieId) {
      setViewState({ type: 'movie-detail', movieId: fromMovieId });
    } else {
      setViewState({ type: 'home' });
    }
  };

  const fromMovie = fromMovieId ? movies.find((m) => m.id === fromMovieId) : undefined;

  if (!mergedProfile) {
    return (
      <div className="cine-detail-page">
        <div className="cine-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <button type="button" onClick={handleBack} className="cine-back-link">
            <ArrowLeft size={16} />
            <span>{fromMovie ? `Back to ${fromMovie.title}` : 'Back to Catalogue'}</span>
          </button>

          <div className="cine-empty-box" style={{ padding: '2.5rem' }}>
            <h1 className="type-page-title">Profile Not Found</h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', maxWidth: '28rem' }}>
              We could not locate credits for this cast or crew member in the current catalog.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const formattedBirthday = formatDateLabel(mergedProfile.birthday);
  const formattedDeathday = formatDateLabel(mergedProfile.deathday);
  const biography = mergedProfile.biography?.trim();
  const isLongBio = Boolean(biography && biography.length > 420);
  const visibleBio =
    biography && isLongBio && !bioExpanded ? `${biography.slice(0, 420).trim()}…` : biography;

  const catalogLinkedCount = new Set(
    [
      ...(mergedProfile.actingCredits || []),
      ...(mergedProfile.directingCredits || []),
      ...(mergedProfile.otherCrewCredits || []),
    ]
      .filter((c) => c.catalogMovieId)
      .map((c) => c.catalogMovieId)
  ).size;

  let sectionCounter = 1;
  const nextSection = () => String(sectionCounter++).padStart(2, '0');

  const renderCreditSection = (title, icon, credits) => {
    if (!credits || credits.length === 0) return null;
    const sectionNumber = nextSection();

    return (
      <section style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
          <div className="cine-section-eyebrow">
            <span>{sectionNumber}</span>
            <span>/</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}>
              {icon}
              {title}
            </span>
          </div>
          <span className="type-meta" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {credits.length} {credits.length === 1 ? 'credit' : 'credits'}
          </span>
        </div>

        <div className="cine-credit-grid">
          {credits.map((credit, idx) => {
            const isPlayableInCatalog = Boolean(credit.catalogMovieId);
            const catalogMatch = credit.catalogMovieId
              ? movies.find((m) => m.id === credit.catalogMovieId)
              : undefined;
            const posterKey = `${credit.title}-${idx}`;
            const posterFailed = Boolean(failedCreditPosters[posterKey]);
            const resolvedSrc = !posterFailed ? credit.poster || catalogMatch?.backdrop : undefined;
            const CardTag = isPlayableInCatalog ? 'button' : 'div';
            return (
              <CardTag
                key={`${credit.title}-${credit.role}-${idx}`}
                type={isPlayableInCatalog ? 'button' : undefined}
                onClick={
                  isPlayableInCatalog && credit.catalogMovieId
                    ? () => setViewState({ type: 'movie-detail', movieId: credit.catalogMovieId })
                    : undefined
                }
                className={`cine-credit-card ${isPlayableInCatalog ? 'cine-credit-card--clickable' : ''}`}
              >
                <div
                  style={{
                    width: '48px',
                    height: '72px',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    backgroundColor: 'var(--surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {resolvedSrc ? (
                    <img
                      src={resolvedSrc}
                      alt={credit.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        if (catalogMatch?.backdrop && e.currentTarget.src !== catalogMatch.backdrop) {
                          e.currentTarget.src = catalogMatch.backdrop;
                        } else {
                          setFailedCreditPosters((prev) => ({ ...prev, [posterKey]: true }));
                        }
                      }}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <Film size={16} style={{ color: 'var(--text-muted)' }} />
                  )}
                </div>

                <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <h3 className="cine-line-clamp-1" style={{ fontWeight: 500, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                      {credit.title}
                    </h3>
                    {credit.releaseYear && (
                      <span className="type-meta" style={{ fontSize: '11px', color: 'var(--text-muted)', flexShrink: 0 }}>
                        {credit.releaseYear}
                      </span>
                    )}
                  </div>

                  {credit.originalTitle && normalizeTitle(credit.originalTitle) !== normalizeTitle(credit.title) && (
                    <p className="cine-line-clamp-1" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {credit.originalTitle}
                    </p>
                  )}

                  <p className="cine-line-clamp-1" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    {credit.role}
                  </p>

                  {isPlayableInCatalog && (
                    <span
                      className="type-meta"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        fontSize: '10.5px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: 'var(--brand-orange)',
                        paddingTop: '2px',
                      }}
                    >
                      <span>View on CINESTHETIC</span>
                      <ArrowUpRight size={12} />
                    </span>
                  )}
                </div>
              </CardTag>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="cine-detail-page">
      <div className="cine-container" style={{ marginBottom: '1rem' }}>
        <button type="button" onClick={handleBack} className="cine-back-link">
          <ArrowLeft size={16} />
          <span>{fromMovie ? `Back to ${fromMovie.title}` : 'Back to Catalogue'}</span>
        </button>
      </div>

      <div className="cine-person-header">
        <div className="cine-container">
          <div className="cine-detail-grid">
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div className="cine-person-portrait">
                {mergedProfile.avatar && !portraitFailed ? (
                  <img
                    src={mergedProfile.avatar}
                    alt={mergedProfile.name}
                    referrerPolicy="no-referrer"
                    onError={() => setPortraitFailed(true)}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }}
                  />
                ) : (
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'linear-gradient(to bottom right, #27272a, #09090b)',
                      color: '#d4d4d8',
                    }}
                  >
                    <span className="font-display" style={{ fontSize: '2.25rem', fontWeight: 600, color: 'var(--brand-orange)' }}>
                      {getInitials(mergedProfile.name)}
                    </span>
                    <span className="type-meta" style={{ marginTop: '0.5rem', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#71717a' }}>
                      {mergedProfile.knownForDepartment || 'Artist'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.125rem', minWidth: 0 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                  {mergedProfile.knownForDepartment && (
                    <span className="cine-badge cine-badge-orange">{mergedProfile.knownForDepartment}</span>
                  )}
                  <span className="cine-badge cine-badge-muted">
                    {catalogLinkedCount} {catalogLinkedCount === 1 ? 'title' : 'titles'} on CINESTHETIC
                  </span>
                  {loadingLive && (
                    <span className="type-meta" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', fontSize: '11px', color: 'var(--text-muted)' }}>
                      <Loader2 size={12} className="cine-spin" />
                      Loading extended biography...
                    </span>
                  )}
                </div>

                <h1 className="type-page-title">{mergedProfile.name}</h1>
              </div>

              {(formattedBirthday || mergedProfile.placeOfBirth) && (
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '0.5rem 1.25rem',
                    fontSize: '13px',
                    color: 'var(--text-secondary)',
                    borderBlock: '1px solid var(--border-subtle)',
                    paddingBlock: '0.75rem',
                  }}
                >
                  {formattedBirthday && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}>
                      <Calendar size={14} style={{ color: 'var(--brand-orange)', flexShrink: 0 }} />
                      <span>
                        Born {formattedBirthday}
                        {formattedDeathday ? ` — Died ${formattedDeathday}` : ''}
                      </span>
                    </span>
                  )}
                  {mergedProfile.placeOfBirth && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}>
                      <MapPin size={14} style={{ color: 'var(--brand-orange)', flexShrink: 0 }} />
                      <span>{mergedProfile.placeOfBirth}</span>
                    </span>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxWidth: '48rem' }}>
                <h2 className="cine-section-eyebrow">Biography</h2>
                {visibleBio ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <p className="type-body" style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
                      {visibleBio}
                    </p>
                    {isLongBio && (
                      <button
                        type="button"
                        onClick={() => setBioExpanded((prev) => !prev)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '12px', fontWeight: 500, color: 'var(--brand-orange)', cursor: 'pointer', alignSelf: 'flex-start' }}
                      >
                        <span>{bioExpanded ? 'Show less' : 'Read full biography'}</span>
                        {bioExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    )}
                  </div>
                ) : (
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                    Extended biography will appear automatically once TMDB metadata is synced for this profile. All CINESTHETIC catalog credits are listed below.
                  </p>
                )}
              </div>

              {mergedProfile.source === 'tmdb' && (
                <p className="type-meta" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', fontSize: '11px', color: 'var(--text-muted)' }}>
                  <Sparkles size={12} style={{ color: 'var(--brand-orange)', flexShrink: 0 }} />
                  <span>This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="cine-container cine-detail-body">
        {renderCreditSection('Acting Credits', <Film size={14} />, mergedProfile.actingCredits)}
        {renderCreditSection('Directing Credits', <Clapperboard size={14} />, mergedProfile.directingCredits)}
        {renderCreditSection('Crew Credits', <Briefcase size={14} />, mergedProfile.otherCrewCredits)}
      </div>
    </div>
  );
};
