// CPS Tester in the browser: the app's countdown, its four tests and its arithmetic, plus a tally mark for every click.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms));
/** What result() prints: int / int, and only then a double. */
export const his = (clicks, limit) => Math.floor(clicks / limit).toFixed(1);
export const real = (clicks, limit) => { const v = clicks / limit; return Number.isInteger(v) ? v.toFixed(1) : String(+v.toFixed(2)); };
const rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) - .5; };   // the same wobble for the same mark
/** One stroke of a tally: four uprights, and the fifth across them. x, y is the top left of its group; h the height. */
export const stroke = (i, x, y, h) => { const k = i % 5, g = h * .24, j = n => rnd(i * 4 + n) * h * .1; return k < 4 ? [x + k * g + j(0), y + j(1), x + k * g + j(2), y + h + j(3)] : [x - g * .55 + j(0), y + h * .8 + j(1), x + g * 3.55 + j(2), y + h * .2 + j(3)]; };
const path = (i, x, y, h) => { const [a, b, c, d] = stroke(i, x, y, h).map(v => v.toFixed(1)); return `M${a} ${b}L${c} ${d}`; };

const root = $('.cp');
if (root) {
  /* ---- the test ---- */
  const hero = $('.cp-hero'), cv = $('canvas', hero), hit = $('.cp-click'); let on = 'title', limit = 5, n = 0, t0 = 0, times = [], run = 0, best = {}; try { best = JSON.parse(localStorage.getItem('cps-best')) || {}; } catch {}
  const show = p => { on = p; hero.dataset.on = p; for (const e of $$('[data-panel]', hero)) e.hidden = e.dataset.panel !== p; };
  let c, W, H; const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; c = cv.getContext('2d'); c.scale(d, d); c.lineCap = 'round'; for (let i = 0; i < n; i++) mark(i); };
  const mark = i => { const h = W < 700 ? 62 : 96, gx = h * 1.35, gy = h * 1.28, cols = Math.max(1, Math.floor((W - 40) / gx)), rows = Math.max(1, Math.floor((H - 130) / gy)), g = Math.floor(i / 5) % (cols * rows), [a, b, x, y] = stroke(i, 34 + g % cols * gx, 132 + Math.floor(g / cols) * gy, h); c.strokeStyle = i % 5 === 4 ? '#e8207c' : '#0d1214'; c.lineWidth = h * .085; c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); };
  const wipe = () => c.clearRect(0, 0, W, H), bests = () => { const k = Object.keys(best); $('[data-best]').textContent = k.length ? 'Your best: ' + k.map(s => `${real(best[s], s)} in ${s} s`).join(', ') : ''; };
  async function start(s) {
    const me = ++run; limit = s; n = 0; times = []; wipe(); show('count'); const el = $('[data-count]');
    for (const x of ['3', '2', '1', 'GO!!!']) { el.textContent = x; el.classList.toggle('go', x === 'GO!!!'); await wait(1000); if (me !== run) return; }
    show('run'); hit.focus({ preventScroll: true }); t0 = performance.now(); const tick = () => { if (me !== run) return; const t = Math.min(limit, (performance.now() - t0) / 1000); $('[data-time]').textContent = t.toFixed(1); $('[data-n]').textContent = n; $('[data-cps]').textContent = t > .05 ? (n / t).toFixed(2) : '0.0'; if (t >= limit) end(me); else requestAnimationFrame(tick); }; tick();
  }
  const add = () => { if (on !== 'run' || performance.now() - t0 >= limit * 1000) return; times.push((performance.now() - t0) / 1000); mark(n++); };
  function span(s) { const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600); return d ? `${d} ${d === 1 ? 'day' : 'days'}${h ? ` and ${h} hours` : ''}` : `${h} hours`; }
  async function end(me) {
    const a = his(n, limit), b = real(n, limit), exact = n % limit === 0; $('[data-his]').textContent = a; $('.cp-his').classList.toggle('exact', exact); $('[data-real]').textContent = exact ? n ? 'and that’s right' : 'You could try clicking' : `${b}, really`;
    $('.cp-strip').innerHTML = times.map((t, i) => `<path d="M${(t / limit * 990 + 5).toFixed(1)} ${(14 + rnd(i) * 16).toFixed(0)}v${(66 + rnd(i + 9) * 10).toFixed(0)}" stroke="${i % 5 === 4 ? '#e8207c' : '#0d1214'}" stroke-width="5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`).join('');
    const gaps = times.slice(1).map((t, i) => t - times[i]), half = times.filter(t => t < limit / 2).length, f = [`${n} ${n === 1 ? 'click' : 'clicks'} in ${limit} ${limit === 1 ? 'second' : 'seconds'}.`]; if (gaps.length > 2) f.push(`Your fastest two were ${Math.round(Math.min(...gaps) * 1000)} milliseconds apart.`); if (limit > 1 && n > 9) f.push(half > n - half ? `You slowed down: ${half} in the first half, ${n - half} in the second.` : half < n - half ? `You got faster: ${half} in the first half, ${n - half} in the second.` : 'Both halves were the same.'); if (n > 4) f.push(`At this speed, a million clicks take ${span(1e6 / (n / limit))}.`);
    const rec = n > (best[limit] || 0); if (rec && n) { if (best[limit]) f.unshift('Your best so far.'); best[limit] = n; try { localStorage.setItem('cps-best', JSON.stringify(best)); } catch {} } $('[data-facts]').textContent = f.join(' '); bests();
    show('over'); const p = $('[data-panel=over]'), bs = $$('button', p); bs.forEach(x => { x.disabled = true; }); p.focus({ preventScroll: true }); await wait(900); if (me === run) bs.forEach(x => { x.disabled = false; });   // the last frantic clicks shouldn't press anything
  }
  hero.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s) start(+b.dataset.s); else if (b.dataset.act === 'again') start(limit); else if (b.dataset.act === 'menu') { run++; n = 0; wipe(); show('title'); $(`[data-s="${limit}"]`).focus({ preventScroll: true }); } });
  // a second mouse button pressed while the first is still down only shows up as a mousedown, so the mouse is counted there and fingers as pointers
  hit.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { e.preventDefault(); add(); } }); hit.addEventListener('contextmenu', e => e.preventDefault()); hit.addEventListener('auxclick', e => e.preventDefault()); hit.addEventListener('mousedown', e => { e.preventDefault(); hit.focus({ preventScroll: true }); add(); });
  hit.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); add(); } });
  new IntersectionObserver(es => { if (!es.at(-1).isIntersecting && (on === 'count' || on === 'run')) { run++; n = 0; wipe(); show('title'); } }, { threshold: .2 }).observe(hero);
  new ResizeObserver(size).observe(cv); size(); bests();

  /* ---- dealing the marks out over the seconds ---- */
  { const svg = $('[data-deal]'), slide = $('.cp-round input'); let s = 5;
    const draw = () => {
      const v = +slide.value, q = Math.floor(v / s), rest = v % s, row = 520 / (s + 1.2), h = Math.min(row * .74, 74), gx = h * 1.35, max = Math.max(1, Math.floor(600 / gx)), k = Math.min(1, max / Math.max(1, Math.ceil(q / 5))), hh = h * k; let o = '';
      for (let r = 0; r < s; r++) for (let i = 0; i < q; i++) o += `<path d="${path(r * 75 + i, 16 + Math.floor(i / 5) * hh * 1.35, r * row + 6, hh)}" stroke-width="${hh * .085}"/>`;
      for (let i = 0; i < rest; i++) o += `<path d="M${16 + i * hh * .34 + rnd(i) * 3} ${s * row + 14}v${hh}" stroke="#e8207c" stroke-width="${hh * .085}"/>`; if (rest) o += `<path d="M4 ${s * row + 14 + hh * .55}h${rest * hh * .34 + 20}" stroke="#e8207c" stroke-width="${hh * .06}"/>`;
      svg.innerHTML = `<g fill="none" stroke="#0d1214" stroke-linecap="round">${o}</g>`; svg.setAttribute('aria-label', `${v} marks dealt over ${s} seconds: ${q} each, ${rest} left over`);
      $('[data-rl]').textContent = `${v} ${v === 1 ? 'click' : 'clicks'} in ${s} ${s === 1 ? 'second' : 'seconds'}`; $('[data-rt]').textContent = rest ? `The app says ${his(v, s)}. It’s ${real(v, s)}. ${rest} ${rest === 1 ? 'click' : 'clicks'} lost.` : `The app says ${his(v, s)}, and for once it’s right.`;
    };
    slide.addEventListener('input', draw); $$('[data-rs]').forEach(b => b.addEventListener('click', () => { s = +b.dataset.rs; $$('[data-rs]').forEach(o => o.setAttribute('aria-pressed', o === b)); draw(); })); draw(); }

  /* ---- what counts ---- */
  { const pad = $('.cp-try'), list = $('ul', pad), out = $('[data-try]'), NAME = ['Left', 'Middle', 'Right'], down = new Map(); let last = null;
    const log = (t, ok) => { const li = document.createElement('li'); li.textContent = t; if (!ok) li.className = 'no'; list.prepend(li); while (list.children.length > 7) list.lastChild.remove(); out.textContent = ok ? 'Counted' : 'Not counted. It slid'; };
    // with a mouse, a second button pressed while the first is down arrives as a mouse event only
    const dn = (id, x, y, b, touch) => down.set(id, { x, y, b, touch, far: 0 }), mv = (id, x, y) => { for (const [k, d] of down) if (k === id || !d.touch && id === 'm') d.far = Math.max(d.far, Math.hypot(x - d.x, y - d.y)); }, up = id => { const d = down.get(id); if (!d) return; down.delete(id); const name = d.touch ? down.size ? 'Another finger' : 'Finger' : NAME[d.b] || 'Side button'; if (d.far > (d.touch ? 14 : 4)) log(`${name}, moved ${Math.round(d.far)} pixels`, false); else { const now = performance.now(); log(name + (last && now - last < 2000 ? `, ${Math.round(now - last)} ms after the last` : ''), true); last = now; } };
    pad.addEventListener('mousedown', e => { e.preventDefault(); pad.focus({ preventScroll: true }); dn('b' + e.button, e.clientX, e.clientY, e.button); }); addEventListener('mousemove', e => mv('m', e.clientX, e.clientY)); addEventListener('mouseup', e => up('b' + e.button));
    pad.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { e.preventDefault(); dn(e.pointerId, e.clientX, e.clientY, 0, true); } }); addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') mv(e.pointerId, e.clientX, e.clientY); }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerType !== 'mouse') up(e.pointerId); });
    pad.addEventListener('contextmenu', e => e.preventDefault()); pad.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); log('A key. The app wouldn’t notice', false); out.textContent = 'Only the mouse counts'; } }); }

  /* ---- every click on the page ---- */
  { let total = 0; const tag = document.createElement('p'), all = $('[data-all]'), num = $('[data-total]'); tag.className = 'cp-tag'; tag.setAttribute('aria-hidden', 'true'); tag.hidden = true; document.body.append(tag); let near = false;
    const draw = () => { const w = all.clientWidth || 900, h = 46, gx = 66, cols = Math.max(1, Math.floor((w - 20) / gx)), g = Math.ceil(total / 5), rows = Math.min(12, Math.ceil(g / cols)); all.setAttribute('viewBox', `0 0 ${w} ${rows * 60 + 8}`); all.style.height = rows * 60 + 8 + 'px'; const pad = (w - Math.min(g, cols) * gx) / 2 + 10; let o = ''; for (let i = Math.max(0, total - cols * 60); i < total; i++) { const k = Math.floor(i / 5); o += `<path d="${path(i, pad + k % cols * gx, Math.floor(k / cols) % 12 * 60 + 6, h)}" stroke="${i % 5 === 4 ? '#e8207c' : '#0d1214'}"/>`; } all.innerHTML = `<g fill="none" stroke-width="4.4" stroke-linecap="round">${o}</g>`; };
    const count = () => { total++; num.textContent = total.toLocaleString('en'); $('.cp-end h2').lastChild.textContent = total === 1 ? ' time on this page' : ' times on this page'; tag.textContent = total; tag.hidden = near; if (near) draw(); };
    addEventListener('pointerdown', count, true); addEventListener('mousedown', e => { if (e.buttons & (e.buttons - 1)) count(); }, true); new IntersectionObserver(es => { near = es.at(-1).isIntersecting; tag.hidden = near || !total; if (near) draw(); }).observe(all.parentElement); new ResizeObserver(() => near && draw()).observe(all.parentElement); }
}
