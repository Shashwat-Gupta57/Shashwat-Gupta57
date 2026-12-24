// Flying Dual in the browser: the Java game's rules (panel.java) for two people at one keyboard, or one against the computer.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const RED = '#f00', GREEN = '#0f0', STEP = 5, HEAL = 5000, HEARTS = 7;

/* ---- a bullet, as the game steers it: two pixels a step on each axis towards you, until it touches the square around you ---- */
export function steer(b, p) {
  const near = b.x < p.x + 250 && b.x + 20 > p.x - 200 && b.y < p.y + 250 && b.y + 20 > p.y - 200;   // Inactive.java: 200 out from your corner, 450 wide
  if (near) { b.near = true; return; }
  b.near = false;
  if (Math.abs(p.x - b.x) <= 1) b.vx = p.x === b.x ? 0 : 1; else b.vx = p.x > b.x ? 2 : -2;
  b.vy = Math.abs(p.y + 15 - b.y) <= 1 ? 0 : p.y + 15 > b.y ? 2 : -2;
}
const hits = (b, p) => b.x < p.x + 50 && b.x + 20 > p.x && b.y < p.y + 50 && b.y + 20 > p.y;

export class Duel {
  constructor(W, H, bullets = 2, tall = false) {
    Object.assign(this, { W, H, bullets, tall, time: 120000, over: null, sparks: [], t: 0 });
    const a = tall ? [W / 2 - 25, H - 130] : [50, H / 2 - 25], b = tall ? [W / 2 - 25, 130] : [W - 100, H / 2 - 25];
    this.p = [a, b].map(([x, y], i) => ({ x, y, i, hp: HEARTS, heal: HEAL, dir: [0, 0], left: bullets, color: i ? GREEN : RED, flash: 0, wait: 900 }));
    this.b = [];
  }
  fire(i) {
    const p = this.p[i]; if (this.over || !p.left) return;
    p.left--; this.b.push({ x: p.x + 15, y: p.y + 15, vx: 0, vy: 0, who: i });
  }
  step() {
    if (this.over) return;
    this.t += STEP; this.time -= STEP;
    const top = this.tall ? 2 : 62;
    for (const p of this.p) {
      const q = this.p[1 - p.i], meet = () => p.x < q.x + 50 && p.x + 50 > q.x && p.y < q.y + 50 && p.y + 50 > q.y;
      for (const k of [0, 1]) { // one axis at a time, and nobody flies through the other
        const d = p.dir[k] * 2, key = k ? 'y' : 'x', was = p[key];
        p[key] = k ? clamp(was + d, top, this.H - 52) : clamp(was + d, 2, this.W - 52); if (meet()) p[key] = was;
      }
      if (p.hp < HEARTS && (p.heal -= STEP) <= 0) { p.hp++; p.heal = HEAL; }
      p.flash = Math.max(0, p.flash - STEP);
    }
    for (const b of this.b) {
      const p = this.p[1 - b.who]; steer(b, p); b.x += b.vx * 1.2; b.y += b.vy * 1.2;
      const hit = hits(b, p);
      if (hit) { p.hp--; p.flash = 220; this.sparks.push({ x: b.x, y: b.y, t: 260, color: p.color }); }
      if (hit || b.x > this.W || b.x < -20 || b.y > this.H || b.y < -20) { b.gone = true; this.p[b.who].left++; }   // spent bullets come back
      if (p.hp <= 0) { this.over = { won: b.who }; return; }
    }
    this.b = this.b.filter(b => !b.gone);
    if (this.time <= 0) { this.time = 0; this.over = { won: -1 }; }
  }
  tick(ms) { this.sparks = this.sparks.filter(s => (s.t -= ms) > 0); this.debt = Math.min(60, (this.debt || 0) + ms); while (this.debt >= STEP) { this.debt -= STEP; this.step(); } }
  /** The computer: sidesteps most bullets that have committed (it misses fewer on Hard), keeps its distance, and fires when it feels like it. */
  think(i, ms) {
    const p = this.p[i], q = this.p[1 - i], close = this.b.filter(b => b.who !== i && Math.hypot(b.x - p.x, b.y - p.y) < 520), bad = close.filter(b => !(b.unseen ??= Math.random() < 1.12 - this.bullets * .14) && b.near).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (bad) { // step across its path, to the side with more room
      const side = (p.x + 25 - bad.x - 10) * bad.vy - (p.y + 25 - bad.y - 10) * bad.vx, s = Math.abs(side) < 12 ? (p.x + p.y < q.x + q.y ? 1 : -1) : Math.sign(side);
      p.dir = [Math.sign(bad.vy) * s, -Math.sign(bad.vx) * s];
      if (p.x < 60 && p.dir[0] < 0 || p.x > this.W - 110 && p.dir[0] > 0) p.dir[0] *= -1; if (p.y < 100 && p.dir[1] < 0 || p.y > this.H - 110 && p.dir[1] > 0) p.dir[1] *= -1;
    } else if (close.some(b => b.unseen)) p.dir = [0, 0];   // caught off guard
    else if ((p.think = (p.think || 0) - ms) <= 0) {
      p.think = 300 + Math.random() * 600;
      const d = Math.hypot(q.x - p.x, q.y - p.y), go = d > 620 ? 1 : d < 340 ? -1 : 0;
      p.dir = [Math.sign(q.x - p.x) * go || Math.round(Math.random() * 2 - 1), Math.sign(q.y - p.y) * go || Math.round(Math.random() * 2 - 1)];
    }
    if ((p.wait -= ms) <= 0) { this.fire(i); p.wait = 1100 + Math.random() * 1900; }
  }
}

