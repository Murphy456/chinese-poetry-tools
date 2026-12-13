import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { base, output, server, root } from './v25-preview.mjs';
const directorySize = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).reduce((sum, item) => {
    const file = path.join(dir, item.name);
    return sum + (item.isDirectory() ? directorySize(file) : fs.statSync(file).size);
  }, 0);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
const p = await browser.newPage({
  locale: 'zh-CN',
  timezoneId: 'Asia/Shanghai',
  reducedMotion: 'reduce',
  hasTouch: true,
});
const evidence = path.join(output, 'v25');
fs.mkdirSync(evidence, { recursive: true });
const report = {
  chromium: browser.version(),
  date: '2026-12-13T12:00:00+08:00',
  data: directorySize(path.join(root, 'data')),
  dist: directorySize(root),
  pages: [],
  issues: [],
};
p.on('pageerror', (e) => report.issues.push({ error: e.message }));
p.setDefaultTimeout(12000);
const $ = (s) => p.locator(s).first();
const checks = [
  ['home', '', '.today'],
  ['search', 'search/?q=松间照', '[data-group=lines] article'],
  [
    'author',
    'author/?id=' + encodeURIComponent(JSON.stringify(['王维', '唐'])),
    '[data-group=works] article',
  ],
  ['reader', 'poem/?id=tang-00f12a19-bb96-4980-a4f5-11a1b9d604dd&q=松间照', '#verse mark'],
  ['naming', 'naming/', '.name-card'],
  ['compare', 'naming/', '.name-card'],
  ['feihua', 'feihua/?char=月', '.line-card'],
  ['game', 'feihua/play/', '[data-mode=daily]'],
  ['play', 'feihua/play/', '[data-mode=free]'],
  ['saved', 'favorites/', '.saved-item'],
  ['about', 'about/', '#about-stats table'],
  ['guide', 'style-guide/', '#try-dialog'],
];
async function assess(name, scheme, width, height) {
  await p.setViewportSize({ width, height });
  await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const overflow = await p.evaluate(() =>
    [
      document.documentElement,
      ...document.querySelectorAll(
        'form,.compare-grid,.name-card,.game-form,.library,.work-foot,.lookup-box',
      ),
    ]
      .filter(
        (el) => el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().right > innerWidth + 1,
      )
      .map((el) => el.className || el.tagName),
  );
  if (overflow.length) report.issues.push({ name, scheme, width, overflow });
  if ([360, 768, 1280].includes(width)) {
    const filename = name + '-' + scheme + '-' + width + '.jpg';
    await p.screenshot({
      path: path.join(evidence, filename),
      type: 'jpeg',
      quality: 86,
      animations: 'disabled',
    });
    report.pages.push(filename);
  }
}
try {
  await p.addInitScript((time) => {
    Date.now = () => time;
  }, Date.parse(report.date));
  await p.addInitScript(() => {
    // Deterministic names for the visual fixture only.
    const getRandomValues = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = (arr) =>
      arr instanceof Uint32Array && arr.length === 2 ? arr.fill(25) : getRandomValues(arr);
  });
  for (const scheme of ['light', 'dark']) {
    await p.emulateMedia({ colorScheme: scheme });
    for (const [name, slug, ready] of checks) {
      await p.setViewportSize({ width: 1280, height: 900 });
      await p.goto(base + slug);
      await $(ready).waitFor();
      if (name === 'home') {
        await p.evaluate(() => {
          localStorage.removeItem('shijian:practice:v1');
          localStorage.removeItem('shijian:compare:v1');
        });
        if (scheme === 'light') {
          report.home = await p.evaluate(() =>
            [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')].map(
              ({ name, transferSize, decodedBodySize, encodedBodySize }) => ({
                name: new URL(name).pathname,
                transferSize,
                decodedBodySize,
                encodedBodySize,
              }),
            ),
          );
          await $('.today [data-save]').tap();
        }
      }
      if (name === 'compare') {
        await $('[name=surname]').fill('欧阳');
        await $('#naming-form [type=submit]').click();
        await p.waitForFunction(() =>
          document.querySelector('.name-card h3')?.textContent.startsWith('欧阳'),
        );
        for (let i = 0; i < 4; i++) await p.locator('[data-compare]').nth(i).click();
        await $('#compare-now').click();
      }
      if (name === 'play') {
        await $('[data-mode=free]').tap();
        await $('#start').tap();
        await $('#answer').waitFor();
      }
      if (name === 'reader') await $('[data-font=large]').click();
      await p.evaluate(() => scrollTo(0, 0));
      if (process.env.INJECT_OVERFLOW && name === 'home')
        await p.addStyleTag({ content: '#lookup .lookup-box{min-width:800px}' });
      await p.addScriptTag({ path: path.resolve('node_modules/axe-core/axe.min.js') });
      for (const width of [1280, 1506, 768, 601, 600, 320, 360]) {
        await assess(name, scheme, width, [320, 360].includes(width) ? 800 : 900);
        if (width === 360 || width === 1280) {
          const violations = await p.evaluate(async () => {
            const { violations } = await window.axe.run(document, {
              runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] },
            });
            return violations.map((v) => ({
              id: v.id,
              nodes: v.nodes.map((n) => [n.target[0], n.failureSummary]).slice(0, 6),
            }));
          });
          if (violations.length) report.issues.push({ name, scheme, width, violations });
        }
      }
      if (['home', 'reader', 'naming', 'compare', 'play', 'guide'].includes(name)) {
        await p.addStyleTag({ content: 'html{font-size:200%}body *{font-family: sans-serif!important}' });
        const filename = name + '-' + scheme + '-zoom.jpg';
        await p.screenshot({ path: path.join(evidence, filename), type: 'jpeg', quality: 80 });
        if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
          report.issues.push({ name, scheme, zoom: true });
      }
      console.log(name, scheme, report.issues.length);
      if (process.env.INJECT_OVERFLOW) break;
    }
  }
} finally {
  fs.writeFileSync(path.join(evidence, 'report.json'), JSON.stringify(report, null, 2));
  await browser.close();
  server.close();
}
assert(report.dist <= 850 * 2 ** 20);
assert.deepEqual(report.issues, []);
