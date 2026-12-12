import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  extractImdbId,
  extractReleaseYear,
  formatRuntimeMinutes,
  rankMovieCandidates,
  mergeMovieMetadata,
  detectMissingMetadata,
  findDuplicateCatalogMovie,
  groupCrewByDepartment,
  paginateCast,
  buildCatalogPersonProfile,
  findRelatedMovies,
  SearchMatchCandidate,
  MovieEnrichmentPayload,
} from './metadata';
import { Movie } from '../types';

const BASE_MOVIE: Movie = {
  id: 'dune-part-two',
  title: 'DUNE: PART TWO',
  poster: 'https://example.com/dune-poster.jpg',
  backdrop: 'https://example.com/dune-backdrop.jpg',
  imdbUrl: 'https://www.imdb.com/title/tt15239678/',
  rating: 8.5,
  voteCount: 540000,
  genre: ['Sci-Fi', 'Adventure'],
  duration: '2h 46m',
  language: ['English'],
  certification: 'PG-13',
  releaseDate: '2024-03-01',
  synopsis: 'Existing curated synopsis.',
  director: 'Denis Villeneuve',
  cast: [
    { name: 'Timothée Chalamet', role: 'Paul Atreides', avatar: 'https://example.com/tc.jpg' },
  ],
  formats: ['IMAX 3D'],
};

describe('Metadata identifier & formatting helpers', () => {
  it('extracts IMDb IDs from URLs and raw strings cleanly', () => {
    assert.equal(extractImdbId('https://www.imdb.com/title/tt15239678/'), 'tt15239678');
    assert.equal(extractImdbId('TT0816692'), 'tt0816692');
    assert.equal(extractImdbId('https://example.com/no-id'), undefined);
  });

  it('extracts release years and formats runtimes cleanly', () => {
    assert.equal(extractReleaseYear('2024-03-01'), 2024);
    assert.equal(extractReleaseYear('1955-08-26'), 1955);
    assert.equal(formatRuntimeMinutes(166), '2h 46m');
    assert.equal(formatRuntimeMinutes(55), '55m');
    assert.equal(formatRuntimeMinutes(0), undefined);
  });
});