/* ---- drawing ---- */
function square(c, x, y, color, flash) { c.fillStyle = flash ? '#fff' : color; c.beginPath(); c.roundRect(x, y, 50, 50, 10); c.fill(); }
function draw(c, d, names) {
  const { W, H } = d; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  for (const p of d.p) square(c, p.x, p.y, p.color, p.flash);
  for (const b of d.b) { c.fillStyle = b.who ? GREEN : RED; c.fillRect(b.x, b.y, 20, 20); }
  for (const s of d.sparks) { c.strokeStyle = s.color; c.globalAlpha = s.t / 260; c.lineWidth = 4; const r = (260 - s.t) * .22 + 12; c.strokeRect(s.x + 10 - r, s.y + 10 - r, r * 2, r * 2); c.globalAlpha = 1; }
  if (!names) return;
  if (d.tall) { d.p.forEach((p, i) => { for (let k = 0; k < p.hp; k++) { c.fillStyle = p.color; c.fillRect(i ? W - 50 - k * 40 : 20 + k * 40, i ? 20 : H - 30, 30, 10); } c.fillStyle = '#fff'; for (let k = 0; k < p.left; k++) { c.beginPath(); c.arc(i ? W - 330 - k * 26 : 330 + k * 26, i ? 25 : H - 25, 9, 0, 7); c.fill(); } }); }
  const wide = Math.min(500, W * .36), sec = Math.ceil(d.time / 1000);
  c.font = 'bold 50px Arial, sans-serif'; c.textAlign = 'center'; c.fillStyle = sec < 30 ? '#f00' : sec < 50 ? '#ff9326' : '#ff0';
  if (d.tall) { c.globalAlpha = .5; c.fillText(sec, W / 2, H / 2 + 18); c.globalAlpha = 1; return; }
  c.fillText(sec, W / 2, 42);
  c.strokeStyle = '#0ff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 60); c.lineTo(wide, 60); c.lineTo(wide + 100, 0); c.moveTo(W, 60); c.lineTo(W - wide, 60); c.lineTo(W - wide - 100, 0); c.stroke();
  c.font = 'bold 26px Arial, sans-serif'; c.fillStyle = '#ff0'; c.textAlign = 'left'; c.fillText(names[0], 12, 40); c.textAlign = 'right'; c.fillText(names[1], W - 12, 40);
  const g = Math.min(40, (wide - 200) / 7);
  d.p.forEach((p, i) => { c.fillStyle = p.color; for (let k = 0; k < p.hp; k++) c.fillRect(i ? W - 190 - k * g - g + 8 : 190 + k * g, 26, g - 8, 10); c.fillStyle = '#fff'; for (let k = 0; k < p.left; k++) { c.beginPath(); c.arc(i ? W - wide - 72 - k * 25 : wide + 72 + k * 25, 42, 9, 0, 7); c.fill(); } });
}
function mount(canvas, H, frame) {
  const c = canvas.getContext('2d'); let W = 0, h = H, on = false, last = 0, raf = 0;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, hh = canvas.clientHeight; h = Math.max(H, hh / w * (w < 700 ? 640 : 0)); canvas.width = w * d; canvas.height = hh * d; const k = hh * d / h; c.setTransform(k, 0, 0, k, 0, 0); W = w * d / k; };
  const loop = now => { const ms = last ? Math.min(60, now - last) : 16; last = now; frame(c, W, h, ms); raf = on ? requestAnimationFrame(loop) : 0; };
  new ResizeObserver(() => { size(); if (!on) frame(c, W, h, 0); }).observe(canvas);
  new IntersectionObserver(es => { on = es.at(-1).isIntersecting; if (on && !raf) { last = 0; raf = requestAnimationFrame(loop); } }).observe(canvas);
  size(); return () => [W, h];
}

