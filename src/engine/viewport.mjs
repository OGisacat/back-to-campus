// The boot script runs before the 3D bundle. Scene tools and the standalone
// export have no webview budget and keep their authored resolution.
export const constrained = globalThis.campusBoot?.light === true;
export const recovering = globalThis.campusBoot?.mode === 'safe';
// Keep the first iOS frame at the old ~1.16 px per CSS pixel. The
// larger drawing buffer is used only after the opening cover is gone.
export const firstScale = recovering ? .68 : constrained ? .61 : 1;

export function pixelRatio(w,h,dpr,coarse,scale) {
  const mobile=constrained || coarse;
  const maxDpr=recovering ? 1.16 : constrained ? 1.9 : mobile ? 2 : 1.75;
  const budget=recovering ? 440000 : constrained ? 1160000 : mobile ? 1440000 : 3456000;
  const cap=Math.sqrt(budget/(w*h));
  const peak=Math.min(dpr,maxDpr,cap);
  // Do not undersample small screens merely because their DPR is low.
  const minRatio=mobile && !recovering ? Math.min(1,peak,Math.sqrt(430000/(w*h))) : Math.min(.55,peak);
  return Math.max(minRatio,peak*scale);
}

// Immutable artwork can be reduced after painting. Keep small labels
// readable and leave live canvases in their own drawing coordinates.
export function textureScale(w, h, repeat = false) {
  if (!constrained || w*h <= 96*96) return 1;
  // A pixel on brick or paving repeats across an entire building.
  // Retain the small mortar lines without enlarging large poster atlases.
  if (repeat && !recovering && w*h<=512*512) return .8;
  const large = w*h > 248000;
  const ratio = large ? (recovering ? .37 : .5) : (recovering ? .52 : .66);
  return Math.min(1, Math.max(Math.min(1, 40/Math.min(w,h)), ratio));
}
