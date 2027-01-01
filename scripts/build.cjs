const fs = require('node:fs'),
  esbuild = require('esbuild'),
  path = require('node:path');
const text = (file) => fs.readFileSync(file, 'utf8');
fs.mkdirSync('dist/tour', { recursive: true });
fs.mkdirSync('offline', { recursive: true });
// The MP verification file was issued for the public sharing domain.
// Serve only this file, byte-for-byte. Credentials stay in the Node runtime.
const wechatProof = 'MP_verify_W2Lxuv7FCRXYXTdw.txt';
fs.copyFileSync(path.join('assets/public', wechatProof), path.join('dist', wechatProof));
// A non-script reader gets the title for this build. The head script
// refreshes it before the 3D bundle and on each Kunming date boundary.
const { timelineTitle } = require('../src/shared/centennial.cjs');
const shareTitle = timelineTitle();
const invites = require('../src/shared/invites.json');
const cardMedia = {};
for (const { base } of invites) {
  for (const kind of ['cover', 'thumb', 'poster']) {
    const file = base + '-' + kind + '.jpg';
    const source = path.join('assets/cards', file);
    fs.copyFileSync(source, 'dist/' + file);
    if (kind !== 'cover')
      cardMedia[file] = 'data:image/jpeg;base64,' + fs.readFileSync(source).toString('base64');
  }
}
// Makers discovers the checked-in cloud-functions entry. Build a test copy
// outside both the public website and the provider's route directories.
esbuild.buildSync({
  entryPoints: ['cloud-functions/api/homecoming.js'],
  platform: 'node',
  target: ['node20'],
  bundle: true,
  format: 'esm',
  outfile: '.test-runtime/homecoming.mjs',
  legalComments: 'none',
});
esbuild.buildSync({
  entryPoints: ['cloud-functions/api/wechat.js'],
  platform: 'node',
  target: ['node20'],
  bundle: true,
  format: 'esm',
  outfile: '.test-runtime/wechat.mjs',
  legalComments: 'none',
});
esbuild.buildSync({
  entryPoints: ['cloud-functions/api/visits.js'],
  platform: 'node',
  target: ['node20'],
  bundle: true,
  format: 'esm',
  outfile: '.test-runtime/visits.mjs',
  legalComments: 'none',
});
const { createHash } = require('node:crypto');
const { schoolBase, schoolPath, thumbnailName } = require('../src/shared/school-address.cjs');
const schoolDir = path.join('dist', schoolPath.slice(1));
fs.mkdirSync(schoolDir, { recursive: true });
for (const folder of ['dist', schoolDir]) {
  // Legacy messages keep their square image after a change of the gate.
  for (const name of ['campus-steps.jpg',thumbnailName('campus')])
    fs.copyFileSync('assets/cards/campus-thumb.jpg', path.join(folder, name));
  fs.copyFileSync('assets/cards/favicon.ico',path.join(folder,'favicon.ico'));
  fs.copyFileSync('assets/cards/apple-touch-icon.png', path.join(folder, 'apple-touch-icon.png'));
}
const assetDir = path.join(schoolDir, 'assets');
fs.mkdirSync(assetDir, { recursive: true });
const files = new Set();
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
function asset(key, bytes, extension) {
  const file = key + '-' + hash(bytes).slice(0, 16) + '.' + extension;
  files.add(file);
  fs.writeFileSync(path.join(assetDir, file), bytes);
  return schoolPath + '/assets/' + file;
}
function pack(key, maps, prepared) {
  const parts = [],
    entries = [];
  for (const [name, url] of Object.entries(maps)) {
    if (!/^data:image\/webp;base64,/.test(url)) throw Error('Unexpected texture ' + name);
    const bytes = Buffer.from(url.split(',')[1], 'base64');
    if (bytes.toString('ascii', 8, 12) !== 'WEBP') throw Error('Missing WebP header');
    entries.push([name, bytes.length]);
    parts.push(bytes);
  }
  const data = Buffer.concat(parts);
  return { url: asset(key, data, 'bin'), entries, length: data.length, prepared };
}
const originals = fs.readFileSync('assets/textures/surfaces.json');
const mobile = JSON.parse(text('assets/textures/surfaces-mobile.json'));
if (
  hash(originals) !== mobile.source ||
  Object.keys(mobile.maps).join() !== Object.keys(JSON.parse(originals)).join()
)
  throw Error('Surface set changed. Refresh mobile maps with npm run bake:mobile');
const packs = {
  mobile: pack('mobile', mobile.maps, true),
  full: pack('full', JSON.parse(originals), false),
};
function browserBundle(entry, web) {
  return esbuild.buildSync({
    entryPoints: [entry],
    define: {
      __PACKED_CAMPUS__: JSON.stringify(web),
      __CAMPUS_MAPS__: JSON.stringify(web ? packs : {}),
    },
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['es2020'],
    write: false,
    legalComments: 'none',
  }).outputFiles[0].text;
}
const runtime = browserBundle('src/app.js', true);
if (runtime.includes('data:image/webp;base64,UklGR') && runtime.length > 1800000)
  throw Error('Unsplit textures');
