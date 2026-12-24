// Snipper's page in small: cut paper, scissors and the working editor marks of snip.talken.in.
import { Cutouts, clamp, fit, mix, scene, still } from './paper.js?v=dev';
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const make = (tag, props) => Object.assign(document.createElement(tag), props);

const art = new Cutouts($('#paths'), [
  ['disc', '#ff5238', .83, .6, .25, 0, .25],
  ['frond', '#1b5a46', .57, 1.1, .7, -.25, .15, 7, .3], ['frond', '#1b5a46', 1.02, .5, .62, -.5, .2, 6, .3],
  ['frond', '#cbb9ff', .74, 1.08, .66, -.12, .5, 6, .27], ['frond', '#92d5ff', .95, 1.1, .78, .1, .8, 7, .27],
  ['frond', '#ffd84d', .85, 1.12, .52, .3, 1.15, 5, .29], ['frond', '#ffc2d9', .66, 1.13, .36, .35, 1.4, 5, .3],
]);

/* Headings are cut through the middle by snipper.css, which needs their words a second time */
const headings = $$('.sn h1, .sn h2');
for (const h of headings) { for (const l of h.querySelectorAll('.ln')) l.dataset.t = l.textContent; h.classList.add('sliced'); }
const once = (elements, run, margin) => {
  const seen = new IntersectionObserver(list => { for (const e of list) if (e.isIntersecting) { seen.unobserve(e.target); run(e.target); } }, { rootMargin: margin });
  for (const e of elements) seen.observe(e);
};
once(headings, h => h.classList.add('seen'), '0px 0px -12%');
setTimeout(() => $('.sn-hero').classList.add('framed'), still ? 0 : 900);

/* One key */
const desk = $('.sn-screen'), cap = $('.sn-cap'), edges = $('.sn-edges');
function press() {
  cap.classList.add('down'); setTimeout(() => cap.classList.remove('down'), 130);
  desk.classList.toggle('away');
}
cap.onclick = press;
edges.append(...['Top', 'Bottom', 'Left', 'Right'].map(edge => {
  const b = make('button', { type: 'button', textContent: edge, ariaPressed: String(edge === 'Top') });
  b.onclick = () => { // leaves, moves out of sight, and comes in from the other side
    for (const x of edges.children) x.ariaPressed = String(x === b);
    desk.classList.add('away');
    setTimeout(() => {
      desk.classList.add('no-anim'); desk.dataset.edge = edge; desk.offsetWidth;
      desk.classList.remove('no-anim'); desk.offsetWidth; desk.classList.remove('away');
    }, still ? 0 : 230);
  };
  return b;
}));
if (!still) { desk.classList.add('away'); once([desk], () => setTimeout(() => desk.classList.contains('away') && press(), 250), '0px 0px -40%'); }

/* Marks on the picture */
const mosaic = $('.mosaic');
for (let i = 0; i < 24; i++) {
  const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect'), v = 150 + (i * 53 % 70);
  for (const [k, n] of Object.entries({ x: 680 + i % 8 * 16, y: 338 + (i >> 3) * 11, width: 16.5, height: 11.5, fill: `rgb(${v} ${v + 8} ${v + 18})` })) r.setAttribute(k, n);
  mosaic.append(r);
}
const tools = { Crop: 'crop', Draw: 'pen', Highlight: 'mark', Arrow: 'arrow', Box: 'box', Text: 'text', Blur: 'blur' };
$('#tools').innerHTML = Object.entries(tools).map(([n, i]) => `<button type="button" data-tool="${n}" aria-label="${n}" aria-pressed="false"><svg class="i"><use href="#i-${i}"/></svg><span aria-hidden="true">${n}</span></button>`).join('');
function mark(name, on) {
  $(`[data-mark=${name}]`).classList.toggle('on', on);
  $(`[data-tool=${name}]`).ariaPressed = String(on);
}
let touched = false;
$('#tools').onclick = e => {
  const b = e.target.closest('button');
  if (b) { touched = true; mark(b.dataset.tool, b.ariaPressed !== 'true'); }
};
once([$('#ticket')], () => ['Highlight', 'Blur', 'Box', 'Draw', 'Arrow', 'Text'].forEach((n, i) => setTimeout(() => touched || mark(n, true), still ? 0 : 300 + i * 330)), '0px 0px -40%');

/* 30, 60 and 120 frames per second */
const lanes = $('#lanes');
function drawLanes(now) {
  const [c, w, h] = fit(lanes), row = h / 3, side = clamp(w * .05, 20, 96), size = clamp(w * .021, 13, 30);
  c.clearRect(0, 0, w, h);
  [30, 60, 120].forEach((fps, i) => {
    const y = row * (i + .6), lap = w * 1.35, pace = lap / 2.4, frame = Math.floor(now * fps);
    c.fillStyle = '#0b1f18'; c.font = `800 ${clamp(w * .03, 24, 46)}px "Bricolage Grotesque", sans-serif`; if ('fontStretch' in c) c.fontStretch = 'condensed';
    c.fillText(`${fps} fps`, side, y + size * .5);
    for (let n = Math.floor(fps * .42); n >= 0; n--) {
      const x = ((frame - n) / fps * pace + i * 60) % lap - size * 2, fade = 1 - n / (fps * .42);
      // a strip of paper for each frame, the newest one whole
      c.globalAlpha = n ? .12 + fade * .88 : 1; c.fillStyle = n ? '#ffd84d' : '#f4f7f0';
      c.beginPath();
      if (n) { const tall = size * (.5 + fade * 1.3); c.moveTo(x - 1, y - tall / 2); c.lineTo(x + 2.5, y - tall / 2 - 2); c.lineTo(x + 1.5, y + tall / 2); c.lineTo(x - 1.5, y + tall / 2); }
      else for (let a = 0; a < 15; a++) c.lineTo(x + Math.cos(a * .4189) * size, y + Math.sin(a * .4189) * size);
      c.fill();
    }
    c.globalAlpha = 1;
  });
}

