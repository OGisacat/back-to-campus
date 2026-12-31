// Rebuild the fallback photographs from this project's own scene.
// Run npm run build first. No browser screenshots or external assets are imported.
const fs = require('node:fs'),
  path = require('node:path');
const { chromium } = require('playwright');
const esbuild = require('esbuild');
async function render() {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 790 } });
    page.on('pageerror', (e) => console.error(e));
    page.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 200));
    });
    const font = fs.readFileSync('assets/fonts/brush.woff2').toString('base64');
    await page.setContent(
      '<!DOCTYPE html><html lang="zh-CN"><style>@font-face{font-family:Brush;src:url(data:font/woff2;base64,' +
        font +
        ') format("woff2")}</style><body style="margin:0"><canvas id="main"></canvas><div id="move"></div><div id="stick"></div><div id="rise"></div><div id="fall"></div></body></html>',
    );
    const entry = `
    import {world} from '../src/engine/world.js';
    import {movement} from '../src/engine/move.js';
    import {spots} from '../src/ui/spots.js';
    import festivalViews from '../src/grounds/festival-views.json';
    const views = new Map(spots.map(s => [s.id, { id:s.id, pose:s.pose, festival:s.id==='anniversary' }]));
    for (const [id, variant] of Object.entries(festivalViews)) {
      views.set(variant.image, { id, pose:variant.pose || views.get(id).pose, festival:true });
    }
    window.positions=[...views.keys()];
    window.init=async()=>{
      await document.fonts.load('180px Brush');
      const canvas=document.querySelector('canvas'),stage=await world(canvas);
      const m=movement(stage.kit.walls,()=>true,()=>{});
      // Print the gate to the left of the inset portrait. A small off-axis
      // shift keeps the façade level without needing to rotate the viewer.
      window.cardBanner=()=>{
        stage.resize();
        stage.lens(0.445);
        stage.ceremony(false);
        stage.schoolmates(true);
        m.place([-2.417,134.56,0.042,0.181,0]);
        const camera=stage.camera;
        camera.projectionMatrix.elements[8] += 0.265;
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
        stage.render(m.getView(),1.5,0,0.155,false);
        const print=document.createElement('canvas');
        print.width=1035;
        print.height=264;
        const g=print.getContext('2d');
        g.imageSmoothingQuality='high';
        g.drawImage(canvas,0,0,print.width,print.height);
        return print.toDataURL('image/webp',.76).split(',')[1];
      };
      window.take=(key,sunset=false)=>{
       const view=views.get(key);
       stage.ceremony(view.festival);
       stage.bank(view.festival || view.id==='livingwall');
       m.place(view.pose);
       stage.schoolmates(true);
       stage.render(m.getView(),1.5,0,sunset?1:0,false);
       return canvas.toDataURL('image/webp',.80).split(',')[1]
      }
    };`;
    const r = esbuild.buildSync({
      stdin: { contents: entry, resolveDir: __dirname },
      bundle: true,
      minify: true,
      write: false,
      format: 'iife',
    });
    await page.addScriptTag({ content: r.outputFiles[0].text });
    await page.evaluate(() => window.init());
    const keys = process.argv.includes('--card') ? [] : await page.evaluate(() => window.positions);
    fs.mkdirSync('assets/tour', { recursive: true });
    for (let key of keys) {
      const content = await page.evaluate((id) => window.take(id, ['cheng', 'walk', 'yi'].includes(id)), key);
      const bytes = Buffer.from(content, 'base64');
      if (bytes.length < 8000 || bytes.toString('ascii', 8, 12) !== 'WEBP')
        throw new Error('Invalid image for ' + key);
      fs.writeFileSync(path.join('assets/tour', (key === 'terrace' ? 'dining' : key) + '.webp'), bytes);
      console.log(key, bytes.length);
    }
    await page.setViewportSize({ width: 2070, height: 528 });
    const banner = Buffer.from(await page.evaluate(() => window.cardBanner()), 'base64');
    if (banner.length < 8000 || banner.toString('ascii', 8, 12) !== 'WEBP') throw new Error('Invalid gate banner');
    fs.mkdirSync('assets/cards', { recursive: true });
    fs.writeFileSync('assets/cards/gate.webp', banner);
    console.log('Card gate', banner.length);
  } finally {
    await browser.close();
  }
}
render().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
