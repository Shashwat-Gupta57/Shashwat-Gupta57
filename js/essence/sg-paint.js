// SG Paint's toolbar on a web page: the page itself is the picture. The rules for colours and shapes are the app's.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const paper = $('#paper'), still = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
/** mainFrame.floodFill, one pixel per call: a pile of points, the last one in is the first one out. same(x, y) says whether a pixel may still be filled. */
export function* walk(x, y, same) { const pile = [[x, y]]; while (pile.length) { const [px, py] = pile.pop(); if (!same(px, py)) continue; yield [px, py]; pile.push([px - 1, py], [px + 1, py], [px, py - 1], [px, py + 1]); } }

if (paper) {
  // headings become letters, so that each can be filled on its own
  for (const h of $$('[data-letters]')) { const t = h.textContent; h.setAttribute('aria-label', t); h.innerHTML = t.split(' ').map(w => `<span class="w" aria-hidden="true">${[...w].map(c => `<i data-f>${c}</i>`).join('')}</span>`).join(' '); }

  const bar = $('.pt-bar'), layer = $('.pt-layer'), c = layer.getContext('2d'), say = t => { $('[data-say]').textContent = t; }, swatches = $$('[data-c]', bar);
  let pri = swatches[0], sec = swatches[1], width = 3, tool = 'fill', W = 0, H = 0;
  const color = right => (right ? sec : pri).dataset.c;
  const look = () => {
    for (const s of swatches) s.className = s === pri ? 'p' : s === sec ? 's' : ''; $('.pt-two b').style.background = color(); $('.pt-two i').style.background = color(true); $('[data-live=pri]').style.fill = color(); $('[data-live=sec]').style.fill = color(true); $('.pt-plus input').value = color();
    for (const b of $$('[data-w]', bar)) b.setAttribute('aria-pressed', +b.dataset.w === width); for (const b of $$('[data-t]', bar)) b.setAttribute('aria-pressed', b.dataset.t === tool); paper.classList.toggle('touching', coarse && tool !== 'fill'); paper.classList.add('paints');
  };
  // one colour can't be on both buttons: that click does nothing, as in the app
  for (const s of swatches) { s.addEventListener('click', e => { if (s === pri || s === sec) return; if (e.shiftKey) sec = s; else pri = s; look(); }); s.addEventListener('contextmenu', e => { e.preventDefault(); if (s !== pri && s !== sec) { sec = s; look(); } }); }
  $('.pt-plus input').addEventListener('input', e => { pri.dataset.c = e.target.value; pri.style.background = e.target.value; look(); });
  bar.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.w) { width = +b.dataset.w; look(); } else if (b.dataset.t) { tool = b.dataset.t === tool && coarse ? 'fill' : b.dataset.t; look(); if (coarse && tool !== 'fill') say('Drag to draw. Choose Fill to scroll again.'); } else if (b.dataset.do) files[b.dataset.do](); });

  /* ---- the layer that holds what you draw, as tall as the page ---- */
  const fit = () => { const w = paper.clientWidth, h = paper.clientHeight; if (w === W && h === H) return; const old = W ? Object.assign(document.createElement('canvas'), { width: layer.width, height: layer.height }) : null; if (old) old.getContext('2d').drawImage(layer, 0, 0); layer.width = w; layer.height = Math.min(h, 16000); W = w; H = h; if (old) c.drawImage(old, 0, 0); c.lineCap = c.lineJoin = 'round'; };
  new ResizeObserver(fit).observe(paper); fit();

  /* ---- shapes, from the app: these three never grow to the left or upwards ---- */
  const shape = (g, t, x, y, x2, y2) => {
    const w = x2 - x, h = y2 - y, solid = t.endsWith('Filled'), k = t.replace('Filled', ''), m = Math.max(w, h); g.beginPath();
    if (k === 'line') { g.moveTo(x, y); g.lineTo(x2, y2); } else if (k === 'rectangle') g.rect(Math.min(x, x2), Math.min(y, y2), Math.abs(w), Math.abs(h)); else if (k === 'triangle') { g.moveTo(x + w / 2, y); g.lineTo(x, y2); g.lineTo(x2, y2); g.closePath(); }
    else if (k === 'square') { if (m > 0) g.rect(x, y, m, m); } else if (k === 'circle') { if (m > 0) g.ellipse(x + m / 2, y + m / 2, m / 2, m / 2, 0, 0, 7); } else if (w > 0 && h > 0) g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7);
    if (solid) g.fill(); else g.stroke();
  };
  /* ---- the bucket: first an area closed off by your own lines, otherwise whatever piece of the page is there ---- */
  function pour(e, col, right) {
    const r = paper.getBoundingClientRect(), x0 = Math.max(0, Math.round(-r.left)), y0 = Math.max(0, Math.round(-r.top)), w = Math.min(innerWidth, W - x0), h = Math.min(innerHeight, H - y0), px = Math.round(e.clientX - r.left - x0), py = Math.round(e.clientY - r.top - y0);
    if (drawn && w > 0 && h > 0 && px >= 0 && py >= 0 && px < w && py < h) {
      const im = c.getImageData(x0, y0, w, h), d = new Uint32Array(im.data.buffer), a = i => d[i] >>> 24 > 100, from = d[py * w + px], empty = !a(py * w + px), same = i => empty ? !a(i) : d[i] === from, hit = new Uint8Array(w * h), pile = [py * w + px]; let out = false, n = 0;
      while (pile.length && !out) { const i = pile.pop(); if (hit[i] || !same(i)) continue; hit[i] = 1; n++; const x = i % w, y = i / w | 0; if (!x || !y || x === w - 1 || y === h - 1) { out = empty; continue; } pile.push(i - 1, i + 1, i - w, i + w); }
      if (!out && n) { const t = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d'); t.fillStyle = col; t.fillRect(0, 0, 1, 1); const v = new Uint32Array(t.getImageData(0, 0, 1, 1).data.buffer)[0]; for (let i = 0; i < hit.length; i++) if (hit[i]) { d[i] = v; if (empty) for (const j of [i - 1, i + 1, i - w, i + w]) if (!hit[j] && d[j] >>> 24 < 255 && d[j] >>> 24 > 0) d[j] = v; } c.putImageData(im, x0, y0); return; }
    }
    const el = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest?.('[data-f]')).find(Boolean); if (el && paper.contains(el)) paint(el, col);
  }
  const paint = (el, col) => { if (el instanceof SVGElement) el.style.fill = col; else if (el.tagName === 'I') el.style.color = col; else { el.style.background = col; if (!el.matches('.pt-warn')) { const [r, g, b] = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)); el.style.color = (r * 299 + g * 587 + b * 114) / 1000 < 120 ? '#fff' : ''; } } };

  let drawn = false, d = null; const ghost = document.createElement('canvas'), at = e => { const r = paper.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  ghost.className = 'pt-layer'; ghost.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:5'; ghost.hidden = true; document.body.append(ghost); const gc = ghost.getContext('2d');
  paper.addEventListener('pointerdown', e => {
    if (e.button === 1 || e.target.closest('a, button, input, .pt-grid') || window.SGBuild?.running) return; const right = e.button === 2; if (coarse && tool === 'fill') return;   // a tap fills on click, so the page still scrolls
    if (e.pointerType === 'mouse') e.preventDefault(); if (tool === 'fill') { pour(e, color(right), right); return; }
    const [x, y] = at(e); d = { x, y, lx: x, ly: y, right, id: e.pointerId }; try { paper.setPointerCapture(e.pointerId); } catch {}
    if (tool !== 'pencil' && tool !== 'eraser') { ghost.width = innerWidth; ghost.height = innerHeight; ghost.hidden = false; }
  });
  paper.addEventListener('click', e => { if (coarse && tool === 'fill' && !e.target.closest('a, button, input, .pt-grid')) pour(e, color(), false); });
  paper.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return; const [x, y] = at(e);
    if (tool === 'pencil' || tool === 'eraser') { c.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over'; c.strokeStyle = color(d.right); c.lineWidth = tool === 'eraser' ? width * 6 : width; c.beginPath(); c.moveTo(d.lx, d.ly); c.lineTo(x, y); c.stroke(); c.globalCompositeOperation = 'source-over'; if (tool === 'pencil') drawn = true; else { const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-f]'); if (el && el.style.length && !el.matches('.pt-sec')) paint(el, '#ffffff'); } d.lx = x; d.ly = y; }
    else { const r = paper.getBoundingClientRect(); gc.clearRect(0, 0, ghost.width, ghost.height); gc.strokeStyle = gc.fillStyle = color(d.right); gc.lineWidth = 1; shape(gc, tool, d.x + r.left, d.y + r.top, e.clientX, e.clientY); d.lx = x; d.ly = y; d.moved = true; }
  });
  const lift = e => { if (!d || e.pointerId !== d.id) return; if (d.moved && e.type === 'pointerup') { c.strokeStyle = c.fillStyle = color(d.right); c.lineWidth = width; shape(c, tool, d.x, d.y, d.lx, d.ly); drawn = true; } ghost.hidden = true; d = null; }; paper.addEventListener('pointerup', lift); paper.addEventListener('pointercancel', lift);
  paper.addEventListener('contextmenu', e => { if (!e.target.closest('a')) e.preventDefault(); }); paper.addEventListener('dragstart', e => e.preventDefault());

  /* ---- Save As, New File, Open File, and the pale strip ---- */
  const show = $('.pt-show'), pick = $('.pt-pick');
  const files = {
    hide() { bar.hidden = true; show.hidden = false; show.focus({ preventScroll: true }); },
    new() { c.clearRect(0, 0, layer.width, layer.height); drawn = false; for (const el of $$('[data-f]', paper)) if (!el.closest('.pt-file')) { el.style.background = el.style.color = ''; el.style.fill = ''; } say('Everything is white again.'); },
    open() { pick.click(); },
    async save() {   // the picture at the top: the drawing with its colours and letters, and what you painted over it
      const svg = $('.pt-scene'), w = svg.clientWidth, h = svg.clientHeight, x = svg.cloneNode(true), font = await (await fetch(new URL('../../assets/fonts/titan-one.woff2', import.meta.url))).arrayBuffer(); let b = ''; for (const n of new Uint8Array(font)) b += String.fromCharCode(n);
      x.setAttribute('width', w); x.setAttribute('height', h); const st = document.createElementNS('http://www.w3.org/2000/svg', 'style'); st.textContent = `@font-face{font-family:T;src:url(data:font/woff2;base64,${btoa(b)})}.pt-title{font:400 250px T;${matchMedia('(max-aspect-ratio: 1)').matches ? 'transform-origin:720px 330px;transform:scale(.6)' : ''}}`; x.prepend(st);
      const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(x)); await im.decode(); if (!save.warm) { save.warm = true; await new Promise(r => setTimeout(r, 120)); }   // the embedded font needs a moment the first time
      const o = Object.assign(document.createElement('canvas'), { width: w * 2, height: h * 2 }), g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w * 2, h * 2); g.drawImage(im, 0, 0, w * 2, h * 2); g.drawImage(layer, 0, 0, w, h, 0, 0, w * 2, h * 2);
      const blob = await new Promise(r => o.toBlob(r, 'image/png')), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-painting.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say('Saved as my-painting.png');
    },
  }; const save = files.save;
  show.addEventListener('click', () => { bar.hidden = false; show.hidden = true; $('[data-do=hide]').focus({ preventScroll: true }); });
  pick.addEventListener('change', async () => { const f = pick.files[0]; pick.value = ''; if (!f) return; try { const b = await createImageBitmap(f), r = paper.getBoundingClientRect(), k = Math.min(1, innerWidth * .6 / b.width, innerHeight * .6 / b.height), w = b.width * k, h = b.height * k; c.drawImage(b, (W - w) / 2, -r.top + (innerHeight - 100 - h) / 2, w, h); drawn = true; } catch { say('That picture couldn’t be opened.'); } });
  // a start, so nobody has to guess what the white is for
  const t = $$('.pt-title [data-f]'), start = () => { ['#ff0000', '#ffc800'].forEach((x, i) => paint(t[i], x)); paint($$('.pt-scene path[data-f]')[1], '#ffff00'); }; start(); pri = swatches[2]; sec = swatches[15]; look();

  /* ---- the bucket's walk ---- */
  {
    const cv = $('.pt-grid'), g = cv.getContext('2d'), GX = 32, GY = 24, S = 30, out = $('[data-steps]'); let map, run = 0, from = [5, 4], n = 0;
    const cell = (x, y, f) => { g.fillStyle = f; g.fillRect(x * S + 1, y * S + 1, S - 2, S - 2); };
    const draw = () => { g.fillStyle = '#ddd'; g.fillRect(0, 0, cv.width, cv.height); for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) cell(x, y, map[y][x] === 1 ? '#000' : map[y][x] ? map[y][x] : '#fff'); };
    const house = () => { map = Array.from({ length: GY }, () => Array(GX).fill(0)); for (let i = 0; i <= 9; i++) { map[11 - i][7 + i] = map[11 - i][25 - i] = 1; } for (let x = 7; x <= 25; x++) map[21][x] = 1; for (let y = 11; y <= 21; y++) map[y][7] = map[y][25] = 1; for (let y = 16; y < 21; y++) map[y][14] = map[y][18] = 1; for (let x = 14; x <= 18; x++) map[15][x] = 1; for (const [a, b] of [[10, 13], [20, 13]]) for (let i = 0; i < 4; i++) map[b][a + i] = map[b + 3][a + i] = map[b + i][a] = map[b + i][a + 3] = 1; };
    const clean = () => { for (const r of map) for (let x = 0; x < GX; x++) if (r[x] !== 1) r[x] = 0; };
    async function go() { const me = ++run, col = color(); clean(); draw(); n = 0; const last = []; for (const [x, y] of walk(...from, (x, y) => x >= 0 && y >= 0 && x < GX && y < GY && map[y][x] === 0)) { map[y][x] = col; n++; cell(x, y, col); if (still) continue; last.push([x, y]); g.fillStyle = '#000'; g.beginPath(); g.arc(x * S + S / 2, y * S + S / 2, 6, 0, 7); g.fill(); if (last.length > 1) { const [a, b] = last.shift(); cell(a, b, map[b][a]); } if (n % 5 === 0) out.textContent = `${n} pixels`; await new Promise(r => setTimeout(r, 14)); if (me !== run) return; } draw(); out.textContent = `${n} pixels, one at a time.`; }
    let down = null; const spot = e => { const r = cv.getBoundingClientRect(), b = 6; return [Math.floor((e.clientX - r.left - b) / (r.width - 2 * b) * GX), Math.floor((e.clientY - r.top - b) / (r.height - 2 * b) * GY)]; };
    cv.addEventListener('pointerdown', e => { down = { p: spot(e), moved: false }; if (e.pointerType === 'mouse') e.preventDefault(); }); cv.addEventListener('pointermove', e => { if (!down || !e.buttons) return; const [x, y] = spot(e); if (!down.moved && x === down.p[0] && y === down.p[1]) return; if (!down.moved) { run++; clean(); down.moved = true; map[down.p[1]][down.p[0]] = 1; } if (map[y]?.[x] !== undefined) map[y][x] = 1; draw(); });
    addEventListener('pointerup', e => { if (down && !down.moved && e.target === cv) { const [x, y] = down.p; if (map[y]?.[x] !== undefined && map[y][x] !== 1) { from = [x, y]; go(); } } down = null; });
    $('#bucket').addEventListener('click', e => { const a = e.target.closest('[data-walk]')?.dataset.walk; if (a === 'again') { if (map[from[1]][from[0]] === 1) from = [0, 0]; go(); } else if (a === 'clear') { run++; map = map.map(r => r.fill(0)); draw(); out.textContent = 'Drag to draw walls, then click to pour.'; } });
    house(); from = [16, 10]; draw(); out.textContent = 'Drag on the grid to draw walls. Click to pour.'; if (!still) new IntersectionObserver((es, o) => { if (es.at(-1).isIntersecting) { o.disconnect(); go(); } }, { threshold: .5 }).observe(cv);
  }
}
