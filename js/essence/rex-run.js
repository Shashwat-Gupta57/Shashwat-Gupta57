// Rex Run in the browser: a port of the Java game (panel.java) with its own numbers: a 340 px corridor, a
// 270 px jump in 0.66 s, a flip, a float of three seconds, and the same stones, gates and pillars.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ART = '../../assets/img/rex-run/';
const img = name => Object.assign(new Image(), { src: ART + name + '.png' });
const art = { rex: img('rex'), coin: img('coin'), heart: img('heart'), shield: img('shield'), stone: img('stone'), stoneTop: img('stone-ceiling'), pillar: img('pillar') };
const LOOPS = { 13: [2, 11], 15: [3, 7], 28: [4, 12] };   // the three animated avatars: row in rex.png, frames

/* ---- Saves.txt, the way the game writes it: high score, coins, avatar ---- */
const save = { high: 0, coins: 0, rex: 3 };
try { const l = (localStorage.getItem('rex-run-saves') || '').split('\n'); if (l.length === 3) Object.assign(save, { high: +l[0] || 0, coins: +l[1] || 0, rex: Math.min(28, Math.max(1, +l[2] || 3)) }); } catch (e) { /* storage blocked: this visit only */ }
function store() {
  try { localStorage.setItem('rex-run-saves', [save.high, save.coins, save.rex].join('\n')); } catch (e) { /* this visit only */ }
  for (const e of $$('[data-coins]')) e.textContent = save.coins;
  for (const e of $$('[data-high]')) e.textContent = save.high;
}

/* ---- the corridor ---- */
const FLOOR = 500, CEIL = 80, SIZE = 80, DOWN = FLOOR - SIZE, UP = CEIL, H = 540;
const PACE = [0, 560, 760, 960];     // px a second at 1 X, 2 X and 3 X
const FLIP = 460, JUMP = 660, FLOAT = 3000, HIT = 3200, SHIELD = 9000;
// panel.java's jump(): 35 steps of 7 px, 5 of 5, and back down the same way
const rise = t => { t = Math.min(t, JUMP - t); return t < 280 ? t / 280 * 245 : 245 + (t - 280) / 50 * 25; };

