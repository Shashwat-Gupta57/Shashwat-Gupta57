// Memo in the browser: main.java's sequence, timing and scoring on a board that is also the website.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const LIT = 500, GAP = 100, REST = 700, TOTAL = 999;   // milliseconds, and the length of seq[]
export const pick = () => Uint8Array.from({ length: TOTAL }, () => 1 + Math.floor(Math.random() * 4));
/** What it takes to finish round n: this round's pattern, everything watched so far (with the pauses between rounds), and every click. */
export const sums = n => ({ now: n * (LIT + GAP), watch: (LIT + GAP) * n * (n + 1) / 2 + REST * (n - 1), clicks: n * (n + 1) / 2 });
export const time = ms => { const s = ms / 1000; if (s < 60) return `${+s.toFixed(1)} s`; if (s < 3600) return `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`; return `${(s / 3600).toFixed(1)} hours`; };

const board = $('#board');
if (board) {
  const tiles = $$('.mm-tile', board), hub = $('.mm-hub button', board), top = $('[data-top]', board), low = $('[data-low]', board), live = $('[data-live]', board), NAMES = ['red', 'green', 'blue', 'yellow'], KEYS = { KeyQ: 1, KeyW: 2, KeyA: 3, KeyS: 4 };
  let mode = 'home', best = 0, run = 0, seq = pick(), seen = 0, step = 0, round = 0, yours = false, first = -1; const opened = new Set();
  try { best = +localStorage.getItem('memo-saves') || 0; } catch {}
  const set = m => { mode = board.dataset.mode = m; board.classList.toggle('yours', yours = false); };
  const clear = () => tiles.forEach(t => t.classList.remove('lit', 'bad', 'was'));
  const flash = async (n, ms = LIT) => { const t = tiles[n - 1]; t.classList.add('lit'); await wait(ms); t.classList.remove('lit'); };

  /* ---- open and close; the address says which tile is open, so Back works ---- */
  const labels = tiles.map(t => $('.mm-face span', t).textContent);
  const relabel = a => tiles.forEach((t, i) => $('.mm-face span', t).textContent = a[i]);
  function home(focus) {
    run++; set('home'); clear(); relabel(labels); board.classList.remove('r', 'g', 'b', 'y'); tiles.forEach(t => t.classList.remove('on'));
    top.textContent = 'HI ' + best; hub.textContent = 'Start!'; hub.disabled = false; const all = opened.size === 4;
    low.innerHTML = all ? '<a href="#test">Now test me</a>' : ''; if (focus) hub.focus({ preventScroll: true }); idle();
  }
  function open(i) {
    run++; clear(); relabel(labels); set('open'); if (first < 0) first = i; opened.add(i);
    board.classList.remove('r', 'g', 'b', 'y'); board.classList.add('rgby'[i]); tiles.forEach((t, j) => t.classList.toggle('on', i === j)); hub.textContent = 'Close'; hub.disabled = false;
    scrollTo({ top: 0 }); $('.mm-body', tiles[i]).scrollTop = 0; if (i === 0) drawSeq(); live.textContent = labels[i];
  }
  const route = () => { const id = location.hash.slice(1), i = tiles.findIndex(t => t.dataset.id === id); if (i >= 0) open(i); else if (id === 'test') quiz(); else if (mode !== 'play') home(); };
  const to = id => { if (location.hash.slice(1) === id) route(); else location.hash = id; };
  const leave = () => { if (location.hash) history.pushState(null, '', location.pathname + location.search); };

  /* ---- the four tiles take turns while nobody plays: red, green, yellow, blue, as in the game ---- */
  async function idle() {
    const me = run; if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    while (me === run) { await wait(2600); for (const n of [1, 2, 4, 3]) { if (me !== run || document.hidden) break; tiles[n - 1].style.background = ['rgb(245 143 130)', 'rgb(139 196 144)', 'rgb(89 128 235)', 'rgb(255 252 166)'][n - 1]; await wait(LIT); tiles[n - 1].style.background = ''; await wait(50); } }
  }

  /* ---- the game ---- */
  async function play(threes) {
    leave(); const me = ++run; clear(); relabel(labels); board.classList.remove('r', 'g', 'b', 'y'); tiles.forEach(t => { t.classList.remove('on'); t.style.background = ''; }); set('play');
    seq = pick(); round = seen = 0; top.textContent = threes ? 'In threes' : ''; low.textContent = ''; hub.textContent = '0'; hub.disabled = true; await wait(threes ? 900 : 500);
    const next = async () => {
      if (me !== run) return; round++; step = 0; seen = Math.max(seen, round); board.classList.remove('yours'); yours = false; low.textContent = 'Watch';
      for (let i = 0; i < round; i++) { while (document.hidden && me === run) await wait(200); if (me !== run) return; live.textContent = NAMES[seq[i] - 1]; await flash(seq[i]); await wait(GAP + (threes && i % 3 === 2 ? 450 : 0)); }
      if (me !== run) return; yours = true; board.classList.add('yours'); low.textContent = 'Your turn';
    };
    play.answer = async n => {
      if (!yours) return; const t = tiles[n - 1];
      if (seq[step] !== n) {
        yours = false; board.classList.remove('yours'); t.classList.add('bad'); const right = seq[step]; run++;
        top.textContent = 'HI ' + best; hub.textContent = 'Again'; hub.disabled = false; low.textContent = `${round - 1} right, then it was ${NAMES[right - 1]}`; live.textContent = low.textContent; tiles[right - 1].classList.add('was'); play.over = true; hub.focus({ preventScroll: true }); return;
      }
      flash(n, 160); if (++step < round) return;
      yours = false; board.classList.remove('yours'); hub.textContent = round; low.textContent = '';
      if (round > best && !threes) { best = round; try { localStorage.setItem('memo-saves', best); } catch {} }
      if (round === TOTAL) { low.textContent = 'That was all of them'; hub.disabled = false; return; }
      await wait(REST); next();
    };
    play.over = false; next();
  }

  /* ---- what do you remember of this page? The answers are the tiles ---- */
  const QUIZ = () => [
    ['How many colours does Memo choose before you start?', ['One', 'Four', '100', '999'], 3],
    ['How long is a tile lit?', ['A tenth of a second', 'Half a second', 'One second', 'Less every round'], 1],
    ['Which tile did you open first?', ['This one', 'This one', 'This one', 'This one'], first],
    ['How long would all 999 rounds take to watch?', ['83 hours', '10 minutes', '9 hours', 'A month'], 0],
    ['What shouldn’t you try to remember?', ['Groups', 'A path', 'The colours', 'Where you parked'], 2],
  ];
  function quiz() {
    if (first < 0) { history.replaceState(null, '', location.pathname); home(); return; }
    run++; clear(); board.classList.remove('r', 'g', 'b', 'y'); tiles.forEach(t => { t.classList.remove('on'); t.style.background = ''; }); set('quiz');
    const Q = QUIZ(), me = run; let i = 0, ok = 0, busy = false;
    const ask = () => { clear(); if (i === Q.length) { relabel(['Play the game', 'Try again', 'Close', 'Download']); top.textContent = `${ok} of ${Q.length}`; low.textContent = ok === Q.length ? 'You were paying attention.' : ok > 2 ? 'Most of it stuck.' : 'It’s a memory game. You see the problem.'; live.textContent = `${ok} of ${Q.length}. ${low.textContent}`; return; } relabel(Q[i][1]); top.textContent = Q[i][0]; low.textContent = `${i + 1} of ${Q.length}`; live.textContent = Q[i][0]; };
    quiz.answer = async n => {
      if (busy) return; if (i === Q.length) { if (n === 1) play(); else if (n === 2) quiz(); else if (n === 3) { leave(); home(true); } else location.href = 'download.html'; return; }
      busy = true; const good = Q[i][2] === n - 1; if (good) { ok++; tiles[n - 1].classList.add('lit'); } else { tiles[n - 1].classList.add('bad'); tiles[Q[i][2]].classList.add('was'); }
      live.textContent = good ? 'Right' : 'No. It was ' + Q[i][1][Q[i][2]]; await wait(good ? 600 : 1500); busy = false; if (me === run) { i++; ask(); }
    }; ask();
  }

  tiles.forEach((t, i) => $('.mm-face', t).addEventListener('click', () => { if (mode === 'home' || mode === 'open') to(t.dataset.id); else if (mode === 'quiz') quiz.answer(i + 1); else if (play.over) { /* the board stays as you left it until you press Again */ } else play.answer(i + 1); }));
  hub.addEventListener('click', () => { if (mode === 'open') { const was = tiles.find(t => t.classList.contains('on')); leave(); home(); (opened.size === 4 ? $('a', low) : $('.mm-face', was)).focus({ preventScroll: true }); } else play(play.threes = false); });
  $('[data-act=practise]').addEventListener('click', () => play(play.threes = true));
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || window.SGBuild?.running) return;
    if (e.code === 'Escape' && mode !== 'home') { leave(); home(true); } else if (KEYS[e.code] && mode !== 'home' && mode !== 'open') { e.preventDefault(); $('.mm-face', tiles[KEYS[e.code] - 1]).click(); }
  });
  addEventListener('hashchange', route); addEventListener('popstate', () => { if (!location.hash && mode !== 'play') home(); });

  /* ---- red: the sequence, all of it ---- */
  const cv = $('.mm-seq'), say = $('[data-seq]');
  function drawSeq() {
    const w = cv.clientWidth; if (!w) return; const d = Math.min(2, devicePixelRatio || 1), cols = w < 500 ? 37 : 74, s = w / cols, rows = Math.ceil(TOTAL / cols), c = cv.getContext('2d');
    cv.width = w * d; cv.height = rows * s * d; c.scale(d, d); c.fillStyle = '#3d3d3d'; c.fillRect(0, 0, w, rows * s);
    seq.forEach((n, i) => { c.globalAlpha = seen && i >= seen ? .4 : 1; c.fillStyle = ['#ed6d64', '#6fc276', '#3868eb', '#f7ef00'][n - 1]; c.fillRect(i % cols * s + 1, Math.floor(i / cols) * s + 1, s - 2, s - 2); }); c.globalAlpha = 1;
    if (seen) say.textContent = `This is the one you just played. You saw ${seen} of its 999 colours.`;
  }
  new ResizeObserver(drawSeq).observe(cv);

  /* ---- green: how far it goes ---- */
  const slide = $('.mm-range input'), show = () => { const n = Math.round(TOTAL ** (slide.value / 1000)), s = sums(n); $('[data-round]').textContent = n; $('[data-now]').textContent = time(s.now); $('[data-watch]').textContent = time(s.watch); $('[data-clicks]').textContent = s.clicks === 1 ? 'once' : s.clicks.toLocaleString('en') + ' times'; slide.setAttribute('aria-valuetext', 'Round ' + n); };
  slide.addEventListener('input', show); show();

  /* ---- blue: nine tiles, three ways ---- */
  const nine = [1, 2, 4, 3, 3, 1, 4, 2, 2], fill = ['#ed6d64', '#6fc276', '#a9c0ff', '#f7ef00'], ways = $$('[data-way]');
  const svg = (w, body, label) => `<svg viewBox="0 0 ${w} 150" role="img" aria-label="${label}">${body}</svg>`;
  const way = k => {
    ways.forEach((b, i) => b.setAttribute('aria-pressed', i === k)); const sq = (n, x) => `<rect x="${x}" y="40" width="58" height="70" fill="${fill[n - 1]}"/>`;
    $('.mm-way').innerHTML = k === 0 ? svg(640, nine.map((n, i) => sq(n, i * 70)).join(''), 'Nine colours in a row: red, green, yellow, blue, blue, red, yellow, green, green')
      : k === 1 ? svg(640, nine.map((n, i) => sq(n, i * 58 + Math.floor(i / 3) * 40)).join('') + [0, 1, 2].map(g => `<text x="${g * 214 + 87}" y="26" text-anchor="middle" fill="#fff" font-size="22" font-weight="700">${['red green yellow', 'blue blue red', 'yellow green green'][g]}</text>`).join(''), 'The same nine in three groups: red green yellow, blue blue red, yellow green green')
      : svg(640, [0, 1, 2].map(g => { const at = n => [g * 214 + 30 + (n % 2 ? 0 : 90), n < 3 ? 34 : 112], p = nine.slice(g * 3, g * 3 + 3).map(at); return [1, 2, 3, 4].map(n => { const [x, y] = at(n); return `<rect x="${x - 34}" y="${y - 30}" width="68" height="60" fill="${fill[n - 1]}" opacity=".45"/>`; }).join('') + `<polyline points="${p.map((q, i) => i && q.join() === p[i - 1].join() ? [q[0] + 16, q[1] + 14] : q).join(' ')}" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${p[0][0]}" cy="${p[0][1]}" r="11" fill="#fff"/>`; }).join(''), 'The same nine as three short paths across the board');
  };
  ways.forEach(b => b.addEventListener('click', () => way(+b.dataset.way))); way(0);
  home(); if (location.hash) route();
}

