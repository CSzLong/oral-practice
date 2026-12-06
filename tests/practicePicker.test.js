import test from 'node:test';
import assert from 'node:assert/strict';
import { countLetters, pickNonRepeatingItem } from '../src/domain/practicePicker.js';

test('pickNonRepeatingItem returns null for empty candidates', () => {
  assert.equal(pickNonRepeatingItem([], 1), null);
});

test('pickNonRepeatingItem returns sole candidate even when matching lastId', () => {
  const only = { id: 7, text: 'hello' };
  assert.deepEqual(pickNonRepeatingItem([only], 7), only);
});

test('pickNonRepeatingItem avoids immediate repeat when multiple candidates exist', () => {
  const items = [
    { id: 1, text: 'one' },
    { id: 2, text: 'two' },
  ];
  // With rng returning 0, if id=1 is excluded, pool=[{id:2}] so it must pick 2
  assert.equal(pickNonRepeatingItem(items, 1, () => 0).id, 2);
});

test('countLetters counts ASCII letters only', () => {
  assert.equal(countLetters('ice cream!'), 8);
  assert.equal(countLetters("it's"), 3);
});
