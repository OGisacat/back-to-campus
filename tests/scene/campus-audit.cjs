const { chromium } = require('playwright'),
  fs = require('fs'),
  esbuild = require('esbuild');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1140, height: 660 } });
    p.on('console', (m) => {
      if (m.type() !== 'warning') console.log(m.text().slice(0, 500));
    });
    p.on('pageerror', (e) => console.log(e.message));
    await p.setContent(
      '<canvas id="main"></canvas><div id="move"><i id="stick"></i></div><button id="rise"></button><button id="fall"></button>',
    );
    const js = esbuild.buildSync({
      stdin: { contents: fs.readFileSync('tests/scene/audit-world.js', 'utf8'), resolveDir: __dirname },
      bundle: true,
      minify: true,
      format: 'iife',
      write: false,
    });
    await p.addScriptTag({ content: js.outputFiles[0].text });
    const res = await p.evaluate(({event,modern}) => window.scan(.167,event,modern), {
      event: process.env.FESTIVAL==='1', modern: process.env.COURT==='2016',
    });
    if (process.env.AUDIT_OUT) fs.writeFileSync(process.env.AUDIT_OUT, JSON.stringify(res));
    console.log(
      'visited',
      res.total,
      'spot errors',
      res.spots.length,
      'room errors',
      res.rooms.length,
      'stairs',
      res.stairs.length,
      'geometry',
      res.errors.length,
      'people',
      res.people.length,
    );
    console.log(
      'Door approaches',
      res.approaches,
      'grille routes',
      res.grilleApproaches,
      'net crossings sampled',
      res.netChecks,
    );
    assert(
      res.total > 1900000 &&
        res.count > 32000 &&
        res.grilleApproaches === 180 &&
        res.approaches >= 432 &&
        res.netChecks > 40,
    );
    for (const k of ['spots', 'rooms', 'stairs', 'errors', 'people', 'falls', 'doorErrors', 'activityErrors']) {
      assert.equal(res[k].length, 0, k + ': ' + JSON.stringify(res[k].slice(0, 6)));
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
