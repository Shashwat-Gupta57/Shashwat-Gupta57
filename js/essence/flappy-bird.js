// Flappy Bird in the browser: the numbers and the odd habits of Panel1.java, and a site flown sideways with one key.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const INK = '#2f2233', RED = '#d81f0a', FALL = .3, RUN = .25;   // pixels per millisecond: 6 every 20 ms, 2 every 8 ms

/* ---- flaps, as his threads do them: 100 pixels at 4 ms each, 15 more at 7 ms, and the first to finish stops the rest ---- */
export class Flaps {
  constructor() { this.on = []; }
  press() { this.on.push({ px: 0, t: 0 }); }
  /** How far the bird moves in ms milliseconds; negative is up. */
  step(ms) {
    if (!this.on.length) return ms * FALL;
    let up = 0, done = false;
    for (const f of this.on) { f.t += ms; const px = f.t < 400 ? Math.floor(f.t / 4) : Math.min(115, 100 + Math.floor((f.t - 400) / 7)); up += px - f.px; f.px = px; if (px >= 115) done = true; }
    if (done) this.on = [];
    return -up;
  }
}

/* ---- the game. S is the screen height he measures from; the window shows H of it ---- */
export class Game {
  constructor(W, S = 1000) { Object.assign(this, { W, S, x: W / 2, y: S / 2 - 200, score: 0, over: false, flaps: new Flaps(), pipes: [S / 2, 300, 400, 600, 700].map((y, i) => ({ x: W + 50 + i * 400, y, scored: false })) }); }
  press() { if (!this.over) this.flaps.press(); }
  step(ms) {
    if (this.over) { this.y = Math.min(this.S - 170, this.y + ms); return; }
    this.y += this.flaps.step(ms);
    for (const p of this.pipes) {
      p.x -= RUN * ms;
      if (this.x > p.x + 100) p.scored = false; else if (this.x > p.x && !p.scored) { p.scored = true; this.score++; }
    }
    if (this.pipes[0].x < -110) { const p = this.pipes.shift(); p.x = this.pipes.at(-1).x + 400; p.y = Math.floor(Math.random() * 400) + 300; this.pipes.push(p); }
    const { x, y } = this, hit = this.pipes.some(p => x < p.x + 100 && x + 15 > p.x && (y < p.y - 200 && y + 9 > p.y - 800 || y + 9 > p.y && y < p.y + 600));
    if (hit || y < 1 || y > this.S - 170) this.over = true;
  }
}

const art = {}, world = $('#world');
const load = n => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = new URL(`../../assets/img/flappy-bird/${n}.png`, import.meta.url); art[n] = i; });

function pair(c, x, y, H = 1e9) { c.drawImage(art.pipe, x, y); c.drawImage(art.pipe_i, x, y - 800); }
/** A canvas that redraws while it's on screen. frame(c, W, H, ms) draws; returning false lets it rest until poke(). */
function mount(canvas, frame, logical) {
  const c = canvas.getContext('2d'); let W = 1, H = 1, seen = false, raf = 0, last = 0;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; canvas.width = w * d; canvas.height = h * d; const k = logical ? logical(w, h) : 1; W = w / k; H = h / k; c.setTransform(d * k, 0, 0, d * k, 0, 0); c.imageSmoothingEnabled = false; };
  const draw = ms => { c.clearRect(0, 0, W, H); return frame(c, W, H, ms); };
  const loop = now => { const ms = last ? Math.min(50, now - last) : 16; last = now; raf = draw(ms) !== false && seen ? requestAnimationFrame(loop) : (last = 0); };
  const poke = () => { if (seen && !raf) raf = requestAnimationFrame(loop); };
  new ResizeObserver(() => { size(); draw(0); }).observe(canvas);
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; poke(); }).observe(canvas);
  size(); return poke;
}
const text = (c, s, x, y, { size = 16, color = INK, align = 'left', font = `700 ${size}px Rubik, sans-serif` } = {}) => { c.font = font; c.fillStyle = color; c.textAlign = align; c.fillText(s, x, y); };
const line = (c, x1, y1, x2, y2, color = INK, w = 3) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };

