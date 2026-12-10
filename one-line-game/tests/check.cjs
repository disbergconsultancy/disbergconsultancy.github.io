// One Line invariant checks. Run from anywhere with Node and Playwright installed:
//   node one-line-game/tests/check.cjs [seconds]
// The game plays itself through random worlds on a fake clock. Every frame must satisfy:
//   1. the line is one stroke per stretch of ground (only gaps break it); flying loops come extra;
//   2. no object had to be drawn on its own because it could not be spliced in ("conflicts");
//   3. no two different objects' lines cross (the walker's own death frame excepted).
// It also checks that Line Studio's "Play with it" hand-off reaches the game.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SECONDS = +(process.argv[2] || 90);
const TYPES = { '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json', '.js': 'text/javascript' };

(async () => {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 900, height: 560 } });
  await page.route('http://game.test/**', r => {
    const f = path.join(ROOT, new URL(r.request().url()).pathname);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'text/plain', body: fs.readFileSync(f) });
  });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.clock.install();
  await page.goto('http://game.test/index.html#test');
  await page.waitForFunction(() => window.oneLine && !document.getElementById('go').disabled);
  await page.evaluate(() => { document.getElementById('card').classList.add('hidden'); oneLine.start(); oneLine.G.auto = true; });
  const fail = [], seen = new Set();
  let frames = 0, deaths = 0;
  for (let ms = 0; ms < SECONDS * 1000; ms += 50) {
    await page.clock.runFor(50); frames++;
    const s = await page.evaluate(() => {
      const w = oneLine.world(), G = oneLine.G;
      G.obs.forEach(o => o.def && (window.__seen = (window.__seen || new Set()).add(o.def.name)));
      return { runs: w.runs.length, gaps: w.gaps.filter(g => g.b > w.runs[0][0][0] && g.a < w.runs[w.runs.length - 1].at(-1)[0]).length,
        conflicts: w.conflicts, crossings: G.dead ? [] : w.crossings().map(c => c.join(' x ')), dead: G.dead, state: G.state, seen: [...(window.__seen || [])] };
    });
    s.seen.forEach(n => seen.add(n));
    if (s.runs !== s.gaps + 1) fail.push(`${ms}ms: ${s.runs} strokes for ${s.gaps} gaps`);
    if (s.conflicts && !s.dead) fail.push(`${ms}ms: ${s.conflicts} object(s) could not be spliced into the line`);
    if (s.crossings.length) fail.push(`${ms}ms: lines cross: ${s.crossings.join(', ')}`);
    if (s.state === 'over') { deaths++; await page.evaluate(() => { oneLine.start(); oneLine.G.auto = true; }); }
  }
  // Studio hand-off
  await page.evaluate(() => localStorage.setItem('oneline-custom', JSON.stringify([{ name: 'testbump', role: 'decor', weight: 1, svg: '<svg xmlns="http://www.w3.org/2000/svg" data-ground="100" data-unit="0.5"><g data-key="a"><path class="line" d="M0 100 L10 100 Q20 60 30 100 L40 100"/></g></svg>' }])));
  await page.goto('http://game.test/index.html?again#test');
  await page.waitForFunction(() => window.oneLine && !document.getElementById('go').disabled);
  const custom = await page.evaluate(() => document.getElementById('msg').textContent.includes('testbump'));
  if (!custom) fail.push('a Line Studio drawing did not reach the game');
  await page.evaluate(() => localStorage.removeItem('oneline-custom'));
  await browser.close();
  console.log(`${frames} frames, ${deaths} walks ended, objects met: ${[...seen].sort().join(', ')}`);
  if (errors.length) fail.push(...errors.map(e => 'page error: ' + e));
  if (fail.length) { console.log('FAIL\n' + [...new Set(fail)].slice(0, 30).join('\n')); process.exit(1); }
  console.log('PASS: one line, no conflicts, no crossings');
})();
