// Only a short lived, interrupted *start* counts. A successful entry, a
// normal navigation or a switch to another app leaves no pending attempt.
// Never put invitation parameters, a visitor ID or the full URL in storage.
const key = 'yuss121.start.1';
const lifetime = 35000;

export function wechatIOS({ userAgent = '', platform = '', maxTouchPoints = 0 }) {
  return /MicroMessenger/i.test(userAgent) &&
    (/iPhone|iPad|iPod/i.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1));
}

export function startGuard(win, url, now = Date.now) {
  if (!wechatIOS(win.navigator) || url.searchParams.has('tour')) return null;
  const path = url.pathname.replace(/\/index\.html$|\/$/, '') || '/';
  const nav = win.performance?.getEntriesByType?.('navigation')?.[0]?.type;
  const owner = now().toString(36) + Math.random().toString(36).slice(2, 8);
  const storage = (store) => {
    try { return win[store]; } catch { return null; }
  };
  const session = storage('sessionStorage'), shared = storage('localStorage');
  const read = (store) => {
    try {
      const saved = JSON.parse(store.getItem(key));
      const age = now() - saved.at;
      return age >= 0 && age < lifetime && saved.path === path &&
        (saved.count===1 || saved.count===2) ? saved : null;
    } catch { return null; }
  };
  // In some webviews a WebContent process swap drops sessionStorage.
  // Do not use another tab's local mark on a fresh navigation.
  const interrupted = nav === 'back_forward' ? null :
    read(session) || (nav === 'reload' ? read(shared) : null);
  const strikes = interrupted?.count || 0;
  let active = false, visible = !win.document.hidden;
  const write = (count) => {
    const record = JSON.stringify({ at: now(), path, count, owner });
    for (const store of [session, shared]) {
      try { store?.setItem(key, record); } catch {}
    }
  };
  function clear() {
    for (const store of [session, shared]) {
      try {
        const entry=JSON.parse(store?.getItem(key));
        if (entry?.owner === owner || (entry && entry.owner === interrupted?.owner)) store.removeItem(key);
      } catch {}
    }
  }
  function mark() {
    if (active && visible) write(Math.min(2, strikes+1));
  }
  function visibility(show) {
    visible=show && !win.document.hidden;
    if (!active) return;
    if (visible) mark();
    else clear();
  }
  win.addEventListener('pagehide', () => visibility(false));
  win.addEventListener('pageshow', () => visibility(true));
  win.document.addEventListener('visibilitychange', () => visibility(true));
  return {
    strikes,
    arm() { active=true; mark(); },
    settle() { active=false; clear(); },
    retry() {
      // Explicit retry leaves the address (including class or signature) intact.
      active=false;
      write(1);
      win.location.reload();
    },
  };
}
