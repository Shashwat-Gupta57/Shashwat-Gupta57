// Tic Tac Toe in the browser: his rules, every game there is, and a camera that falls through them.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms));
/* ---- the game. A board is nine characters: '.', 'X' or 'O'. The lines are in the order main.java checks them ---- */
export const EMPTY = '.........', LINES = [[0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 4, 8], [2, 4, 6]];
export const line = b => LINES.find(([p, q, r]) => b[p] !== '.' && b[p] === b[q] && b[p] === b[r]);
export const turn = b => [...b].filter(c => c !== '.').length % 2 ? 'O' : 'X';   // X always starts
export const put = (b, i) => b.slice(0, i) + turn(b) + b.slice(i + 1);
export const free = b => [...b].flatMap((c, i) => c === '.' ? i : []);
const memoL = new Map(), memoV = new Map();
const over = b => { if (!memoL.has(b)) memoL.set(b, line(b) || (b.includes('.') ? null : [])); return memoL.get(b); };
/** Who wins if nobody makes another mistake: 1 for X, -1 for O, 0 for a draw. */
export function value(b) { if (memoV.has(b)) return memoV.get(b); const o = over(b); let v; if (o) v = o.length ? (b[o[0]] === 'X' ? 1 : -1) : 0; else { const k = free(b).map(i => value(put(b, i))); v = turn(b) === 'X' ? Math.max(...k) : Math.min(...k); } memoV.set(b, v); return v; }
export function best(b) { const v = value(b), m = free(b).filter(i => value(put(b, i)) === v); return m[Math.floor(Math.random() * m.length)]; }
const TURNS = [[6, 3, 0, 7, 4, 1, 8, 5, 2], [2, 1, 0, 5, 4, 3, 8, 7, 6]];
export const same = b => { let k = b, m = b; for (let i = 0; i < 8; i++) { k = TURNS[0].map(j => k[j]).join(''); if (i === 3) k = TURNS[1].map(j => k[j]).join(''); if (k < m) m = k; } return m; };
/** Every way a game can end, with turned and mirrored boards counted once; and how many games there are in all. */
export function endings() { const seen = new Set(), ends = new Map(); let games = 0, all = [0, 0, 0]; (function go(b) { const o = over(b); if (o) { games++; all[o.length ? (b[o[0]] === 'X' ? 0 : 1) : 2]++; const k = same(b); if (!ends.has(k)) ends.set(k, o.length ? b[o[0]] : 'D'); return; } for (const i of free(b)) go(put(b, i)); })(EMPTY); return { games, all, ends: [...ends] }; }

