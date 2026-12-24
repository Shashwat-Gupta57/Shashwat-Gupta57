// Talken's page in small: the ribbon, the two routes and the 4.2 GB of talken.in.
(function () {
  'use strict';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); };
  var all = function (sel) { return Array.prototype.slice.call(document.querySelectorAll('.tk ' + sel)); };

  /* ================= headlines: words rise in once ================= */
  function wrapWords(el, inner) {
    var words = el.textContent.trim().split(/[ \n]+/); /* keeps nbsp pairs together */
    el.textContent = '';
    words.forEach(function (w, i) {
      var s = document.createElement('span');
      if (inner) {
        s.className = 'w';
        s.style.setProperty('--n', i);
        s.appendChild(document.createElement('span')).textContent = w;
      } else s.textContent = w;
      el.appendChild(s);
      el.appendChild(document.createTextNode(' '));
    });
  }
  var seen = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -12% 0px' });
  all('[data-split]').forEach(function (h) { wrapWords(h, true); seen.observe(h); });

  /* ================= 4.2 GB, filled by scrolling ================= */
  (function () {
    var pin = document.querySelector('.tk .weight'), gigs = [document.getElementById('gigNum'), document.getElementById('gigNum2')], said = document.getElementById('gigState'), cur = null, busy = false;
    if (reduceMotion) return;
    function frame() {
      var r = pin.getBoundingClientRect(), to = clamp(-r.top / (r.height - window.innerHeight) * 1.2);
      cur = cur === null || Math.abs(to - cur) < .0008 ? to : cur + (to - cur) * .14;
      pin.style.setProperty('--p', cur.toFixed(4));
      gigs.forEach(function (g) { g.textContent = (4.2 * cur).toFixed(1); });
      said.textContent = cur < 1 ? 'Going to your own Drive' : 'Delivered at full quality';
      busy = cur !== to; if (busy) requestAnimationFrame(frame);
    }
    function kick() { if (!busy) { busy = true; requestAnimationFrame(frame); } }
    window.addEventListener('scroll', kick, { passive: true }); window.addEventListener('resize', kick); frame();
  })();

  /* ================= pointer: button flood + pull, tile light ================= */
  all('.tbtn, [data-glow]').forEach(function (el) {
    var pull = el.classList.contains('tbtn') && !reduceMotion;
    el.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      el.style.setProperty('--x', x + 'px');
      el.style.setProperty('--y', y + 'px');
      if (pull) {
        el.style.setProperty('--mx', (x - r.width / 2) * 0.12 + 'px');
        el.style.setProperty('--my', (y - r.height / 2) * 0.22 + 'px');
      }
    });
    el.addEventListener('pointerleave', function () { el.style.removeProperty('--mx'); el.style.removeProperty('--my'); });
  });

  /* ================= the ribbon =================
     a twisting band of lines with messages travelling along it; it leans towards the pointer */
  var LOOK = {
    hero: { lines: 46, from: [84, 80, 170], to: [255, 160, 135], alpha: 0.42, y0: 0.30, y1: 0.40, amp: 0.13, width: 0.30 },
    dark: { lines: 46, from: [133, 128, 200], to: [255, 179, 158], alpha: 0.5, y0: 0.72, y1: 0.30, amp: 0.20, width: 0.46 }
  };
  all('[data-ribbon]').forEach(function (cv) {
    var L = LOOK[cv.dataset.ribbon], ctx = cv.getContext('2d'), host = cv.parentElement;
    var W, H, grad, on = false, raf = 0, px = 0.7, py = 0, tx = 0.7, ty = 0;
    var small = window.innerWidth < 700, N = small ? 24 : L.lines, STEP = 1 / 56;

    function size() {
      var d = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * d; cv.height = H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      grad = ctx.createLinearGradient(0, 0, W, 0);
      var c = function (a, o) { return 'rgba(' + a.join(',') + ',' + o * (small ? 0.65 : 1) + ')'; };
      grad.addColorStop(0, c(L.from, L.alpha * 0.25));
      grad.addColorStop(0.5, c(L.from, L.alpha * 0.7));
      grad.addColorStop(1, c(L.to, L.alpha * 1.6));
    }
    function y(u, k, t) { /* u: 0..1 across, k: -.5...5 across the band */
      var mid = L.y0 + (L.y1 - L.y0) * u + L.amp * Math.sin(u * 4.4 + t * 0.32 + 0.4);
      var twist = Math.sin(u * 3.6 - t * 0.24 + 0.9) + 0.35 * Math.sin(u * 7 + t * 0.2 + k * 1.6);
      var lean = Math.exp(-Math.pow((u - px) * 4, 2)) * py;
      return (mid + k * L.width * twist + lean * (0.5 + k)) * H;
    }
    function draw(ms) {
      var t = ms / 1000;
      px += (tx - px) * 0.05; py += (ty - py) * 0.05;
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = grad; ctx.lineWidth = 1;
      for (var i = 0; i < N; i++) {
        var k = i / (N - 1) - 0.5;
        ctx.beginPath();
        for (var u = -0.02; u <= 1.03; u += STEP) ctx.lineTo(u * W, y(u, k, t));
        ctx.stroke();
      }
      ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      for (var m = 0; m < 7; m++) { /* the messages */
        var mk = (m * 0.37) % 1 - 0.5, at = (t * (0.07 + m * 0.008) + m * 0.29) % 1.2 - 0.1;
        ctx.beginPath();
        for (var s = 0; s <= 8; s++) { var v = at - s * 0.006; ctx.lineTo(v * W, y(v, mk, t)); }
        ctx.stroke();
      }
    }
    function loop(ms) { draw(ms); raf = on ? requestAnimationFrame(loop) : 0; }
    size();
    window.addEventListener('resize', function () { size(); if (!on) draw(8000); });
    if (reduceMotion) { draw(8000); return; }
    host.addEventListener('pointermove', function (e) {
      var r = cv.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width; ty = ((e.clientY - r.top) / r.height - 0.4) * 0.35;
    });
    host.addEventListener('pointerleave', function () { ty = 0; });
    new IntersectionObserver(function (es) {
      on = es[es.length - 1].isIntersecting;
      if (on && !raf) raf = requestAnimationFrame(loop);
    }).observe(cv);
  });

  /* ================= the message race ================= */
  (function () {
    var race = document.getElementById('race');
    if (!race) return;
    var input = document.getElementById('raceInput');
    var a = document.getElementById('bubbleA'), b = document.getElementById('bubbleB');
    var server = document.getElementById('serverStation');
    var stack = document.getElementById('copyStack'), countEl = document.getElementById('copyCount');
    var copies = 0, racing = false;

    function place(el, at) { el.style.setProperty('--at', at); }
    function ends() { return window.innerWidth < 820 ? ['22%', '78%'] : ['9%', '91%']; }
    function addCopy(t) {
      countEl.textContent = ++copies;
      var chip = document.createElement('span');
      chip.className = 'copy-chip';
      chip.textContent = 'kept: ' + t;
      if (stack.children.length >= 3) stack.removeChild(stack.firstChild);
      stack.appendChild(chip);
      void chip.offsetWidth;
      chip.classList.add('on');
    }
    function run() {
      if (racing) return;
      racing = true;
      var t = input.value.trim() || 'my passport scan', e = ends();
      [a, b].forEach(function (el) {
        el.querySelector('span').textContent = t;
        el.classList.remove('go', 'pop');
        el.style.transition = 'none';
        place(el, e[0]);
        void el.offsetWidth;
        el.style.transition = '';
        el.classList.add('go');
      });
      if (reduceMotion) { place(a, e[1]); place(b, e[1]); addCopy(t); racing = false; return; }
      var at = function (ms, fn) { setTimeout(fn, ms); };
      at(350, function () { place(b, e[1]); place(a, '50%'); });
      at(1400, function () { b.classList.add('pop'); server.classList.add('flash'); addCopy(t); });
      at(1650, function () { b.classList.remove('pop'); });
      at(2250, function () { server.classList.remove('flash'); place(a, e[1]); });
      at(3300, function () { a.classList.add('pop'); });
      at(3550, function () { a.classList.remove('pop'); racing = false; });
    }
    document.getElementById('raceSend').addEventListener('click', run);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    if (reduceMotion) { run(); return; }
    var io = new IntersectionObserver(function (es) { /* plays once by itself */
      if (es[0].isIntersecting) { io.disconnect(); setTimeout(run, 400); }
    }, { threshold: 0.45 });
    io.observe(race);
  })();

  /* ================= what you get ================= */
  (function () {
    var card = document.getElementById('personaCard');
    if (!card) return;
    var img = document.getElementById('personaImg'), ini = document.getElementById('personaIni');
    var who = {
      friends: ['Aaru', 'mostly memes, always hungry', '../../assets/img/talken-pfp-you.jpg'],
      work: ['Aarav Mehta', 'Product design', '', 'AM', '#14636B'],
      family: ['Chhotu', 'yes, I ate', '', 'C', '#5450AA']
    };
    var picks = all('.persona-pick button');
    picks.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = who[btn.dataset.p];
        picks.forEach(function (o) { o.setAttribute('aria-pressed', o === btn); });
        document.getElementById('personaName').textContent = p[0];
        document.getElementById('personaBio').textContent = p[1];
        img.hidden = !p[2];
        ini.textContent = p[3] || '';
        ini.parentElement.style.background = p[4] || '';
        card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');
      });
    });

    /* the key: characters keep turning over while the tile is on screen */
    var ring = document.getElementById('keyring'), HEX = '0123456789ABCDEF';
    var rnd = function (n) { return Math.floor(Math.random() * n); };
    for (var i = 0; i < 40; i++) ring.appendChild(document.createElement('span')).textContent = HEX[rnd(16)];

    if (reduceMotion) return;
    var timer = 0;
    new IntersectionObserver(function (es) {
      clearInterval(timer);
      if (es[es.length - 1].isIntersecting) timer = setInterval(function () {
        var c = ring.children[rnd(40)];
        c.textContent = HEX[rnd(16)]; c.classList.add('hot');
        setTimeout(function () { c.classList.remove('hot'); }, 160);
      }, 120);
    }).observe(ring);
  })();
})();
