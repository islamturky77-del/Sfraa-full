#!/usr/bin/env node
/**
 * Sfraa «سفرة» store screenshot framer — run AFTER real preview screenshots
 * exist. It never invents app UI: without raw captures it stops and lists
 * exactly what to capture. `--placeholder` renders clearly-labelled layout
 * placeholders (for checking captions/frames only — never submit those).
 *
 * Capture raw screenshots from the deployed preview (mobile viewport, RTL,
 * signed-in demo data with real-looking prices), one PNG per slide:
 *   store-assets/raw/01-home.png        الرئيسية / الكرة الأرضية
 *   store-assets/raw/02-experience.png  تجربة بأسعار اقتصادية وفاخرة
 *   store-assets/raw/03-atlas.png       أطلس دولة
 *   store-assets/raw/04-phrases.png     عبارات مسافر
 *   store-assets/raw/05-planner.png     مخطط رحلات
 *   store-assets/raw/06-passport.png    بروفايل / جواز سفر
 * Any portrait size works (1290x2796 ideal); slides are contain-fitted into
 * the brand frame, top-anchored, bleeding off the bottom edge.
 *
 * Usage:
 *   node scripts/generate-store-assets.mjs [--raw store-assets/raw]
 *                                          [--out store-assets] [--placeholder]
 * Outputs:
 *   <out>/ios-1290x2796/01-home.png …   App Store iPhone 6.7" (1290x2796)
 *   <out>/play-1080x1920/01-home.png …  Google Play phone (1080x1920)
 *   <out>/play/icon-512.png             Play listing icon (from public/brand)
 *   <out>/play/feature-graphic-1024x500.png
 * Needs python3 + Pillow + libraqm for Arabic captions (same as the brand
 * script's text assets). Listing copy: docs/store-listing.md.
 * Plan + checklist: docs/brand-assets.md.
 */
import { existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : dflt;
};
const RAW = resolve(ROOT, opt('--raw', 'store-assets/raw'));
const OUT = resolve(ROOT, opt('--out', 'store-assets'));
const PLACEHOLDER = args.includes('--placeholder');

/** Slide order + captions (Egyptian/Arabic, concrete — see DESIGN.md voice).
 *  Themes alternate petrol/paper so the store strip reads as one set. */
export const SLIDES = [
  { file: '01-home.png', title: 'حكايات سفر حقيقية', sub: 'من مسافرين حقيقيين، بأسعار واضحة', theme: 'petrol' },
  { file: '02-experience.png', title: 'اقتصادي ولا فاخر؟', sub: 'نفس التجربة بنظامين، على قد ميزانيتك', theme: 'paper' },
  { file: '03-atlas.png', title: 'أطلس العالم', sub: 'اكتشف كل دولة قبل ما تسافر', theme: 'petrol' },
  { file: '04-phrases.png', title: 'عبارات المسافر', sub: 'اتكلم لغة البلد من أول يوم', theme: 'paper' },
  { file: '05-planner.png', title: 'مخطط رحلاتك', sub: 'رتّب أيامك واحفظ تجاربك', theme: 'petrol' },
  { file: '06-passport.png', title: 'جواز سفرك الرقمي', sub: 'أختام وتحديات وقصص من رحلاتك', theme: 'paper' },
];
const TARGETS = [
  { dir: 'ios-1290x2796', w: 1290, h: 2796 }, // App Store iPhone 6.7"
  { dir: 'play-1080x1920', w: 1080, h: 1920 }, // Google Play phone
];
const C = { petrol: '#073b3a', petrolDeep: '#052e2d', saffron: '#e9a23b', clay: '#c8552e', paper: '#f7f0e3', muted: '#5d6a64' };

const missing = SLIDES.filter((s) => !existsSync(join(RAW, s.file)));
if (missing.length && !PLACEHOLDER) {
  console.error(`No store screenshots generated — ${missing.length} raw capture(s) missing in ${RAW}:`);
  for (const s of missing) console.error(`  - ${s.file}  (${s.title})`);
  console.error('\nCapture them from the preview build first (see header), or run with');
  console.error('--placeholder to preview frames/captions only. Placeholders must');
  console.error('never be submitted to App Store Connect / Play Console.');
  process.exit(2);
}

