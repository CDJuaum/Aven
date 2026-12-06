// Generates every Aven logo asset (pure-path SVG, PNG, ICO) into ../../brand.
// Wordmark is Geist Medium (SIL OFL 1.1) converted to outlines, so SVGs need no font.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '../../brand');
const svgDir = path.join(out, 'svg');
const pngDir = path.join(out, 'png');
fs.mkdirSync(svgDir, { recursive: true });
fs.mkdirSync(pngDir, { recursive: true });

// ---------- geometry (512 x 512 symbol space) ----------
const f = (n) => +n.toFixed(2);
function roundedPoly(pts, radii) {
  const n = pts.length;
  const seg = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], r = radii[i];
    const un = (q) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); return [dx / l, dy / l]; };
    const ua = un(a), ub = un(b);
    seg.push([[p[0] + ua[0] * r, p[1] + ua[1] * r], p, [p[0] + ub[0] * r, p[1] + ub[1] * r]]);
  }
  let d = `M${f(seg[0][2][0])} ${f(seg[0][2][1])}`;
  for (let i = 1; i <= n; i++) {
    const [s, c, e] = seg[i % n];
    d += `L${f(s[0])} ${f(s[1])}Q${f(c[0])} ${f(c[1])} ${f(e[0])} ${f(e[1])}`;
  }
  return d + 'Z';
}
const A_PATH = roundedPoly(
  [[256, 56], [472, 456], [356, 456], [256, 246], [156, 456], [40, 456]],
  [30, 16, 16, 10, 16, 16],
);
const SWOOSH = 'M40 452C150 364 330 304 506 280C352 336 226 410 128 472Q70 502 40 452Z';
const GAP = 26; // stroke width of the cut-out around the swoosh

// ---------- palettes ----------
const PAL = {
  dark: { a: ['#CDBFFE', '#7656DB'], s: ['#EAE4FF', '#AA8DFB'], text: '#F1F0F5' },
  light: { a: ['#8C70E6', '#573BBB'], s: ['#B5A0F5', '#8064C9'], text: '#252532' },
  mono: (c) => ({ flat: c, text: c }),
};

