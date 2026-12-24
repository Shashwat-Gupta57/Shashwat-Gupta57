// Terminal Game's site: the original Java file, fetched, translated line by line (java-main.js) and run in front of you.
import { translate } from './java-main.js?v=dev';
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms));
const java = (await (await fetch('../../assets/img/terminal-game/Terminal_game2_basic.java.txt?v=dev')).text()).replace(/\r/g, '');
const source = java.split('\n').slice(0, 3279), main = translate(java);
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
// BlueJ's own colours for Java
const paint = t => esc(t).replace(/(\/\/.*|\/\*.*|.*\*\/)$|("(?:\\.|[^"\\])*")|\b(import|public|class|static|void|do|while|for|if|else|try|catch|break|continue|new|true|false)\b|\b(String|int|long|boolean|Scanner|System|Thread|Integer|InterruptedException)\b/g,
  (m, c, s, k, y) => `<span class="${c ? 'c' : s ? 's' : k ? 'k' : 'y'}">${m}</span>`);
const kind = l => /u000C/.test(l) ? 'clear' : /System\.out/.test(l) ? 'print' : /\b(for|do|while)\b/.test(l) ? 'loop' : /\b(if|else)\b/.test(l) ? 'if' : /sleep/.test(l) ? 'sleep' : /j\.next/.test(l) ? 'read' : 'rest';

/* ---- the program: feed it text, get its screens ---- */
class Program {
  constructor(show) { this.show = show; this.reset(); }
  reset() {
    this.id = (this.id || 0) + 1; this.screen = ''; this.buf = ''; this.line = 5; this.wants = null; this.done = false; this.wake?.(); this.wake = null;
    this.gen = main({
      out: (n, t) => { this.line = n; const i = t.lastIndexOf('\u000C'); this.screen = i < 0 ? this.screen + t : t.slice(i + 1); },
      int: s => { if (s.length > 10 || +s > 2147483647) throw new Error(`java.lang.NumberFormatException: For input string: "${s}"`); return parseInt(s); },
    });
  }
  take(how) { // what Scanner does: next() skips blanks and leaves the line break, nextLine() eats up to it
    if (how === 'next') { const m = this.buf.match(/^\s*(\S+)/); if (!m || !this.buf.slice(m[0].length).length) return null; this.buf = this.buf.slice(m[0].length); return m[1]; }
    const i = this.buf.indexOf('\n'); if (i < 0) return null;
    const v = this.buf.slice(0, i); this.buf = this.buf.slice(i + 1); return v;
  }
  type(text) { this.buf += text + '\n'; this.screen += text + '\n'; this.wants = null; this.wake?.(); }
  async run() {
    const id = this.id; let r;
    try {
      for (r = this.gen.next(); !r.done;) {
        const [n, what] = r.value; this.line = n;
        if (typeof what === 'number') { this.show(this); await wait(what); if (id !== this.id) return; r = this.gen.next(); continue; }
        let v = this.take(what);
        while (v === null) { this.wants = n; this.show(this); await new Promise(w => { this.wake = w; }); if (id !== this.id) return; v = this.take(what); }
        r = this.gen.next(v);
      }
    } catch (e) { this.screen += '\nException in thread "main" ' + e.message + '\n'; }
    this.done = true; this.show(this);
  }
}