const root = $('.xo');
if (root) {
  const PINK = '#ff7ac0', NAMES = ['top left', 'top', 'top right', 'left', 'centre', 'right', 'bottom left', 'bottom', 'bottom right'];
  const mark = (c, m, x, y, s, w) => { c.lineWidth = w; c.beginPath(); if (m === 'X') { const a = s * .27; c.moveTo(x - a, y - a); c.lineTo(x + a, y + a); c.moveTo(x + a, y - a); c.lineTo(x - a, y + a); } else c.arc(x, y, s * .28, 0, 7); c.stroke(); };
  const fit = (cv, h) => { const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth; h ??= cv.clientHeight; cv.width = w * d; cv.height = h * d; const c = cv.getContext('2d'); c.scale(d, d); c.lineCap = 'round'; return [c, w, h]; };

  /* ---- the scoreboard: ten rounds, wins only ---- */
  const body = $('.xo-score tbody'), note = $('[data-note]'); let wins = [];
  const score = () => { body.innerHTML = Array.from({ length: 10 }, (_, i) => `<tr><td>${i + 1}</td><td>${wins[i] ? wins[i] === 'X' ? 'win' : '-' : '&nbsp;'}</td><td>${wins[i] ? wins[i] === 'O' ? 'win' : '-' : '&nbsp;'}</td></tr>`).join(''); };
  const record = w => { if (wins.length < 10) wins.push(w); score(); };

  /* ---- the hero ---- */
  {
    const hero = $('.xo-hero'), cv = $('canvas', hero), grid = $('.xo-board'), say = $('[data-say]'), foe = $('[data-foe]'), hintB = $('[data-hint]'), outB = $('[data-out]');
    const PAD = .08, stack = [{ b: EMPTY, u: 0, v: 0, w: 1 }]; let c, W, H, cam, hint = false, busy = false, run = 0, computer = false;
    const cur = () => stack.at(-1), inner = (n, i) => { const s = n.w / 3; return { u: n.u + (i % 3 + PAD) * s, v: n.v + (Math.floor(i / 3) + PAD) * s, w: s * (1 - 2 * PAD) }; };
    const target = n => { const r = grid.getBoundingClientRect(), o = hero.getBoundingClientRect(), S = r.width / n.w; return { S, X: r.left - o.left - n.u * S, Y: r.top - o.top - n.v * S }; };
    grid.innerHTML = NAMES.map(n => `<button type="button"></button>`).join(''); const cells = $$('button', grid);
    // one board and, in every free square, the board that comes next
    function board(b, x, y, s, lead) {
      if (s < 13 || x > W || y > H || x + s < 0 || y + s < 0) return; const q = s / 3, o = over(b);
      if (o) { c.fillStyle = o.length ? b[o[0]] === 'X' ? '#ff7ac055' : '#ffffff3d' : '#ffffff12'; c.beginPath(); c.roundRect(x, y, s, s, s * .05); c.fill(); }
      c.strokeStyle = '#ffffff'; c.globalAlpha = s > 60 ? .75 : .45; c.lineWidth = Math.max(.6, Math.min(s * .009, 14)); c.beginPath(); for (const k of [1, 2]) { c.moveTo(x + k * q, y + s * .02); c.lineTo(x + k * q, y + s * .98); c.moveTo(x + s * .02, y + k * q); c.lineTo(x + s * .98, y + k * q); } c.stroke(); c.globalAlpha = 1;
      for (let i = 0; i < 9; i++) {
        const cx = x + (i % 3 + .5) * q, cy = y + (Math.floor(i / 3) + .5) * q;
        if (b[i] !== '.') { c.strokeStyle = b[i] === 'X' ? PINK : '#fff'; mark(c, b[i], cx, cy, q, Math.max(1, q * .13)); }
        else if (!o) { const n = put(b, i); if (hint && q > 9) { const v = value(n); if (v) { c.fillStyle = v > 0 ? '#ff7ac04d' : '#ffffff3b'; c.fillRect(cx - q * .47, cy - q * .47, q * .94, q * .94); } } board(n, cx - q * (.5 - PAD), cy - q * (.5 - PAD), q * (1 - 2 * PAD)); }
      }
      if (o && o.length) { const p = k => [x + (k % 3 + .5) * q, y + (Math.floor(k / 3) + .5) * q], [a, z] = [p(o[0]), p(o[2])]; c.strokeStyle = '#1d1953'; c.lineWidth = Math.max(1, q * .05); c.beginPath(); c.moveTo(...a); c.lineTo(...z); c.stroke(); }
    }
    const draw = () => { c.clearRect(0, 0, W, H); board(EMPTY, cam.X, cam.Y, cam.S); if (stack.length > 1 && cur().done) { c.strokeStyle = PINK; for (const n of stack.slice(1)) { const s = n.w * cam.S; if (s > 6 && s < W * 3) { c.lineWidth = Math.max(1.5, s * .012); c.beginPath(); c.roundRect(cam.X + n.u * cam.S, cam.Y + n.v * cam.S, s, s, s * .04); c.stroke(); } } } };
    const fly = (to, ms) => new Promise(done => { if (still) ms = 1; const me = ++run, a = { ...cam }, t0 = performance.now(), k = to.S / a.S; const f = now => { if (me !== run) return done(false); let t = Math.min(1, Math.max(0, now - t0) / ms); t = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2; const S = a.S * k ** t, r = Math.abs(k - 1) < 1e-6 ? t : (S - a.S) / (to.S - a.S); cam = { S, X: a.X + (to.X - a.X) * r, Y: a.Y + (to.Y - a.Y) * r }; draw(); if (t < 1) requestAnimationFrame(f); else done(true); }; requestAnimationFrame(f); });
    const label = () => { const b = cur().b, o = over(b); cells.forEach((e, i) => { e.disabled = !!o || b[i] !== '.'; e.setAttribute('aria-label', `${NAMES[i]}, ${b[i] === '.' ? 'empty' : b[i]}`); }); if (!o) say.textContent = stack.length === 1 ? 'X starts' : computer ? turn(b) === 'X' ? 'Your turn, X' : 'It’s thinking' : `${turn(b)}’s turn`; outB.hidden = stack.length === 1; hero.dataset.on = stack.length === 1 ? 'title' : 'play'; };
    async function move(i) {
      if (busy) return; const n = cur(); if (over(n.b) || n.b[i] !== '.') return;
      busy = true; grid.classList.add('busy'); stack.push({ b: put(n.b, i), ...inner(n, i) }); label();
      if (!await fly(target(cur()), 720)) { busy = false; grid.classList.remove('busy'); return; } const o = over(cur().b);
      if (o) { const w = o.length ? cur().b[o[0]] : ''; if (w) record(w); say.textContent = w ? `${w} wins${wins.length >= 10 ? '' : ', and it’s on the scoreboard'}` : 'A draw. Nobody writes it down'; cur().done = true; draw(); await wait(1500); await back(3400); return; }
      if (computer && turn(cur().b) === 'O') { await wait(420); busy = false; await move(best(cur().b)); return; }
      busy = false; grid.classList.remove('busy');
    }
    async function back(ms) { busy = true; grid.classList.add('busy'); outB.hidden = true; const text = say.textContent; await fly(target(stack[0]), ms); if (stack.at(-1).done) await wait(900); stack.length = 1; busy = false; grid.classList.remove('busy'); label(); if (/win|draw/i.test(text)) say.textContent = text + '. X starts again'; draw(); }
    cells.forEach((e, i) => e.addEventListener('click', () => move(i)));
    foe.addEventListener('click', () => { computer = !computer; foe.setAttribute('aria-pressed', computer); if (computer && turn(cur().b) === 'O' && !over(cur().b) && !busy) move(best(cur().b)); else label(); });
    hintB.addEventListener('click', () => { hint = !hint; hintB.setAttribute('aria-pressed', hint); if (hint && !busy) say.textContent = 'Pink: X can force a win. White: O can. Dark: a draw'; else if (!busy) label(); draw(); });
    outB.addEventListener('click', () => { if (!busy) back(1500); });
    new ResizeObserver(() => { [c, W, H] = fit(cv); if (busy) return; cam = target(cur()); draw(); }).observe(hero); [c, W, H] = fit(cv); cam = target(cur()); label(); draw();
  }

  /* ---- the scoreboard's buttons ---- */
  const auto = pick => { for (let r = 0; r < 10; r++) { let b = EMPTY; while (!over(b)) b = put(b, pick(b)); const o = over(b); if (o.length && wins.length < 10) wins.push(b[o[0]]); } };
  $('.xo-score').addEventListener('click', e => {
    const a = e.target.closest('[data-rounds]')?.dataset.rounds; if (!a) return;
    if (a === 'restart') { wins = []; note.textContent = 'RESTART empties the board and the scoreboard.'; } else if (a === 'reset') note.textContent = 'RESET only empties the board. The wins stay.';
    else { wins = []; auto(a === 'perfect' ? best : b => { const f = free(b); return f[Math.floor(Math.random() * f.length)]; }); note.textContent = a === 'perfect' ? 'Ten rounds, ten draws. That was the whole match.' : `Ten rounds, ${10 - wins.length ? `${10 - wins.length} of them ${wins.length === 9 ? 'a draw' : 'draws'}` : 'no draws'}. ${wins.filter(w => w === 'X').length} for X, ${wins.filter(w => w === 'O').length} for O.`; } score();
  }); score();

  /* ---- all the endings ---- */
  {
    const cv = $('.xo-ends canvas'), txt = $('[data-ends]'), { all, ends } = endings(), N = { X: 0, O: 0, D: 0 }; ends.forEach(e => N[e[1]]++); ends.sort((a, b) => 'XOD'.indexOf(a[1]) - 'XOD'.indexOf(b[1])); let pick = '';
    const n = x => x.toLocaleString('en'), T = { '': `X wins ${N.X} of them, O wins ${N.O}, and ${N.D} are draws.`, X: `${N.X} endings, reached by ${n(all[0])} games. Going first helps.`, O: `${N.O} endings, reached by ${n(all[1])} games.`, D: `Only ${N.D} full boards without a line. Two good players always end in one of these.` };
    const draw = () => {
      const w = cv.clientWidth; if (!w) return; const cols = w < 460 ? 9 : 14, s = w / cols, rows = Math.ceil(ends.length / cols), h = rows * s; cv.style.height = h + 'px'; const [c] = fit(cv, h);
      ends.forEach(([b, k], j) => { const x = j % cols * s + s * .1, y = Math.floor(j / cols) * s + s * .1, z = s * .8, q = z / 3, o = over(b); c.globalAlpha = pick && pick !== k ? .13 : 1; c.fillStyle = '#1d1953'; c.beginPath(); c.roundRect(x, y, z, z, s * .08); c.fill(); for (const i of o) { c.fillStyle = b[i] === 'X' ? PINK : '#fff'; c.beginPath(); c.roundRect(x + i % 3 * q + 1, y + Math.floor(i / 3) * q + 1, q - 2, q - 2, q * .15); c.fill(); } for (let i = 0; i < 9; i++) if (b[i] !== '.') { c.strokeStyle = o.includes(i) ? '#1d1953' : b[i] === 'X' ? PINK : '#fff'; mark(c, b[i], x + (i % 3 + .5) * q, y + (Math.floor(i / 3) + .5) * q, q, Math.max(1.2, q * .14)); } });
    };
    $$('[data-end]').forEach(b => b.addEventListener('click', () => { pick = b.dataset.end; $$('[data-end]').forEach(o => o.setAttribute('aria-pressed', o === b)); txt.textContent = T[pick]; draw(); })); txt.textContent = T['']; new ResizeObserver(draw).observe(cv);
  }

  /* ---- the switches ---- */
  {
    const mini = $('.xo-mini'), bits = $('.bits'), next = $('.next'), list = $('.xo-lamps ol'); let b = 'X.O.X...O';
    mini.innerHTML = NAMES.map(() => '<button type="button"></button>').join('');
    const show = () => {
      const o = over(b), w = o && o.length ? b[o[0]] : ''; $$('button', mini).forEach((e, i) => { e.textContent = b[i] === '.' ? '' : b[i]; e.className = (b[i] === 'X' ? 'x' : '') + (o && o.includes(i) ? ' won' : ''); e.setAttribute('aria-label', `${NAMES[i]}, ${b[i] === '.' ? 'empty' : b[i]}`); });
      bits.innerHTML = ['X', 'O'].flatMap(m => [...b].map((c, i) => `<span class="${m.toLowerCase()}${c === m ? ' on' : ''}">b${m.toLowerCase()}${i + 1}</span>`)).join('');
      next.textContent = w ? `${w.toLowerCase()} = true. Click any square for a new board.` : o ? 'No sentence is true. The game has nothing to say. Click for a new board.' : `${turn(b) === 'X' ? 'px' : 'po'} = true, so ${turn(b)} is next.`;
      list.innerHTML = LINES.flatMap(l => ['x', 'o'].map(m => { const won = w.toLowerCase() === m && o === over(b) && l.join() === o.join(); return `<li class="${m}${won ? ' won' : ''}">${l.map(i => `<b class="${b[i].toLowerCase() === m ? 'on' : ''}">b${m}${i + 1}</b>`).join(' &amp;&amp; ')}</li>`; })).join('');
    };
    mini.addEventListener('click', e => { const i = $$('button', mini).indexOf(e.target.closest('button')); if (i < 0) return; if (over(b)) b = EMPTY; else if (b[i] === '.') b = put(b, i); show(); }); show();
  }
  const sw = Math.round(Math.max(screen.width, screen.height)); if (sw >= 1000) $('[data-wide]').textContent = sw > 1400 ? `One warning: your screen is ${sw} wide, and the board is made for up to 1,400. There’s an easy way around it.` : '';
  if ($('[data-wide]').textContent) $('[data-wide]').insertAdjacentHTML('beforeend', ' <a href="docs.html#wide" style="color:inherit;font-weight:700">Here it is.</a>'); else $('[data-wide]').remove();
}

/* ---- the docs: an X for every chapter you've been through ---- */
const toc = $('.xd-toc');
if (toc) {
  const links = $$('a', toc), parts = links.map(a => $(a.hash)), msg = $('.xd-side p'), read = new Set();
  const tick = () => {
    let n = parts.filter(p => p.getBoundingClientRect().top < innerHeight * .4).length - 1; const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4; if (end) n = 8;
    links.forEach((a, i) => i === Math.max(0, n) ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); parts.forEach((p, i) => { const r = p.getBoundingClientRect(); if (r.bottom < innerHeight * .75 && r.bottom > -innerHeight || end && i === 8) read.add(i); });
    const won = LINES.filter(l => l.every(i => read.has(i))); links.forEach((a, i) => { a.classList.toggle('read', read.has(i)); a.classList.toggle('won', won.some(l => l.includes(i))); });
    msg.textContent = read.size === 9 ? 'You read all of it. Nobody was playing O.' : won.length ? 'Three in a row. You know enough to play.' : read.size ? `${read.size} of 9 read.` : 'Nine chapters. You get an X for each one.';
  };
  addEventListener('scroll', tick, { passive: true }); tick();
}