export class Run {
  constructor(o = {}) {
    Object.assign(this, { x: 300, w: 1400, y: DOWN, up: false, jump: -1, flip: null, float: 0, safe: 0, shield: false, lives: 1, coins: 0, score: 0, frames: 0, dist: 0, over: false, speed: 1, things: [], next: 900, t: 0 }, o);
    this.heart = 9000; this.shieldAt = 5000;
  }
  press(key) {
    if (this.over) return;
    if (key === 'jump' && this.jump < 0 && !this.flip && !this.float) this.jump = 0;
    if (key === 'flip' && this.jump < 0) {
      if (this.float) this.float = 0;                              // let go early
      else if (this.flip) this.float = FLOAT;                      // a second Shift on the way: hang there
      else this.flip = { to: this.up ? DOWN : UP };
    }
  }
  spawn() {
    const at = this.w + 60, r = Math.random(), side = this.flip ? this.flip.to === UP : this.up;
    const block = (w, h) => this.things.push({ kind: 'stone', x: at, y: side ? CEIL : FLOOR - h, w, h, up: side });
    let gap = 420 + Math.random() * 480;
    if (this.plan) { const n = this.plan[this.step = ((this.step ?? -1) + 1) % this.plan.length]; if (n === 'gate') this.gate(at); else if (n === 'tall') this.tall(at); else block(...n); gap = this.gap; }
    else if (r < .26) block(60, 60);
    else if (r < .5) block(80, 80);
    else if (r < .7) block(80, 100);
    else if (r < .88) { this.tall(at); gap += 260; }
    else { this.gate(at + 200); gap += 620; }
    if (!this.plan && Math.random() < .75) for (let i = 0, n = 2 + Math.random() * 4 | 0; i < n; i++) this.things.push({ kind: 'coin', x: at + 230 + i * 62, y: side ? CEIL : 450, w: 50, h: 50 });
    this.next = gap * PACE[this.speed] / PACE[1];   // the same time to react at every speed
  }
  tall(x) { this.things.push({ kind: 'pillar', x, y: 180, w: 80, h: 320 }); }
  gate(x) { this.things.push({ kind: 'pillar', x, y: 340, w: 80, h: 160 }, { kind: 'pillar', x, y: 80, w: 80, h: 100 }); }
  step1(ms) {
    if (this.over) return;
    this.t += ms;
    const dx = PACE[this.speed] * ms / 1000;
    this.dist += dx; this.next -= dx;
    if (this.next <= 0) this.spawn();
    if (!this.plan) {
      if ((this.heart -= dx) <= 0) { this.heart = 16000 + Math.random() * 9000; this.things.push({ kind: 'heart', x: this.w + 340, y: 120 + Math.random() * 280, w: 50, h: 50 }); }
      if ((this.shieldAt -= dx) <= 0) { this.shieldAt = 14000 + Math.random() * 8000; this.things.push({ kind: 'shield', x: this.w + 340, y: 120 + Math.random() * 280, w: 50, h: 50 }); }
    }
    for (const o of this.things) o.x -= dx;
    this.things = this.things.filter(o => o.x > -120 && !o.gone);
    if (this.float) { this.float = Math.max(0, this.float - ms); }
    else if (this.flip) {
      const d = Math.sign(this.flip.to - this.y) * 340 * ms / FLIP;
      this.y += d;
      if ((d < 0 && this.y <= UP) || (d > 0 && this.y >= DOWN) || !d) { this.y = this.flip.to; this.up = this.y === UP; this.flip = null; }
    } else if (this.jump >= 0) {
      this.jump += ms;
      const r = this.jump >= JUMP ? 0 : rise(this.jump);
      this.y = this.up ? UP + r : DOWN - r;
      if (this.jump >= JUMP) this.jump = -1;
    }
    if (this.safe) { this.safe = Math.max(0, this.safe - ms); if (!this.safe) this.shield = false; }
    if ((this.frames += ms) > 110) { this.frames = 0; this.score++; }
    for (const o of this.things) {
      const e = o.kind === 'coin' || o.kind === 'heart' || o.kind === 'shield' ? 0 : 9;   // a little kinder than Java's intersects()
      if (this.x + e >= o.x + o.w || o.x + e >= this.x + SIZE || this.y + e >= o.y + o.h || o.y + e >= this.y + SIZE) continue;
      if (o.kind === 'coin') { this.coins++; o.gone = true; this.oncoin?.(); }
      else if (o.kind === 'heart') { this.lives++; o.gone = true; }
      else if (o.kind === 'shield') { this.safe = SHIELD; this.shield = true; o.gone = true; }
      else if (!this.safe) { if (this.lives > 0) { this.lives--; this.safe = HIT; } else { this.over = true; this.onover?.(); return; } }
    }
  }
  tick(ms) { for (ms = Math.min(ms, 60); ms > 0; ms -= 6) this.step1(Math.min(6, ms)); }
  /** Plays by itself: what the title screen and the lessons run on. */
  think() {
    const near = this.things.filter(o => (o.kind === 'stone' || o.kind === 'pillar') && o.x + o.w > this.x - 10).sort((a, b) => a.x - b.x)[0];
    if (!near) return;
    const px = PACE[this.speed] / 1000, d = near.x - this.x - SIZE;
    const gate = near.kind === 'pillar' && near.h < 320, tall = near.kind === 'pillar' && !gate;
    if (gate) {
      if (this.float) { if (near.x + near.w < this.x - 4) this.press('flip'); return; }
      if (!this.flip && this.jump < 0 && d < px * 620 && d > 0) this.press('flip');
      else if (this.flip && this.y > 180 && this.y < 252) this.press('flip');
      return;
    }
    if (this.float) return void this.press('flip');
    if (this.flip || this.jump >= 0) return;
    if (tall) { if (!this.up && d < px * 760) this.press('flip'); return; }
    if (near.up === this.up && d < px * 190) this.press('jump');
    else if (near.up !== this.up && near.h > 340) this.press('flip');
  }
}

