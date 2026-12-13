import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { edition } from '../site/src/lib/calendar.js';
test('Beijing calendar rolls once at midnight across leap days, year boundaries and list wrap', () => {
  for (const [date, yesterday, today] of [
    ['2024-02-28', '2024-02-28', '2024-02-29'],
    ['2024-02-29', '2024-02-29', '2024-03-01'],
    ['2026-12-31', '2026-12-31', '2027-01-01'],
  ]) {
    const midnight = Date.parse(date + 'T16:00:00Z');
    const a = edition(midnight - 1, 365),
      b = edition(midnight, 365);
    assert.equal(a.date, yesterday);
    assert.equal(b.date, today);
    assert.equal((a.index + 1) % 365, b.index);
    assert.deepEqual(edition(Date.parse(today + 'T00:00:00+08:00'), 365), b);
  }
  assert.equal(edition(-8 * 3600000 - 1, 365).index, 364);
  assert.equal(edition(-8 * 3600000, 365).index, 0);
});

test('the daily list does not repeat an excerpt from a second edition of the same poem', () => {
  const file = new URL('../site/src/data/daily.json', import.meta.url);
  const picks = JSON.parse(readFileSync(file, 'utf8'));
  const excerpts = new Set();
  for (const [uid, quote] of picks) {
    const text = quote.replace(/[\p{P}\s]/gu, '');
    assert.ok(text && !excerpts.has(text), '每日摘句为空或重复 ' + uid + ' ' + quote);
    excerpts.add(text);
  }
});
