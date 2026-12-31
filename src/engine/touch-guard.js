// A browser or native menu can interrupt a long hold without returning
// pointerup to the original element. A Touch.identifier is independent of
// the pointerId, so track the two by control rather than comparing numbers.
export function capture(element, id) {
  try { element.setPointerCapture(id); } catch { /* already interrupted */ }
}
export function release(element, id) {
  try {
    if (id !== null && element.hasPointerCapture(id)) element.releasePointerCapture(id);
  } catch { /* the web view already released this pointer */ }
}

export function touchGuard(active, reset) {
  const controls = [];
  const hud = document.getElementById('hud');
  const scene = document.getElementById('main');
  const owns = target => target === scene || (target && hud?.contains(target));
  const hasTouch = () => controls.some(c => c.touch !== null);
  const interrupt = e => {
    if (!active() || !(owns(e.target) || hasTouch())) return;
    // Keep right-drag on desktop. In particular do not intercept the save
    // menu on a photo, or selection in a form outside the gameplay layer.
    if (e.target?.closest?.('dialog, input, textarea, [contenteditable]')) return;
    e.preventDefault();
    if (hasTouch() || e.pointerType === 'touch' || matchMedia('(pointer:coarse)').matches) reset();
  };
  document.addEventListener('contextmenu', interrupt, true);
  document.addEventListener('selectstart', interrupt, true);
  document.addEventListener('selectionchange', () => {
    if (!active()) return;
    const selection = document.getSelection();
    if (selection && !selection.isCollapsed && owns(selection.anchorNode) && owns(selection.focusNode)) {
      selection.removeAllRanges();
      reset();
    }
  });
  const finish = e => {
    for (const c of controls) {
      if (c.pointer() !== e.pointerId) continue;
      // Let normal pointerup reach the scene for tap/door handling.
      if (e.type !== 'pointerup' || !e.composedPath().includes(c.el)) c.clear();
    }
  };
  window.addEventListener('pointerup', finish, true);
  window.addEventListener('pointercancel', finish, true);
  window.addEventListener('pointerdown', e => {
    // Even if the OS swallowed the entire end of a gesture, the next
    // primary touch is a new sequence. Never interrupt another live finger.
    if (e.pointerType === 'touch' && e.isPrimary && hasTouch()) {
      for (const c of controls) if (c.touch !== null && c.pointer() !== null) c.clear();
    }
  }, true);
  function reconcile(e) {
    for (const c of controls) {
      const id = c.touch;
      if (id === null) continue;
      let down = false;
      for (let i = 0; i < e.touches.length; i++) {
        if (e.touches[i].identifier === id) { down = true; break; }
      }
      if (down) continue;
      c.touch = null;
      const pointer = c.pointer();
      if (pointer === null) continue;
      // WebKit can send touchend before pointerup. Allow the scene tap to
      // finish, but never let a delayed release touch a new gesture.
      if (c.el === scene && e.type === 'touchend') {
        requestAnimationFrame(() => {
          if (c.touch === null && c.pointer() === pointer) c.clear();
        });
      } else c.clear();
    }
  }
  for (const type of ['touchend','touchcancel']) {
    window.addEventListener(type, reconcile, {capture:true, passive:true});
  }
  return (el, pointer, clear) => {
    const c = {el, pointer, touch:null, clear() { c.touch = null; clear(); }};
    controls.push(c);
    el.addEventListener('touchstart', e => {
      if (!active()) return;
      if (e.cancelable) e.preventDefault();
      // The element that receives touchstart stays the target after a drag.
      if (c.touch === null && e.changedTouches.length) c.touch = e.changedTouches[0].identifier;
    }, {passive:false});
    return c.clear;
  };
}
