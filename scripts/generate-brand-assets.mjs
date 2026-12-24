#!/usr/bin/env node
/**
 * Sfraa «سفرة» brand asset generator (wave C).
 *
 * Source of truth for the table-compass mark: a round dining table seen
 * from above that is also a compass, with a dashed route and destination pin.
 * See DESIGN.md (tokens) and docs/brand-assets.md (usage + store plan).
 *
 * No npm dependencies: icons are rasterised here (supersampled stamps +
 * box downscale + a small PNG encoder on node:zlib), so this runs anywhere
 * Node >= 18 runs. Lockup PNG / OG / Play feature graphic need text shaping
 * (Arabic), so those three are delegated to Python + Pillow + libraqm when
 * available and skipped with a warning otherwise — icons never depend on it.
 *
 * Usage:  node scripts/generate-brand-assets.mjs [--no-text]
 * Writes: public/favicon.svg, public/brand/*, public/manifest.webmanifest,
 *         src/app/api/icon/iconData.generated.ts,
 *         android/app/src/main/res/{drawable*,values,mipmap-*}/ic_launcher*,
 *         ios/App/App/Assets.xcassets/{AppIcon.appiconset,Splash.imageset}/*
 * It does NOT build native apps and does not touch pages/layout/globals.
 */
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const NO_TEXT = process.argv.includes('--no-text');

/* ------------------------------------------------------------------ tokens */
export const C = {
  petrol: '#14575a', // --brand-petrol
  petrolDeep: '#0e4448', // --brand-petrol-deep
  saffron: '#f0b27a', // --brand-saffron (destination dot)
  clay: '#c96f4a', // --brand-clay (origin dot, sparing)
  paper: '#fbf6ec', // --brand-paper
  ink: '#20302e',
  muted: '#5f6f68',
  apricot: '#f0b27a',
  sage: '#8fae94',
  sageLight: '#a8c3a5',
  cream: '#fbf6ec',
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/* ------------------------------------------------------- mark geometry (512)
 * Bbox incl. dots: x 76..442, y 130..382 — optically centred on 256,256.
 * Keep in sync with DESIGN.md: dashed «س» route + saffron destination dot. */
const ROUTE = [
  [100, 358],
  [128, 262], [160, 236], [196, 290],
  [224, 332], [254, 320], [284, 252],
  [312, 188], [346, 158], [398, 162],
];
const ORIGIN = { x: 100, y: 358, r: 24 }; // clay
const DEST = { x: 406, y: 166, r: 36 }; // saffron, petrol core
const DOT_R = 19; // route dot radius (stroke-width 38 in SVG)
const DOT_GAP = 45; // centre-to-centre spacing along the path

const cubic = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  return [
    u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0],
    u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1],
  ];
};
/** Route dot centres, evenly spaced by arc length, clear of both end dots. */
function routeDots() {
  const pts = [];
  for (let s = 0; s < 3; s++)
    for (let i = 0; i <= 400; i++)
      pts.push(cubic(ROUTE[s * 3], ROUTE[s * 3 + 1], ROUTE[s * 3 + 2], ROUTE[s * 3 + 3], i / 400));
  const dots = [];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc >= DOT_GAP) { dots.push(pts[i]); acc = 0; }
  }
  return dots.filter(([x, y]) =>
    Math.hypot(x - ORIGIN.x, y - ORIGIN.y) > ORIGIN.r + DOT_R * 0.4 &&
    Math.hypot(x - DEST.x, y - DEST.y) > DEST.r + DOT_R * 0.4);
}
const DOTS = routeDots();
const pathD = (k = 1, dx = 0, dy = 0) => {
  const p = ROUTE.map(([x, y]) => [+(x * k + dx).toFixed(2), +(y * k + dy).toFixed(2)]);
  return `M${p[0][0]} ${p[0][1]} C${p[1][0]} ${p[1][1]} ${p[2][0]} ${p[2][1]} ${p[3][0]} ${p[3][1]}` +
    ` C${p[4][0]} ${p[4][1]} ${p[5][0]} ${p[5][1]} ${p[6][0]} ${p[6][1]}` +
    ` C${p[7][0]} ${p[7][1]} ${p[8][0]} ${p[8][1]} ${p[9][0]} ${p[9][1]}`;
};

