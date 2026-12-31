// Run only when changing the master WebP maps. Build servers use the
// committed derivatives and do not need a browser. Use the same luminance
// transforms as the desktop renderer before making the smaller atlas.
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright');
const { buildSync } = require('esbuild');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const p = await browser.newPage();
    await p.context().setOffline(true);
    const entry = `
      import { textures, loadFinishes } from '../src/engine/finish.js';
      window.prepare = async (names) => {
        await loadFinishes();
        const out = {};
        for (const name of names) {
          const image = textures[name].image;
          const canvas = document.createElement('canvas');
          canvas.width = name === 'sky' ? 2048 : name === 'tile' ? 640 : 512;
          canvas.height = Math.round(canvas.width * image.height / image.width);
          const g = canvas.getContext('2d');
          g.imageSmoothingEnabled = true;
          g.imageSmoothingQuality = 'high';
          g.drawImage(image,0,0,canvas.width,canvas.height);
          out[name] = canvas.toDataURL('image/webp', name === 'sky' ? .86 : .84);
          if (!out[name].startsWith('data:image/webp;base64,')) throw Error('Need WebP encoding');
        }
        return out;
      };
    `;
    const code = buildSync({
      stdin: { contents: entry, resolveDir: __dirname },
      bundle: true,
      write: false,
    });
    await p.addScriptTag({ content: code.outputFiles[0].text });
    const original = fs.readFileSync('assets/textures/surfaces.json');
    const maps = await p.evaluate((names) => window.prepare(names), Object.keys(JSON.parse(original)));
    const source = createHash('sha256').update(original).digest('hex');
    fs.writeFileSync('assets/textures/surfaces-mobile.json', JSON.stringify({ source, maps }) + '\n');
    console.log(
      'Mobile WebP maps prepared',
      Object.keys(maps).length,
      'maps,',
      Buffer.byteLength(JSON.stringify(maps)),
      'base64 bytes',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
