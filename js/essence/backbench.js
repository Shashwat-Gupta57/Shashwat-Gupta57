// Backbench on a web page: a desk to carve into, a post with the app's own counting rule, a poll with one vote, and messages that run out.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const desk = $('.bk-desk');
if (desk) {
  /* carving: a dark groove with a lit lower edge */
  { const cv = $('canvas', desk), x = cv.getContext('2d'), cuts = []; let cur = null, W = 0, H = 0;
    const seg = (a, b) => { for (const [c, w, o] of [['#ffd9a8aa', 6, 2.2], ['#2a1206', 6, 0], ['#140702', 2.4, -1]]) { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(a[0] * W + o, a[1] * H + o); x.lineTo(b[0] * W + o, b[1] * H + o); x.stroke(); } };
    const all = () => { x.clearRect(0, 0, W, H); for (const c of cuts) for (let i = 1; i < c.length; i++) seg(c[i - 1], c[i]); };
    new ResizeObserver(() => { const r = desk.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); all(); }).observe(desk);
    const at = e => { const r = desk.getBoundingClientRect(); return [(e.clientX - r.left) / W, (e.clientY - r.top) / H]; };
    desk.addEventListener('pointerdown', e => { if (e.target.closest('button') || e.button) return; cur = [at(e)]; cuts.push(cur); desk.setPointerCapture(e.pointerId); if (e.pointerType === 'mouse') e.preventDefault(); });
    desk.addEventListener('pointermove', e => { if (!cur) return; const p = at(e), l = cur.at(-1); if (Math.hypot((p[0] - l[0]) * W, (p[1] - l[1]) * H) < 3) return; cur.push([p[0] + (Math.random() - .5) * 1.4 / W, p[1] + (Math.random() - .5) * 1.4 / H]); seg(l, cur.at(-1)); });
    for (const t of ['pointerup', 'pointercancel']) desk.addEventListener(t, () => cur = null);
    $('[data-sand]').addEventListener('click', () => { cuts.length = 0; all(); }); }

  /* posts: 189 characters without spaces, like validatePostContent */
  { const t = $('#bk-t'), n = $('[data-n]'), b = $('[data-post]'), an = $('[data-an]'), feed = $('.feed'), count = () => t.value.replace(/\s/g, '').length, show = () => { const c = count(); n.textContent = `${c} / 189`; n.classList.toggle('over', c > 189); b.disabled = !c || c > 189; };
    const post = (name, text) => { const li = document.createElement('li'), h = document.createElement('b'), p = document.createElement('p'); h.textContent = name; for (const w of text.split(/([#@][\w.]+)/)) { if (/^[#@]/.test(w)) { const m = document.createElement('mark'); m.textContent = w; p.append(m); } else p.append(w); } li.append(h, p); feed.prepend(li); while (feed.children.length > 3) feed.lastChild.remove(); };
    post('Mira Lund', 'Band practice moved to the gym. Bring your own chair. #band'); post('Anonymous Student', 'Whoever returned my umbrella with a note in it: thank you, that made my week.');
    t.addEventListener('input', show); b.addEventListener('click', () => { post(an.checked ? 'Anonymous Student' : 'You', t.value.trim()); t.value = ''; show(); t.focus(); }); show(); }

  { const O = [['In front', 6], ['In the middle', 19], ['By the window', 23], ['Last row', 41]], box = $('.opts'), tot = $('[data-tot]'); let voted = -1; const sum = () => O.reduce((a, o) => a + o[1], 0);
    const draw = () => { box.replaceChildren(...O.map(([t, v], i) => { const b = document.createElement('button'), pc = Math.round(v / sum() * 100); b.type = 'button'; b.innerHTML = `<span>${t}</span>`; if (voted >= 0) { b.style.setProperty('--p', pc + '%'); b.setAttribute('aria-disabled', 'true'); b.classList.toggle('mine', i === voted); b.insertAdjacentHTML('beforeend', `<b>${pc}%</b>`); } b.addEventListener('click', () => { if (voted >= 0) { tot.textContent = 'You have already voted in this poll.'; return; } voted = i; O[i][1]++; draw(); box.children[i].focus(); }); return b; })); tot.textContent = `${sum()} votes, all made up${voted < 0 ? '' : ' but yours'}.`; }; draw(); }

  { const r = $('#bk-d'), o = $('[data-day]'), c = $('.chat'), show = () => { const h = +r.value; c.style.opacity = h < 72 ? 1 : 0; c.classList.toggle('gone', h >= 72); const d = Math.floor(h / 24); o.textContent = h >= 72 ? 'Three days. The next time one of you opens the app, it’s gone.' : h ? `${d ? `${d} day${d > 1 ? 's' : ''}` : ''}${d && h % 24 ? ', ' : ''}${h % 24 ? `${h % 24} hour${h % 24 > 1 ? 's' : ''}` : ''}` : 'Just now'; }; r.addEventListener('input', show); show(); }
}
/* the docs: the lesson you're in is marked */
const pl = $('.plan');
if (pl) { const links = $$('a', pl), secs = links.map(a => $(a.hash)), tick = () => { let i = secs.filter(p => p.getBoundingClientRect().top < innerHeight * .4).length; if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) i = secs.length; links.forEach((a, k) => k === i - 1 ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }; addEventListener('scroll', tick, { passive: true }); tick(); }