/* Scissors cut along the end of each sheet as the next one comes */
const sheets = $$('[data-cut]').map((e, i) => {
  const box = make('div', { className: 'sn-cut', ariaHidden: 'true' });
  box.innerHTML = `<svg class="next"><path fill="var(--g)"/></svg><svg class="line"><path class="dash" fill="none" stroke="${e.dataset.cut}" stroke-width="2.5"/></svg>
    <svg class="snips" viewBox="0 0 76 56"><g><path d="M34 28 73 16c2 3-1 6-5 7L36 31z" fill="#f4f7f0"/><circle cx="16" cy="40" r="9" fill="none" stroke="${e.dataset.snips}" stroke-width="6"/><path d="m22 34 13-7" stroke="${e.dataset.snips}" stroke-width="6"/></g><g><path d="M34 28 73 40c2-3-1-6-5-7L36 25z" fill="#dfe6da"/><circle cx="16" cy="16" r="9" fill="none" stroke="${e.dataset.snips}" stroke-width="6"/><path d="m22 22 13 7" stroke="${e.dataset.snips}" stroke-width="6"/></g><circle cx="35" cy="28" r="2.6" fill="#0b1f18"/></svg>`;
  e.prepend(box);
  return { e, box, y: x => 40 + 19 * Math.sin(x / 210 + i * 2.1) + 8 * Math.sin(x / 77 + i) };
});
function cutEdges() {
  for (const { e, box, y } of sheets) {
    const top = e.getBoundingClientRect().top;
    if (top < -60 || top > innerHeight + 90) continue;
    const x = still ? innerWidth + 99 : clamp((innerHeight * .97 - top) / (innerHeight * .72)) * (innerWidth + 160) - 60, [next, line, snips] = box.children;
    // past the scissors the offcut still hangs on
    next.style.clipPath = `polygon(0 0, ${x}px 0, ${x}px ${y(x)}px, ${x + 240}px 100%, 0 100%)`;
    line.style.clipPath = `inset(-9px 0 -9px ${Math.max(0, x + 30)}px)`;
    const slope = Math.atan2(y(x + 24) - y(x - 24), 48), open = 5 + 13 * Math.abs(Math.sin(x / 38));
    snips.style.transform = `translate(${x}px, ${y(x)}px) rotate(${slope}rad)`;
    snips.children[0].style.transform = `rotate(${9 - open}deg)`; snips.children[1].style.transform = `rotate(${open - 9}deg)`;
  }
}

const visible = new Set(), end = $('.sn-get'), hill = $('.sn-scene'), hero = $('.sn-hero');
const watch = new IntersectionObserver(list => {
  list.forEach(e => e.isIntersecting ? visible.add(e.target) : visible.delete(e.target));
  if (still) requestAnimationFrame(frame); // nothing else draws what just came into view
});
for (const e of [hero, lanes, end, hill]) watch.observe(e);
let look = 0, aim = 0, last = 0;
function layout() {
  art.resize();
  for (const { box, y } of sheets) {
    const line = [];
    for (let x = -30; x <= innerWidth + 40; x += 34) line.push(`${x} ${y(x).toFixed(1)}`);
    const d = 'M' + line.join('L');
    box.querySelector('.next path').setAttribute('d', `${d}V91H-30z`); box.querySelector('.dash').setAttribute('d', d);
  }
}
addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); art.x = e.clientX - r.x; art.y = e.clientY - r.y; aim = e.clientX / innerWidth * 2 - 1; }, { passive: true });
function frame(ms) {
  const dt = Math.min(.1, (ms - last) / 1000), t = ms / 1000 + 6;
  last = ms; look = still ? 0 : mix(look, aim, 1 - Math.exp(-dt * 5));
  cutEdges();
  if (visible.has(hero)) { art.lift = clamp(-hero.getBoundingClientRect().top / innerHeight); art.look = look; art.draw(still ? 9 : t); }
  if (visible.has(hill)) { const [c, w, h] = fit(hill, 1.5); scene(c, w, h, 3.2, look); }
  if (visible.has(lanes)) drawLanes(still ? 1.3 : t);
  if (visible.has(end)) { const p = clamp((1 - end.getBoundingClientRect().top / innerHeight) * 1.1); end.style.setProperty('--s', still ? 0 : (1 - p * p * (3 - 2 * p)).toFixed(4)); }
  if (!still) requestAnimationFrame(frame);
}
new ResizeObserver(() => { layout(); if (still) requestAnimationFrame(frame); }).observe(document.body);
if (still) addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true });
layout(); requestAnimationFrame(frame);
