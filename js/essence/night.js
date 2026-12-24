// The invented desktop Stanex builds, from dyna.talken.in (web/night.js).
export const W = 960, H = 540;
const rnd = Array.from({ length: 99 }, (_, i) => { const x = Math.sin(i * 127.1 + 3) * 43758.5453; return x - Math.floor(x); });

const boxes = g => (x, y, w, h, fill, r = 12) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
export function paper(g) {
  const sky = g.createLinearGradient(0, 0, W, H);
  [["#1c2a78", 0], ["#6a4fc4", .45], ["#f08a86", .8], ["#ffd0a0", 1]].forEach(([k, at]) => sky.addColorStop(at, k));
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.strokeStyle = "#ffffff38"; g.lineWidth = 1.5;
  for (let i = 0; i < 34; i++) { g.beginPath(); for (let x = 0; x <= W; x += 16) g.lineTo(x, 330 + Math.sin(x / 210) * 60 + (i - 17) * 15 * Math.sin(x / 300 + .6)); g.stroke(); }
}
export function windows(g, shadow = true) {
  const box = boxes(g);
  if (shadow) (g.shadowColor = "#0008", g.shadowBlur = 40, g.shadowOffsetY = 18);
  box(110, 96, 470, 320, "#f7f8fc"); box(500, 190, 340, 250, "#171923");
  g.shadowColor = "#0000";
  box(110, 96, 470, 30, "#e6e9f4", [12, 12, 0, 0]); box(140, 156, 190, 18, "#1a2140", 5);
  for (let i = 0; i < 9; i++) box(140, 194 + i * 21, 250 + rnd[i] * 90, 8, "#c3c9dd", 4);
  ["#ff7b72", "#d2a8ff", "#7ee787", "#79c0ff", "#ffa657", "#79c0ff", "#d2a8ff"].forEach((k, i) => { box(526 + (i % 3) * 18, 226 + i * 27, 60 + rnd[i + 20] * 70, 8, k, 4); box(526 + (i % 3) * 18 + 140, 226 + i * 27, 40 + rnd[i + 40] * 60, 8, "#8b93a8", 4); });
}
export function bar(g) {
  const box = boxes(g);
  box(0, H - 38, W, 38, "#10142acc", 0);
  ["#4cc2ff", "#ffb84d", "#7ee787", "#ff7b9c", "#c4a5ff"].forEach((k, i) => box(W / 2 - 88 + i * 37, H - 29, 20, 20, k, 6));
  box(W / 2 - 62, 8, 124, 28, "#0b0b0c", 14);
  g.fillStyle = "#fff"; g.font = "600 14px 'Mona Sans', sans-serif"; g.textAlign = "center"; g.fillText((new Date().toTimeString().slice(0,5)), W / 2, 27);
}