/* ---- the docs ---- */
const doc = $('.md');
if (doc) {
  const links = $$('.md-seq a'), parts = links.map(a => $(a.hash)), btn = $('.md-cover'), facts = $$('.k');
  const tick = () => { let n = parts.filter(p => p.getBoundingClientRect().top < innerHeight * .45).length; if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) n = parts.length; links.forEach((a, i) => { a.classList.toggle('seen', i < n); i === n - 1 ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }); };
  addEventListener('scroll', tick, { passive: true }); tick();
  const reveal = k => { k.classList.add('shown'); for (const a of ['role', 'tabindex', 'aria-label']) k.removeAttribute(a); const left = facts.filter(f => !f.classList.contains('shown')).length; btn.textContent = left ? `${left} covered` : 'All shown'; };
  btn.addEventListener('click', () => { const on = doc.classList.toggle('covered'); btn.setAttribute('aria-pressed', on); btn.textContent = on ? `${facts.length} covered` : 'Cover the facts'; facts.forEach(k => { k.classList.remove('shown'); if (on) { k.setAttribute('role', 'button'); k.tabIndex = 0; k.setAttribute('aria-label', 'Covered. Press to show'); } else for (const a of ['role', 'tabindex', 'aria-label']) k.removeAttribute(a); }); });
  const hit = e => { const k = e.target.closest?.('.k'); if (!k || !doc.classList.contains('covered') || k.classList.contains('shown') || e.type === 'keydown' && !['Enter', ' '].includes(e.key)) return; e.preventDefault(); reveal(k); };
  doc.addEventListener('click', hit); doc.addEventListener('keydown', hit);
}
