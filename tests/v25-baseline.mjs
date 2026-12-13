// Run the same public queries with a fixed seed on a built corpus. Compare
// JSON output across revisions without persisting any user's browser state.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { queryNames } from '../site/src/tools/naming/query.js';
import { query } from '../site/src/tools/search/index.js';
import { newGame, answer } from '../site/src/tools/feihua/game.js';
const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const json = (key) => JSON.parse(fs.readFileSync('site/public/data/' + key + '.json'));
const binary = (key) => {
  const b = fs.readFileSync('site/public/data/search/' + key + '.bin');
  return new DataView(b.buffer, b.byteOffset, b.byteLength);
};
const data = json('names'),
  dictionary = json('naming-dictionary'),
  seed = 'shijian-25';
const preferred = { length: '2', gender: 'feminine', style: 'elegant', meaning: 'peace' };
const naming = [
  { ...preferred, length: '1', gender: 'masculine' },
  { ...preferred, length: '1' },
  { length: '1', elements: ['metal'] },
  { length: '1', elements: ['earth'] },
  preferred,
  { ...preferred, include: '清' },
  { ...preferred, collection: 'tang' },
].map((input) => {
  const result = queryNames(data, input, dictionary, { seed });
  const seen = { recommended: [], inspiration: [] },
    batches = [];
  let next = result;
  while (Object.keys(seen).some((key) => next.batches[key].length)) {
    const round = {};
    for (const key in seen) {
      round[key] = next.batches[key].map((n) => n.logicalId);
      for (const id of round[key]) {
        if (seen[key].includes(id)) throw Error('repeated name');
        seen[key].push(id);
      }
    }
    batches.push(round);
    next = queryNames(data, input, dictionary, { seed, seen });
  }
  if (result.results.length !== seen.recommended.length + seen.inspiration.length)
    throw Error('missing name');
  return {
    input,
    eligible: result.results.length,
    recommended: seen.recommended.length,
    inspiration: seen.inspiration.length,
    digest: hash([result.results.map((n) => [n.logicalId, n.uid, n.rank]), batches]),
  };
});
const authors = json('search/authors'),
  meta = binary('meta');
const search = ['月', '明月', '清安', '松间照', '李白', '山居秋暝', '照清泉'].map((word) => {
  const views = Array.from(word, (c) => binary(c.codePointAt(0).toString(16)));
  const results = [
    ['all', 1, false],
    ['all', 1, true],
    ['lines', 2, false],
    ['people', 1, false],
    ['titles', 1, false],
  ].map(([type, page, only]) => {
    const { lines, people, titles } = query({ word, type, page, only }, meta, authors, views);
    return [lines, people, titles];
  });
  return { word, totals: results[0].map((r) => r.total), digest: hash(results) };
});
const round = newGame({ char: '月' }, [], 1000);
const points = [
  '明月松间照',
  '明月松间照',
  '海上生明月',
  '江清月近人',
  '秦时明月汉时关',
  '烟笼寒水月笼沙',
].map((text) => {
  answer(round, { status: 'valid', row: { text } }, 2000);
  return round.score;
});
console.log(JSON.stringify({ seed, naming, search, points }, null, 2));
