/* Build step 1: node export.cjs <out folder>. Draws everything printed on the table, in a real browser, and writes it as pictures plus table.json. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] }), p = await b.newPage(); p.on('pageerror', e => { console.log(e.stack.slice(0, 600)); process.exit(1); });
  await p.addInitScript(() => localStorage.setItem('comet-rodeo.machine', '"orbit"')); await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForSelector('body.ready'); await p.addScriptTag({ path: path.join(__dirname, 'print.js') });
  const names = await p.evaluate(() => { window.OUT = Print.all(); return Object.keys(OUT); });
  for (const n of names) { const u = await p.evaluate(n => OUT[n].toDataURL('image/png'), n); fs.writeFileSync(path.join(out, n + '.png'), Buffer.from(u.split(',')[1], 'base64')); }
  fs.writeFileSync(path.join(out, 'table.json'), JSON.stringify(await p.evaluate(() => Print.table()))); console.log(names.join(' ')); await b.close();
})();