/** Variants: primary (petrol), dark (petrol-deep), light (paper), tinted (iOS). */
const VARIANTS = {
  primary: { bg: C.petrol, ring: C.cream, inner: C.sageLight, route: C.apricot, pin: C.apricot, pinCore: C.petrol, center: C.cream },
  dark: { bg: C.petrolDeep, ring: C.cream, inner: C.sageLight, route: C.apricot, pin: C.apricot, pinCore: C.petrolDeep, center: C.cream },
  light: { bg: C.cream, ring: C.petrol, inner: C.sage, route: '#d98a4b', pin: '#e59a5c', pinCore: C.cream, center: C.petrol },
  tinted: { bg: '#000000', ring: '#ffffff', inner: '#bdbdbd', route: '#ffffff', pin: '#ffffff', pinCore: '#000000', center: '#ffffff' },
};

/* ------------------------------------------------------------------- SVG */
function markGroup(v, { scale = 1, tx = 0, ty = 0 } = {}) {
  const k = scale, X = (x) => +(256 + (x - 256) * k + tx).toFixed(2), Y = (y) => +(256 + (y - 256) * k + ty).toFixed(2);
  const route = `M${X(160)} ${Y(344)} C${X(208)} ${Y(272)} ${X(240)} ${Y(320)} ${X(280)} ${Y(272)} C${X(304)} ${Y(240)} ${X(328)} ${Y(224)} ${X(360)} ${Y(224)}`;
  return [
    `<circle cx="${X(256)}" cy="${Y(256)}" r="${152 * k}" fill="none" stroke="${v.ring}" stroke-width="${26 * k}"/>`,
    `<circle cx="${X(256)}" cy="${Y(256)}" r="${92 * k}" fill="none" stroke="${v.inner}" stroke-width="${16 * k}"/>`,
    `<path d="M${X(256)} ${Y(80)}v${48 * k}M${X(256)} ${Y(384)}v${48 * k}M${X(80)} ${Y(256)}h${48 * k}M${X(384)} ${Y(256)}h${48 * k}" stroke="${v.ring}" stroke-width="${24 * k}" stroke-linecap="round"/>`,
    `<path d="${route}" fill="none" stroke="${v.route}" stroke-width="${27 * k}" stroke-linecap="round" stroke-dasharray="0.1 ${48 * k}"/>`,
    `<circle cx="${X(256)}" cy="${Y(256)}" r="${24 * k}" fill="${v.center}"/>`,
    `<path d="M${X(360)} ${Y(144)}c${30 * k} 0 ${48 * k} ${19 * k} ${48 * k} ${42 * k} 0 ${32 * k} ${-48 * k} ${70 * k} ${-48 * k} ${70 * k}s${-48 * k} ${-38 * k} ${-48 * k} ${-70 * k}c0 ${-23 * k} ${18 * k} ${-42 * k} ${48 * k} ${-42 * k}z" fill="${v.pin}"/>`,
    `<circle cx="${X(360)}" cy="${Y(186)}" r="${18 * k}" fill="${v.pinCore}"/>`,
  ].join('\n  ');
}
const svgIcon = (v, { rounded = true, scale = 1, title = 'سفرة Sfraa' } = {}) =>
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="${title}">
  <title>${title}</title>
  <rect width="512" height="512"${rounded ? ' rx="112"' : ''} fill="${v.bg}"/>
  ${markGroup(v, { scale })}
