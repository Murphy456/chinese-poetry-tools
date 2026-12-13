import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { base, server } from './v25-preview.mjs';
const engine = process.env.ENGINE || 'chromium';
const browser = await { chromium, firefox, webkit }[engine].launch({
  ...(engine === 'chromium' && process.env.CHROMIUM_EXECUTABLE_PATH
    ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH }
    : {}),
});
const errors = [];
const width = Number(process.env.WIDTH || 360);
const p = await browser.newPage({
  viewport: { width, height: width > 760 ? 900 : 800 },
  colorScheme: 'dark',
  reducedMotion: 'reduce',
  hasTouch: true,
});
p.setDefaultTimeout(process.env.SITE_URL ? 30000 : 8000);
p.on('pageerror', (e) => errors.push(String(e)));
const $ = (s) => p.locator(s).first();
const go = async (path) => {
  await p.goto(base + path);
  await $('#main').waitFor();
};
const step = (message) => {
  assert.deepEqual(errors, []);
  console.log(engine, browser.version(), message);
};
try {
  await go('');
  assert.equal(await $('html').getAttribute('data-t'), 'dark');
  await $('#appearance').focus();
  await p.keyboard.press('Enter');
  await $('[data-theme=light]').click();
  await p.waitForFunction(() => document.activeElement.id === 'appearance');
  await go('style-guide/');
  assert.equal(await $('html').getAttribute('data-t'), 'light');
  await $('#appearance').click();
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => document.activeElement.id === 'appearance');
  step('主题与焦点');

  const requests = [];
  p.on('request', (r) => requests.push(r.url()));
  await go('');
  for (const a of await p.locator('.tool-card').all()) assert.ok((await a.boundingBox()).y < 800);
  assert.equal(await p.locator('.tool-card').count(), 2);
  await $('.today [data-save]').waitFor();
  assert(!requests.some((u) => /data\/(search|poems|game|names|chars)/.test(u)));
  assert.equal(requests.filter((u) => u.includes('/daily/')).length, 1);
  await $('.today [data-save]').click();
  await $('#open-favorites').click();
  await $('.saved-item').waitFor();
  step('首页与当天作品收藏');

  await $('#favorite-kind').selectOption('poem:');
  await $('#favorite-text').fill('不存在的检索内容');
  await $('#no-match').waitFor();
  await $('#favorite-text').fill('');
  const pack = await p.evaluate(() => ({
    version: 2,
    items: JSON.parse(localStorage.getItem('shijian:favorites:v1')),
    game: { history: [], pending: [], review: [] },
  }));
  await $('[data-remove]').click();
  const file = {
    name: 'combined.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(pack)),
  };
  await $('#import-local').setInputFiles(file);
  await $('#cancel-merge').click();
  assert.equal(await p.locator('.saved-item').count(), 0);
  await $('#import-local').setInputFiles(file);
  await $('#merge').click();
  await $('.saved-item').waitFor();
  assert.equal(await p.evaluate(() => localStorage.getItem('shijian:practice:v1')), null);
  step('综合备份仅恢复收藏');
  for (const [q, first] of [
    ['李白', 'people'],
    ['山居秋暝', 'titles'],
    ['月', 'lines'],
    ['松间照', 'lines'],
  ]) {
    await go('search/?q=' + q);
    await $('[data-group]').waitFor();
    assert.equal(await $('[data-group]').getAttribute('data-group'), first, q);
    if (q === '李白') assert((await $('.person-row').boundingBox()).y < 800);
  }
  await $('.work-foot a').click();
  await $('#verse mark').waitFor();
  await $('[data-font="large"]').click();
  await $('[data-reading="traditional"]').click();
  await p.waitForFunction(() => document.querySelector('[data-reading=traditional]').ariaPressed === 'true');
  await $('#verse mark').waitFor();
  await $('#pick').click();
  await p.locator('#letters button').filter({ hasText: '月' }).first().click();
  assert((await $('#pick-result a[href*="play"]').getAttribute('href')).includes(encodeURIComponent('月')));
  await p.goBack();
  await $('.work-foot a').waitFor();
  step('按意图查诗、原作切换与返回');

  await go('naming/');
  await $('.name-card').waitFor();
  await $('[name=surname]').fill('欧阳');
  await $('#naming-form [type=submit]').click();
  await p.waitForFunction(() => document.querySelector('.name-card h3').textContent.startsWith('欧阳'));
  const firstName = await $('.name-card h3').innerText();
  await $('[data-compare]').click();
  assert(await $('#compare-now').isDisabled());
  await $('#naming-pagination [data-batch=next]').click();
  const secondBatch = await $('.name-card h3').innerText();
  for (let i = 0; i < 4; i++) await p.locator('#naming-results [data-compare]').nth(i).click();
  assert.equal(await p.locator('[data-compare][aria-pressed=true]').count(), 3);
  await $('#compare-now').click();
  assert.equal(await p.locator('#comparison [data-drop]').count(), 4);
  assert((await $('#comparison').innerText()).includes(firstName));
  assert(!(await p.evaluate(() => localStorage.getItem('shijian:compare:v1'))).includes('欧阳'));
  await $('#comparison a[href*="/poem/"]').click();
  await $('#verse').waitFor();
  await p.goBack();
  await $('#comparison [data-drop]').waitFor();
  await $('#back-to-names').click();
  assert.equal(await $('.name-card h3').innerText(), secondBatch);
  await go('naming/');
  await $('.name-card').waitFor();
  assert.equal(await $('[name=surname]').inputValue(), '');
  await $('#compare-now').click();
  assert.equal(await p.locator('#comparison [data-drop]').count(), 4);
  await $('#clear-compare').click();
  await $('.name-card').waitFor();
  step('跨批次对比、四项上限、原作返回与重开隐私');

  await go('feihua/?char=月&length=5&position=2');
  await $('.line-card').waitFor();
  assert.equal(await $('#char-input').inputValue(), '月');
  await go('feihua/play/?char=月');
  await $('[data-mode=free]').waitFor();
  for (const mode of ['free', 'timed', 'duel', 'daily'])
    assert(await $('[data-mode=' + mode + ']').isVisible());
  await $('[data-mode=free]').click();
  assert.equal(await $('#setup input[name=char]').inputValue(), '月');
  await $('#start').click();
  await $('#game-input').fill('明月松间照');
  await $('#game-input').dispatchEvent('compositionstart');
  await $('#game-input').press('Enter');
  assert.equal(await $('#points').innerText(), '0');
  await $('#game-input').dispatchEvent('compositionend');
  await $('#game-input').press('Enter');
  await p.waitForFunction(() => document.querySelector('#points')?.textContent === '10');
  await $('[data-action=end]').click();
  await $('#dialog-ok').click();
  await $('[data-recap=free]').waitFor();
  assert((await $('[data-recap]').innerText()).includes('独立接出 1 句'));
  await $('.game-line a[href*="/poem/"]').click();
  await $('#verse').waitFor();
  await p.goBack();
  await $('[data-recap=free]').waitFor();
  assert.equal(
    await p.evaluate(() => JSON.parse(localStorage.getItem('shijian:practice:v1')).history.length),
    1,
  );
  step('旧链接、输入法、月字局得分、复盘与原作往返');
} finally {
  await browser.close();
  server.close();
}