/* ---- the terminal window ---- */
const term = $('#terminal');
if (term) {
  const view = $('pre', term), input = $('input', term), form = $('form', term), chips = $('.tg-chips', term), code = $('.tg-code', term), at = $('#lineNo'), head = $('.tg-map i', term), said = $('#ghost');
  const reads = source.flatMap((l, i) => /j\.next/.test(l) ? [i + 1] : []);
  // what each of the ten reads is asking for
  const ASK = [['play', 'settings', 'exit'], ['speed', 'loading', 'info', 'back'], ['slow', 'normal', 'fast'], ['yes', 'back'], ['back'], ['back'], [], [], ['60', '96', '12', '#action#', '#normal#', 'pause', 'restart', 'exit'], ['resume', 'exit']];
  let ghost = !still, size = { cols: 150, cw: 8 }, lastLine = 0;
  const measure = () => {
    const probe = document.createElement('span'); probe.textContent = 'M'.repeat(50); view.append(probe);
    size.cw = probe.getBoundingClientRect().width / 50 || 8; probe.remove(); size.cols = Math.floor(view.clientWidth / size.cw);
  };
  const editor = n => {
    if (n === lastLine) return; lastLine = n;
    let h = '';
    for (let i = n - 3; i <= n + 3; i++) h += `<div${i === n ? ' class="now"' : ''}><b>${source[i - 1] === undefined ? '' : i}</b>${paint(source[i - 1] ?? '')}</div>`;
    code.innerHTML = h; at.textContent = n.toLocaleString('en-US'); head.style.left = n / source.length * 100 + '%';
  };
  const program = new Program(p => {
    const lines = p.screen.split('\n');
    // on a narrow screen the view follows whatever stands furthest left
    const indents = lines.filter(l => /\S/.test(l) && !/^\s*~/.test(l)).map(l => l.search(/\S/)), off = size.cols > 130 || !indents.length ? 0 : Math.max(0, Math.min(...indents) - Math.floor(size.cols / 6));
    view.textContent = lines.slice(-37).map(l => l.slice(off, off + size.cols)).join('\n');
    editor(p.line);
    const ask = reads.indexOf(p.wants), key = p.done ? 'done' : ask;
    form.classList.toggle('waiting', ask >= 0);
    if (chips.dataset.for !== String(key)) {
      chips.dataset.for = key;
      chips.innerHTML = p.done ? '<button type="button" data-again>run it again</button>' : ask < 0 ? '' : ASK[ask].map(c => `<button type="button">${c}</button>`).join('') || '<em>any name you like</em>';
    }
  });
  const send = text => {
    if (program.done || program.wants === null || !text.trim()) return;
    if (/^\d+$/.test(text.trim()) && +text > 400 && text.length < 11) text = '400';   // he would walk off for minutes
    input.value = ''; program.type(text);
  };
  const mine = () => { if (ghost) { ghost = false; input.value = ''; said.textContent = 'Your turn. Type, or use the buttons.'; } };
  const start = () => { program.reset(); chips.dataset.for = ''; measure(); program.run(); };
  form.onsubmit = e => { e.preventDefault(); mine(); send(input.value); };
  input.onfocus = mine; input.oninput = mine;
  chips.onclick = e => { const b = e.target.closest('button'); if (!b) return; mine(); if (b.dataset.again !== undefined) start(); else { send(b.textContent); } };
  for (const b of $$('[data-run]')) b.onclick = () => { ghost = false; input.value = ''; said.textContent = 'Your turn. Type, or use the buttons.'; start(); term.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' }); input.focus({ preventScroll: true }); };
  addEventListener('resize', () => { measure(); program.show(program); });
  if (still) said.textContent = 'Type, or use the buttons.';
  // somebody shows how it goes until you take the keyboard
  (async () => {
    if (!still) await new Promise(r => new IntersectionObserver((es, o) => { if (es.at(-1).isIntersecting) { o.disconnect(); r(); } }, { threshold: .3 }).observe(term));
    start();
    for (const text of ['play', 'Shashwat', '96', '#action#', '30', '#normal#', '66', 'pause', 'resume', '45']) {
      if (!ghost) return;
      while (program.wants === null || reads.indexOf(program.wants) === 6) { await wait(120); if (!ghost) return; }
      await wait(1100);
      for (let i = 1; i <= text.length; i++) { if (!ghost) return; input.value = text.slice(0, i); await wait(110); }
      await wait(350); if (!ghost) return;
      send(text);
    }
    mine();
  })();
}

/* ---- every pose, found by running the program without waiting ---- */
function film(typed) {
  const p = new Program(() => {}), shots = []; p.buf = typed.join('\n') + '\n';
  for (let r = p.gen.next(); !r.done;) {
    const [n, what] = r.value;
    if (typeof what === 'number') { shots.push({ n, ms: what, text: p.screen }); r = p.gen.next(); }
    else { const v = p.take(what); if (v === null) { shots.push({ n, text: p.screen }); break; } r = p.gen.next(v); }
  }
  return shots;
}
const quick = ['settings', 'loading', 'yes', 'back', 'play', 'x'];
const figure = text => { const l = text.split('\n').filter(x => /\S/.test(x) && !/^~|^\s*(\^|x)\s*$/.test(x)), cut = Math.min(...l.map(x => x.search(/\S/))); return l.map(x => x.slice(cut).trimEnd()).join('\n'); };
const fall = $('#fall');
if (fall) {
  const shots = film(quick).filter(s => s.ms !== 1000 && s.ms), slide = $('#fallAt'), pre = $('pre', fall);
  slide.max = shots.length - 1;
  const draw = () => {
    const s = shots[+slide.value], rows = s.text.split('\n').slice(0, 24);
    pre.textContent = rows.map(r => r.slice(8, 60)).join('\n');
    $('#fallNo').textContent = `${+slide.value + 1} of ${shots.length}`; $('#fallLine').textContent = s.n.toLocaleString('en-US'); $('#fallMs').textContent = s.ms;
  };
  slide.oninput = () => { held = true; draw(); };
  let held = still; slide.value = still ? 20 : 0; draw();
  if (!still) new IntersectionObserver((es, o) => { if (!es.at(-1).isIntersecting) return; o.disconnect(); (async () => { for (let i = 0; i < shots.length && !held; i++) { slide.value = i; draw(); await wait(shots[i].ms * 3); } })(); }, { threshold: .6 }).observe(pre);
  // four walks: right, left, and both again in action mode. Each is four poses that repeat.
  const walks = [['90', 'Right', [], '2,396 to 2,610'], ['12', 'Left', ['90'], '2,180 to 2,394'], ['90', 'Right, in action', ['#action#'], '2,827 to 3,041'], ['12', 'Left, in action', ['#action#', '90'], '2,612 to 2,825']];
  for (const [to, name, before, where] of walks) {
    const all = film([...quick, ...before, to]).filter(s => s.ms), steps = all.slice(-20), four = steps.slice(4, 8), fig = document.createElement('figure');
    fig.innerHTML = `<pre></pre><figcaption><b>${name}</b><span>lines ${where}</span><span>${four[0].ms} ms a step</span></figcaption>`;
    $('#walks').append(fig); let k = 0; const p = $('pre', fig), art = four.map(f => figure(f.text)); p.textContent = art[1];
    if (!still) setInterval(() => { p.textContent = art[k++ % 4]; }, four[0].ms);
  }
}

/* ---- the whole file on one sheet ---- */
const sheet = $('#sheet');
if (sheet) {
  const c = $('canvas', sheet), g = c.getContext('2d'), lens = $('.tg-lens', sheet), INK = { print: '#1f1f1f', loop: '#a44bc4', if: '#2f66c9', sleep: '#e07800', clear: '#d0021b', read: '#1d8a35', rest: '#b9b49a' };
  let cols, rows, cw; const only = new Set();
  const draw = () => {
    const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth; cols = w > 900 ? 12 : w > 560 ? 8 : 5; rows = Math.ceil(source.length / cols); cw = w / cols;
    const h = rows * 2; c.style.height = h + 'px'; c.width = w * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
    source.forEach((l, i) => {
      const t = l.trim(); if (!t) return; const k = kind(l), x = Math.floor(i / rows) * cw, a = l.search(/\S/);
      g.globalAlpha = !only.size || only.has(k) ? 1 : .1; g.fillStyle = INK[k]; g.fillRect(x + a * .8, i % rows * 2, Math.min(cw - 14 - a * .8, Math.max(2, t.length * .8)), 1.5);
    });
  };
  new ResizeObserver(draw).observe(sheet);
  const look = e => {
    const r = c.getBoundingClientRect(), i = Math.floor((e.clientX - r.left) / cw) * rows + Math.floor((e.clientY - r.top) / 2);
    if (source[i] === undefined) return; lens.hidden = false; lens.innerHTML = `<b>${i + 1}</b>${paint(source[i].trim()) || '<i>blank</i>'}`;
    lens.style.left = Math.min(r.width - lens.offsetWidth, Math.max(0, e.clientX - r.left - 60)) + 'px'; lens.style.top = e.clientY - r.top + 22 + 'px';
  };
  c.addEventListener('pointermove', look); c.addEventListener('pointerdown', look); c.addEventListener('pointerleave', () => { lens.hidden = true; });
  for (const b of $$('.tg-legend button')) { b.style.setProperty('--k', INK[b.dataset.k]); b.onclick = () => { const on = only.has(b.dataset.k); on ? only.delete(b.dataset.k) : only.add(b.dataset.k); b.setAttribute('aria-pressed', !on); draw(); }; }
}

/* ---- the docs' side bar ---- */
const side = $$('.jd-nav a');
if (side.length) {
  const parts = side.map(a => $(a.hash)), follow = () => { const n = parts.findLastIndex(s => s.getBoundingClientRect().top < innerHeight * .35); side.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
  addEventListener('scroll', follow, { passive: true }); follow();
}
