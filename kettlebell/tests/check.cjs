// ABC kettlebell log checks. Run from anywhere with Node and Playwright installed:
//   node kettlebell/tests/check.cjs [folder for screenshots]
// Serves the repository the way GitHub Pages does, then logs a session in a chosen order, edits, deletes, backs up,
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
  const go = (p, t) => p.click('#nav-' + t);
  const entries = p => p.locator('#log li').count();

  // Swings, then ABC, then the rest; the order changes before and during the session, and a reload interrupts it
  const order = s => p.locator(s).allInnerTexts(), live = '#exs .card h3', plan = '#exs .pick b';
  const [c, p] = await device(); await p.clock.install(); await p.goto(url);
  assert(await p.isVisible('#w-up')); await shot(p, 'first'); await p.click('#tr-go');
  assert.deepEqual(await order(plan), ['Kettlebell swing', 'ABC', 'Pull-up', 'Bench press']);
  await shot(p, 'empty');
  await p.click('#m-3-up'); assert.deepEqual(await order(plan), ['Kettlebell swing', 'ABC', 'Bench press', 'Pull-up']);
  await p.click('#m-3-up'); await p.reload(); await go(p, 'train'); assert.deepEqual(await order(plan), ['Kettlebell swing', 'ABC', 'Pull-up', 'Bench press']);
  for (let i = 0; i < 7; i++) await p.click('#t-dn');
  assert.equal(await p.textContent('#start'), 'Start session'); await p.click('#start');
  assert.deepEqual(await order(live), ['Kettlebell swing', 'ABC', 'Pull-up', 'Bench press']);
  await p.click('[data-log="0"]'); await p.clock.runFor(5000); assert.equal(await p.textContent('#b-l'), 'rest');
  await shot(p, 'session');
  await p.click('#tweak'); await p.click('#t-up'); await p.click('#t-dn');
  await p.click('#start'); await p.clock.runFor(70000); assert.equal(await p.textContent('#cnt'), '1'); assert.equal(await p.textContent('#b-l'), 'next round');
  await shot(p, 'running');
  await p.click('#m-3-up'); assert.deepEqual(await order(live), ['Kettlebell swing', 'ABC', 'Bench press', 'Pull-up']); assert.equal(await p.textContent('#cnt'), '1');
  await p.click('#minus'); await p.reload(); assert.equal(await p.textContent('#cnt'), '0');
  await p.clock.runFor(125000); assert.match(await p.textContent('#abc'), /Done/);
  await p.fill('#x-2-kg', '62,5'); await p.click('[data-log="2"]'); await p.click('[data-log="2"]'); await p.click('[data-log="3"]');
  await shot(p, 'after');
  await p.click('#fin'); await p.click('#e-8'); await p.fill('#f-note', '<b>good</b>'); await p.click('#fsave');
  assert.match(await p.innerText('#tr'), /Trained today[\s\S]*ABC\s+2 rounds/); await go(p, 'progress');
  const names = () => p.locator('#log li:first-child dt').allInnerTexts();
  assert.deepEqual(await names(), ['Kettlebell swing', 'ABC', 'Bench press', 'Pull-up']);
  assert.deepEqual(await order(plan), ['Kettlebell swing', 'ABC', 'Pull-up', 'Bench press']);
  assert.equal(await entries(p), 1); await p.reload(); await go(p, 'progress'); assert.equal(await entries(p), 1);
  assert.match(await p.innerText('#log'), /2 rounds with 2×16 kg[\s\S]*2 sets of 8 × 62.5 kg[\s\S]*<b>good<\/b>/);
  await shot(p, 'logged');
  // Edit, add a past session, delete and undo
  await p.click('#log [data-edit]'); await p.fill('#fx-2-sets', '8, 8, 7'); await p.click('#fsave'); assert.match(await p.innerText('#log'), /8, 8, 7/);
  assert.deepEqual(await names(), ['Kettlebell swing', 'ABC', 'Bench press', 'Pull-up']);
  await p.click('#past'); await p.fill('#f-rounds', '12'); await p.fill('#f-date', '2026-12-01'); await p.click('#fsave'); assert.equal(await entries(p), 2);
  await p.locator('#log [data-edit]').first().click(); await p.click('#fdel'); assert.equal(await entries(p), 1); await p.click('#tundo'); assert.equal(await entries(p), 2);
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'page is wider than the screen');

  await go(p, 'train');
  // ABC first starts its clock at once; without ABC the session has none until it is added
  await p.click('#m-1-up'); assert.equal(await p.textContent('#start'), 'Start ABC'); await p.click('#start'); assert(await p.isVisible('#clk')); await p.click('#fin'); await p.click('#fdrop');
  await p.click('#p-0'); assert.equal(await p.textContent('#start'), 'Start session'); await p.click('#start'); assert.equal(await p.locator('#abc').count(), 0);
  await p.click('.more [data-add]'); assert.equal(await p.locator('#abc #start').count(), 1); await p.click('#fin'); await p.click('#fdrop');

  // A phone that used the version before ABC was a step, in the middle of a session
  const [, o] = await device(); await o.addInitScript(() => { if (localStorage.length) return;
    const e = (name, type) => ({ name, type, unit: 'rep', bells: 1, sides: false, reps: 5, kg: 20, on: true }), lib = [e('Pull-up', 'bw'), e('Bench press', 'bar'), e('Kettlebell swing', 'kb')];
    localStorage.setItem('abc-log-v1', JSON.stringify({ set: { bells: 2, l: 20, r: 20, mode: 'emom', every: 60, target: 12, auto: true, sound: true, screen: true }, lib, form: null, view: 'ABC',
      live: { began: new Date().toISOString(), rest: 0, abc: { acc: 90000, run: 0, done: 1, seen: 1, end: false }, ex: lib.map(x => ({ ...x, sets: [{ reps: 5, kg: 20 }] })) } }));
    localStorage.setItem('abc-log-sessions-v1', JSON.stringify({ a: { kind: 'session', at: '2026-12-30T10:00:00Z', secs: 60, rpe: 7, note: '', abc: { rounds: 9, bells: 2, l: 20, r: 20, secs: 540 }, ex: [] } })); });
  await o.goto(url); assert.equal(await o.textContent('#cnt'), '1'); assert.equal(await o.locator('.sets button').count(), 3);
  await o.click('#fin'); await o.click('#fsave'); assert.equal(await entries(o), 2); await go(o, 'train');
  assert.deepEqual(await o.locator('#exs .pick b').allInnerTexts(), ['Kettlebell swing', 'ABC', 'Pull-up', 'Bench press']);

  // Daily goals: count, tick, change the goal, correct an earlier day, count while training, start again at midnight
  const water = async () => await p.textContent('#wn') + ' ' + await p.textContent('#wof');
  await go(p, 'today');
  for (let i = 0; i < 3; i++) await p.click('#w-up'); await p.click('#w-dn'); assert.equal(await water(), '2 of 8 glasses');
  await p.click('#str'); assert.match(await p.textContent('#str'), /Done today/);
  await p.click('#goal'); await p.fill('#f-goal', '3'); await p.click('#fsave'); assert.equal(await water(), '2 of 3 glasses');
  await p.click('#d-1'); await p.fill('#f-water', '5'); await p.selectOption('#f-stretch', 'true'); await p.click('#fsave');
  assert.match(await p.getAttribute('#d-1', 'aria-label'), /5 of 3 glasses, stretches done, no training/); assert.match(await p.textContent('#str'), /2 days in a row/);
  await go(p, 'train'); await p.click('#start'); assert(await p.isHidden('#nav')); await p.click('#wq'); assert.match(await p.textContent('#wq'), /3\/3/); await shot(p, 'training'); await p.click('#fin'); await p.click('#fdrop'); assert(await p.isVisible('#nav'));
  await p.reload(); assert.equal(await water(), '3 glasses, goal met, 2 days in a row'); await shot(p, 'goals');
  await go(p, 'progress'); await p.click('[data-view="Water"]'); assert.match(await p.innerText('#prog'), /In a row now\s+2 days[\s\S]*5 glasses/); await shot(p, 'water'); await p.click('[data-view="Stretches"]'); assert.match(await p.innerText('#prog'), /Longest run\s+2 days/);
  await go(p, 'today'); await p.clock.fastForward(24 * 3600 * 1000); await p.clock.runFor(400); assert.equal(await water(), '0 of 3 glasses'); assert.equal(await p.getAttribute('#str', 'aria-pressed'), 'false'); assert.match(await p.getAttribute('#d-1', 'aria-label'), /3 of 3 glasses, stretches done, trained/);
  await go(p, 'progress');

  // Backup, then restore on another device; a second restore adds nothing and a wrong file is refused
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#backup')]), file = await d.path();
  const [c2, q] = await device(); await q.goto(url); await go(q, 'progress');
  const put = b => q.setInputFiles('#file', { name: 'b.json', mimeType: 'application/json', buffer: b });
  await put(fs.readFileSync(file)); await q.waitForSelector('#log li'); assert.equal(await entries(q), 2); assert.deepEqual(await q.evaluate(() => Object.values(Store.days()).map(d => [d.water, d.stretch])).then(x => x.sort()), [[3, true], [5, true]]);
  await q.evaluate(() => Store.restore(JSON.stringify({ app: 'abc-kettlebell-log', version: 1, sessions: {} })));
  await put(fs.readFileSync(file)); await q.waitForFunction(() => /already here/.test(tmsg.textContent)); assert.equal(await entries(q), 2);
  await put(Buffer.from('{"a":1}')); await q.waitForFunction(() => /isn’t a backup/.test(tmsg.textContent)); assert.equal(await entries(q), 2);

  // Offline: caches refill after being cleared, then the app opens with no server at all
  await q.evaluate(() => navigator.serviceWorker.ready); await q.reload();
  await q.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); }); await q.reload();
  await q.waitForFunction(async () => { const k = (await caches.keys()).find(k => k.startsWith('kettlebell-')); return k && (await (await caches.open(k)).keys()).length >= 11; });
  assert.deepEqual(errors, []);
  await new Promise(r => { server.close(r); server.closeAllConnections(); });
  await q.reload(); assert.equal(await entries(q), 2); assert(await q.evaluate(() => document.fonts.load('800 30px "Saira Extra Condensed"').then(f => f.length)));
  await go(q, 'train'); await q.click('#start'); assert(await q.isVisible('#abc #start'));
  console.log('All checks passed'); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
