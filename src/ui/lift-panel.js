import { inCabin, liftLanding, liftPose, nearestCar } from '../min/min-lift.js';
import { MIN_HALL as hall } from '../grounds/terrain.js';

const $ = (id) => document.getElementById(id);
export function liftControls(move, jump, available, rooms) {
  const destination = (f) => {
    if (f === 1) return '大厅';
    const stored = rooms.filter((r) => r.block.name === '敏苑' && r.floor === f && r.canAssign);
    // Only show a range when all six displayed class labels warrant it.
    // A visitor can move their own plaque, including to the sixth floor.
    if (stored.some((r) => r.custom)) return '';
    const codes = stored
      .map((r) => r.code)
      .filter(Boolean)
      .sort((a, b) => a - b);
    return codes.length === 6 && codes[5] - codes[0] === 5
      ? (codes[0] % 100) + '–' + (codes[5] % 100) + ' 班'
      : f === 6
        ? '自习室'
        : '';
  };
  const button = $('liftAction'),
    panel = $('liftPanel');
  const choices = Array.from(panel.querySelectorAll('[data-floor]'));
  let car = 1;
  const current = () => (available() && move.mode() === 'ground' ? liftLanding(move.p) : 0);
  const show = () => {
    const n = current(),
      p = move.p;
    const dx = hall.liftXs[nearestCar(p)-1] - p.x,
      dz = hall.back - p.z;
    const distance = Math.hypot(dx, dz);
    const faces =
      n && (inCabin(p) || distance < 1.05 || dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw) > 0.73 * distance);
    if (button.hidden !== !faces) button.hidden = !faces;
    if (faces) {
      const text = inCabin(p) ? n + ' 楼 · 选楼层' : '乘电梯';
      const label = button.querySelector('span');
      if (label.textContent !== text) label.textContent = text;
    }
  };
  function open(selected = nearestCar(move.p)) {
    const n = current();
    if (!n || panel.open) return;
    car = selected;
    move.reset();
    $('liftTitle').textContent = '敏苑 · '+(car === 1 ? '左' : '右')+'侧电梯';
    $('liftCurrent').textContent = '当前在 ' + n + ' 楼';
    for (const choice of choices) {
      const here = +choice.dataset.floor === n;
      choice.disabled = here;
      choice.setAttribute('aria-current', String(here));
      choice.lastElementChild.textContent = here ? '本层' : destination(+choice.dataset.floor);
    }
    panel.showModal();
  }
  button.onclick = () => open();
  function ride(choice) {
    if (!panel.open || choice.disabled) return;
    const from = liftLanding(move.p),
      to = +choice.dataset.floor;
    if (!from || from === to) return;
    const label = to === 1 ? '敏苑 · 一楼大厅' : '敏苑 · ' + to + ' 楼';
    jump({ pose: liftPose(to,car), zh: label, en: label, ride: { from, to, car } });
  }
  choices.forEach((choice) => (choice.onclick = () => ride(choice)));
  panel.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !/^[1-6]$/.test(e.key)) return;
    e.preventDefault();
    ride(choices.find((c) => c.dataset.floor === e.key));
  });
  function progress({ from, to }) {
    const sign = Math.sign(to - from),
      steps = Math.abs(from - to);
    const readout = $('liftProgress'),
      value = readout.querySelector('b');
    readout.hidden = false;
    for (let i = 0; i <= steps; i++) {
      const n = from + i * sign;
      const tell = () => {
        value.textContent = (i === steps ? '' : sign === 1 ? '↑ ' : '↓ ') + n + ' F';
      };
      if (i) setTimeout(tell, 165 + 180 * i);
      else tell();
    }
    return 555 + 180 * steps;
  }
  return { show, open, progress };
}
