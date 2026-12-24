// Widgets on a web page: his three panels with his rules, on a wallpaper that follows the time and the weather.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), two = n => String(n).padStart(2, '0');
/* WeatherAPI's own list, https://www.weatherapi.com/docs/weather_conditions.json; day | night where they differ */
export const KINDS = 'Sunny|Clear,Partly cloudy,Cloudy,Overcast,Haze,Dust haze,Blowing dust,Dust storm,Sandstorm,Severe sandstorm,Mist,Smoke,Smoky haze,Smog,Severe smog,Saharan dust,Dust,Patchy rain possible,Patchy snow possible,Patchy sleet possible,Patchy freezing drizzle possible,Thundery outbreaks possible,Blowing snow,Blizzard,Fog,Freezing fog,Patchy light drizzle,Light drizzle,Freezing drizzle,Heavy freezing drizzle,Patchy light rain,Light rain,Moderate rain at times,Moderate rain,Heavy rain at times,Heavy rain,Light freezing rain,Moderate or heavy freezing rain,Light sleet,Moderate or heavy sleet,Patchy light snow,Light snow,Patchy moderate snow,Moderate snow,Patchy heavy snow,Heavy snow,Ice pellets,Light rain shower,Moderate or heavy rain shower,Torrential rain shower,Light sleet showers,Moderate or heavy sleet showers,Light snow showers,Moderate or heavy snow showers,Light showers of ice pellets,Moderate or heavy showers of ice pellets,Patchy light rain with thunder,Moderate or heavy rain with thunder,Patchy light snow with thunder,Moderate or heavy snow with thunder'.split(',');
/** getIconForCondition(): the text has to match a case exactly. MixWidget has no case for "sunny". */
const CASES = { sunny: ['clear', 'sunny'], cloudy: ['cloudy', 'partly cloudy'], rainy: ['rain', 'rainy', 'moderate rain', 'patchy rain nearby', 'patchy rain possible'], snow: ['snow', 'snowy', 'patchy snow nearby', 'patchy snow possible'], foggy: ['fog', 'foggy', 'mist', 'freezing fog'], thunderstorm: ['thunderstorm', 'moderate or heavy rain with thunder'], dusty: ['dusty', 'dust storm'] };
export const icon = (text, mix) => { const t = text.toLowerCase(); if (mix && t === 'sunny') return null; return Object.keys(CASES).find(k => CASES[k].includes(t)) || null; };
/** What the wallpaper does. */
export const sky = t => /thunder/i.test(t) ? 'storm' : /snow|sleet|ice|blizzard/i.test(t) ? 'snow' : /rain|drizzle/i.test(t) ? 'rain' : /dust|sand/i.test(t) ? 'dust' : /fog|mist|haze|smo[gk]/i.test(t) ? 'fog' : /overcast|^cloudy/i.test(t) ? 'cloud' : /partly/i.test(t) ? 'part' : 'clear';

