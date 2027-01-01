import { validYear, validClass, validTrim, validSubject, subjects } from '../shared/return-data.mjs';

// Cache the anonymous public projection only. Never persist the API response,
// a request, a receipt, a card, or the visitor's name / student number here.
export // Refresh the aggregate once for clients whose saved snapshot predates subject votes.
const ROLL_KEY = 'yuss121.public-roll.v3';
const EPOCH = ROLL_KEY + '.change';
const RETRY = ROLL_KEY + '.retry';
export const FRESH = 15 * 60_000;
export const COOLDOWN = 60_000;
const RETAIN = 7 * 24 * 3600_000;
const count = (n) => Number.isSafeInteger(n) && n >= 0;
export function project(data) {
  if (!count(data?.total)) return null;
  const result = { total: data.total };
  if (count(data.visits)) {
    result.visits = data.visits;
    if (count(data.sessions) && data.sessions >= data.visits) result.sessions = data.sessions;
  }
  if (Number.isSafeInteger(data.asOf)) result.asOf = data.asOf;
  for (const kind of ['classes', 'years', 'colors']) {
    const list = data[kind];
    if (!Array.isArray(list) || list.length > 12000) return null;
    result[kind] = [];
    for (const row of list) {
      if (!count(row?.count) || row.count > data.total) return null;
      const clean = { count: row.count };
      if (kind === 'colors') {
        if (!row.trim || !validTrim(row.trim)) return null;
        clean.trim = row.trim;
      } else {
        if (!validYear(row.year)) return null;
        clean.year = row.year;
        if (kind === 'classes') {
          if (!validClass(row.classNo)) return null;
          clean.classNo = row.classNo;
        }
      }
      result[kind].push(clean);
    }
  }
  // Older snapshots have no subject votes. Never treat a raw field,
  // an individual selection list or any extra API keys as public data.
  if (data.subjects !== undefined || data.subjectTotal !== undefined) {
    if (!count(data.subjectTotal) || data.subjectTotal > data.total ||
        !Array.isArray(data.subjects) || data.subjects.length > Object.keys(subjects).length) return null;
    const seen = new Set();
    result.subjectTotal = data.subjectTotal;
    result.subjects = [];
    let votes = 0;
    for (const row of data.subjects) {
      if (!validSubject(row?.subject) || seen.has(row.subject) || !count(row.count) ||
          !row.count || row.count > data.subjectTotal) return null;
      seen.add(row.subject);
      votes += row.count;
      result.subjects.push({ subject:row.subject, count:row.count });
    }
    if (votes < data.subjectTotal) return null;
  }
  return result;
}

// Before a read, re-check the shared snapshot inside the lock. A second page
// waiting on the same request can then use the first page's completed read.
export function rollCache(read, { storage, locks, now = Date.now, listen } = {}) {
  const get = (key) => {
    try {
      return storage?.getItem(key);
    } catch {}
  };
  function put(key, value) {
    try {
      if (value == null) storage?.removeItem(key);
      else storage?.setItem(key, value);
    } catch {}
  }
  const subscribers = new Set();
  let current = null,
    pending = null,
    retryAt = 0,
    epoch = get(EPOCH) || '',
    clearedAt = 0;
  const valid = (snap) =>
    snap &&
    snap.epoch === epoch &&
    Number.isSafeInteger(snap.saved) &&
    now() >= snap.saved &&
    now() - snap.saved < RETAIN;
  function sync() {
    try {
      const stored = get(ROLL_KEY);
      if (stored && stored.length < 1200000) {
        const data = JSON.parse(stored);
        if (valid(data) && (!current || current.saved < data.saved)) {
          const stats = project(data.stats);
          if (stats) current = { stats, saved: data.saved, epoch, short: data.short === true };
        }
      }
      const retry = Number(get(RETRY));
      if (retry > now() && retry <= now() + COOLDOWN) retryAt = Math.max(retryAt, retry);
    } catch {}
  }
  sync();
  function peek() {
    if (!valid(current)) return null;
    const { stats, saved, short } = current;
    return { stats, saved, stale: now() - saved >= (short ? COOLDOWN : FRESH) };
  }
  function notify() {
    for (const sub of subscribers) sub(peek());
  }
  function reset(key) {
    epoch = key;
    clearedAt = now();
    current = pending = null;
    retryAt = 0;
    notify();
  }
  function invalidate() {
    const key = now().toString(36) + '-' + Math.random().toString(36).slice(2);
    put(ROLL_KEY, null);
    put(RETRY, null);
    put(EPOCH, key);
    reset(key);
  }
  listen?.((e) => {
    if (e.key === EPOCH || e.key === null) {
      const next = get(EPOCH) || '';
      if (next !== epoch || e.key === null) reset(next);
    }
    if (e.key === ROLL_KEY || e.key === EPOCH) {
      sync();
      notify();
    }
    if (e.key === RETRY) retryAt = Number(get(RETRY)) || 0;
  });
  function reuse(force) {
    const hit = peek();
    if (hit && (force ? now() - hit.saved < COOLDOWN : !hit.stale)) return { ...hit, reused: true };
    if (retryAt > now() && retryAt <= now() + COOLDOWN) {
      if (hit) return { ...hit, stale: true, failed: true };
      throw new Error('roll-unavailable');
    }
    return null;
  }
  async function load(force = false) {
    const hit = reuse(force);
    if (hit) return hit;
    if (pending) return pending;
    const rev = epoch;
    const stillValid = () => rev === epoch && (get(EPOCH) ?? epoch) === rev;
    const run = async () => {
      if (!stillValid()) throw new Error('roll-changed');
      sync();
      const existing = reuse(force);
      if (existing) {
        notify();
        return existing;
      }
      try {
        const stats = project((await read())?.stats);
        if (!stats) throw new Error('roll-malformed');
        if (!stillValid()) throw new Error('roll-changed');
        const changed = clearedAt > 0 && now() - clearedAt < COOLDOWN;
        // A second edge location can still serve its brief pre-write snapshot.
        // Do not preserve it for the full local TTL after a change.
        current = { epoch, stats, saved: now(), short: changed && (!stats.asOf || stats.asOf < clearedAt) };
        retryAt = 0;
        put(RETRY, null);
        put(ROLL_KEY, JSON.stringify(current));
        notify();
        return peek();
      } catch (err) {
        if (!stillValid()) throw err;
        retryAt = now() + COOLDOWN;
        put(RETRY, String(retryAt));
        const fallback = peek();
        if (fallback) return { ...fallback, stale: true, failed: true };
        throw err;
      }
    };
    const task = async () => {
      if (!locks?.request) return run();
      let acquired = false;
      try {
        return await locks.request(ROLL_KEY, () => {
          acquired = true;
          return run();
        });
      } catch (err) {
        if (acquired) throw err;
        return run();
      }
    };
    pending = task().finally(() => {
      if (rev === epoch) pending = null;
    });
    return pending;
  }
  function observe(callback) {
    subscribers.add(callback);
    callback(peek());
    return () => subscribers.delete(callback);
  }
  return { peek, load, invalidate, observe };
}
