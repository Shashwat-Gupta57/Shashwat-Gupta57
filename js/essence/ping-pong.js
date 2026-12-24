// Ping Pong in the browser: panel.java step by step, and four ways of looking at what it does.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** One call to paint() in panel.java is one step() here. W and S are the screen's width and height; the table is 60 lower than the screen. */
export class Table {
  constructor(W, S) { W = Math.floor(W); S = Math.floor(S); const h = S >> 1; Object.assign(this, { W, H: S - 60, x: (W >> 1) - 10, y: h - 10, vx: 2, vy: 2, p: [{ x: 10, y: h - 100, dir: 0 }, { x: W - 20, y: h - 100, dir: 0 }], s: [0, 0], over: false }); this.seen = this.snap(); }
  // the game tests the rectangles it drew last time, not the ones it is about to draw
  snap() { return { x: this.x, y: this.y, p: this.p.map(p => p.y) }; }
  touch(i) { const b = this.seen, px = this.p[i].x; return b.x < px + 10 && b.x + 20 > px && b.y < b.p[i] + 200 && b.y + 20 > b.p[i]; }
  step() {
    if (this.over) return;
    for (const p of this.p) if (p.dir < 0 && p.y > 10) p.y -= 2; else if (p.dir > 0 && p.y + 200 < this.H - 10) p.y += 2;
    if (this.y < 1 || this.y > this.H - 1) this.vy *= -1;
    const a = this.touch(0), b = this.touch(1); if (a || b) { this.vx *= -1; this.s[a ? 0 : 1]++; }
    if (this.x < 1 || this.x + 20 > this.W - 1) { this.over = true; this.vx = this.vy = 0; }
    this.y -= this.vy; this.x -= this.vx; this.seen = this.snap();
  }
  /** Keeps paddle i level with the ball, which it always can: both move two pixels a step. */
  follow(i, off = 0) { const c = this.y - 90 + off, p = this.p[i]; p.dir = c < p.y - 1 ? -1 : c > p.y + 1 ? 1 : 0; }
}
/** Two perfect players on one screen: how many clean hits until a ball that can't be returned cleanly? */
export function perfect(W, S, points) {
  const t = new Table(W, S); let last = 0, at = -9;
  for (let f = 0; f < 3e6; f++) {
    t.follow(0); t.follow(1); const vy = t.vy, x = t.x, y = t.y; t.step(); const n = t.s[0] + t.s[1];
    if (points && (t.vy !== vy || n !== last)) points.push([x + 10, y + 10, n]);
    if (t.over) return { hits: last, end: true, t };
    if (n !== last) { if (f - at < 4) return { hits: n - 1, end: false, t }; last = n; at = f; if (points && n >= points.max) return { hits: n, t }; }
  }
  return { hits: last, never: true, t };
}

