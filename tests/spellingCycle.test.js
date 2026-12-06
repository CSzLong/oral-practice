import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterSpellingWords,
  formatCycleLabel,
  getFridayCycleRange,
  isNewSpellingWord,
} from '../src/domain/spellingCycle.js';

test('getFridayCycleRange returns Friday 00:00 to next Friday 00:00', () => {
  // 2026-12-06 is Sunday
  const sunday = new Date(2026, 11, 6, 15, 30, 0);
  const { startMs, endMs } = getFridayCycleRange(sunday);

  const expectedStart = new Date(2026, 11, 4, 0, 0, 0, 0).getTime(); // Friday Dec 4
  const expectedEnd = new Date(2026, 11, 11, 0, 0, 0, 0).getTime(); // Friday Dec 11

  assert.equal(startMs, expectedStart);
  assert.equal(endMs, expectedEnd);
});

test('isNewSpellingWord classifies words inside Friday-Thursday cycle', () => {
  const now = new Date(2026, 11, 6, 12, 0, 0).getTime(); // Sunday Dec 6
  const friMorning = new Date(2026, 11, 4, 0, 0, 0).getTime();
  const thuNight = new Date(2026, 11, 10, 23, 59, 59).getTime();
  const prevThu = new Date(2026, 11, 3, 23, 59, 59).getTime();
  const nextFri = new Date(2026, 11, 11, 0, 0, 0).getTime();

  assert.equal(isNewSpellingWord(friMorning, now), true);
  assert.equal(isNewSpellingWord(thuNight, now), true);
  assert.equal(isNewSpellingWord(prevThu, now), false);
  assert.equal(isNewSpellingWord(nextFri, now), false);
});

test('filterSpellingWords filters all, new, and old words', () => {
  const now = new Date(2026, 11, 6, 12, 0, 0).getTime();
  const rows = [
    { id: 1, text: 'newWord', enabled_at: new Date(2026, 11, 5, 10, 0, 0).getTime() },
    { id: 2, text: 'oldWord', enabled_at: new Date(2026, 11, 1, 10, 0, 0).getTime() },
  ];

  assert.equal(filterSpellingWords(rows, 'all', now).length, 2);
  assert.deepEqual(filterSpellingWords(rows, 'new', now).map(r => r.id), [1]);
  assert.deepEqual(filterSpellingWords(rows, 'old', now).map(r => r.id), [2]);
});

test('formatCycleLabel formats Chinese range label cleanly', () => {
  const sunday = new Date(2026, 11, 6, 12, 0, 0);
  assert.equal(formatCycleLabel(sunday), '新词周期：12/4(五) ~ 12/10(四)');
});
