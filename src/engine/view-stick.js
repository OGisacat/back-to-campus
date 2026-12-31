// The single movement stick steers when pushed sideways. Pitch always
// belongs to the finger dragging the scenery, never the walking thumb.
export function steering() {
  let rate = 0;
  return {
    reset() { rate = 0; },
    turn(axis, dt) {
      const lateral = Math.abs(axis);
      // Keep walking straight even when the thumb drifts a little sideways.
      if (lateral <= .185 || !(dt > 0)) {
        rate = 0;
        return 0;
      }
      const direction = Math.sign(axis);
      if (direction * rate < 0) rate = 0;
      const fraction = Math.min(1, (lateral - .185) / .815);
      const aim = direction * (34 * Math.PI / 180) * Math.pow(fraction, 1.42);
      // Integrate the acceleration over the frame, limiting long frames
      // so that a busy phone cannot produce a sudden large rotation.
      const elapsed = Math.min(dt, .05);
      const tau = Math.abs(aim) > Math.abs(rate) ? .095 : .035;
      const delta = (aim - rate) * -Math.expm1(-elapsed / tau);
      rate += delta;
      return aim * elapsed - tau * delta;
    },
  };
}
