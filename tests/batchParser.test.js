import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBatchLines } from '../src/domain/batchParser.js';

test('parseBatchLines handles empty and invalid inputs', () => {
  assert.deepEqual(parseBatchLines(''), []);
  assert.deepEqual(parseBatchLines('   \n\n  '), []);
  assert.deepEqual(parseBatchLines(null), []);
});

test('parseBatchLines parses lines with and without notes', () => {
  const input = [
    'apple | 苹果',
    'banana',
    '  I see ___ .  |  我看见…… | extra pipe kept in note ',
    ' | 缺少英文内容的行应忽略',
  ].join('\n');

  assert.deepEqual(parseBatchLines(input), [
    { text: 'apple', note: '苹果' },
    { text: 'banana', note: '' },
    { text: 'I see ___ .', note: '我看见…… | extra pipe kept in note' },
  ]);
});
