// Dyna's page in small: one island that goes through the day, over the sky of dyna.talken.in.
import * as sky from './sky.js?v=dev';
import * as wake from './wake.js?v=dev';

const $ = (s, from = document) => from.querySelector(s), $$ = (s, from = document) => [...from.querySelectorAll(s)];
const isle = $('#isle'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mmss = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
const text = (s, value) => $$(s).forEach(e => { if (e.textContent !== value) e.textContent = value; });

/* ---- the island: it takes the size of whatever it shows ---- */
const views = Object.fromEntries($$('.v', isle).map(v => [v.dataset.v, v]));
const scenes = $$('.dy-scene');
let scene = null, view = null, own = null; // own: what the visitor made of this scene's island
function show(name) {
  if (name === view) return;
  view = name;
  for (const v in views) { views[v].classList.toggle('on', v === name); views[v].inert = v !== name; }
  measure();
}
function measure() {
  isle.style.width = views[view].offsetWidth + 'px'; isle.style.height = views[view].offsetHeight + 'px';
}

/* ---- music and calls ---- */
const songs = [['Slow Light', 'Harbour Lines', 240, '#7aa2ff', '#ff9a8b', '#5b3df5'], ['Paper Lanterns', 'June Okoro', 198, '#ffb35c', '#ffd36e', '#e8486a'], ['Northbound', 'The Quiet Mile', 274, '#5fe0c0', '#8ef0c8', '#14539a']];
const song = { n: 0, at: 72, paused: still, loop: false }, seek = $('[data-do=seek]');
function tune(n) {
  song.n = (n + songs.length) % songs.length;
  const [title, artist, , tint, c1, c2] = songs[song.n];
  text('[data-song]', title); text('[data-artist]', artist);
  for (const [k, v] of [['--tint', tint], ['--c1', c1], ['--c2', c2]]) isle.style.setProperty(k, v);
}
function playing(yes) {
  song.paused = !yes; isle.classList.toggle('paused', !yes);
  $('[data-do=toggle]').setAttribute('aria-label', yes ? 'Pause' : 'Play');
}
let talk = 0, ending = 0;
function tick(dt, now) {
  const length = songs[song.n][2];
  if (!song.paused) song.at += dt;
  if (song.at >= length) { song.at = 0; if (!song.loop) tune(song.n + 1); }
  text('[data-passed]', mmss(song.at)); text('[data-left]', '-' + mmss(length - song.at));
  seek.value = song.at / length * 1000; seek.style.setProperty('--at', `${song.at / length * 100}%`);
  if (talk) text('[data-talk]', mmss((now - talk) / 1000));
}
const press = b => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
const slid = i => { const p = i.closest('.level'); p.style.setProperty('--at', `${i.value}%`); $('output', p).value = i.value; };
const acts = {
  loop: b => { press(b); song.loop = !song.loop; },
  prev: () => { if (song.at < 4) tune(song.n - 1); song.at = 0; },
  next: () => { tune(song.n + 1); song.at = 0; },
  toggle: () => playing(song.paused),
  accept: () => { clearTimeout(ending); talk = performance.now(); own = 'talk'; },
  decline: () => {
    text('[data-ended]', talk ? `Call ended, ${mmss((performance.now() - talk) / 1000)}` : 'Call declined');
    talk = 0; own = 'ended'; ending = setTimeout(() => { if (own === 'ended') own = null; }, 2600);
  },
  mode: b => $$('.modes button', isle).forEach(m => m.setAttribute('aria-pressed', m === b)),
  press,
};
isle.addEventListener('click', e => {
  const b = e.target.closest('button[data-do]');
  if (!b) return;
  const had = b === document.activeElement;
  acts[b.dataset.do](b);
  if (own) show(own);
  if (had && views[view] !== b.closest('.v')) setTimeout(() => $('button', views[view])?.focus({ preventScroll: true }), 60);
});
isle.addEventListener('input', e => {
  const i = e.target;
  if (i === seek) song.at = i.value / 1000 * songs[song.n][2]; else slid(i);
});
$$('.level input', isle).forEach(slid);
tune(0); playing(!still);

/* ---- accent colours, as in the app's settings ---- */
$('#accents').append(...[['Green', '#30d158'], ['Blue', '#0a84ff'], ['Purple', '#bf5af2'], ['Pink', '#ff375f'], ['Orange', '#ff9f0a'], ['Red', '#ff453a'], ['Teal', '#40c8e0']].map(([name, c], i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.style.setProperty('--c', c); b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', !i);
  b.onclick = () => { isle.style.setProperty('--dy-accent', c); $$('#accents button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
  return b;
}));

/* ---- the day: which scene is under the middle of the screen, and the sky between two of them ---- */
const SKY = { hello: 'hello', music: 'music', call: 'call', panel: 'panel', stanex: 'wake', get: 'get' };
const mouse = { x: .5, y: .3, sx: .5, sy: .3 };
addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth; mouse.y = e.clientY / innerHeight; }, { passive: true });
$('#again').onclick = () => wake.play();
let last = 0, dark = null;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
  const H = innerHeight, boxes = scenes.map(s => s.getBoundingClientRect());
  const i = Math.max(0, boxes.findLastIndex(r => r.top <= H * .5)), box = boxes[i];
  if (scenes[i] !== scene) {
    scene = scenes[i]; own = null; talk = 0;
    text('[data-clock]', scene.dataset.at);
    if (scene.id === 'stanex' && !still) { wake.draw(0); wake.play(); }
  }
  // a scene's words are gone by the time the next island opens over them
  scenes.forEach((s, n) => { if (s.matches('#hello, .dy-two')) s.style.opacity = Math.min(1, Math.max(0, (boxes[n].bottom / H - .5) / .22)).toFixed(2); });
  show(own ?? scene.dataset.view);
  tick(dt, now);
  mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 5); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 5);
  const into = (H * .5 - box.top) / H, left = (box.bottom - H * .5) / H;
  let from = i, to = i, mix = 0;
  if (into < .5 && i) { from = i - 1; mix = .5 + into; } else if (left < .5 && scenes[i + 1]) { to = i + 1; mix = .5 - left; }
  const night = sky.draw(SKY[scenes[from].id], SKY[scenes[to].id], mix, still ? 0 : dt, scrollY, { x: mouse.sx, y: mouse.sy }, song.paused ? .2 : .5);
  if (night !== dark) { dark = night; document.body.classList.toggle('night', dark); }
  if (!still) requestAnimationFrame(frame);
}
const redraw = () => { sky.size(); measure(); if (still) requestAnimationFrame(frame); };
sky.size(); show('status');
addEventListener('resize', redraw);
document.fonts.ready.then(redraw);
if (still) { // nothing moves by itself: draw again only when something was done
  addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true });
  isle.addEventListener('click', () => requestAnimationFrame(frame));
}
requestAnimationFrame(frame);