// Symbol as a <g>-less fragment. `p` is a palette; `id` makes gradient/mask ids unique per file.
function symbol(p, id) {
  const mask = `<mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><rect width="512" height="512" fill="#fff"/><path d="${SWOOSH}" fill="#000" stroke="#000" stroke-width="${GAP}" stroke-linejoin="round"/></mask>`;
  if (p.flat) {
    return `<defs>${mask}</defs><path d="${A_PATH}" fill="${p.flat}" mask="url(#${id}m)"/><path d="${SWOOSH}" fill="${p.flat}"/>`;
  }
  const grad = (n, [c1, c2], x1, y1, x2, y2) =>
    `<linearGradient id="${id}${n}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
  return `<defs>${grad('a', p.a, 120, 60, 420, 470)}${grad('s', p.s, 40, 460, 506, 222)}${mask}</defs>` +
    `<path d="${A_PATH}" fill="url(#${id}a)" mask="url(#${id}m)"/><path d="${SWOOSH}" fill="url(#${id}s)"/>`;
}

const svg = (vb, body, title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="${title}"><title>${title}</title>${body}</svg>\n`;
const write = (name, content) => fs.writeFileSync(path.join(svgDir, name), content);

// ---------- wordmark ----------
const font = opentype.loadSync(path.resolve(here, 'node_modules/geist/dist/fonts/geist-sans/Geist-Medium.ttf'));
const FS = 400, TRACK = -0.012 * FS;
const wm = font.getPath('Aven', 0, 0, FS, { letterSpacing: TRACK / FS });
const bb = wm.getBoundingBox();
const WM_X = 560 - bb.x1; // 48 px optical gap after the symbol's swoosh tip (506)
const WM_Y = 256 - (bb.y1 + bb.y2) / 2; // centre the text block on the symbol's midline
const wmPath = (fill) => {
  const p = font.getPath('Aven', WM_X, WM_Y, FS, { letterSpacing: TRACK / FS });
  return `<path d="${p.toPathData(2)}" fill="${fill}"/>`;
};
const LOCKUP_W = Math.ceil(WM_X + bb.x2 + 40);
const lockup = (p, id, title) =>
  svg(`0 0 ${LOCKUP_W} 512`, symbol(p, id) + wmPath(p.text), title);

// ---------- SVG set ----------
write('aven-symbol.svg', svg('0 0 512 512', symbol(PAL.dark, 's'), 'Aven symbol'));
write('aven-symbol-on-light.svg', svg('0 0 512 512', symbol(PAL.light, 's'), 'Aven symbol'));
write('aven-symbol-mono-black.svg', svg('0 0 512 512', symbol(PAL.mono('#000'), 's'), 'Aven symbol'));
write('aven-symbol-mono-white.svg', svg('0 0 512 512', symbol(PAL.mono('#fff'), 's'), 'Aven symbol'));
write('aven-logo-on-dark.svg', lockup(PAL.dark, 'l', 'Aven'));
write('aven-logo-on-light.svg', lockup(PAL.light, 'l', 'Aven'));
write('aven-logo-mono-black.svg', lockup(PAL.mono('#000'), 'l', 'Aven'));
write('aven-logo-mono-white.svg', lockup(PAL.mono('#fff'), 'l', 'Aven'));

// App icon: dark rounded tile, symbol at 62%, optically centred.
const ICON_SCALE = 0.62, ICON_SHIFT_Y = 6;
const tx = (512 - 512 * ICON_SCALE) / 2, ty = (512 - 512 * ICON_SCALE) / 2 + ICON_SHIFT_Y;
write('aven-app-icon.svg', svg('0 0 512 512',
  `<rect width="512" height="512" rx="112" fill="#0D0F18"/><g transform="translate(${f(tx)} ${f(ty)}) scale(${ICON_SCALE})">${symbol(PAL.dark, 'i')}</g>`, 'Aven app icon'));

// Favicon: flat colours, bigger gap, no tile -> reads on light and dark tab strips.
const FAV = { flat: '#8F72F2' };
write('aven-favicon.svg', svg('0 0 512 512',
  `<defs><mask id="fm" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><rect width="512" height="512" fill="#fff"/><path d="${SWOOSH}" fill="#000" stroke="#000" stroke-width="52" stroke-linejoin="round"/></mask></defs>` +
  `<path d="${A_PATH}" fill="${FAV.flat}" mask="url(#fm)"/><path d="${SWOOSH}" fill="#B9A6FB"/>`, 'Aven favicon'));

// ---------- PNG / ICO ----------
const png = (file, size, name, bg) =>
  sharp(fs.readFileSync(path.join(svgDir, file)), { density: 384 })
    .resize(size, size, { fit: 'contain', background: bg ?? { r: 0, g: 0, b: 0, alpha: 0 } })
    .png().toFile(path.join(pngDir, name));
const jobs = [];
for (const s of [16, 24, 32, 48, 64, 128, 256, 512, 1024]) jobs.push(png('aven-app-icon.svg', s, `aven-app-icon-${s}.png`));
for (const s of [16, 32, 48, 180]) jobs.push(png('aven-favicon.svg', s, `aven-favicon-${s}.png`));
for (const s of [256, 1024]) {
  jobs.push(png('aven-symbol.svg', s, `aven-symbol-${s}.png`));
  jobs.push(png('aven-symbol-mono-black.svg', s, `aven-symbol-mono-black-${s}.png`));
  jobs.push(png('aven-symbol-mono-white.svg', s, `aven-symbol-mono-white-${s}.png`));
}
for (const [file, name, bg] of [
  ['aven-logo-on-dark.svg', 'aven-logo-on-dark.png', { r: 13, g: 15, b: 24, alpha: 1 }],
  ['aven-logo-on-light.svg', 'aven-logo-on-light.png', { r: 247, g: 245, b: 240, alpha: 1 }],
  ['aven-logo-mono-black.svg', 'aven-logo-mono-black.png', { r: 255, g: 255, b: 255, alpha: 1 }],
  ['aven-logo-mono-white.svg', 'aven-logo-mono-white.png', { r: 0, g: 0, b: 0, alpha: 1 }],
]) {
  jobs.push(
    sharp(fs.readFileSync(path.join(svgDir, file)), { density: 384 })
      .resize({ width: 1600 })
      .flatten({ background: bg })
      .extend({ top: 160, bottom: 160, left: 160, right: 160, background: bg })
      .png().toFile(path.join(pngDir, name)),
  );
}
await Promise.all(jobs);

// ICO with embedded PNGs (supported since Windows Vista).
function ico(files, dest) {
  const imgs = files.map((p) => fs.readFileSync(p));
  const head = Buffer.alloc(6); head.writeUInt16LE(1, 2); head.writeUInt16LE(imgs.length, 4);
  let off = 6 + 16 * imgs.length;
  const dir = imgs.map((b, i) => {
    const sz = parseInt(files[i].match(/-(\d+)\.png$/)[1], 10);
    const e = Buffer.alloc(16);
    e[0] = sz >= 256 ? 0 : sz; e[1] = sz >= 256 ? 0 : sz;
    e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(b.length, 8); e.writeUInt32LE(off, 12);
    off += b.length; return e;
  });
  fs.writeFileSync(dest, Buffer.concat([head, ...dir, ...imgs]));
}
ico([16, 32, 48, 256].map((s) => path.join(pngDir, `aven-app-icon-${s}.png`)), path.join(out, 'aven-app-icon.ico'));
ico([16, 32, 48].map((s) => path.join(pngDir, `aven-favicon-${s}.png`)), path.join(out, 'favicon.ico'));
console.log('brand assets written to', out);