const root = $('.wg');
if (root) {
  const now = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; }; let hour = now(), auto = true, kind = 'Partly cloudy', shown = { w: 'cloudy', m: 'cloudy' };

  /* ---- the wallpaper ---- */
  const cv = $('.wg-wall'), c = cv.getContext('2d'), back = document.createElement('canvas'), b = back.getContext('2d'); let W, H, bits = [], raf = 0, last = 0, bolt = 0;
  const mix = (a, z, t) => a.map((v, i) => Math.round(v + (z[i] - v) * t)), rgb = (v, a = 1) => `rgba(${v.join()},${a})`;
  // top, middle, horizon, near hill, for a few hours of the day
  const DAY = [[0, [9, 12, 44], [30, 27, 92], [70, 48, 128], [10, 10, 38]], [5, [22, 24, 80], [92, 56, 140], [222, 112, 130], [20, 16, 56]], [7, [66, 108, 190], [240, 150, 140], [255, 206, 140], [44, 34, 92]], [10, [36, 118, 214], [92, 176, 236], [196, 232, 246], [18, 72, 104]], [16, [40, 116, 206], [104, 176, 230], [226, 226, 214], [22, 66, 96]], [18.5, [66, 52, 146], [232, 96, 122], [255, 176, 92], [46, 22, 78]], [20.5, [16, 17, 66], [74, 44, 124], [168, 72, 128], [18, 12, 48]], [24, [9, 12, 44], [30, 27, 92], [70, 48, 128], [10, 10, 38]]];
  const tone = h => { let i = 1; while (DAY[i][0] < h) i++; const a = DAY[i - 1], z = DAY[i], t = (h - a[0]) / (z[0] - a[0]); return [1, 2, 3, 4].map(k => mix(a[k], z[k], t)); };
  const ridge = (x, n) => Math.sin(x * 1.3 + n * 2.1) * .5 + Math.sin(x * 2.9 + n * 4.7) * .24 + Math.sin(x * .55 + n) * .5;
  function paint() {
    const s = sky(kind), gloom = { storm: .62, rain: .42, cloud: .34, snow: .24, fog: .3, dust: .1 }[s] || 0, grey = s === 'dust' ? [190, 140, 84] : [92, 100, 122], [t, m, h, n] = tone(hour).map((v, i) => mix(v, i === 3 ? [16, 18, 34] : grey, i === 3 ? gloom * .6 : gloom)), night = hour < 6 || hour > 19.5;
    const g = b.createLinearGradient(0, 0, 0, H * .78); g.addColorStop(0, rgb(t)); g.addColorStop(.6, rgb(m)); g.addColorStop(1, rgb(h)); b.fillStyle = g; b.fillRect(0, 0, W, H);
    if (night && gloom < .3) { b.fillStyle = '#fff'; for (let i = 0; i < 130; i++) { const r = Math.abs(Math.sin(i * 78.2) * 43758.5) % 1, q = Math.abs(Math.sin(i * 12.9) * 24634.6) % 1; b.globalAlpha = .25 + r * .6; b.beginPath(); b.arc(r * W, q * H * .55, .6 + (r * 7 % 1) * 1.1, 0, 7); b.fill(); } b.globalAlpha = 1; }
    const p = night ? ((hour + 24 - 19.5) % 24) / 10.5 : (hour - 6) / 13.5, sx = W * (.08 + .84 * p), sy = H * (.62 - .5 * Math.sin(Math.PI * clamp(p, 0, 1))), R = Math.min(W, H) * (night ? .035 : .055);
    if (gloom < .5) { const a = 1 - gloom * 1.7, o = b.createRadialGradient(sx, sy, R * .5, sx, sy, R * 7); o.addColorStop(0, night ? `rgba(220,225,255,${.34 * a})` : `rgba(255,236,180,${.62 * a})`); o.addColorStop(1, 'rgba(255,220,160,0)'); b.fillStyle = o; b.fillRect(0, 0, W, H); b.globalAlpha = Math.max(.1, a); b.fillStyle = night ? '#eef0ff' : '#fff3c9'; b.beginPath(); b.arc(sx, sy, R, 0, 7); b.fill(); b.globalAlpha = 1; }
    if (s !== 'clear' && s !== 'dust' && s !== 'fog') for (let i = 0; i < (s === 'part' ? 4 : 9); i++) { const x = (i * .618 % 1) * W, y = H * (.1 + (i * .37 % 1) * .24), k = Math.min(W, 1100) * .1 * (1 + i % 3 * .4); b.fillStyle = rgb(mix(h, s === 'part' ? [255, 255, 255] : [60, 66, 88], .55), s === 'part' ? .5 : .42); b.beginPath(); for (const [u, v, r] of [[0, 0, 1], [.9, -.35, 1.2], [1.9, 0, 1], [1, .25, 1.3]]) { b.moveTo(x + (u + r) * k, y + v * k); b.ellipse(x + u * k, y + v * k, r * k, r * k * .5, 0, 0, 2 * Math.PI); } b.fill(); }
    for (let i = 0; i < 6; i++) { const z = i / 5, base = H * (.55 + z * .31), a = H * (.12 - z * .035); b.fillStyle = rgb(mix(mix(h, m, .35), n, .18 + z * .82)); b.beginPath(); b.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) b.lineTo(x, base - ridge(x / Math.max(W, 700) * (3.2 + i), i * 1.7) * a); b.lineTo(W, H); b.fill(); if (s === 'snow') { b.fillStyle = `rgba(240,244,255,${.12 + z * .1})`; b.fill(); } }
    const N = { rain: 260, storm: 340, snow: 190, dust: 120 }[s] || 0; if (bits.kind !== s || bits.length !== N) { bits = Array.from({ length: N }, () => ({ x: Math.random(), y: Math.random(), z: .4 + Math.random() * .6 })); bits.kind = s; } draw(16); wake();
  }
  function draw(ms) {
    c.drawImage(back, 0, 0, W, H); const s = bits.kind, t = performance.now() / 1000;
    if (s === 'fog') for (let i = 0; i < 5; i++) { const y = H * (.32 + i * .14), g = c.createLinearGradient(0, y - 90, 0, y + 90); g.addColorStop(0, 'rgba(225,230,240,0)'); g.addColorStop(.5, `rgba(225,230,240,${.3 + .08 * Math.sin(t * .4 + i)})`); g.addColorStop(1, 'rgba(225,230,240,0)'); c.fillStyle = g; c.fillRect(0, y - 90, W, 180); }
    if (s === 'dust') { c.fillStyle = 'rgba(196,146,88,.28)'; c.fillRect(0, 0, W, H); }
    c.strokeStyle = 'rgba(215,232,255,.5)'; c.fillStyle = s === 'dust' ? 'rgba(236,200,150,.65)' : 'rgba(255,255,255,.88)'; c.lineWidth = 1.3; if (s === 'rain' || s === 'storm') c.beginPath();
    for (const p of bits) { const x = p.x * W, y = p.y * H; if (s === 'snow') { p.y += ms * .00008 * p.z; p.x += Math.sin(t + p.z * 20) * .0004; c.beginPath(); c.arc(x, y, 1 + p.z * 2.4, 0, 7); c.fill(); } else if (s === 'dust') { p.x += ms * .0003 * p.z; p.y += Math.sin(t * 2 + p.z * 30) * .0006; c.fillRect(x, y, 3 * p.z + 1, 1.5); } else { p.y += ms * .0013 * p.z; p.x -= ms * .00012 * p.z; c.moveTo(x, y); c.lineTo(x - 3 * p.z, y + 22 * p.z); } if (p.y > 1.02) { p.y = -.04; p.x = Math.random() * 1.1; } if (p.x > 1.02) p.x = -.02; if (p.x < -.1) p.x = 1.05; } if (s === 'rain' || s === 'storm') c.stroke();
    if (s === 'storm' && !still) { bolt -= ms; if (bolt < -9000) bolt = 700; if (bolt > 0) { c.fillStyle = `rgba(210,220,255,${.22 * bolt / 700})`; c.fillRect(0, 0, W, H); } }   // one slow glow every nine seconds, never a flicker
  }
  const wake = () => { if (!raf && !still && (bits.length || bits.kind === 'fog') && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } }, tick = n => { const ms = last ? Math.min(60, n - last) : 16; last = n; draw(ms); raf = (bits.length || bits.kind === 'fog') && !document.hidden ? requestAnimationFrame(tick) : 0; };
  const size = () => { const d = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight; for (const k of [cv, back]) { k.width = W * d; k.height = H * d; k.getContext('2d').setTransform(d, 0, 0, d, 0, 0); } paint(); };
  addEventListener('resize', () => { if (innerWidth !== W || Math.abs(innerHeight - H) > 120) size(); }); document.addEventListener('visibilitychange', wake);

  /* ---- the panels ---- */
  const clock = () => { const d = new Date(), t = [d.getHours(), d.getMinutes(), d.getSeconds()].map(two).join(':'); $$('[data-time]').forEach(e => { e.textContent = t; }); $$('[data-date]').forEach(e => { e.textContent = `${two(d.getDate())}-${two(d.getMonth() + 1)}-${d.getFullYear()}`; }); if (auto && Math.abs(now() - hour) > .2) { hour = now(); paint(); slide(); } setTimeout(clock, 1000 - Date.now() % 1000 + 5); };
  const NUM = { clear: [31.2, 9.7, 'NW', 1008, 41], part: [27.4, 11.2, 'W', 1010, 52], cloud: [23.6, 9.7, 'E', 1012, 62], rain: [22.1, 18.4, 'SW', 1003, 93], storm: [21.3, 34.6, 'S', 998, 95], snow: [-2.4, 14, 'N', 1019, 88], fog: [12.8, 4.3, 'NE', 1016, 97], dust: [36.9, 41, 'W', 1001, 17] };
  // setIcon() only runs when there is a picture, so the one from before stays on the label
  const weather = text => { kind = text; const [t, w, d, p, u] = NUM[sky(text)], dot = v => Number.isInteger(v) ? v + '.0' : String(v), a = icon(text), m = icon(text, true); if (a) shown.w = a; if (m) shown.m = m; for (const k of 'wm') for (const e of $$(`[data-${k}i]`)) e.src = new URL(`../../assets/img/widgets/${shown[k]}.png`, import.meta.url); $$('[data-mt]').forEach(e => { e.textContent = `${text}, ${dot(t)}°C`; }); [text, `Temperature: ${dot(t)}°C`, `Wind Speed: ${dot(w)} km/h`, `Wind Direction: ${d}`, `Pressure: ${dot(p)} hPa`, `Humidity: ${dot(u)} %`].forEach((v, i) => { $$(`[data-w${i}]`).forEach(e => { e.textContent = v; }); }); return [a, m]; };

  /* ---- Edit, drag, Save: and it's still there tomorrow ---- */
  let pos = {}; try { pos = JSON.parse(localStorage.getItem('widgets-pos')) || {}; } catch {}
  for (const w of $$('.w[data-id]')) {
    const id = w.dataset.id, bt = $('.edit', w); let [x, y] = pos[id] || [0, 0], on = false, d = null; const put = () => { w.style.translate = `${x}px ${y}px`; }, keep = () => { const r = w.getBoundingClientRect(), h = w.parentElement.getBoundingClientRect(); x += clamp(r.left, 60 - r.width, innerWidth - 60) - r.left; y += clamp(r.top, h.top - 20, h.bottom - 60) - r.top; }; put(); keep(); put();
    bt.addEventListener('click', () => { on = !on; w.classList.toggle('editing', on); bt.textContent = on ? 'Save' : 'Edit'; bt.setAttribute('aria-label', on ? 'Save the position' : 'Edit: unlock this widget to move it'); if (!on) { pos[id] = [Math.round(x), Math.round(y)]; try { localStorage.setItem('widgets-pos', JSON.stringify(pos)); } catch {} } });
    w.addEventListener('pointerdown', e => { if (!on || e.target === bt) return; e.preventDefault(); w.setPointerCapture(e.pointerId); d = [e.clientX - x, e.clientY - y]; }); w.addEventListener('pointermove', e => { if (d) { x = e.clientX - d[0]; y = e.clientY - d[1]; put(); } }); for (const t of ['pointerup', 'pointercancel']) w.addEventListener(t, () => { if (d) { d = null; keep(); put(); } });
    w.addEventListener('keydown', e => { const k = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key]; if (on && k) { e.preventDefault(); x += k[0]; y += k[1]; keep(); put(); } });
  }

  /* ---- sixty kinds of weather ---- */
  { const list = $('.kinds'), say = $('[data-kind]'), NAME = { sunny: 'the sun', cloudy: 'the cloud', rainy: 'the rain', snow: 'the snowflake', foggy: 'the fog', thunderstorm: 'the storm', dusty: 'the dust' }; list.innerHTML = KINDS.map((k, i) => { const [a, z] = k.split('|'), p = icon(a); return `<li><button type="button" data-k="${i}">${p ? `<img src="../../assets/img/widgets/${p}.png" alt="" width="26" height="26">` : '<i></i>'}${a}${z ? ` / ${z}` : ''}</button></li>`; }).join('');
    list.addEventListener('click', e => { const q = e.target.closest('button'); if (!q) return; const [a, z] = KINDS[q.dataset.k].split('|'), t = z && (hour < 6 || hour > 19.5) ? z : a, was = { ...shown }, [w, m] = weather(t); $$('button', list).forEach(o => o.setAttribute('aria-pressed', o === q)); paint(); say.textContent = w && m ? `${t}. That one has a picture.` : w ? `${t}. The Weather Widget shows the sun. MixWidget only knows “Clear”, so it keeps ${NAME[was.m]}.` : `${t}. No picture. The last one stays: ${NAME[was.w]}.`; });
    $('[data-n]').textContent = KINDS.filter(k => icon(k.split('|')[0])).length; }
  const sun = $('[data-sun]'), slide = () => { sun.value = hour * 4; $('[data-hour]').textContent = `${two(Math.floor(hour))}:${two(Math.floor(hour % 1 * 60))}`; }; sun.addEventListener('input', () => { auto = false; hour = Math.min(23.99, sun.value / 4); slide(); paint(); }); $('[data-now]').addEventListener('click', () => { auto = true; hour = now(); slide(); paint(); });

  /* ---- nearly nothing: a window you can click through, until it is one part in 255 black ---- */
  { const box = $('.thru'), r = $('[data-alpha]'), out = $('[data-hit]'), clk = $('.thru .ghost'); let n = 0; const set = () => { const a = +r.value; clk.style.background = `rgba(0,0,0,${a / 255})`; clk.classList.toggle('solid', a > 0); $('[data-al]').textContent = `new Color(0, 0, 0, ${a})`; out.textContent = a ? a === 1 ? 'You can’t see the difference. But now it can be caught.' : 'Now you can see it, too.' : 'Completely see-through. Click the folder.'; };
    r.addEventListener('input', set); set(); $('.folder').addEventListener('click', () => { n++; out.textContent = `Folder opened${n > 1 ? ` ${n} times` : ''}. The click went straight through the clock.`; }); clk.addEventListener('click', () => { out.textContent = 'The clock took that click. The folder never heard about it.'; }); }

  /* ---- weather.properties ---- */
  { const k = $('[data-key]'), t = $('[data-city]'), f = $('[data-file]'), u = $('[data-url]'), n = $('[data-tip]'), draw = () => { const key = k.value.trim() || 'YOUR_FREE_WEATHERAPI_KEY', raw = t.value.trim() || 'London', city = encodeURIComponent(raw); f.textContent = `apiKey=${key}\ncity=${city}`; u.textContent = `http://api.weatherapi.com/v1/current.json?key=${key.length > 10 ? key.slice(0, 6) + '…' : key}&q=${city}`; n.textContent = raw === city ? 'Save this as weather.properties, next to the program.' : `Save this as weather.properties, next to the program. “${raw}” had to be rewritten: the widget sends it exactly as it stands, and an address can’t have spaces or accents in it.`; }; for (const i of [k, t]) i.addEventListener('input', draw); draw();
    $('[data-copy]').addEventListener('click', async e => { try { await navigator.clipboard.writeText(f.textContent); e.target.textContent = 'Copied'; } catch { getSelection().selectAllChildren(f); } setTimeout(() => { e.target.textContent = 'Copy'; }, 1600); }); }

  weather(kind); size(); slide(); clock();
}

/* ---- the docs: the outlook marks the chapter you're in ---- */
const out = $('.wd-out');
if (out) {
  const links = $$('a', out), parts = links.map(a => $(a.hash));
  const tick = () => { let n = parts.filter(p => p.getBoundingClientRect().top < innerHeight * .45).length; if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) n = parts.length; links.forEach((a, i) => { if (i === Math.max(0, n - 1)) { if (!a.hasAttribute('aria-current')) { a.setAttribute('aria-current', 'true'); out.scrollTo({ left: a.offsetLeft - out.clientWidth / 2 + a.clientWidth / 2, behavior: still ? 'auto' : 'smooth' }); } } else a.removeAttribute('aria-current'); }); };
  addEventListener('scroll', tick, { passive: true }); tick();
}
