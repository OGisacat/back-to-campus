import { trimColors } from '../shared/return-data.mjs';

export function cardPainter(canvas, refresh) {
  let lastView = '';
  let g;
  // The short, off-axis render is built into the page. Even if a visitor
  // saves immediately, the card never has to fetch a photo from the gallery.
  const photo = document.getElementById('ticketGate');
  if (!photo.complete) photo.addEventListener('load', refresh, { once: true });
  return ({ name, student, year, classNo, trim, visitor }, english, portrait, uniform) => {
    // Do not redraw a 1.2 MP card when a button is pressed or the full
    // student number changes while its masked suffix remains the same.
    const last = student ? (student.length < 4 ? '••••' : '••••  ' + student.slice(-2)) : '';
    const view = JSON.stringify([visitor, name, last, year, classNo, trim, english, uniform, photo.naturalWidth, portrait.dataset.revision]);
    if (lastView === view) return;
    // A visit to the campus shouldn't allocate the full card canvas.
    g ??= canvas.getContext('2d');
    if (!g) return;
    lastView = view;
    const tr = (cn, en) => (english ? en : cn);
    const dark = '#153e3c',
      red = '#b44732';
    const line = trimColors[uniform] || '#28343b';
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#faf4e3';
    g.fillRect(0, 0, 1380, 876);
    g.fillStyle = '#18473f';
    g.fillRect(0, 0, 1380, 25);
    g.fillStyle = line;
    g.fillRect(1050, 0, 330, 25);
    function words(text, x, y, font, color, maxSize, align = 'left') {
      g.save();
      g.font = font;
      g.textBaseline = 'middle';
      g.textAlign = align;
      g.fillStyle = color;
      g.fillText(text, x, y, maxSize);
      g.restore();
    }
    const font = ' "PingFang SC", "Microsoft YaHei", sans-serif';
    words(tr('云大附中', 'YUSS'), 66, 105, english ? 'bold 68px Georgia' : '75px Brush, serif', dark, 366);
    words(tr('返 校 纪 念 卡', 'BACK TO CAMPUS'), english ? 315 : 428, 109, '600 38px' + font, dark, 492);
    words(visitor ? 'No.  '+String(visitor).padStart(5,'0') : 'YUSS    /    121', 1310, 108, 'bold 37px Georgia', visitor?red:dark, 355, 'right');
    g.save();
    g.beginPath();
    g.rect(0, 177, 1380, 352);
    g.clip();
    if (photo.naturalWidth) {
      g.drawImage(photo, 0, 177, 1380, 352);
      const tint = g.createLinearGradient(0, 179, 0, 529);
      tint.addColorStop(0, '#ffeed71c');
      tint.addColorStop(1, '#56330e20');
      g.fillStyle = tint;
      g.fillRect(0, 177, 1380, 352);
    } else {
      g.fillStyle = '#346762';
      g.fillRect(0, 177, 1380, 352);
      g.fillStyle = '#ffffff42';
      for (let i = 0; i < 10; i++) g.fillRect(65 + 131 * i, 220, 102, 195);
      words(tr('云 大 附 中   ·   一 二 一', 'YUSS    /    121'), 460, 355, 'bold 54px' + font, 'white', 760, 'center');
    }
    g.restore();
    g.fillStyle = line;
    g.fillRect(0, 529, 1380, 12);
    const label = name || tr('云附同学', 'YUSS alumnus');
    // Fit long names at their natural proportions without touching the seal.
    g.font = 'bold 61px' + font;
    const nameSize = Math.min(61, Math.floor(61 * 636 / Math.max(1, g.measureText(label).width)));
    if (nameSize >= 38) {
      words(label, 72, 624, 'bold ' + nameSize + 'px' + font, dark, 636);
    } else {
      const letters = Array.from(label);
      const middle = Math.ceil(letters.length / 2);
      const size = 'bold 41px' + font;
      words(letters.slice(0, middle).join(''), 72, 597, size, dark, 636);
      words(letters.slice(middle).join(''), 72, 646, size, dark, 636);
    }
    const grade = year ? (english ? 'Class of ' + year : year + ' 届') : tr('毕业年份', 'Graduation year');
    const room = classNo
      ? english
        ? 'Class ' + classNo
        : '初三（' + classNo + '）班'
      : tr('初三班级', 'Your class');
    words(
      year || classNo
        ? [year ? grade : '', classNo ? room : ''].filter(Boolean).join('   /   ')
        : tr('YUSS   /   一二一校区', 'YUSS   /   121 Campus'),
      74,
      714,
      '600 41px' + font,
      dark,
      667,
    );
    words(
      last ? tr('学号   ', 'No.  ') + last : tr('一二一大街    云南 · 昆明', '121 Street    Kunming'),
      74,
      806,
      '500 36px' + font,
      '#50625a',
      637,
    );
    g.save();
    // The inset is larger than a physical ID photo to keep the personal
    // details legible in the small on-screen preview as well as the PNG.
    g.translate(1128, 546);
    g.rotate(0.038);
    g.fillStyle = '#fffdf6';
    g.shadowColor = 'rgba(34,38,27,.34)';
    g.shadowBlur = 24;
    g.shadowOffsetY = 8;
    g.fillRect(-207, -282, 414, 564);
    g.shadowColor = 'transparent';
    g.beginPath();
    g.rect(-190, -265, 380, 528);
    g.clip();
    const sky = g.createLinearGradient(-120, -265, 160, 260);
    sky.addColorStop(0, '#acd0cf');
    sky.addColorStop(0.62, '#dce5d9');
    sky.addColorStop(1, '#f9ebd3');
    g.fillStyle = sky;
    g.fillRect(-190, -265, 380, 528);
    g.imageSmoothingQuality = 'high';
    const w = 528 * portrait.width / portrait.height;
    g.drawImage(portrait, -w / 2, -265, w, 528);
    g.restore();
    g.save();
    g.translate(852, 675);
    g.rotate(-0.185);
    g.fillStyle = red;
    g.strokeStyle = red;
    for (const [radius, width] of [
      [103, 6],
      [91, 2],
    ]) {
      g.lineWidth = width;
      g.beginPath();
      g.arc(0, 0, radius, 0, Math.PI * 2);
      g.stroke();
    }
    words('Y U S S', 0, -53, 'bold 22px Georgia', red, 118, 'center');
    words('返校', 0, 0, 'bold 49px "Songti SC", serif', red, 118, 'center');
    words('1 2 1', 0, 51, 'bold 29px Georgia', red, 100, 'center');
    g.restore();
    g.restore();
    canvas.setAttribute(
      'aria-label',
      tr('含个人形象的本机返校卡，学号已遮挡', 'Alumni card with a local portrait and masked student number'),
    );
  };
}
