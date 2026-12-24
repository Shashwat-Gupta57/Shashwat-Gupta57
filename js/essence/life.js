// Life on a web page: a tree with 80 places for leaves, the rooms in the app's order, and a knot that needs two hands.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const top = $('.lf-top');
if (top) {
  /* the tree: always the same one, grown by a small fixed-seed generator */
  { const NS = 'http://www.w3.org/2000/svg', wood = $('.wood', top), leaves = $('.leaves', top), out = $('[data-count]'), SIZE = 80, tips = []; let seed = 11, n = 0, trees = 0; const mine = { a: 0, b: 0 };
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, el = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
    const grow = (x, y, ang, len, w, d) => { const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len, cx = (x + x2) / 2 + (rnd() - .5) * len * .3, cy = (y + y2) / 2; wood.append(el('path', { d: `M${x.toFixed(1)} ${y.toFixed(1)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`, 'stroke-width': w.toFixed(1) })); if (d < 4) tips.push([x2, y2, ang], [cx + (rnd() - .5) * 16, cy + (rnd() - .5) * 16, ang + 1]); if (!d) return; for (const s of d > 4 ? [-1, 1] : rnd() > .35 ? [-1, 1] : [-1, 1, .1]) grow(x2, y2, ang + s * (.32 + rnd() * .3) - (ang + Math.PI / 2) * .12, len * (.7 + rnd() * .12), w * .66, d - 1); };
    grow(0, 5, -Math.PI / 2, 125, 17, 5);
    for (let i = tips.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [tips[i], tips[j]] = [tips[j], tips[i]]; }
    /* keep 80 that don't sit on each other */
    const spots = []; for (let gap = 26; spots.length < SIZE; gap -= 3) for (const t of tips) if (spots.length < SIZE && !spots.includes(t) && spots.every(s => Math.hypot(s[0] - t[0], s[1] - t[1]) > gap)) spots.push(t);
    const tell = () => out.textContent = `${n} of ${SIZE} leaves${trees ? `, tree ${trees + 1}` : ''}`;
    const add = (who, quiet) => { if (n === SIZE) { leaves.replaceChildren(); n = 0; trees++; } const [x, y, a] = spots[n++], g = el('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(a * 57.3 + 90 + (rnd() - .5) * 80).toFixed(0)})` }), p = el('path', { d: 'M0 3C-11 -4 -10 -18 0 -27C10 -18 11 -4 0 3Z', class: who + (quiet || still ? '' : ' new') }); g.append(p); leaves.append(g); mine[who]++; if (n === SIZE) out.textContent = 'The tree is full. The next leaf starts a new one.'; else tell(); };
    for (let i = 0; i < 34; i++) add(rnd() > .5 ? 'a' : 'b', true); $$('[data-who]').forEach(b => b.addEventListener('click', () => add(b.dataset.who))); }

  { const row = $('.lf-rooms .row'), li = $$('li', row), at = () => { const m = row.scrollLeft + row.clientWidth / 2; return li.reduce((b, e, i) => Math.abs(e.offsetLeft + e.offsetWidth / 2 - m) < Math.abs(li[b].offsetLeft + li[b].offsetWidth / 2 - m) ? i : b, 0); }, to = (i, smooth = true) => row.scrollTo({ left: li[i].offsetLeft - (row.clientWidth - li[i].offsetWidth) / 2, behavior: smooth && !still ? 'smooth' : 'instant' });
    const mark = () => { const k = at(); li.forEach((e, i) => e.classList.toggle('now', i === k)); $('[data-go="-1"]').disabled = k === 0; $('[data-go="1"]').disabled = k === li.length - 1; };
    $$('[data-go]').forEach(b => b.addEventListener('click', () => to(Math.max(0, Math.min(li.length - 1, at() + +b.dataset.go))))); row.addEventListener('scroll', mark, { passive: true }); to(4, false); mark(); }

  { const [A, B] = $$('[data-side]'), [l, r] = $$('.tie path'), say = $('[data-state]'), LOOSE = ['M0 80C120 80 150 130 215 118', 'M600 80C480 80 450 30 385 42'], TIED = ['M0 80H220C300 80 330 20 370 45S360 130 290 100S250 40 310 80', 'M600 80H380C300 80 270 140 230 115S240 30 310 60S350 120 290 80']; let step = 0;
    const T = [['Suggest it', 'Agree', 'Nobody has suggested anything yet.'], ['Waiting…', 'Agree', 'It waits for the other one.'], ['Ask to break it', 'Kept', 'Now it’s a promise.'], ['Asked…', 'Let it go', 'One wants to break it. That takes both, too.'], ['Suggest it', 'Agree', 'Untied, by both of you.']];
    const show = () => { const t = T[step]; A.textContent = t[0]; B.textContent = t[1]; say.textContent = t[2]; A.disabled = step % 2 === 1; B.disabled = step % 2 === 0; const tied = step === 2 || step === 3; [l, r].forEach((p, i) => { p.setAttribute('d', (tied ? TIED : LOOSE)[i]); p.style.opacity = i === 0 ? (step === 0 || step === 4 ? .35 : 1) : tied ? 1 : .35; }); };
    A.addEventListener('click', () => { step = step === 2 ? 3 : 1; show(); B.focus(); }); B.addEventListener('click', () => { step = step === 1 ? 2 : 4; show(); A.focus(); }); show(); }
}
