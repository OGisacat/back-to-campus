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
export function ritual({ canvas, arriving, lang, sceneView, begin, stage, seconds, day, poster, reduced }) {
  const loading = $('loading'),
    enter = $('enter'),
    lids = $('blink');
  let triggered = false,
    finished = false,
    roadTime = 0,
    raf = 0;
  const hud = $('hud');
  const finalPose = sceneView?.();
  $('status').hidden = true;
  document.querySelector('.loadBar').hidden = true;
  enter.hidden = false;
  $('introSounds').hidden = false;
  loading.dataset.ready = 'yes';
  document.body.dataset.intro = 'waiting';
  const txt = recovering ? (lang() ? 'Enter in lighter mode' : '轻量进入') :
    (lang() ? 'Open your eyes' : '睁开眼睛');
  $('enterWord').textContent = txt;
  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(raf);
    document.removeEventListener('visibilitychange', resume);
    window.removeEventListener('pageshow', resume);
    loading.hidden = true;
    const haze = $('frontHaze');
    const cover = haze.querySelector('canvas');
    if (cover) {
      cover.width = cover.height = 1;
      cover.remove();
    }
    haze.style.backgroundImage = '';
    if (constrained) haze.remove();
    loading.inert = false;
    lids.hidden = true;
    document.body.dataset.intro = 'done';
    canvas.style.filter = '';
    canvas.style.transform = '';
    document.removeEventListener('keydown', handle, true);
    enter.onclick = loading.onclick = lids.onclick = null;
    begin(roadTime);
    if (!reduced && !constrained && stage) hud.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out' });
  }
  function resume() {
    if (triggered && !finished && !document.hidden) finish();
  }
  function handle(e) {
    if ($('bellPanel').open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!triggered) wake(true);
      else finish();
      return;
    }
    if (
      (e.code === 'Enter' || e.code === 'Space') &&
      (e.target === document.body || e.target === enter || triggered)
    ) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      triggered ? finish() : wake();
    }
  }
  function wake(skipAnimation = false) {
    if (triggered || finished || document.hidden) return;
    triggered = true;
    document.body.dataset.intro = 'opening';
    // Fire while the click/keydown is still being dispatched. Waiting for
    // a frame, a counter response or the end of the blink loses activation.
    arriving?.();
    if (reduced || recovering || skipAnimation === true) {
      finish();
      return;
    }
    lids.hidden = false;
    // No accidental Tab/Space activation of the now invisible sound controls.
    loading.inert = true;
    if (constrained) {
      // Reveal the bounded still, not a new WebGL frame under a
      // full-screen animated blur. Retire the loading layers at once.
      lids.prepend($('frontHaze'));
      loading.hidden = true;
      document.addEventListener('visibilitychange', resume);
      window.addEventListener('pageshow', resume);
    } else loading.classList.add('hide');
    const start = performance.now();
    let last = 0;
    // Keep the wink recognisable, without holding a black frame or
    // making a returning visitor wait several seconds for movement.
    const keys = [
      [0, .08],
      [.31, .51],
      [.46, .39],
      [.86, .93],
      [1.04, 1],
      [1.22, 1],
    ];
    function run(time) {
      if (finished) return;
      const t = Math.max(0,time - start) / (constrained ? 705 : 1000);
      if (t >= 1.22) {
        finish();
        return;
      }
      let k = 1;
      while (k < keys.length - 1 && t > keys[k][0]) k++;
      const a = keys[k - 1],
        b = keys[k];
      const eye = a[1] + (b[1] - a[1]) * ease((t - a[0]) / (b[0] - a[0]));
      const stretch = eye * 787,
        edge = eye * eye * 611 - 1;
      const mid = 506 - 49 * ease((t - .09) / .78) + 12 * (1 - eye);
      const U = mid - edge,
        L = mid + edge;
      $('lidTop').setAttribute(
        'd',
        'M -60 -180 H 1060 V ' + U + ' Q 506 ' + (mid - 2 * stretch + edge + 1) + ' -60 ' + U + ' Z',
      );
      $('lidBottom').setAttribute(
        'd',
        'M -60 1180 H 1060 V ' + L + ' Q 508 ' + (mid + 1.94 * stretch - edge - 1) + ' -60 ' + L + ' Z',
      );
      if (constrained) {
        raf = requestAnimationFrame(run);
        return;
      }
      $('glare').style.opacity = String((1 - ease((t - .31) / .85)) * 0.68);
      const defocus = 1 - ease((t - .38) / .77);
      canvas.style.filter =
        'blur(' +
        10.5 * defocus +
        'px) brightness(' +
        (1 + defocus * 0.78) +
        ') saturate(' +
        (1 - defocus * 0.42) +
        ')';
      canvas.style.transform = 'scale(' + (1 + 0.065 * defocus) + ')';
      const wobble = 1 - ease(t / 1.11);
      if (stage && t - last > 0.03) {
        const eyePose = {
          ...finalPose,
          yaw: finalPose.yaw + wobble * 0.008,
          pitch: finalPose.pitch - wobble * 0.046 + 0.012 * wobble * Math.sin(t * 2.7),
          y: finalPose.y - 0.094 * wobble,
        };
        stage.render(eyePose, seconds + t, Math.min(0.08, t - last), day, poster);
        roadTime = seconds + t;
        last = t;
      }
      raf = requestAnimationFrame(run);
    }
    raf = requestAnimationFrame(run);
  }
  enter.onclick = () => wake();
  lids.onclick = finish;
  loading.onclick = (e) => {
    if (!e.target.closest('button') && !e.target.closest('#introSounds')) wake();
  };
  document.addEventListener('keydown', handle, true);
}
