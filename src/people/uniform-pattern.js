import { trimColors } from '../shared/return-data.mjs';

// Hand-drawn pattern in garment coordinates, shared by the fabric and the keepsake.
// x=0 is the wearer's right when looking at the front.
export function cloud(c, x, y, w, trim, silver = '#9ea6a8') {
  c.save();
  c.translate(x, y);
  c.scale(w / 456, w / 456);
  c.fillStyle = silver;
  c.fill(
    new Path2D(
      'M2 109 Q2 91 51 70 C67 122 82 115 118 82 C143 48 199 74 176 134 C165 174 97 193 57 220 C143 284 248 169 306 192 C316 195 323 214 331 222 Q375 199 443 136 L434 160 L452 151 L441 168 L453 166 Q424 203 347 248 C303 279 302 235 295 218 C240 248 181 284 125 284 C70 283 1 273 2 239 C-2 177 128 169 133 126 Q136 115 127 122 C68 168 6 158 2 122 Z',
    ),
  );
  for (let i = 0; i < 24; i++) {
    const a = 423 + ((i * 37) % 30),
      b = 173 - (a - 420) + ((i * 19) % 11);
    c.fillRect(a, b, (i % 4) + 1, 2 + (i % 7));
  }
  c.fillStyle = trimColors[trim] || trim || '#90989b';
  c.beginPath();
  c.ellipse(120, 33, 30, 32, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
export function badge(c, x, y, width) {
  c.save();
  c.translate(x, y);
  c.scale(width / 240, width / 240);
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.fillStyle = '#f7f7f4';
  c.fillRect(-120, -29, 240, 58);
  c.fillStyle = '#244698';
  c.fillRect(-119, -28, 56, 56);
  c.font = 'bold 33px serif';
  c.fillText('云大附中', 28, 1);
  cloud(c, -113, -17, 45, 'white', '#fff');
  c.restore();
}
function fill(g, path, color, edge) {
  const p = new Path2D(path);
  g.fillStyle = color;
  g.fill(p);
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = 1.7;
    g.stroke(p);
  }
}
// A small cut-out jacket for the card and non-WebGL browsers.
export function flatJacket(g, x, y, w, trim, girl = false) {
  const black = trim === 'black';
  const dark = '#161d28',
    light = '#fffefd',
    gray = '#949caa';
  g.save();
  g.translate(x, y);
  g.scale(w / 400, w / 400);
  g.lineJoin = 'round';
  g.shadowColor = '#1b2c343d';
  g.shadowBlur = 8;
  g.shadowOffsetY = 6;
  const shape =
    'M147 30 L113 44 Q74 50 62 91 L8 324 L49 338 L92 175 L87 340 Q202 357 313 340 L308 175 L351 338 L392 324 L338 91 Q326 50 287 44 L253 30 L233 14 L167 14Z';
  const fade = g.createLinearGradient(82, 0, 312, 0);
  (black
    ? ['#121825', '#293344', '#171f2d', '#28313d', '#111825']
    : ['#dadbdd', '#fff', '#f8f8fc', '#fff', '#e2e5e8']
  ).forEach((color, i) => fade.addColorStop(i / 4, color));
  fill(g, shape, fade, black ? '#1c2029' : '#b9bec3');
  g.shadowColor = 'transparent';
  for (const s of [-1, 1]) {
    g.save();
    if (s === 1) {
      g.translate(400, 0);
      g.scale(-1, 1);
    }
    if (!black) {
      fill(g, 'M98 51 Q69 55 58 102 L8 323 L20 325 L70 105 Q80 64 98 51', dark);
      fill(g, 'M68 125 L23 324 L26 324 L71 125Z', gray);
      fill(g, 'M93 139 L78 218 L88 188 L87 340 L104 342 Q119 227 93 139', dark);
      fill(g, 'M9 321 L49 334 L44 354 L4 344Z', dark);
    } else {
      fill(g, 'M43 177 L16 298 L48 311 L93 133 L85 128Z', '#1b2331');
      fill(g, 'M111 240L170 249 L167 263 L109 255Z', '#171d29', '#313b48');
    }
    g.restore();
  }
  if (black) {
    fill(g, 'M155 22 L245 22 L200 185Z', light);
    fill(g, 'M161 22 L195 94 L168 76 L151 41Z', '#e9eaf0');
    fill(g, 'M239 22 L205 94 L232 76 L249 41Z', '#e9eaf0');
    fill(g, 'M162 17L123 68 L149 74 L133 83 L201 198 L180 79Z', '#252f40', '#363d49');
    fill(g, 'M238 17L277 68 L251 74 L267 83 L198 198 L220 79Z', '#222a39', '#363d49');
    if (girl) {
      fill(g, 'M174 32 L200 62 L226 32 L213 90 L200 146 L187 90Z', '#f9faf8');
      fill(g, 'M193 172L207 172L209 310L201 313Z', '#191f2c');
    }
    for (let yy of girl ? [183, 236, 289] : [200, 255]) {
      g.beginPath();
      g.arc(198, yy, 5, 0, Math.PI * 2);
      g.fillStyle = '#0c0e12';
      g.fill();
    }
    badge(g, 258, 129, 56);
    cloud(g, 21, 290, 21, '#4068b9', '#607abb');
  } else {
    const ink = trimColors[trim] || gray;
    cloud(g, 110, 195, 184, trim);
    fill(g, 'M165 11 L238 11 L260 64 L220 66 L200 84 L178 66 L139 64Z', dark);
    fill(g, 'M168 17 Q198 56 232 17 L220 63 L200 84 L180 63Z', light, '#dddfe2');
    g.fillStyle = '#dfe1e4';
    g.fillRect(196, 83, 8, 262);
    g.fillStyle = '#b0b5b8';
    g.fillRect(199, 84, 2, 261);
    g.fillStyle = '#848885';
    g.fillRect(197, 84, 6, 15);
    g.save();
    g.translate(37, 190);
    g.rotate(0.24);
    g.fillStyle = light;
    g.fillRect(0, 0, 46, 39);
    g.fillStyle = ink;
    g.fillRect(0, 0, 46, 5);
    g.fillRect(0, 35, 46, 5);
    cloud(g, 6, 10, 27, trim, '#828a90');
    g.restore();
    badge(g, 259, 109, 48);
  }
  g.restore();
}
