import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyEasyBackspace,
  applyEasyLetter,
  createEasySlots,
  evaluateEasySpelling,
  evaluateHardSpelling,
  findFirstEditableIndex,
} from '../src/domain/spellingSession.js';

test('easy mode handles multi-word phrases with fixed spaces and punctuation', () => {
  const slots = createEasySlots('ice cream');
  assert.equal(slots.length, 9);
  assert.equal(slots[3].fixed, true);
  assert.equal(slots[3].char, ' ');
  assert.equal(findFirstEditableIndex(slots), 0);
});

test('applyEasyLetter and applyEasyBackspace skip fixed slots cleanly', () => {
  let slots = createEasySlots('a b');
  let active = findFirstEditableIndex(slots);

  let res = applyEasyLetter(slots, active, 'A');
  slots = res.slots;
  active = res.activeIdx;
  assert.equal(slots[0].char, 'A');
  assert.equal(active, 2); // Skipped fixed space at index 1

  res = applyEasyLetter(slots, active, 'b');
  slots = res.slots;
  active = res.activeIdx;
  assert.equal(slots[2].char, 'b');

  // Backspace clears slot 2
  res = applyEasyBackspace(slots, active);
  assert.equal(res.slots[2].char, '');
  assert.equal(res.activeIdx, 2);

  // Backspace again moves back to slot 0 (skipping fixed space at 1)
  res = applyEasyBackspace(res.slots, res.activeIdx);
  assert.equal(res.slots[0].char, '');
  assert.equal(res.activeIdx, 0);
});

test('evaluateEasySpelling validates case-insensitively and marks per-slot correctness', () => {
  const slots = createEasySlots('cat');
  slots[0].char = 'C';
  slots[1].char = 'x';
  slots[2].char = 't';

  const wrongResult = evaluateEasySpelling('cat', slots);
  assert.equal(wrongResult.isCorrect, false);
  assert.deepEqual(wrongResult.statusMap, { 0: 'correct', 1: 'wrong', 2: 'correct' });

  slots[1].char = 'a';
  const okResult = evaluateEasySpelling('cat', slots);
  assert.equal(okResult.isCorrect, true);
  assert.deepEqual(okResult.statusMap, { 0: 'correct', 1: 'correct', 2: 'correct' });
});

test('evaluateHardSpelling handles empty, wrong, and case-insensitive match', () => {
  assert.equal(evaluateHardSpelling('umbrella', '   ').isEmpty, true);
  assert.equal(evaluateHardSpelling('umbrella', 'Umbrella').isCorrect, true);
  assert.equal(evaluateHardSpelling('umbrella', 'umbrela').isCorrect, false);
});
