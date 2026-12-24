// Vision's page in small: headings and a photo printed in three plates, from vision.talken.in.
const $ = (s, root = document) => root.querySelector(s), $$ = (s, root = document) => [...root.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mix = (a, b, t) => a + (b - a) * t;
const watch = (el, change, options) => new IntersectionObserver(([e]) => change(e.isIntersecting), options).observe(el);

/* Headings slide into register once seen */
for (const h of $$('.vi .reg')) {
  const text = h.textContent;
  for (let i = 0; i < 2; i++) h.append(Object.assign(document.createElement('span'), { className: 'plate', textContent: text, ariaHidden: 'true' }));
  h.classList.add('split');
  if (still) continue;
  h.style.setProperty('--k', .16);
  watch(h, seen => seen && requestAnimationFrame(() => h.style.setProperty('--k', 0)), { rootMargin: '0px 0px -15% 0px' });
}
for (const el of $$('.vi-mosaic article')) watch(el, seen => seen && el.classList.add('in'), { threshold: .4 });

/* The photo, whose plates come together and lean with the pointer */
const plates = $('.vi-plates'), pointer = { x: 0, y: 0, sx: 0, sy: 0 };
if (!still) {
  plates.style.setProperty('--k', 1);
  setTimeout(() => plates.style.setProperty('--k', 0), 150);
  addEventListener('pointermove', e => { pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
}

/* The date slider */
const slider = $('#year'), now = $('.vi-now'), photos = $$('.vi-photos img'), months = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' });
slider.oninput = () => {
  const v = +slider.value;
  now.value = months.format(new Date(2023, v));
  photos.forEach((img, i) => img.classList.toggle('on', i === Math.floor(v / 12)));
};
slider.oninput();

/* Background paths: three bundles that end as one line at the photo */
const canvas = $('.vi-strands'), g = canvas.getContext('2d'), COLORS = ['0,174,239', '236,0,140', '255,214,0'], COUNT = innerWidth < 820 ? 9 : 16;
const SOURCES = [[-.05, .1, .3, .02, 0, .5], [-.05, .95, .3, .95, 0, .5], [1.05, 1, .85, 1.1, .1, .4]];
let w, h, visible = true;
function size() {
  const d = Math.min(devicePixelRatio, 2);
  w = canvas.clientWidth; h = canvas.clientHeight;
  canvas.width = w * d; canvas.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
}
function draw(ms) {
  const t = ms / 1000, p = plates.getBoundingClientRect(), c = canvas.getBoundingClientRect(), tx = p.x - c.x + p.width / 2, ty = p.y - c.y + p.height / 2;
  g.clearRect(0, 0, w, h);
  g.globalCompositeOperation = 'multiply';
  SOURCES.forEach(([x, y, cx, cy, spreadX, spreadY], b) => {
    for (let i = 0; i < COUNT; i++) {
      const s = i / (COUNT - 1) - .5, sway = Math.sin(t * .45 + i * .32 + b * 2), path = new Path2D();
      path.moveTo((x + s * spreadX) * w, (y + s * spreadY) * h + sway * 14);
      path.bezierCurveTo((cx + s * spreadX * .7) * w + pointer.sx * 26, (cy + s * spreadY * .9) * h + sway * 46 + pointer.sy * 26,
        mix(cx * w, tx, .62), ty + s * h * .16 + Math.cos(t * .5 + i * .3 + b) * 16, tx, ty + s * 5);
      g.setLineDash([]); g.lineWidth = 1; g.strokeStyle = `rgba(${COLORS[b]},.42)`; g.stroke(path);
      if (i % 3 === b && !still) { // a photo's worth of light travelling along
        g.setLineDash([70, 1700]); g.lineDashOffset = 70 - ((t * (120 + i * 7) + i * 330 + b * 500) % 1770);
        g.lineWidth = 3; g.strokeStyle = `rgba(${COLORS[b]},1)`; g.stroke(path);
      }
    }
  });
}
new ResizeObserver(() => { size(); draw(performance.now()); }).observe(canvas);
watch(canvas, v => { visible = v; });
if (!still) requestAnimationFrame(function frame(ms) {
  requestAnimationFrame(frame);
  if (!visible) return;
  pointer.sx += (pointer.x - pointer.sx) * .06; pointer.sy += (pointer.y - pointer.sy) * .06;
  plates.style.setProperty('--px', pointer.sx.toFixed(3)); plates.style.setProperty('--py', pointer.sy.toFixed(3));
  draw(ms);
});
