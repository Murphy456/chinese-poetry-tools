import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { base, server } from './v25-preview.mjs';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
const p = await browser.newPage({
  viewport: { width: 360, height: 800 },
  hasTouch: true,
  colorScheme: 'light',
});
const $ = (s) => p.locator(s).first();
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.setDefaultTimeout(12500);
try {
  await p.addInitScript(() => {
    delete HTMLDialogElement.prototype.closedBy;
    delete HTMLButtonElement.prototype.commandForElement;
    delete Array.prototype.toSorted;
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await p.route('**/daily/**', (r) => r.abort());
  await p.goto(base);
  await $('#appearance').tap();
  await $('[data-close]').tap();
  await p.waitForFunction(() => !document.querySelector('dialog').open);
  await p.emulateMedia({ colorScheme: 'dark' });
  await p.waitForFunction(() => document.documentElement.dataset.t === 'dark');
  await $('#query').fill('松间照');
  await $('#query').press('Enter');
  await $('[data-group=lines] [data-save]').tap();
  await $('.work-foot a').tap();
  await $('#verse mark').waitFor();
  await $('#pick').tap();
  const pick = (c) => p.locator('#letters button').filter({ hasText: c }).first().tap();
  await pick('照');
  await pick('清');
  assert.match(await $('#pick-result').innerText(), /跨标点/);
  await pick('清');
  await pick('泉');
  await pick('石');
  assert.match(await $('#pick-result').innerText(), /最多/);
  await pick('清');
  await pick('泉');
  await $('#pick-result a[href*="naming"]').tap();
  await $('#return-poem').tap();
  await $('#verse mark').waitFor();
  await $('#pick-result a').waitFor();
  await p.goto(base + 'poem/?id=chuci-9ce49137e0c5cfa057c87f6c&q=兮&at=999999');
  await $('#verse mark').waitFor();
  const length = await $('#verse').innerText();
  assert(length.length > 2000);
  await $('[data-font]').tap();
  await $('[data-space]').tap();
  await $('#next-hit').click();
  await p.reload();
  await $('#verse.large.wide mark').waitFor();
  assert.match(await $('#next-hit').innerText(), /第 2 /);
  await $('#default-reading').tap();
  await p.goto(base + 'poem/?id=123');
  await $('[data-reload]').waitFor();
  assert.equal(await p.locator('#verse').count(), 0);
  await p.goto(base + 'naming/?include=清羽&length=2');
  await $('#naming-form[aria-busy=false]').waitFor();
  assert.equal(await p.locator('#naming-results h3').filter({ hasText: '清羽' }).count(), 0);
  await p.goto(base + 'naming/');
  await $('[data-compare]').tap();
  await p.locator('[data-compare]').nth(1).tap();
  await p.evaluate(() => {
    const k = 'shijian:compare:v1',
      items = JSON.parse(localStorage.getItem(k));
    items[0].source = 'old';
    localStorage.setItem(k, JSON.stringify(items));
  });
  await p.reload();
  await $('#compare-now').tap();
  await p.getByText('候选或原出处已变，请移除后重新核对。').first().waitFor();
  await $('#comparison [data-drop]').tap();
  assert(await $('#compare-now').isDisabled());
  await p.goto(base + 'favorites/');
  const before = await p.evaluate(() => localStorage.getItem('shijian:favorites:v1'));
  const extra = { key: 'line:historical:遗句', label: '遗句', context: '旧版收藏' };
  await $('#import-local').setInputFiles({
    name: 'v1.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ version: 1, items: [extra] })),
  });
  await $('#merge').waitFor();
  await p.evaluate(() => localStorage.setItem('shijian:favorites:v1', '[]'));
  await $('#merge').tap();
  assert.match(await $('#import-summary').innerText(), /变化/);
  assert.equal(await p.evaluate(() => localStorage.getItem('shijian:favorites:v1')), '[]');
  await p.evaluate((value) => localStorage.setItem('shijian:favorites:v1', value), before);
  await p.goto(base + 'feihua/play/');
  await $('[data-mode=free]').tap();
  await $('#start').tap();
  await $('#game-input').waitFor();
  await p.setViewportSize({ width: 360, height: 412 });
  await $('#game-input').fill('明月松间照');
  const pattern = /\/data\/game\/\d+\.json/;
  const revision = await p.evaluate(
    async () => (await (await fetch('../../data/manifest.json')).json()).revision,
  );
  for (const body of [
    { revision: 'obsolete', rows: [] },
    { revision, rows: null },
  ]) {
    await p.route(pattern, (r) => r.fulfill({ json: body }));
    if (body.rows === null) await $('[data-action=retry]').tap();
    else await $('#submit').tap();
    await $('#retry-box:not([hidden])').waitFor();
    await p.waitForFunction(() => document.querySelector('#game-status').textContent.includes('未作答错'));
    assert.equal(await $('#points').innerText(), '0');
    await p.unroute(pattern);
  }
  await p.setViewportSize({ width: 800, height: 360 });
  await $('[data-action=retry]').tap();
  await p.waitForFunction(() => document.querySelector('#points')?.textContent === '10');
  await p.goto(base + 'search/');
  const stalled = '**/data/search/meta.bin*';
  let release;
  const hold = new Promise((r) => {
    release = r;
  });
  await p.route(stalled, async (r) => {
    await hold;
    await r.abort().catch(() => {});
  });
  await $('#query').fill('李白');
  const start = Date.now();
  await $('#query').press('Enter');
  await $('[data-retry]').waitFor();
  const elapsed = Date.now() - start;
  release();
  await p.unroute(stalled);
  assert(elapsed <= 12000, 'search timeout ' + elapsed);
  await $('[data-retry]').click();
  await $('.person-row').waitFor();
  assert.deepEqual(errors, []);
  console.log(
    'Fallbacks, long poem, transfer, evidence changes, concurrent import, retry and timeouts passed',
    elapsed,
    'ms',
  );
} finally {
  await browser.close();
  server.close();
}
