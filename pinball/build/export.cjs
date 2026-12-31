/* Build step 1: node export.cjs <work folder> <comet|orbit|manor>. Draws everything printed on that machine, in a real browser, and writes it as pictures plus table.json. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), [work, id] = process.argv.slice(2), out = path.join(work, id); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), p = await b.newPage(); p.on('pageerror', e => { console.log(e.stack.slice(0, 600)); process.exit(1); });
  await p.route('**/js/main.js', r => r.abort()); await p.goto('file://' + path.resolve(__dirname, '../index.html')); for (const f of ['print', 'print-' + id]) await p.addScriptTag({ path: path.join(__dirname, f + '.js') });
  await p.evaluate(() => Promise.all(['400 40px Shrikhand', '400 40px "Bowlby One"', 'italic 800 40px "Exo 2"', '800 40px "Grenze Gotisch"', '500 16px Rubik'].map(f => document.fonts.load(f))));
  const names = await p.evaluate(id => { window.OUT = Print.all(id); return Object.keys(OUT); }, id);
  for (const n of names) { const u = await p.evaluate(n => OUT[n].toDataURL('image/png'), n); fs.writeFileSync(path.join(out, n + '.png'), Buffer.from(u.split(',')[1], 'base64')); }
  fs.writeFileSync(path.join(out, 'table.json'), JSON.stringify(await p.evaluate(id => Print.table(id), id))); console.log(names.join(' ')); await b.close();
})();