/* ---- the stops. Each one answers the same key ---- */
const stops = {
  play(sec, say) {
    let g = null, mode = 'title', best = 0, held = 0; try { best = +localStorage.getItem('flappy-saves') || 0; } catch {}
    const canvas = $('canvas', sec), pad = n => String(n).padStart(3, '0');
    const poke = mount(canvas, (c, W, H, ms) => {
      if (!g || mode === 'title' && g.W !== W) g = new Game(W);
      const small = W < 760, f = n => `${n}px ArcadeClassic, Impact, sans-serif`;
      if (mode === 'play' && !document.hidden) for (held = Math.min(50, held + ms); held >= 4 && mode === 'play'; held -= 4) { g.step(4); if (g.over) end(); }
      else if (mode === 'over') g.step(ms);
      if (mode !== 'title') for (const p of g.pipes) pair(c, p.x, p.y);
      c.save(); if (mode === 'over') { c.translate(g.x + 32, g.y + 22); c.rotate(75 * Math.PI / 180); c.drawImage(art.bird, -32, -22); } else c.drawImage(art.bird, g.x, g.y); c.restore();
      const put = (s, x, y, n, color, align) => { c.font = f(n); c.textAlign = align; c.fillStyle = INK; c.fillText(s, x + n * .055, y + n * .055); c.fillStyle = color; c.fillText(s, x, y); };
      put('HI  ' + best, small ? 24 : 100, 90, small ? 44 : 70, '#fff', 'left');
      if (mode !== 'title') put(pad(g.score), small ? W - 24 : W / 2, 90, small ? 60 : 70, '#fff', small ? 'right' : 'center');
      if (mode === 'title') {
        const n = small ? W / 4.3 : Math.min(210, W / 7.2);
        if (small) { put('Flappy', W / 2, 530, n, '#fff', 'center'); put('Bird', W / 2, 530 + n * .85, n, '#fff', 'center'); } else put('Flappy  Bird', W / 2, 530, n, '#fff', 'center');
        text(c, small ? 'My take on the one-button classic.' : 'My take on the one-button classic, written in plain Java.', W / 2, small ? 530 + n * 1.35 : 590, { size: small ? 25 : 28, align: 'center' });
      }
      if (mode === 'over') put('GAME  OVER', W / 2, 450, small ? 64 : 100, '#f2786b', 'center');
      return mode === 'play' || mode === 'over' && g.y < g.S - 170;
    }, (w, h) => h / 930);
    const end = () => { mode = 'over'; label('Again'); if (g.score > best) { best = g.score; try { localStorage.setItem('flappy-saves', best); } catch {} } say(`Game over. Score ${g.score}. Best ${best}.`); };
    return { key: () => mode === 'play' ? 'Flap' : mode === 'over' ? 'Again' : 'Start', press(repeat) {
      if (mode === 'play') g.press(); else if (!repeat && (mode === 'title' || g.y > g.S - 200)) { g = new Game(g.W); mode = 'play'; held = 0; say(''); g.press(); label('Flap'); }
      poke();
    }, leave() { if (mode === 'play') { mode = 'title'; g = null; poke(); } } };
  },
  flap(sec, say) {
    let t = -1; const at = t => t < 400 ? t / 4 : t < 505 ? 100 + (t - 400) / 7 : Math.max(0, 115 - (t - 505) * FALL), END = 505 + 115 / FALL;
    const poke = mount($('canvas', sec), (c, W, H, ms) => {
      if (t >= 0) t = Math.min(END, t + ms * (still ? 99 : .6));
      const k = Math.min((W - 150) / (END * RUN), (H - 96) / 115), X = t => 20 + t * RUN * k, Y = h => H - 68 - h * k;
      line(c, 20, Y(0) + 34, W, Y(0) + 34, INK, 4); c.setLineDash([4, 7]); line(c, X(0), Y(115) + 22, W - 10, Y(115) + 22, INK, 2); line(c, X(400), Y(100) + 22, X(400), Y(0) + 34, INK, 2); line(c, X(505), Y(115) + 22, X(505), Y(0) + 34, INK, 2); c.setLineDash([]);
      text(c, '115 px', W - 10, Y(115) + 12, { align: 'right' }); text(c, '0.4 s', X(200), H - 10, { align: 'center' }); text(c, '0.1', X(452), H - 10, { align: 'center' });
      c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = RED; c.beginPath(); for (let i = 0; i <= (t < 0 ? END : t); i += 4) c.lineTo(X(i) + 32, Y(at(i)) + 22); c.globalAlpha = t < 0 ? .35 : 1; c.stroke(); c.globalAlpha = 1;
      const b = t < 0 ? 0 : t; c.drawImage(art.bird, X(b), Y(at(b)));
      if (t >= END) say('Up in 0.5 seconds, down in 0.4. Again?');
      return t >= 0 && t < END;
    });
    return { press(repeat) { if (repeat) return; t = 0; say('Up…'); poke(); } };
  },
  stack(sec, say) {
    let f = new Flaps(), y = 0, most = 0, hit = false;
    const poke = mount($('canvas', sec), (c, W, H, ms) => {
      if (ms) { y = Math.max(0, y - f.step(ms)); const n = f.on.length; most = Math.max(most, n); if (y > 560) { hit = true; f = new Flaps(); say(`Ceiling. ${most} flaps at once, and the run is over.`); } if (hit && !f.on.length && y <= 0) hit = false; if (!hit) { if (n) say(`${n} ${n === 1 ? 'flap' : 'flaps'} running: ${250 * n} pixels a second.`); else if (y <= 0 && most) { say(`Most at once: ${most}.`); most = 0; } } }
      const k = (H - 50) / 560, Y = h => H - 48 - h * k;
      line(c, 0, H - 2, W, H - 2, INK, 4); line(c, 0, 2, W, 2, hit ? RED : INK, 4); text(c, 'ceiling', 0, 24, { color: hit ? RED : INK });
      c.drawImage(art.bird, Math.min(W * .16, 110), Math.max(4, Y(y)));
      const x0 = W * .42, bw = clamp((W - x0) / 10, 10, 54);
      f.on.slice(0, 12).forEach((j, i) => { const h = (H - 50) * j.px / 115; c.fillStyle = '#61c000'; c.fillRect(x0 + i * (bw + 6), H - 4 - h, bw, h); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(x0 + i * (bw + 6), H - 4 - (H - 50), bw, H - 50); });
      return y > 0 || f.on.length > 0;
    });
    return { press() { if (!hit) f.press(); poke(); } };
  },
  tiny(sec, say) {
    let want = 74, x = 74;
    const poke = mount($('canvas', sec), (c, W, H) => {
      x += (want - x) * (still ? 1 : .3); if (Math.abs(want - x) < .2) x = want;
      const k = Math.min(W / 128, H / 62), hit = want < 15; c.save(); c.scale(k, k); const by = 6;
      c.drawImage(art.pipe, x, by - 4, 100, 600); c.globalAlpha = .82; c.drawImage(art.bird, 0, by); c.globalAlpha = 1;
      c.fillStyle = hit ? RED : '#d81f0a55'; c.fillRect(0, by, 15, 9); c.strokeStyle = RED; c.lineWidth = .8; c.strokeRect(.4, by + .4, 14.2, 8.2); c.restore();
      return x !== want;
    });
    return { press(repeat) {
      if (repeat) return; want = want < 15 ? 74 : want - 10;
      say(want >= 64 ? want === 74 ? 'Bring the pipe closer.' : 'Touching the beak. Still flying.' : want < 15 ? 'Now it counts as a crash.' : `${64 - want} pixels of bird inside the pipe. Still flying.`); poke();
    } };
  },
  five(sec, say) {
    let off = 0, n = 0; const ps = [500, 300, 400, 600, 700].map((y, i) => ({ y, i: i + 1 }));
    const poke = mount($('canvas', sec), (c, W, H, ms) => {
      off = still ? 0 : Math.max(0, off - ms * 1.1);
      const k = Math.min(W / 1900, (H - 34) / 930); c.save(); c.translate(0, 30); c.scale(k, k); c.beginPath(); c.rect(0, 0, W / k, 930); c.clip();
      ps.forEach((p, i) => { const x = 60 + i * 400 + off; pair(c, x, p.y); }); c.restore();
      ps.forEach((p, i) => text(c, p.y, (110 + i * 400 + off) * k, 20, { align: 'center', size: W < 500 ? 14 : 18, color: n && i === 4 ? RED : INK }));
      line(c, 0, 30 + 930 * k, W, 30 + 930 * k, INK, 4);
      return off > 0;
    });
    return { press(repeat) { if (repeat) return; const p = ps.shift(); p.y = Math.floor(Math.random() * 400) + 300; ps.push(p); n++; off = 400; say(`Pipe ${p.i} is back, at ${p.y}. It could have been anything from 300 to 699.`); poke(); } };
  },
  under(sec, say) {
    const yours = Math.round(screen.height), list = [...new Set([yours, 1080, 1440, 2160])]; let i = 0;
    const tell = () => { const S = list[i], room = S - 170 - 900, n = clamp(S - 1070, 0, 400); say(`${S === yours ? `Your screen: ${S} tall. ` : `A screen ${S} tall. `}${room > 0 ? `${room} px of room under the highest pipe. ${n === 400 ? 'Every height leaves a way under.' : `${n} of the 400 heights leave a way under.`}` : 'No way under on this one.'}`); };
    const poke = mount($('canvas', sec), (c, W, H) => {
      const S = list[i], k = (H - 12) / Math.max(1440, S), w = Math.min(W - 8, S * k * 1.78), x = 4, y0 = H - 6 - S * k, room = S - 1070;
      c.fillStyle = '#ffffff55'; c.fillRect(x, y0, w, S * k); c.save(); c.beginPath(); c.rect(x, y0, w, S * k); c.clip(); c.translate(x, y0); c.scale(k, k);
      const px = w / k * .5; pair(c, px, 300); if (room > 0) { c.fillStyle = '#f8e71c'; c.fillRect(0, 900, w / k, room); c.drawImage(art.bird, px + 20, 900 + clamp(room / 2 - 22, 0, 400)); } line(c, 0, S - 170, w / k, S - 170, RED, 4 / k); c.restore();
      c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(x, y0, w, S * k); return false;
    });
    tell(); return { press(repeat) { if (repeat) return; i = (i + 1) % list.length; tell(); poke(); } };
  },
  land: () => ({ press(repeat) { if (!repeat) go('play'); } }),
};

