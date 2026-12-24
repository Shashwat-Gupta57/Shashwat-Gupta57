// Expenses' page in small: the travelling arrows, the chai and the knot of expenses.talken.in.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);
const all = (s, r = document.querySelector('.ex')) => [...r.querySelectorAll(s)];
const rs = n => '₹' + Math.round(n).toLocaleString('en-IN');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const NS = 'http://www.w3.org/2000/svg';
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e; };

/* ---------- the icon's arrows, travelling behind the green cloth ---------- */
const ROUTES = [
  { d: 'M-300 130H330Q440 130 440 240V600Q440 710 550 710H1800', w: 62, len: 640, s: 62, at: .3 },
  { d: 'M1800 760H1330Q1220 760 1142 682L748 288Q670 210 670 100V-400', w: 78, len: 720, s: 50, at: .62 },
  { d: 'M-300 610H170Q290 610 290 730V1300', w: 62, len: 460, s: 56, at: .42 },
  { d: 'M1290 1300V360Q1290 250 1180 250H980Q870 250 870 140V-300', w: 48, len: 520, s: 70, at: .1 }
];
all('[data-tracks]').forEach((svg, n) => {
  const id = 'tone' + n, g = el('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 900, x2: 1440, y2: 0 }, svg);
  [['0', '#0C4F47'], ['.55', '#137A60'], ['1', '#2DB57F']].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, g));
  const snakes = ROUTES.map(r => {
    const mk = cls => {
      const p = el('path', { d: r.d, class: cls, 'stroke-width': r.w }, svg), h = el('polygon', { class: cls, points: `0,${-r.w * 1.15} ${r.w * 1.35},0 0,${r.w * 1.15}` }, svg);
      if (cls === 'body') { p.style.stroke = `url(#${id})`; h.style.fill = '#167A5E'; }
      return [p, h];
    };
    const shade = mk('shade'), body = mk('body'), total = body[0].getTotalLength();
    shade.forEach(e => { e.style.translate = '10px 14px'; });
    return { r, total, parts: [shade, body] };
  });
  const draw = t => snakes.forEach(({ r, total, parts }) => {
    const span = total + r.len, tip = (r.at * span + t * r.s) % span, end = Math.min(tip, total);
    const a = parts[1][0].getPointAtLength(end), b = parts[1][0].getPointAtLength(Math.max(0, end - 2));
    const deg = Math.atan2(a.y - b.y, a.x - b.x) * 180 / Math.PI;
    parts.forEach(([p, h]) => {
      p.setAttribute('stroke-dasharray', `${r.len} ${total + r.len * 2}`);
      p.setAttribute('stroke-dashoffset', r.len - tip);
      h.setAttribute('transform', `translate(${a.x} ${a.y}) rotate(${deg})`);
    });
  });
  draw(0);
  if (calm) return;
  let on = false, raf = 0;
  const loop = ms => { draw(ms / 1000); raf = on ? requestAnimationFrame(loop) : 0; };
  new IntersectionObserver(es => { on = es.at(-1).isIntersecting; if (on && !raf) raf = requestAnimationFrame(loop); }).observe(svg.parentElement);
  svg.parentElement.addEventListener('pointermove', e => {
    svg.style.setProperty('--px', (.5 - e.clientX / innerWidth) * 46 + 'px');
    svg.style.setProperty('--py', (.5 - e.clientY / innerHeight) * 34 + 'px');
  });
});

/* ---------- ₹240 of chai ---------- */
const MAX = 8, box = $('glasses');
for (let i = 0; i < MAX; i++) {
  const g = document.createElement('div');
  g.className = 'glass';
  g.innerHTML = `<svg viewBox="0 -50 120 212"><defs><clipPath id="cup${i}"><path d="M16 12H104L93 148Q92 154 86 154H34Q28 154 27 148Z"/></clipPath></defs>
    <path class="steam" d="M46 6q-12-14 0-28t0-28"/><path class="steam" d="M72 6q12-14 0-28t0-28"/>
    <path d="M8 6H112L99 150Q98 160 88 160H32Q22 160 21 150Z" fill="#fff" opacity=".2"/>
    <g clip-path="url(#cup${i})"><g class="tea"><rect y="12" width="120" height="150" fill="#C47A3D"/><rect y="12" width="120" height="13" fill="#E9B27C"/><rect y="25" width="120" height="6" fill="#D6935A"/></g></g>
    <path d="M33 12 41 150M52 12 54 152M71 12 68 152M89 12 80 150" stroke="#fff" stroke-width="3" opacity=".26"/>
    <path d="M8 6H112L99 150Q98 160 88 160H32Q22 160 21 150Z" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round" opacity=".85"/></svg>`;
  box.append(g);
}
let ways = 4;
const pour = () => {
  [...box.children].forEach((g, i) => { g.classList.toggle('out', i >= ways); g.style.setProperty('--f', 1.84 / ways); });
  box.style.setProperty('--n', ways);
  $('ways').textContent = ways;
  $('each').textContent = rs(240 / ways);
  $('less').disabled = ways === 2; $('more').disabled = ways === MAX;
};
$('less').onclick = () => { ways = Math.max(2, ways - 1); pour(); };
$('more').onclick = () => { ways = Math.min(MAX, ways + 1); pour(); };
pour();