/* ---- the arena ---- */
const arena = $('#arena');
let playing = false;
if (arena) {
  const canvas = $('canvas', arena), names = ['RED', 'GREEN'], held = new Set(), size = mount(canvas, 800, (c, W, H, ms) => {
    if (!d || d.W !== W || d.H !== H) { if (!d || !playing) d = demo(W, H); else Object.assign(d, { W, H }); }
    if (mode === 'title') { if (!still) { d.think(0, ms); d.think(1, ms); d.tick(ms); } if (d.over) d = demo(W, H); }
    else if (playing && !paused) {
      const k = (a, b) => (held.has(a) ? 1 : 0) - (held.has(b) ? 1 : 0);
      if (!touch) { d.p[0].dir = [k('KeyD', 'KeyA'), k('KeyS', 'KeyW')]; if (mode === 'two') d.p[1].dir = [k('ArrowRight', 'ArrowLeft'), k('ArrowDown', 'ArrowUp')]; else if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].some(x => held.has(x))) d.p[0].dir = [k('ArrowRight', 'ArrowLeft'), k('ArrowDown', 'ArrowUp')]; }
      if (mode === 'one') d.think(1, ms);
      d.tick(ms); if (d.over) finish();
    }
    draw(c, d, playing || mode === 'over' ? names : null);
  });
  let d = null, mode = 'title', paused = false, bullets = 2;
  const demo = (W, H) => { const x = new Duel(W, H, 2, H > W); return x; };
  const show = name => { for (const p of $$('[data-panel]', arena)) p.hidden = p.dataset.panel !== name; arena.dataset.on = name; };
  const begin = how => {
    const [W, H] = size(); mode = how; arena.dataset.how = how; bullets = +$('input[name=level]:checked').value;
    names[0] = ($('#name1').value.trim() || 'RED').slice(0, 10); names[1] = how === 'one' ? 'COMPUTER' : ($('#name2').value.trim() || 'GREEN').slice(0, 10);
    d = new Duel(W, H, bullets, H > W); held.clear(); playing = true; paused = false; show('play');
    arena.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); canvas.focus({ preventScroll: true });
  };
  const finish = () => {
    playing = false; const w = d.over.won, how = mode; mode = 'over'; arena.dataset.last = how;
    $('#result').textContent = w < 0 ? 'TIME UP' : names[w] + ' WON THE MATCH'; $('#result').style.color = w < 0 ? '' : w ? GREEN : RED; for (const e of $$('[data-winner]')) e.textContent = w < 0 ? 'NOBODY' : names[w];
    show('over'); $('[data-panel=over] button', arena).focus({ preventScroll: true });
  };
  const hold = on => { if (!playing) return; paused = on; show(on ? 'pause' : 'play'); held.clear(); if (on) $('[data-panel=pause] button', arena).focus({ preventScroll: true }); else canvas.focus({ preventScroll: true }); };
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'two' || a === 'one') begin(a); else if (a === 'again') begin(arena.dataset.last || (touch ? 'one' : 'two')); else if (a === 'resume') hold(false);
    else if (a === 'menu') { playing = paused = false; mode = 'title'; d = null; show('title'); arena.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); }
  });
  const GAME = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'NumpadEnter'];
  addEventListener('keydown', e => {
    if (!playing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape') { hold(!paused); return; }
    if (paused || !GAME.includes(e.code)) return;
    e.preventDefault(); if (e.repeat) return; held.add(e.code);
    if (e.code === 'Space') d.fire(0); if (/Enter/.test(e.code)) d.fire(mode === 'two' ? 1 : 0);
  });
  addEventListener('keyup', e => held.delete(e.code));
  addEventListener('blur', () => hold(true));
  new IntersectionObserver(es => { if (!es.at(-1).isIntersecting && playing && !paused) hold(true); }, { threshold: .25 }).observe(canvas);
  // touch: drag anywhere in your half to fly, and use your own button to fire
  const sticks = new Map();
  canvas.addEventListener('pointerdown', e => {
    if (!playing || e.pointerType === 'mouse') return; e.preventDefault(); canvas.setPointerCapture(e.pointerId);
    sticks.set(e.pointerId, { x: e.clientX, y: e.clientY, i: mode === 'two' && (d.tall ? e.offsetY < canvas.clientHeight / 2 : e.offsetX > canvas.clientWidth / 2) ? 1 : 0 });
  });
  canvas.addEventListener('pointermove', e => { const s = sticks.get(e.pointerId); if (!s) return; const f = v => Math.abs(v) < 9 ? 0 : Math.sign(v), dx = e.clientX - s.x, dy = e.clientY - s.y; d.p[s.i].dir = [Math.abs(dx) * 2.4 > Math.abs(dy) ? f(dx) : 0, Math.abs(dy) * 2.4 > Math.abs(dx) ? f(dy) : 0]; });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => { const s = sticks.get(e.pointerId); if (s && d) { d.p[s.i].dir = [0, 0]; sticks.delete(e.pointerId); } });
  for (const b of $$('[data-fire]', arena)) b.addEventListener('pointerdown', e => { e.preventDefault(); if (playing) d.fire(+b.dataset.fire); });
  show('title');
}