const py = String.raw`
import json, os, sys
try:
    from PIL import Image, ImageDraw, ImageFont, ImageFilter, features
    assert features.check('raqm'), 'libraqm missing'
except Exception as e:
    print('ERROR: python3 + Pillow + libraqm required for Arabic captions:', e); sys.exit(1)
cfg = json.loads(sys.argv[1]); C = cfg['colors']
def font(size, latin=False):
    names = (['NotoSans-Bold.ttf', 'DejaVuSans-Bold.ttf'] if latin else
             ['NotoSansArabic-Bold.ttf', 'DejaVuSans-Bold.ttf'])
    for base in ['/usr/share/fonts/truetype/noto/', '/usr/share/fonts/truetype/dejavu/']:
        for n in names:
            if os.path.exists(base + n): return ImageFont.truetype(base + n, size)
    print('ERROR: no suitable font found'); sys.exit(1)
def rounded_mask(w, h, r):
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, w - 1, h - 1], r, fill=255)
    return m
def frame(slide, target, raw_path, out_path, placeholder):
    W, H = target['w'], target['h']; u = W / 1290.0
    petrol = slide['theme'] == 'petrol'
    bg = C['petrolDeep'] if petrol else C['paper']
    fg = C['paper'] if petrol else C['petrol']
    sub = '#cbbfa5' if petrol else C['muted']
    img = Image.new('RGB', (W, H), bg); d = ImageDraw.Draw(img)
    # saffron destination dot + wordmark, top-right (RTL start)
    d.ellipse([W - 150*u, 92*u, W - 92*u, 150*u], fill=C['saffron'])
    d.text((W - 178*u, 78*u), 'سفرة', font=font(int(64*u)), fill=fg,
           anchor='ra', direction='rtl', language='ar')
    d.text((W // 2, 262*u), slide['title'], font=font(int(104*u)), fill=fg,
           anchor='ma', direction='rtl', language='ar')
    d.text((W // 2, 414*u), slide['sub'], font=font(int(56*u)), fill=sub,
           anchor='ma', direction='rtl', language='ar')
    d.rectangle([W//2 - 90*u, 534*u, W//2 + 90*u, 548*u], fill=C['saffron'])
    # device shot: 76% width, top-anchored, bleeding off the bottom
    shot_w = int(W * 0.76); shot_x = (W - shot_w) // 2; shot_y = int(622 * u)
    if placeholder:
        shot_h = int(shot_w * 2.05)
        shot = Image.new('RGB', (shot_w, shot_h), '#ddd2bf'); sd = ImageDraw.Draw(shot)
        sd.text((shot_w//2, shot_h//2 - 120*u), 'PLACEHOLDER', font=font(int(72*u), latin=True),
                fill=C['clay'], anchor='ma')
        sd.text((shot_w//2, shot_h//2), 'استبدل بلقطة حقيقية من المعاينة',
                font=font(int(48*u)), fill=C['petrol'], anchor='ma',
                direction='rtl', language='ar')
        sd.text((shot_w//2, shot_h//2 + 110*u), slide['file'], font=font(int(44*u), latin=True),
                fill=C['muted'], anchor='ma')
    else:
        raw = Image.open(raw_path).convert('RGB')
        shot_h = int(raw.height * shot_w / raw.width)
        shot = raw.resize((shot_w, shot_h), Image.LANCZOS)
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle(
        [shot_x, shot_y + 18*u, shot_x + shot_w, shot_y + shot_h], int(64*u),
        fill=(0, 0, 0, 110))
    img.paste(Image.alpha_composite(img.convert('RGBA'),
              shadow.filter(ImageFilter.GaussianBlur(24*u))).convert('RGB'), (0, 0))
    img.paste(shot, (shot_x, shot_y), rounded_mask(shot_w, shot_h, int(64*u)))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([shot_x, shot_y, shot_x + shot_w - 1, shot_y + shot_h - 1],
                        int(64*u), outline=C['saffron'] if petrol else '#ddd2bf',
                        width=max(2, int(4*u)))
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    img.save(out_path); print(' ', out_path, img.size)
for target in cfg['targets']:
    for slide in cfg['slides']:
        frame(slide, target, os.path.join(cfg['raw'], slide['file']),
              os.path.join(cfg['out'], target['dir'], slide['file']),
              cfg['placeholder'])
`;

const r = spawnSync('python3', ['-c', py, JSON.stringify({
  slides: SLIDES, targets: TARGETS, raw: RAW, out: OUT, placeholder: PLACEHOLDER, colors: C,
})], { encoding: 'utf8' });
process.stdout.write(r.stdout || '');
if (r.error || r.status !== 0) {
  console.error(r.stderr || 'Store asset generation failed (python3/Pillow/libraqm required).');
  process.exit(1);
}

/* Play listing assets come straight from the brand set. */
mkdirSync(join(OUT, 'play'), { recursive: true });
for (const [src, dst] of [
  ['public/brand/icon-512.png', 'play/icon-512.png'],
  ['public/brand/feature-graphic-1024x500.png', 'play/feature-graphic-1024x500.png'],
]) {
  if (existsSync(join(ROOT, src))) {
    copyFileSync(join(ROOT, src), join(OUT, dst));
    console.log(' ', join(OUT, dst));
  } else {
    console.warn(`WARN: ${src} missing — run scripts/generate-brand-assets.mjs first.`);
  }
}
console.log(PLACEHOLDER
  ? '\nPlaceholder frames only — replace with real preview screenshots before submitting.'
  : '\nStore screenshots framed. Verify each slide shows real UI/prices before uploading.');