/* ---- drawing, as paintComponent does it: grey, two black bars, and the art ---- */
function sprite(c, n, dead, t, x, y, s) {
  const loop = !dead && LOOPS[n];
  c.drawImage(art.rex, (loop ? Math.floor(t / 110) % loop[1] : n - 1) * 50, loop ? loop[0] * 50 : dead ? 50 : 0, 50, 50, x, y, s, s);
}
function paint(c, g, W, hud) {
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#c8c8c8'; c.fillRect(0, 0, W, H);
  for (const o of g.things) {
    if (o.kind === 'coin') c.drawImage(art.coin, Math.floor(g.t / 100) % 6 * 50, 0, 50, 50, o.x, o.y, 50, 50);
    else c.drawImage(o.kind === 'stone' ? (o.up ? art.stoneTop : art.stone) : art[o.kind], o.x, o.y, o.w, o.h);
  }
  if (!g.safe || Math.floor(g.t / 150) % 3) sprite(c, save.rex, g.over, g.t, g.x, g.y, SIZE);
  if (g.shield) { c.strokeStyle = '#00a2ff'; c.lineWidth = 6; c.strokeRect(g.x - 8, g.y - 8, 96, 96); }
  c.fillStyle = '#000'; c.fillRect(0, FLOOR, W, 10); c.fillRect(0, 70, W, 10);
  if (g.float) { c.fillStyle = '#f00'; c.font = 'bold 44px Arial, sans-serif'; c.textAlign = 'center'; c.fillText(Math.ceil(g.float / 1000), g.x + 40, g.y - 14); }
  if (!hud) return;
  c.fillStyle = '#000'; c.font = 'bold 30px Arial, sans-serif'; c.textAlign = 'left';
  c.fillText('Score : ' + g.score, 24, 45);
  c.drawImage(art.heart, W / 2 - 60, 8, 50, 50); c.fillText('x ' + g.lives, W / 2 + 2, 45);
  c.drawImage(art.coin, 0, 0, 50, 50, W - 150, 8, 50, 50); c.fillText('x ' + g.coins, W - 90, 45);
}
/** Runs a game on a canvas while it is on screen. The world is always 540 high; a narrow canvas sees less of it. */
function mount(canvas, least, frame) {
  const c = canvas.getContext('2d');
  let W = 0, on = false, last = 0, raf = 0;
  const size = () => {
    const d = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = w * d; canvas.height = h * d;
    const k = h * d / H; c.setTransform(k, 0, 0, k, 0, 0); W = w * d / k;
  };
  const loop = now => { const ms = last ? now - last : 16; last = now; frame(c, W, ms); raf = on ? requestAnimationFrame(loop) : 0; };
  new ResizeObserver(() => { size(); if (!on) frame(c, W, 0); }).observe(canvas);
  new IntersectionObserver(es => { on = es.at(-1).isIntersecting; if (on && !raf) { last = 0; raf = requestAnimationFrame(loop); } }).observe(canvas);
  size();
}

/* ---- the game at the top of the page ---- */
const stage = $('#game');
if (stage) {
  const canvas = $('canvas', stage), panels = $$('[data-panel]', stage), fresh = () => new Run({ x: innerWidth < 720 ? 110 : 300 });
  let g = Object.assign(fresh(), { lives: 9 }), mode = 'title', bonus = 0, runs = 0, speed = 1;
  const show = name => { mode = name; stage.dataset.mode = name; for (const p of panels) p.hidden = p.dataset.panel !== name; };
  const start = () => {
    g = fresh(); g.lives = (runs++ ? 2 : 1) + bonus; bonus = 0; g.speed = speed;
    g.oncoin = () => { save.coins++; store(); };
    g.onover = () => {
      const best = g.score > save.high; if (best) save.high = g.score;
      store(); $('#finalScore').textContent = g.score; $('#finalNote').textContent = best ? 'A new highest score.' : '';
      show('over'); $('[data-panel=over] button', stage).focus({ preventScroll: true });
    };
    show('play'); canvas.focus({ preventScroll: true });
    const r = canvas.getBoundingClientRect();
    if (r.top < 60 || r.bottom > innerHeight) scrollTo({ top: r.top + scrollY - Math.max(64, (innerHeight - r.height) / 2), behavior: still ? 'auto' : 'smooth' });
  };
  const pause = on => { if (on && mode === 'play') { show('pause'); $('[data-panel=pause] button', stage).focus({ preventScroll: true }); } else if (!on && mode === 'pause') { show('play'); canvas.focus({ preventScroll: true }); } };
  mount(canvas, 0, (c, W, ms) => {
    g.w = W;
    if (mode === 'title') { if (still) ms = 0; g.think(); if (g.over || g.lives < 5) g = Object.assign(fresh(), { lives: 9, w: W }); }
    if (mode === 'title' || mode === 'play') g.tick(ms);
    paint(c, g, W, mode !== 'title');
  });
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'start') start(); else if (a === 'resume') pause(false); else if (a === 'pause') pause(true); else if (a === 'quit') { g = Object.assign(fresh(), { lives: 9 }); show('title'); }
    else if (a === 'faster' || a === 'slower') { speed = Math.min(3, Math.max(1, speed + (a === 'faster' ? 1 : -1))); g.speed = mode === 'title' ? 1 : speed; $('#speed').textContent = speed; }
    else if (a === 'buy') {
      const said = $('#said');
      if (save.coins >= 50) { save.coins -= 50; if (mode === 'play' || mode === 'pause') g.lives++; else bonus++; store(); said.textContent = 'ONE LIFE. IT WAITS FOR YOUR NEXT RUN.'; said.className = 'ok'; }
      else { said.textContent = 'NOT ENOUGH REX-COINS TO BUY THIS ITEM'; said.className = ''; }
      clearTimeout(said.t); said.t = setTimeout(() => { said.textContent = ''; }, 3000);
    }
  });
  addEventListener('keydown', e => {
    if (mode === 'pause' && e.key === 'Escape') return pause(false);
    if (mode !== 'play' || e.ctrlKey || e.metaKey) return;
    if (e.code === 'Space' || e.key === 'ArrowUp') { e.preventDefault(); if (!e.repeat) g.press('jump'); }
    else if (e.key === 'Shift') { if (!e.repeat) g.press('flip'); }
    else if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); pause(true); }
  });
  for (const b of $$('[data-key]', stage)) b.addEventListener('pointerdown', e => { e.preventDefault(); g.press(b.dataset.key); });
  canvas.addEventListener('pointerdown', e => { if (mode !== 'play') return; e.preventDefault(); g.press(e.offsetX < canvas.clientWidth / 2 ? 'jump' : 'flip'); });
  new IntersectionObserver(es => { if (!es.at(-1).isIntersecting) pause(true); }, { threshold: .2 }).observe(canvas);
  addEventListener('blur', () => pause(true));
  show('title');
}