/* ---- the briefing: two halves, two readers. W and S scroll the left one, the up and down arrows the right one ---- */
const brief = $('#briefing');
if (brief) {
  const panes = $$('.fd-pane', brief), down = new Set(), KEY = { KeyW: [0, -1], KeyS: [0, 1], ArrowUp: [1, -1], ArrowDown: [1, 1] };
  let seen = false, raf = 0, last = 0;
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; if (!seen) down.clear(); }, { threshold: .7 }).observe(brief);
  const roll = now => { const ms = last ? Math.min(40, now - last) : 16; last = now; for (const k of down) { const [i, s] = KEY[k]; panes[i].scrollTop += s * ms * .95; } raf = down.size ? requestAnimationFrame(roll) : (last = 0); };
  addEventListener('keydown', e => {
    if (!seen || playing || !KEY[e.code] || e.ctrlKey || e.metaKey || /INPUT/.test(document.activeElement.tagName)) return;
    const [i, s] = KEY[e.code], p = panes[i], end = s > 0 ? p.scrollTop + p.clientHeight >= p.scrollHeight - 2 : p.scrollTop <= 0;
    if (end && panes.every(q => s > 0 ? q.scrollTop + q.clientHeight >= q.scrollHeight - 2 : q.scrollTop <= 0)) return;   // both done: the page moves on
    e.preventDefault(); if (!down.has(e.code)) { down.add(e.code); if (!raf) raf = requestAnimationFrame(roll); }
  });
  addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => down.clear());
  for (const p of panes) p.addEventListener('scroll', () => p.style.setProperty('--p', p.scrollTop / Math.max(1, p.scrollHeight - p.clientHeight)), { passive: true });
}