</svg>
`;
/** Horizontal lockup. RTL is primary (mark first, at the right); LTR mirrors it.
 *  Text is live <text> in IBM Plex Sans Arabic — outline it before print use;
 *  PNG lockups (public/brand/logo-on-*.png) are the font-independent version. */
function svgLockup(onDark, rtl = true) {
  const v = onDark ? VARIANTS.dark : VARIANTS.primary;
  const word = onDark ? C.paper : C.petrol;
  const sub = onDark ? '#d8cbb2' : C.muted;
  const iconX = rtl ? 340 : 20;
  const textX = rtl ? 308 : 252;
  const anchor = rtl ? 'end' : 'start';
  const k = 200 / 512;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 240" role="img" aria-label="سفرة sfraa">
  <title>سفرة — sfraa</title>
  <rect x="${iconX}" y="20" width="200" height="200" rx="46" fill="${v.bg}"/>
  <g transform="translate(${iconX} 20) scale(${k})">
  ${markGroup(v)}
  </g>
  <text x="${textX}" y="112" text-anchor="${anchor}" direction="rtl" font-family="'IBM Plex Sans Arabic','Noto Sans Arabic',sans-serif" font-size="94" font-weight="700" fill="${word}">سفرة</text>
  <text x="${textX}" y="190" text-anchor="${anchor}" font-family="'IBM Plex Sans Arabic','Noto Sans Arabic',sans-serif" font-size="42" font-weight="600" letter-spacing="13" fill="${sub}">sfraa</text>
  <circle cx="${rtl ? textX - 196 : textX + 196}" cy="176" r="9" fill="${C.saffron}"/>
</svg>
`;
}
const faviconSvg = () => {
  const v = VARIANTS.primary;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="سفرة Sfraa">
  <title>سفرة — sfraa</title>
  <rect width="512" height="512" rx="112" fill="${v.bg}"/>
  ${markGroup(v)}
</svg>
`;
};

/* ------------------------------------------------------------- rasteriser */
class Canvas {
  constructor(w, h = w) { this.w = w; this.h = h; this.px = new Uint8ClampedArray(w * h * 4); }
  blend(x, y, [r, g, b], a) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || a <= 0) return;
    const i = (y * this.w + x) * 4, ia = 1 - a;
    this.px[i] = r * a + this.px[i] * ia;
    this.px[i + 1] = g * a + this.px[i + 1] * ia;
    this.px[i + 2] = b * a + this.px[i + 2] * ia;
    this.px[i + 3] = 255 * a + this.px[i + 3] * ia;
  }
  fill(color) {
    const [r, g, b] = hex(color);
    for (let i = 0; i < this.px.length; i += 4) { this.px[i] = r; this.px[i + 1] = g; this.px[i + 2] = b; this.px[i + 3] = 255; }
  }
  roundedRect(x0, y0, w, h, rad, color) {
    const rgb = hex(color);
    for (let y = Math.floor(y0); y < y0 + h; y++) for (let x = Math.floor(x0); x < x0 + w; x++) {
      const qx = Math.max(x0 + rad - (x + 0.5), (x + 0.5) - (x0 + w - rad), 0);
      const qy = Math.max(y0 + rad - (y + 0.5), (y + 0.5) - (y0 + h - rad), 0);
      const d = Math.hypot(qx, qy) - rad;
      this.blend(x, y, rgb, Math.min(1, Math.max(0, 0.5 - d)));
    }
  }
  circle(cx, cy, r, color) {
    const rgb = hex(color);
    for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++)
      for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++)
        this.blend(x, y, rgb, Math.min(1, Math.max(0, r + 0.5 - Math.hypot(x + 0.5 - cx, y + 0.5 - cy))));
  }
  ring(cx, cy, r, width, color) {
    const rgb = hex(color);
    for (let y = Math.floor(cy - r - width); y <= cy + r + width; y++)
      for (let x = Math.floor(cx - r - width); x <= cx + r + width; x++) {
        const d = Math.abs(Math.hypot(x + 0.5 - cx, y + 0.5 - cy) - r);
        this.blend(x, y, rgb, Math.min(1, Math.max(0, width / 2 + 0.5 - d)));
      }
  }
  line(x0, y0, x1, y1, width, color) {
    const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    for (let i = 0; i <= steps; i++) this.circle(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps, width / 2, color);
  }
  polygon(pts, color) {
    const rgb = hex(color), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const inside = (x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++)
      for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++)
        if (inside(x + 0.5, y + 0.5)) this.blend(x, y, rgb, 1);
  }
  /** Area-average downscale (premultiplied, so transparent edges stay clean). */
  downscale(w, h = w) {
    const out = new Canvas(w, h), sx = this.w / w, sy = this.h / h;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0, tot = 0;
      for (let yy = Math.floor(y * sy); yy < Math.ceil((y + 1) * sy); yy++)
        for (let xx = Math.floor(x * sx); xx < Math.ceil((x + 1) * sx); xx++) {
          const wx = Math.min(xx + 1, (x + 1) * sx) - Math.max(xx, x * sx);
          const wy = Math.min(yy + 1, (y + 1) * sy) - Math.max(yy, y * sy);
          const wgt = wx * wy, i = (yy * this.w + xx) * 4, al = this.px[i + 3] / 255;
          r += this.px[i] * al * wgt; g += this.px[i + 1] * al * wgt; b += this.px[i + 2] * al * wgt;
          a += al * wgt; tot += wgt;
        }
      const i = (y * w + x) * 4;
      out.px[i + 3] = (a / tot) * 255;
      if (a > 0) { out.px[i] = r / a; out.px[i + 1] = g / a; out.px[i + 2] = b / a; }
    }
    return out;
  }
}
function drawMark(cv, v, k, c) {
  const X = (x) => c + (x - 256) * k, Y = (y) => c + (y - 256) * k;
  cv.ring(X(256), Y(256), 152 * k, 26 * k, v.ring);
  cv.ring(X(256), Y(256), 92 * k, 16 * k, v.inner);
  cv.line(X(256), Y(80), X(256), Y(128), 24 * k, v.ring);
  cv.line(X(256), Y(384), X(256), Y(432), 24 * k, v.ring);
  cv.line(X(80), Y(256), X(128), Y(256), 24 * k, v.ring);
  cv.line(X(384), Y(256), X(432), Y(256), 24 * k, v.ring);
  // dashed route dots along a gentle S-curve
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, x = 160 + 200 * t, y = 344 - 120 * t + 28 * Math.sin(t * Math.PI * 1.35);
    if (i % 2 === 0) cv.circle(X(x), Y(y), 13.5 * k, v.route);
  }
  cv.circle(X(256), Y(256), 24 * k, v.center);
  cv.polygon([[X(322), Y(205)], [X(398), Y(205)], [X(360), Y(258)]], v.pin);
  cv.circle(X(360), Y(186), 48 * k, v.pin);
  cv.circle(X(360), Y(186), 18 * k, v.pinCore);
}
/** Render the mark. `size` = output px; supersampled then box-downscaled. */
function renderIcon(size, v, { rounded = true, scale = 1, bg = true, circleMask = false } = {}) {
  const ss = size >= 2048 ? 1 : size >= 1024 ? 2 : 4;
  const S = size * ss, k = (S / 512) * scale, c = S / 2;
  const cv = new Canvas(S);
  if (bg) {
    if (rounded) cv.roundedRect(0, 0, S, S, S * (112 / 512), v.bg);
    else cv.fill(v.bg);
  }
  drawMark(cv, v, k, c);
  if (circleMask) { // legacy Android round icon
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const d = Math.hypot(x + 0.5 - c, y + 0.5 - c) - c;
      if (d > 0.5) cv.px[(y * S + x) * 4 + 3] = 0;
      else if (d > -0.5) cv.px[(y * S + x) * 4 + 3] *= 0.5 - d;
    }
  }
  return ss === 1 ? cv : cv.downscale(size);
}
/** iOS splash: mark only, centred, on petrol-deep (Apple prefers no text). */
function renderSplash(size = 2732) {
  const cv = new Canvas(size);
  cv.fill(C.petrolDeep);
  drawMark(cv, VARIANTS.dark, (size * 0.34) / 512, size / 2);
  return cv;
}

/* ---------------------------------------------------------------- PNG out */
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePng(cv, { alpha = true } = {}) {
  const bpp = alpha ? 4 : 3, stride = cv.w * bpp;
  const raw = Buffer.alloc((stride + 1) * cv.h);
  const paeth = (a, b, c) => {
    const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  for (let y = 0; y < cv.h; y++) {
    const row = y * (stride + 1);
    raw[row] = 4; // Paeth
    for (let x = 0; x < cv.w; x++) {
      const src = (y * cv.w + x) * 4, dst = row + 1 + x * bpp;
      for (let ch = 0; ch < bpp; ch++) {
        const cur = cv.px[src + ch];
        const left = x > 0 ? cv.px[src - 4 + ch] : 0;
        const up = y > 0 ? cv.px[src - cv.w * 4 + ch] : 0;
        const upLeft = x > 0 && y > 0 ? cv.px[src - cv.w * 4 - 4 + ch] : 0;
        raw[dst + ch] = (cur - paeth(left, up, upLeft)) & 0xff;
      }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(cv.w, 0); ihdr.writeUInt32BE(cv.h, 4);
  ihdr[8] = 8; ihdr[9] = alpha ? 6 : 2; // 8-bit RGBA / RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

const written = [];
function write(rel, data) {
  const abs = join(ROOT, rel);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, data);
  written.push([rel, Buffer.byteLength(data)]);
  return data;
}
const writePng = (rel, cv, opts) => write(rel, encodePng(cv, opts));

/* ------------------------------------------------------------------- main */
function main() {
  const P = VARIANTS.primary, D = VARIANTS.dark, L = VARIANTS.light;

  /* SVG: favicon, icon-only variants, lockups */
  write('public/favicon.svg', faviconSvg());
  write('public/brand/icon.svg', svgIcon(P));
  write('public/brand/icon-dark.svg', svgIcon(D));
  write('public/brand/icon-light.svg', svgIcon(L));
  write('public/brand/icon-maskable.svg', svgIcon(P, { rounded: false, scale: 0.84, title: 'سفرة Sfraa (maskable)' }));
  write('public/brand/logo-on-light.svg', svgLockup(false, true));
  write('public/brand/logo-on-dark.svg', svgLockup(true, true));
  write('public/brand/logo-ltr-on-light.svg', svgLockup(false, false));
  write('public/brand/logo-ltr-on-dark.svg', svgLockup(true, false));

  /* PNG masters (1024) then exact downscales */
  const rounded1024 = renderIcon(1024, P);
  const full1024 = renderIcon(1024, P, { rounded: false }); // store / iOS: full-bleed, no alpha
  const maskable1024 = renderIcon(1024, P, { rounded: false, scale: 0.84 });
  const dark1024 = renderIcon(1024, D, { rounded: false });
  const tinted1024 = renderIcon(1024, VARIANTS.tinted, { rounded: false });
  const light512 = renderIcon(512, L);
  const dark512 = renderIcon(512, D);

  const icon512 = rounded1024.downscale(512);
  const icon192 = rounded1024.downscale(192);
  const maskable512 = maskable1024.downscale(512);
  const apple180 = full1024.downscale(180);

  writePng('public/brand/icon-192.png', icon192);
  writePng('public/brand/icon-512.png', icon512);
  writePng('public/brand/icon-1024.png', full1024, { alpha: false });
  writePng('public/brand/icon-maskable-512.png', maskable512, { alpha: false });
  writePng('public/brand/icon-maskable-1024.png', maskable1024, { alpha: false });
  writePng('public/brand/apple-touch-icon.png', apple180, { alpha: false });
  writePng('public/brand/icon-light-512.png', light512);
  writePng('public/brand/icon-dark-512.png', dark512);

  /* /api/icon/[name] — layout.tsx points here; serve the new mark without
   * editing layout. Base64 lives beside the route (owned folder); the old
   * src/lib/iconData.ts (purple globe) is then unused and can be deleted. */
  const apiIcons = {
    '192': encodePng(icon192), '512': encodePng(icon512),
    '1024': encodePng(full1024, { alpha: false }),
    maskable: encodePng(maskable512, { alpha: false }),
    apple: encodePng(apple180, { alpha: false }),
    light: encodePng(light512), dark: encodePng(dark512),
  };
  write('src/app/api/icon/iconData.generated.ts',
    '// GENERATED by scripts/generate-brand-assets.mjs — do not edit by hand.\n' +
    '// Sfraa table-compass icons as base64 PNG, served by ./[name]/route.ts.\n' +
    'export const ICONS: Record<string, string> = {\n' +
    Object.entries(apiIcons).map(([k, b]) => `  '${k}': '${b.toString('base64')}',`).join('\n') +
    '\n};\n');

  /* PWA manifest — soft teal theme on cream (was purple #6d28d9) */
  write('public/manifest.webmanifest', JSON.stringify({
    name: 'sfraa — سفرة | تجارب سفر حقيقية',
    short_name: 'سفرة',
    description: 'sfraa — تجارب سفر حقيقية من مسافرين حقيقيين: كرة أرضية تفاعلية، تجارب موثقة بالأسعار بنظامين اقتصادي وفاخر، مرشدون محليون بالساعة، وأطلس العالم.',
    id: '/', start_url: '/', scope: '/',
    display: 'standalone', orientation: 'portrait',
    lang: 'ar', dir: 'rtl',
    categories: ['travel', 'lifestyle', 'social'],
    theme_color: C.petrol,
    background_color: C.paper,
    icons: [
      { src: '/brand/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/brand/icon-1024.png', sizes: '1024x1024', type: 'image/png', purpose: 'any' },
      { src: '/brand/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/brand/icon-maskable-1024.png', sizes: '1024x1024', type: 'image/png', purpose: 'maskable' },
    ],
  }, null, 2) + '\n');

  /* Android (Capacitor): adaptive foreground/background + legacy mipmaps.
   * The template referenced @mipmap/ic_launcher_foreground but shipped no
   * mipmap PNGs at all; generate the full density set so it resolves. */
  const res = 'android/app/src/main/res';
  if (existsSync(join(ROOT, 'android'))) {
    write(`${res}/values/ic_launcher_background.xml`,
      `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${C.petrol.toUpperCase()}</color>\n</resources>\n`);
    write(`${res}/drawable/ic_launcher_background.xml`,
      `<?xml version="1.0" encoding="utf-8"?>\n<!-- Sfraa soft-teal field behind the table-compass mark. -->\n` +
      `<vector xmlns:android="http://schemas.android.com/apk/res/android"\n` +
      `    android:width="108dp" android:height="108dp"\n` +
      `    android:viewportWidth="108" android:viewportHeight="108">\n` +
      `    <path android:fillColor="${C.petrol.toUpperCase()}" android:pathData="M0,0h108v108h-108z" />\n</vector>\n`);
    // Vector foreground (108 viewport, mark at 0.76 inside the 66dp safe circle)
    const k = (0.76 * 108) / 512, X = (x) => +(54 + (x - 256) * k).toFixed(2), Y = (y) => +(54 + (y - 256) * k).toFixed(2);
    const circ = (cx, cy, r, fill) =>
      `    <path android:fillColor="${fill}" android:pathData="M${(cx - r).toFixed(2)},${cy.toFixed(2)}` +
      `a${r.toFixed(2)},${r.toFixed(2)} 0 1,0 ${(2 * r).toFixed(2)},0a${r.toFixed(2)},${r.toFixed(2)} 0 1,0 ${(-2 * r).toFixed(2)},0" />`;
    write(`${res}/drawable-v24/ic_launcher_foreground.xml`,
      `<?xml version="1.0" encoding="utf-8"?>\n<!-- Sfraa table-compass mark: round table, compass rings, apricot pin.\n` +
      `     Generated by scripts/generate-brand-assets.mjs; mipmap PNGs are the\n` +
      `     set the adaptive icon actually references. -->\n` +
      `<vector xmlns:android="http://schemas.android.com/apk/res/android"\n` +
      `    android:width="108dp" android:height="108dp"\n` +
      `    android:viewportWidth="108" android:viewportHeight="108">\n` +
      `    <path android:strokeColor="${C.cream.toUpperCase()}" android:strokeWidth="${(26 * k).toFixed(2)}" android:fillColor="#00000000" android:pathData="M${X(104)},${Y(256)}a${(152 * k).toFixed(2)},${(152 * k).toFixed(2)} 0 1,0 ${(304 * k).toFixed(2)},0a${(152 * k).toFixed(2)},${(152 * k).toFixed(2)} 0 1,0 ${(-304 * k).toFixed(2)},0" />
` +
      `    <path android:strokeColor="${C.sageLight.toUpperCase()}" android:strokeWidth="${(16 * k).toFixed(2)}" android:fillColor="#00000000" android:pathData="M${X(164)},${Y(256)}a${(92 * k).toFixed(2)},${(92 * k).toFixed(2)} 0 1,0 ${(184 * k).toFixed(2)},0a${(92 * k).toFixed(2)},${(92 * k).toFixed(2)} 0 1,0 ${(-184 * k).toFixed(2)},0" />
` +
      circ(X(256), Y(256), 24 * k, C.cream.toUpperCase()) + '\n' +
      circ(X(360), Y(186), 48 * k, C.apricot.toUpperCase()) + '\n' +
      circ(X(360), Y(186), 18 * k, C.petrol.toUpperCase()) + '\n</vector>\n');
    const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
    const fg432 = renderIcon(432, P, { bg: false, scale: 0.76 });
    const legacy192 = rounded1024.downscale(192);
    const round192 = renderIcon(192, P, { rounded: false, circleMask: true });
    for (const [name, mult] of Object.entries(densities)) {
      writePng(`${res}/mipmap-${name}/ic_launcher_foreground.png`, fg432.downscale(Math.round(108 * mult)));
      writePng(`${res}/mipmap-${name}/ic_launcher.png`, legacy192.downscale(Math.round(48 * mult)));
      writePng(`${res}/mipmap-${name}/ic_launcher_round.png`, round192.downscale(Math.round(48 * mult)));
    }
  }

  /* iOS (Capacitor): AppIcon set (light/dark/tinted) + splash images.
   * Contents.json referenced PNGs that did not exist; generate them. */
  const assets = 'ios/App/App/Assets.xcassets';
  if (existsSync(join(ROOT, 'ios'))) {
    writePng(`${assets}/AppIcon.appiconset/AppIcon-512@2x.png`, full1024, { alpha: false });
    writePng(`${assets}/AppIcon.appiconset/AppIcon-dark.png`, dark1024, { alpha: false });
    writePng(`${assets}/AppIcon.appiconset/AppIcon-tinted.png`, tinted1024, { alpha: false });
    write(`${assets}/AppIcon.appiconset/Contents.json`, JSON.stringify({
      images: [
        { filename: 'AppIcon-512@2x.png', idiom: 'universal', platform: 'ios', size: '1024x1024' },
        { appearances: [{ appearance: 'luminosity', value: 'dark' }], filename: 'AppIcon-dark.png', idiom: 'universal', platform: 'ios', size: '1024x1024' },
        { appearances: [{ appearance: 'luminosity', value: 'tinted' }], filename: 'AppIcon-tinted.png', idiom: 'universal', platform: 'ios', size: '1024x1024' },
      ],
      info: { author: 'xcode', version: 1 },
    }, null, 2) + '\n');
    const splash = renderSplash(2732);
    for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'])
      writePng(`${assets}/Splash.imageset/${f}`, splash, { alpha: false });
  }

  if (!NO_TEXT) textAssets();
  for (const [rel, bytes] of written) console.log(`${String(bytes).padStart(8)}  ${rel}`);
  console.log(`\n${written.length} files written. Native builds not run (see docs/brand-assets.md).`);
}

