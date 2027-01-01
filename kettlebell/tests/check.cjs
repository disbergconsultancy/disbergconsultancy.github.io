// ABC kettlebell log checks. Run from anywhere with Node and Playwright installed:
//   node kettlebell/tests/check.cjs [folder for screenshots]
// Serves the repository the way GitHub Pages does, then logs a session, reloads, edits, deletes, backs up,
// restores on a second device, and opens the app offline after another app has cleared its cache.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '../..'), SHOTS = process.argv[2];
const TYPES = { '.html': 'text/html', '.svg': 'image/svg+xml', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
(async () => {
  const server = http.createServer((q, r) => {
    let f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f.endsWith('/')) f += 'index.html';
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f));
  });
  await new Promise(r => server.listen(0, r));
  const url = `http://localhost:${server.address().port}/kettlebell/`, browser = await chromium.launch(), errors = [];
  const device = async (o = {}) => { const c = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, ...o }), p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errors.push(e.message)); p.on('requestfailed', q => errors.push('failed ' + q.url())); return [c, p]; };
  const shot = (p, n) => SHOTS && p.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: true });
  const entries = p => p.locator('#log li').count();

  // A session with ABC and two other exercises, interrupted by a reload
  const [c, p] = await device(); await p.clock.install(); await p.goto(url);
  await shot(p, 'empty');
  for (let i = 0; i < 7; i++) await p.click('#t-dn');
  await p.click('#start'); await p.clock.runFor(70000); assert.equal(await p.textContent('#cnt'), '1');
  await p.click('#minus'); await p.reload(); assert.equal(await p.textContent('#cnt'), '0');
  await p.clock.runFor(125000); assert.match(await p.textContent('#stage'), /ABC done/);
  await p.click('[data-log="0"]'); await p.fill('#x-1-kg', '62,5'); await p.click('[data-log="1"]'); await p.click('[data-log="1"]');
  await p.click('#fin'); await p.click('#e-8'); await p.fill('#f-note', '<b>good</b>'); await p.click('#fsave');
  assert.equal(await entries(p), 1); await p.reload(); assert.equal(await entries(p), 1);
  assert.match(await p.innerText('#log'), /2 rounds with 2×16 kg[\s\S]*2 sets of 8 × 62.5 kg[\s\S]*<b>good<\/b>/);
  await shot(p, 'logged');
  // Edit, add a past session, delete and undo
  await p.click('#log [data-edit]'); await p.fill('#fx-0-sets', '8, 8, 7'); await p.click('#fsave'); assert.match(await p.innerText('#log'), /8, 8, 7/);
  await p.click('#past'); await p.fill('#f-rounds', '12'); await p.fill('#f-date', '2026-12-01'); await p.click('#fsave'); assert.equal(await entries(p), 2);
  await p.locator('#log [data-edit]').first().click(); await p.click('#fdel'); assert.equal(await entries(p), 1); await p.click('#tundo'); assert.equal(await entries(p), 2);
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'page is wider than the screen');

  // Backup, then restore on another device; a second restore adds nothing and a wrong file is refused
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#backup')]), file = await d.path();
  const [c2, q] = await device(); await q.goto(url);
  const put = b => q.setInputFiles('#file', { name: 'b.json', mimeType: 'application/json', buffer: b });
  await put(fs.readFileSync(file)); await q.waitForSelector('#log li'); assert.equal(await entries(q), 2);
  await put(fs.readFileSync(file)); await q.waitForFunction(() => /already here/.test(tmsg.textContent)); assert.equal(await entries(q), 2);
  await put(Buffer.from('{"a":1}')); await q.waitForFunction(() => /isn’t a backup/.test(tmsg.textContent)); assert.equal(await entries(q), 2);

  // Offline: caches refill after being cleared, then the app opens with no server at all
  await q.evaluate(() => navigator.serviceWorker.ready); await q.reload();
  await q.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); }); await q.reload();
  await q.waitForFunction(async () => { const k = (await caches.keys()).find(k => k.startsWith('kettlebell-')); return k && (await (await caches.open(k)).keys()).length >= 11; });
  assert.deepEqual(errors, []);
  await new Promise(r => { server.close(r); server.closeAllConnections(); });
  await q.reload(); assert.equal(await entries(q), 2); assert(await q.evaluate(() => document.fonts.load('800 30px "Saira Extra Condensed"').then(f => f.length)));
  await q.click('#start'); assert(await q.isVisible('#clk'));
  console.log('All checks passed'); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