describe('Intelligent multi-signal movie matching (International, Indian, Bengali & Remakes)', () => {
  it('auto-matches via exact IMDb ID even with regional/alternative titles', () => {
    const candidates: SearchMatchCandidate[] = [
      {
        tmdbId: 693134,
        title: 'Dune: Part Two',
        releaseDate: '2024-02-27',
        originalLanguage: 'en',
        imdbId: 'tt15239678',
      },
    ];
    const result = rankMovieCandidates(BASE_MOVIE, candidates);
    assert.equal(result.status, 'auto_matched');
    assert.equal(result.bestMatch?.candidate.tmdbId, 693134);
    assert.equal(result.bestMatch?.isExactExternalId, true);
  });

  it('distinguishes identical-title remakes using release year (Dune 1984 vs Dune 2021)', () => {
    const candidates: SearchMatchCandidate[] = [
      { tmdbId: 841, title: 'Dune', releaseDate: '1984-12-14', originalLanguage: 'en', popularity: 45 },
      { tmdbId: 438631, title: 'Dune', releaseDate: '2021-09-15', originalLanguage: 'en', popularity: 95 },
    ];
    const result = rankMovieCandidates(
      { title: 'Dune', releaseDate: '2021-10-22', originalLanguage: 'English' },
      candidates
    );
    assert.equal(result.status, 'auto_matched');
    assert.equal(result.bestMatch?.candidate.tmdbId, 438631);
  });

  it('distinguishes Indian regional versions with identical title using language & year (Drishyam Malayalam vs Hindi)', () => {
    const candidates: SearchMatchCandidate[] = [
      { tmdbId: 244786, title: 'Drishyam', releaseDate: '2013-12-19', originalLanguage: 'ml', popularity: 30 },
      { tmdbId: 352173, title: 'Drishyam', releaseDate: '2015-07-31', originalLanguage: 'hi', popularity: 40 },
    ];
    const hindiMatch = rankMovieCandidates(
      { title: 'Drishyam', releaseYear: 2015, language: ['Hindi'] },
      candidates
    );
    assert.equal(hindiMatch.status, 'auto_matched');
    assert.equal(hindiMatch.bestMatch?.candidate.tmdbId, 352173);

    const malayalamMatch = rankMovieCandidates(
      { title: 'Drishyam', releaseYear: 2013, language: ['Malayalam'] },
      candidates
    );
    assert.equal(malayalamMatch.status, 'auto_matched');
    assert.equal(malayalamMatch.bestMatch?.candidate.tmdbId, 244786);
  });

  it('accurately matches Bengali cinema using original title, year, and bn language (Pather Panchali)', () => {
    const candidates: SearchMatchCandidate[] = [
      {
        tmdbId: 5801,
        title: 'Pather Panchali',
        originalTitle: 'পথের পাঁচালী',
        releaseDate: '1955-08-26',
        originalLanguage: 'bn',
        popularity: 28,
      },
      {
        tmdbId: 999999,
        title: 'Pather Panchali Revisited',
        releaseDate: '2018-04-02',
        originalLanguage: 'hi',
        popularity: 5,
      },
    ];
    const match = rankMovieCandidates(
      { title: 'Pather Panchali', releaseYear: 1955, language: ['Bengali'] },
      candidates
    );
    assert.equal(match.status, 'auto_matched');
    assert.equal(match.bestMatch?.candidate.tmdbId, 5801);
  });

  it('requires manual confirmation when title matches without year/language or when candidates are ambiguous', () => {
    const candidates: SearchMatchCandidate[] = [
      { tmdbId: 101, title: 'Closet', releaseDate: '2020-02-05', originalLanguage: 'ko', popularity: 18 },
      { tmdbId: 202, title: 'Closet', releaseDate: '2020-05-11', originalLanguage: 'ko', popularity: 15 },
    ];
    const ambiguous = rankMovieCandidates(
      { title: 'Closet', releaseYear: 2020, language: ['Korean'] },
      candidates
    );
    assert.equal(ambiguous.status, 'needs_confirmation');

    const titleOnly = rankMovieCandidates({ title: 'Closet' }, [candidates[0]]);
    assert.equal(titleOnly.status, 'needs_confirmation');
  });
});