/* ------------------------------------------- text assets via Python+Pillow
 * Lockup PNGs, OG image and the Play feature graphic. Arabic shaping needs
 * libraqm; if python3/Pillow/raqm/a font is missing we warn and skip —
 * every icon above is already written by then. */
function textAssets() {
  const py = String.raw`
import json, os, sys
try:
    from PIL import Image, ImageDraw, ImageFont, features
    assert features.check('raqm'), 'libraqm missing'
except Exception as e:
    print('SKIP text assets:', e); sys.exit(0)
root, C = sys.argv[1], json.loads(sys.argv[2])
def font(names, size):
    for base in ['/usr/share/fonts/truetype/noto/', '/usr/share/fonts/truetype/dejavu/']:
        for n in names:
            p = base + n
            if os.path.exists(p): return ImageFont.truetype(p, size)
    return None
AR = ['NotoSansArabic-Bold.ttf', 'DejaVuSans-Bold.ttf']
LAT = ['NotoSans-SemiBold.ttf', 'NotoSans-Bold.ttf', 'DejaVuSans-Bold.ttf']
if not font(AR, 40):
    print('SKIP text assets: no Arabic font found'); sys.exit(0)
icon = Image.open(os.path.join(root, 'public/brand/icon-512.png')).convert('RGBA')
def spaced(draw, xy, text, fnt, fill, tracking, anchor_right=None):
    widths = [draw.textlength(ch, font=fnt) for ch in text]
    total = sum(widths) + tracking * (len(text) - 1)
    x = (anchor_right - total) if anchor_right is not None else xy[0]
    for ch, w in zip(text, widths):
        draw.text((x, xy[1]), ch, font=fnt, fill=fill, anchor='la')
        x += w + tracking
    return total
def lockup(on_dark, path, W=1240, H=534):
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ic = icon.resize((444, 444), Image.LANCZOS)
    img.alpha_composite(ic, (W - 444 - 44, 45))          # RTL: mark at right
    d = ImageDraw.Draw(img)
    word = C['paper'] if on_dark else C['petrol']
    sub = '#d8cbb2' if on_dark else C['muted']
    right = W - 444 - 44 - 64
    d.text((right, 72), 'سفرة', font=font(AR, 200), fill=word, anchor='ra', direction='rtl', language='ar')
    spaced(d, (0, 378), 'sfraa', font(LAT, 88), sub, 28, anchor_right=right - 6)
    d.ellipse([right - 444, 404, right - 406, 442], fill=C['saffron'])
    img.save(path); print('text asset:', path)
lockup(False, os.path.join(root, 'public/brand/logo-on-light.png'))
lockup(True, os.path.join(root, 'public/brand/logo-on-dark.png'))
# OG / social card 1200x630 on paper
og = Image.new('RGB', (1200, 630), C['paper']); d = ImageDraw.Draw(og)
og.paste(icon.resize((300, 300), Image.LANCZOS), (820, 90), icon.resize((300, 300), Image.LANCZOS))
d.text((770, 104), 'سفرة', font=font(AR, 146), fill=C['petrol'], anchor='ra', direction='rtl', language='ar')
spaced(d, (0, 322), 'sfraa', font(LAT, 60), C['muted'], 18, anchor_right=764)
d.text((600, 500), 'حكايات سفر حقيقية، من مسافرين حقيقيين', font=font(AR, 54),
       fill=C['petrol'], anchor='ma', direction='rtl', language='ar')
d.rectangle([0, 606, 1200, 630], fill=C['saffron'])
og.save(os.path.join(root, 'public/brand/og-1200x630.png')); print('text asset: og-1200x630.png')
# Google Play feature graphic 1024x500 on petrol-deep
fg = Image.new('RGB', (1024, 500), C['petrolDeep']); d = ImageDraw.Draw(fg)
fg.paste(icon.resize((300, 300), Image.LANCZOS), (660, 100), icon.resize((300, 300), Image.LANCZOS))
d.text((610, 102), 'سفرة', font=font(AR, 136), fill=C['paper'], anchor='ra', direction='rtl', language='ar')
spaced(d, (0, 302), 'sfraa', font(LAT, 54), '#d8cbb2', 16, anchor_right=604)
d.text((610, 392), 'تجارب حقيقية بأسعار واضحة', font=font(AR, 42),
       fill=C['paper'], anchor='ra', direction='rtl', language='ar')
fg.save(os.path.join(root, 'public/brand/feature-graphic-1024x500.png'))
print('text asset: feature-graphic-1024x500.png')
`;
  const r = spawnSync('python3', ['-c', py, ROOT, JSON.stringify(C)], { encoding: 'utf8' });
  if (r.error || r.status !== 0)
    console.warn('WARN: text assets skipped (python3/Pillow unavailable). Icons are complete.');
  else process.stdout.write(r.stdout);
}

main();
