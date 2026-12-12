import React, { useState, useEffect, useMemo } from 'react';
import { useBooking } from '../../context/BookingContext';
import { useAuth } from '../../context/AuthContext';
import { Movie } from '../../types';
import {
  metadataClient,
  MetadataStatusResponse,
  MetadataApiClientError,
} from '../../services/metadataClient';
import {
  SearchMatchCandidate,
  MovieMatchResult,
  MovieEnrichmentPayload,
  detectMissingMetadata,
  extractReleaseYear,
  formatRuntimeMinutes,
  findDuplicateCatalogMovie,
} from '../../utils/metadata';
import {
  Search,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Film,
  Sparkles,
  Edit3,
  Download,
  ExternalLink,
  X,
  Database,
  Clock,
  ShieldCheck,
  Loader2,
  Link2,
  Trash2,
} from 'lucide-react';

type CatalogFilter = 'all' | 'synced' | 'needs_review' | 'incomplete' | 'failed';

interface ManualEditDraft {
  movieId: string;
  title: string;
  originalTitle: string;
  tagline: string;
  synopsis: string;
  releaseDate: string;
  duration: string;
  certification: string;
  director: string;
  genresText: string;
  languagesText: string;
  poster: string;
  backdrop: string;
  trailerUrl: string;
  imdbUrl: string;
}

