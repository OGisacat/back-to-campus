// The boot script runs before the 3D bundle. Scene tools and the standalone
// export have no webview budget and keep their authored resolution.
export const constrained = globalThis.campusBoot?.light === true;
export const recovering = globalThis.campusBoot?.mode === 'safe';
export const firstScale = recovering ? .68 : constrained ? .82 : 1;

// Immutable artwork can be reduced after painting. Keep small labels
// readable and leave live canvases in their own drawing coordinates.
export function textureScale(w, h) {
  if (!constrained || w*h <= 96*96) return 1;
  const large = w*h > 248000;
  const ratio = large ? (recovering ? .37 : .5) : (recovering ? .52 : .66);
  return Math.min(1, Math.max(Math.min(1, 40/Math.min(w,h)), ratio));
}