describe('Safe metadata merging, manual override preservation & ratings separation', () => {
  it('preserves movie ID, manual overrides, non-empty fallbacks, and separates TMDB vs IMDb ratings', () => {
    const existingWithOverride: Movie = {
      ...BASE_MOVIE,
      tagline: 'My Custom Curated Tagline',
      metadataSync: {
        provider: 'manual',
        providerName: 'Manual Edit',
        status: 'manual_only',
        manualOverrides: ['tagline'],
      },
    };

    const incoming: MovieEnrichmentPayload = {
      provider: 'tmdb',
      providerName: 'TMDB (The Movie Database)',
      attributionText: 'This product uses the TMDB API but is not endorsed or certified by TMDB.',
      imageSource: 'https://image.tmdb.org',
      tmdbId: 693134,
      imdbId: 'tt15239678',
      title: 'Dune: Part Two',
      originalTitle: 'Dune: Part Two',
      tagline: 'Long live the fighters.',
      overview: '', // Incomplete upstream overview must NOT erase existing synopsis!
      releaseDate: '2024-02-27',
      releaseYear: 2024,
      runtimeMinutes: 166,
      status: 'Released',
      originalLanguage: 'en',
      productionCountries: ['United States of America'],
      productionCompanies: ['Legendary Pictures'],
      poster: '', // Missing upstream poster must NOT wipe existing poster!
      backdrop: 'https://image.tmdb.org/t/p/w1280/dune.jpg',
      tmdbRating: {
        source: 'tmdb',
        label: 'TMDB Rating',
        score: 8.2,
        scale: 10,
        voteCount: 5400,
      },
      retrievedAt: '2026-12-11T05:00:00Z',
    };

    const merged = mergeMovieMetadata(existingWithOverride, incoming);

    assert.equal(merged.id, 'dune-part-two');
    assert.equal(merged.tagline, 'My Custom Curated Tagline'); // Manual override preserved!
    assert.equal(merged.synopsis, 'Existing curated synopsis.'); // Not wiped by empty incoming overview!
    assert.equal(merged.poster, 'https://example.com/dune-poster.jpg'); // Not wiped by missing poster!
    assert.equal(merged.backdrop, 'https://image.tmdb.org/t/p/w1280/dune.jpg');
    assert.equal(merged.tmdbRating?.score, 8.2);
    assert.equal(merged.imdbRating?.score, 8.5); // Strictly separate from TMDB!
    assert.equal(merged.metadataSync?.status, 'synced');
  });

  it('prevents importing duplicate movies by tmdbId, imdbId, or title+year', () => {
    const catalog: Movie[] = [{ ...BASE_MOVIE, tmdbId: 693134, imdbId: 'tt15239678' }];
    assert.ok(findDuplicateCatalogMovie(catalog, { tmdbId: 693134, title: 'Different Name' }));
    assert.ok(findDuplicateCatalogMovie(catalog, { imdbId: 'tt15239678', title: 'Other' }));
    assert.ok(findDuplicateCatalogMovie(catalog, { title: 'Dune: Part Two', releaseYear: 2024 }));
    assert.equal(findDuplicateCatalogMovie(catalog, { title: 'Dune', releaseYear: 1984 }), undefined);
  });

  it('detects missing fields accurately on incomplete movie records', () => {
    const sparseMovie: Movie = {
      ...BASE_MOVIE,
      poster: '',
      tagline: '',
      trailerUrl: '',
      cast: [],
      crew: [],
      tmdbId: undefined,
      tmdbRating: undefined,
    };
    const missing = detectMissingMetadata(sparseMovie);
    assert.ok(missing.includes('TMDB ID'));
    assert.ok(missing.includes('Poster'));
    assert.ok(missing.includes('Cast'));
    assert.ok(missing.includes('Trailer'));
    assert.ok(missing.includes('TMDB Rating'));
  });
});

describe('Crew grouping, cast pagination, related movies, and person profiles', () => {
  it('groups crew cleanly by department order and paginates large cast lists', () => {
    const grouped = groupCrewByDepartment([
      { id: '1', name: 'Hans Zimmer', job: 'Original Music Composer', department: 'Sound' },
      { id: '2', name: 'Denis Villeneuve', job: 'Director', department: 'Directing' },
      { id: '3', name: 'Greig Fraser', job: 'Director of Photography', department: 'Camera' },
    ]);
    assert.deepEqual(grouped.map((g) => g.department), ['Directing', 'Camera', 'Sound']);

    const largeCast = Array.from({ length: 30 }, (_, i) => ({
      name: `Actor ${i + 1}`,
      role: `Role ${i + 1}`,
      avatar: '',
      order: i,
    }));
    const page1 = paginateCast(largeCast, 1, 12);
    assert.equal(page1.items.length, 12);
    assert.equal(page1.hasMore, true);
    const page3 = paginateCast(largeCast, 3, 12);
    assert.equal(page3.items.length, 30);
    assert.equal(page3.hasMore, false);
  });

  it('builds deduplicated person profiles across acting and directing credits and links related movies', () => {
    const movies: Movie[] = [
      BASE_MOVIE,
      {
        ...BASE_MOVIE,
        id: 'interstellar',
        title: 'INTERSTELLAR',
        releaseDate: '2014-11-07',
        director: 'Christopher Nolan',
        cast: [{ name: 'Timothée Chalamet', role: 'Young Tom', avatar: '' }],
      },
    ];
    const profile = buildCatalogPersonProfile({ personName: 'Timothée Chalamet' }, movies);
    assert.ok(profile);
    assert.equal(profile?.actingCredits.length, 2);
    assert.equal(profile?.actingCredits[0].catalogMovieId, 'dune-part-two');

    const related = findRelatedMovies(BASE_MOVIE, movies, 3);
    assert.equal(related.length, 1);
    assert.equal(related[0].id, 'interstellar');
  });
});
