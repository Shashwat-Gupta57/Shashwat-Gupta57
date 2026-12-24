// Immerse's page in small: a working switcher over the sea of immerse.talken.in.
import { sea } from './sea.js?v=dev';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const body = document.body, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const el = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });

/* ---- six demo pages, all drawn in code ---- */
const svg = body => `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" font-family="Figtree, sans-serif" font-weight="700">${body}</svg>`;
const heading = (t, fill) => `<text x="24" y="42" font-size="19" letter-spacing="-.5" fill="${fill}">${t}</text>`;
const PAGES = {
  trip: { name: 'Weekend at the coast', dot: '#f4805f', art: svg(`<rect width="320" height="200" fill="#ffd3a8"/><circle cx="214" cy="104" r="40" fill="#fff1cf"/><path d="M0 112H320V200H0Z" fill="#1d7f82"/><path d="M0 134Q40 126 80 134T160 134T240 134T320 134V200H0Z" fill="#12636b"/><path d="M0 160Q40 150 80 160T160 160T240 160T320 160V200H0Z" fill="#0b4650"/><path d="M150 40V122H96Q128 92 150 40Z" fill="#fff"/><path d="M156 56Q184 88 190 122H156Z" fill="#f4805f"/><path d="M84 128H204Q196 146 178 146H108Q92 146 84 128Z" fill="#06282c"/>${heading('The coast', '#06282c')}`) },
  budget: { name: 'Monthly budget', dot: '#7657f0', art: svg(`<rect width="320" height="200" fill="#fff"/>${heading('Monthly budget', '#15131f')}${[62, 40, 88, 57, 34, 104, 72].map((h, i) => `<rect x="${24 + i * 39.5}" y="${178 - h}" width="31" height="${h}" rx="6" fill="${i === 5 ? '#7657f0' : '#dcd6fa'}"/>`).join('')}`) },
  music: { name: 'Night drive playlist', dot: '#e0447c', art: svg(`<rect width="320" height="200" fill="#3a1038"/><g fill="none" stroke="#f3a7c4">${[86, 74, 62, 50, 38].map((r, i) => `<circle cx="248" cy="122" r="${r}" stroke-opacity="${.22 + i * .12}"/>`).join('')}</g><circle cx="248" cy="122" r="27" fill="#e0447c"/><circle cx="248" cy="122" r="5" fill="#3a1038"/>${heading('Night drive', '#ffe9f1')}<g fill="#ffe9f1">${[120, 88, 104, 70].map((w, i) => `<rect x="24" y="${80 + i * 25}" width="${w}" height="7" rx="3.5" opacity="${i ? .4 : 1}"/>`).join('')}</g>`) },
  recipe: { name: 'Lemon pasta for two', dot: '#efb810', art: svg(`<rect width="320" height="200" fill="#ffe27a"/><g transform="translate(232 128) rotate(14)"><circle r="76" fill="#f4b90b"/><circle r="68" fill="#fff6cf"/>${[...Array(9)].map((_, i) => `<path d="M0-8L15-54Q0-66-15-54Z" fill="#ffd12e" transform="rotate(${i * 40})"/>`).join('')}</g>${heading('Lemon pasta', '#3f2f00')}<g fill="#3f2f00" opacity=".45"><rect x="24" y="62" width="96" height="6" rx="3"/><rect x="24" y="76" width="74" height="6" rx="3"/></g>`) },
  plants: { name: 'Balcony plant guide', dot: '#2c7a4b', art: svg(`<rect width="320" height="200" fill="#dcefdf"/><g transform="translate(236 200)">${[-62, -38, -14, 12, 38, 64].map((r, i) => `<path d="M0 0C-34-50-26-112 0-${150 - Math.abs(r) * .5}C26-112 34-50 0 0Z" fill="${['#2c7a4b', '#3f9560', '#1f5c39'][i % 3]}" transform="rotate(${r})"/>`).join('')}</g>${heading('Balcony plants', '#143a25')}<g fill="#143a25" opacity=".4"><rect x="24" y="62" width="88" height="6" rx="3"/><rect x="24" y="76" width="104" height="6" rx="3"/></g>`) },
  notes: { name: 'Biology notes: cells', dot: '#3c8fd6', art: svg(`<rect width="320" height="200" fill="#e4f1fc"/><path d="M168 118C160 72 206 52 250 62S318 104 300 146 232 196 200 180 172 146 168 118Z" fill="#a9d3f5" stroke="#3c8fd6" stroke-width="3"/><circle cx="232" cy="122" r="27" fill="#3c8fd6"/><circle cx="239" cy="115" r="9" fill="#e4f1fc"/><g fill="#f0719a"><rect x="184" y="98" width="25" height="12" rx="6" transform="rotate(-30 196 104)"/><rect x="262" y="146" width="25" height="12" rx="6" transform="rotate(20 274 152)"/><rect x="258" y="86" width="21" height="11" rx="5.5" transform="rotate(48 268 91)"/></g>${heading('Cells, in one page', '#123a5c')}<g fill="#123a5c" opacity=".35"><rect x="24" y="62" width="110" height="6" rx="3"/><rect x="24" y="76" width="84" height="6" rx="3"/><rect x="24" y="90" width="98" height="6" rx="3"/></g>`) },
};
const cardInner = id => `<span class="name"><i style="background:${PAGES[id].dot}"></i><span>${PAGES[id].name}</span></span><span class="thumb">${PAGES[id].art}</span>`;