const url = asset('campus', Buffer.from(runtime), 'js');
const escapeScript = (s) => s.replace(/<\/script/gi, '<\\/script');
const css = (s) =>
  esbuild.transformSync(s, { loader: 'css', target: ['safari14', 'chrome88'], minify: true }).code;
for (const file of fs.readdirSync(assetDir)) {
  if (/^(?:campus|mobile|full)-[a-f0-9]{16}\.(?:js|bin)$/.test(file) && !files.has(file))
    fs.unlinkSync(path.join(assetDir, file));
}
fs.copyFileSync('assets/public/llms.txt', 'dist/llms.txt');
fs.copyFileSync('LICENSE', 'dist/LICENSE.txt');
// Start menu registration during the HTML download, before the 3D bundle.
const menu = esbuild.buildSync({
  entryPoints: ['src/sharing/wechat-menu.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2018'],
  write: false,
  legalComments: 'none',
});
// Settings shares the README introduction as plain text under its own heading.
function authorNote() {
  const intro = text('README.md').replace(/\r\n/g, '\n').split('## 写在前面\n')[1]?.split('\n## ')[0];
  if (!intro?.trim()) throw new Error('Missing introduction in README.md');
  return intro.trim().split(/\n\n+/).map(paragraph => {
    const plain = paragraph.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    return '<p>' + plain + '</p>';
  }).join('\n');
}
const markup = text('src/ui/template.html')
  .replace('/*OPENING*/', () => css(text('src/ui/opening.css')))
  .replace('/*WECHAT_MENU*/', () => menu.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
  .replace('<!--HOMECOMING-->', () => text('src/ui/homecoming.html'))
  .replace('<!--AUTHOR_NOTE-->', authorNote)
  .replace('CARD_GATE_WEBP', () => fs.readFileSync('assets/cards/gate.webp').toString('base64'))
  .replace('/*STYLE*/', () => css(text('src/ui/style.css') + '\n' + text('src/ui/homecoming.css') + '\n' + text('src/ui/board.css')))
  .replace('FONT_BASE64', () => fs.readFileSync('assets/fonts/brush.woff2').toString('base64'))
  .replace(
    '<!--CREDITS-->',
    () =>
      '<!--\n' +
      text('assets/licenses/Three-License.txt') +
      '\n' +
      text('assets/fonts/OFL.txt') +
      '\n' +
      text('src/alumni/alumni-art.js').split('*/')[0].slice(3) +
      '\n-->',
  );
function entryMarkup(web) {
  return markup
    .replace('<!--PREFETCH-->', () => (web ? '<link rel="preload" as="script" href="' + url + '">' : ''))
    .replace('/*BOOT*/', () => escapeScript(browserBundle('src/boot.js', web)))
    .replace('<!--APP-->', () =>
      web
        ? '<script id="campusEngine" defer src="' + url + '" onerror="window.campusBoot.retryEngine(this)"></script>'
        : '<script>' + escapeScript(browserBundle('src/app.js', false)) + '</script>',
    );
}
const online = entryMarkup(true);
function invitation(card, scoped = false, shell = online) {
  const metadata = {
    ...card,
    title: shareTitle,
    thumb: thumbnailName(card.base),
    public: schoolBase(),
    path: card.path === '/' ? '' : card.path,
  };
  const escape = (v) =>
    v.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const headEnd = shell.indexOf('</head>');
  const thumb = card.base + '-thumb.jpg';
  const localThumb = (scoped ? schoolPath : '') + '/' + metadata.thumb;
  // Use the same absolute square JPEG as the social card. The matching
  // local candidate keeps development previews independent of the site.
  const offline = shell !== online;
  return (
    shell
      .slice(0, headEnd)
      .replace('data-invite="gate"', 'data-invite="' + card.id + '"')
      .replace(/<link rel="icon" [^>]+>/, (localIcon) => offline ? localIcon :
        '<link rel="icon" type="image/jpeg" href="' + schoolPath + '/{{thumb}}">\n' +
        '<link rel="apple-touch-icon" sizes="180x180" href="' + schoolPath + '/apple-touch-icon.png">')
      .replace(/\{\{(title|desc|public|path|base|thumb|alt)\}\}/g, (_, key) => escape(metadata[key])) +
    (scoped
      ? shell.slice(headEnd).replace('href="/notes.html"', 'href="' + schoolPath + '/notes.html"')
      : shell.slice(headEnd)
    ).replace('CARD_THUMB_URL', () => offline ? cardMedia[thumb] : schoolBase() + '/' + metadata.thumb)
      .replace('CARD_LOCAL_IMAGE', () => offline ? '' : 'srcset="' + localThumb + ' 1x"')
  );
}
const body = invitation(invites[0]);
for (const card of invites.slice(1)) {
  const dir = path.join('dist', card.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), invitation(card));
}
const embedded = {};
const tourDir = 'assets/tour';
for (const name of fs.readdirSync(tourDir).filter((f) => f.endsWith('.webp'))) {
  const file = path.join(tourDir, name);
  const asset = name === 'dining.webp' ? 'terrace.webp' : name;
  embedded[path.basename(asset, '.webp')] =
    'data:image/webp;base64,' + fs.readFileSync(file).toString('base64');
  fs.copyFileSync(file, path.join('dist/tour', asset));
}
const spotIDs = Array.from(
  text('src/ui/spots.js').matchAll(/(?:^|[,{])\s*['"]?id['"]?\s*:\s*['"]([a-z]+)['"]/gm),
  (m) => m[1],
);
const festive = require('../src/grounds/festival-views.json');
const photos = [...spotIDs, ...Object.values(festive).map((v) => v.image)];
if (
  !spotIDs.length ||
  Object.keys(festive).some((id) => !spotIDs.includes(id)) ||
  photos.sort().join(',') !== Object.keys(embedded).sort().join(',')
)
  throw new Error('The rendered gallery and spots.js disagree. Run npm run render-tour first.');
// Incremental builds must retire renamed tour photos in both published
// paths. Only prune generated WebP entries after validating the catalogue.
for (const dir of ['dist/tour', 'dist/yuss121/tour']) {
  if (!fs.existsSync(dir)) continue;
  for (const file of fs.readdirSync(dir)) {
    const match = /^([a-z]+)\.webp$/.exec(file);
    if (match && !Object.hasOwn(embedded,match[1])) fs.unlinkSync(path.join(dir,file));
  }
}
// Serve actual files as well as the provider's bare-path rewrites. Some
// custom domains skip an exact rewrite when the URL contains a query string.
// Each entry must preserve the original query, including an empty opening=.
fs.mkdirSync('dist/map', { recursive: true });
for (const entry of ['index.html', 'map.html', 'map/index.html']) {
  fs.writeFileSync(path.join('dist', entry), body);
}
// Direct uploads only need the runtime routes. Including the repository's
// build settings here makes Makers rebuild a ZIP that contains no source.
const { rewrites, headers } = JSON.parse(text('edgeone.json'));
fs.writeFileSync('dist/edgeone.json', JSON.stringify({ rewrites, headers }, null, 2) + '\n');
fs.writeFileSync(
  'offline/云大附中-2012.html',
  invitation(invites[0], false, entryMarkup(false))
    .replace('id="tour-images">{}', () => 'id="tour-images">' + JSON.stringify(embedded))
    .replace('id="shareMedia">{}', () => 'id="shareMedia">' + JSON.stringify(cardMedia)),
);
console.log('dist/index.html', Buffer.byteLength(body), 'bytes');
console.log('offline/云大附中-2012.html', fs.statSync('offline/云大附中-2012.html').size, 'bytes');
const makeNotes = require('./references.cjs');
fs.writeFileSync('dist/notes.html', makeNotes(false));
// Help pages, images and invitation paths also work under the school directory.
// Preserve the exact query string that WeChat signed on entry.
fs.cpSync('dist/tour', path.join(schoolDir, 'tour'), { recursive: true });
for (const card of invites) {
  const dir = path.join(schoolDir, card.path);
  fs.mkdirSync(dir, { recursive: true });
  const page = invitation(card, true);
  fs.writeFileSync(path.join(dir, 'index.html'), page);
  if (card.id === 'gate') {
    fs.mkdirSync(path.join(dir, 'map'), { recursive: true });
    for (const alias of ['map.html', 'map/index.html']) fs.writeFileSync(path.join(dir, alias), page);
  }
  for (const kind of ['thumb', 'poster', 'cover']) {
    const img = card.base + '-' + kind + '.jpg';
    fs.copyFileSync(path.join('assets/cards', img), path.join(schoolDir, img));
  }
}
fs.copyFileSync(path.join('assets/public', wechatProof), path.join(schoolDir, wechatProof));
fs.writeFileSync(path.join(schoolDir, 'notes.html'), makeNotes(false, schoolPath));
fs.writeFileSync('offline/云大附中-复原依据.html', makeNotes(true));
// This standalone page must not inherit the campus menu or enter its bundles.
fs.writeFileSync(
  path.join(schoolDir, 'wx-moments.html'),
  text('src/sharing/wx-moments.html')
    .replace('/*MOMENTS*/', () => escapeScript(text('src/sharing/wx-moments.js')))
    .replaceAll('{{campus}}', schoolBase())
    .replaceAll('{{gate}}', thumbnailName('campus'))
    .replaceAll('{{track}}', thumbnailName('track')),
);
