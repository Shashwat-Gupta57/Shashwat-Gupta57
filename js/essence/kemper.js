// Kemper's page in small: keys, a line where the combos work, and the signals behind them, from kemper.talken.in.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMac = /mac/i.test(navigator.userAgentData?.platform || navigator.platform);
const LABELS = { Alt: isMac ? 'Option' : 'Alt', Right: '→' };
$('.ke-cap b').textContent = LABELS.Alt;

/* ---- background: signals run in from the left, meet at a point and fan out ---- */
const c = $('#paths'), x = c.getContext('2d'), N = 34, STEPS = 56;
const INKS = { pearl: [12, 13, 18, 36, 51, 255], black: [150, 156, 220, 135, 144, 255], ultra: [255, 255, 255, 255, 255, 255] };
const FOCUS = { top: [.71, .56], try: [.3, .62], keypacks: [.5, .6], get: [.5, .52] };
const ink = [...INKS.pearl], focus = { x: .7, y: .55 };
const strands = Array.from({ length: N }, (_, i) => ({ v: i / (N - 1) * 2 - 1, seed: i * 7.3 % 100, speed: .05 + (i * .618 % 1) * .07, at: i * .37 % 1.4 }));
let w, h, surge = 0;
function size() {
  const r = Math.min(devicePixelRatio, 1.5);
  w = innerWidth; h = innerHeight; c.width = w * r; c.height = h * r; x.setTransform(r, 0, 0, r, 0, 0);
}
function point(s, u, t) {
  const d = u - focus.x, open = 1 - Math.exp(-d * d * 7), side = d < 0 ? .62 : .9;
  return h * (focus.y + s.v * (.02 + open * side) + open * .07 * Math.sin(u * 4.2 + s.v * 2.4 + t * .32) + open * .03 * Math.sin(u * 9 - t * .5 + s.seed));
}
function draw(t, dt, tone, [fx, fy]) {
  const k = still ? 1 : .05;
  INKS[tone].forEach((v, i) => ink[i] += (v - ink[i]) * k);
  focus.x += (fx - focus.x) * k; focus.y += (fy - focus.y) * k; surge *= .96;
  x.clearRect(0, 0, w, h); x.lineCap = 'round';
  const [r, g, b, pr, pg, pb] = ink.map(Math.round);
  for (const s of strands) {
    x.beginPath();
    for (let i = 0; i <= STEPS; i++) { const u = i / STEPS; x.lineTo(u * w, point(s, u, t)); }
    x.strokeStyle = `rgba(${r},${g},${b},${.075 + .07 * (1 - Math.abs(s.v))})`; x.lineWidth = 1; x.stroke();
    if (still) continue;
    s.at += dt * (s.speed + surge * .75);
    if (s.at > 1.25) s.at = -.2 - Math.random() * .5;
    const len = .05 + surge * .07;
    for (let i = 0; i < 9; i++) { // the travelling light, brighter towards its head
      const a = s.at - len * (1 - i / 9), e = a + len / 9;
      if (e < 0 || a > 1) continue;
      x.beginPath(); x.moveTo(a * w, point(s, a, t)); x.lineTo(e * w, point(s, e, t));
      x.strokeStyle = `rgba(${pr},${pg},${pb},${(i + 1) / 9 * (.55 + surge * .45)})`; x.lineWidth = 1.6 + surge; x.stroke();
    }
  }
}
function fire() { surge = 1; strands.forEach(s => { if (Math.random() < .7) s.at = focus.x - .05 - Math.random() * .12; }); }

/* ---- the page changes colour chapter by chapter ---- */
const chapters = $$('.ke > section'), mouse = { x: 0, y: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
let last = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  const at = chapters.findLast(s => s.getBoundingClientRect().top <= innerHeight * .55) || chapters[0];
  document.body.dataset.tone = at.dataset.tone;
  const f = FOCUS[at.id];
  draw(still ? 0 : now / 1000, dt, at.dataset.tone, still ? f : [f[0] + mouse.x * .03, f[1] + mouse.y * .04]);
  if (!still) requestAnimationFrame(frame);
}
const again = () => { size(); if (still) requestAnimationFrame(frame); };
addEventListener('resize', again);
if (still) addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true });
size(); requestAnimationFrame(frame);

/* ---- Alt + 2 ---- */
const keys = $('.ke-keys'), power = $('.ke-result b');
function press() {
  keys.classList.add('down'); setTimeout(() => keys.classList.remove('down'), 170); fire();
  if (!still) power.animate([{ transform: 'translateY(45%) scale(.5)', opacity: 0, filter: 'blur(16px)' }, { transform: 'none', opacity: 1, filter: 'none' }], { duration: 1100, delay: 120, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
}
keys.onclick = press;
if (!still) setTimeout(press, 700);

/* ---- the line where the combos work ---- */
const pad = $('#pad'), combos = new Map();
function typeIn(text) { pad.focus({ preventScroll: true }); pad.setRangeText(text, pad.selectionStart, pad.selectionEnd, 'end'); fire(); }
for (const [combo, code, text] of [['Alt+2', 'Digit2', '²'], ['Ctrl+Alt+E', 'KeyE', '€'], ['Ctrl+Alt+Right', 'ArrowRight', '→'], ['Alt+P', 'KeyP', 'π'], ['Ctrl+Alt+5', 'Digit5', '🎉'], ['Ctrl+Alt+Shift+S', 'KeyS', '¯\\_(ツ)_/¯']]) {
  const parts = combo.split('+'), b = document.createElement('button');
  combos.set([parts.includes('Ctrl'), parts.includes('Alt'), parts.includes('Shift'), code].join(), text);
  b.type = 'button';
  b.innerHTML = `<span>${parts.map(k => `<kbd>${LABELS[k] || k}</kbd>`).join('')}</span> <span class="ke-out">${text}</span>`;
  b.onclick = () => typeIn(text);
  $('#offers').append(b);
}
addEventListener('keydown', e => {
  if (e.metaKey || e.repeat) return;
  const text = combos.get([e.ctrlKey, e.altKey, e.shiftKey, e.code].join());
  if (document.activeElement === pad) { if (text) { e.preventDefault(); typeIn(text); } }
  else if (text === '²' && scrollY < innerHeight * .4) { e.preventDefault(); press(); }
});