/* ---- the switcher ---- */
const panel = $('#panel'), altKey = $('#altKey'), qKey = $('#qKey'), hero = $('.im-hero');
let order = ['plants', 'trip', 'budget', 'music', 'recipe', 'notes'], sel = 0, open = false, timer, altHeld = false, inHero = true;
const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
const showPage = () => { $('#page').innerHTML = PAGES[order[0]].art; };
const frame = () => $$('.card', panel).forEach((c, i) => c.classList.toggle('sel', i === sel));
function openPanel() {
  panel.replaceChildren(...order.map((id, i) => {
    const b = el('button', 'card', cardInner(id));
    b.type = 'button'; b.onclick = () => { sel = i; frame(); later(commit, 260); };
    return b;
  }));
  open = true; sel = 1; frame();
  panel.classList.add('open'); panel.inert = false; altKey.classList.add('down');
}
function tap() {
  qKey.classList.add('down'); setTimeout(() => qKey.classList.remove('down'), 130);
  if (!open) return openPanel();
  sel = (sel + 1) % order.length; frame();
}
function commit() { // the page you pick becomes the most recent one, like in the extension
  if (!open) return;
  open = false; order.unshift(...order.splice(sel, 1)); showPage();
  panel.classList.remove('open'); panel.inert = true; altKey.classList.remove('down');
  if (!calm) later(() => autoplay(), 2400);
}
function autoplay(taps = 2 + Math.floor(Math.random() * 3)) { // shows itself off until someone takes over
  if (!inHero || document.hidden) return later(() => autoplay(), 1000);
  if (!taps) return commit();
  tap(); later(() => autoplay(taps - 1), taps === 1 ? 1100 : 750);
}
showPage(); openPanel();
if (!calm) later(() => autoplay(2), 2200);
qKey.onclick = () => { tap(); later(commit, 1500); };
addEventListener('keydown', e => {
  if (!inHero) return;
  if (e.key === 'Alt') { altHeld = true; e.preventDefault(); }
  if (e.altKey && e.code === 'KeyQ') { e.preventDefault(); clearTimeout(timer); tap(); }
});
addEventListener('keyup', e => { if (e.key === 'Alt' && altHeld) { altHeld = false; if (inHero) { e.preventDefault(); commit(); } } });
addEventListener('blur', () => { altHeld = false; });

/* ---- sleep ---- */
const MOON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 9.5A5.5 5.5 0 0 1 6.5 3a5.5 5.5 0 1 0 6.5 6.5z"/></svg>';
$('#sleepers').append(...['recipe', 'music', 'notes'].map((id, i) => {
  const c = el('div', 'card sleeper', cardInner(id)), b = el('button', 'nap');
  const set = asleep => {
    c.classList.toggle('asleep', asleep); b.innerHTML = MOON + (asleep ? 'Wake up' : 'Sleep');
    b.setAttribute('aria-label', `${asleep ? 'Wake up' : 'Put to sleep'}: ${PAGES[id].name}`);
  };
  b.type = 'button'; b.onclick = () => set(!c.classList.contains('asleep'));
  set(i === 1); $('.thumb', c).append(b);
  return c;
}));

/* ---- the frame's colour, which is also the lamp in the water ---- */
const PRESETS = ['#8ab4f8', '#7c9cff', '#a78bfa', '#c084fc', '#f472b6', '#fb7185', '#f97316', '#fbbf24', '#a3e635', '#34d399', '#2dd4bf', '#22d3ee', '#38bdf8', '#f5d0a9', '#e2e8f0'];
const NAMES = ['Sky', 'Periwinkle', 'Violet', 'Orchid', 'Pink', 'Coral', 'Orange', 'Amber', 'Lime', 'Green', 'Teal', 'Cyan', 'Azure', 'Sand', 'Silver'];
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
let tint = rgb('#fbbf24'), shown = [...tint];
const swatches = PRESETS.map((c, i) => {
  const b = el('button', 'im-swatch');
  b.type = 'button'; b.style.setProperty('--c', c); b.style.setProperty('--i', i);
  b.setAttribute('aria-label', NAMES[i]); b.setAttribute('aria-pressed', c === '#fbbf24');
  b.onclick = () => { tint = rgb(c); body.style.setProperty('--tint', c); swatches.forEach(x => x.setAttribute('aria-pressed', x === b)); repaint(); };
  return b;
});
$('#swatches').append(...swatches);

/* ---- the water rises with the end of the first section, and gets deeper from there ---- */
const deep = $('#sleep'), cam = { rise: 1, depth: 0 };
const repaint = sea($('#sea'), calm, () => {
  shown = shown.map((v, i) => calm ? tint[i] : v + (tint[i] - v) * .06);
  const on = $('.im-swatch[aria-pressed=true]').getBoundingClientRect(), near = on.top < innerHeight && on.bottom > 0;
  return { hole: [0, 0, 0, 0], radius: 0, under: true, rise: cam.rise, depth: cam.depth, scroll: scrollY / innerHeight, glow: 1,
    lamp: near ? [on.left + on.width / 2, on.top + on.height / 2] : [innerWidth / 2, innerHeight * .6], tint: shown, halo: shown };
});
function onScroll() {
  const top = deep.getBoundingClientRect().top, line = top / innerHeight;
  inHero = top > innerHeight * .4;
  cam.rise = clamp((line + .07) / 1.14); // the shader draws its waterline at rise * 1.14 - .07
  cam.depth = clamp(-top / (document.documentElement.scrollHeight - innerHeight - (top + scrollY)));
  body.classList.toggle('under', top < 70);
  if (calm) repaint();
}
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);
onScroll(); repaint();