export const AdminMetadataPanel: React.FC<{
  onNotify: (type: 'success' | 'error', message: string) => void;
}> = ({ onNotify }) => {
  const {
    movies,
    applyTmdbEnrichment,
    importNewTmdbMovie,
    updateMovieMetadata,
    recordSyncFailure,
    markMovieNeedsReview,
    resetMovieManualOverride,
    setViewState,
  } = useBooking();
  const { isAdmin, ensureAdminSession, openAuthModal } = useAuth();

  const [providerStatus, setProviderStatus] = useState<MetadataStatusResponse | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>('all');

  // Search TMDB Studio state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchYear, setSearchYear] = useState('');
  const [searchLanguage, setSearchLanguage] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchMatchCandidate[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  // Preview Modal before importing/linking
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewPayload, setPreviewPayload] = useState<MovieEnrichmentPayload | null>(null);
  const [previewTargetMovieId, setPreviewTargetMovieId] = useState<string>('');

  // Ambiguous Match Confirmation Modal
  const [matchReviewState, setMatchReviewState] = useState<{
    movie: Movie;
    result: MovieMatchResult;
  } | null>(null);

  // Manual Edit Modal
  const [editDraft, setEditDraft] = useState<ManualEditDraft | null>(null);

  // Sync Progress States
  const [syncingMovieId, setSyncingMovieId] = useState<string | null>(null);
  const [bulkSyncState, setBulkSyncState] = useState<{
    running: boolean;
    processed: number;
    total: number;
    succeeded: number;
    needsReview: number;
    failed: number;
    currentTitle?: string;
  } | null>(null);

  const loadStatus = async () => {
    setStatusLoading(true);
    try {
      const status = await metadataClient.getStatus();
      setProviderStatus(status);
    } catch {
      setProviderStatus(null);
    } finally {
      setStatusLoading(false);
    }
  };

  useEffect(() => {
    void loadStatus();
  }, []);

  // Derived catalog metrics
  const catalogStats = useMemo(() => {
    let synced = 0;
    let needsReview = 0;
    let failed = 0;
    let incomplete = 0;
    for (const m of movies) {
      const status = m.metadataSync?.status;
      if (status === 'synced') synced += 1;
      if (status === 'needs_review') needsReview += 1;
      if (status === 'failed') failed += 1;
      if (detectMissingMetadata(m).length > 0) incomplete += 1;
    }
    return { total: movies.length, synced, needsReview, failed, incomplete };
  }, [movies]);

  const filteredMovies = useMemo(() => {
    return movies.filter((m) => {
      if (catalogFilter === 'synced') return m.metadataSync?.status === 'synced';
      if (catalogFilter === 'needs_review') return m.metadataSync?.status === 'needs_review';
      if (catalogFilter === 'failed') return m.metadataSync?.status === 'failed';
      if (catalogFilter === 'incomplete') return detectMissingMetadata(m).length > 0;
      return true;
    });
  }, [movies, catalogFilter]);

  const handleSearchTmdb = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    setSearchError(null);
    setHasSearched(true);

    try {
      const token = await ensureAdminSession();
      const res = await metadataClient.searchMovies(
        {
          query: searchQuery.trim(),
          year: searchYear.trim() || undefined,
          language: searchLanguage.trim() || undefined,
          page: 1,
        },
        token
      );
      setSearchResults(res.results);
      void loadStatus();
    } catch (err) {
      const msg =
        err instanceof MetadataApiClientError
          ? err.message
          : 'Unable to search TMDB right now.';
      setSearchError(msg);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleOpenPreview = async (tmdbId: number, targetMovieId: string = '') => {
    setPreviewLoading(true);
    setPreviewTargetMovieId(targetMovieId);
    try {
      const res = await metadataClient.getMovieDetails(tmdbId, { castLimit: 30 });
      setPreviewPayload(res.movie);
      void loadStatus();
    } catch (err) {
      const msg =
        err instanceof MetadataApiClientError ? err.message : 'Unable to fetch TMDB movie preview.';
      onNotify('error', msg);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleConfirmImportOrLink = () => {
    if (!previewPayload) return;

    if (previewTargetMovieId) {
      applyTmdbEnrichment(previewTargetMovieId, previewPayload, 100);
      const target = movies.find((m) => m.id === previewTargetMovieId);
      onNotify('success', `Enriched "${target?.title || previewPayload.title}" with verified TMDB metadata.`);
      setPreviewPayload(null);
      setPreviewTargetMovieId('');
      return;
    }

    const duplicate = findDuplicateCatalogMovie(movies, {
      tmdbId: previewPayload.tmdbId,
      imdbId: previewPayload.imdbId,
      title: previewPayload.title || '',
      releaseDate: previewPayload.releaseDate,
      releaseYear: previewPayload.releaseYear,
    });

    if (duplicate) {
      applyTmdbEnrichment(duplicate.id, previewPayload, 100);
      onNotify(
        'success',
        `"${duplicate.title}" already exists in the catalog — enriched existing record without creating a duplicate.`
      );
    } else {
      const result = importNewTmdbMovie(previewPayload);
      if (result.created && result.movie) {
        onNotify('success', `Imported "${result.movie.title}" from TMDB into the CINESTHETIC catalog.`);
      } else {
        onNotify('error', result.reason || 'Movie already exists in catalog.');
      }
    }
    setPreviewPayload(null);
  };

  const enrichSingleMovie = async (
    movie: Movie,
    options?: { silentModal?: boolean }
  ): Promise<'synced' | 'needs_review' | 'failed'> => {
    setSyncingMovieId(movie.id);
    try {
      const token = await ensureAdminSession();

      // If movie already has a verified tmdbId, refresh directly
      if (movie.tmdbId) {
        const details = await metadataClient.getMovieDetails(movie.tmdbId, { castLimit: 40 });
        applyTmdbEnrichment(movie.id, details.movie, movie.metadataSync?.matchConfidence ?? 100);
        if (!options?.silentModal) {
          onNotify('success', `Refreshed TMDB metadata for "${movie.title}".`);
        }
        void loadStatus();
        return 'synced';
      }

      // Intelligent multi-signal matching
      const matchResult = await metadataClient.matchMovie(
        {
          title: movie.title,
          originalTitle: movie.originalTitle,
          releaseDate: movie.releaseDate,
          releaseYear: movie.releaseYear || extractReleaseYear(movie.releaseDate),
          originalLanguage: movie.originalLanguage,
          language: movie.language,
          imdbId: movie.imdbId,
          imdbUrl: movie.imdbUrl,
        },
        token
      );

      if (matchResult.status === 'auto_matched' && matchResult.bestMatch) {
        const details = await metadataClient.getMovieDetails(matchResult.bestMatch.candidate.tmdbId, {
          castLimit: 40,
        });
        applyTmdbEnrichment(movie.id, details.movie, matchResult.bestMatch.score);
        if (!options?.silentModal) {
          onNotify(
            'success',
            `Matched & enriched "${movie.title}" (TMDB #${matchResult.bestMatch.candidate.tmdbId}, ${matchResult.bestMatch.score}% confidence).`
          );
        }
        void loadStatus();
        return 'synced';
      }

      if (matchResult.status === 'needs_confirmation' && matchResult.candidates.length > 0) {
        markMovieNeedsReview(
          movie.id,
          'Ambiguous TMDB match — manual confirmation required before applying.'
        );
        if (!options?.silentModal) {
          setMatchReviewState({ movie, result: matchResult });
        }
        return 'needs_review';
      }

      const noMatchError = 'No reliable TMDB match found using title, release year, and language.';
      recordSyncFailure(movie.id, noMatchError);
      if (!options?.silentModal) {
        onNotify('error', `${movie.title}: ${noMatchError}`);
      }
      return 'failed';
    } catch (err) {
      const msg =
        err instanceof MetadataApiClientError ? err.message : 'TMDB synchronization failed.';
      recordSyncFailure(movie.id, msg);
      if (!options?.silentModal) {
        onNotify('error', `${movie.title}: ${msg}`);
      }
      return 'failed';
    } finally {
      setSyncingMovieId(null);
    }
  };

  const handleBulkEnrichAll = async () => {
    if (bulkSyncState?.running) return;
    const total = movies.length;
    let processed = 0;
    let succeeded = 0;
    let needsReview = 0;
    let failed = 0;

    setBulkSyncState({
      running: true,
      processed: 0,
      total,
      succeeded: 0,
      needsReview: 0,
      failed: 0,
    });

    for (const movie of movies) {
      setBulkSyncState({
        running: true,
        processed,
        total,
        succeeded,
        needsReview,
        failed,
        currentTitle: movie.title,
      });

      const outcome = await enrichSingleMovie(movie, { silentModal: true });
      processed += 1;
      if (outcome === 'synced') succeeded += 1;
      else if (outcome === 'needs_review') needsReview += 1;
      else failed += 1;

      setBulkSyncState({
        running: true,
        processed,
        total,
        succeeded,
        needsReview,
        failed,
        currentTitle: movie.title,
      });

      // Stop early if provider credentials are not configured on server
      if (outcome === 'failed' && providerStatus && !providerStatus.configured) {
        break;
      }
    }

    setBulkSyncState((prev) => (prev ? { ...prev, running: false, currentTitle: undefined } : null));
    void loadStatus();
    if (succeeded > 0) {
      onNotify(
        'success',
        `Bulk sync finished: ${succeeded} enriched, ${needsReview} awaiting confirmation, ${failed} failed.`
      );
    } else if (providerStatus && !providerStatus.configured) {
      onNotify(
        'error',
        'TMDB server credentials are not configured yet. Add TMDB_ACCESS_TOKEN or TMDB_API_KEY in Secrets.'
      );
    } else {
      onNotify(
        'error',
        `Bulk sync completed with ${needsReview} needing review and ${failed} failed.`
      );
    }
  };

  const handleClearServerCache = async () => {
    try {
      const token = await ensureAdminSession();
      const res = await metadataClient.clearServerCache(token);
      onNotify('success', `Cleared ${res.cleared} cached TMDB response(s) on server.`);
      void loadStatus();
    } catch (err) {
      const msg = err instanceof MetadataApiClientError ? err.message : 'Unable to clear cache.';
      onNotify('error', msg);
    }
  };

  const openManualEditor = (movie: Movie) => {
    setEditDraft({
      movieId: movie.id,
      title: movie.title,
      originalTitle: movie.originalTitle || '',
      tagline: movie.tagline || '',
      synopsis: movie.synopsis || '',
      releaseDate: movie.releaseDate || '',
      duration: movie.duration || '',
      certification: movie.certification || '',
      director: movie.director || '',
      genresText: movie.genre.join(', '),
      languagesText: movie.language.join(', '),
      poster: movie.poster || '',
      backdrop: movie.backdrop || '',
      trailerUrl: movie.trailerUrl || '',
      imdbUrl: movie.imdbUrl || '',
    });
  };

  const handleSaveManualEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDraft) return;
    const original = movies.find((m) => m.id === editDraft.movieId);
    if (!original) return;

    const changedFields: string[] = [];
    const nextGenres = editDraft.genresText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const nextLanguages = editDraft.languagesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editDraft.title.trim() !== original.title) changedFields.push('title');
    if (editDraft.originalTitle.trim() !== (original.originalTitle || '')) changedFields.push('originalTitle');
    if (editDraft.tagline.trim() !== (original.tagline || '')) changedFields.push('tagline');
    if (editDraft.synopsis.trim() !== original.synopsis) changedFields.push('synopsis');
    if (editDraft.releaseDate.trim() !== original.releaseDate) changedFields.push('releaseDate');
    if (editDraft.duration.trim() !== original.duration) changedFields.push('duration');
    if (editDraft.certification.trim() !== original.certification) changedFields.push('certification');
    if (editDraft.director.trim() !== original.director) changedFields.push('director');
    if (nextGenres.join('|') !== original.genre.join('|')) changedFields.push('genre');
    if (nextLanguages.join('|') !== original.language.join('|')) changedFields.push('language');
    if (editDraft.poster.trim() !== original.poster) changedFields.push('poster');
    if (editDraft.backdrop.trim() !== original.backdrop) changedFields.push('backdrop');
    if (editDraft.trailerUrl.trim() !== (original.trailerUrl || '')) changedFields.push('trailerUrl');

    updateMovieMetadata(
      editDraft.movieId,
      {
        title: editDraft.title.trim() || original.title,
        originalTitle: editDraft.originalTitle.trim() || undefined,
        tagline: editDraft.tagline.trim() || undefined,
        synopsis: editDraft.synopsis.trim() || original.synopsis,
        releaseDate: editDraft.releaseDate.trim() || original.releaseDate,
        releaseYear: extractReleaseYear(editDraft.releaseDate.trim()) || original.releaseYear,
        duration: editDraft.duration.trim() || original.duration,
        certification: editDraft.certification.trim() || original.certification,
        director: editDraft.director.trim() || original.director,
        genre: nextGenres.length > 0 ? nextGenres : original.genre,
        language: nextLanguages.length > 0 ? nextLanguages : original.language,
        poster: editDraft.poster.trim(),
        backdrop: editDraft.backdrop.trim(),
        trailerUrl: editDraft.trailerUrl.trim() || undefined,
        imdbUrl: editDraft.imdbUrl.trim() || undefined,
      },
      { markManualOverrideFields: changedFields }
    );

    onNotify(
      'success',
      `Saved manual edits for "${editDraft.title.trim()}" (${changedFields.length} field override(s) protected from future syncs).`
    );
    setEditDraft(null);
  };

  return (
    <div className="space-y-6">
      {/* Provider Connection & Commercial Licensing Status Banner */}
      <div className="rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-[0.1em] text-[var(--brand-orange)] font-medium">
                TMDB Metadata Sync Engine
              </span>
              {statusLoading ? (
                <span className="px-2 py-0.5 rounded-badge bg-[var(--surface-elevated)] text-[var(--text-muted)] font-mono text-[10px]">
                  Checking server...
                </span>
              ) : providerStatus?.configured ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-badge bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] uppercase tracking-[0.06em]">
                  <CheckCircle2 className="w-3 h-3" /> Connected ({providerStatus.authMode})
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-badge bg-amber-500/15 border border-amber-500/30 text-amber-400 font-mono text-[10px] uppercase tracking-[0.06em]">
                  <AlertTriangle className="w-3 h-3" /> Credentials Required
                </span>
              )}
            </div>

            <h2 className="font-display font-medium text-lg sm:text-xl tracking-[-0.015em] text-[var(--text-primary)]">
              Movie Metadata Synchronization &amp; TMDB Import
            </h2>
            <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] max-w-3xl leading-relaxed">
              {providerStatus?.configured
                ? 'Server-side TMDB proxy is active. Credentials remain strictly on the server with short-term TTL caching, rate-limit protection, and manual-override preservation.'
                : 'Add TMDB_ACCESS_TOKEN or TMDB_API_KEY in Settings -> Secrets to enable live TMDB search, matching, and automatic enrichment. Manual editing and catalog health auditing remain available.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleBulkEnrichAll}
              disabled={bulkSyncState?.running}
              className="px-4 py-2.5 min-h-[42px] rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-xs inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {bulkSyncState?.running ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{bulkSyncState?.running ? 'Enriching...' : 'Bulk Enrich All Movies'}</span>
            </button>

            <button
              type="button"
              onClick={handleClearServerCache}
              className="px-3.5 py-2.5 min-h-[42px] rounded-button bg-[var(--surface-elevated)] hover:bg-[var(--bg-primary)] border border-[var(--border-subtle)] type-button text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Cache ({providerStatus?.cacheEntries ?? 0})</span>
            </button>
          </div>
        </div>

        {/* Bulk Progress Bar */}
        {bulkSyncState && (
          <div className="p-3.5 rounded-button bg-[var(--surface-elevated)] border border-[var(--border-subtle)] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
              <span className="text-[var(--text-primary)]">
                {bulkSyncState.running
                  ? `Syncing ${bulkSyncState.currentTitle || ''} (${bulkSyncState.processed}/${bulkSyncState.total})`
                  : `Last bulk sync: ${bulkSyncState.processed}/${bulkSyncState.total} processed`}
              </span>
              <span className="text-[var(--text-muted)]">
                {bulkSyncState.succeeded} synced · {bulkSyncState.needsReview} review · {bulkSyncState.failed} failed
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--bg-primary)] overflow-hidden">
              <div
                className="h-full bg-[var(--brand-orange)] transition-all duration-300"
                style={{
                  width: `${bulkSyncState.total > 0 ? Math.round((bulkSyncState.processed / bulkSyncState.total) * 100) : 0}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Attribution & Licensing Bar */}
        <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--brand-orange)] shrink-0" />
            <span>
              {providerStatus?.attributionText ||
                'This product uses the TMDB API but is not endorsed or certified by TMDB.'}
            </span>
          </span>
          <span className="font-mono tabular-nums">
            Cache TTL: {providerStatus?.cacheTtlMinutes.search ?? 15}m search / {providerStatus?.cacheTtlMinutes.details ?? 60}m details
          </span>
        </div>

        {!isAdmin && (
          <div className="p-3.5 rounded-tab bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-amber-200 leading-relaxed">
              Sign in with an Admin account to authorize live server TMDB search, sync, and cache management operations.
            </p>
            <button
              type="button"
              onClick={() => openAuthModal('admin')}
              className="px-4 py-2 min-h-[38px] rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-xs shrink-0 cursor-pointer"
            >
              Sign in as Admin
            </button>
          </div>
        )}
      </div>

      {/* TMDB Search & Import Studio */}
      <div className="rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h3 className="font-display font-medium text-base sm:text-lg tracking-[-0.015em] text-[var(--text-primary)] flex items-center gap-2">
            <Search className="w-4 h-4 text-[var(--brand-orange)]" />
            <span>Search &amp; Import from TMDB</span>
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Search international, Indian, or regional Bengali cinema by title, release year, and language. Preview retrieved metadata before importing.
          </p>
        </div>

        <form onSubmit={handleSearchTmdb} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-6">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Movie title (e.g. Pather Panchali, RRR, Dune: Part Two)..."
              aria-label="TMDB movie search query"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] focus:border-[var(--brand-orange)] focus:outline-none text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)]"
            />
          </div>
          <div className="sm:col-span-2">
            <input
              type="number"
              min={1888}
              max={2100}
              value={searchYear}
              onChange={(e) => setSearchYear(e.target.value)}
              placeholder="Year"
              aria-label="Optional release year"
              className="w-full min-h-[42px] px-3 py-2 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] focus:border-[var(--brand-orange)] focus:outline-none text-sm font-mono tabular-nums text-[var(--text-primary)] placeholder-[var(--text-muted)]"
            />
          </div>
          <div className="sm:col-span-2">
            <select
              value={searchLanguage}
              onChange={(e) => setSearchLanguage(e.target.value)}
              aria-label="Optional search language"
              className="w-full min-h-[42px] px-3 py-2 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] focus:border-[var(--brand-orange)] focus:outline-none text-xs text-[var(--text-primary)]"
            >
              <option value="">All Languages</option>
              <option value="en-US">English (en-US)</option>
              <option value="hi-IN">Hindi (hi-IN)</option>
              <option value="bn-IN">Bengali (bn-IN)</option>
              <option value="ko-KR">Korean (ko-KR)</option>
              <option value="ta-IN">Tamil (ta-IN)</option>
              <option value="te-IN">Telugu (te-IN)</option>
              <option value="ml-IN">Malayalam (ml-IN)</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={searching || !searchQuery.trim()}
              className="w-full min-h-[42px] px-4 py-2 rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              <span>Search</span>
            </button>
          </div>
        </form>

        {searchError && (
          <div
            role="alert"
            className="p-3.5 rounded-button bg-red-500/10 border border-red-500/25 flex items-start gap-2.5 text-xs text-red-400"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{searchError}</span>
          </div>
        )}

        {hasSearched && !searching && !searchError && searchResults.length === 0 && (
          <p className="text-xs text-[var(--text-muted)] py-2">
            No TMDB results matched "{searchQuery}". Try broadening the release year or language filter.
          </p>
        )}

        {searchResults.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {searchResults.slice(0, 8).map((item) => {
              const existingDup = findDuplicateCatalogMovie(movies, {
                tmdbId: item.tmdbId,
                title: item.title,
                releaseDate: item.releaseDate,
                releaseYear: item.releaseYear,
              });
              return (
                <div
                  key={item.tmdbId}
                  className="p-3 rounded-tab bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-start gap-3 min-w-0"
                >
                  {item.poster ? (
                    <img
                      src={item.poster}
                      alt={item.title}
                      className="w-12 h-18 object-cover rounded-badge shrink-0 bg-zinc-900"
                    />
                  ) : (
                    <div className="w-12 h-18 rounded-badge bg-[var(--bg-primary)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                      <Film className="w-4 h-4 text-[var(--text-muted)]" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-display font-medium text-sm text-[var(--text-primary)] truncate">
                        {item.title}
                      </h4>
                      <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums shrink-0">
                        #{item.tmdbId}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                      {item.releaseYear || 'Year N/A'} · {(item.originalLanguage || 'N/A').toUpperCase()}
                      {item.voteAverage && item.voteAverage > 0 ? ` · TMDB ${item.voteAverage.toFixed(1)}` : ''}
                    </p>
                    {item.overview && (
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                        {item.overview}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleOpenPreview(item.tmdbId, existingDup?.id || '')}
                        disabled={previewLoading}
                        className="px-3 py-1.5 min-h-[34px] rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>{existingDup ? 'Preview & Enrich Existing' : 'Preview & Import'}</span>
                      </button>
                      {existingDup && (
                        <span className="text-[10px] font-mono text-emerald-400">
                          In catalog: {existingDup.id}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Existing Movie Catalog Metadata Health & Sync List */}
      <div className="rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-medium text-base sm:text-lg tracking-[-0.015em] text-[var(--text-primary)]">
              Catalog Metadata &amp; Sync Status ({movies.length})
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Existing movie IDs, booking relationships, and manual edits are always preserved.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter catalog metadata status">
            {(
              [
                { id: 'all', label: `All (${catalogStats.total})` },
                { id: 'synced', label: `Synced (${catalogStats.synced})` },
                { id: 'incomplete', label: `Incomplete (${catalogStats.incomplete})` },
                { id: 'needs_review', label: `Needs Review (${catalogStats.needsReview})` },
                { id: 'failed', label: `Failed (${catalogStats.failed})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCatalogFilter(tab.id)}
                aria-pressed={catalogFilter === tab.id}
                className={`px-2.5 py-1.5 min-h-[34px] rounded-button text-xs font-medium transition-colors cursor-pointer ${
                  catalogFilter === tab.id
                    ? 'bg-[var(--brand-orange)] text-black'
                    : 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredMovies.map((movie) => {
            const missing = detectMissingMetadata(movie);
            const sync = movie.metadataSync;
            const isSyncing = syncingMovieId === movie.id;
            const releaseYear = movie.releaseYear || extractReleaseYear(movie.releaseDate);

            return (
              <div
                key={movie.id}
                className="p-4 rounded-tab bg-[var(--surface-elevated)]/70 border border-[var(--border-subtle)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  {movie.poster ? (
                    <img
                      src={movie.poster}
                      alt={movie.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        if (movie.backdrop && e.currentTarget.src !== movie.backdrop) {
                          e.currentTarget.src = movie.backdrop;
                        }
                      }}
                      className="w-12 h-18 object-cover rounded-badge shrink-0 bg-zinc-900"
                    />
                  ) : (
                    <div className="w-12 h-18 rounded-badge bg-[var(--bg-primary)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                      <Film className="w-4 h-4 text-[var(--text-muted)]" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setViewState({ type: 'movie-detail', movieId: movie.id })}
                        className="font-display font-medium text-sm sm:text-[15px] text-[var(--text-primary)] hover:text-[var(--brand-orange)] transition-colors text-left cursor-pointer"
                      >
                        {movie.title}
                      </button>
                      {releaseYear && (
                        <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                          ({releaseYear})
                        </span>
                      )}

                      {/* Sync Status Pill */}
                      {sync?.status === 'synced' ? (
                        <span className="px-2 py-0.5 rounded-badge bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] uppercase">
                          Synced
                        </span>
                      ) : sync?.status === 'needs_review' ? (
                        <span className="px-2 py-0.5 rounded-badge bg-amber-500/15 border border-amber-500/30 text-amber-400 font-mono text-[10px] uppercase">
                          Confirm Match
                        </span>
                      ) : sync?.status === 'failed' ? (
                        <span className="px-2 py-0.5 rounded-badge bg-red-500/15 border border-red-500/30 text-red-400 font-mono text-[10px] uppercase">
                          Failed
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-badge bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-muted)] font-mono text-[10px] uppercase">
                          Pending TMDB Sync
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                      <span>ID: {movie.id}</span>
                      <span>TMDB: {movie.tmdbId ? `#${movie.tmdbId}` : 'Unlinked'}</span>
                      <span>Cast: {movie.cast.length}</span>
                      <span>Crew: {movie.crew?.length || 0}</span>
                      {sync?.lastSyncedAt && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(sync.lastSyncedAt).toLocaleString()}
                        </span>
                      )}
                    </div>

                    {/* Missing Fields Audit */}
                    {missing.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-[10.5px] font-mono text-[var(--text-muted)]">Missing:</span>
                        {missing.slice(0, 6).map((field) => (
                          <span
                            key={field}
                            className="px-1.5 py-0.5 rounded-badge bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[10px] font-mono text-[var(--text-secondary)]"
                          >
                            {field}
                          </span>
                        ))}
                        {missing.length > 6 && (
                          <span className="text-[10px] font-mono text-[var(--text-muted)]">
                            +{missing.length - 6} more
                          </span>
                        )}
                      </div>
                    )}

                    {/* Manual Overrides Notice */}
                    {sync?.manualOverrides && sync.manualOverrides.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-[10.5px] font-mono text-[var(--brand-orange)]">
                          Protected manual edits:
                        </span>
                        {sync.manualOverrides.map((field) => (
                          <button
                            key={field}
                            type="button"
                            onClick={() => {
                              resetMovieManualOverride(movie.id, field);
                              onNotify('success', `Cleared manual lock on "${field}" for ${movie.title}.`);
                            }}
                            title="Click to unlock field for future TMDB syncs"
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-badge bg-[var(--brand-orange)]/15 text-[var(--brand-orange)] text-[10px] font-mono cursor-pointer hover:bg-[var(--brand-orange)]/25"
                          >
                            <span>{field}</span>
                            <X className="w-2.5 h-2.5" />
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Error Detail */}
                    {sync?.error && (
                      <p className="text-xs text-red-400 flex items-center gap-1.5 pt-0.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{sync.error}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Row Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void enrichSingleMovie(movie)}
                    disabled={isSyncing || bulkSyncState?.running}
                    className="px-3.5 py-2 min-h-[38px] rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isSyncing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    <span>{movie.tmdbId ? 'Refresh TMDB' : 'Match & Enrich'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openManualEditor(movie)}
                    className="px-3.5 py-2 min-h-[38px] rounded-button bg-[var(--surface-card)] hover:bg-[var(--bg-primary)] border border-[var(--border-subtle)] type-button text-xs text-[var(--text-primary)] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[var(--brand-orange)]" />
                    <span>Manual Edit</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MODAL 1: Preview Retrieved TMDB Metadata Before Import / Link */}
      {previewPayload && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Preview TMDB Movie Metadata"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md"
          onClick={() => setPreviewPayload(null)}
        >
          <div
            className="w-full max-w-2xl rounded-t-modal sm:rounded-modal bg-[var(--surface-card)] border border-[var(--border-strong)] p-5 sm:p-6 max-h-[90vh] overflow-y-auto space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--brand-orange)]">
                  TMDB Preview · #{previewPayload.tmdbId}
                </span>
                <h3 className="font-display font-semibold text-xl text-[var(--text-primary)]">
                  {previewPayload.title} {previewPayload.releaseYear ? `(${previewPayload.releaseYear})` : ''}
                </h3>
                {previewPayload.originalTitle && previewPayload.originalTitle !== previewPayload.title && (
                  <p className="text-xs text-[var(--text-muted)]">Original: {previewPayload.originalTitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewPayload(null)}
                aria-label="Close preview"
                className="w-9 h-9 rounded-circle bg-[var(--surface-elevated)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              {previewPayload.poster && (
                <img
                  src={previewPayload.poster}
                  alt={previewPayload.title}
                  className="w-28 aspect-[2/3] object-cover rounded-button shrink-0"
                />
              )}
              <div className="space-y-2 text-xs text-[var(--text-secondary)] min-w-0 flex-1">
                {previewPayload.tagline && (
                  <p className="font-serif-editorial italic text-[var(--text-primary)]">“{previewPayload.tagline}”</p>
                )}
                <p className="leading-relaxed">{previewPayload.overview || 'No overview provided by TMDB.'}</p>
                <div className="flex flex-wrap gap-2 pt-1 font-mono text-[11px] text-[var(--text-muted)]">
                  {previewPayload.runtimeMinutes && <span>{formatRuntimeMinutes(previewPayload.runtimeMinutes)}</span>}
                  {previewPayload.certification && <span>· {previewPayload.certification}</span>}
                  {previewPayload.director && <span>· Dir: {previewPayload.director}</span>}
                  {previewPayload.tmdbRating && (
                    <span className="text-[var(--brand-orange)]">
                      · TMDB {previewPayload.tmdbRating.score}/10 ({previewPayload.tmdbRating.voteCount} votes)
                    </span>
                  )}
                </div>
                <p className="text-[11px] font-mono text-[var(--text-muted)]">
                  Cast: {previewPayload.cast?.length || 0} · Crew: {previewPayload.crew?.length || 0} · Videos:{' '}
                  {previewPayload.videos?.length || 0}
                </p>
              </div>
            </div>

            {/* Option to link to an existing catalog movie instead of creating new */}
            <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
              <label className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-[var(--brand-orange)]" />
                Destination in CINESTHETIC Catalog
              </label>
              <select
                value={previewTargetMovieId}
                onChange={(e) => setPreviewTargetMovieId(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
              >
                <option value="">Import as New Movie (auto-deduplicated)</option>
                {movies.map((m) => (
                  <option key={m.id} value={m.id}>
                    Enrich existing: {m.title} ({m.id})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPreviewPayload(null)}
                className="px-4 py-2.5 min-h-[42px] rounded-button text-xs text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmImportOrLink}
                className="px-5 py-2.5 min-h-[42px] rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-xs cursor-pointer"
              >
                {previewTargetMovieId ? 'Confirm & Enrich Movie' : 'Confirm & Import Movie'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Ambiguous Match Confirmation */}
      {matchReviewState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm TMDB Movie Match"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md"
          onClick={() => setMatchReviewState(null)}
        >
          <div
            className="w-full max-w-2xl rounded-t-modal sm:rounded-modal bg-[var(--surface-card)] border border-[var(--border-strong)] p-5 sm:p-6 max-h-[90vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-amber-400">
                  Manual Match Confirmation Required
                </span>
                <h3 className="font-display font-semibold text-lg text-[var(--text-primary)]">
                  Select the exact TMDB match for “{matchReviewState.movie.title}”
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Local record: {matchReviewState.movie.releaseDate} · {matchReviewState.movie.language.join(', ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMatchReviewState(null)}
                aria-label="Close match confirmation"
                className="w-9 h-9 rounded-circle bg-[var(--surface-elevated)] flex items-center justify-center text-[var(--text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {matchReviewState.result.candidates.slice(0, 6).map(({ candidate, score, reasons }) => (
                <div
                  key={candidate.tmdbId}
                  className="p-3.5 rounded-tab bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {candidate.poster && (
                      <img
                        src={candidate.poster}
                        alt={candidate.title}
                        className="w-11 h-16 object-cover rounded-badge shrink-0"
                      />
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm text-[var(--text-primary)]">
                          {candidate.title}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-badge bg-[var(--brand-orange)]/15 text-[var(--brand-orange)] font-mono text-[10px]">
                          {score}% match
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-[var(--text-muted)]">
                        {candidate.releaseDate || 'Unknown Date'} · {(candidate.originalLanguage || '?').toUpperCase()} · TMDB #{candidate.tmdbId}
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)]">{reasons.join(' · ')}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = matchReviewState.movie.id;
                      setMatchReviewState(null);
                      void handleOpenPreview(candidate.tmdbId, targetId);
                    }}
                    className="px-3 py-2 min-h-[38px] rounded-button bg-[var(--brand-orange)] text-black type-button text-xs shrink-0 cursor-pointer"
                  >
                    Preview &amp; Confirm
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setMatchReviewState(null)}
                className="px-4 py-2 min-h-[40px] rounded-button text-xs text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] cursor-pointer"
              >
                Reject All Matches
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Manual Metadata Editor (Preserves Overrides During Future Syncs) */}
      {editDraft && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Movie Metadata"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md"
          onClick={() => setEditDraft(null)}
        >
          <div
            className="w-full max-w-2xl rounded-t-modal sm:rounded-modal bg-[var(--surface-card)] border border-[var(--border-strong)] p-5 sm:p-6 max-h-[92vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--brand-orange)]">
                  Manual Correction · Preserved Across Syncs
                </span>
                <h3 className="font-display font-semibold text-lg text-[var(--text-primary)]">
                  Edit Metadata: {editDraft.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditDraft(null)}
                aria-label="Close editor"
                className="w-9 h-9 rounded-circle bg-[var(--surface-elevated)] flex items-center justify-center text-[var(--text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveManualEdit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">Display Title</label>
                  <input
                    type="text"
                    required
                    value={editDraft.title}
                    onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                    className="w-full min-h-[40px] px-3 py-2 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">Original Title</label>
                  <input
                    type="text"
                    value={editDraft.originalTitle}
                    onChange={(e) => setEditDraft({ ...editDraft, originalTitle: e.target.value })}
                    className="w-full min-h-[40px] px-3 py-2 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">Release Date</label>
                  <input
                    type="text"
                    value={editDraft.releaseDate}
                    onChange={(e) => setEditDraft({ ...editDraft, releaseDate: e.target.value })}
                    placeholder="YYYY-MM-DD"
                    className="w-full min-h-[40px] px-3 py-2 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-primary)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">Runtime</label>
                  <input
                    type="text"
                    value={editDraft.duration}
                    onChange={(e) => setEditDraft({ ...editDraft, duration: e.target.value })}
                    placeholder="2h 46m"
                    className="w-full min-h-[40px] px-3 py-2 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-primary)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">Certification</label>
                  <input
                    type="text"
                    value={editDraft.certification}
                    onChange={(e) => setEditDraft({ ...editDraft, certification: e.target.value })}
                    className="w-full min-h-[40px] px-3 py-2 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-[var(--text-secondary)]">Tagline</label>
                <input
                  type="text"
                  value={editDraft.tagline}
                  onChange={(e) => setEditDraft({ ...editDraft, tagline: e.target.value })}
                  className="w-full min-h-[40px] px-3 py-2 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-[var(--text-secondary)]">Synopsis</label>
                <textarea
                  rows={3}
                  value={editDraft.synopsis}
                  onChange={(e) => setEditDraft({ ...editDraft, synopsis: e.target.value })}
                  className="w-full px-3 py-2 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">Director</label>
                  <input
                    type="text"
                    value={editDraft.director}
                    onChange={(e) => setEditDraft({ ...editDraft, director: e.target.value })}
                    className="w-full min-h-[40px] px-3 py-2 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">Genres (comma-separated)</label>
                  <input
                    type="text"
                    value={editDraft.genresText}
                    onChange={(e) => setEditDraft({ ...editDraft, genresText: e.target.value })}
                    className="w-full min-h-[40px] px-3 py-2 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">Languages (comma-separated)</label>
                  <input
                    type="text"
                    value={editDraft.languagesText}
                    onChange={(e) => setEditDraft({ ...editDraft, languagesText: e.target.value })}
                    className="w-full min-h-[40px] px-3 py-2 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">Poster URL</label>
                  <input
                    type="url"
                    value={editDraft.poster}
                    onChange={(e) => setEditDraft({ ...editDraft, poster: e.target.value })}
                    className="w-full min-h-[40px] px-3 py-2 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">Backdrop URL</label>
                  <input
                    type="url"
                    value={editDraft.backdrop}
                    onChange={(e) => setEditDraft({ ...editDraft, backdrop: e.target.value })}
                    className="w-full min-h-[40px] px-3 py-2 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setEditDraft(null)}
                  className="px-4 py-2.5 min-h-[42px] rounded-button text-xs text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[42px] rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-xs cursor-pointer"
                >
                  Save &amp; Protect Overrides
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
