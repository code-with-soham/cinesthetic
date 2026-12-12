import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTmdbImageUrl,
  normalizeTmdbMoviePayload,
  normalizeTmdbPersonPayload,
} from './tmdbProvider';
import { BoundedTtlCache, SlidingWindowRateLimiter } from './cache';

describe('TMDB Provider normalization & security guards', () => {
  it('allows only safe TMDB image paths and rejects traversal or javascript URLs', () => {
    assert.equal(
      buildTmdbImageUrl('/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg', 'w500'),
      'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg'
    );
    assert.equal(buildTmdbImageUrl('/../etc/passwd.jpg', 'w500'), undefined);
    assert.equal(buildTmdbImageUrl('javascript:alert(1)', 'w500'), undefined);
    assert.equal(buildTmdbImageUrl('https://evil.com/x.jpg', 'w500'), undefined);
    assert.equal(buildTmdbImageUrl(null, 'w500'), undefined);
  });

  it('normalizes complete TMDB movie details including IN certification, credits, videos, and separated TMDB rating', () => {
    const payload = normalizeTmdbMoviePayload({
      id: 5801,
      title: 'Pather Panchali',
      original_title: 'পথের পাঁচালী',
      tagline: 'Song of the Little Road',
      overview: 'Impoverished priest Harihar Ray dreams of a better life for himself and his family in rural Bengal.',
      release_date: '1955-08-26',
      runtime: 125,
      status: 'Released',
      original_language: 'bn',
      spoken_languages: [{ english_name: 'Bengali' }],
      genres: [{ id: 18, name: 'Drama' }],
      production_countries: [{ name: 'India' }],
      production_companies: [{ name: 'Government of West Bengal' }],
      poster_path: '/pather.jpg',
      backdrop_path: '/pather-bg.jpg',
      vote_average: 8.15,
      vote_count: 420,
      external_ids: { imdb_id: 'tt0048473' },
      release_dates: {
        results: [
          { iso_3166_1: 'IN', release_dates: [{ certification: 'U' }] },
          { iso_3166_1: 'US', release_dates: [{ certification: 'NR' }] },
        ],
      },
      credits: {
        cast: [
          { id: 10, name: 'Kanu Banerjee', character: 'Harihar Ray', order: 0, profile_path: '/kanu.jpg' },
          { id: 11, name: 'Subir Banerjee', character: 'Apu', order: 1, profile_path: null },
        ],
        crew: [
          { id: 20, name: 'Satyajit Ray', job: 'Director', department: 'Directing', profile_path: '/ray.jpg' },
          { id: 21, name: 'Ravi Shankar', job: 'Original Music Composer', department: 'Sound', profile_path: null },
        ],
      },
      videos: {
        results: [
          { id: 'v1', key: 'abc123XYZ99', name: 'Restored Trailer', site: 'YouTube', type: 'Trailer', official: true },
          { id: 'v2', key: 'bad key!!', name: 'Invalid', site: 'YouTube', type: 'Trailer', official: true },
        ],
      },
      keywords: { keywords: [{ id: 1, name: 'rural india' }, { id: 2, name: 'coming of age' }] },
      recommendations: { results: [{ id: 5802 }, { id: 5803 }] },
    });

    assert.equal(payload.tmdbId, 5801);
    assert.equal(payload.imdbId, 'tt0048473');
    assert.equal(payload.originalTitle, 'পথের পাঁচালী');
    assert.equal(payload.certification, 'U');
    assert.equal(payload.director, 'Satyajit Ray');
    assert.equal(payload.cast?.length, 2);
    assert.equal(payload.crew?.length, 2);
    assert.equal(payload.videos?.length, 1);
    assert.equal(payload.tmdbRating?.source, 'tmdb');
    assert.equal(payload.tmdbRating?.score, 8.2);
    assert.equal(payload.tmdbRating?.voteCount, 420);
    assert.deepEqual(payload.languages, ['Bengali']);
  });

  it('handles unrated TMDB movies without fabricating a rating score', () => {
    const payload = normalizeTmdbMoviePayload({
      id: 999111,
      title: 'Unreleased Festival Film',
      vote_average: 0,
      vote_count: 0,
      credits: { cast: [], crew: [] },
    });
    assert.equal(payload.tmdbRating, null);
    assert.equal(payload.poster, undefined);
  });

  it('normalizes person details and splits acting, directing, and crew credits without duplicates', () => {
    const person = normalizeTmdbPersonPayload({
      id: 20,
      name: 'Satyajit Ray',
      profile_path: '/ray.jpg',
      biography: 'Indian filmmaker, screenwriter, and composer.',
      birthday: '1921-05-02',
      place_of_birth: 'Calcutta, Bengal Presidency, British India',
      known_for_department: 'Directing',
      combined_credits: {
        cast: [],
        crew: [
          { id: 5801, media_type: 'movie', title: 'Pather Panchali', release_date: '1955-08-26', job: 'Director', department: 'Directing' },
          { id: 5801, media_type: 'movie', title: 'Pather Panchali', release_date: '1955-08-26', job: 'Director', department: 'Directing' },
          { id: 5801, media_type: 'movie', title: 'Pather Panchali', release_date: '1955-08-26', job: 'Screenplay', department: 'Writing' },
        ],
      },
    });
    assert.equal(person.tmdbPersonId, 20);
    assert.equal(person.directingCredits.length, 1);
    assert.equal(person.otherCrewCredits.length, 1);
    assert.equal(person.biography, 'Indian filmmaker, screenwriter, and composer.');
  });
});

describe('BoundedTtlCache and SlidingWindowRateLimiter', () => {
  it('evicts least-recently-used entries when bounded capacity is reached', () => {
    const cache = new BoundedTtlCache<string>(2);
    cache.set('a', '1', 60_000);
    cache.set('b', '2', 60_000);
    assert.equal(cache.get('a'), '1'); // refreshes 'a'
    cache.set('c', '3', 60_000); // evicts 'b'
    assert.equal(cache.get('b'), undefined);
    assert.equal(cache.get('a'), '1');
    assert.equal(cache.get('c'), '3');
  });

  it('enforces sliding-window request caps cleanly', () => {
    const limiter = new SlidingWindowRateLimiter(2, 10_000);
    assert.equal(limiter.check('ip1').allowed, true);
    assert.equal(limiter.check('ip1').allowed, true);
    const blocked = limiter.check('ip1');
    assert.equal(blocked.allowed, false);
    assert.ok((blocked.retryAfterSeconds || 0) >= 1);
  });
});