/* ---------- the knot: the same settle-up the app runs (Brain.simplify) ---------- */
const NAMES = ['You', 'Meher', 'Kabir', 'Dev'], COL = ['#FFBE2E', '#C9184F', '#0F6B57', '#C47A3D'];
const POS = [[450, 92], [790, 350], [110, 350], [450, 610]], R = 58;
const simplify = net => {
  const left = net.map((v, i) => [i, v]).filter(x => Math.abs(x[1]) >= .01), out = [];
  while (left.length > 1) {
    left.sort((a, b) => a[1] - b[1]);
    const d = left[0], c = left.at(-1);
    if (d[1] > -.01 || c[1] < .01) break;
    const amt = Math.min(-d[1], c[1]);
    out.push([d[0], c[0], amt]);
    d[1] += amt; c[1] -= amt;
    for (let i = left.length - 1; i >= 0; i--) if (Math.abs(left[i][1]) < .01) left.splice(i, 1);
  }
  return out;
};
const web = $('web'), knot = $('settle'), sliders = all('.paid input');
const arrows = [], layer = el('g', {}, web), labels = el('g', {}, web);
for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i !== j) {
  arrows.push({ i, j, w: 0, to: 0, line: el('path', { fill: 'none', stroke: COL[i] }, layer), head: el('polygon', { fill: COL[i] }, layer), run: el('path', { class: 'run' }, layer), amt: el('text', { class: 'amt' }, labels) });
}
POS.forEach(([x, y], i) => {
  el('circle', { cx: x, cy: y, r: R, fill: COL[i], stroke: '#fff', 'stroke-width': 10 }, web);
  el('text', { x, y: y + 15, fill: i ? '#fff' : '#0B2623' }, web).textContent = NAMES[i][0];
  el('text', { x, y: y + (i === 0 ? -72 : 92), class: 'nm' }, web).textContent = NAMES[i];
});
const shape = a => { /* a bowed arrow whose thickness is the amount */
  const show = a.w > .4, w = a.w;
  [a.line, a.head, a.run].forEach(e => { e.style.display = show ? '' : 'none'; });
  a.run.style.display = show && w > 9 ? '' : 'none';
  if (!show) return;
  const [x1, y1] = POS[a.i], [x2, y2] = POS[a.j], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
  const cx = (x1 + x2) / 2 + nx * 62, cy = (y1 + y2) / 2 + ny * 62;
  const unit = (ax, ay, bx, by) => { const l = Math.hypot(bx - ax, by - ay); return [(bx - ax) / l, (by - ay) / l]; };
  const [sx, sy] = unit(x1, y1, cx, cy), [ex, ey] = unit(cx, cy, x2, y2), hl = 12 + w * 1.1, hw = 7 + w * 1.05;
  const X1 = x1 + sx * (R + 4), Y1 = y1 + sy * (R + 4), tx = x2 - ex * (R + 9), ty = y2 - ey * (R + 9), bx = tx - ex * hl, by = ty - ey * hl;
  const d = `M${X1} ${Y1}Q${cx} ${cy} ${bx} ${by}`;
  a.line.setAttribute('d', d); a.run.setAttribute('d', d); a.line.setAttribute('stroke-width', w);
  a.head.setAttribute('points', `${bx - ey * hw - ex},${by + ex * hw - ey} ${tx},${ty} ${bx + ey * hw - ex},${by - ex * hw - ey}`);
  a.amt.setAttribute('x', (X1 + 2 * cx + bx) / 4); a.amt.setAttribute('y', (Y1 + 2 * cy + by) / 4 + 9);
};
let settled = false, anim = 0;
const glide = () => {
  let moving = false;
  arrows.forEach(a => {
    const d = a.to - a.w;
    if (Math.abs(d) < .15 || calm) a.w = a.to; else { a.w += d * .11; moving = true; }
    shape(a);
  });
  anim = moving ? requestAnimationFrame(glide) : 0;
};
const plural = (n, a) => `${n} ${a}${n === 1 ? '' : 's'}`;
const tally = () => {
  const paid = sliders.map(s => +s.value), share = paid.reduce((a, b) => a + b) / 4, plan = simplify(paid.map(v => v - share));
  sliders.forEach((s, i) => { s.style.setProperty('--v', paid[i] / 100 + '%'); s.nextElementSibling.textContent = rs(paid[i]); });
  const scale = 30 / Math.max(1500, ...paid.map(v => v / 4), ...(settled ? plan.map(x => x[2]) : []));
  let debts = 0;
  arrows.forEach(a => {
    const raw = paid[a.j] / 4; /* i owes j a quarter of whatever j paid */
    if (raw) debts++;
    const hit = plan.find(x => x[0] === a.i && x[1] === a.j), v = settled ? (hit ? hit[2] : 0) : raw;
    a.to = v ? 4 + v * scale : 0;
    a.amt.textContent = settled && hit ? rs(v) : '';
  });
  $('iou').textContent = plural(debts, 'little debt') + '.';
  $('pays').textContent = plan.length ? plural(plan.length, 'payment') + '.' : 'All square.';
  $('plan').replaceChildren(...(settled ? plan : []).map(([a, b, v]) => { const li = document.createElement('li'); li.textContent = `${NAMES[a]} ${a ? 'pays' : 'pay'} ${b ? NAMES[b] : 'you'} ${rs(v)}`; return li; }));
  knot.classList.toggle('done', settled);
  $('settleBtn').firstElementChild.textContent = settled ? 'Tangle it again' : 'Settle up';
  if (!anim) anim = requestAnimationFrame(glide);
};
sliders.forEach(s => s.addEventListener('input', tally));
let touched = false;
$('settleBtn').onclick = () => { touched = true; settled = !settled; tally(); };
if (calm) settled = true;
tally();
if (!calm) { /* untangles by itself the first time you reach it */
  const io = new IntersectionObserver(es => { if (es.at(-1).isIntersecting) { io.disconnect(); setTimeout(() => { if (!touched) { settled = true; tally(); } }, 1900); } }, { threshold: .7 });
  io.observe(web);
}

