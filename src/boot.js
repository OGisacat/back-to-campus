// Runs as soon as the entry screen is parsed, before the full stylesheet,
// high resolution textures or 3D engine. Progress follows real milestones.
const web = __PACKED_CAMPUS__;
const $ = (id) => document.getElementById(id);
const here = new URL(location.href);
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
  if (shell.hidden || shell.dataset.ready || last === stages.length - 1) return;
  clearTimeout(offer);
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
  if (local?.url === url && local.bytes instanceof ArrayBuffer && local.bytes.byteLength === length) {
    try {
      const hash = await crypto.subtle.digest('SHA-256', local.bytes);
      const version = Array.from(new Uint8Array(hash, 0, 8), (n) => n.toString(16).padStart(2, '0')).join('');
      if (url.endsWith('-' + version + '.bin')) return packet(local.bytes);
    } catch {
      /* Fall through to the normal cache on restricted origins. */
    }
  }
  const response = await fetch(url, {
    mode: 'same-origin',
    credentials: 'omit',
    cache: 'force-cache',
    referrerPolicy: 'origin',
  });
  if (!response.ok) throw Error('pack');
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength !== length) throw Error('size');
  void localPack(slot, { url, bytes });
  return packet(bytes);
}

function install() {
  $('retryBoot').onclick = () => location.reload();
  $('bootTour').hidden = here.searchParams.has('tour');
  here.searchParams.set('tour', '1');
  $('bootTour').href = here.href;
  phase(0);
  if (web) {
    // The deferred script and one WebP pack can download concurrently.
    // Read one pack on 3D visits, none for the lightweight photo tour.
    const manifest = __CAMPUS_MAPS__;
    const choice = matchMedia('(pointer:coarse)').matches ? manifest.mobile : manifest.full;
    if (!new URLSearchParams(location.search).has('tour')) {
      window.campusBoot.maps = fetchMaps(choice).catch(() => null);
    }
  }
}
const offer = setTimeout(() => {
  if (!shell.hidden && !shell.dataset.ready && last !== stages.length - 1) help.hidden = false;
}, 10500);
window.campusBoot = { phase, done, fail, maps: null };
install();
