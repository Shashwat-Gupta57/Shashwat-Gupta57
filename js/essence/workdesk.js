// WorkDesk on a web page: a scarf where every save knits a stripe. The same text always gets the same colour, so a restored version looks like the old one.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const box = $('.scarf');
if (box) {
  const cv = $('canvas', box), ctx = cv.getContext('2d'), list = $('ol', box), info = $('[data-info]'), text = $('#wk-text');
  const YARN = ['#e4432d', '#f2b01e', '#1d7a5e', '#5aa9d8', '#8a3a78', '#f58fb0'], CREAM = '#fff5e4', ROWS = 8, SW = 19, SH = 12, TOP = 44, colours = new Map(), sprites = {};
  const versions = []; let shown = ROWS, W = 0, H = 0, raf = 0;
  const colourOf = t => { if (!colours.has(t)) colours.set(t, YARN[colours.size % YARN.length]); return colours.get(t); };
  const sprite = c => sprites[c] ??= (() => { const o = document.createElement('canvas'), k = 2; o.width = SW * k; o.height = (SH + 9) * k; const x = o.getContext('2d'); x.scale(k, k); x.lineCap = 'round'; for (const [col, w] of [['#0000004d', 8.6], [c, 7], ['#ffffff38', 1.6]]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(4.4, 4.5); x.lineTo(SW / 2 - 1.6, SH + 3.5); x.moveTo(SW - 4.4, 4.5); x.lineTo(SW / 2 + 1.6, SH + 3.5); x.stroke(); } return o; })();
  const pattern = (v, r, c) => v.status === 'committed' && r > 0 && r < ROWS - 1 && ((c + r) % 6 === 0 || (c - r + 60) % 6 === 0);
  const draw = () => {
    ctx.clearRect(0, 0, W, H); const cols = Math.floor((W - 20) / SW), x0 = (W - cols * SW) / 2, n = versions.length, rowsAll = (n - 1) * ROWS + shown, end = TOP + rowsAll * SH;
    if (end < H) for (let c = 0; c < cols; c += 2) { ctx.strokeStyle = versions[0].colour; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0 + c * SW + SW / 2, end); ctx.quadraticCurveTo(x0 + c * SW + SW / 2 + (c % 4 ? 5 : -4), end + 20, x0 + c * SW + SW / 2 + (c % 4 ? -2 : 4), end + 38); ctx.stroke(); }
    for (let b = 0; b < n; b++) { const v = versions[b], newest = b === n - 1; for (let r = 0; r < ROWS; r++) { if (newest && r >= shown) break; const y = TOP + (rowsAll - 1 - (b * ROWS + r)) * SH; if (y > H) continue; const upto = newest && r + 1 > shown ? Math.ceil((shown - r) * cols) : cols; for (let c = 0; c < upto; c++) ctx.drawImage(sprite(pattern(v, r, c) ? CREAM : v.colour), x0 + c * SW, y - 2, SW, SH + 9); } }
    ctx.lineCap = 'round'; for (const [c, w] of [['#5b2f14', 13], ['#c98a4b', 9]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(14, TOP - 8); ctx.lineTo(W - 12, TOP - 12); ctx.stroke(); } ctx.fillStyle = '#e4432d'; ctx.beginPath(); ctx.arc(15, TOP - 8, 13, 0, 7); ctx.fill();
    $$('li', list).forEach((li, i) => { const y = TOP + (i === 0 ? shown / 2 : shown + (i - .5) * ROWS) * SH; li.style.top = y + 'px'; li.hidden = y > H - 18; });
  };
  const knit = () => { cancelAnimationFrame(raf); if (still) { shown = ROWS; return draw(); } shown = 0; const t0 = performance.now(), step = t => { shown = Math.min(ROWS, Math.max(0, (t - t0) / 900 * ROWS)); draw(); if (shown < ROWS) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); };
  const quote = t => t.trim() ? `“${t.length > 90 ? t.slice(0, 88) + '…' : t}”` : 'An empty page.', say = (...kids) => info.replaceChildren(...kids), p = (t, c) => { const e = document.createElement('p'); e.textContent = t; if (c) e.className = c; return e; }, btn = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', f); return b; };
  const add = (content, status, msg) => { const v = { no: versions.length + 1, content, status, colour: colourOf(content) }; versions.push(v); const li = document.createElement('li'), b = btn('', () => look(v)); b.innerHTML = `<b>v${v.no}</b> ${status}`; li.append(b); list.prepend(li); if (msg) { say(p(msg)); knit(); } return v; };
  const look = v => { const row = document.createElement('div'); row.className = 'wk-row';
    row.append(btn(`Restore v${v.no}`, () => { text.value = v.content; const n = add(v.content, 'draft', `That’s now version ${versions.length + 1}, with the text of version ${v.no}. Nothing in between is lost.`); return n; }), btn(`Change v${v.no}`, () => say(p('The database says no:'), p('IMMUTABILITY VIOLATION: artifact_versions immutable columns are append-only.', 'err'), p('Save a new version instead.'))));
    say(p(`Version ${v.no}: ${quote(v.content)}`), row); };
  $$('[data-save]').forEach(b => b.addEventListener('click', () => { const s = b.dataset.save; add(text.value, s, `${s === 'draft' ? 'Saved' : 'Committed'} as version ${versions.length + 1}. ${versions.length === 1 ? 'The one' : `The ${versions.length}`} below ${versions.length === 1 ? 'is' : 'are'} untouched.`); }));
  add('', 'draft'); add('Five in the morning.', 'draft'); add('Five in the morning. A gull walks along the wall.', 'committed'); add(text.value, 'draft'); say(p('Save something, or click a stripe.'));
  const size = () => { const r = box.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); draw(); }; new ResizeObserver(size).observe(box); size();

  const name = $('#wk-name'), live = () => $$('[data-live]').forEach(e => e.textContent = name.value || 'Untitled'), copy = () => $('[data-own]').textContent = name.value || 'Untitled'; name.addEventListener('input', live); $('[data-cp]').addEventListener('click', copy); live(); copy();
  $$('.pick button').forEach(b => b.addEventListener('click', () => { $$('.pick button').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('.pics figure').forEach(f => f.hidden = f.dataset.f !== b.dataset.p); }));
}
/* the docs: the stripe of the chapter you're in is wider */
const sw = $('.swatch');
if (sw) { const links = $$('a', sw), secs = links.map(a => $(a.hash)), tick = () => { let i = secs.filter(p => p.getBoundingClientRect().top < innerHeight * .4).length; if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) i = secs.length; links.forEach((a, k) => k === i - 1 ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }; addEventListener('scroll', tick, { passive: true }); tick(); }
