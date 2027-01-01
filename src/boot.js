import { startGuard } from './shared/startup-guard.mjs';
// Runs as soon as the entry screen is parsed, before the full stylesheet,
// high resolution textures or 3D engine. Progress follows real milestones.
const web = __PACKED_CAMPUS__;
const $ = (id) => document.getElementById(id);
const here = new URL(location.href);
const guard = web ? startGuard(window, here) : null;
const directTour = here.searchParams.has('tour');
const mode = !guard ? 'standard' : guard.strikes > 1 ? 'album' : guard.strikes ? 'safe' : 'ios';
const light = !!guard && mode!=='album';
if (guard) document.documentElement.dataset.start = mode;
const shell = $('loading');
const bar = shell.querySelector('.loadBar');
const help = $('bootHelp');
const status = $('status');
const fill = bar.firstElementChild;
const stages = [
  [8, '正在加载校园…'],
  [36, '正在准备校园材质…'],
  [48, '正在搭建教学楼…'],
  [60, '正在铺设操场…'],
  [68, '正在布置庭院…'],
  [74, '正在种下行道树…'],
  [80, '正在准备校门和街道…'],
  [88, '正在布置教室…'],
  [95, '正在调整光影…'],
  [100, '校园已就绪'],
];
let last = -1,
  trouble = false;
function phase(n) {
  if (n <= last || trouble) return;
  last = n;
  const [value, text] = stages[n];
  fill.style.transform = 'scaleX(' + value / 100 + ')';
  bar.setAttribute('aria-valuenow', String(value));
  $('bootProgress').style.setProperty('--arrived', value + '%');
  status.textContent = text;
  shell.dataset.phase = String(n);
}
function done() {
  clearTimeout(offer);
  help.hidden = true;
  $('bootProgress').hidden = true;
}
function fail() {
  if (shell.hidden || document.body.dataset.ready) return;
  // The entry button can be ready before the first playable 3D frame.
  if (shell.dataset.ready) {
    delete shell.dataset.ready;
    $('enter').hidden = true;
    $('introSounds').hidden = true;
    $('bootProgress').hidden = false;
    status.hidden = false;
  }
  clearTimeout(offer);
  guard?.settle();
  trouble = true;
  bar.hidden = true;
  status.textContent = '校园没能加载完成，请重试';
  help.hidden = false;
}
// Some mobile web views ignore the HTTP cache for fetched binaries.
// The two fixed keys store only public map bytes and a versioned pathname.
// This database is separate from arrival, feedback and recording storage.
function localPack(slot, update) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('YUSS121Textures', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('maps');
    open.onerror = open.onblocked = () => resolve(null);
    open.onsuccess = () => {
      const db = open.result;
      try {
        const tx = db.transaction('maps', update ? 'readwrite' : 'readonly');
        const table = tx.objectStore('maps');
        const op = update ? table.put(update, slot) : table.get(slot);
        tx.oncomplete = () => resolve(op.result);
        tx.onabort = () => resolve(null);
      } catch (err) {
        reject(err);
      } finally {
        db.close();
      }
    };
  }).catch(() => null);
}

async function fetchMaps(choice) {
  const { url, entries, prepared, length } = choice;
  const slot = prepared ? 'phone' : 'full';
  const local = await Promise.race([
    localPack(slot),
    new Promise((resolve) => setTimeout(() => resolve(null), 640)),
  ]);
  const packet = (bytes) => ({ file: new Blob([bytes]), entries, prepared });
  async function matchesVersion(bytes) {
    try {
      const hash = await crypto.subtle.digest('SHA-256', bytes);
      const version = Array.from(new Uint8Array(hash, 0, 8), (n) => n.toString(16).padStart(2, '0')).join('');
      return url.endsWith('-' + version + '.bin');
    } catch {
      // A restricted webview can still read the original same-origin pack.
      return null;
    }
  }
  if (local?.url === url && local.bytes instanceof ArrayBuffer &&
      local.bytes.byteLength === length && await matchesVersion(local.bytes)) {
    return packet(local.bytes);
  }
  // A dropped connection can reject either fetch or the body read. One
  // retry also covers a corrupt cache hit, without multiplying the budget.
  for (const cache of ['force-cache', 'reload']) {
    if (cache === 'reload') await reconnect();
    let bytes;
    try {
      const response = await fetch(url, {
        mode: 'same-origin',
        credentials: 'omit',
        cache,
        referrerPolicy: 'origin',
      });
      if (response.status === 408 || response.status >= 500) continue;
      if (!response.ok) break;
      bytes = await response.arrayBuffer();
    } catch {
      continue;
    }
    if (bytes.byteLength !== length) continue;
    const verified = await matchesVersion(bytes);
    if (verified === false) continue;
    if (verified) void localPack(slot, { url, bytes });
    return packet(bytes);
  }
  throw Error('invalid texture pack');
}

const reconnect = () => new Promise((resolve) => setTimeout(resolve, 400));

// Only the original deferred script can start a retry. Never replay a
// running engine or reload the page, its invitation or the WeChat SDK.
async function retryEngine(script) {
  script.onerror = null;
  await reconnect();
  if (trouble || last !== 0 || !script.isConnected) return;
  const replacement = document.createElement('script');
  replacement.id = script.id;
  // A distinct URL avoids the failed preload entry for this document.
  replacement.src = script.src + '?retry=1';
  replacement.onerror = fail;
  script.replaceWith(replacement);
}

function install() {
  if (light) $('retryBoot').textContent = '轻量重试';
  $('retryBoot').onclick = () => guard ? guard.retry() : location.reload();
  $('bootTour').hidden = here.searchParams.has('tour');
  here.searchParams.set('tour', '1');
  $('bootTour').href = here.href;
  phase(0);
  if (web && !directTour && mode !== 'album') {
    guard?.arm();
    // The deferred script and one WebP pack can download concurrently.
    // Read one pack on 3D visits, none for the lightweight photo tour.
    const manifest = __CAMPUS_MAPS__;
    const choice = light || matchMedia('(pointer:coarse)').matches ? manifest.mobile : manifest.full;
    window.campusBoot.maps = fetchMaps(choice).catch(() => null);
  }
}
const offer = setTimeout(() => {
  if (!shell.hidden && !shell.dataset.ready && last !== stages.length - 1) help.hidden = false;
}, 10500);
window.campusBoot = { phase, done, fail, maps: null, light, mode, guard };
if (web) window.campusBoot.retryEngine = retryEngine;
install();
