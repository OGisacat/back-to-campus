// A fictional avatar built from bounded controls. No biometric inputs or
// derived images are sent to registration, feedback or a shared URL.
const $ = (id) => document.getElementById(id);
const fields = ['jaw', 'eye', 'gap', 'brow', 'smile'];
const hair = ['short', 'part', 'tail', 'bob'];
const frames = ['none', 'round', 'square'];
const storageKey = (id) => 'yuss121.local.avatar.' + id + '.1';
const fresh = (id) => ({
  jaw: 0,
  eye: 0,
  gap: 0,
  brow: 0,
  smile: 30,
  hair: id === 'girl' ? 'tail' : 'short',
  tone: 1,
  frames: 'none',
});
export function lastPortrait() {
  try {
    const id = localStorage.getItem('yuss121.preview.character.1');
    if ((id === 'boy' || id === 'girl') && localStorage.getItem(storageKey(id)))
      return { id, profile: faceFor(id) };
  } catch {}
  return null;
}
export function faceFor(model) {
  const initial = fresh(model);
  try {
    const value = JSON.parse(localStorage.getItem(storageKey(model)));
    if (!value) return initial;
    for (const k of fields) if (Number.isInteger(value[k]) && Math.abs(value[k]) <= 100) initial[k] = value[k];
    if (hair.includes(value.hair)) initial.hair = value.hair;
    if (frames.includes(value.frames)) initial.frames = value.frames;
    if ([0, 1, 2, 3].includes(value.tone)) initial.tone = value.tone;
  } catch {}
  return initial;
}
export function faceStudio(tr, render, notify) {
  let current = null,
    model = 'girl',
    frame;
  const states = { girl: faceFor('girl'), boy: faceFor('boy') };
  const selected = () => current || states[model];
  const options = $('faceOptions');
  const choice = (key, values, labels) => {
    const row = $(key + 'Options');
    row.replaceChildren();
    for (const [i, v] of values.entries()) {
      const b = document.createElement('button');
      b.type = 'button';
      b.value = v;
      b.textContent = key === 'tone' ? '' : tr(...labels[i]);
      if (key === 'tone') b.style.setProperty('--sample', ['#efc3a2', '#daa57f', '#bc8763', '#955e46'][i]);
      b.setAttribute('aria-label', tr(...labels[i]));
      b.onclick = () => {
        current[key] = v;
        sync();
      };
      row.append(b);
    }
  };
  function resize() {
    const active = !!current;
    $('coatOptions').hidden = active;
    $('faceOptions').hidden = !active;
    $('uniformPane').classList.toggle('editingFace', active);
  }
  function sync() {
    for (const input of options.querySelectorAll('input[type=range]')) input.value = current[input.name];
    for (const set of ['hair', 'tone', 'frames']) {
      for (const b of $(set + 'Options').children)
        b.setAttribute('aria-pressed', String(b.value === String(current[set])));
    }
    render();
  }
  function edit() {
    current = { ...states[model] };
    choice('hair', hair, [
      ['短发', 'Short'],
      ['侧分', 'Side'],
      ['马尾', 'Ponytail'],
      ['波波头', 'Bob'],
    ]);
    choice(
      'tone',
      [0, 1, 2, 3],
      [
        ['浅杏色', 'Light'],
        ['暖杏色', 'Warm'],
        ['小麦色', 'Tan'],
        ['深棕色', 'Brown'],
      ],
    );
    choice('frames', frames, [
      ['不戴', 'None'],
      ['圆框', 'Round'],
      ['方框', 'Square'],
    ]);
    resize();
    sync();
    $('returns').scrollTop = 0;
    $('faceCancel').focus({ preventScroll: true });
  }
  function exit(save = false) {
    if (!current) return;
    cancelAnimationFrame(frame);
    if (save) {
      states[model] = { ...current };
      try {
        localStorage.setItem('yuss121.preview.character.1', model);
        localStorage.setItem(storageKey(model), JSON.stringify(current));
      } catch {
        notify(tr('仅在这次漫游中保留', 'Saved for this visit only'));
      }
    }
    current = null;
    resize();
    render();
    $('editFace').focus({ preventScroll: true });
    $('returns').scrollTop = 0;
  }
  options.addEventListener('input', (e) => {
    if (!current || !fields.includes(e.target.name)) return;
    current[e.target.name] = Number(e.target.value);
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(render);
  });
  $('editFace').onclick = edit;
  $('faceSave').onclick = () => exit(true);
  $('faceCancel').onclick = () => exit(false);
  $('faceReset').onclick = () => {
    current = fresh(model);
    sync();
  };
  $('faceShuffle').onclick = () => {
    const pick = (list) => list[Math.floor(Math.random() * list.length)];
    for (const k of fields) current[k] = Math.round(Math.random() * 160 - 80);
    current.hair = pick(hair);
    current.frames = pick(frames);
    current.tone = pick([0, 1, 2, 3]);
    sync();
  };
  $('returns').addEventListener('cancel', (e) => {
    if (current) {
      e.preventDefault();
      exit();
    }
  });
  $('returns').addEventListener('close', () => {
    current = null;
    cancelAnimationFrame(frame);
    resize();
  });
  return {
    edit,
    exit,
    choose(id) {
      model = id;
      return selected();
    },
    get active() {
      return !!current;
    },
  };
}
