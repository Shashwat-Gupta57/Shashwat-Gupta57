// The coat on the home page: a light that follows the pointer (or wanders on its own), and the lights going out on the way to the film.
(function () {
  var s = document.querySelector('[data-coat]'); if (!s) return;
  var fig = s.querySelector('.coat-fig'), x = 40, y = 40, px = 0, py = 0, moved = -1e9, on = false, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  s.addEventListener('pointermove', function (e) { var r = fig.getBoundingClientRect(); px = (e.clientX - r.left) / r.width * 100; py = (e.clientY - r.top) / r.height * 100; moved = performance.now(); }, { passive: true });
  function frame(t) { if (!on) return; var own = t - moved > 2600, gx = own ? 46 + Math.sin(t / 2100) * 34 : px, gy = own ? 42 + Math.sin(t / 1500 + 1) * 32 : py; x += (gx - x) * .07; y += (gy - y) * .07; fig.style.setProperty('--x', x.toFixed(2) + '%'); fig.style.setProperty('--y', y.toFixed(2) + '%'); requestAnimationFrame(frame); }
  new IntersectionObserver(function (e) { var v = e[0].isIntersecting && !still; if (v && !on) { on = true; requestAnimationFrame(frame); } on = v; }).observe(s);
  s.querySelectorAll('a[href^="honours"]').forEach(function (a) { a.addEventListener('click', function (e) { if (still || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); document.documentElement.classList.add('lights-out'); setTimeout(function () { location.href = a.href; }, 900); }); });
  addEventListener('pageshow', function () { document.documentElement.classList.remove('lights-out'); });
})();
