import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import * as OpenCC from 'opencc-js';
import { createNamingBuild } from './naming/build.mjs';
import { buildNamingDictionary } from './naming/dictionary.mjs';
import { namingCoverage } from './naming/coverage.mjs';
import { COLLECTIONS, splitClauses, packMeta } from '../site/src/lib/core.js';
const root = path.resolve(import.meta.dirname, '..');
const out = path.join(root, 'site/public/data');
const convert = OpenCC.Converter({ from: 't', to: 'cn' });
const toSimple = value => convert(String(value || '')).normalize('NFC');
const digest = crypto.createHash('sha256');
const revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
// Only delete our ignored, generated data directory, never upstream JSON.
fs.rmSync(out, { recursive: true, force: true });
for (const dir of ['chars', 'lines', 'poems','daily']) fs.mkdirSync(path.join(out, dir), { recursive: true });
const write = (name, obj) => fs.writeFileSync(path.join(out, name), JSON.stringify(obj));
const picks = JSON.parse(fs.readFileSync(path.join(root,'site/src/data/daily.json'),'utf8'));
const calendar = new Map(picks.map(([uid,quote],index)=>[uid,{quote,index}]));
if(!picks.length||calendar.size!==picks.length)throw Error('每日选目为空或含重复 UID');
// Two editions can carry different titles and UIDs but show the same verse.
const dailyExcerpts = new Set(), dailyTexts = new Set();
const readingText = s => s.normalize('NFC').replace(/[\p{P}\s]/gu, '');
const lineSize = 2048, poemSize = 256;
let lineBuffer = [], poemBuffer = [], lineCount = 0, poemCount = 0, skipped = 0, duplicates = 0, filesCount = 0;
const postings = new Map(), totals = {}, seenPoems = new Set();
const naming = createNamingBuild(root, revision, toSimple);
const favoriteAuthors = new Set(['李白','杜甫','王维','白居易','孟浩然','王昌龄','李商隐','杜牧','刘禹锡','李清照','苏轼','辛弃疾','柳永','秦观','晏殊','陆游','杨万里','王安石','欧阳修','林逋','崔颢','李煜']);
let priorityLines = [], ordinaryLines = [];
function flushPoems() { if (poemBuffer.length) { write(`poems/${Math.floor((poemCount - 1) / poemSize)}.json`, poemBuffer); poemBuffer = []; } }
function flushLines() { if (lineBuffer.length) { write(`lines/${Math.floor((lineCount - 1) / lineSize)}.json`, lineBuffer); lineBuffer = []; } }
function addLine(row, source) {
  const id = lineCount++;
  lineBuffer.push(row);
  if (lineBuffer.length === lineSize) flushLines();
  const entry = [id, row[0], source];
  (row[2] ? priorityLines : ordinaryLines).push(entry);
}
for (const collection of COLLECTIONS) {
  let files;
  if (collection.id === 'shijing') files = ['诗经/shijing.json'];
  else if (collection.id === 'chuci') files = ['楚辞/chuci.json'];
  else {
    const dir = collection.id === 'ci' ? '宋词' : '全唐诗';
    const prefix = collection.id === 'ci' ? 'ci.song.' : `poet.${collection.id}.`;
    files = fs.readdirSync(path.join(root, dir)).filter(f => f.startsWith(prefix) && f.endsWith('.json')).sort((a,b) => a.localeCompare(b, 'en', { numeric: true })).map(f => `${dir}/${f}`);
  }
  const stats = totals[collection.id] = { input: 0, poems: 0, lines: 0, files: files.length };
  for (const file of files) {
    const raw = fs.readFileSync(path.join(root, file), 'utf8'); digest.update(file).update(raw); filesCount++;
    const records = JSON.parse(raw);
    for (const [record, item] of records.entries()) {
      stats.input++;
      const paragraphs = item.paragraphs || item.content;
      if (!Array.isArray(paragraphs) || !paragraphs.some(p => typeof p === 'string' && p.trim())) { skipped++; continue; }
      const title = item.title || item.rhythmic || '无题';
      const author = item.author || '佚名';
      const text = paragraphs.filter(p => typeof p === 'string');
      const simple = text.map(toSimple);
      const key = `${collection.id}\0${toSimple(title)}\0${toSimple(author)}\0${simple.join('')}`;
      if (seenPoems.has(key)) { duplicates++; continue; }
      seenPoems.add(key);
      const id = poemCount++;
      const poem = { id, preferred: favoriteAuthors.has(toSimple(author)), untitled: !(item.title || item.rhythmic), uid: `${collection.id}-${item.id || crypto.createHash('sha256').update(key).digest('hex').slice(0,24)}`, title: toSimple(title), author: toSimple(author), collection: collection.id, era: collection.era, originalTitle: title, originalAuthor: author, original: text, paragraphs: simple, prologue: item.prologue || '', path: file, record, revision, metadata: Object.fromEntries(Object.entries(item).filter(([key]) => !['id','title','author','paragraphs','content','rhythmic'].includes(key))) };
      if (calendar.has(poem.uid)) {
        const {index,quote}=calendar.get(poem.uid);
        if(!quote||!poem.paragraphs.some(line=>line.includes(quote))) throw Error('今日摘句与原作不符 '+poem.uid);
        const excerpt = readingText(quote), body = readingText(poem.paragraphs.join(''));
        if (!excerpt || dailyExcerpts.has(excerpt)) throw Error('每日摘句为空或重复 '+poem.uid);
        if (dailyTexts.has(body)) throw Error('每日正文重复 '+poem.uid);
        dailyExcerpts.add(excerpt);
        dailyTexts.add(body);
        write('daily/'+index+'.json',{...poem,quote});
        calendar.delete(poem.uid);
      }
      poemBuffer.push(poem); stats.poems++;
      if (poemBuffer.length === poemSize) flushPoems();
      const clauses = [...new Set(simple.flatMap(splitClauses))];
      const priority = favoriteAuthors.has(poem.author);
      for (const clause of clauses) { addLine([clause, id, priority ? 1 : 0], collection.source); stats.lines++; }
      naming.addPoem(poem);
    }
  }
  console.log(`${collection.label}: ${stats.poems.toLocaleString()} works / ${stats.lines.toLocaleString()} lines`);
}
flushPoems(); flushLines();
// Famous authors first; all remaining rows remain searchable, in stable source order.
for (const [id, text, source] of [...priorityLines, ...ordinaryLines]) {
  for (const char of new Set(Array.from(text))) {
    if (!postings.has(char)) postings.set(char, []);
    postings.get(char).push([id, packMeta(text, char, source)]);
  }
}
priorityLines = []; ordinaryLines = [];
for (const [char, rows] of postings) {
  const buf = Buffer.alloc(4 + rows.length * 6); buf.writeUInt32LE(rows.length);
  rows.forEach(([id, meta], i) => { buf.writeUInt32LE(id, 4 + i * 4); buf.writeUInt16LE(meta, 4 + rows.length * 4 + i * 2); });
  fs.writeFileSync(path.join(out, `chars/${char.codePointAt(0).toString(16)}.bin`), buf);
}
const { candidates, stats: namingStats } = naming.finish();
const dictionary = buildNamingDictionary(root, candidates, postings.keys());
const coverage = namingCoverage(candidates, dictionary);
write('naming-coverage.json', coverage);
namingStats.labelVersion = coverage.version;
namingStats.labels = coverage.labels;
const candidateChars = [...new Set(candidates.flatMap(n => Array.from(n.name)))];
namingStats.characters = Object.fromEntries(['reviewed', 'disputed', 'unknown'].map(status => [status, candidateChars.filter(c => dictionary.characters[c].element.status === status).length]));
namingStats.uniqueSingles = new Set(candidates.flatMap(n => n.singles.map(s => s.name))).size;
namingStats.editorialDigest = crypto.createHash('sha256').update(fs.readFileSync(path.join(root, 'site/src/data/naming/candidates.json'))).update(fs.readFileSync(path.join(root, 'site/src/data/naming/characters.json'))).update(fs.readFileSync(path.join(root, 'package-lock.json'))).digest('hex');
write('naming-dictionary.json', dictionary);
write('names.json', candidates);
if(calendar.size) throw Error('选目缺少作品 '+[...calendar.keys()].join(','));
console.log('Verified daily poems:',picks.length);
const manifest = { daily:picks.length, version: 1, revision, sourceDigest: digest.digest('hex'), collections: COLLECTIONS.map(c => ({ ...c, ...totals[c.id] })), poems: poemCount, lines: lineCount, characters: postings.size, input: Object.values(totals).reduce((n,s) => n+s.input,0), sourceFiles: filesCount, skipped, duplicates, lineSize, poemSize, namingCandidates: candidates.length, naming: namingStats };
write('manifest.json', manifest);
fs.copyFileSync(path.join(root, 'LICENSE'), path.join(out, '../LICENSE.txt'));
const licenses = path.join(out, '../licenses'); fs.mkdirSync(licenses, { recursive: true });
fs.copyFileSync(path.join(root, 'node_modules/pinyin-pro/LICENSE'), path.join(licenses, 'pinyin-pro.txt'));
for (const [source, target] of [['LICENSE','opencc-js.txt'], ['THIRD_PARTY_LICENSES.md','opencc-third-party.md'], ['LICENSES/Apache-2.0.txt','Apache-2.0.txt']]) fs.copyFileSync(path.join(root, 'node_modules/opencc-js', source), path.join(licenses, target));
let bytes = 0, files = 0;
function size(dir) { for (const entry of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, entry.name); if (entry.isDirectory()) size(p); else { bytes += fs.statSync(p).size; files++; } } }
size(out); manifest.bytes = bytes; manifest.files = files; write('manifest.json', manifest);
if (bytes > 850 * 1024 * 1024) throw new Error('Generated data exceeds 850 MiB budget');
console.log(`Generated ${(bytes/1024/1024).toFixed(1)} MiB, ${files} files, ${postings.size} characters, ${candidates.length} verified names.`);
