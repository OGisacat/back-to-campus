import { publicOrigin } from '../shared/school-address.cjs';

// One random id per browser profile and school. The id never appears in a
// link or in a card. Keep it across a failed acknowledgement so retrying is
// idempotent. Local previews and visitors who block storage are not counted.
const PASS = 'yuss121.entrance.v1';
const WINDOW = 30 * 60_000;
function recent(pass) {
  const age = Date.now() - pass?.entered;
  return !!pass?.number && age >= 0 && age < WINDOW;
}
const active = publicOrigin(location.origin);
const positive = (n) => Number.isSafeInteger(n) && n > 0;
function read() {
  if (!active) return null;
  try {
    const d = JSON.parse(localStorage.getItem(PASS));
    if (typeof d?.id === 'string' && /^[a-f0-9]{32}$/.test(d.id))
      return {
        id: d.id,
        number: positive(d.number) ? d.number : 0,
        total: positive(d.total) ? d.total : 0,
        sessions: positive(d.sessions) ? d.sessions : 0,
        entered: positive(d.entered) ? d.entered : 0,
        retry: positive(d.retry) ? d.retry : 0,
      };
  } catch {}
  return null;
}
function save(data) {
  try {
    localStorage.setItem(PASS, JSON.stringify(data));
    return read()?.id === data.id;
  } catch {
    return false;
  }
}
let pass = read(),
  latest = 0,
  latestSessions = 0,
  request = null;
const observers = new Set();
export function arrivalInfo() {
  const number = pass?.number || 0;
  const total = Math.max(number, pass?.total || 0, latest);
  const sessions = Math.max(pass?.sessions || 0, latestSessions);
  return { number, total, sessions: sessions >= total ? sessions : 0 };
}
function publish() {
  const current = arrivalInfo();
  for (const callback of observers) callback(current);
}
export function onArrival(fn) {
  observers.add(fn);
  fn(arrivalInfo());
}
export function publicTotal(n, sessions) {
  if (!active || !positive(n)) return;
  const more = positive(sessions) && sessions >= n && sessions > latestSessions;
  if (n <= latest && !more) return;
  latest = Math.max(n, latest);
  if (more) latestSessions = sessions;
  publish();
}
if (active)
  window.addEventListener('storage', (e) => {
    if (!e.key || e.key === PASS) {
      pass = read();
      publish();
    }
  });
async function assign() {
  pass = read();
  if (recent(pass) || (pass?.retry > Date.now() && pass.retry < Date.now() + 65000)) return;
  if (!pass) {
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
      b.toString(16).padStart(2, '0'),
    ).join('');
    if (!save({ id })) return;
    pass = read();
  }
  if (!pass || recent(pass)) return;
  const id = pass.id;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8500);
  try {
    const res = await fetch('/api/visits', {
      method: 'POST',
      mode: 'same-origin',
      credentials: 'omit',
      redirect: 'error',
      signal: controller.signal,
      cache: 'no-store',
      referrerPolicy: 'origin',
      headers: { 'Content-Type': 'application/json', 'X-Yuss': 'arrival-1' },
      body: JSON.stringify({ id }),
    });
    if (!res.ok) throw new Error('counter');
    const data = await res.json();
    if (!data.ok || !positive(data.number) || !positive(data.total) || data.total < data.number)
      throw new Error('counter');
    if (read()?.id !== id) return;
    pass = {
      id,
      number: data.number,
      total: Math.max(data.total, pass.total),
      sessions: Math.max(
        pass.sessions,
        positive(data.sessions) && data.sessions >= data.total ? data.sessions : 0,
      ),
      entered: Date.now(),
    };
    save(pass);
    publish();
  } catch {
    const saved = read();
    if (saved?.id === id && !recent(saved)) save({ ...saved, retry: Date.now() + 60000 });
  } finally {
    clearTimeout(timer);
  }
}
export function countArrival() {
  if (!active || recent(pass)) return Promise.resolve(arrivalInfo());
  if (!request) {
    request = (async () => {
      try {
        if (navigator.locks?.request) await navigator.locks.request(PASS, assign);
        else await assign();
      } catch {
        /* A restricted browser can still explore and make cards. */
      }
      return arrivalInfo();
    })().finally(() => {
      request = null;
    });
  }
  return request;
}
// Count a genuine entry, not a preview or a timer. Reopening within
// half an hour reuses the receipt, including across tabs and card URLs.
export function onFirstGesture() {
  if (!active || recent(pass)) return;
  function touch(e) {
    if (!e.isTrusted || document.hidden) return;
    for (const type of ['pointerdown', 'keydown']) window.removeEventListener(type, touch, true);
    countArrival();
  }
  for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, touch, true);
}