/* ---- the hunt: you are the target ---- */
const hunt = $('#hunt canvas');
if (hunt) {
  const you = { x: 700, y: 330, tx: 700, ty: 330 }, said = $('#huntSaid'); let shots = [], wait = 0, hit = 0, dodged = 0, flash = 0;
  const size = mount(hunt, 700, (c, W, H, ms) => {
    if (!you.set) { you.tx = you.x = W * .62; you.ty = you.y = H * .42; you.set = true; }
    const k = Math.min(1, ms * .012); you.x += clamp(you.tx - you.x, -ms * .42, ms * .42); you.y += clamp(you.ty - you.y, -ms * .42, ms * .42);
    if (!still && (wait -= ms) <= 0 && shots.length < 3) { wait = 1500; shots.push({ x: 30, y: 60 + Math.random() * (H - 140), vx: 2, vy: 0 }); }
    for (let i = 0; i < ms / STEP; i++) for (const b of shots) {
      if (b.gone) continue; steer(b, you); b.x += b.vx * 1.1; b.y += b.vy * 1.1;
      if (hits(b, you)) { b.gone = true; hit++; flash = 200; } else if (b.x > W || b.x < -20 || b.y > H || b.y < -20) { b.gone = true; dodged++; }
    }
    shots = shots.filter(b => !b.gone); flash = Math.max(0, flash - ms); if (ms) said.textContent = `Hit ${hit}, dodged ${dodged}`;
    if (still && !shots.length) shots = [{ x: 180, y: 90, vx: 2, vy: 2 }, { x: you.x - 90, y: you.y + 150, vx: 2, vy: -2, near: true }];
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#0ff'; c.setLineDash([10, 9]); c.lineWidth = 2; c.strokeRect(you.x - 200, you.y - 200, 450, 450); c.setLineDash([]);
    for (const b of shots) { // hunting: a line to you. Committed: the straight line it will fly
      c.strokeStyle = b.near ? '#fff' : '#f00'; c.lineWidth = b.near ? 2 : 1; c.beginPath(); c.moveTo(b.x + 10, b.y + 10); b.near ? c.lineTo(b.x + 10 + b.vx * 900, b.y + 10 + b.vy * 900) : c.lineTo(you.x + 25, you.y + 25); c.globalAlpha = .5; c.stroke(); c.globalAlpha = 1;
      c.fillStyle = b.near ? '#fff' : RED; c.fillRect(b.x, b.y, 20, 20);
    }
    square(c, you.x, you.y, GREEN, flash);
  });
  hunt.addEventListener('pointermove', e => { const [W, H] = size(); you.tx = clamp(e.offsetX / hunt.clientWidth * W - 25, 2, W - 52); you.ty = clamp(e.offsetY / hunt.clientHeight * H - 25, 2, H - 52); });
}

/* ---- one of these six is wrong ---- */
const six = $('.fd-six');
if (six) six.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const right = b.dataset.n === '5', said = $('#sixSaid');
  for (const x of $$('button', six)) x.classList.remove('no'); b.classList.add(right ? 'yes' : 'no');
  said.innerHTML = right ? 'That’s it. Line 575: bullet five asks where bullet <b>one</b> is. It only matters when five is exactly above or below green, so nobody noticed.' : 'That one’s fine. Look at the names.';
});

/* ---- docs: the chapters are the hearts in the bar ---- */
const bar = $$('.fd-hearts a');
if (bar.length) {
  const parts = bar.map(a => $(a.hash)), follow = () => { const n = Math.max(0, parts.findLastIndex(s => s.getBoundingClientRect().top < innerHeight * .4)); bar.forEach((a, i) => { a.classList.toggle('full', i <= n); i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }); $('#chapter').textContent = bar[n].title; };
  addEventListener('scroll', follow, { passive: true }); follow();
}
