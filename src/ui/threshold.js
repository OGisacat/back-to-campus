import { constrained, recovering } from '../engine/viewport.mjs';
import { classroomBell } from '../audio/campus-chime.js';
import { setIcon } from './icons.js';
const $ = (id) => document.getElementById(id),
  limit = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => {
  x = limit(x);
  return x * x * (3 - 2 * x);
};
export function schoolBells(lang, enabled = true, onSound = () => {}, unlockedContext = () => null) {
  const dialog = $('bellPanel'),
    control = $('bellControl');
  let muted = !enabled,
    dbPromise = null;
  const tr = (a, b) => (lang() ? b : a);
  function library() {
    if (!('indexedDB' in window)) return Promise.reject(Error('no storage'));
    if (!dbPromise)
      dbPromise = new Promise((res, rej) => {
        const req = indexedDB.open('YUSS121LocalAudio', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('recording');
        req.onsuccess = () => res(req.result);
        req.onerror = () => rej(req.error);
        req.onblocked = () => rej(Error('storage blocked'));
      });
    return dbPromise;
  }
  const bells = { begin: null, end: null };
  const maxBytes = 8 * 1024 * 1024;
  const revision = { begin: 0, end: 0 };
  function readSample(value) {
    if (value instanceof Blob) return value;
    if (value?.bytes instanceof ArrayBuffer && value.bytes.byteLength <= maxBytes &&
        typeof value.type === 'string' && value.type.startsWith('audio/')) {
      return new File([value.bytes], value.name || 'bell', { type: value.type });
    }
    return null;
  }
  async function persist(file, key) {
    const db = await library();
    const write = (value) => new Promise((resolve, reject) => {
      if (bells[key] !== file) return resolve();
      const tr = db.transaction('recording', 'readwrite'),
        store = tr.objectStore('recording');
      if (value) store.put(value, key);
      else store.delete(key);
      tr.oncomplete = () => resolve();
      tr.onerror = tr.onabort = () => reject(tr.error);
    });
    try {
      await write(file);
    } catch (err) {
      // Some WebKit stores reject File/Blob even when ordinary records work.
      // Do not keep two copies or retry an actual storage quota error.
      if (!file?.arrayBuffer || err?.name === 'QuotaExceededError' || bells[key] !== file) throw err;
      await write({ bytes: await file.arrayBuffer(), type: file.type, name: file.name });
    }
  }
  const edited = new Set();
  let playing = () => {},
    voice = null,
    choosing = 'begin';
  let previewing = null,
    serial = 0;
  function markPreview(id) {
    previewing = id;
    for (const row of dialog.querySelectorAll('[data-bell]')) {
      const b = row.querySelector('.bellListen');
      const active = row.dataset.bell === id;
      b.setAttribute('aria-pressed', String(active));
      const label = row.dataset.bell === 'begin' ? tr('上课铃', 'Start bell') : tr('下课铃', 'End bell');
      b.setAttribute('aria-label', (active ? tr('停止', 'Stop ') : tr('试听', 'Play ')) + label);
    }
  }
  function stopBell() {
    serial++;
    const stop = playing;
    playing = () => {};
    stop();
    if (voice) {
      const prev = voice;
      voice = null;
      prev.onended = null;
      prev.pause();
      URL.revokeObjectURL(prev.src);
    }
    if (previewing) {
      markPreview(null);
      status('bellStatus', '');
    }
  }
  function status(id, text) {
    $(id).textContent = text;
    $(id).hidden = !text;
  }
  function bell(which, preview = false, arrival = false) {
    if (!preview && (muted || document.hidden)) return () => {};
    stopBell();
    if (preview) {
      markPreview(which);
    }
    const current = serial;
    const ended = () => {
      if (current === serial) stopBell();
    };
    const sample = bells[which];
    const builtin = () => classroomBell(which, ended, unlockedContext(), arrival ? 0.53 : 0.72);
    if (sample) {
      let item, url;
      const fallback = () => {
        if (current !== serial) return;
        voice = null;
        if (url) URL.revokeObjectURL(url);
        playing = builtin();
        status(
          'bellStatus',
          tr('这段录音无法播放，已用重制音乐铃。', 'Cannot play this file. Using the built-in chime.'),
        );
      };
      // An unreadable local recording must not trap the visitor at the gate.
      try {
        url = URL.createObjectURL(sample);
        item = new Audio(url);
        voice = item;
        item.volume = arrival ? 0.36 : 0.48;
        item.onended = () => {
          if (voice === item) stopBell();
        };
        item.play().catch(fallback);
      } catch {
        fallback();
      }
    } else playing = builtin();
    return stopBell;
  }
  function syncBell(id) {
    const row = dialog.querySelector('[data-bell="' + id + '"]');
    row.querySelector('.bellReset').hidden = !bells[id];
    row.querySelector('.bellListen').title =
      bells[id]?.name || tr('试听重制音乐铃', 'Preview a reconstructed chime');
  }
  for (const row of dialog.querySelectorAll('[data-bell]')) {
    const id = row.dataset.bell;
    row.querySelector('.bellListen').onclick = () => {
      if (previewing === id) {
        stopBell();
        return;
      }
      bell(id, true);
      status(
        'bellStatus',
        tr('正在试听', 'Playing') +
          ' · ' +
          (bells[id]?.name ||
            tr(
              id === 'begin' ? '上课铃 · 西敏寺钟声' : '下课铃 · 西敏寺钟声',
              id === 'begin' ? 'Start · Westminster chime' : 'Dismissal · Westminster chime',
            )),
      );
    };
    row.querySelector('.bellPick').onclick = () => {
      choosing = id;
      $('bellInput').click();
    };
    row.querySelector('.bellReset').onclick = () => {
      stopBell();
      revision[id]++;
      edited.add(id);
      bells[id] = null;
      syncBell(id);
      persist(null, id).catch(() => {});
      status('bellStatus', tr('已还原为重制音乐铃。', 'Built-in musical chime restored.'));
    };
  }
  $('bellInput').onchange = async () => {
    const input = $('bellInput'),
      f = input.files[0],
      id = choosing;
    input.value = '';
    if (!f) return;
    const version = ++revision[id];
    if (!f.type.startsWith('audio/') || f.size > maxBytes) {
      status('bellStatus', tr('请选择小于 8 MB 的录音。', 'Choose audio under 8 MB.'));
      return;
    }
    const test = new Audio();
    test.preload = 'metadata';
    const url = URL.createObjectURL(f);
    try {
      const ok = await new Promise((resolve) => {
        test.onloadedmetadata = () =>
          resolve(Number.isFinite(test.duration) && test.duration > 0 && test.duration <= 40);
        test.onerror = () => resolve(false);
        test.src = url;
      });
      if (revision[id] !== version) return;
      if (!ok) {
        status('bellStatus', tr('请选择不超过 40 秒的铃声。', 'Choose a playable clip of up to 40 seconds.'));
        return;
      }
      stopBell();
      edited.add(id);
      bells[id] = f;
      syncBell(id);
      await persist(f, id);
      if (revision[id] !== version) return;
      status('bellStatus', tr('已在本机记住', 'Saved on this device') + ' · ' + f.name);
    } catch {
      if (revision[id] !== version) return;
      status('bellStatus', tr('本次可用，刷新后需重新选择。', 'Available for this visit.'));
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopBell();
  });
  window.addEventListener('pagehide', stopBell);
  function sync() {
    markPreview(previewing);
    for (const name of ['begin', 'end']) syncBell(name);
    $('introMuteText').textContent = muted ? tr('音效已关', 'Sound off') : tr('音效已开', 'Sound on');
    $('introMute').setAttribute('aria-pressed', String(!muted));
    setIcon($('introMuteIcon'), muted ? 'mute' : 'sound');
    const label = tr('上下课铃', 'Class bells');
    control.setAttribute('aria-label', label);
    control.title = label;
    dialog.setAttribute('aria-label', label);
    $('introBellText').textContent = label;
  }
  const open = () => {
    if ($('about').open) $('about').close();
    sync();
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  control.onclick = open;
  $('introBells').onclick = open;
  // A queued close event from a preview must not silence an arrival
  // started by a fast tap immediately afterwards.
  dialog.onclose = () => {
    if (previewing) stopBell();
  };
  $('introMute').onclick = () => {
    muted = !muted;
    onSound(!muted);
    if (muted) stopBell();
    sync();
  };
  // Read only the two local bell overrides. Existing personal media stays untouched.
  library()
    .then((db) => {
      for (const id of ['begin', 'end']) {
        const saved = db.transaction('recording').objectStore('recording').get(id);
        saved.onsuccess = () => {
          if (!edited.has(id) && saved.result) {
            bells[id] = readSample(saved.result);
            syncBell(id);
          }
        };
      }
    })
    .catch(() => {});
  sync();
  return {
    sync,
    open,
    bell,
    setMuted(value) {
      muted = value;
      if (muted) stopBell();
      sync();
    },
  };
}
export function ritual({ arriving, lang, reveal, focus, begin, reduced }) {
  const loading = $('loading'), enter = $('enter'), lids = $('blink');
  let triggered = false, finished = false, raf = 0, last = 0, elapsed = 0;
  $('status').hidden = true;
  document.querySelector('.loadBar').hidden = true;
  enter.hidden = false;
  $('introSounds').hidden = false;
  loading.dataset.ready = 'yes';
  document.body.dataset.intro = 'waiting';
  const txt = recovering ? (lang() ? 'Enter in lighter mode' : '轻量进入') :
    (lang() ? 'Open your eyes' : '睁开眼睛');
  $('enterWord').textContent = txt;
  function detach() {
    finished = true;
    cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('pagehide', pause);
    window.removeEventListener('pageshow', resume);
    document.removeEventListener('keydown', handle, true);
    enter.onclick = loading.onclick = null;
    loading.inert = false;
    lids.hidden = true;
    document.body.dataset.intro = 'done';
  }
  function finish() {
    if (finished) return;
    focus?.(0);
    detach();
    loading.hidden = true;
    begin();
    if (!reduced && !constrained && reveal)
      $('hud').animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 275, easing: 'ease-out' });
  }
  function pause() {
    cancelAnimationFrame(raf);
    raf = 0;
  }
  function resume() {
    if (!triggered || finished || document.hidden || raf) return;
    last = performance.now();
    raf = requestAnimationFrame(run);
  }
  function visibility() {
    if (document.hidden) pause();
    else resume();
  }
  function handle(e) {
    if ($('bellPanel').open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code==='Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    if ((e.code==='Enter' || e.code==='Space') &&
        (e.target===document.body || e.target===enter || triggered)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!triggered && !e.repeat) wake();
    }
  }
  function wake() {
    if (triggered || finished || document.hidden) return;
    triggered = true;
    document.body.dataset.intro = 'opening';
    // Fire while the click/keydown is still being dispatched. Waiting for
    // a frame, a counter response or the end of the blink loses activation.
    arriving?.();
    // Render the real camera once on the opening gesture. Start the
    // clock after shader setup so a slow first frame cannot skip the reveal.
    loading.inert = true;
    loading.hidden = true;
    if (reveal && !reveal(reduced || recovering ? 0 : 1)) {
      detach();
      return;
    }
    lids.hidden = false;
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', pause);
    window.addEventListener('pageshow', resume);
    last = performance.now();
    run(last);
  }
  function run(time) {
    raf = 0;
    if (finished || document.hidden) return;
    // Count visible animation time only. Neither a hidden tab nor a
    // delayed frame should jump over the blink and into the campus.
    elapsed += Math.max(0, Math.min(time-last, 80));
    last = time;
    const t = elapsed;
    if (t >= 2050) return finish();
    // A tentative look, one quick blink, then a slower refocusing gaze.
    const eye = reduced ? .024 + .976 * ease(t / 2050)
      : t < 555 ? .024 + .397 * ease(t / 555)
      : t < 745 ? .421 * (1 - ease((t - 555) / 190))
      : 1 - (1 - ease((t - 795) / 1255)) ** 1.65;
    if (!reduced && !recovering) focus?.(1 - .27 * ease(t / 575) - .73 * ease((t - 795) / 890));
    const stretch = eye * 787, edge = eye * eye * 611 - 1;
    const mid = 510 - 53 * eye;
    const U = mid - edge, L = mid + edge;
    $('lidTop').setAttribute(
      'd',
      'M -60 -180 H 1060 V ' + U + ' Q 506 ' + (mid - 2 * stretch + edge + 1) + ' -60 ' + U + ' Z',
    );
    $('lidBottom').setAttribute(
      'd',
      'M -60 1180 H 1060 V ' + L + ' Q 508 ' + (mid + 1.94 * stretch - edge - 1) + ' -60 ' + L + ' Z',
    );
    raf = requestAnimationFrame(run);
  }
  enter.onclick = () => wake();
  loading.onclick = (e) => {
    if (!e.target.closest('button') && !e.target.closest('#introSounds')) wake();
  };
  document.addEventListener('keydown', handle, true);
}