/* ---- the flight ---- */
let go = () => {}, label = () => {};
if (world) {
  await Promise.all([...['bird', 'pipe', 'pipe_i'].map(load), document.fonts.load('70px ArcadeClassic'), document.fonts.load('700 16px Rubik')]);
  const pin = $('.fb-pin'), track = $('.fb-track'), secs = $$('section', track), gates = $$('.fb-gate', track), city = $('.fb-city'), bird = $('.fb-bird'), key = $('.fb-space'), steps = $$('[data-step]');
  let dist = 0, on = false, at = -1, lefts = [], mids = [], end = 0;
  label = s => { $('[data-label]', key).textContent = s; };
  const acts = secs.map(s => { const box = $('[data-say]', s); let was; return stops[s.id](s, t => { if (box && t !== was) box.textContent = was = t; }); });
  const top = () => world.getBoundingClientRect().top + scrollY - 62;
  go = (id, how) => { const i = typeof id === 'number' ? id : secs.findIndex(s => s.id === id); if (i < 0) return; scrollTo({ top: on ? top() + Math.min(dist, lefts[i]) : secs[i].getBoundingClientRect().top + scrollY - 62, behavior: how || (still ? 'auto' : 'smooth') }); };
  const place = () => {
    const s = on ? clamp(scrollY - top(), 0, dist) : 0, W = innerWidth, H = pin.clientHeight; let i = 0;
    if (on) {
      track.style.transform = `translate3d(${-s}px,0,0)`; city.style.setProperty('--x', -s * .35 + 'px');
      lefts.forEach((l, j) => { if (s > l - W * .5) i = j; });
      // the bird holds its place in the window and bobs through every opening; at the end it drops, like in the game
      const bx = Math.min(W * .22, s * .6 - 70), wx = s + bx, G = [[lefts[0], H * .7], ...mids, [end, H * .72]]; let g = 1; while (g < G.length - 1 && G[g][0] < wx) g++;
      const [x0, y0] = G[g - 1], [x1, y1] = G[g], t = clamp((wx - x0) / Math.max(1, x1 - x0), 0, 1), bob = (1 - Math.abs((t * 4 % 1) * 2 - 1)) * 30, fall = clamp((s - (dist - W * .3)) / (W * .3), 0, 1), y = y0 + (y1 - y0) * t - 22 - bob;
      bird.style.transform = `translate(${bx}px,${y + (H * .905 - 45 - y) * fall * fall}px) rotate(${fall ? 75 * fall : 0}deg)`;
    } else { let best = 1e9; secs.forEach((x, j) => { const r = x.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - innerHeight / 2); if (d < best) { best = d; i = j; } }); }
    if (i !== at) { acts[at]?.leave?.(); at = i; label(acts[i].key ? acts[i].key() : secs[i].dataset.key); steps[0].disabled = !i; steps[1].disabled = i === secs.length - 1; }
  };
  const measure = () => {
    on = innerHeight >= 560; world.classList.toggle('hz-on', on);
    if (on) { track.style.transform = ''; const o = track.getBoundingClientRect().left; lefts = secs.map(s => s.getBoundingClientRect().left - o); mids = gates.map(g => [g.getBoundingClientRect().left - o + 50, pin.clientHeight * g.style.getPropertyValue('--o') / 100]); dist = track.offsetWidth - document.documentElement.clientWidth; end = track.offsetWidth; world.style.setProperty('--hz-h', dist + pin.clientHeight + 'px'); }
    place();
  };
  addEventListener('scroll', place, { passive: true });
  measure();
  addEventListener('resize', () => { const keep = at; measure(); if (keep > 0) go(keep, 'instant'); });
  if (location.hash) requestAnimationFrame(() => go(location.hash.slice(1), 'instant'));
  addEventListener('hashchange', () => go(location.hash.slice(1)));

  const inWorld = () => { const r = pin.getBoundingClientRect(); return r.bottom > innerHeight * .5 && r.top < innerHeight * .5; };
  const press = repeat => { key.classList.add('down'); acts[at].press(repeat); }, up = () => key.classList.remove('down');
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !inWorld() || window.SGBuild?.running) return;
    const own = e.target.closest?.('a, button, input, summary, [role=button]');
    if (e.code === 'Space' && (!own || own === key)) { e.preventDefault(); press(e.repeat); }
    else if ((e.code === 'ArrowRight' || e.code === 'ArrowLeft') && on && !e.repeat) { const n = at + (e.code === 'ArrowRight' ? 1 : -1); if (secs[n]) { e.preventDefault(); go(n); } }
  });
  addEventListener('keyup', e => { if (e.code === 'Space') { if (e.target === key) e.preventDefault(); up(); } }); addEventListener('blur', up);
  key.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); press(false); }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, up);
  key.addEventListener('click', e => { if (!e.detail) { press(false); setTimeout(up, 90); } });   // Enter, or a screen reader
  $$('canvas', track).forEach((c, i) => c.addEventListener(i ? 'click' : 'pointerdown', e => { if (secs[at].contains(c) && !e.button) { press(false); setTimeout(up, 90); } }));
  steps.forEach(b => b.addEventListener('click', () => go(at + +b.dataset.step)));
  track.addEventListener('focusin', e => { const i = secs.findIndex(s => s.contains(e.target)); if (i >= 0 && i !== at) go(i, 'instant'); });
  if (matchMedia('(pointer: coarse)').matches) $('kbd b', key).textContent = 'Tap';
}

/* ---- the docs: the score counts the chapters you've passed ---- */
const row = $('.fb-row');
if (row) {
  const links = $$('a', row), parts = links.map(a => $(a.hash)), meter = $('.fb-meter');
  const tick = () => { let n = parts.filter(p => p.getBoundingClientRect().top < innerHeight * .45).length; if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) n = parts.length; meter.textContent = String(n).padStart(3, '0'); links.forEach((a, i) => i === n - 1 ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
  addEventListener('scroll', tick, { passive: true }); tick();
}
