import { useState, useEffect, useMemo } from 'react';
import { useBooking } from '../../context/BookingContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { metadataClient, MetadataApiClientError } from '../../services/metadataClient.js';
import {
  detectMissingMetadata,
  extractReleaseYear,
  formatRuntimeMinutes,
  findDuplicateCatalogMovie,
} from '../../utils/metadata.js';
import {
  Search,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Film,
  Edit3,
  Download,
  X,
  Clock,
  ShieldCheck,
  Loader2,
  Link2,
  Trash2,
} from 'lucide-react';

export const AdminMetadataPanel = ({ onNotify }) => {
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

  const [providerStatus, setProviderStatus] = useState(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [catalogFilter, setCatalogFilter] = useState('all');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchYear, setSearchYear] = useState('');
  const [searchLanguage, setSearchLanguage] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searchError, setSearchError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);

  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewPayload, setPreviewPayload] = useState(null);
  const [previewTargetMovieId, setPreviewTargetMovieId] = useState('');

  const [matchReviewState, setMatchReviewState] = useState(null);
  const [editDraft, setEditDraft] = useState(null);

  const [syncingMovieId, setSyncingMovieId] = useState(null);
  const [bulkSyncState, setBulkSyncState] = useState(null);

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

  const handleSearchTmdb = async (e) => {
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
      setSearchResults(res.results || []);
      void loadStatus();
    } catch (err) {
      const msg =
        err instanceof MetadataApiClientError ? err.message : 'Unable to search TMDB right now.';
      setSearchError(msg);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleOpenPreview = async (tmdbId, targetMovieId = '') => {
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
      onNotify(
        'success',
        `Enriched "${target?.title || previewPayload.title}" with verified TMDB metadata.`
      );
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

  const enrichSingleMovie = async (movie, options) => {
    setSyncingMovieId(movie.id);
    try {
      const token = await ensureAdminSession();

      if (movie.tmdbId) {
        const details = await metadataClient.getMovieDetails(movie.tmdbId, { castLimit: 40 });
        applyTmdbEnrichment(movie.id, details.movie, movie.metadataSync?.matchConfidence ?? 100);
        if (!options?.silentModal) {
          onNotify('success', `Refreshed TMDB metadata for "${movie.title}".`);
        }
        void loadStatus();
        return 'synced';
      }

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
        const details = await metadataClient.getMovieDetails(
          matchResult.bestMatch.candidate.tmdbId,
          { castLimit: 40 }
        );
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
        'TMDB server credentials are not configured yet. Add TMDB_ACCESS_TOKEN or TMDB_API_KEY in backend/.env.'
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

  const openManualEditor = (movie) => {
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
      genresText: (movie.genre || []).join(', '),
      languagesText: (movie.language || []).join(', '),
      poster: movie.poster || '',
      backdrop: movie.backdrop || '',
      trailerUrl: movie.trailerUrl || '',
      imdbUrl: movie.imdbUrl || '',
    });
  };

  const handleSaveManualEdit = (e) => {
    e.preventDefault();
    if (!editDraft) return;
    const original = movies.find((m) => m.id === editDraft.movieId);
    if (!original) return;

    const changedFields = [];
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
    if (nextGenres.join('|') !== (original.genre || []).join('|')) changedFields.push('genre');
    if (nextLanguages.join('|') !== (original.language || []).join('|')) changedFields.push('language');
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="cine-card" style={{ padding: '1.375rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', minWidth: 0, flex: '1 1 320px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
              <span className="cine-section-eyebrow">TMDB Metadata Sync Engine</span>
              {statusLoading ? (
                <span className="cine-badge cine-badge-muted">Checking server...</span>
              ) : providerStatus?.configured ? (
                <span className="cine-badge cine-badge-emerald">
                  <CheckCircle2 size={12} /> Connected ({providerStatus.authMode})
                </span>
              ) : (
                <span className="cine-badge cine-badge-amber">
                  <AlertTriangle size={12} /> Credentials Required
                </span>
              )}
            </div>

            <h2 className="font-display" style={{ fontWeight: 500, fontSize: '1.15rem' }}>
              Movie Metadata Synchronization &amp; TMDB Import
            </h2>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', maxWidth: '48rem', lineHeight: 1.55 }}>
              {providerStatus?.configured
                ? 'Server-side TMDB proxy is active. Credentials remain strictly on the backend with TTL caching and manual-override protection.'
                : 'Add TMDB_ACCESS_TOKEN or TMDB_API_KEY in backend/.env to enable live TMDB search and automatic enrichment. Manual editing remains available.'}
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.625rem', flexShrink: 0 }}>
            <button
              type="button"
              onClick={handleBulkEnrichAll}
              disabled={bulkSyncState?.running}
              className="cine-btn cine-btn-primary"
              style={{ minHeight: '42px' }}
            >
              {bulkSyncState?.running ? <Loader2 size={14} className="cine-spin" /> : <RefreshCw size={14} />}
              <span>{bulkSyncState?.running ? 'Enriching...' : 'Bulk Enrich All Movies'}</span>
            </button>

            <button
              type="button"
              onClick={handleClearServerCache}
              className="cine-btn cine-btn-secondary"
              style={{ minHeight: '42px' }}
            >
              <Trash2 size={14} />
              <span>Clear Cache ({providerStatus?.cacheEntries ?? 0})</span>
            </button>
          </div>
        </div>

        {bulkSyncState && (
          <div className="cine-card" style={{ padding: '0.875rem', backgroundColor: 'var(--surface-elevated)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div className="type-meta" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.5rem', fontSize: '12px' }}>
              <span>
                {bulkSyncState.running
                  ? `Syncing ${bulkSyncState.currentTitle || ''} (${bulkSyncState.processed}/${bulkSyncState.total})`
                  : `Last bulk sync: ${bulkSyncState.processed}/${bulkSyncState.total} processed`}
              </span>
              <span style={{ color: 'var(--text-muted)' }}>
                {bulkSyncState.succeeded} synced · {bulkSyncState.needsReview} review · {bulkSyncState.failed} failed
              </span>
            </div>
            <div className="cine-dist-track" style={{ height: '6px' }}>
              <div
                className="cine-dist-fill"
                style={{
                  width: `${
                    bulkSyncState.total > 0
                      ? Math.round((bulkSyncState.processed / bulkSyncState.total) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="type-meta" style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', fontSize: '11px', color: 'var(--text-muted)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}>
            <ShieldCheck size={14} style={{ color: 'var(--brand-orange)', flexShrink: 0 }} />
            <span>
              {providerStatus?.attributionText ||
                'This product uses the TMDB API but is not endorsed or certified by TMDB.'}
            </span>
          </span>
          <span>
            Cache TTL: {providerStatus?.cacheTtlMinutes?.search ?? 15}m search /{' '}
            {providerStatus?.cacheTtlMinutes?.details ?? 60}m details
          </span>
        </div>

        {!isAdmin && (
          <div className="cine-alert cine-alert-amber" style={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <span>Sign in with an Admin account to authorize live server TMDB search, sync, and cache management.</span>
            <button type="button" onClick={() => openAuthModal('admin')} className="cine-btn cine-btn-primary" style={{ minHeight: '36px' }}>
              Sign in as Admin
            </button>
          </div>
        )}
      </div>

      {/* Search & Import */}
      <div className="cine-card" style={{ padding: '1.375rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Search size={16} style={{ color: 'var(--brand-orange)' }} />
            <span>Search &amp; Import from TMDB</span>
          </h3>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
            Search international or Indian cinema by title, release year, and language. Preview metadata before importing.
          </p>
        </div>

        <form onSubmit={handleSearchTmdb} className="cine-tmdb-search-form">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Movie title (e.g. Pather Panchali, RRR, Dune: Part Two)..."
            aria-label="TMDB movie search query"
            className="cine-input"
          />
          <input
            type="number"
            min={1888}
            max={2100}
            value={searchYear}
            onChange={(e) => setSearchYear(e.target.value)}
            placeholder="Year"
            aria-label="Optional release year"
            className="cine-input type-meta"
          />
          <select
            value={searchLanguage}
            onChange={(e) => setSearchLanguage(e.target.value)}
            aria-label="Optional search language"
            className="cine-select"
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
          <button
            type="submit"
            disabled={searching || !searchQuery.trim()}
            className="cine-btn cine-btn-primary"
          >
            {searching ? <Loader2 size={16} className="cine-spin" /> : <Search size={14} />}
            <span>Search</span>
          </button>
        </form>

        {searchError && (
          <div role="alert" className="cine-alert cine-alert-error">
            <AlertCircle size={16} />
            <span>{searchError}</span>
          </div>
        )}

        {hasSearched && !searching && !searchError && searchResults.length === 0 && (
          <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            No TMDB results matched &ldquo;{searchQuery}&rdquo;. Try broadening the release year or language filter.
          </p>
        )}

        {searchResults.length > 0 && (
          <div className="cine-admin-grid-2">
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
                  className="cine-card"
                  style={{ padding: '0.875rem', backgroundColor: 'var(--surface-elevated)', display: 'flex', alignItems: 'flex-start', gap: '0.75rem', minWidth: 0 }}
                >
                  {item.poster ? (
                    <img
                      src={item.poster}
                      alt={item.title}
                      style={{ width: '48px', height: '72px', objectFit: 'cover', borderRadius: 'var(--radius-badge)', flexShrink: 0 }}
                    />
                  ) : (
                    <div style={{ width: '48px', height: '72px', borderRadius: 'var(--radius-badge)', backgroundColor: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Film size={16} style={{ color: 'var(--text-muted)' }} />
                    </div>
                  )}

                  <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <h4 className="font-display cine-truncate" style={{ fontWeight: 500, fontSize: '0.875rem' }}>
                        {item.title}
                      </h4>
                      <span className="type-meta" style={{ fontSize: '10px', color: 'var(--text-muted)', flexShrink: 0 }}>
                        #{item.tmdbId}
                      </span>
                    </div>
                    <p className="type-meta" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {item.releaseYear || 'Year N/A'} · {(item.originalLanguage || 'N/A').toUpperCase()}
                      {item.voteAverage && item.voteAverage > 0 ? ` · TMDB ${item.voteAverage.toFixed(1)}` : ''}
                    </p>
                    {item.overview && (
                      <p className="cine-line-clamp-2" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                        {item.overview}
                      </p>
                    )}
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', paddingTop: '0.25rem' }}>
                      <button
                        type="button"
                        onClick={() => void handleOpenPreview(item.tmdbId, existingDup?.id || '')}
                        disabled={previewLoading}
                        className="cine-btn cine-btn-primary"
                        style={{ minHeight: '34px', padding: '0.375rem 0.75rem', fontSize: '11px' }}
                      >
                        <Download size={12} />
                        <span>{existingDup ? 'Preview & Enrich Existing' : 'Preview & Import'}</span>
                      </button>
                      {existingDup && (
                        <span className="type-meta" style={{ fontSize: '10px', color: 'var(--color-emerald-light)' }}>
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

      {/* Catalog Sync Health */}
      <div className="cine-card" style={{ padding: '1.375rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
          <div>
            <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.05rem' }}>
              Catalog Metadata &amp; Sync Status ({movies.length})
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Existing movie IDs, booking relationships, and manual edits are preserved.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.375rem' }} role="group" aria-label="Filter catalog metadata status">
            {[
              { id: 'all', label: `All (${catalogStats.total})` },
              { id: 'synced', label: `Synced (${catalogStats.synced})` },
              { id: 'incomplete', label: `Incomplete (${catalogStats.incomplete})` },
              { id: 'needs_review', label: `Needs Review (${catalogStats.needsReview})` },
              { id: 'failed', label: `Failed (${catalogStats.failed})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCatalogFilter(tab.id)}
                aria-pressed={catalogFilter === tab.id}
                className={`cine-filter-chip ${catalogFilter === tab.id ? 'cine-filter-chip--selected' : ''}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {filteredMovies.map((movie) => {
            const missing = detectMissingMetadata(movie);
            const sync = movie.metadataSync;
            const isSyncing = syncingMovieId === movie.id;
            const releaseYear = movie.releaseYear || extractReleaseYear(movie.releaseDate);

            return (
              <div key={movie.id} className="cine-tmdb-catalog-row">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.875rem', minWidth: 0, flex: 1 }}>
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
                      style={{ width: '48px', height: '72px', objectFit: 'cover', borderRadius: 'var(--radius-badge)', flexShrink: 0 }}
                    />
                  ) : (
                    <div style={{ width: '48px', height: '72px', borderRadius: 'var(--radius-badge)', backgroundColor: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Film size={16} style={{ color: 'var(--text-muted)' }} />
                    </div>
                  )}

                  <div style={{ minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => setViewState({ type: 'movie-detail', movieId: movie.id })}
                        className="font-display"
                        style={{ fontWeight: 500, fontSize: '0.95rem', cursor: 'pointer', textAlign: 'left' }}
                      >
                        {movie.title}
                      </button>
                      {releaseYear && (
                        <span className="type-meta" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          ({releaseYear})
                        </span>
                      )}

                      {sync?.status === 'synced' ? (
                        <span className="cine-badge cine-badge-emerald">Synced</span>
                      ) : sync?.status === 'needs_review' ? (
                        <span className="cine-badge cine-badge-amber">Confirm Match</span>
                      ) : sync?.status === 'failed' ? (
                        <span className="cine-badge cine-badge-red">Failed</span>
                      ) : (
                        <span className="cine-badge cine-badge-muted">Pending TMDB Sync</span>
                      )}
                    </div>

                    <div className="type-meta" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.25rem 0.75rem', fontSize: '11px', color: 'var(--text-muted)' }}>
                      <span>ID: {movie.id}</span>
                      <span>TMDB: {movie.tmdbId ? `#${movie.tmdbId}` : 'Unlinked'}</span>
                      <span>Cast: {(movie.cast || []).length}</span>
                      <span>Crew: {(movie.crew || []).length}</span>
                      {sync?.lastSyncedAt && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={12} />
                          {new Date(sync.lastSyncedAt).toLocaleString()}
                        </span>
                      )}
                    </div>

                    {missing.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.375rem' }}>
                        <span className="type-meta" style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                          Missing:
                        </span>
                        {missing.slice(0, 6).map((field) => (
                          <span key={field} className="cine-badge cine-badge-muted" style={{ textTransform: 'none', letterSpacing: 0 }}>
                            {field}
                          </span>
                        ))}
                        {missing.length > 6 && (
                          <span className="type-meta" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                            +{missing.length - 6} more
                          </span>
                        )}
                      </div>
                    )}

                    {sync?.manualOverrides && sync.manualOverrides.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.375rem' }}>
                        <span className="type-meta" style={{ fontSize: '10.5px', color: 'var(--brand-orange)' }}>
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
                            className="cine-badge cine-badge-orange"
                            style={{ cursor: 'pointer', textTransform: 'none', letterSpacing: 0 }}
                          >
                            <span>{field}</span>
                            <X size={10} />
                          </button>
                        ))}
                      </div>
                    )}

                    {sync?.error && (
                      <p style={{ fontSize: '12px', color: 'var(--color-red-light)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                        <AlertCircle size={14} style={{ flexShrink: 0 }} />
                        <span>{sync.error}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={() => void enrichSingleMovie(movie)}
                    disabled={isSyncing || bulkSyncState?.running}
                    className="cine-btn cine-btn-primary"
                    style={{ minHeight: '38px', padding: '0.375rem 0.875rem' }}
                  >
                    {isSyncing ? <Loader2 size={14} className="cine-spin" /> : <RefreshCw size={14} />}
                    <span>{movie.tmdbId ? 'Refresh TMDB' : 'Match & Enrich'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openManualEditor(movie)}
                    className="cine-btn cine-btn-secondary"
                    style={{ minHeight: '38px', padding: '0.375rem 0.875rem' }}
                  >
                    <Edit3 size={14} style={{ color: 'var(--brand-orange)' }} />
                    <span>Manual Edit</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Preview Modal */}
      {previewPayload && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Preview TMDB Movie Metadata"
          className="cine-modal-backdrop"
          onClick={() => setPreviewPayload(null)}
        >
          <div
            className="cine-modal-panel cine-modal-panel--wide"
            style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
              <div>
                <span className="cine-section-eyebrow" style={{ fontSize: '10px' }}>
                  TMDB Preview · #{previewPayload.tmdbId}
                </span>
                <h3 className="font-display" style={{ fontWeight: 600, fontSize: '1.25rem' }}>
                  {previewPayload.title} {previewPayload.releaseYear ? `(${previewPayload.releaseYear})` : ''}
                </h3>
                {previewPayload.originalTitle && previewPayload.originalTitle !== previewPayload.title && (
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Original: {previewPayload.originalTitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewPayload(null)}
                aria-label="Close preview"
                className="cine-dialog-close"
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
              {previewPayload.poster && (
                <img
                  src={previewPayload.poster}
                  alt={previewPayload.title}
                  style={{ width: '112px', aspectRatio: '2 / 3', objectFit: 'cover', borderRadius: 'var(--radius-button)', flexShrink: 0 }}
                />
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '12px', color: 'var(--text-secondary)', minWidth: '220px', flex: 1 }}>
                {previewPayload.tagline && (
                  <p className="type-editorial-quote" style={{ color: 'var(--text-primary)' }}>
                    “{previewPayload.tagline}”
                  </p>
                )}
                <p style={{ lineHeight: 1.6 }}>{previewPayload.overview || 'No overview provided by TMDB.'}</p>
                <div className="type-meta" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', fontSize: '11px', color: 'var(--text-muted)' }}>
                  {previewPayload.runtimeMinutes && <span>{formatRuntimeMinutes(previewPayload.runtimeMinutes)}</span>}
                  {previewPayload.certification && <span>· {previewPayload.certification}</span>}
                  {previewPayload.director && <span>· Dir: {previewPayload.director}</span>}
                  {previewPayload.tmdbRating && (
                    <span style={{ color: 'var(--brand-orange)' }}>
                      · TMDB {previewPayload.tmdbRating.score}/10 ({previewPayload.tmdbRating.voteCount} votes)
                    </span>
                  )}
                </div>
                <p className="type-meta" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  Cast: {previewPayload.cast?.length || 0} · Crew: {previewPayload.crew?.length || 0} · Videos:{' '}
                  {previewPayload.videos?.length || 0}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
              <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <Link2 size={14} style={{ color: 'var(--brand-orange)' }} />
                Destination in CINESTHETIC Catalog
              </label>
              <select
                value={previewTargetMovieId}
                onChange={(e) => setPreviewTargetMovieId(e.target.value)}
                className="cine-select"
                style={{ fontSize: '12px' }}
              >
                <option value="">Import as New Movie (auto-deduplicated)</option>
                {movies.map((m) => (
                  <option key={m.id} value={m.id}>
                    Enrich existing: {m.title} ({m.id})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '0.625rem' }}>
              <button type="button" onClick={() => setPreviewPayload(null)} className="cine-btn cine-btn-ghost">
                Cancel
              </button>
              <button type="button" onClick={handleConfirmImportOrLink} className="cine-btn cine-btn-primary">
                {previewTargetMovieId ? 'Confirm & Enrich Movie' : 'Confirm & Import Movie'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Match Review Modal */}
      {matchReviewState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm TMDB Movie Match"
          className="cine-modal-backdrop"
          onClick={() => setMatchReviewState(null)}
        >
          <div
            className="cine-modal-panel cine-modal-panel--wide"
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
              <div>
                <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--color-amber-light)' }}>
                  Manual Match Confirmation Required
                </span>
                <h3 className="font-display" style={{ fontWeight: 600, fontSize: '1.125rem' }}>
                  Select the exact TMDB match for “{matchReviewState.movie.title}”
                </h3>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Local record: {matchReviewState.movie.releaseDate} · {(matchReviewState.movie.language || []).join(', ')}
                </p>
              </div>
              <button type="button" onClick={() => setMatchReviewState(null)} aria-label="Close match confirmation" className="cine-dialog-close">
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {matchReviewState.result.candidates.slice(0, 6).map(({ candidate, score, reasons }) => (
                <div
                  key={candidate.tmdbId}
                  className="cine-search-row"
                  style={{ flexDirection: 'row', alignItems: 'center' }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', minWidth: 0, flex: 1 }}>
                    {candidate.poster && (
                      <img
                        src={candidate.poster}
                        alt={candidate.title}
                        style={{ width: '44px', height: '64px', objectFit: 'cover', borderRadius: 'var(--radius-badge)', flexShrink: 0 }}
                      />
                    )}
                    <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>{candidate.title}</span>
                        <span className="cine-badge cine-badge-orange">{score}% match</span>
                      </div>
                      <p className="type-meta" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {candidate.releaseDate || 'Unknown Date'} · {(candidate.originalLanguage || '?').toUpperCase()} · TMDB #{candidate.tmdbId}
                      </p>
                      <p style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{reasons.join(' · ')}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = matchReviewState.movie.id;
                      setMatchReviewState(null);
                      void handleOpenPreview(candidate.tmdbId, targetId);
                    }}
                    className="cine-btn cine-btn-primary"
                    style={{ minHeight: '38px', paddingInline: '0.75rem' }}
                  >
                    Preview &amp; Confirm
                  </button>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
              <button type="button" onClick={() => setMatchReviewState(null)} className="cine-btn cine-btn-ghost">
                Reject All Matches
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Edit Modal */}
      {editDraft && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Movie Metadata"
          className="cine-modal-backdrop"
          onClick={() => setEditDraft(null)}
        >
          <div
            className="cine-modal-panel cine-modal-panel--wide"
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
              <div>
                <span className="cine-section-eyebrow" style={{ fontSize: '10px' }}>
                  Manual Correction · Preserved Across Syncs
                </span>
                <h3 className="font-display" style={{ fontWeight: 600, fontSize: '1.125rem' }}>
                  Edit Metadata: {editDraft.title}
                </h3>
              </div>
              <button type="button" onClick={() => setEditDraft(null)} aria-label="Close editor" className="cine-dialog-close">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveManualEdit} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              <div className="cine-admin-grid-2">
                <div>
                  <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Display Title</label>
                  <input
                    type="text"
                    required
                    value={editDraft.title}
                    onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                    className="cine-input"
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Original Title</label>
                  <input
                    type="text"
                    value={editDraft.originalTitle}
                    onChange={(e) => setEditDraft({ ...editDraft, originalTitle: e.target.value })}
                    className="cine-input"
                  />
                </div>
              </div>

              <div className="cine-admin-grid-3">
                <div>
                  <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Release Date</label>
                  <input
                    type="text"
                    value={editDraft.releaseDate}
                    onChange={(e) => setEditDraft({ ...editDraft, releaseDate: e.target.value })}
                    placeholder="YYYY-MM-DD"
                    className="cine-input type-meta"
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Runtime</label>
                  <input
                    type="text"
                    value={editDraft.duration}
                    onChange={(e) => setEditDraft({ ...editDraft, duration: e.target.value })}
                    placeholder="2h 46m"
                    className="cine-input type-meta"
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Certification</label>
                  <input
                    type="text"
                    value={editDraft.certification}
                    onChange={(e) => setEditDraft({ ...editDraft, certification: e.target.value })}
                    className="cine-input type-meta"
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Tagline</label>
                <input
                  type="text"
                  value={editDraft.tagline}
                  onChange={(e) => setEditDraft({ ...editDraft, tagline: e.target.value })}
                  className="cine-input"
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Synopsis</label>
                <textarea
                  rows={3}
                  value={editDraft.synopsis}
                  onChange={(e) => setEditDraft({ ...editDraft, synopsis: e.target.value })}
                  className="cine-textarea"
                />
              </div>

              <div className="cine-admin-grid-3">
                <div>
                  <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Director</label>
                  <input
                    type="text"
                    value={editDraft.director}
                    onChange={(e) => setEditDraft({ ...editDraft, director: e.target.value })}
                    className="cine-input"
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Genres (comma-separated)</label>
                  <input
                    type="text"
                    value={editDraft.genresText}
                    onChange={(e) => setEditDraft({ ...editDraft, genresText: e.target.value })}
                    className="cine-input"
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Languages (comma-separated)</label>
                  <input
                    type="text"
                    value={editDraft.languagesText}
                    onChange={(e) => setEditDraft({ ...editDraft, languagesText: e.target.value })}
                    className="cine-input"
                  />
                </div>
              </div>

              <div className="cine-admin-grid-2">
                <div>
                  <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Poster URL</label>
                  <input
                    type="url"
                    value={editDraft.poster}
                    onChange={(e) => setEditDraft({ ...editDraft, poster: e.target.value })}
                    className="cine-input"
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Backdrop URL</label>
                  <input
                    type="url"
                    value={editDraft.backdrop}
                    onChange={(e) => setEditDraft({ ...editDraft, backdrop: e.target.value })}
                    className="cine-input"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)' }}>
                <button type="button" onClick={() => setEditDraft(null)} className="cine-btn cine-btn-ghost">
                  Cancel
                </button>
                <button type="submit" className="cine-btn cine-btn-primary">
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
