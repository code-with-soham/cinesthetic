import React, { useState, useEffect, useMemo } from 'react';
import { useBooking } from '../context/BookingContext';
import { PersonCreditItem, PersonProfile } from '../types';
import {
  buildCatalogPersonProfile,
  extractReleaseYear,
  normalizeTitle,
} from '../utils/metadata';
import { metadataClient } from '../services/metadataClient';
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

interface PersonProfileViewProps {
  personId: string;
  personName?: string;
  tmdbPersonId?: number;
  fromMovieId?: string;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDateLabel(dateStr?: string): string | null {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export const PersonProfileView: React.FC<PersonProfileViewProps> = ({
  personId,
  personName,
  tmdbPersonId,
  fromMovieId,
}) => {
  const { movies, setViewState } = useBooking();
  const [liveProfile, setLiveProfile] = useState<PersonProfile | null>(null);
  const [loadingLive, setLoadingLive] = useState(false);
  const [bioExpanded, setBioExpanded] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [failedCreditPosters, setFailedCreditPosters] = useState<Record<string, boolean>>({});

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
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

  // Cross-link TMDB filmography items against movies currently in CINESTHETIC catalog
  const mergedProfile: PersonProfile | null = useMemo(() => {
    const linkCatalog = (credits: PersonCreditItem[]): PersonCreditItem[] =>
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

    const mergeCreditLists = (
      primary: PersonCreditItem[],
      secondary: PersonCreditItem[]
    ): PersonCreditItem[] => {
      const seen = new Set<string>();
      const combined: PersonCreditItem[] = [];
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
        actingCredits: mergeCreditLists(liveProfile.actingCredits, catalogProfile.actingCredits),
        directingCredits: mergeCreditLists(liveProfile.directingCredits, catalogProfile.directingCredits),
        otherCrewCredits: mergeCreditLists(liveProfile.otherCrewCredits, catalogProfile.otherCrewCredits),
      };
    }

    if (liveProfile) {
      return {
        ...liveProfile,
        actingCredits: linkCatalog(liveProfile.actingCredits),
        directingCredits: linkCatalog(liveProfile.directingCredits),
        otherCrewCredits: linkCatalog(liveProfile.otherCrewCredits),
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
      <div className="min-h-screen bg-[var(--bg-primary)] pt-20 sm:pt-24 pb-24">
        <div className="cine-container space-y-6">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-2 type-nav text-[var(--text-secondary)] hover:text-[var(--brand-orange)] transition-colors cursor-pointer min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>{fromMovie ? `Back to ${fromMovie.title}` : 'Back to Catalogue'}</span>
          </button>

          <div className="rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-8 text-center space-y-3">
            <h1 className="type-page-title text-[var(--text-primary)]">Profile Not Found</h1>
            <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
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
      ...mergedProfile.actingCredits,
      ...mergedProfile.directingCredits,
      ...mergedProfile.otherCrewCredits,
    ]
      .filter((c) => c.catalogMovieId)
      .map((c) => c.catalogMovieId)
  ).size;

  const renderCreditSection = (
    title: string,
    icon: React.ReactNode,
    credits: PersonCreditItem[]
  ) => {
    if (credits.length === 0) return null;
    const sectionNumber = nextSection();

    return (
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px] font-medium text-[var(--brand-orange)] tracking-[0.12em] uppercase tabular-nums">
            <span>{sectionNumber}</span>
            <span>/</span>
            <span className="inline-flex items-center gap-1.5">
              {icon}
              {title}
            </span>
          </div>
          <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
            {credits.length} {credits.length === 1 ? 'credit' : 'credits'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {credits.map((credit, idx) => {
            const isPlayableInCatalog = Boolean(credit.catalogMovieId);
            const catalogMatch = credit.catalogMovieId
              ? movies.find((m) => m.id === credit.catalogMovieId)
              : undefined;
            const posterKey = `${credit.title}-${idx}`;
            const posterFailed = Boolean(failedCreditPosters[posterKey]);
            const resolvedSrc = !posterFailed
              ? credit.poster || catalogMatch?.backdrop
              : undefined;
            const CardTag = isPlayableInCatalog ? 'button' : 'div';
            return (
              <CardTag
                key={`${credit.title}-${credit.role}-${idx}`}
                type={isPlayableInCatalog ? 'button' : undefined}
                onClick={
                  isPlayableInCatalog && credit.catalogMovieId
                    ? () => setViewState({ type: 'movie-detail', movieId: credit.catalogMovieId! })
                    : undefined
                }
                className={`text-left p-3 sm:p-3.5 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] flex items-center gap-3.5 min-w-0 transition-colors ${
                  isPlayableInCatalog
                    ? 'hover:border-[var(--brand-orange)]/60 cursor-pointer group'
                    : ''
                }`}
              >
                <div className="w-12 h-[72px] rounded-[8px] overflow-hidden bg-[var(--surface-elevated)] border border-[var(--border-subtle)] shrink-0 flex items-center justify-center">
                  {resolvedSrc ? (
                    <img
                      src={resolvedSrc}
                      alt={credit.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        if (
                          catalogMatch?.backdrop &&
                          e.currentTarget.src !== catalogMatch.backdrop
                        ) {
                          e.currentTarget.src = catalogMatch.backdrop;
                        } else {
                          setFailedCreditPosters((prev) => ({ ...prev, [posterKey]: true }));
                        }
                      }}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Film className="w-4 h-4 text-[var(--text-muted)]" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-medium text-sm text-[var(--text-primary)] group-hover:text-[var(--brand-orange)] transition-colors line-clamp-1">
                      {credit.title}
                    </h3>
                    {credit.releaseYear && (
                      <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums shrink-0">
                        {credit.releaseYear}
                      </span>
                    )}
                  </div>

                  {credit.originalTitle &&
                    normalizeTitle(credit.originalTitle) !== normalizeTitle(credit.title) && (
                      <p className="text-[11px] text-[var(--text-muted)] line-clamp-1">
                        {credit.originalTitle}
                      </p>
                    )}

                  <p className="text-xs text-[var(--text-secondary)] line-clamp-1">
                    {credit.role}
                  </p>

                  {isPlayableInCatalog && (
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-mono uppercase tracking-[0.06em] text-[var(--brand-orange)] pt-0.5">
                      <span>View on CINESTHETIC</span>
                      <ArrowUpRight className="w-3 h-3 shrink-0" />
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

  let sectionCounter = 1;
  const nextSection = () => String(sectionCounter++).padStart(2, '0');

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] pt-16 sm:pt-20 md:pt-24 pb-24 md:pb-20">
      {/* Back navigation */}
      <div className="cine-container mb-4 md:mb-6">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-2 type-nav text-[var(--text-secondary)] hover:text-[var(--brand-orange)] transition-colors cursor-pointer min-h-[40px] pr-2"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>{fromMovie ? `Back to ${fromMovie.title}` : 'Back to Catalogue'}</span>
        </button>
      </div>

      {/* Person Editorial Header */}
      <div className="border-y border-[var(--border-subtle)] bg-[var(--surface-card)]/60 py-6 sm:py-8 md:py-10">
        <div className="cine-container">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Portrait */}
            <div className="md:col-span-4 lg:col-span-3 flex justify-center md:justify-start">
              <div className="w-36 sm:w-44 md:w-full max-w-[240px] aspect-[2/3] rounded-card overflow-hidden bg-[var(--surface-elevated)] border border-[var(--border-strong)] shadow-xl flex items-center justify-center">
                {mergedProfile.avatar && !portraitFailed ? (
                  <img
                    src={mergedProfile.avatar}
                    alt={mergedProfile.name}
                    referrerPolicy="no-referrer"
                    onError={() => setPortraitFailed(true)}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 text-zinc-300">
                    <span className="font-display text-4xl font-semibold tracking-tight text-[var(--brand-orange)]">
                      {getInitials(mergedProfile.name)}
                    </span>
                    <span className="mt-2 text-[10px] font-mono uppercase tracking-[0.12em] text-zinc-500">
                      {mergedProfile.knownForDepartment || 'Artist'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Bio & Metadata */}
            <div className="md:col-span-8 lg:col-span-9 space-y-4 sm:space-y-5 min-w-0">
              <div className="space-y-2 text-center md:text-left">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  {mergedProfile.knownForDepartment && (
                    <span className="px-2.5 py-0.5 rounded-badge bg-[var(--brand-orange)]/15 text-[var(--brand-orange)] border border-[var(--brand-orange)]/30 font-mono text-[11px] font-medium uppercase tracking-[0.06em]">
                      {mergedProfile.knownForDepartment}
                    </span>
                  )}
                  <span className="px-2.5 py-0.5 rounded-badge bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] font-mono text-[11px] tabular-nums">
                    {catalogLinkedCount} {catalogLinkedCount === 1 ? 'title' : 'titles'} on CINESTHETIC
                  </span>
                  {loadingLive && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Loading extended biography...
                    </span>
                  )}
                </div>

                <h1 className="type-page-title text-[var(--text-primary)]">
                  {mergedProfile.name}
                </h1>
              </div>

              {(formattedBirthday || mergedProfile.placeOfBirth) && (
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-5 gap-y-2 text-xs sm:text-[13px] text-[var(--text-secondary)] border-y border-[var(--border-subtle)] py-3">
                  {formattedBirthday && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[var(--brand-orange)] shrink-0" />
                      <span>
                        Born {formattedBirthday}
                        {formattedDeathday ? ` — Died ${formattedDeathday}` : ''}
                      </span>
                    </span>
                  )}
                  {mergedProfile.placeOfBirth && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[var(--brand-orange)] shrink-0" />
                      <span>{mergedProfile.placeOfBirth}</span>
                    </span>
                  )}
                </div>
              )}

              {/* Biography */}
              <div className="space-y-2 max-w-3xl">
                <h2 className="text-[11px] font-mono font-medium uppercase tracking-[0.12em] text-[var(--brand-orange)]">
                  Biography
                </h2>
                {visibleBio ? (
                  <div className="space-y-2">
                    <p className="type-body text-[var(--text-secondary)] whitespace-pre-line">
                      {visibleBio}
                    </p>
                    {isLongBio && (
                      <button
                        type="button"
                        onClick={() => setBioExpanded((prev) => !prev)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--brand-orange)] hover:text-[var(--brand-orange-hover)] cursor-pointer"
                      >
                        <span>{bioExpanded ? 'Show less' : 'Read full biography'}</span>
                        {bioExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                    Extended biography will appear automatically once TMDB metadata is synced for this profile. All CINESTHETIC catalog credits are listed below.
                  </p>
                )}
              </div>

              {mergedProfile.source === 'tmdb' && (
                <p className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
                  <Sparkles className="w-3 h-3 text-[var(--brand-orange)] shrink-0" />
                  <span>This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Filmography Sections */}
      <div className="cine-container pt-8 sm:pt-10 md:pt-12 space-y-10 sm:space-y-12">
        {renderCreditSection(
          'Acting Credits',
          <Film className="w-3.5 h-3.5" />,
          mergedProfile.actingCredits
        )}

        {renderCreditSection(
          'Directing Credits',
          <Clapperboard className="w-3.5 h-3.5" />,
          mergedProfile.directingCredits
        )}

        {renderCreditSection(
          'Crew Credits',
          <Briefcase className="w-3.5 h-3.5" />,
          mergedProfile.otherCrewCredits
        )}
      </div>
    </div>
  );
};
