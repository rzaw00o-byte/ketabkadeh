import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SearchCache } from '../lib/search-cache.ts';

test('returns cached hits until expiry', () => {
  const cache = new SearchCache(30, 2);
  cache.set('کلیدر', ['book'], 100);
  assert.deepEqual(cache.get('کلیدر', 129), ['book']);
  assert.equal(cache.get('کلیدر', 130), undefined);
});

test('empty results are cached, missing queries are not', () => {
  const cache = new SearchCache();
  cache.set('unknown', [], 100);
  assert.deepEqual(cache.get('unknown', 101), []);
  assert.equal(cache.get('other', 101), undefined);
});

test('evicts the least recently used query when full', () => {
  const cache = new SearchCache(100, 2);
  cache.set('a', 1, 0);
  cache.set('b', 2, 1);
  assert.equal(cache.get('a', 2), 1);
  cache.set('c', 3, 3);
  assert.equal(cache.get('b', 4), undefined);
  assert.equal(cache.get('a', 4), 1);
  assert.equal(cache.get('c', 4), 3);
});

test('replacing a query resets its expiration', () => {
  const cache = new SearchCache(10, 2);
  cache.set('a', 1, 0);
  cache.set('a', 2, 8);
  assert.equal(cache.get('a', 11), 2);
  assert.equal(cache.get('a', 18), undefined);
});