const root = $('.tt');
if (root) {
  /* ---- the colours of his pause screen ---- */
  const SETS = { ball: [['CYAN', '#0ff'], ['ORANGE', '#ffc800'], ['GRAY', '#808080']], p1: [['WHITE', '#fff'], ['BLUE', '#00f'], ['RED', '#f00']], p2: [['WHITE', '#fff'], ['BLUE', '#00f'], ['RED', '#f00']], bg: [['BLACK', '#000'], ['GREEN', 'rgb(76,110,96)']] }, look = { ball: 1, p1: 0, p2: 0, bg: 1 };
  const col = k => SETS[k][look[k]][1], redraw = [];
  const dress = () => { root.dataset.bg = look.bg + 1; for (const b of $$('[data-dress]')) { const [n, c] = SETS[b.dataset.dress][look[b.dataset.dress]]; b.textContent = `< ${n} >`; b.style.setProperty('--c', c); } redraw.forEach(f => f()); };
  for (const b of $$('[data-dress]')) b.addEventListener('click', () => { const k = b.dataset.dress; look[k] = (look[k] + 1) % SETS[k].length; dress(); });

  const mount = (canvas, frame) => {
    const c = canvas.getContext('2d'); let W = 1, H = 1, seen = false, raf = 0, last = 0;
    const draw = ms => { if (W < 30) return; c.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0); c.clearRect(0, 0, W, H); return frame(c, W, H, ms); };
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; canvas.width = W * d; canvas.height = H * d; draw(0); };
    const loop = now => { const ms = last ? Math.min(50, now - last) : 16; last = now; raf = draw(ms) !== false && seen ? requestAnimationFrame(loop) : (last = 0); };
    const poke = () => { if (seen && !raf) raf = requestAnimationFrame(loop); };
    new ResizeObserver(size).observe(canvas); new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; poke(); }).observe(canvas); redraw.push(() => { draw(0); poke(); });
    return poke;
  };
  const paddle = (c, p, y, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(p.x, y, 10, 200, 5); c.fill(); if (color === '#00f') { c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); } };
  const ball = (c, x, y) => { c.fillStyle = col('ball'); c.beginPath(); c.arc(x + 10, y + 10, 10, 0, 7); c.fill(); };

  /* ---- the table ---- */
  {
    const hero = $('.tt-hero'), canvas = $('canvas', hero), over = $('.tt-over'), held = new Set(), pts = new Map(); let t = null, mode = 'demo', on = false, debt = 0, plan = 0, lapse = false, S = 1080, k = 1;
    const fresh = () => new Table(canvas.clientWidth / k, S);
    const poke = mount(canvas, (c, W, H, ms) => {
      k = H / 1020; if (!t || t.W !== Math.floor(W / k)) { t = fresh(); }
      const rate = clamp(t.W / 1900 * 330, 150, 330);
      if (mode === 'demo' ? !still : on) for (debt = Math.min(20, debt + ms * rate / 1000); debt >= 1; debt--) {
        if (mode === 'demo') { t.follow(0); t.follow(1); } else drive();
        t.step(); if (t.over) { if (mode === 'demo') t = fresh(); else { end(); break; } }
      }
      c.scale(k, k); const m = t.W / 2; c.fillStyle = '#fff'; c.fillRect(m - 2, 0, 4, 1020);
      paddle(c, t.p[0], t.p[0].y, col('p1')); paddle(c, t.p[1], t.p[1].y, col('p2')); ball(c, t.x, t.y);
      if (mode !== 'demo') { c.fillStyle = '#ff0'; c.font = '110px Shrikhand, serif'; c.textAlign = 'right'; c.fillText(t.s[0], m - 40, 120); c.textAlign = 'left'; c.fillText(t.s[1], m + 40, 120); }
      return mode === 'demo' ? !still : on;
    });
    const drive = () => {
      const dir = (a, b) => (held.has(a) ? 1 : 0) - (held.has(b) ? 1 : 0), finger = i => { for (const q of pts.values()) if (q.i === i) { const c = q.y / k - 100; return c < t.p[i].y - 2 ? -1 : c > t.p[i].y + 2 ? 1 : 0; } return 0; };
      t.p[0].dir = dir('KeyS', 'KeyW') || (mode === 'one' && dir('ArrowDown', 'ArrowUp')) || finger(0);
      if (mode === 'two') { t.p[1].dir = dir('ArrowDown', 'ArrowUp') || finger(1); return; }
      // the computer follows the ball, but now and then it looks away, more often as the match goes on
      const n = t.s[1]; if (t.vx < 0 && plan !== t.s[0]) { plan = t.s[0]; lapse = Math.random() < .06 + n * .025; }
      if (t.vx > 0) t.p[1].dir = 0; else if (lapse) t.p[1].dir = t.y > t.H / 2 ? -1 : 1; else t.follow(1, 60 * Math.sin(plan * 2.4));
    };
    const show = (title, sub, act) => { over.hidden = !title; if (title) { $('[data-title]', over).textContent = title; $('[data-sub]', over).textContent = sub; const b = $('[data-act=go]', over); b.textContent = act; b.focus({ preventScroll: true }); } };
    const start = m => { mode = m; t = fresh(); on = true; plan = 0; lapse = false; held.clear(); pts.clear(); hero.dataset.on = 'play'; show(); hero.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); canvas.focus({ preventScroll: true }); poke(); };
    const end = () => { on = false; const [a, b] = t.s, two = mode === 'two' ? 'Player 2' : 'The computer'; hero.dataset.on = 'over'; show(a > b ? 'Player 1 won' : b > a ? `${two} won` : 'Draw', b > a ? 'Late, wasn’t it?' : a === b ? `${a} hits each. Player 1 missed, and that’s all it takes for a draw.` : `${a} hits to ${b}. One ahead is as good as it gets.`, 'Rematch'); };
    const pause = () => { if (!on) return; on = false; hero.dataset.on = 'pause'; show('Paused', `${t.s[0]} : ${t.s[1]}`, 'Go on'); };
    const go = () => { if (hero.dataset.on === 'pause') { on = true; held.clear(); hero.dataset.on = 'play'; show(); canvas.focus({ preventScroll: true }); poke(); } else start(mode); };
    hero.addEventListener('click', e => { const a = e.target.closest('[data-act]')?.dataset.act; if (a === 'one' || a === 'two') start(a); else if (a === 'go') go(); else if (a === 'menu') { mode = 'demo'; t = fresh(); hero.dataset.on = 'title'; show(); poke(); } });
    addEventListener('keydown', e => { if (!on || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Space' || e.code === 'Escape') { e.preventDefault(); if (!e.repeat) pause(); } else if (['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'].includes(e.code)) { e.preventDefault(); held.add(e.code); } });
    addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    new IntersectionObserver(es => { if (!es.at(-1).isIntersecting) pause(); }, { threshold: .3 }).observe(hero);
    const at = e => ({ y: e.offsetY, i: mode === 'two' && e.offsetX > canvas.clientWidth / 2 ? 1 : 0 });
    canvas.addEventListener('pointerdown', e => { if (on) { e.preventDefault(); canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, at(e)); } }); canvas.addEventListener('pointermove', e => { const q = pts.get(e.pointerId); if (q) q.y = e.offsetY; }); for (const x of ['pointerup', 'pointercancel']) canvas.addEventListener(x, e => pts.delete(e.pointerId));
  }

  /* ---- a match you decide ---- */
  {
    const pad = $('.tt-pad'), n = [0, 0, 0]; let s = [0, 0], turn = 0, over = false;
    const say = m => { $('[data-s1]', pad).textContent = s[0]; $('[data-s2]', pad).textContent = s[1]; $('[data-turn]', pad).textContent = m; $$('[data-t]', pad).forEach((d, i) => { d.textContent = n[i].toLocaleString('en'); }); $('[data-pad=hit]', pad).textContent = over ? 'New match' : 'Hit it'; $('[data-pad=miss]', pad).disabled = over; $('[data-pad=miss]', pad).style.opacity = over ? .4 : ''; };
    const result = s => s[0] > s[1] ? 0 : s[0] === s[1] ? 1 : 2, fresh = () => { s = [0, 0]; turn = 0; over = false; };
    pad.addEventListener('click', e => {
      const a = e.target.closest('[data-pad]')?.dataset.pad; if (!a) return;
      if (a === 'many') { fresh(); for (let i = 0; i < 1000; i++) { const m = [0, 0]; let w = 0; while (Math.random() > .15) { m[w]++; w = 1 - w; } n[result(m)]++; } say(n[2] ? 'How did you do that?' : `${(n[0] + n[1]).toLocaleString('en')} matches. Player 2 is still waiting.`); return; }
      if (a === 'hit' && over) { fresh(); say('The ball goes to Player 1'); return; }
      if (a === 'hit') { s[turn]++; turn = 1 - turn; say(`Over to Player ${turn + 1}`); } else { const r = result(s); over = true; n[r]++; say(['Player 1 won the match', 'Player 1 missed. It’s a draw', 'Player 2 won the match'][r]); }
    }); say('The ball goes to Player 1');
  }

  /* ---- the late save, in slow motion: his rules, seen close up at Player 2's end ---- */
  {
    const GAP = 4, make = () => { const t = new Table(1920, 1080); while (t.x < 1920 - 40 - 150 || t.vx > 0) { t.follow(0); aim(t); t.step(); } return t; };
    const aim = t => { const p = t.p[1], want = t.y + 20 + GAP; if (t.x + 20 <= p.x) p.dir = p.y > want + 1 ? -1 : p.y < want - 1 ? 1 : 0; else p.dir = t.s[1] ? 0 : -1; };
    let t = make(), debt = 0, run = false; const cap = $('[data-late]'), tell = () => { cap.textContent = `Player 1: ${t.s[0]}. Player 2: ${t.s[1]}.${t.over ? t.s[1] > t.s[0] ? ' Player 2 won the match.' : ' Over.' : ''}`; };
    const poke = mount($('#late canvas'), (c, W, H, ms) => {
      if (run) { for (debt += ms * (t.s[1] > 12 ? .045 : .03); debt >= 1; debt--) { aim(t); t.step(); } tell(); if (t.over) run = false; }
      const z = W / 230; c.scale(z, z); c.translate(-(1920 - 225), -((t.s[1] ? Math.max(t.p[1].y - 62, t.y - 62) : t.p[1].y - 62))); c.fillStyle = '#fff'; c.fillRect(1920, -2000, 3, 6000);
      paddle(c, t.p[1], t.p[1].y, col('p2')); ball(c, t.x, t.y); c.setTransform(1, 0, 0, 1, 0, 0); return run;
    });
    const play = () => { t = make(); debt = 0; run = true; poke(); }; tell();
    $('[data-act=late]').addEventListener('click', play); if (!still) new IntersectionObserver((es, o) => { if (es.at(-1).isIntersecting) { play(); o.disconnect(); } }, { threshold: .7 }).observe($('#late canvas'));
  }

  /* ---- the path ---- */
  {
    const mine = [Math.round(Math.max(screen.width, screen.height)), Math.round(Math.min(screen.width, screen.height))], desk = mine[0] >= 1100, sizes = [...(desk ? [mine] : []), [1366, 768], [1920, 1080], [2560, 1440]].filter((s, i, a) => a.findIndex(q => q.join() === s.join()) === i), box = $('.tt-sizes'), slide = $('#path input'); let cur = desk ? mine : [1920, 1080];
    const fact = () => { const [W, S] = cur, r = perfect(W, S), who = cur === mine ? `On your screen, ${W} by ${S}` : `On a screen of ${W} by ${S}`; $('[data-path]').textContent = r.never ? `${who}, two perfect players would never stop.` : `${who}, two perfect players get ${r.hits.toLocaleString('en')} clean hits. The next ball lands ${r.end ? 'where no paddle can reach it' : 'in the bottom corner, where it can only rattle'}.`; };
    const poke = mount($('#path canvas'), (c, W, H) => {
      const [w, s] = cur, k = Math.min((W - 6) / w, (H - 6) / (s - 40)), pts = []; pts.max = +slide.value; const r = perfect(w, s, pts), start = [(w >> 1), (s >> 1)];
      c.translate((W - w * k) / 2, 3); c.scale(k, k); c.fillStyle = '#0003'; c.fillRect(0, 0, w, s - 40); c.strokeStyle = '#fff'; c.lineWidth = 3 / k; c.strokeRect(0, 0, w, s - 40); c.fillStyle = '#ffffff'; c.fillRect(w / 2 - 1.5 / k, 0, 3 / k, s - 40); c.lineJoin = 'round'; c.strokeStyle = col('ball'); const all = [start, ...pts], n = all.length;
      for (let i = 1; i < n; i++) { c.globalAlpha = .25 + .75 * (i / n) ** 2; c.lineWidth = (i > n - 4 ? 5 : 3) / k; c.beginPath(); c.moveTo(all[i - 1][0], all[i - 1][1]); c.lineTo(all[i][0], all[i][1]); c.stroke(); } c.globalAlpha = 1;
      c.fillStyle = '#fff'; for (const [x, y, h] of pts) if (x < 60 || x > w - 60) { c.beginPath(); c.arc(x, y, 6 / k, 0, 7); c.fill(); } const e = all[n - 1]; c.fillStyle = col('ball'); c.beginPath(); c.arc(e[0], e[1], 11 / k, 0, 7); c.fill();
      $('[data-hits]').textContent = r.hits < pts.max ? `${r.hits} hits, and that was the last one` : `${pts.max} ${pts.max === 1 ? 'hit' : 'hits'}`; return false;
    });
    sizes.forEach(z => { const b = document.createElement('button'); b.type = 'button'; b.textContent = z.join() === mine.join() ? 'Your screen' : z.join(' × '); b.setAttribute('aria-pressed', z.join() === cur.join()); b.addEventListener('click', () => { cur = z; for (const o of box.children) o.setAttribute('aria-pressed', o === b); fact(); poke(); }); box.append(b); });
    slide.addEventListener('input', poke); fact();
  }
  dress(); document.fonts.load('110px Shrikhand').then(() => redraw.forEach(f => f()));
}

/* ---- the docs: mark the law you're reading ---- */
const toc = $('.tl-toc');
if (toc) {
  const links = $$('a', toc), parts = links.map(a => $(a.hash));
  const tick = () => { let n = parts.filter(p => p.getBoundingClientRect().top < innerHeight * .4).length; if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) n = parts.length; links.forEach((a, i) => i === Math.max(0, n - 1) ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
  addEventListener('scroll', tick, { passive: true }); tick();
}