/* ---- the lessons: the same game, each with one thing in the way ---- */
const PLANS = { jump: [[60, 60], [80, 80], [80, 100]], flip: ['tall', [80, 80]], float: ['gate'] };
for (const canvas of $$('canvas[data-lesson]')) {
  const g = new Run({ x: 150, plan: PLANS[canvas.dataset.lesson], gap: canvas.dataset.lesson === 'jump' ? 620 : 1150, next: 60, lives: 99 });
  if (still) { g.w = 620; for (let i = 0; i < 240; i++) { g.think(); g.step1(6); } }
  mount(canvas, 0, (c, W, ms) => {
    g.w = W; if (!still) { g.think(); g.tick(ms); }
    if (canvas.dataset.lesson === 'flip' && g.up && !g.flip && !g.things.some(o => o.kind === 'pillar' && o.x > -90)) g.press('flip');
    paint(c, g, W);
  });
}

/* ---- twenty-eight Rexes ---- */
const wear = n => {
  save.rex = n; store();
  document.body.style.setProperty('--rex', n - 1);
  for (const b of $$('.rr-rack button')) b.setAttribute('aria-pressed', +b.dataset.n === n);
  for (const e of $$('[data-rexno]')) e.textContent = String(n).padStart(2, '0');
};
const rack = $('.rr-rack');
if (rack) rack.append(...Array.from({ length: 28 }, (_, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.n = i + 1; b.style.setProperty('--n', i); b.setAttribute('aria-label', 'Rex ' + (i + 1)); b.innerHTML = '<i></i>';
  b.onclick = () => wear(i + 1);
  return b;
}));
for (const b of $$('[data-next-rex]')) b.onclick = () => wear(save.rex % 28 + 1);
wear(save.rex);

/* ---- the track along the bottom edge: Rex runs the page with you, and Shift turns him over ---- */
const track = $('.rr-track');
if (track) {
  const rex = $('.rr-runner', track), stops = $$('.rr [data-stop]'), coins = stops.map(() => { const i = document.createElement('i'); i.className = 'rr-coin'; track.append(i); return i; });
  const got = new Set();
  const go = () => {
    const room = document.documentElement.scrollHeight - innerHeight, p = Math.min(1, Math.max(0, scrollY / room)), wide = track.clientWidth - 44;
    rex.style.setProperty('--x', p * wide + 'px'); rex.style.setProperty('--a', Math.round(scrollY / 9) + 'deg');
    stops.forEach((s, i) => {
      const at = Math.min(.985, Math.max(.02, (s.getBoundingClientRect().top + scrollY - innerHeight * .5) / room));
      coins[i].style.setProperty('--x', at * wide + 'px');
      if (p >= at && !got.has(i)) { got.add(i); coins[i].classList.add('got'); save.coins++; store(); }
    });
    track.classList.toggle('on', scrollY > innerHeight * .6);
  };
  addEventListener('scroll', go, { passive: true }); addEventListener('resize', go); go();
  const turn = () => track.classList.toggle('flipped');
  addEventListener('keydown', e => { if (e.key === 'Shift' && !e.repeat && stage?.dataset.mode !== 'play' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) turn(); });
  track.addEventListener('click', turn);
}

/* ---- docs: where you are ---- */
const toc = $$('.rr-menu a');
if (toc.length) {
  const parts = toc.map(a => $(a.hash));
  const follow = () => { const n = Math.max(0, parts.findLastIndex(s => s.getBoundingClientRect().top < innerHeight * .3)); toc.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
  addEventListener('scroll', follow, { passive: true }); follow();
}
store();
