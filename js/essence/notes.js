// Notes in the browser: the header it writes, its cipher, and the lamp that shows both.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const ZWJ = '\u200D', RLM = '\u200F', BOM = '\uFEFF', MARK = '(X):.,E{]>';
/** Encrypter.encrypt: a Java char keeps the lowest 16 bits and nothing else. */
export const encrypt = (t, s) => { let o = ''; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); o += String.fromCharCode((c * s - (c + s)) & 0xFFFF); } return o; };
/** The same after a trip to the disk: half a surrogate pair can't be written in UTF-8 and becomes a question mark. */
export const written = (t, s) => encrypt(t, s).replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '?');
/** Decrypter.decrypt. With seed 1 Java would divide by zero and give up. */
export const decrypt = (t, s) => { if (s === 1) return null; let o = ''; for (let i = 0; i < t.length; i++) o += String.fromCharCode(Math.trunc((t.charCodeAt(i) + s) / (s - 1)) & 0xFFFF); return o; };
/** What saveFile() writes. */
export const file = (text, { enc, bak, bg, fg, cfg, seed }) => { const body = enc ? written(text, seed) : text; return cfg ? body : (enc ? MARK + ZWJ + seed : '<null>' + ZWJ + '<null>') + ZWJ + (bak ? `<${BOM}>` : '<null>') + ZWJ + (bg ? `<${bg}>` : '<null>') + ZWJ + (fg ? `<${fg}>` : '<null>') + ZWJ + RLM + body; };

const root = $('.nt');
if (root) {
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]), uvs = $$('.uv', root), lamp = $('.nt-lamp'), coarse = matchMedia('(pointer: coarse)').matches;
  /* ---- the lamp. It follows a mouse; on a phone it stays put and the page moves under it ---- */
  let x = innerWidth * .62, y = innerHeight * .44, q = 0;
  const shine = () => { q = 0; lamp.style.transform = `translate(${x}px,${y}px)`; for (const u of uvs) { const r = u.getBoundingClientRect(); if (r.bottom < -400 || r.top > innerHeight + 400) continue; u.style.setProperty('--x', x - r.left + 'px'); u.style.setProperty('--y', y - r.top + 'px'); } const r = root.getBoundingClientRect(); lamp.classList.toggle('off', y > r.bottom + 60); };
  const soon = () => { q ||= requestAnimationFrame(shine); };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { x = e.clientX; y = e.clientY; soon(); } }, { passive: true }); addEventListener('scroll', soon, { passive: true }); addEventListener('resize', () => { if (coarse) { x = innerWidth * .62; y = innerHeight * .44; } soon(); }); shine(); new ResizeObserver(soon).observe(root);
  const sw = $('.nt-switch'); sw.addEventListener('click', () => { const on = root.classList.toggle('dark'); sw.setAttribute('aria-pressed', on); sw.textContent = on ? 'Lights on' : 'Lights off'; for (const u of uvs) on ? u.removeAttribute('aria-hidden') : u.setAttribute('aria-hidden', 'true'); });

  /* ---- a file, seen by day and under the lamp ---- */
  const TAG = { [ZWJ]: 'joiner', [RLM]: 'right-to-left', [BOM]: 'byte order' };
  const lay = (sheet, s, head) => { const [d, u] = $$('pre', sheet); const html = (t, f) => [...t].map(c => TAG[c] ? `<span class="t">${TAG[c]}</span>` : esc(c)).join(''); d.innerHTML = html(s); u.innerHTML = head ? `<span class="f">${html(s.slice(0, head))}</span>${html(s.slice(head))}` : html(s); soon(); };
  { const sec = $('#file'), ta = $('textarea', sec), o = k => $(`[data-o=${k}]`, sec).checked, sheet = $('.sheet', sec);
    const draw = () => { const cfg = o('cfg'), opt = { enc: o('enc'), bak: o('bak'), bg: o('bg') ? '#FFCC00' : null, cfg, seed: 11 }, s = file(ta.value, opt), head = cfg ? 0 : s.indexOf(RLM) + 1, ghosts = [...s.slice(0, head)].filter(c => TAG[c]).length; lay(sheet, s, head); $('.day', sheet).style.background = opt.bg && !cfg ? '' : ''; const n = ta.value.length; $('[data-count]', sec).textContent = `You typed ${n} ${n === 1 ? 'character' : 'characters'}. The file has ${s.length}${ghosts ? `, and ${ghosts} of them can’t be seen` : ''}.${opt.enc && cfg ? ' The app would show you the seed now, once: 11.' : ''}`; };
    sec.addEventListener('input', draw); draw(); }

  /* ---- the cipher ---- */
  { const sec = $('#cipher'), msg = $('input[type=text]', sec), rng = $('input[type=range]', sec), sheet = $('.sheet', sec), tries = $('.tries', sec), note = $('[data-cnote]', sec);
    const show = t => [...t].map(c => c.charCodeAt(0) < 32 ? '·' : c).join('');
    const draw = () => {
      const s = +rng.value, m = msg.value, e = written(m, s), back = decrypt(e, s), [d, u] = $$('pre', sheet), c = m.charCodeAt(0); d.textContent = s === 1 ? '\uFFFD'.repeat(m.length) : show(e); u.textContent = back ?? 'gone'; $('[data-seed]', sec).textContent = `Seed ${s}`; tries.hidden = true;
      note.textContent = !m ? '' : s === 1 ? 'Seed 1: every letter becomes the same sign. Nobody can turn this back, not even Notes. It happens once in ninety times.' : back !== m ? 'Some of these characters are too large for this seed. Turned back, it reads: ' + show(back) : `“${m[0]}” is ${c}. ${c} × ${s} − ${c + s} = ${c * s - c - s}. Hold the lamp over it.`; soon();
    };
    sec.addEventListener('input', draw); draw();
    // the right seed divides every sign without a remainder; if several do, take the line with the most ordinary letters in it
    const score = (e, k, t) => (e.split('').every(c => (c.charCodeAt(0) + k) % (k - 1) === 0) ? 1e4 : 0) + [...t].reduce((n, c) => n + (/[a-z ]/.test(c) ? 2 : /[A-Z0-9.,!?'’-]/.test(c) ? 1 : -2), 0);
    $('[data-break]', sec).addEventListener('click', () => { const s = +rng.value, e = written(msg.value, s), all = Array.from({ length: 89 }, (_, i) => [i + 2, decrypt(e, i + 2)]), top = s === 1 ? 0 : all.reduce((a, b) => score(e, ...b) > score(e, ...a) ? b : a)[0]; tries.innerHTML = `<li><b>1</b>can’t be tried</li>` + all.map(([k, t]) => `<li${k === top ? ' class="yes"' : ''}><b>${k}</b>${esc(show(t))}</li>`).join(''); tries.hidden = false; note.textContent = s === 1 ? 'Ninety tries, and nothing. This one really is gone.' : `Ninety tries took no time at all. ${top === s ? `It was ${s}.` : `The likeliest is ${top}, but it was ${s}. A longer message gives itself away faster.`}`; });
  }
}

/* ---- the docs: the tab of the sheet you're on sticks out ---- */
const tabs = $('.np-tabs');
if (tabs) {
  const links = $$('a', tabs), parts = links.map(a => $(a.hash));
  const tick = () => { let n = parts.filter(p => p.getBoundingClientRect().top < innerHeight * .4).length; if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) n = parts.length; links.forEach((a, i) => i === n - 1 ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
  addEventListener('scroll', tick, { passive: true }); tick();
}
