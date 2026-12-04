// =====================================================================
//  VISUALS 3.0 — Hand-drawn stylized / cel-shaded cho 5 map
//  Nền nhiều lớp, vách 2.5D, tiền-trung-hậu cảnh, hạt môi trường, god rays,
//  thợ săn chibi, 4 vũ khí, vệt chém, tia lửa, sóng xung kích, dư ảnh, HUD rèn.
//  Chỉ là lớp vẽ: logic gameplay nằm ở 03/04/05/06/08.
// =====================================================================
const GFX = { key: null, vfx: [] };
function seeded(seed) { let s = (seed >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const PPM = 26, MARG = 7, CLIFF_H = 3.4, TOP_H = 3.4, FRONT_H = 1.1, HS = 1.28;
const THEME = [
  { id: 'forest', bg: '#0f1a0b', base: ['#26361c', '#2f4321'], blot: ['#3d5a2a', '#335024', '#4a6b30', '#3b3020', '#2a3a1c', '#56783a'], out: 'rgba(8,14,6,0.55)', ray: '255,238,175', mote: 'fly', vign: '0,10,0' },
  { id: 'desert', bg: '#2a1a0e', base: ['#c7a062', '#b48e55'], blot: ['#d6b676', '#bf9a5c', '#a8844e', '#cfae6e', '#b98f58'], out: 'rgba(40,22,8,0.5)', ray: '255,226,160', mote: 'sand', vign: '40,20,0' },
  { id: 'ice', bg: '#1a2a36', base: ['#d4e2ec', '#c6d7e4'], blot: ['#e8f0f6', '#cbdbe7', '#f4f8fb', '#b9cede'], out: 'rgba(20,40,60,0.45)', ray: '225,242,255', mote: 'snow', vign: '10,25,45' },
  { id: 'volcano', bg: '#120b09', base: ['#2c2320', '#241c19'], blot: ['#3a2e2a', '#241c19', '#43352f', '#1d1614'], out: 'rgba(0,0,0,0.5)', ray: null, mote: 'ember', vign: '60,10,0' },
  { id: 'ocean', bg: '#061218', base: ['#173643', '#12303c'], blot: ['#1d4352', '#133140', '#24505e', '#0f2a36'], out: 'rgba(0,8,12,0.55)', ray: '120,230,220', mote: 'bubble', vign: '0,10,20' },
];

// ---------------- dựng môi trường (1 lần/màn) ----------------
function ensureEnv() {
  const ss = envSS();
  const key = `${W.map.idx}:${RUN ? RUN.stage : 0}:${W.aw}x${W.ah}:${W.kind}:${Math.round(ss * 4)}`;
  if (GFX.key === key) return;
  GFX.key = key; GFX.vfx = []; GFX.lastLvl = 0;
  const T = THEME[W.map.idx]; const deep = RUN && RUN.stage >= 11 && W.kind === 'room';
  const R = seeded((RUN ? RUN.stage : 1) * 7919 + W.aw * 31 + W.ah + W.map.idx * 101);
  GFX.T = T; GFX.deep = deep;
  ENV_SS = ss; GFX.ss = ss;
  try { GFX.ground = buildGround(R, T, deep); GFX.cliff = buildCliff(R, T, deep); GFX.front = buildFront(R, T); } finally { ENV_SS = 1; }
  GFX.side = buildSide(R, T);
  GFX.spots = []; for (let i = 0; i < Math.round(W.aw * W.ah / 60); i++) GFX.spots.push({ x: (R() - 0.5) * W.aw, y: (R() - 0.5) * W.ah, r: 1 + R() * 2, ph: R() * TAU });
  GFX.motes = []; for (let i = 0; i < 60; i++) GFX.motes.push({ x: (R() - 0.5) * W.aw, y: (R() - 0.5) * W.ah, z: 0.3 + R() * 4, ph: R() * TAU, k: R() < 0.55 ? 0 : 1 });
  GFX.rays = []; for (let i = 0; i < 5; i++) GFX.rays.push({ u: i / 5 + R() * 0.12, w: 50 + R() * 110, ph: R() * TAU });
}
// ENV_SS: hệ số siêu lấy mẫu khi dựng nền — canvas thật lớn gấp k lần, context đã scale sẵn nên mã vẽ vẫn nghĩ theo PPM=26
let ENV_SS = 1;
function canvasWH(w, h) { const k = ENV_SS, c = document.createElement('canvas'); c.lw = Math.ceil(w); c.lh = Math.ceil(h); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); if (k !== 1) c.getContext('2d').setTransform(k, 0, 0, k, 0, 0); return c; }
function envSS() {
  const S0 = Math.min(VW / cam.viewW, VH / (cam.viewW * 0.66 * K));
  const lw = (W.aw + 2 * MARG) * PPM, lh = (W.ah + 2 * MARG) * PPM;
  return Math.max(1, Math.min(S0 * DPR / PPM, 4.5, Math.sqrt(16e6 / (lw * lh)), 8000 / lw, 8000 / lh));
}
function blots(g, R, c, cols, n, a = 0.55) {
  for (let i = 0; i < n; i++) {
    const x = R() * c.lw, y = R() * c.lh, r = (0.6 + R() * 2.4) * PPM, col = cols[(R() * cols.length) | 0];
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
}
// đá phẳng cel trên texture
function stoneG(g, x, y, r, base, opt = {}) {
  const rot = opt.rot || 0, sq = opt.sq || 0.72;
  g.fillStyle = 'rgba(0,0,0,0.32)'; g.beginPath(); g.ellipse(x + r * 0.25, y + r * 0.22, r * 1.05, r * sq * 1.05, rot, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(x, y, r, r * sq, rot, 0, TAU); g.fillStyle = darkHex(base, 0.35); g.fill();
  g.save(); g.clip(); g.fillStyle = base; g.beginPath(); g.ellipse(x - r * 0.15, y - r * 0.15, r * 0.9, r * sq * 0.85, rot, 0, TAU); g.fill();
  g.fillStyle = shade(base, 0.3); g.beginPath(); g.ellipse(x - r * 0.4, y - r * sq * 0.45, r * 0.35, r * sq * 0.2, rot - 0.3, 0, TAU); g.fill();
  if (opt.cap) { g.fillStyle = opt.cap; g.beginPath(); g.ellipse(x - r * 0.05, y - r * sq * 0.55, r * 0.95, r * sq * 0.5, rot, 0, TAU); g.fill(); }
  g.restore();
  g.beginPath(); g.ellipse(x, y, r, r * sq, rot, 0, TAU); g.strokeStyle = darkHex(base, 0.72); g.lineWidth = 2; g.stroke();
}
function crackLine(g, R, x, y, len, a, w) { g.beginPath(); g.moveTo(x, y); for (let s = 0; s < len; s += 8) { a += (R() - 0.5) * 0.9; x += Math.cos(a) * 8; y += Math.sin(a) * 8; g.lineTo(x, y); } g.lineWidth = w; g.stroke(); }
function buildGround(R, T, deep) {
  const m = MARG, Wm = W.aw + 2 * m, Hm = W.ah + 2 * m, ppm = PPM;
  const c = canvasWH(Wm * ppm, Hm * ppm), g = c.getContext('2d');
  const X = (x) => (x + W.aw / 2 + m) * ppm, Y = (y) => (y + W.ah / 2 + m) * ppm;
  let base = T.base, blot = T.blot;
  if (T.id === 'desert' && deep) { base = ['#a8603a', '#94512f']; blot = ['#b86c44', '#9a4a2e', '#c27a46', '#8a4428']; }
  if (T.id === 'ice' && deep) { base = ['#9fb8cc', '#8aa6bc']; }
  if (T.id === 'ocean' && deep) { base = ['#0d222c', '#0a1c24']; }
  const bg = g.createLinearGradient(0, 0, 0, c.lh); bg.addColorStop(0, base[0]); bg.addColorStop(1, base[1]); g.fillStyle = bg; g.fillRect(0, 0, c.lw, c.lh);
  blots(g, R, c, blot, Wm * Hm * 0.45);
  const A = Wm * Hm;
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (T.id === 'forest') {
    for (let i = 0; i < A * 0.025; i++) { const cx = R() * c.lw, cy = R() * c.lh; for (let k = 0; k < 4; k++) { const x = cx + (R() - 0.5) * ppm * 1.6, y = cy + (R() - 0.5) * ppm, rx = (0.4 + R() * 0.8) * ppm; g.fillStyle = 'rgba(58,42,26,0.6)'; g.beginPath(); g.ellipse(x, y, rx, rx * 0.6, R() * TAU, 0, TAU); g.fill(); g.fillStyle = 'rgba(30,22,14,0.45)'; g.beginPath(); g.ellipse(x + 2, y + 2, rx * 0.65, rx * 0.35, R() * TAU, 0, TAU); g.fill(); } }
    const nRoots = 5 + Math.round(A / 240);
    for (let i = 0; i < nRoots; i++) { const side = (R() * 4) | 0; let x, y, a; if (side === 0) { x = (R() - 0.5) * W.aw; y = -W.ah / 2 - 0.5; a = Math.PI / 2; } else if (side === 1) { x = (R() - 0.5) * W.aw; y = W.ah / 2 + 0.5; a = -Math.PI / 2; } else if (side === 2) { x = -W.aw / 2 - 0.5; y = (R() - 0.5) * W.ah; a = 0; } else { x = W.aw / 2 + 0.5; y = (R() - 0.5) * W.ah; a = Math.PI; } a += (R() - 0.5) * 1.1; drawRootPath(g, R, X, Y, ppm, x, y, a, 4 + R() * 8, 0.32 + R() * 0.25); }
    for (let i = 0; i < A * 0.012; i++) stoneG(g, R() * c.lw, R() * c.lh, (0.25 + R() * 0.6) * ppm, '#6f7766', { cap: R() < 0.7 ? 'rgba(96,146,58,0.95)' : null, rot: (R() - 0.5) * 0.6 });
    grass(g, R, c, A * 3.2, ['rgba(79,122,52,0.75)', 'rgba(95,143,60,0.7)', 'rgba(111,163,70,0.55)', 'rgba(62,106,42,0.8)', 'rgba(130,181,82,0.4)'], 4, 8);
    for (let i = 0; i < A * 0.6; i++) { g.fillStyle = rgba(['#8a6a2a', '#a5782e', '#6b7a2a', '#b08a3a', '#7a4a22'][(R() * 5) | 0], 0.8); g.beginPath(); g.ellipse(R() * c.lw, R() * c.lh, 2 + R() * 2.5, 1 + R(), R() * TAU, 0, TAU); g.fill(); }
  } else if (T.id === 'desert') {
    for (let i = 0; i < A * 1.1; i++) { const x = R() * c.lw, y = R() * c.lh, L = (1.2 + R() * 2.4) * ppm, amp = 2 + R() * 3; for (const [col, dy] of [['rgba(120,84,44,0.32)', 2], ['rgba(255,236,196,0.3)', 0]]) { g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); for (let t = 0; t <= L; t += 4) { const yy = y + dy + Math.sin(t / 9) * amp; if (t === 0) g.moveTo(x + t, yy); else g.lineTo(x + t, yy); } g.stroke(); } }
    for (let i = 0; i < A * (deep ? 0.02 : 0.008); i++) { const cx = R() * c.lw, cy = R() * c.lh, r = (1 + R() * 2.2) * ppm; g.fillStyle = deep ? 'rgba(120,52,30,0.55)' : 'rgba(150,110,64,0.4)'; g.beginPath(); g.ellipse(cx, cy, r, r * 0.65, R(), 0, TAU); g.fill(); g.strokeStyle = deep ? 'rgba(60,20,10,0.75)' : 'rgba(90,60,30,0.6)'; for (let k = 0; k < 7; k++) crackLine(g, R, cx + (R() - 0.5) * r, cy + (R() - 0.5) * r * 0.5, r * 0.9, R() * TAU, 1.5); }
    if (deep) for (let i = 0; i < A * 0.01; i++) { const x = R() * c.lw, y = R() * c.lh, s = (0.8 + R() * 1.4) * ppm; g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + R() * 0.4, d = s * (0.7 + R() * 0.4); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7); } g.closePath(); g.fillStyle = '#9a5034'; g.fill(); g.strokeStyle = '#4a2214'; g.lineWidth = 2; g.stroke(); g.strokeStyle = 'rgba(230,150,100,0.5)'; g.beginPath(); g.moveTo(x - s * 0.6, y - s * 0.4); g.lineTo(x + s * 0.4, y - s * 0.55); g.stroke(); }
    for (let i = 0; i < A * 0.03; i++) stoneG(g, R() * c.lw, R() * c.lh, (0.12 + R() * 0.35) * ppm, deep ? '#8a5a3a' : '#a88a5e', { rot: R() });
    for (let i = 0; i < A * 0.006; i++) { const x = R() * c.lw, y = R() * c.lh; g.strokeStyle = '#efe6d0'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + k * 7, y, 10, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } g.strokeStyle = 'rgba(80,60,40,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 6, y - 8); g.lineTo(x + 28, y - 8); g.stroke(); }
    for (let i = 0; i < A * 0.05; i++) { const x = R() * c.lw, y = R() * c.lh; g.strokeStyle = R() < 0.5 ? '#8a6a3a' : '#a07a42'; g.lineWidth = 1.5; for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (R() - 0.5) * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.stroke(); } }
  } else if (T.id === 'ice') {
    for (let i = 0; i < A * 0.03; i++) { const x = R() * c.lw, y = R() * c.lh, r = (0.6 + R() * 1.6) * ppm; g.fillStyle = 'rgba(150,180,210,0.35)'; g.beginPath(); g.ellipse(x + 4, y + 5, r, r * 0.45, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(250,252,255,0.85)'; g.beginPath(); g.ellipse(x, y, r, r * 0.42, 0, 0, TAU); g.fill(); }
    for (let i = 0; i < A * 0.012; i++) { const x = R() * c.lw, y = R() * c.lh, s = (0.8 + R() * 1.8) * ppm; g.beginPath(); for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + R() * 0.3, d = s * (0.6 + R() * 0.5); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6); } g.closePath(); g.fillStyle = deep ? 'rgba(90,150,200,0.7)' : 'rgba(160,205,235,0.75)'; g.fill(); g.strokeStyle = '#5a8fb8'; g.lineWidth = 2; g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { const xx = x + (R() - 0.5) * s, yy = y + (R() - 0.5) * s * 0.4; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + s * 0.3, yy - s * 0.12); g.stroke(); } g.strokeStyle = 'rgba(40,80,120,0.6)'; crackLine(g, R, x, y, s, R() * TAU, 1.2); }
    if (deep) { g.strokeStyle = 'rgba(120,230,255,0.85)'; for (let i = 0; i < A * 0.01; i++) crackLine(g, R, R() * c.lw, R() * c.lh, (2 + R() * 3) * ppm, R() * TAU, 2); }
    for (let i = 0; i < A * 0.01; i++) stoneG(g, R() * c.lw, R() * c.lh, (0.3 + R() * 0.5) * ppm, '#7d8ea0', { cap: 'rgba(250,252,255,0.95)', rot: R() * 0.5 });
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.2; for (let i = 0; i < A * 0.3; i++) { const x = R() * c.lw, y = R() * c.lh; g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + 3, y); g.moveTo(x, y - 3); g.lineTo(x, y + 3); g.stroke(); }
  } else if (T.id === 'volcano') {
    const hs = 1.3 * ppm;
    for (let row = 0; row * hs * 0.86 < c.lh + hs; row++) for (let col = 0; col * hs * 1.5 < c.lw + hs; col++) {
      const x = col * hs * 1.5 + (row % 2 ? hs * 0.75 : 0), y = row * hs * 0.86 * 0.5 * 2;
      if (R() < 0.35) continue;
      g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; g.lineTo(x + Math.cos(a) * hs * 0.72, y + Math.sin(a) * hs * 0.62); } g.closePath();
      g.fillStyle = rgba(R() < 0.5 ? '#3a2e2a' : '#2f2522', 0.75); g.fill(); g.strokeStyle = '#120c0a'; g.lineWidth = 2; g.stroke();
      g.strokeStyle = 'rgba(110,90,80,0.35)'; g.beginPath(); g.moveTo(x - hs * 0.5, y - hs * 0.5); g.lineTo(x + hs * 0.3, y - hs * 0.58); g.stroke();
    }
    blots(g, R, c, ['#6a625c', '#4a4440'], A * 0.06, 0.35);
    const nC = A * (deep ? 0.05 : 0.025);
    for (let i = 0; i < nC; i++) { const x = R() * c.lw, y = R() * c.lh, L = (1 + R() * 3) * ppm, a = R() * TAU; const rr = seeded(i * 97 + 13); const draw = (col, w) => { g.strokeStyle = col; const r2 = seeded(i * 97 + 13); let xx = x, yy = y, aa = a; g.beginPath(); g.moveTo(xx, yy); for (let s = 0; s < L; s += 8) { aa += (r2() - 0.5) * 0.9; xx += Math.cos(aa) * 8; yy += Math.sin(aa) * 8; g.lineTo(xx, yy); } g.lineWidth = w; g.stroke(); }; draw('rgba(255,90,16,0.3)', 7); draw('#ff6a1a', 2.6); draw('#ffd27a', 1); void rr; }
    for (let i = 0; i < A * (deep ? 0.006 : 0.003); i++) { const x = R() * c.lw, y = R() * c.lh, r = (0.3 + R() * 0.5) * ppm; const gr = g.createRadialGradient(x, y, 0, x, y, r * 1.8); gr.addColorStop(0, 'rgba(255,140,40,0.55)'); gr.addColorStop(1, 'rgba(255,80,10,0)'); g.fillStyle = gr; g.fillRect(x - r * 2, y - r * 2, r * 4, r * 4); g.fillStyle = '#ff8a2e'; g.beginPath(); g.ellipse(x, y, r, r * 0.6, 0, 0, TAU); g.fill(); g.strokeStyle = '#2a1008'; g.lineWidth = 2.5; g.stroke(); g.fillStyle = '#ffe08a'; g.beginPath(); g.ellipse(x - r * 0.2, y - r * 0.15, r * 0.4, r * 0.2, 0, 0, TAU); g.fill(); }
    for (let i = 0; i < A * 0.02; i++) stoneG(g, R() * c.lw, R() * c.lh, (0.15 + R() * 0.35) * ppm, '#4a3e3a', { rot: R() });
  } else if (T.id === 'ocean') {
    for (let i = 0; i < A * 0.8; i++) { const x = R() * c.lw, y = R() * c.lh, L = (1 + R() * 2) * ppm; g.strokeStyle = 'rgba(120,190,200,0.16)'; g.lineWidth = 1.5; g.beginPath(); for (let t = 0; t <= L; t += 4) { const yy = y + Math.sin(t / 8) * 2.5; if (t === 0) g.moveTo(x + t, yy); else g.lineTo(x + t, yy); } g.stroke(); }
    for (let i = 0; i < A * 0.02; i++) stoneG(g, R() * c.lw, R() * c.lh, (0.3 + R() * 0.7) * ppm, '#2a4a54', { cap: R() < 0.5 ? 'rgba(80,150,120,0.6)' : null, rot: R() });
    for (let i = 0; i < A * 0.06; i++) { const x = R() * c.lw, y = R() * c.lh; g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.strokeStyle = R() < 0.5 ? '#2f7a64' : '#3e9a78'; g.beginPath(); g.moveTo(x + k * 3, y); g.quadraticCurveTo(x + k * 3 + (R() - 0.5) * 10, y - 8, x + k * 3 + (R() - 0.5) * 6, y - 14 - R() * 8); g.stroke(); } }
    for (let i = 0; i < A * 0.03; i++) { const x = R() * c.lw, y = R() * c.lh; const col = ['#e86aa0', '#ff9a5a', '#a86aff', '#5ad8c8'][(R() * 4) | 0]; g.strokeStyle = col; g.lineWidth = 2.2; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.45; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.lineTo(x + Math.cos(a + 0.4) * 13, y + Math.sin(a + 0.4) * 13); g.stroke(); } }
    for (let i = 0; i < A * 0.04; i++) { const x = R() * c.lw, y = R() * c.lh; g.fillStyle = '#e8d0c0'; g.beginPath(); g.ellipse(x, y, 3, 2, R(), 0, TAU); g.fill(); g.strokeStyle = '#6a5040'; g.lineWidth = 1; g.stroke(); }
  }
  g.fillStyle = T.out;
  g.fillRect(0, 0, c.lw, Y(-W.ah / 2)); g.fillRect(0, Y(W.ah / 2), c.lw, c.lh - Y(W.ah / 2));
  g.fillRect(0, Y(-W.ah / 2), X(-W.aw / 2), Y(W.ah / 2) - Y(-W.ah / 2)); g.fillRect(X(W.aw / 2), Y(-W.ah / 2), c.lw - X(W.aw / 2), Y(W.ah / 2) - Y(-W.ah / 2));
  const aoW = 1.6 * ppm;
  for (const [x0, x1] of [[X(-W.aw / 2), X(-W.aw / 2) + aoW], [X(W.aw / 2), X(W.aw / 2) - aoW]]) { const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(0,0,0,0.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(Math.min(x0, x1), 0, aoW, c.lh); }
  return c;
}
function grass(g, R, c, n, cols, hMin, hVar) {
  for (let i = 0; i < n; i++) {
    const x = R() * c.lw, y = R() * c.lh, k2 = 2 + ((R() * 3) | 0);
    for (let k = 0; k < k2; k++) { const h = hMin + R() * hVar, lean = (R() - 0.5) * 6; g.strokeStyle = cols[(R() * cols.length) | 0]; g.lineWidth = 1 + R() * 0.8; g.beginPath(); g.moveTo(x + k * 1.5, y); g.quadraticCurveTo(x + k * 1.5 + lean * 0.3, y - h * 0.6, x + k * 1.5 + lean, y - h); g.stroke(); }
  }
}
function drawRootPath(g, R, X, Y, ppm, x, y, a, len, w0) {
  const pts = [{ x, y }]; let cx = x, cy = y;
  for (let s = 0; s < len; s += 0.35) { a += (R() - 0.5) * 0.35; cx += Math.cos(a) * 0.35; cy += Math.sin(a) * 0.35; pts.push({ x: cx, y: cy }); }
  const n = pts.length;
  for (const pass of [0, 1, 2, 3]) for (let i = 1; i < n; i++) {
    const t = i / n, w = Math.max(0.04, w0 * (1 - t * 0.85)) * ppm;
    const ox = pass === 3 ? -w * 0.18 : pass === 2 ? w * 0.12 : 0, oy = pass === 3 ? -w * 0.22 : pass === 0 ? w * 0.3 : pass === 2 ? w * 0.15 : 0;
    g.beginPath(); g.moveTo(X(pts[i - 1].x) + ox, Y(pts[i - 1].y) + oy); g.lineTo(X(pts[i].x) + ox, Y(pts[i].y) + oy);
    if (pass === 0) { g.strokeStyle = 'rgba(10,8,4,0.5)'; g.lineWidth = w + 5; } else if (pass === 1) { g.strokeStyle = '#1e140a'; g.lineWidth = w + 3; } else if (pass === 2) { g.strokeStyle = '#5a4028'; g.lineWidth = w; } else { g.strokeStyle = '#86643e'; g.lineWidth = w * 0.3; }
    g.stroke();
  }
  for (let i = 3; i < n; i += 4) if (R() < 0.6) { g.fillStyle = 'rgba(93,138,58,0.9)'; g.beginPath(); g.ellipse(X(pts[i].x), Y(pts[i].y) - 2, w0 * ppm * 0.4, w0 * ppm * 0.25, 0, 0, TAU); g.fill(); }
}
function leafCluster(g, x, y, r, col, R, n = 9) {
  // cụm lá có mép răng cưa + viền đậm, tránh khối tròn lặp lại
  const pts = []; for (let k = 0; k < n; k++) { const a = (k / n) * TAU + R() * 0.3; const rr = r * (0.75 + R() * 0.35); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8]); }
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let k = 0; k < n; k++) { const p1 = pts[k], p2 = pts[(k + 1) % n]; const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2; const ox = (mx - x) * 0.35, oy = (my - y) * 0.35; g.quadraticCurveTo(mx + ox, my + oy, p2[0], p2[1]); }
  g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = darkHex(col, 0.6); g.lineWidth = 2; g.stroke();
}
function buildCliff(R, T, deep) {
  const Wm = W.aw + 2 * MARG, ppm = PPM, H = CLIFF_H, Hc = TOP_H;
  const c = canvasWH(Wm * ppm, (H + Hc) * ppm), g = c.getContext('2d'); const top = Hc * ppm, bot = (H + Hc) * ppm;
  g.lineCap = 'round'; g.lineJoin = 'round';
  const blocks = (cols, lineCol) => {
    for (let x = 0; x < c.lw;) { const w = (0.8 + R() * 1.8) * ppm; let y = top; while (y < bot) { const h = (0.5 + R() * 1.0) * ppm; g.fillStyle = cols[(R() * cols.length) | 0]; roundRectG(g, x + 2, y + 2, w - 4, h - 4, 6); g.fill(); g.strokeStyle = lineCol; g.lineWidth = 2; g.stroke(); g.fillStyle = 'rgba(255,255,230,0.14)'; g.fillRect(x + 5, y + 4, w - 12, 3); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 5, y + h - 8, w - 10, 3); y += h; } x += w; }
  };
  if (T.id === 'forest') {
    g.fillStyle = '#3a3a2a'; g.fillRect(0, top, c.lw, bot - top);
    blocks(['#55553f', '#4a4a36', '#5e5e46', '#43432f'], '#1e1e12');
    for (let i = 0; i < Wm * 1.3; i++) { const x = R() * c.lw, h = (0.2 + R() * 1.2) * ppm; g.fillStyle = 'rgba(90,140,58,0.9)'; g.beginPath(); g.ellipse(x, top + h * 0.35, (0.15 + R() * 0.4) * ppm, h * 0.5, 0, 0, TAU); g.fill(); }
    for (let i = 0; i < Wm * 0.7; i++) { const x = R() * c.lw, y = top - 4, len = (0.8 + R() * 2.6) * ppm, sway = (R() - 0.5) * 20; g.strokeStyle = '#1e3a14'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + sway, y + len * 0.3, x - sway, y + len * 0.7, x + sway * 0.5, y + len); g.stroke(); for (let k = 0; k < len; k += 9) { g.fillStyle = R() < 0.5 ? '#4f8a34' : '#6fae46'; g.beginPath(); g.ellipse(x + sway * Math.sin(k / len * 3) * 0.6 + (R() < 0.5 ? -4 : 4), y + k, 4, 2.2, R(), 0, TAU); g.fill(); } }
    for (let i = 0; i < Wm * 1.2; i++) { const x = R() * c.lw, y = bot - R() * 6; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.45, L = (0.4 + R() * 0.4) * ppm; g.strokeStyle = R() < 0.5 ? '#3e7a2c' : '#56963a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * 0.6, y + Math.sin(a) * L * 0.6 - 4, x + Math.cos(a) * L, y + Math.sin(a) * L * 0.8); g.stroke(); } }
    for (const [col, yOff, rMul] of [['#15270f', 0.95, 1.25], ['#1f3a16', 0.75, 1.05], ['#2c5320', 0.55, 0.9], ['#3f7029', 0.4, 0.7], ['#5c9238', 0.28, 0.45]]) for (let x = -ppm; x < c.lw + ppm; x += (0.5 + R() * 0.5) * ppm) leafCluster(g, x, top * yOff + (R() - 0.5) * ppm * 0.9, (0.8 + R() * 0.9) * ppm * rMul, col, R);
  } else if (T.id === 'desert') {
    const bands = deep ? ['#b8603a', '#9a4a2e', '#c87a4a', '#a85634'] : ['#d09a5e', '#c2844c', '#dcae72', '#b8784a'];
    let y = top; while (y < bot) { const h = (0.25 + R() * 0.5) * ppm; g.fillStyle = bands[(R() * bands.length) | 0]; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= c.lw; x += 20) g.lineTo(x, y + Math.sin(x / 60 + y) * 3); g.lineTo(c.lw, y + h); for (let x = c.lw; x >= 0; x -= 20) g.lineTo(x, y + h + Math.sin(x / 70 + y) * 3); g.closePath(); g.fill(); g.strokeStyle = 'rgba(70,35,15,0.55)'; g.lineWidth = 1.5; g.stroke(); y += h; }
    g.strokeStyle = 'rgba(80,40,20,0.45)'; for (let i = 0; i < Wm * 0.8; i++) { const x = R() * c.lw; g.lineWidth = 2 + R() * 3; g.beginPath(); g.moveTo(x, top + R() * 20); g.lineTo(x + (R() - 0.5) * 10, bot - R() * 20); g.stroke(); }
    g.fillStyle = '#e0c088'; g.beginPath(); g.moveTo(0, top + 6); for (let x = 0; x <= c.lw; x += 16) g.lineTo(x, top - 6 - Math.abs(Math.sin(x / 90)) * 18 - R() * 4); g.lineTo(c.lw, top + 6); g.closePath(); g.fill(); g.strokeStyle = '#8a6438'; g.lineWidth = 2; g.stroke();
    for (let x = R() * 3 * ppm; x < c.lw; x += (3 + R() * 4) * ppm) { const h = (1.2 + R() * 2) * ppm, w = 0.6 * ppm, y0 = top - 4; const broken = R() < 0.6; g.fillStyle = '#d8b88a'; g.fillRect(x, y0 - h, w, h); g.fillStyle = '#b89668'; g.fillRect(x + w * 0.62, y0 - h, w * 0.38, h); g.strokeStyle = '#6a4a2a'; g.lineWidth = 2; g.strokeRect(x, y0 - h, w, h); g.strokeStyle = 'rgba(106,74,42,0.6)'; g.lineWidth = 1; for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo(x + (w * k) / 3, y0 - h); g.lineTo(x + (w * k) / 3, y0); g.stroke(); } if (!broken) { g.fillStyle = '#e8cc9e'; g.fillRect(x - 6, y0 - h - 10, w + 12, 10); g.strokeStyle = '#6a4a2a'; g.lineWidth = 2; g.strokeRect(x - 6, y0 - h - 10, w + 12, 10); } else { g.fillStyle = '#d8b88a'; g.beginPath(); g.moveTo(x, y0 - h); g.lineTo(x + w * 0.4, y0 - h - 10); g.lineTo(x + w, y0 - h + 4); g.closePath(); g.fill(); } }
  } else if (T.id === 'ice') {
    g.fillStyle = deep ? '#5a86a8' : '#8cbad8'; g.fillRect(0, top, c.lw, bot - top);
    for (let x = -20; x < c.lw + 20;) { const w = (0.5 + R() * 1.2) * ppm; const tY = top + R() * 20, bY = bot - R() * 10; const col = ['#b9dcf0', '#9ecbe6', '#d8eef9', '#7fb2d4'][(R() * 4) | 0]; g.beginPath(); g.moveTo(x, bY); g.lineTo(x + w * 0.1, tY + 20); g.lineTo(x + w * 0.5, tY); g.lineTo(x + w * 0.95, tY + 14); g.lineTo(x + w, bY); g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = '#3a6a90'; g.lineWidth = 2; g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + w * 0.2, tY + 24); g.lineTo(x + w * 0.45, tY + 6); g.stroke(); g.fillStyle = 'rgba(40,80,120,0.25)'; g.beginPath(); g.moveTo(x + w * 0.55, tY + 4); g.lineTo(x + w * 0.95, tY + 14); g.lineTo(x + w, bY); g.lineTo(x + w * 0.6, bY); g.closePath(); g.fill(); x += w * 0.85; }
    for (let x = 0; x < c.lw; x += 6 + R() * 18) { const L = (0.2 + R() * 0.8) * ppm; g.fillStyle = '#e8f6ff'; g.beginPath(); g.moveTo(x - 4, top + 6); g.lineTo(x + 4, top + 6); g.lineTo(x, top + 6 + L); g.closePath(); g.fill(); g.strokeStyle = '#6a9ac0'; g.lineWidth = 1; g.stroke(); }
    for (let x = R() * 2 * ppm; x < c.lw; x += (1.2 + R() * 1.8) * ppm) { const h = (1.6 + R() * 1.6) * ppm, w = h * 0.45, y0 = top * 0.9; for (let k = 0; k < 3; k++) { const yy = y0 - h * (0.2 + k * 0.28), ww = w * (1 - k * 0.25); g.fillStyle = '#1f4a52'; g.beginPath(); g.moveTo(x - ww / 2, yy + h * 0.25); g.lineTo(x, yy - h * 0.15); g.lineTo(x + ww / 2, yy + h * 0.25); g.closePath(); g.fill(); g.strokeStyle = '#0c2228'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#f2f8fc'; g.beginPath(); g.moveTo(x - ww * 0.35, yy + h * 0.12); g.lineTo(x, yy - h * 0.12); g.lineTo(x + ww * 0.3, yy + h * 0.1); g.closePath(); g.fill(); } }
    g.fillStyle = '#f4f9fc'; g.beginPath(); g.moveTo(0, top + 14); for (let x = 0; x <= c.lw; x += 14) g.lineTo(x, top - 4 - Math.abs(Math.sin(x / 50)) * 10); g.lineTo(c.lw, top + 14); g.closePath(); g.fill(); g.strokeStyle = '#8ab0cc'; g.lineWidth = 2; g.stroke();
  } else if (T.id === 'volcano') {
    g.fillStyle = '#1a1412'; g.fillRect(0, top, c.lw, bot - top);
    for (let x = -10; x < c.lw;) { const w = (0.45 + R() * 0.5) * ppm, tY = top - R() * ppm * 0.8; g.fillStyle = R() < 0.5 ? '#2e2522' : '#272020'; g.fillRect(x, tY, w, bot - tY); g.fillStyle = '#3e3430'; g.fillRect(x, tY, w * 0.25, bot - tY); g.fillStyle = '#4a3e3a'; g.beginPath(); g.moveTo(x, tY); g.lineTo(x + w * 0.5, tY - 6); g.lineTo(x + w, tY); g.closePath(); g.fill(); g.strokeStyle = '#0a0606'; g.lineWidth = 2; g.strokeRect(x, tY, w, bot - tY); if (R() < 0.35) { const yy = tY + R() * (bot - tY) * 0.5; const L = (0.5 + R() * 1.2) * ppm; g.strokeStyle = 'rgba(255,90,16,0.35)'; g.lineWidth = 7; g.beginPath(); g.moveTo(x + w * 0.5, yy); g.lineTo(x + w * 0.5 + (R() - 0.5) * 6, yy + L); g.stroke(); g.strokeStyle = '#ff8a2e'; g.lineWidth = 2.5; g.stroke(); } x += w; }
    g.fillStyle = 'rgba(255,90,20,0.25)'; g.fillRect(0, bot - 0.6 * ppm, c.lw, 0.6 * ppm);
  } else if (T.id === 'ocean') {
    g.fillStyle = '#10262e'; g.fillRect(0, top, c.lw, bot - top);
    blocks(['#1c3a44', '#183440', '#22444e', '#15303a'], '#061016');
    for (let i = 0; i < Wm * 1.2; i++) { const x = R() * c.lw, y = top + R() * (bot - top); const col = ['#e86aa0', '#ff9a5a', '#a86aff', '#5ad8c8', '#ffd25a'][(R() * 5) | 0]; if (R() < 0.5) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, 6 + R() * 8, 4 + R() * 4, R(), 0, TAU); g.fill(); g.strokeStyle = darkHex(col, 0.6); g.lineWidth = 1.5; g.stroke(); } else { g.strokeStyle = col; g.lineWidth = 2; for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + (k - 1.5) * 0.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); g.stroke(); } } }
    for (let x = 0; x < c.lw; x += 8 + R() * 14) { const h = (1 + R() * 2.6) * ppm; g.strokeStyle = R() < 0.5 ? '#1f5a48' : '#2a7058'; g.lineWidth = 4 + R() * 3; g.beginPath(); g.moveTo(x, top + 10); g.bezierCurveTo(x + 12, top - h * 0.3, x - 12, top - h * 0.6, x + 6, top - h); g.stroke(); }
  }
  const sg = g.createLinearGradient(0, bot - 0.5 * ppm, 0, bot); sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = sg; g.fillRect(0, bot - 0.5 * ppm, c.lw, 0.5 * ppm);
  return c;
}
function roundRectG(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function buildFront(R, T) {
  const Wm = W.aw + 2 * MARG, ppm = PPM, H = FRONT_H;
  const c = canvasWH(Wm * ppm, (H + 1.5) * ppm), g = c.getContext('2d');
  const baseCol = { forest: '#0c160a', desert: '#3a2210', ice: '#b8cfe0', volcano: '#0a0606', ocean: '#04100e' }[T.id];
  const hb = g.createLinearGradient(0, H * ppm * 0.7, 0, H * ppm * 1.25); hb.addColorStop(0, rgba(baseCol, 0)); hb.addColorStop(1, baseCol); g.fillStyle = hb; g.fillRect(0, H * ppm * 0.7, c.lw, c.lh);
  for (const [k, yy, rr] of [[0, 0.95, 1.2], [1, 0.75, 1.0], [2, 0.6, 0.85], [3, 0.5, 0.55]]) for (let x = -ppm; x < c.lw + ppm; x += (0.4 + R() * 0.6) * ppm) {
    const y = H * ppm * yy + (R() - 0.5) * ppm * 0.6, r = (0.5 + R() * 0.9) * ppm * rr;
    if (T.id === 'forest') { const col = ['#0e1a0b', '#142410', '#1c3215', '#2a4a1e'][k]; const a = -Math.PI / 2 + (R() - 0.5) * 1.6; g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r * 0.45, r, a + Math.PI / 2, 0, TAU); g.fill(); g.strokeStyle = 'rgba(79,138,52,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - Math.cos(a) * r * 0.8, y - Math.sin(a) * r * 0.8); g.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); g.stroke(); }
    else if (T.id === 'desert') { const col = ['#3a2210', '#4a2c16', '#5e3a1e', '#704626'][k]; g.fillStyle = col; g.beginPath(); g.moveTo(x - r, y + r * 0.6); g.lineTo(x - r * 0.6, y - r * 0.4); g.lineTo(x + r * 0.2, y - r * 0.7); g.lineTo(x + r, y + r * 0.6); g.closePath(); g.fill(); g.strokeStyle = 'rgba(230,170,100,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - r * 0.6, y - r * 0.4); g.lineTo(x + r * 0.2, y - r * 0.7); g.stroke(); }
    else if (T.id === 'ice') { const col = ['#a8c4d8', '#c4d8e6', '#dceaf4', '#f2f8fc'][k]; g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r * 1.2, r * 0.6, 0, Math.PI, 0); g.lineTo(x + r * 1.2, y + r); g.lineTo(x - r * 1.2, y + r); g.closePath(); g.fill(); g.strokeStyle = 'rgba(90,130,170,0.5)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, r * 1.2, r * 0.6, 0, Math.PI, 0); g.stroke(); }
    else if (T.id === 'volcano') { const col = ['#0a0606', '#120c0a', '#1a1210', '#221814'][k]; g.fillStyle = col; g.beginPath(); g.moveTo(x - r, y + r * 0.6); g.lineTo(x - r * 0.3, y - r * 0.9); g.lineTo(x + r * 0.1, y - r * 0.3); g.lineTo(x + r * 0.5, y - r * 1.1); g.lineTo(x + r, y + r * 0.6); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,110,30,0.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - r * 0.3, y - r * 0.9); g.lineTo(x + r * 0.1, y - r * 0.3); g.lineTo(x + r * 0.5, y - r * 1.1); g.stroke(); }
    else { const col = ['#04100e', '#08201a', '#0e3026', '#164234'][k]; g.strokeStyle = col; g.lineWidth = 6 + rr * 6; g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x + 10, y, x - 10, y - r * 0.6, x + 4, y - r * 1.4); g.stroke(); }
  }
  return c;
}
function buildSide(R, T) {
  const list = [];
  for (const sx of [-1, 1]) {
    for (let y = -W.ah / 2 + 0.6; y < W.ah / 2 + 1; y += 1.1 + R() * 1.0) {
      const r = 0.8 + R() * 0.9;
      const k = T.id === 'desert' ? (R() < 0.25 ? 'ruin' : 'rock') : T.id === 'ice' ? (R() < 0.35 ? 'crystal' : 'rock') : T.id === 'volcano' ? (R() < 0.45 ? 'basaltcol' : 'rock') : T.id === 'ocean' ? (R() < 0.45 ? 'coralS' : 'rock') : 'rock';
      list.push({ k, x: sx * (W.aw / 2 + 0.35 + r * 0.6), y, r, h: 0.6 + R() * 1.2, ph: R() });
      if (R() < 0.7) list.push({ k: { forest: 'fern', desert: 'shrub', ice: 'snowmound', volcano: 'ember', ocean: 'kelp' }[T.id], x: sx * (W.aw / 2 + 0.2 + R() * 0.5), y: y + 0.5, r: 0.6 + R() * 0.5, ph: R() });
    }
    const big = { forest: 'trunk', desert: 'ruinbig', ice: 'pine', volcano: 'basaltbig', ocean: 'coralbig' }[T.id];
    list.push({ k: big, x: sx * (W.aw / 2 + 1.6), y: -W.ah / 2 + 0.4, r: 1.1, h: 7, ph: R() });
    list.push({ k: big, x: sx * (W.aw / 2 + 1.9), y: W.ah / 2 - 1.5, r: 1.0, h: 6, ph: R() });
  }
  return list;
}

// ---------------- vẽ môi trường mỗi khung ----------------
function drawEnvBack() {
  ensureEnv();
  const S = cam.S, m = MARG, T = GFX.T;
  ctx.fillStyle = T.bg; ctx.fillRect(0, 0, VW, VH);
  let [sx, sy] = W2S(-W.aw / 2 - m, -W.ah / 2 - m);
  ctx.drawImage(GFX.ground, sx, sy, (W.aw + 2 * m) * S, (W.ah + 2 * m) * S * K);
  if (T.ray && T.id !== 'ocean') {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const s of GFX.spots) { const [x, y] = W2S(s.x, s.y); const a = 0.06 + 0.035 * Math.sin(W.time * 0.02 + s.ph); const R2 = s.r * S; const g = ctx.createRadialGradient(x, y, 0, x, y, R2); g.addColorStop(0, `rgba(${T.ray},${a})`); g.addColorStop(1, `rgba(${T.ray},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, R2, R2 * K, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  if (T.id === 'ocean') {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(120,230,220,0.06)'; ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const x0 = ((i * 97 + W.time * 0.3) % (VW + 200)) - 100, y0 = (i * 53) % VH; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.bezierCurveTo(x0 + 30, y0 + 10 * Math.sin(W.time * 0.02 + i), x0 + 60, y0 - 10, x0 + 90, y0 + 6); ctx.stroke(); }
    ctx.restore();
  }
  const [ax, ay] = W2S(-W.aw / 2 - m, -W.ah / 2), [bx, by] = W2S(W.aw / 2 + m, -W.ah / 2 + 3.2);
  const sg = ctx.createLinearGradient(0, ay, 0, by); sg.addColorStop(0, 'rgba(0,0,0,0.5)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sg; ctx.fillRect(ax, ay, bx - ax, by - ay);
  [sx, sy] = W2S(-W.aw / 2 - m, -W.ah / 2, CLIFF_H + TOP_H);
  ctx.drawImage(GFX.cliff, sx, sy, (W.aw + 2 * m) * S, (CLIFF_H + TOP_H) * S);
}
function drawEnvFront() {
  const S = cam.S, m = MARG, T = GFX.T;
  const [sx, sy] = W2S(-W.aw / 2 - m, W.ah / 2 + 1.3, FRONT_H);
  ctx.drawImage(GFX.front, sx, sy, (W.aw + 2 * m) * S, (FRONT_H + 1.5) * S);
  ctx.save(); ctx.globalCompositeOperation = T.id === 'ice' ? 'source-over' : 'lighter';
  for (const f of GFX.motes) {
    const t = W.time * 0.01 + f.ph;
    let x, y, z;
    if (T.mote === 'snow') { const fall = (W.time * 0.012 + f.ph * 3) % 4.5; x = f.x + Math.sin(t * 1.5) * 0.8 + W.time * 0.004; y = f.y; z = 4.4 - fall; x = ((x + W.aw / 2) % W.aw + W.aw) % W.aw - W.aw / 2; }
    else if (T.mote === 'ember') { const rise = (W.time * 0.01 + f.ph * 3) % 4.5; x = f.x + Math.sin(t * 2) * 0.5; y = f.y; z = rise; }
    else if (T.mote === 'bubble') { const rise = (W.time * 0.008 + f.ph * 3) % 5; x = f.x + Math.sin(t * 3) * 0.2; y = f.y; z = rise; }
    else if (T.mote === 'sand') { x = ((f.x + W.time * 0.06 + W.aw / 2) % W.aw + W.aw) % W.aw - W.aw / 2; y = f.y + Math.sin(t) * 0.5; z = f.z * 0.5; }
    else { x = f.x + Math.sin(t * 1.3) * 1.2; y = f.y + Math.cos(t * 0.9) * 0.8; z = f.z + Math.sin(t * 2.1) * 0.3; }
    const [px, py] = W2S(x, y, z);
    if (px < -20 || px > VW + 20 || py < -20 || py > VH + 20) continue;
    if (T.mote === 'fly') {
      if (f.k === 0) { const a = Math.max(0, Math.sin(t * 4 + f.ph * 3)); const g = ctx.createRadialGradient(px, py, 0, px, py, 10); g.addColorStop(0, `rgba(220,255,120,${0.85 * a})`); g.addColorStop(1, 'rgba(220,255,120,0)'); ctx.fillStyle = g; ctx.fillRect(px - 10, py - 10, 20, 20); ctx.fillStyle = `rgba(255,255,210,${a})`; ctx.fillRect(px - 1, py - 1, 2, 2); }
      else { ctx.fillStyle = `rgba(255,240,200,${0.18 + 0.12 * Math.sin(t * 3)})`; ctx.fillRect(px, py, 2, 2); }
    } else if (T.mote === 'snow') { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(px, py, f.k ? 2.2 : 1.4, 0, TAU); ctx.fill(); }
    else if (T.mote === 'ember') { const a = 0.6 + 0.4 * Math.sin(t * 6); ctx.fillStyle = `rgba(255,${120 + (f.k ? 80 : 0)},40,${a})`; ctx.fillRect(px - 1.5, py - 1.5, 3, 3); }
    else if (T.mote === 'bubble') { ctx.strokeStyle = 'rgba(170,240,240,0.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(px, py, f.k ? 3 : 2, 0, TAU); ctx.stroke(); }
    else if (T.mote === 'sand') { ctx.strokeStyle = 'rgba(255,230,180,0.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 14, py + 1); ctx.stroke(); }
  }
  ctx.restore();
}
function drawLightRays() {
  const T = GFX.T;
  if (T.id === 'volcano') { const g = ctx.createLinearGradient(0, VH * 0.5, 0, VH); g.addColorStop(0, 'rgba(255,80,10,0)'); g.addColorStop(1, `rgba(255,80,10,${0.16 + 0.04 * Math.sin(W.time * 0.05)})`); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); return; }
  if (!T.ray) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const par = cam.x * cam.S * 0.25, str = T.id === 'ocean' ? 0.07 : T.id === 'desert' ? 0.045 : T.id === 'ice' ? 0.035 : 0.055;
  for (const r of GFX.rays) {
    const a = 0.75 + 0.25 * Math.sin(W.time * 0.012 + r.ph);
    const x0 = ((r.u * (VW + 400) - par) % (VW + 400) + VW + 400) % (VW + 400) - 300;
    const dx = T.id === 'ocean' ? VH * 0.1 : VH * 0.55, w0 = r.w, w1 = r.w * 1.9;
    const g = ctx.createLinearGradient(x0, 0, x0 + dx, VH); g.addColorStop(0, `rgba(${T.ray},${str * a})`); g.addColorStop(0.6, `rgba(${T.ray},${str * 0.4 * a})`); g.addColorStop(1, `rgba(${T.ray},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, -10); ctx.lineTo(x0 + w0, -10); ctx.lineTo(x0 + dx + w1, VH); ctx.lineTo(x0 + dx, VH); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawSideItem(d) {
  const S = cam.S;
  switch (d.k) {
    case 'rock': {
      const col = { forest: '#6f7766', desert: d.ph < 0.5 ? '#c2844c' : '#a8704a', ice: '#8a9cb0', volcano: '#3a302c', ocean: '#2a4a54' }[GFX.T.id];
      const cap = { forest: '#5e9a3a', desert: null, ice: '#f2f8fc', volcano: null, ocean: '#3a8a6a' }[GFX.T.id];
      drawShadow(d.x + 0.3, d.y + 0.2, d.r * 1.1, 0.4);
      drawBlob(d.x, d.y, d.h * 0.5, d.r, col, { squash: 0.55 + d.h * 0.25 });
      if (cap) { const [x, y] = W2S(d.x, d.y, d.h * 0.5); const R2 = d.r * S; ctx.fillStyle = cap; ctx.beginPath(); ctx.ellipse(x - R2 * 0.1, y - R2 * (0.32 + d.h * 0.1), R2 * 0.72, R2 * 0.24, -0.1, 0, TAU); ctx.fill(); ctx.strokeStyle = darkHex(cap, 0.55); ctx.lineWidth = 1.5; ctx.stroke(); }
      break;
    }
    case 'fern': case 'shrub': case 'kelp': {
      const [x, y] = W2S(d.x, d.y); const L = d.r * S * (d.k === 'kelp' ? 1.8 : 1); const sway = Math.sin(W.time * 0.03 + d.ph * 6) * (d.k === 'kelp' ? 0.25 : 0.08);
      ctx.lineCap = 'round';
      const cols = d.k === 'fern' ? ['#3e7a2c', '#5a9a3c'] : d.k === 'shrub' ? ['#7a5a32', '#9a7442'] : ['#1f5a48', '#2a7058'];
      for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * (d.k === 'kelp' ? 0.2 : 0.42) + sway; ctx.strokeStyle = '#0c1408'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * L * 0.6, y + Math.sin(a) * L * 0.9, x + Math.cos(a) * L * 1.1, y + Math.sin(a) * L * 0.7); ctx.stroke(); ctx.strokeStyle = cols[k % 2]; ctx.lineWidth = 3; ctx.stroke(); }
      break;
    }
    case 'snowmound': { const [x, y] = W2S(d.x, d.y); const R2 = d.r * S; ctx.fillStyle = '#f2f8fc'; ctx.beginPath(); ctx.ellipse(x, y, R2, R2 * 0.45, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#8ab0cc'; ctx.lineWidth = 2; ctx.stroke(); break; }
    case 'ember': { const [x, y] = W2S(d.x, d.y); glowAt(d.x, d.y, 0.1, d.r, '#ff6a1a', 0.3 + 0.15 * Math.sin(W.time * 0.1 + d.ph * 9)); ctx.fillStyle = '#ff8a2e'; ctx.beginPath(); ctx.ellipse(x, y, 4, 2, 0, 0, TAU); ctx.fill(); break; }
    case 'trunk': {
      drawShadow(d.x + 0.6, d.y + 0.4, d.r * 1.8, 0.45);
      drawCylinder(d.x, d.y, d.r, d.h, '#4a3420');
      const [bx, by] = W2S(d.x, d.y, 0); const R2 = d.r * S;
      ctx.strokeStyle = 'rgba(20,12,4,0.6)'; ctx.lineWidth = 2; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(bx + i * R2 * 0.35, by); ctx.lineTo(bx + i * R2 * 0.3, by - d.h * S); ctx.stroke(); }
      canopy(d.x, d.y, d.h, 2.6, d.ph);
      break;
    }
    case 'pine': {
      drawShadow(d.x + 0.6, d.y + 0.4, 1.8, 0.4); drawCylinder(d.x, d.y, 0.35, 1.5, '#4a3420');
      for (let k = 0; k < 4; k++) { const [x, y] = W2S(d.x, d.y, 1.5 + k * 1.2); const w = (2.2 - k * 0.45) * S, h = 1.7 * S; ctx.fillStyle = '#1f4a52'; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#0c2228'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#f2f8fc'; ctx.beginPath(); ctx.moveTo(x - w * 0.6, y - h * 0.35); ctx.lineTo(x, y - h); ctx.lineTo(x + w * 0.45, y - h * 0.4); ctx.closePath(); ctx.fill(); }
      break;
    }
    case 'crystal': {
      drawShadow(d.x, d.y, d.r, 0.35); const [x, y] = W2S(d.x, d.y); const R2 = d.r * S;
      for (const [ox, hh, w] of [[-0.4, 1.4, 0.35], [0.15, 2.0, 0.45], [0.55, 1.1, 0.3]]) { const bx = x + ox * R2; ctx.fillStyle = '#bfe6ff'; ctx.beginPath(); ctx.moveTo(bx - w * R2, y); ctx.lineTo(bx - w * R2 * 0.7, y - hh * R2 * 0.8); ctx.lineTo(bx, y - hh * R2); ctx.lineTo(bx + w * R2 * 0.7, y - hh * R2 * 0.8); ctx.lineTo(bx + w * R2, y); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#7fb2d4'; ctx.beginPath(); ctx.moveTo(bx, y - hh * R2); ctx.lineTo(bx + w * R2 * 0.7, y - hh * R2 * 0.8); ctx.lineTo(bx + w * R2, y); ctx.lineTo(bx, y); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#2a5a80'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx - w * R2, y); ctx.lineTo(bx - w * R2 * 0.7, y - hh * R2 * 0.8); ctx.lineTo(bx, y - hh * R2); ctx.lineTo(bx + w * R2 * 0.7, y - hh * R2 * 0.8); ctx.lineTo(bx + w * R2, y); ctx.stroke(); }
      break;
    }
    case 'ruin': case 'ruinbig': {
      const h = d.k === 'ruinbig' ? 5 : 1.4 + d.ph * 1.6, r = d.k === 'ruinbig' ? 0.9 : 0.55;
      drawShadow(d.x + 0.5, d.y + 0.3, r * 1.6, 0.4); drawCylinder(d.x, d.y, r, h, '#d8b88a');
      const [x, y] = W2S(d.x, d.y, h); ctx.strokeStyle = 'rgba(106,74,42,0.55)'; ctx.lineWidth = 1.5; const [bx, by] = W2S(d.x, d.y, 0); for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(bx + k * r * S * 0.45, by); ctx.lineTo(x + k * r * S * 0.45, y); ctx.stroke(); }
      if (d.k === 'ruinbig') { ctx.fillStyle = '#e8cc9e'; ctx.fillRect(x - r * S * 1.3, y - 12, r * S * 2.6, 14); ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 2; ctx.strokeRect(x - r * S * 1.3, y - 12, r * S * 2.6, 14); }
      break;
    }
    case 'basaltcol': case 'basaltbig': {
      const n = d.k === 'basaltbig' ? 4 : 2;
      drawShadow(d.x + 0.4, d.y + 0.3, d.r * 1.4, 0.45);
      for (let i = 0; i < n; i++) drawCylinder(d.x + (i - (n - 1) / 2) * 0.6, d.y + (i % 2) * 0.3, 0.38, (d.k === 'basaltbig' ? 4 : 1.4) + ((i * 7 + d.ph * 10) % 3) * 0.6, '#2e2624');
      break;
    }
    case 'coralS': case 'coralbig': {
      const big = d.k === 'coralbig'; const col = ['#e86aa0', '#ff9a5a', '#a86aff', '#5ad8c8'][Math.floor(d.ph * 4)];
      drawShadow(d.x, d.y, d.r * (big ? 1.6 : 1), 0.35);
      const [x, y] = W2S(d.x, d.y); const L = d.r * S * (big ? 2.4 : 1.2);
      ctx.lineCap = 'round';
      const br = (x0, y0, a, len, w, depth) => { const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len; ctx.strokeStyle = darkHex(col, 0.6); ctx.lineWidth = w + 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); if (depth > 0) { br(x1, y1, a - 0.45, len * 0.7, w * 0.75, depth - 1); br(x1, y1, a + 0.4, len * 0.65, w * 0.75, depth - 1); } };
      br(x, y, -Math.PI / 2 + Math.sin(W.time * 0.02 + d.ph * 5) * 0.05, L * 0.45, big ? 9 : 5, big ? 3 : 2);
      if (GFX.T.id === 'ocean') glowAt(d.x, d.y, 1, d.r * (big ? 1.6 : 0.8), col, 0.25);
      break;
    }
  }
}
function canopy(x, y, h, r, ph) {
  const R = seeded(Math.round(ph * 1e6) + 7);
  const layers = [[0, 0, 1.0, '#16290f'], [-0.35, 0.25, 0.8, '#22401a'], [0.35, 0.35, 0.72, '#2e5622'], [-0.1, 0.62, 0.55, '#3f7029'], [0.12, 0.82, 0.34, '#5c9238']];
  for (const [dx, dz, rm, col] of layers) {
    const [sx, sy] = W2S(x + dx * r, y, h + dz * r);
    ctx.save(); ctx.translate(0, 0);
    const n = 10; const rr = r * rm * cam.S;
    const pts = []; for (let k = 0; k < n; k++) { const a = (k / n) * TAU + R() * 0.3; const q = rr * (0.78 + R() * 0.3); pts.push([sx + Math.cos(a) * q, sy + Math.sin(a) * q * 0.7]); }
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let k = 0; k < n; k++) { const p1 = pts[k], p2 = pts[(k + 1) % n]; const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2; ctx.quadraticCurveTo(mx + (mx - sx) * 0.3, my + (my - sy) * 0.3, p2[0], p2[1]); }
    ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = darkHex(col, 0.62); ctx.lineWidth = 2.2; ctx.stroke();
    ctx.restore();
  }
}

// ---------------- vfx thuần hình ảnh ----------------
function vfx(o) { (GFX.vfx || (GFX.vfx = [])).push(Object.assign({ t: 0 }, o)); }
function samplePoint(s) {
  switch (s.t) {
    case 'c': { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * s.r; return { x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d }; }
    case 'cone': { const a = s.dir + (Math.random() - 0.5) * s.ang, d = Math.sqrt(Math.random()) * s.len; return { x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d }; }
    case 'rect': { const u = Math.random() * s.len, v = (Math.random() - 0.5) * s.w; return { x: s.x + Math.cos(s.dir) * u - Math.sin(s.dir) * v, y: s.y + Math.sin(s.dir) * u + Math.cos(s.dir) * v }; }
    case 'ring': { const a = Math.random() * TAU, d = s.r0 + Math.random() * (s.r1 - s.r0); return { x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d }; }
    case 'multi': return samplePoint(pick(s.s));
  }
  return { x: 0, y: 0 };
}
function shapeArea(s) { return s.t === 'c' ? s.r * s.r * 3.14 : s.t === 'cone' ? s.len * s.len * s.ang * 0.5 : s.t === 'rect' ? s.len * s.w : s.t === 'ring' ? (s.r1 * s.r1 - s.r0 * s.r0) * 3.14 : 6; }
function zoneSpawn(z, k, base, o) { const rate = Math.max(1, Math.round(base / Math.min(8, 0.5 + shapeArea(z.shape) * 0.08))); if (W.time % rate === 0) { const q = samplePoint(z.shape); vfx(Object.assign({ k, x: q.x, y: q.y }, o)); } }
function drawZonesV() {
  for (const z of W.zones) {
    if (z.alpha === 0 || z.hidden) continue;
    const fade = z.life != null && z.life < 40 ? z.life / 40 : 1;
    const outline = (fill, rim, rimW = 2) => { ctx.beginPath(); shapePath(z.shape, 1); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = rim; ctx.lineWidth = rimW + 5; ctx.globalAlpha = 0.25 * fade; ctx.stroke(); ctx.globalAlpha = fade; ctx.lineWidth = rimW; ctx.stroke(); ctx.globalAlpha = 1; };
    if (z.status === 'poison' || z.kind === 'thorn') {
      const armed = z.armed !== false;
      outline(`rgba(70,22,98,${0.45 * fade * (armed ? 1 : 0.6)})`, '#e8beff');
      ctx.beginPath(); shapePath(z.shape, 0.72); ctx.fillStyle = `rgba(150,70,200,${0.2 * fade})`; ctx.fill();
      if (z.kind === 'thorn' && armed) drawThorns(z.shape);
      zoneSpawn(z, 'bub', 14, { r: 0.06 + Math.random() * 0.1, life: 50, col: '190,110,240', rim: '245,215,255' });
      zoneSpawn(z, 'smoke', 40, { r: 0.35, life: 90, vx: (Math.random() - 0.5) * 0.01, col: '160,90,210' });
      continue;
    }
    if (z.kind === 'mud') {
      outline(`rgba(52,36,20,${0.82 * fade})`, '#7a5a34', 3);
      ctx.beginPath(); shapePath(z.shape, 0.62); ctx.fillStyle = `rgba(30,20,10,${0.55 * fade})`; ctx.fill();
      if (z.shape.t === 'c') { const [x, y] = W2S(z.shape.x - z.shape.r * 0.3, z.shape.y - z.shape.r * 0.3); ctx.fillStyle = `rgba(200,180,140,${0.2 * fade})`; ctx.beginPath(); ctx.ellipse(x, y, z.shape.r * cam.S * 0.35, z.shape.r * cam.S * K * 0.15, -0.3, 0, TAU); ctx.fill(); }
      zoneSpawn(z, 'ring2', 40, { r: 0.1, life: 30, col: '150,120,80' });
      continue;
    }
    if (z.fire || z.kind === 'lava') {
      const t = W.time * 0.08;
      outline(`rgba(70,16,4,${0.9 * fade})`, '#ff8a2e', 2.5);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath(); shapePath(z.shape, 0.82); ctx.fillStyle = `rgba(255,90,16,${(0.55 + 0.12 * Math.sin(t)) * fade})`; ctx.fill();
      ctx.beginPath(); shapePath(z.shape, 0.45); ctx.fillStyle = `rgba(255,210,120,${(0.45 + 0.15 * Math.sin(t * 1.3)) * fade})`; ctx.fill();
      ctx.restore();
      zoneSpawn(z, 'bub', 16, { r: 0.12, life: 30, col: '255,150,40', rim: '255,230,160' });
      zoneSpawn(z, 'emberv', 10, { life: 50 });
      continue;
    }
    if (z.ice || z.kind === 'icefloor') {
      outline(`rgba(190,230,255,${0.6 * fade})`, '#7ab4d8', 2);
      if (z.shape.t === 'c' || z.shape.t === 'rect') { const q = z.shape.t === 'c' ? { x: z.shape.x, y: z.shape.y } : { x: z.shape.x + Math.cos(z.shape.dir) * z.shape.len / 2, y: z.shape.y + Math.sin(z.shape.dir) * z.shape.len / 2 }; const [x, y] = W2S(q.x, q.y); ctx.strokeStyle = `rgba(255,255,255,${0.85 * fade})`; ctx.lineWidth = 2.5; for (const o of [-14, 6]) { ctx.beginPath(); ctx.moveTo(x + o - 18, y + 6); ctx.lineTo(x + o + 10, y - 6); ctx.stroke(); } }
      continue;
    }
    if (z.kind === 'sink') {
      outline(`rgba(110,80,40,${0.55 * fade})`, '#6a4a22', 2);
      if (z.shape.t === 'c') { const [x, y] = W2S(z.shape.x, z.shape.y); ctx.strokeStyle = 'rgba(70,45,20,0.6)'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const r = z.shape.r * cam.S * (0.3 + i * 0.25); ctx.beginPath(); ctx.ellipse(x, y, r, r * K, 0, W.time * 0.03 * (i + 1), W.time * 0.03 * (i + 1) + 4); ctx.stroke(); } }
      continue;
    }
    if (z.kind === 'campfire') {
      const q = z.shape; ctx.beginPath(); shapePath(q, 1); ctx.fillStyle = 'rgba(255,150,50,0.14)'; ctx.fill();
      drawCampfire(q.x, q.y, 1);
      continue;
    }
    if (z.kind === 'elec') {
      outline(`rgba(255,226,74,${0.12 * fade})`, '#ffe24a', 1.5);
      const s = z.shape; if (s.t === 'rect') { ctx.strokeStyle = `rgba(255,250,180,${0.9 * fade})`; ctx.lineWidth = 2; ctx.beginPath(); for (let u = 0; u <= s.len; u += 0.6) { const v = (Math.random() - 0.5) * s.w * 0.8; const [x, y] = W2S(s.x + Math.cos(s.dir) * u - Math.sin(s.dir) * v, s.y + Math.sin(s.dir) * u + Math.cos(s.dir) * v, 0.1); if (u === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); }
      continue;
    }
    drawZonesOne(z);
  }
}
function drawThorns(s) {
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.3, d = s.t === 'c' ? s.r * (0.3 + (i % 3) * 0.25) : 0.5; const x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d; const [bx, by] = W2S(x, y, 0), [tx, ty] = W2S(x, y, 0.6); ctx.fillStyle = '#d8c8e8'; ctx.beginPath(); ctx.moveTo(bx - 5, by); ctx.lineTo(tx, ty); ctx.lineTo(bx + 5, by); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#8a6aa8'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.lineTo(bx + 5, by); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#2a0a3a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(bx - 5, by); ctx.lineTo(tx, ty); ctx.lineTo(bx + 5, by); ctx.stroke(); }
}
function drawZonesOne(z) { const saved = W.zones; W.zones = [z]; drawZones(); W.zones = saved; }
function drawCampfire(x, y, sc) {
  const [sx, sy] = W2S(x, y, 0); const U = cam.S * sc;
  ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 0.14 * U; ctx.lineCap = 'round'; for (const a of [-0.5, 0.5, 0]) { ctx.beginPath(); ctx.moveTo(sx - Math.cos(a) * 0.45 * U, sy + 4); ctx.lineTo(sx + Math.cos(a) * 0.45 * U, sy - 2); ctx.stroke(); }
  for (let i = 0; i < 3; i++) { const f = 0.7 + 0.3 * Math.sin(W.time * 0.35 + i * 2); const h = (0.75 - i * 0.18) * U * f, w = (0.3 - i * 0.07) * U; ctx.fillStyle = ['#ff5a1a', '#ff9a2e', '#ffe08a'][i]; ctx.beginPath(); ctx.moveTo(sx - w, sy); ctx.quadraticCurveTo(sx - w * 0.8, sy - h * 0.6, sx, sy - h); ctx.quadraticCurveTo(sx + w * 0.8, sy - h * 0.6, sx + w, sy); ctx.closePath(); ctx.fill(); }
  glowAt(x, y, 0.4, 2.2 * sc, '#ff9a2e', 0.4);
}
function updateDrawVfx(layer) {
  const L = GFX.vfx || [];
  for (const v of L) {
    const a = 1 - v.t / v.life, k = v.t / v.life;
    const l1 = v.k === 'smoke' || v.k === 'slash' || v.k === 'chargeP' || v.k === 'spark' || v.k === 'flash' || v.k === 'emberv' || v.k === 'shock' || v.k === 'muzzle';
    if ((layer === 1) !== l1) continue;
    switch (v.k) {
      case 'bub': { const z = k * 0.6, r = v.r * (0.6 + 0.8 * k); const [x, y] = W2S(v.x, v.y, z); const R2 = Math.max(1.5, r * cam.S); ctx.fillStyle = `rgba(${v.col},${0.6 * a})`; ctx.beginPath(); ctx.arc(x, y, R2, 0, TAU); ctx.fill(); ctx.strokeStyle = `rgba(${v.rim},${0.9 * a})`; ctx.lineWidth = 1.2; ctx.stroke(); ctx.fillStyle = `rgba(255,255,255,${0.7 * a})`; ctx.fillRect(x - R2 * 0.4, y - R2 * 0.5, 2, 2); break; }
      case 'ring2': { const [x, y] = W2S(v.x, v.y, 0.05); ctx.strokeStyle = `rgba(${v.col},${a})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y, v.r * cam.S * (1 + v.t / 15), v.r * cam.S * K * (1 + v.t / 15), 0, 0, TAU); ctx.stroke(); break; }
      case 'smoke': { const [x, y] = W2S(v.x + (v.vx || 0) * v.t, v.y, 0.2 + k * 2.2); const R2 = v.r * (1 + k * 1.6) * cam.S; const g = ctx.createRadialGradient(x, y, 0, x, y, R2); g.addColorStop(0, `rgba(${v.col},${0.24 * Math.sin(Math.PI * k)})`); g.addColorStop(1, `rgba(${v.col},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R2, 0, TAU); ctx.fill(); break; }
      case 'emberv': { const [x, y] = W2S(v.x + Math.sin(v.t * 0.2) * 0.1, v.y, k * 1.8); ctx.fillStyle = `rgba(255,${150 + 80 * a},60,${a})`; ctx.fillRect(x - 1.5, y - 1.5, 3, 3); break; }
      case 'dust': { const [x, y] = W2S(v.x, v.y, 0.1 + k * 0.35); const R2 = v.r * (0.6 + k * 1.4) * cam.S; ctx.fillStyle = `rgba(${v.col || '150,128,90'},${0.42 * (1 - k)})`; ctx.beginPath(); ctx.ellipse(x, y, R2, R2 * 0.7, 0, 0, TAU); ctx.fill(); break; }
      case 'crack': { const [x, y] = W2S(v.x, v.y); ctx.strokeStyle = `rgba(20,12,6,${0.75 * a})`; ctx.lineWidth = 3; for (const s of v.segs) { ctx.beginPath(); ctx.moveTo(x + s[0] * cam.S, y + s[1] * cam.S * K); ctx.lineTo(x + s[2] * cam.S, y + s[3] * cam.S * K); ctx.stroke(); } break; }
      case 'rubble': { v.z = Math.max(0, (v.z || 0) + v.vz / 60); v.vz -= 0.4; v.x += v.vx / 60; v.y += v.vy / 60; if (v.z <= 0) { v.vz *= -0.3; v.vx *= 0.6; v.vy *= 0.6; } const [x, y] = W2S(v.x, v.y, v.z); ctx.fillStyle = v.col; ctx.strokeStyle = '#1a120a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x, y - 4); ctx.lineTo(x + 4, y + 1); ctx.lineTo(x, y + 4); ctx.closePath(); ctx.globalAlpha = Math.min(1, a * 2); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; break; }
      case 'slash': drawSlashArc(v, a); break;
      case 'spark': { const d0 = v.sp * v.t * 0.06, d1 = d0 + v.len * a; const [x0, y0] = W2S(v.x + Math.cos(v.a) * d0, v.y + Math.sin(v.a) * d0, v.z), [x1, y1] = W2S(v.x + Math.cos(v.a) * d1, v.y + Math.sin(v.a) * d1, v.z + v.vz * k); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(v.col, a); ctx.lineWidth = v.w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore(); break; }
      case 'flash': { const [x, y] = W2S(v.x, v.y, v.z); const R2 = v.r * cam.S * (0.6 + k); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(v.col, a); ctx.beginPath(); for (let i = 0; i < 8; i++) { const ang = (i / 8) * TAU + v.rot, rr = i % 2 ? R2 * 0.3 : R2; ctx.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr); } ctx.closePath(); ctx.fill(); ctx.restore(); break; }
      case 'shock': { const [x, y] = W2S(v.x, v.y); const r = v.r * (0.25 + 0.75 * Math.sqrt(k)) * cam.S; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(v.col, 0.9 * a); ctx.lineWidth = 3 + 9 * a; ctx.beginPath(); ctx.ellipse(x, y, r, r * K, 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = `rgba(255,255,255,${0.7 * a})`; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); break; }
      case 'muzzle': { const [x, y] = W2S(v.x, v.y, 0.8); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.rotate(Math.atan2(Math.sin(v.a) * K, Math.cos(v.a))); ctx.fillStyle = rgba(v.col, a); ctx.beginPath(); ctx.moveTo(0, -6 * a); ctx.lineTo(28 * (0.6 + a), 0); ctx.lineTo(0, 6 * a); ctx.closePath(); ctx.fill(); ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(0, 0, 6 * a, 0, TAU); ctx.fill(); ctx.restore(); break; }
      case 'chargeP': { const ang = v.a + k * 2.2; const d = v.d * (1 - k); const [x, y] = W2S(v.cx + Math.cos(ang) * d, v.cy + Math.sin(ang) * d, v.cz + (1 - k) * 0.4); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(v.col, 0.9 * (0.3 + k)); ctx.beginPath(); ctx.arc(x, y, 2 + k * 2, 0, TAU); ctx.fill(); ctx.restore(); break; }
      case 'ghost': drawGhost(v, a); break;
    }
    v.t++;
  }
  if (layer === 1) GFX.vfx = L.filter((v) => v.t < v.life);
}

// ---------------- tấn công & trúng đòn ----------------
const CHARGE_COL = ['#e8f4ff', '#ffe066', '#ff9a2e', '#ff3b2e'];
function weaponCol(p, lvl) { if (lvl >= 1) return CHARGE_COL[lvl]; const e = p.st.elem; return e ? EL_COL[e] : '#e8f6ff'; }
function onWeaponStrike(p, a, shape) {
  const lvl = a.lvl || 0;
  switch (a.fx) {
    case 'gs': vfx({ k: 'slash', x: p.x, y: p.y, a0: p.face - 1.0, a1: p.face + 1.05, r0: 0.55, r1: 2.75 + lvl * 0.15, col: weaponCol(p, lvl), lvl, life: 14 }); shake([2, 3, 5, 8][lvl]); kick(p.face, [3, 4, 7, 10][lvl]); if (lvl >= 2) groundImpact(p.x + Math.cos(p.face) * 2.2, p.y + Math.sin(p.face) * 2.2, 1.6 + lvl * 0.4, CHARGE_COL[lvl]); break;
    case 'gsE': { vfx({ k: 'slash', x: p.x, y: p.y, a0: p.face - 0.25, a1: p.face + 0.25, r0: 0.4, r1: 6.5, col: '#ff6a3a', lvl: 3, life: 18 }); shake(12); kick(p.face, 14); for (let d = 1; d <= 6; d += 1) { const x = p.x + Math.cos(p.face) * d, y = p.y + Math.sin(p.face) * d; later(null, d * 2, () => groundImpact(x, y, 1.1, '#ffb347', true)); } break; }
    case 'hm': { vfx({ k: 'slash', x: p.x, y: p.y, a0: p.face - 0.9, a1: p.face + 0.3, r0: 0.6, r1: 2.4, col: weaponCol(p, lvl), lvl, life: 12 }); shake([3, 4, 6, 9][lvl]); kick(Math.PI / 2, [3, 4, 6, 10][lvl]); const c = shape.t === 'c' ? shape : { x: p.x + Math.cos(p.face) * 2, y: p.y + Math.sin(p.face) * 2 }; groundImpact(c.x, c.y, 1.4 + lvl * 0.6, CHARGE_COL[lvl], lvl >= 2); break; }
    case 'hmE': { shake(14); kick(Math.PI / 2, 14); groundImpact(shape.x, shape.y, 4, '#ffd27a', true); vfx({ k: 'shock', x: shape.x, y: shape.y, r: 5.5, col: '#ffe08a', life: 26 }); break; }
    case 'db': { const s = a.side || 1; vfx({ k: 'slash', x: p.x, y: p.y, a0: p.face - 0.9 * s, a1: p.face + 0.9 * s, r0: 0.9, r1: 2.2, col: weaponCol(p, 0), lvl: 0, life: 9, thin: true }); shake(1.2); kick(p.face, 2); break; }
    case 'dbE': { vfx({ k: 'slash', x: p.x, y: p.y, a0: p.face + p.atkT * 0.5, a1: p.face + p.atkT * 0.5 + 2.6, r0: 1.0, r1: 2.3, col: weaponCol(p, 0), lvl: 1, life: 10, thin: true }); shake(1.6); break; }
    default: slashFx(shape, '#ffffff');
  }
}
function groundImpact(x, y, r, col, rubble) {
  vfx({ k: 'shock', x, y, r, col: col || '#ffe08a', life: 20 });
  const segs = []; for (let i = 0; i < 7; i++) { let a = (i / 7) * TAU + Math.random() * 0.5, px = 0, py = 0; for (let k = 0; k < 3; k++) { const nx = px + Math.cos(a) * r * 0.3, ny = py + Math.sin(a) * r * 0.3; segs.push([px, py, nx, ny]); px = nx; py = ny; a += (Math.random() - 0.5) * 0.8; } }
  vfx({ k: 'crack', x, y, segs, life: 140 });
  const pal = { forest: '#6a5030', desert: '#c29a5e', ice: '#dceefa', volcano: '#4a3a34', ocean: '#3a6a74' }[GFX.T ? GFX.T.id : 'forest'];
  const n = rubble ? 12 : 6; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = 2 + Math.random() * 5; vfx({ k: 'rubble', x, y, z: 0.1, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: 3 + Math.random() * 4, col: pal, life: 50 }); }
  for (let i = 0; i < 6; i++) vfx({ k: 'dust', x: x + rand(-r, r) * 0.6, y: y + rand(-r, r) * 0.4, r: 0.4 + Math.random() * 0.3, life: 34 });
}
function hitFx(x, y, z, o) {
  const weak = o.hz >= 1.35, hard = o.hz <= 0.55;
  const col = hard ? '#ffe7a0' : weak ? '#ffb347' : '#ffffff';
  const n = weak ? 10 : hard ? 8 : 6;
  for (let i = 0; i < n; i++) { const a = o.dir + (Math.random() - 0.5) * 1.6; vfx({ k: 'spark', x, y, z: z + 0.2, a, sp: 3 + Math.random() * 3, len: 0.4 + Math.random() * 0.6, vz: Math.random() * 0.6, w: weak ? 3 : 2, col, life: 10 + Math.random() * 6 }); }
  vfx({ k: 'flash', x, y, z: z + 0.2, r: weak ? 0.9 : 0.6, rot: Math.random(), col: o.crit ? '#fff2a0' : weak ? '#ffcf7a' : '#ffffff', life: 7 });
  if (weak) hitStop = Math.max(hitStop, 5);
  if (o.crit) { hitStop = Math.max(hitStop, 4); kick(o.dir, 5); }
  if (o.boss && (weak || o.crit)) kick(o.dir, 3);
}
function onFireFx(p, a, pierce) {
  const mx = p.x + Math.cos(a) * 1.1, my = p.y + Math.sin(a) * 1.1;
  vfx({ k: 'muzzle', x: mx, y: my, a, col: pierce ? '#9fffe0' : (p.st.elem ? EL_COL[p.st.elem] : '#ffd27a'), life: pierce ? 10 : 5 });
  kick(a + Math.PI, pierce ? 9 : 1.5); if (pierce) { shake(5); vfx({ k: 'shock', x: mx, y: my, r: 1.2, col: '#9fffe0', life: 14 }); }
}
function drawSlashArc(v, a) {
  const k = v.t / v.life, n = 20, sweep = v.a1 - v.a0;
  const pts = [], inner = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, ang = v.a0 + sweep * u, th = (0.12 + 0.88 * u) * (1 - k * 0.6) * (v.thin ? 0.45 : 1);
    const ro = v.r1 * (1 + k * 0.08), ri = ro - (ro - v.r0) * 0.55 * th;
    pts.push(W2S(v.x + Math.cos(ang) * ro, v.y + Math.sin(ang) * ro, 0.85)); inner.push(W2S(v.x + Math.cos(ang) * ri, v.y + Math.sin(ang) * ri, 0.85));
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts) ctx.lineTo(q[0], q[1]); for (let i = inner.length - 1; i >= 0; i--) ctx.lineTo(inner[i][0], inner[i][1]); ctx.closePath();
  ctx.fillStyle = rgba(v.col, 0.5 * a); ctx.fill();
  const s0 = Math.floor(n * 0.15);
  ctx.beginPath(); for (let i = s0; i <= n; i++) { const q = pts[i]; if (i === s0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]); }
  ctx.strokeStyle = rgba(v.col, 0.7 * a); ctx.lineWidth = (v.thin ? 5 : 9) + v.lvl * 3; ctx.stroke();
  ctx.strokeStyle = `rgba(255,255,255,${0.95 * a})`; ctx.lineWidth = (v.thin ? 2 : 3) + v.lvl; ctx.stroke();
  ctx.restore();
}

// ---------------- vũ khí (vẽ được lên mọi context g) ----------------
function swordScreen(a, lift) { const vx = Math.cos(a), vy = Math.sin(a) * K - lift; return { ang: Math.atan2(vy, vx), f: Math.max(0.35, Math.hypot(vx, vy)) }; }
function outlinePath(g, fill, line, lw) { g.fillStyle = fill; g.fill(); g.strokeStyle = line; g.lineWidth = lw; g.stroke(); }
function drawGreatSword(g, x, y, ang, f, glowCol, U, tier) {
  g.save(); g.translate(x, y); g.rotate(ang);
  const L = 1.55 * f * U, w = 0.17 * U, lw = Math.max(1.5, U * 0.025);
  const blade = () => { g.beginPath(); g.moveTo(0.04 * U, -w); g.lineTo(L * 0.82, -w * 0.95); g.lineTo(L * 0.97, -w * 0.35); g.lineTo(L, w * 0.15); g.lineTo(L * 0.9, w * 0.9); g.lineTo(0.04 * U, w); g.closePath(); };
  if (glowCol) { g.save(); g.globalCompositeOperation = 'lighter'; blade(); g.strokeStyle = rgba(glowCol, 0.5); g.lineWidth = 14; g.lineJoin = 'round'; g.stroke(); g.strokeStyle = rgba(glowCol, 0.9); g.lineWidth = 5; g.stroke(); g.restore(); }
  g.beginPath(); g.rect(-0.42 * U, -0.05 * U, 0.4 * U, 0.1 * U); outlinePath(g, '#4a2e18', '#1a0e04', lw);
  g.strokeStyle = '#2a180a'; g.lineWidth = lw; for (let i = 1; i < 5; i++) { const xx = -0.42 * U + i * 0.08 * U; g.beginPath(); g.moveTo(xx, -0.05 * U); g.lineTo(xx - 0.03 * U, 0.05 * U); g.stroke(); }
  g.beginPath(); g.arc(-0.46 * U, 0, 0.07 * U, 0, TAU); outlinePath(g, '#c9a24a', '#3a2808', lw);
  blade(); g.fillStyle = '#9aa6af'; g.fill();
  g.save(); blade(); g.clip(); g.fillStyle = '#e4eaee'; g.fillRect(0, -w * 1.1, L, w * 0.75); g.fillStyle = '#6a7680'; g.fillRect(0, w * 0.35, L, w); g.restore();
  blade(); g.strokeStyle = '#151a1e'; g.lineWidth = lw * 1.3; g.stroke();
  g.strokeStyle = 'rgba(30,38,44,0.75)'; g.lineWidth = lw * 1.6; g.beginPath(); g.moveTo(0.14 * U, w * 0.05); g.lineTo(L * 0.6, w * 0.05); g.stroke();
  g.strokeStyle = 'rgba(40,46,50,0.55)'; g.lineWidth = 1; for (const t of [0.25, 0.38, 0.55, 0.68]) { g.beginPath(); g.moveTo(L * t, -w * 0.6); g.lineTo(L * t + 6, -w * 0.3); g.stroke(); }
  g.fillStyle = '#20262a'; for (const t of [0.45, 0.72]) { g.beginPath(); g.moveTo(L * t, w); g.lineTo(L * t + 4, w - 5); g.lineTo(L * t + 9, w); g.fill(); }
  g.beginPath(); g.rect(-0.055 * U, -0.3 * U, 0.11 * U, 0.6 * U); g.fillStyle = '#b8902e'; g.fill(); g.save(); g.clip(); g.fillStyle = '#e0bd62'; g.fillRect(-0.06 * U, -0.3 * U, 0.05 * U, 0.6 * U); g.restore(); g.strokeStyle = '#2a1c04'; g.lineWidth = lw; g.stroke();
  g.beginPath(); g.arc(0, 0, 0.05 * U, 0, TAU); outlinePath(g, tier && TIER_ELEM[tier] ? EL_COL[TIER_ELEM[tier]] : '#6a8a5a', '#1a1a1a', 1);
  g.restore();
}
function drawDualBlade(g, x, y, ang, U, glowCol, mirror) {
  g.save(); g.translate(x, y); g.rotate(ang); if (mirror) g.scale(1, -1);
  const L = 0.85 * U, w = 0.1 * U, lw = Math.max(1.4, U * 0.022);
  const blade = () => { g.beginPath(); g.moveTo(0.05 * U, -w * 0.5); g.quadraticCurveTo(L * 0.55, -w * 1.6, L, -w * 0.2); g.quadraticCurveTo(L * 0.6, w * 0.2, 0.05 * U, w * 0.6); g.closePath(); };
  if (glowCol) { g.save(); g.globalCompositeOperation = 'lighter'; blade(); g.strokeStyle = rgba(glowCol, 0.55); g.lineWidth = 9; g.stroke(); g.restore(); }
  g.beginPath(); g.rect(-0.25 * U, -0.04 * U, 0.26 * U, 0.08 * U); outlinePath(g, '#8a2a22', '#2a0806', lw);
  blade(); g.fillStyle = '#a9b4bc'; g.fill(); g.save(); blade(); g.clip(); g.fillStyle = '#eef3f6'; g.fillRect(0, -w * 1.8, L, w * 1.1); g.restore(); blade(); g.strokeStyle = '#151a1e'; g.lineWidth = lw; g.stroke();
  g.beginPath(); g.ellipse(0, 0, 0.04 * U, 0.13 * U, 0, 0, TAU); outlinePath(g, '#c9a24a', '#2a1c04', lw);
  g.restore();
}
function drawHammer(g, x, y, ang, f, U, glowCol) {
  g.save(); g.translate(x, y); g.rotate(ang);
  const L = 1.05 * f * U, lw = Math.max(1.5, U * 0.025);
  g.beginPath(); g.rect(-0.2 * U, -0.045 * U, L + 0.2 * U, 0.09 * U); outlinePath(g, '#5a3a20', '#1a0e04', lw);
  g.fillStyle = '#8a8f94'; for (const t of [0.15, 0.55]) { g.fillRect(L * t, -0.06 * U, 0.06 * U, 0.12 * U); }
  const hw = 0.3 * U, hh = 0.42 * U;
  if (glowCol) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba(glowCol, 0.6); g.lineWidth = 12; g.strokeRect(L - hw * 0.2, -hh / 2, hw * 1.4, hh); g.restore(); }
  g.beginPath(); g.rect(L - hw * 0.2, -hh / 2, hw * 1.4, hh); g.fillStyle = '#7a848c'; g.fill();
  g.save(); g.clip(); g.fillStyle = '#b8c2ca'; g.fillRect(L - hw * 0.2, -hh / 2, hw * 1.4, hh * 0.3); g.fillStyle = '#4e575e'; g.fillRect(L - hw * 0.2, hh * 0.22, hw * 1.4, hh * 0.3); g.fillStyle = '#9a6a2a'; g.fillRect(L + hw * 0.3, -hh / 2, hw * 0.25, hh); g.restore();
  g.strokeStyle = '#151a1e'; g.lineWidth = lw * 1.3; g.strokeRect(L - hw * 0.2, -hh / 2, hw * 1.4, hh);
  g.fillStyle = '#d8dde2'; for (const sy of [-0.3, 0.3]) for (const sx of [0.1, 0.9]) { g.beginPath(); g.arc(L - hw * 0.2 + hw * 1.4 * sx, hh * sy, 0.025 * U, 0, TAU); g.fill(); }
  g.restore();
}
function drawCrossbow(g, x, y, ang, U, recoil, glowCol) {
  g.save(); g.translate(x, y); g.rotate(ang); g.translate(-recoil * 0.12 * U, 0);
  const lw = Math.max(1.5, U * 0.022);
  g.beginPath(); g.moveTo(-0.35 * U, -0.07 * U); g.lineTo(0.7 * U, -0.06 * U); g.lineTo(0.7 * U, 0.06 * U); g.lineTo(-0.2 * U, 0.09 * U); g.lineTo(-0.42 * U, 0.16 * U); g.lineTo(-0.45 * U, 0.02 * U); g.closePath(); outlinePath(g, '#6a4426', '#1a0e04', lw);
  g.beginPath(); g.rect(0.0, -0.1 * U, 0.78 * U, 0.08 * U); outlinePath(g, '#8a949c', '#151a1e', lw); g.fillStyle = '#c8d0d6'; g.fillRect(0.02 * U, -0.095 * U, 0.74 * U, 0.025 * U);
  g.strokeStyle = '#2a2e32'; g.lineWidth = 0.06 * U; g.lineCap = 'round'; g.beginPath(); g.moveTo(0.62 * U, -0.42 * U); g.quadraticCurveTo(0.72 * U, 0, 0.62 * U, 0.42 * U); g.stroke();
  g.strokeStyle = '#7a848c'; g.lineWidth = 0.03 * U; g.stroke();
  g.strokeStyle = '#e8dcc0'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0.62 * U, -0.42 * U); g.lineTo(0.3 * U - recoil * 0.05 * U, 0); g.lineTo(0.62 * U, 0.42 * U); g.stroke();
  g.beginPath(); g.arc(0.2 * U, 0.1 * U, 0.08 * U, 0, TAU); outlinePath(g, '#4e575e', '#151a1e', lw);
  if (glowCol) { g.fillStyle = rgba(glowCol, 0.9); g.beginPath(); g.arc(0.8 * U, -0.06 * U, 0.04 * U, 0, TAU); g.fill(); }
  g.restore();
}
function drawWeaponIcon(g, kind, tier, w, h, glow) {
  const U = Math.min(w, h) * 0.55;
  g.clearRect(0, 0, w, h);
  if (kind === 'gs') drawGreatSword(g, w * 0.22, h * 0.78, -0.75, 1, glow, U * 0.95, tier);
  else if (kind === 'db') { drawDualBlade(g, w * 0.3, h * 0.75, -0.9, U * 1.3, glow, false); drawDualBlade(g, w * 0.7, h * 0.75, -2.24, U * 1.3, glow, true); }
  else if (kind === 'hm') drawHammer(g, w * 0.2, h * 0.82, -0.85, 1, U * 1.05, glow);
  else drawCrossbow(g, w * 0.25, h * 0.55, -0.2, U * 1.15, 0, glow);
}

// ---------------- thợ săn ----------------
function weaponPose(p) {
  const w = p.st.weapon, a = p.atk;
  if (w === 'gs' || w === 'hm') {
    if (p.state === 'charge') return { a: p.face + Math.PI * 0.82, lift: 1.05, held: true };
    if (p.state === 'atk' && a && a.hits.length) {
      const su = a.hits[0].at, t = p.atkT;
      if (t <= su) { const k = t / su, e = k * k; return w === 'gs' || a.fx === 'hmE' ? { a: p.face - 1.4 + 2.45 * e, lift: 1.1 - 1.2 * e, held: true, jump: a.fx === 'hmE' ? Math.sin(k * Math.PI) * 1.1 : 0 } : { a: p.face - 1.1 + 1.25 * e, lift: 1.2 - 1.45 * e, held: true }; }
      const k = Math.min(1, (t - su) / Math.max(1, a.total - su)); return w === 'gs' ? { a: p.face + 1.05 - 0.4 * k, lift: -0.1 + 0.25 * k, held: true } : { a: p.face + 0.15, lift: -0.25 + 0.3 * k, held: true };
    }
    return { held: false };
  }
  return { held: true };
}
function drawGhost(v, a) {
  const U = cam.S * HS; const [fx, fy] = W2S(v.x, v.y, 0);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(110,200,255,${0.4 * a})`;
  roundRect(fx - 0.24 * U, fy - 0.9 * U, 0.48 * U, 0.6 * U, 0.14 * U); ctx.fill(); ctx.beginPath(); ctx.arc(fx, fy - 1.18 * U, 0.32 * U, 0, TAU); ctx.fill();
  ctx.restore();
}
function drawHunter(p, opt = {}) {
  if (p.dead) { const [sx, sy] = W2S(p.x, p.y); drawShadow(p.x, p.y, 0.5, 0.35); ctx.save(); ctx.translate(sx, sy - 8); ctx.rotate(1.3); ctx.fillStyle = '#3d6fb6'; roundRect(-16, -11, 32, 22, 8); ctx.fill(); ctx.restore(); text('✝', sx, sy - 34, { size: 22, color: '#ddd', align: 'center', stroke: '#000' }); return; }
  const U = cam.S * HS, st = p.st, lw = Math.max(1.6, U * 0.03);
  const spd = Math.hypot(p.vx, p.vy);
  p._walk = (p._walk || 0) + (spd / 60) * 2.6;
  const moving = spd > 0.6;
  const dust = GFX.T ? { forest: '120,100,70', desert: '210,180,120', ice: '235,245,255', volcano: '90,80,76', ocean: '120,170,180' }[GFX.T.id] : '150,128,90';
  if (!opt.preview) {
    if (p.dashT >= 0) { if (p.dashT % 2 === 0) { vfx({ k: 'dust', x: p.x - Math.cos(p.dashDir) * 0.3 + rand(-0.15, 0.15), y: p.y - Math.sin(p.dashDir) * 0.3, r: 0.3 + Math.random() * 0.2, life: 26, col: dust }); vfx({ k: 'ghost', x: p.x, y: p.y, life: 14 }); } }
    else if (moving && W.time % 7 === 0) vfx({ k: 'dust', x: p.x + rand(-0.15, 0.15), y: p.y + 0.05, r: 0.16 + Math.random() * 0.1, life: 22, col: dust });
  }
  const pose = weaponPose(p);
  const jump = pose.jump || 0;
  const [fx, fy0] = W2S(p.x, p.y, 0); const fy = fy0;
  const sg = ctx.createRadialGradient(fx, fy, 0, fx, fy, 0.6 * U); sg.addColorStop(0, 'rgba(0,0,0,0.5)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(fx, fy, 0.6 * U * (1 - jump * 0.3), 0.6 * U * K * (1 - jump * 0.3), 0, 0, TAU); ctx.fill();
  ctx.save();
  if (p.iframe) ctx.globalAlpha = 0.55;
  const bob = (moving ? Math.abs(Math.sin(p._walk)) * 0.06 : Math.sin((opt.t || W.time) * 0.06) * 0.015) + jump;
  const front = Math.sin(p.face) > -0.25;
  const sideX = Math.cos(p.face);
  const Z = (z) => fy - (z + bob) * U;
  const OUT = '#1a120a';
  // áo choàng
  let tx = -Math.cos(p.face) * 0.25, ty = 0.55;
  if (moving) { tx = -(p.vx / spd) * 0.65; ty = 0.28 - (p.vy / spd) * 0.25 * K; }
  if (p.dashT >= 0) { tx = -Math.cos(p.dashDir) * 0.9; ty = 0.1 - Math.sin(p.dashDir) * 0.3; }
  const T0 = opt.t || W.time;
  const flut = Math.sin(T0 * 0.25) * (moving ? 0.09 : 0.03);
  const drawCape = () => {
    const sL = [fx - 0.2 * U, Z(0.84)], sR = [fx + 0.2 * U, Z(0.84)];
    const bL = [fx - 0.32 * U + tx * U + flut * U, Z(0.84) + ty * U + 0.26 * U], bR = [fx + 0.32 * U + tx * U - flut * U, Z(0.84) + ty * U + 0.22 * U];
    const path = () => { ctx.beginPath(); ctx.moveTo(sL[0], sL[1]); ctx.lineTo(sR[0], sR[1]); ctx.quadraticCurveTo(bR[0] + 4, (sR[1] + bR[1]) / 2, bR[0], bR[1]); ctx.lineTo((bL[0] + bR[0]) / 2 + 4, Math.max(bL[1], bR[1]) - 6 + flut * 30); ctx.lineTo((bL[0] + bR[0]) / 2 - 4, Math.max(bL[1], bR[1]) + 4 + flut * 30); ctx.lineTo(bL[0], bL[1]); ctx.quadraticCurveTo(bL[0] - 4, (sL[1] + bL[1]) / 2, sL[0], sL[1]); ctx.closePath(); };
    path(); ctx.fillStyle = '#9e2f28'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#6a1a16'; ctx.fillRect(Math.min(sR[0], bR[0]) - 0.12 * U, sR[1], 0.4 * U, U); ctx.fillStyle = '#c8463a'; ctx.fillRect(sL[0] - 0.2 * U, sL[1], 0.12 * U, 0.6 * U); ctx.restore();
    path(); ctx.strokeStyle = OUT; ctx.lineWidth = lw; ctx.stroke();
  };
  // vũ khí
  const w = st.weapon;
  let lvl = 0;
  if (p.state === 'charge') lvl = p.charge >= 90 ? 3 : p.charge >= 60 ? 2 : p.charge >= 30 ? 1 : 0;
  if (!opt.preview) { if (p.state === 'charge' && lvl > GFX.lastLvl) { shake(1.5 + lvl); kick(-Math.PI / 2, 2 + lvl); } GFX.lastLvl = p.state === 'charge' ? lvl : 0; }
  const elemCol = st.elem ? EL_COL[st.elem] : null;
  const handX = fx + Math.cos(p.face) * 0.2 * U, handY = Z(0.7) + Math.sin(p.face) * 0.2 * U * K;
  const drawWeapon = () => {
    if (w === 'gs') {
      if (!pose.held) { drawGreatSword(ctx, fx + (front ? 0.26 : -0.26) * U, Z(1.34), Math.PI / 2 + (front ? 0.38 : -0.38), 0.8, null, U, st.wtier); return; }
      const sp = swordScreen(pose.a, pose.lift);
      const glow = p.state === 'charge' ? CHARGE_COL[lvl] : (p.state === 'atk' && p.atk && (p.atk.lvl >= 2) && p.atkT <= p.atk.hits[0].at + 5 ? CHARGE_COL[p.atk.lvl] : null);
      drawGreatSword(ctx, handX, handY, sp.ang, sp.f, glow, U, st.wtier);
    } else if (w === 'hm') {
      if (!pose.held) { const sp = swordScreen(p.face + Math.PI * 0.8, 1.0); drawHammer(ctx, fx + (front ? 0.2 : -0.2) * U, Z(0.95), sp.ang, sp.f, U, null); return; }
      const sp = swordScreen(pose.a, pose.lift);
      const glow = p.state === 'charge' ? CHARGE_COL[lvl] : (p.state === 'atk' && p.atk && p.atk.lvl >= 2 && p.atkT <= p.atk.hits[0].at + 5 ? CHARGE_COL[p.atk.lvl] : null);
      drawHammer(ctx, handX, handY, sp.ang, sp.f, U, glow);
    } else if (w === 'db') {
      const a = p.atk; let aL = p.face - 0.9, aR = p.face + 0.9, lift = -0.15;
      if (p.state === 'atk' && a) {
        if (a.spin) { aL = p.face + p.atkT * 0.5; aR = aL + Math.PI; lift = 0; }
        else { const k = Math.min(1, p.atkT / a.total), e = 1 - (1 - k) * (1 - k), s = a.side || 1; if (s > 0) aR = p.face + 1.3 - 2.5 * e; else aL = p.face - 1.3 + 2.5 * e; lift = 0.1; }
      }
      const perp = p.face + Math.PI / 2;
      const hx1 = fx + Math.cos(perp) * 0.28 * U, hy1 = Z(0.66) + Math.sin(perp) * 0.28 * U * K, hx2 = fx - Math.cos(perp) * 0.28 * U, hy2 = Z(0.66) - Math.sin(perp) * 0.28 * U * K;
      const s1 = swordScreen(aR, lift), s2 = swordScreen(aL, lift);
      drawDualBlade(ctx, hx1, hy1, s1.ang, U, elemCol, false); drawDualBlade(ctx, hx2, hy2, s2.ang, U, elemCol, true);
    } else if (w === 'bw') {
      const sp = swordScreen(p.face, 0.05);
      drawCrossbow(ctx, fx + Math.cos(p.face) * 0.1 * U, Z(0.72), sp.ang, U, p.firing > 8 ? 1 : 0, elemCol);
    }
  };
  const heldBehind = pose.held && w !== 'bw' && w !== 'db' && Math.sin(swordScreen(pose.a, pose.lift).ang) < 0;
  const weaponBehind = (w === 'bw' || w === 'db') ? !front : heldBehind;
  if (front) { if ((w === 'gs' || w === 'hm') && !pose.held) drawWeapon(); drawCape(); }
  if (weaponBehind) drawWeapon();
  // chân
  const step = moving ? Math.sin(p._walk) : 0;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(fx + s * 0.11 * U, fy - 0.06 * U - bob * U * 0.3 - Math.max(0, step * s) * 0.08 * U, 0.085 * U, 0.065 * U, 0, 0, TAU); outlinePath(ctx, '#3a2616', OUT, lw * 0.8); }
  ctx.beginPath(); ctx.rect(fx - 0.15 * U, Z(0.34), 0.3 * U, 0.22 * U); outlinePath(ctx, '#4a3a2a', OUT, lw * 0.8);
  // thân
  roundRect(fx - 0.25 * U, Z(0.88), 0.5 * U, 0.54 * U, 0.14 * U); ctx.fillStyle = '#7a5233'; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = '#5a3a20'; ctx.fillRect(fx + 0.08 * U, Z(0.9), 0.2 * U, 0.6 * U); ctx.fillStyle = '#9a6a42'; ctx.fillRect(fx - 0.25 * U, Z(0.9), 0.06 * U, 0.6 * U); ctx.restore();
  roundRect(fx - 0.25 * U, Z(0.88), 0.5 * U, 0.54 * U, 0.14 * U); ctx.strokeStyle = OUT; ctx.lineWidth = lw; ctx.stroke();
  if (front) { roundRect(fx - 0.17 * U, Z(0.84), 0.34 * U, 0.27 * U, 0.08 * U); ctx.fillStyle = '#a7b1ba'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#d8dfe5'; ctx.fillRect(fx - 0.17 * U, Z(0.84), 0.34 * U, 0.08 * U); ctx.fillStyle = '#6e7a84'; ctx.fillRect(fx + 0.06 * U, Z(0.84), 0.12 * U, 0.3 * U); ctx.restore(); roundRect(fx - 0.17 * U, Z(0.84), 0.34 * U, 0.27 * U, 0.08 * U); ctx.strokeStyle = OUT; ctx.lineWidth = lw * 0.8; ctx.stroke(); }
  ctx.fillStyle = '#2e1e10'; ctx.fillRect(fx - 0.25 * U, Z(0.47), 0.5 * U, 0.07 * U); ctx.beginPath(); ctx.rect(fx - 0.045 * U, Z(0.485), 0.09 * U, 0.09 * U); outlinePath(ctx, '#d4a840', OUT, 1);
  // vai giáp
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(fx + s * 0.27 * U + (pose.held ? sideX * 0.04 * U : 0), Z(0.8), 0.13 * U, 0.09 * U, s * 0.3, 0, TAU); outlinePath(ctx, '#8a959e', OUT, lw * 0.8); ctx.beginPath(); ctx.arc(fx + s * 0.29 * U, Z(0.66), 0.075 * U, 0, TAU); outlinePath(ctx, '#f0cfa8', OUT, lw * 0.7); }
  if (!front) drawCape();
  // đầu + mũ giáp
  const hx = fx + sideX * 0.03 * U, hy = Z(1.2), hr = 0.32 * U;
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); outlinePath(ctx, '#f2d2ad', OUT, lw);
  ctx.save(); ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); ctx.clip(); ctx.fillStyle = '#e0b88e'; ctx.beginPath(); ctx.arc(hx + hr * 0.4, hy + hr * 0.3, hr * 0.85, 0, TAU); ctx.fill(); ctx.restore();
  if (front) {
    const ex = sideX * 0.1 * U;
    ctx.fillStyle = '#1c1410'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + ex + s * 0.1 * U, hy + 0.07 * U, 0.04 * U, 0.06 * U, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#fff'; for (const s of [-1, 1]) ctx.fillRect(hx + ex + s * 0.1 * U - 1.5, hy + 0.04 * U, 3, 3);
    ctx.fillStyle = 'rgba(230,120,110,0.5)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx + ex + s * 0.18 * U, hy + 0.15 * U, 0.045 * U, 0.025 * U, 0, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#3a2010'; ctx.lineWidth = 1.5; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx + ex + s * 0.15 * U, hy - 0.02 * U); ctx.lineTo(hx + ex + s * 0.05 * U, hy + 0.0 * U); ctx.stroke(); }
  }
  ctx.beginPath(); if (front) ctx.arc(hx, hy + 0.02 * U, hr * 1.1, Math.PI * 1.02, Math.PI * 1.98); else ctx.arc(hx, hy + 0.1 * U, hr * 1.12, Math.PI * 0.9, Math.PI * 2.1); ctx.closePath();
  ctx.fillStyle = '#9aa6b2'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#d8e0e6'; ctx.fillRect(hx - hr * 1.1, hy - hr * 1.2, hr * 0.8, hr * 1.4); ctx.fillStyle = '#6a7681'; ctx.fillRect(hx + hr * 0.35, hy - hr * 1.2, hr, hr * 1.4); ctx.restore();
  ctx.beginPath(); if (front) ctx.arc(hx, hy + 0.02 * U, hr * 1.1, Math.PI * 1.02, Math.PI * 1.98); else ctx.arc(hx, hy + 0.1 * U, hr * 1.12, Math.PI * 0.9, Math.PI * 2.1); ctx.closePath(); ctx.strokeStyle = OUT; ctx.lineWidth = lw; ctx.stroke();
  roundRect(hx - hr * 1.15, hy - 0.025 * U, hr * 2.3, 0.07 * U, 3); outlinePath(ctx, '#5e6a75', OUT, lw * 0.7);
  ctx.beginPath(); ctx.arc(hx, hy - 0.01 * U, 0.035 * U, 0, TAU); outlinePath(ctx, '#c9a24a', OUT, 1);
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx + s * hr * 0.7, hy - hr * 0.55); ctx.quadraticCurveTo(hx + s * hr * 1.4, hy - hr * 0.9, hx + s * hr * 1.2, hy - hr * 1.5); ctx.lineTo(hx + s * hr * 0.5, hy - hr * 0.82); ctx.closePath(); outlinePath(ctx, '#efe4c8', '#4a3a22', lw * 0.8); }
  ctx.strokeStyle = OUT; ctx.lineWidth = 0.13 * U; ctx.lineCap = 'round'; const plume = () => { ctx.beginPath(); ctx.moveTo(hx, hy - hr * 1.05); ctx.quadraticCurveTo(hx - tx * U * 0.4, hy - hr * 1.65, hx - tx * U * 0.75 + flut * U * 2, hy - hr * 1.3); ctx.stroke(); };
  plume(); ctx.strokeStyle = '#d0402e'; ctx.lineWidth = 0.085 * U; plume();
  if (!weaponBehind && !((w === 'gs' || w === 'hm') && !pose.held && front)) drawWeapon();
  ctx.restore();
  if (p.hurtFlash) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,60,60,${p.hurtFlash / 20})`; ctx.beginPath(); ctx.ellipse(fx, Z(0.75), 0.45 * U, 0.8 * U, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  // năng lượng nạp tụ vào vũ khí
  if (p.state === 'charge' && (w === 'gs' || w === 'hm')) {
    const col = CHARGE_COL[lvl]; const sp = swordScreen(pose.a, pose.lift);
    const mx = handX + Math.cos(sp.ang) * 0.8 * sp.f * U, my = handY + Math.sin(sp.ang) * 0.8 * sp.f * U;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) { const k = ((T0 * (0.025 + lvl * 0.008)) + i / 3) % 1; const r = (1 - k) * (1.5 + lvl * 0.25) * U; ctx.strokeStyle = rgba(col, 0.75 * k); ctx.lineWidth = 2 + k * 3; ctx.beginPath(); ctx.ellipse(mx, my, r, r * 0.55, 0, 0, TAU); ctx.stroke(); }
    const g = ctx.createRadialGradient(mx, my, 0, mx, my, (0.5 + lvl * 0.25) * U); g.addColorStop(0, rgba(col, 0.55)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mx, my, (0.5 + lvl * 0.25) * U, 0, TAU); ctx.fill();
    ctx.restore();
    if (!opt.preview && W.time % (lvl >= 2 ? 2 : 4) === 0) { const [wx, wy] = S2W(mx, my); vfx({ k: 'chargeP', cx: wx, cy: wy, cz: 0, a: rand(0, TAU), d: 1.4 + Math.random(), col, life: 24 }); }
    for (let i = 0; i < 3; i++) { const on = lvl > i; const px = fx + (i - 1) * 15, py = Z(1.95); ctx.fillStyle = on ? CHARGE_COL[i + 1] : 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.moveTo(px, py - 7); ctx.lineTo(px + 6, py); ctx.lineTo(px, py + 7); ctx.lineTo(px - 6, py); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  if (opt.preview) return;
  if (p.perfectBuff) glowAt(p.x, p.y, 0.8, 1.0, '#9fffe0', 0.4);
  if (p.drinkT > 0) { const [sx, sy] = W2S(p.x, p.y, 2.2); drawFlask(sx + 16, sy, 10, 0.6 + 0.4 * Math.sin(W.time * 0.3)); }
  const S2 = p.status, ic = [];
  if (S2.poison) ic.push(['Độc', '#b86bff']); if (S2.burn) ic.push(['Bỏng', '#ff8a2e']); if (S2.reverse) ic.push(['Đảo ' + Math.ceil(S2.reverse / 60), '#c58bff']);
  if (S2.para) ic.push(['Tê liệt', '#ffe24a']); if (S2.blind) ic.push(['Mất sáng', '#7aa']); if (S2.frost >= 25) ic.push(['Tê cóng ' + Math.floor(S2.frost / 25), '#9fe3ff']);
  if (ic.length) { const [sx, sy] = W2S(p.x, p.y, 2.5); ic.forEach((t, i) => text(t[0], sx, sy - i * 15, { size: 12, color: t[1], align: 'center', stroke: '#000', sw: 3, bold: true })); }
}

// ---------------- chướng ngại theo map ----------------
function drawObstacleV(o) {
  const fl = o.flash ? 0.4 : 0;
  switch (o.kind) {
    case 'tree': {
      drawShadow(o.x + 0.9, o.y + 0.5, 2.6, 0.4);
      const [bx, by] = W2S(o.x, o.y, 0);
      ctx.fillStyle = '#4a3420'; ctx.strokeStyle = '#1a0e04'; ctx.lineWidth = 2; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(bx + s * 0.5 * cam.S, by - 10); ctx.quadraticCurveTo(bx + s * 1.1 * cam.S, by, bx + s * 1.35 * cam.S, by + 8); ctx.lineTo(bx + s * 0.25 * cam.S, by + 2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      drawCylinder(o.x, o.y, 0.62, 2.6, o.flash ? '#8a5a3a' : '#5a3d22');
      const behind = P && P.y < o.y && Math.abs(P.x - o.x) < 2.6 && o.y - P.y < 5;
      ctx.save(); if (behind) ctx.globalAlpha = 0.42; canopy(o.x, o.y, 2.8, 2.3, (o.x * 13 + o.y * 7) % 1 || 0.3); ctx.restore();
      return true;
    }
    case 'bush': {
      drawShadow(o.x, o.y, 0.7, 0.35);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; const [x, y] = W2S(o.x + Math.cos(a) * 0.45, o.y + Math.sin(a) * 0.3); ctx.beginPath(); ctx.ellipse(x, y, 0.36 * cam.S, 0.14 * cam.S, a, 0, TAU); outlinePath(ctx, '#3e6a2a', '#12200a', 1.5); }
      drawBlob(o.x, o.y, 0.55, 0.5, '#8a4aa8', { flash: fl });
      const [x, y] = W2S(o.x, o.y, 0.55); ctx.fillStyle = 'rgba(240,200,255,0.85)'; for (const [dx, dy] of [[-6, -4], [5, -7], [7, 3], [-3, 6]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 2.2, 0, TAU); ctx.fill(); }
      glowAt(o.x, o.y, 0.8, 0.9, '#e0a0ff', 0.3 + 0.15 * Math.sin(W.time * 0.1 + o.x));
      if (W.time % 30 === 0) vfx({ k: 'smoke', x: o.x, y: o.y, r: 0.2, life: 70, vx: 0, col: '160,90,210' });
      return true;
    }
    case 'pillar': {
      drawShadow(o.x + 0.5, o.y + 0.3, 1.7, 0.45); drawCylinder(o.x, o.y, o.r, 4, '#c8a878');
      const [bx, by] = W2S(o.x, o.y, 0), [tx, ty] = W2S(o.x, o.y, 4); ctx.strokeStyle = 'rgba(106,74,42,0.6)'; ctx.lineWidth = 1.5; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(bx + k * o.r * cam.S * 0.35, by); ctx.lineTo(tx + k * o.r * cam.S * 0.35, ty); ctx.stroke(); }
      ctx.beginPath(); ctx.rect(tx - o.r * cam.S * 1.25, ty - 12, o.r * cam.S * 2.5, 14); outlinePath(ctx, '#e0c494', '#5a3a1a', 2);
      ctx.strokeStyle = '#4a2a10'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx - 8, ty + 20); ctx.lineTo(tx + 4, ty + 46); ctx.lineTo(tx - 2, ty + 70); ctx.stroke();
      return true;
    }
    case 'iceblock': case 'icewall': case 'icecol': case 'spear': {
      const h = o.kind === 'iceblock' ? 3 : o.kind === 'icewall' ? 2 : 1.6;
      drawShadow(o.x + 0.3, o.y + 0.2, o.r * 1.1, 0.35); const [bx, by] = W2S(o.x, o.y, 0), [tx, ty] = W2S(o.x, o.y, h); const R = o.r * cam.S;
      const face = (pts, col) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = '#2a5a80'; ctx.lineWidth = 2; ctx.stroke(); };
      face([[bx - R, by], [bx - R * 0.7, ty + R * 0.3], [tx, ty - R * 0.2], [bx, by + R * 0.2]], fl ? '#ffffff' : '#d8f0ff');
      face([[bx, by + R * 0.2], [tx, ty - R * 0.2], [bx + R * 0.7, ty + R * 0.2], [bx + R, by]], fl ? '#e8f6ff' : '#8cc4e6');
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(bx - R * 0.6, by - R * 0.3); ctx.lineTo(bx - R * 0.4, ty + R * 0.6); ctx.stroke();
      return true;
    }
    case 'rock': case 'root': { drawShadow(o.x, o.y, o.r); drawBlob(o.x, o.y, 0.4, o.r, o.col, { flash: fl }); return true; }
    case 'basalt': { drawShadow(o.x + 0.3, o.y + 0.2, o.r * 1.2); for (let i = 0; i < 3; i++) drawCylinder(o.x + (i - 1) * o.r * 0.55, o.y + (i % 2) * 0.25, o.r * 0.45, 1.6 + (i === 1 ? 0.5 : 0), o.flash ? '#6a4a40' : '#2e2624'); if (o.beams) { const [x, y] = W2S(o.x, o.y, 2.4); text('✶'.repeat(o.beams), x, y, { size: 12, color: '#ffb060', align: 'center' }); } return true; }
    case 'vent': {
      const armed = o.armT > 0; const [sx, sy] = W2S(o.x, o.y); const R = o.r * cam.S;
      ctx.beginPath(); ctx.ellipse(sx, sy, R * 1.15, R * 1.15 * K, 0, 0, TAU); outlinePath(ctx, '#3a2e20', '#120a04', 2.5);
      ctx.beginPath(); ctx.ellipse(sx, sy, R * 0.7, R * 0.7 * K, 0, 0, TAU); ctx.fillStyle = armed ? (W.time % 8 < 4 ? '#fff6a0' : '#ffb020') : o.cd > 0 ? '#3a2a10' : '#c8a020'; ctx.fill();
      if (o.cd <= 0 && W.time % 20 === 0) vfx({ k: 'smoke', x: o.x, y: o.y, r: 0.4, life: 80, vx: 0, col: '220,200,90' });
      if (armed) glowAt(o.x, o.y, 0.3, 2.2, '#ffe24a', 0.45);
      return true;
    }
    case 'coral': {
      drawShadow(o.x, o.y, o.r, 0.3); const [x, y] = W2S(o.x, o.y, 0); const L = 0.9 * cam.S;
      const br = (x0, y0, a, len, wd, d) => { const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len; ctx.strokeStyle = '#5a1a4a'; ctx.lineWidth = wd + 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.strokeStyle = o.flash ? '#ffffff' : '#ff6ad5'; ctx.lineWidth = wd; ctx.stroke(); if (d > 0) { br(x1, y1, a - 0.5, len * 0.7, wd * 0.75, d - 1); br(x1, y1, a + 0.45, len * 0.65, wd * 0.75, d - 1); } };
      br(x, y, -Math.PI / 2, L * 0.5, 7, 3); glowAt(o.x, o.y, 0.9, 1.6, '#ff9ae0', 0.5);
      return true;
    }
  }
  return false;
}

// ---------------- HUD ----------------
function drawFlask(x, y, r, fill) {
  ctx.save();
  ctx.fillStyle = '#6a4a2a'; ctx.fillRect(x - r * 0.3, y - r * 1.75, r * 0.6, r * 0.45);
  ctx.fillStyle = 'rgba(200,230,240,0.22)'; ctx.fillRect(x - r * 0.35, y - r * 1.35, r * 0.7, r * 0.5);
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = 'rgba(200,230,240,0.22)'; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r * 0.86, 0, TAU); ctx.clip();
  const lv = y + r - 2 * r * fill * 0.86; ctx.fillStyle = '#4fc24a'; ctx.fillRect(x - r, lv, 2 * r, 2 * r); ctx.fillStyle = '#9dff7a'; ctx.fillRect(x - r, lv, 2 * r, r * 0.25);
  ctx.restore();
  ctx.strokeStyle = '#d8f0f6'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, r, -Math.PI * 0.38, Math.PI * 1.38); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - r * 0.35, y - r * 0.93); ctx.lineTo(x - r * 0.35, y - r * 1.35); ctx.moveTo(x + r * 0.35, y - r * 0.93); ctx.lineTo(x + r * 0.35, y - r * 1.35); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(x - r * 0.4, y - r * 0.25, r * 0.15, r * 0.3, 0.4, 0, TAU); ctx.fill();
  ctx.restore();
}
function rivet(x, y) { ctx.beginPath(); ctx.arc(x, y, 3.6, 0, TAU); ctx.fillStyle = '#6a6460'; ctx.fill(); ctx.fillStyle = '#d8d0c0'; ctx.beginPath(); ctx.arc(x - 1, y - 1, 1.5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1a1614'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, TAU); ctx.stroke(); }
function forgedBar(x, y, w, h, v, lag, c0, c1, ticks) {
  ctx.fillStyle = '#0a0705'; roundRect(x - 2, y - 2, w + 4, h + 4, 4); ctx.fill();
  ctx.fillStyle = '#1a120c'; roundRect(x, y, w, h, 3); ctx.fill();
  if (lag > v) { ctx.fillStyle = 'rgba(255,220,200,0.8)'; roundRect(x, y, w * clamp(lag, 0, 1), h, 3); ctx.fill(); }
  if (v > 0) { const ww = Math.max(4, w * clamp(v, 0, 1)); ctx.fillStyle = c1; roundRect(x, y, ww, h, 3); ctx.fill(); ctx.fillStyle = c0; roundRect(x, y, ww, h * 0.55, 3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x + 2, y + 1.5, ww - 4, Math.max(1, h * 0.15)); }
  if (ticks) { ctx.fillStyle = 'rgba(0,0,0,0.5)'; for (let i = 1; i < ticks; i++) ctx.fillRect(x + (w * i) / ticks, y, 1.5, h); }
  ctx.strokeStyle = 'rgba(170,130,80,0.55)'; ctx.lineWidth = 1; roundRect(x - 2.5, y - 2.5, w + 5, h + 5, 4); ctx.stroke();
}
function woodFrame(x, y, w, h) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4; ctx.fillStyle = '#33241a'; roundRect(x, y, w, h, 10); ctx.fill(); ctx.restore();
  ctx.save(); roundRect(x, y, w, h, 10); ctx.clip(); ctx.fillStyle = '#3e2c1e'; ctx.fillRect(x, y, w, h * 0.45); ctx.fillStyle = '#271a11'; ctx.fillRect(x, y + h * 0.72, w, h * 0.3);
  ctx.strokeStyle = 'rgba(20,12,6,0.4)'; ctx.lineWidth = 1; for (let i = 0; i < h / 12; i++) { const yy = y + 8 + i * 12; ctx.beginPath(); ctx.moveTo(x, yy); ctx.bezierCurveTo(x + w * 0.3, yy + 4 * Math.sin(i), x + w * 0.6, yy - 4 * Math.cos(i), x + w, yy + 2); ctx.stroke(); } ctx.restore();
  ctx.strokeStyle = '#0d0805'; ctx.lineWidth = 3; roundRect(x, y, w, h, 10); ctx.stroke();
  ctx.strokeStyle = 'rgba(190,150,100,0.35)'; ctx.lineWidth = 1; roundRect(x + 4, y + 4, w - 8, h - 8, 7); ctx.stroke();
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + sx * 30, cy); ctx.lineTo(cx + sx * 30, cy + sy * 9); ctx.lineTo(cx + sx * 9, cy + sy * 9); ctx.lineTo(cx + sx * 9, cy + sy * 30); ctx.lineTo(cx, cy + sy * 30); ctx.closePath(); outlinePath(ctx, '#6a6e72', '#1a1c1e', 1.2);
    ctx.fillStyle = '#9a9ea2'; ctx.fillRect(cx + (sx > 0 ? 0 : -30), cy + (sy > 0 ? 0 : -3), 30, 3);
    rivet(cx + sx * 5, cy + sy * 5); rivet(cx + sx * 22, cy + sy * 5); rivet(cx + sx * 5, cy + sy * 22);
  }
}
const SKILL_INFO = { gs: ['Trảm Địa Chấn', 50], db: ['Lốc Xoáy Song Đao', 40], hm: ['Địa Chấn Bạo Kích', 50], bw: ['Đạn Xuyên Nguyên Tố', 35] };
function drawHunterPanel() {
  const p = P, st = p.st;
  const pw = 404, ph = 140, x = 14, y = VH - ph - 14;
  woodFrame(x, y, pw, ph);
  const ex = x + 54, ey = y + 62, er = 36;
  ctx.beginPath(); ctx.arc(ex, ey, er, 0, TAU); outlinePath(ctx, '#5a5e62', '#121416', 2.5);
  ctx.beginPath(); ctx.arc(ex, ey, er - 6, 0, TAU); ctx.fillStyle = '#1a140e'; ctx.fill();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; rivet(ex + Math.cos(a) * (er - 3), ey + Math.sin(a) * (er - 3)); }
  const chargeLv = p.state === 'charge' ? (p.charge >= 90 ? 3 : p.charge >= 60 ? 2 : p.charge >= 30 ? 1 : 0) : 0;
  ctx.save(); ctx.beginPath(); ctx.arc(ex, ey, er - 7, 0, TAU); ctx.clip();
  const icoG = { gs: () => drawGreatSword(ctx, ex - 20, ey + 20, -Math.PI / 4, 0.72, p.state === 'charge' ? CHARGE_COL[chargeLv] : null, 32, st.wtier), db: () => { drawDualBlade(ctx, ex - 12, ey + 14, -1.0, 40, null, false); drawDualBlade(ctx, ex + 12, ey + 14, -2.14, 40, null, true); }, hm: () => drawHammer(ctx, ex - 18, ey + 20, -0.85, 0.75, 36, p.state === 'charge' ? CHARGE_COL[chargeLv] : null), bw: () => drawCrossbow(ctx, ex - 16, ey + 4, -0.3, 40, 0, null) };
  icoG[st.weapon](); ctx.restore();
  text((st.weaponName || TIER_NAMES[st.wtier]).toUpperCase(), ex, y + ph - 16, { size: 10, bold: true, align: 'center', color: '#cdb894' });
  const bx = x + 104, bw = pw - 104 - 16;
  text(`${WEAPONS[st.weapon].name} ${st.weaponName || TIER_NAMES[st.wtier]}`, bx, y + 24, { size: 15, bold: true, color: '#f3dca8', stroke: '#140c06', sw: 3 });
  text(`${st.armorName || ARMORS[st.armor].name}${st.elem ? ' · ' + EL_NAMES[st.elem] : ''}`, bx + bw, y + 24, { size: 11.5, align: 'right', color: '#bfa98a' });
  p.hpLag = p.hpLag == null ? p.hp : Math.max(p.hp, p.hpLag - st.maxHp * 0.0035);
  const low = p.hp / st.maxHp < 0.3; const pulse = low ? 0.5 + 0.5 * Math.sin(W.time * 0.2) : 0;
  forgedBar(bx, y + 34, bw, 17, p.hp / st.maxHp, p.hpLag / st.maxHp, low ? `rgb(255,${110 + pulse * 60},90)` : '#8ef07a', low ? '#a8261e' : '#2f8f38', Math.round(st.maxHp / 25));
  text(`${Math.ceil(p.hp)} / ${Math.round(st.maxHp)}`, bx + bw / 2, y + 47, { size: 11.5, align: 'center', color: '#fff', bold: true, stroke: '#0a0a0a', sw: 3 });
  const lowSt = p.stam < st.dashCost;
  forgedBar(bx, y + 59, bw, 9, p.stam / 100, 0, lowSt && W.time % 20 < 10 ? '#ffd0a0' : '#ffe27a', '#c9901e', 4);
  const en = p.energy || 0, info = SKILL_INFO[st.weapon], ready = en >= info[1] && (st.weapon !== 'bw' || p.skillCd <= 0);
  forgedBar(bx, y + 76, bw - 46, 9, en / 100, 0, ready && W.time % 30 < 15 ? '#bff6ff' : '#7fe0ff', '#1f7aa8', 10);
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(bx + (bw - 46) * (info[1] / 100) - 1, y + 74, 2, 13);
  // ô kỹ năng E
  const sx = bx + bw - 34, sy = y + 66, ss = 32;
  roundRect(sx, sy, ss, ss, 6); outlinePath(ctx, ready ? '#2a5a6a' : '#22262a', ready ? '#9fffe0' : '#0a0a0a', 2);
  if (ready) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(120,255,230,${0.15 + 0.15 * Math.sin(W.time * 0.15)})`; roundRect(sx, sy, ss, ss, 6); ctx.fill(); ctx.restore(); }
  if (st.weapon === 'bw' && p.skillCd > 0) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.moveTo(sx + ss / 2, sy + ss / 2); ctx.arc(sx + ss / 2, sy + ss / 2, ss * 0.7, -Math.PI / 2, -Math.PI / 2 + TAU * (p.skillCd / 120)); ctx.closePath(); ctx.save(); roundRect(sx, sy, ss, ss, 6); ctx.clip(); ctx.fill(); ctx.restore(); }
  text('E', sx + ss / 2, sy + ss / 2 + 6, { size: 17, bold: true, align: 'center', color: ready ? '#e8fff8' : '#7a8a90', stroke: '#000', sw: 3 });
  text(`${info[0]} · ${info[1]}`, bx + bw - 50, y + 100, { size: 11, align: 'right', color: ready ? '#9fffe0' : '#8a9aa0', bold: true });
  const fxp = bx + 12, fyp = y + 118;
  drawFlask(fxp, fyp, 10, p.potions > 0 ? 1 : 0.05);
  text(`×${p.potions}`, fxp + 16, fyp + 6, { size: 16, bold: true, color: '#e8f8d8', stroke: '#0a0a0a', sw: 3 });
  roundRect(fxp + 44, fyp - 9, 18, 18, 4); outlinePath(ctx, '#d8cbb0', '#3a2a18', 1.5); text('Q', fxp + 53, fyp + 5, { size: 12, bold: true, align: 'center', color: '#2a1a0a' });
  let msg = '', mc = '#cdb894';
  if (st.weapon === 'gs' || st.weapon === 'hm') { if (p.state === 'charge') { msg = chargeLv ? `NẠP CẤP ${chargeLv}` : 'Đang nạp…'; mc = CHARGE_COL[chargeLv]; } else msg = 'Giữ chuột để nạp'; }
  else if (st.weapon === 'db') msg = 'Bấm liên tục: combo 4 nhịp';
  else msg = 'Giữ chuột: bắn liên thanh';
  if (p.perfectBuff) { msg = 'Đòn kế tiếp +50%'; mc = '#9fffe0'; }
  text(msg, bx + bw, fyp + 5, { size: 12.5, bold: true, align: 'right', color: mc, stroke: '#140c06', sw: 3 });
}
function drawBossBarV() {
  const b = W.boss; if (!b || b.dead) return;
  const w = Math.min(620, VW - 420), x = (VW - w) / 2, y = 14, h = 58;
  woodFrame(x - 14, y - 6, w + 28, h);
  text(`${b.def.name}`, x + 6, y + 15, { size: 15, bold: true, color: '#f3dca8', stroke: '#140c06', sw: 3 });
  text(b.def.en.toUpperCase(), x + 8 + ctx.measureText(b.def.name).width + 12, y + 15, { size: 10.5, color: '#bfa98a', bold: true });
  b.hpLag = b.hpLag == null ? b.hp : Math.max(b.hp, b.hpLag - b.maxHp * 0.002);
  forgedBar(x + 4, y + 22, w - 8, 12, b.hp / b.maxHp, b.hpLag / b.maxHp, b.enraged ? '#ff7a5a' : '#e05a4a', b.enraged ? '#a01a10' : '#8a2418', 0);
  for (const m of b.def.apex ? [0.6, 0.25] : [0.5]) { ctx.fillStyle = '#f3dca8'; ctx.fillRect(x + 4 + (w - 8) * m - 1, y + 20, 2, 16); }
  const chips = [[`PHA ${b.phase}`, '#8a6a3a']];
  if (b.enraged) chips.push([b.enrageT === Infinity ? 'CUỒNG NỘ' : `CUỒNG NỘ ${Math.ceil(b.enrageT / 60)}s`, '#c0281c']);
  if (b.exhaustT > 0) chips.push([`KIỆT SỨC ${Math.ceil(b.exhaustT / 60)}s`, '#2a6aa8']);
  if (b.hp / b.maxHp < 0.2) chips.push(['KHẬP KHIỄNG', '#6a3a8a']);
  if (isDown(b)) chips.push(['ĐANG NGÃ', '#c89a2a']);
  if (b.air) chips.push(['ĐANG BAY · CHỈ ĐẠN', '#3a7a8a']);
  if (b.hidden || b.burrow || b.offscreen) chips.push(['MẤT DẤU', '#4a4a4a']);
  let cx = x + 4; ctx.font = '700 10.5px "Be Vietnam Pro", sans-serif';
  for (const [t, c] of chips) { const tw = ctx.measureText(t).width + 14; roundRect(cx, y + 39, tw, 15, 7); outlinePath(ctx, c, '#0a0604', 1.2); text(t, cx + tw / 2, y + 50.5, { size: 10.5, bold: true, align: 'center', color: '#fff' }); cx += tw + 5; }
  // bộ phận
  const brk = b.parts.filter((q) => q.brk); const px = VW - 238, py = 84, pw = 224, ph2 = 30 + brk.length * 19;
  woodFrame(px, py - 22, pw, ph2);
  text('BỘ PHẬN', px + 14, py - 3, { size: 11, color: '#ffb347', bold: true });
  let yy = py - 3;
  for (const q of brk) { yy += 19; text(q.name, px + 14, yy + 3, { size: 11, color: q.broken ? '#9f9' : '#e8dcc8' }); if (q.broken) text(q.sever ? 'ĐÃ CẮT' : 'ĐÃ PHÁ', px + pw - 14, yy + 3, { size: 10.5, color: '#9f9', align: 'right', bold: true }); else forgedBar(px + pw - 92, yy - 5, 78, 7, q.bhp / (q.brk * b.maxHp), 0, '#ffd08a', '#c97a20', 0); }
}

// ---------------- vòng vẽ ----------------
// thứ tự vẽ boss so với người chơi: lấy bộ phận gần người chơi nhất — nếu nó ở phía trước (y lớn hơn) thì boss che người chơi, ngược lại người chơi đứng trước
function canComboDraw(b) {
  if (!GL.ok || GL.flat || !MODELS[b.key] || b.dead || b.offscreen || b.hidden || b.burrow || P.dead) return false;
  for (const pt of b.parts) { if (pt.gone || !partActive(b, pt)) continue; const q = partPos(b, pt); if (dist(q.x, q.y, P.x, P.y) - pt.r < 5) return true; }
  return false;
}
function bossSortY(b) {
  if (!b || b.dead || b.offscreen) return b ? b.y : 0;
  let best = null, bd = 1e9; for (const pt of b.parts) { if (pt.gone || !partActive(b, pt) || pt.wing) continue; const q = typeof vPos === 'function' ? vPos(b, pt) : partPos(b, pt); const d = dist(q.x, q.y, P.x, P.y) - pt.r; if (d < bd) { bd = d; best = q; } }
  if (!best || bd > 3) return b.y;
  return best.y > P.y ? P.y + 0.01 : P.y - 0.01;
}
function render2() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (SCENE !== 'game') { drawCampScene(); return; }
  drawEnvBack();
  drawZonesV();
  updateDrawVfx(0);
  const dark = W.dark > 0;
  if (!dark && !W.sandstorm) drawDecals();
  drawPickups();
  drawPortalV();
  const list = [];
  for (const d of GFX.side) list.push({ y: d.y, d: () => drawSideItem(d) });
  for (const o of W.obstacles) if (!o.dead) list.push({ y: o.y, d: () => { if (!drawObstacleV(o)) drawObstacle(o); } });
  for (const m of W.mobs) if (m.hp > 0) list.push({ y: m.y, d: () => drawMob(m) });
  const b = W.boss;
  if (b && b.offscreen && b.mem.shadow) drawShadow(b.mem.shadow.x, b.mem.shadow.y, b.def.bodyR * 2.2, 0.5);
  if (b && !(dark && b.neon) && canComboDraw(b)) {
    // boss + thợ săn vẽ chung một bộ đệm chiều sâu
    list.push({ y: P.y, d: () => { GLM.post = []; GLM.mode = 'first'; try { drawBossAny(b); GLM.mode = 'last'; drawHunter(P); } finally { GLM.mode = null; } if (GLM.pending) glComposite(); const ps = GLM.post; GLM.post = []; ps.forEach((f) => f()); } });
  } else {
    list.push({ y: P.y, d: () => drawHunter(P) });
    if (b && !(dark && b.neon)) list.push({ y: bossSortY(b), d: () => drawBossAny(b) });
  }
  list.sort((a, c) => a.y - c.y); list.forEach((e) => e.d());
  if (W.decoy) { W.decoy.t++; W.decoy.x += Math.sin(W.decoy.t * 0.02) * 0.03; W.decoy.y += Math.cos(W.decoy.t * 0.017) * 0.02; glowAt(W.decoy.x, W.decoy.y, 2.5, 1.2, '#7affe0', 0.9); drawBlob(W.decoy.x, W.decoy.y, 2.5, 0.35, '#e8fff6'); }
  drawProjs(); drawFx();
  updateDrawVfx(1);
  drawEnvFront();
  if (W.fog) overlayHoles(`rgba(200,230,200,${W.fog})`, [{ x: P.x, y: P.y, r: 9 }]);
  if (W.haze > 0) overlayHoles(`rgba(210,170,100,${0.75 * W.haze})`, [{ x: P.x, y: P.y, r: 8 }]);
  if (W.sandstorm) overlayHoles('rgba(200,160,90,0.86)', [{ x: P.x, y: P.y, r: 10 }, ...(b && !b.dead ? [{ x: b.x, y: b.y, r: 3, a: 0.6 }] : [])]);
  if (dark) overlayHoles('rgba(2,6,12,0.94)', lightHoles());
  if (dark || W.sandstorm) drawDecals();
  if (dark && b && b.neon) drawBossAny(b);
  if (dark && b && !b.dead && !b.hidden && !b.offscreen && !b.neon) { const hp = b.parts.find((q) => q.head); if (hp) { const q = partPos(b, hp); for (const s of [-0.5, 0.5]) glowAt(q.x + Math.cos(b.dir + s) * 0.9, q.y + Math.sin(b.dir + s) * 0.9, q.z + 0.4, 0.45, '#7affe0', 0.9); } }
  if (dark && b && b.hidden && part(b, 'lure') && part(b, 'lure').broken) glowAt(b.x, b.y, 1, 0.5, '#7affe0', 0.35);
  if (dark) drawHunterGlowOutline();
  drawLightRays();
  drawTexts();
  if (W.decals.some((d) => d.tier === 3)) { const g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.35, VW / 2, VH / 2, Math.max(VW, VH) * 0.7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(80,0,0,0.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); }
  { const g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.45, VW / 2, VH / 2, Math.max(VW, VH) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(${GFX.T.vign},0.42)`); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); }
  if (W.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${W.flash / 60})`; ctx.fillRect(0, 0, VW, VH); }
  drawHUD();
}
function drawHunterGlowOutline() { const [x, y] = W2S(P.x, P.y, 0.9); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, 40); g.addColorStop(0, 'rgba(120,200,255,0.12)'); g.addColorStop(1, 'rgba(120,200,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - 40, y - 40, 80, 80); ctx.restore(); }

// ---------------- bệ đá rune ----------------
function runeGlyph(x, y, s, seed) {
  ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s);
  const k = ((seed % 4) + 4) % 4;
  if (k === 0) { ctx.moveTo(x, y - s * 0.5); ctx.lineTo(x + s * 0.6, y - s); ctx.moveTo(x, y); ctx.lineTo(x + s * 0.6, y - s * 0.5); }
  else if (k === 1) { ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.6, y - s * 0.3); ctx.lineTo(x, y + s * 0.2); }
  else if (k === 2) { ctx.moveTo(x - s * 0.6, y - s * 0.6); ctx.lineTo(x + s * 0.6, y + s * 0.6); }
  else { ctx.moveTo(x, y - s * 0.3); ctx.lineTo(x - s * 0.6, y - s); ctx.moveTo(x, y - s * 0.3); ctx.lineTo(x + s * 0.6, y - s); }
  ctx.stroke();
}
function drawPortalV() {
  if (!W.portal) return;
  const p = W.portal; p.t = (p.t || 0) + 1;
  const pulse = 0.6 + 0.4 * Math.sin(W.time * 0.08), rise = Math.min(1, p.t / 40);
  const stone = { forest: '#737b6c', desert: '#c8a878', ice: '#a8bccc', volcano: '#4a3e3a', ocean: '#3a5a64' }[GFX.T.id];
  drawShadow(p.x + 0.3, p.y + 0.2, 2.2, 0.45);
  drawCylinder(p.x, p.y, 1.8, 0.35 * rise, darkHex(stone, 0.18));
  drawCylinder(p.x, p.y, 1.35, 0.7 * rise, stone);
  const [cx, cy] = W2S(p.x, p.y, 0.7 * rise);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(80,255,220,${0.6 * pulse})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, cy, 1.05 * cam.S, 1.05 * cam.S * K, 0, 0, TAU); ctx.stroke();
  ctx.strokeStyle = `rgba(80,255,220,${0.35 * pulse})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(cx, cy, 0.7 * cam.S, 0.7 * cam.S * K, 0, 0, TAU); ctx.stroke();
  ctx.strokeStyle = `rgba(150,255,235,${0.9 * pulse})`; ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + W.time * 0.004; runeGlyph(cx + Math.cos(a) * 0.87 * cam.S, cy + Math.sin(a) * 0.87 * cam.S * K, 6, i); }
  const [fx, fy] = W2S(p.x, p.y + 1.35, 0.35 * rise); for (let i = -2; i <= 2; i++) runeGlyph(fx + i * 18, fy, 5, i + 7);
  const h = 4.5 * cam.S * rise, w = 0.9 * cam.S;
  const g = ctx.createLinearGradient(0, cy - h, 0, cy); g.addColorStop(0, 'rgba(80,255,220,0)'); g.addColorStop(1, `rgba(80,255,220,${0.35 * pulse})`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, w, w * K, 0, 0, Math.PI); ctx.lineTo(cx - w, cy - h); ctx.lineTo(cx + w, cy - h); ctx.closePath(); ctx.fill();
  glowAt(p.x, p.y, 0.8, 2.2, '#50ffdc', 0.35 * pulse);
  ctx.restore();
  if (W.time % 4 === 0) W.fx.push({ k: 'p', x: p.x + rand(-0.8, 0.8), y: p.y + rand(-0.5, 0.5), z: 0.8, vx: 0, vy: 0, vz: rand(3, 6), col: '#8affe6', t: 0, life: 40, r: 0.06 });
  text(p.label || 'Màn kế tiếp ▲', cx, cy - h * 0.55, { size: 15, color: '#c8fff2', align: 'center', stroke: '#03221c', sw: 5, bold: true });
}

// ---------------- cảnh trại đêm cho Sảnh Chờ ----------------
const CAMP = { t: 0, embers: [] };
function drawCampScene() {
  CAMP.t++; const t = CAMP.t;
  const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#0b1422'); g.addColorStop(0.55, '#16202a'); g.addColorStop(1, '#1c1a14'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = 'rgba(255,255,240,0.7)'; for (let i = 0; i < 70; i++) { const x = (i * 137.5) % VW, y = (i * 61.7) % (VH * 0.45); const a = 0.3 + 0.7 * Math.abs(Math.sin(t * 0.02 + i)); ctx.globalAlpha = a; ctx.fillRect(x, y, 1.6, 1.6); } ctx.globalAlpha = 1;
  ctx.fillStyle = '#e8e6d8'; ctx.beginPath(); ctx.arc(VW * 0.82, VH * 0.14, 34, 0, TAU); ctx.fill(); ctx.fillStyle = '#0b1422'; ctx.beginPath(); ctx.arc(VW * 0.82 + 12, VH * 0.14 - 6, 30, 0, TAU); ctx.fill();
  const ridge = (yb, amp, col, seed) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, VH); for (let x = 0; x <= VW; x += 20) { const y = yb + Math.sin(x * 0.006 + seed) * amp + Math.sin(x * 0.017 + seed * 2) * amp * 0.4; ctx.lineTo(x, y); } ctx.lineTo(VW, VH); ctx.closePath(); ctx.fill(); };
  ridge(VH * 0.5, 40, '#121c26', 1); ridge(VH * 0.58, 30, '#0f1820', 3);
  const tree = (x, yb, h, col) => { ctx.fillStyle = col; for (let k = 0; k < 4; k++) { const w = h * (0.32 - k * 0.06), yy = yb - h * (0.2 + k * 0.22); ctx.beginPath(); ctx.moveTo(x - w, yy + h * 0.22); ctx.lineTo(x, yy - h * 0.12); ctx.lineTo(x + w, yy + h * 0.22); ctx.closePath(); ctx.fill(); } ctx.fillRect(x - 3, yb - h * 0.2, 6, h * 0.2); };
  for (let i = 0; i < 22; i++) tree((i * 97) % VW, VH * 0.64 + (i % 3) * 8, 90 + (i * 37) % 60, '#0b1218');
  ctx.fillStyle = '#1e1a12'; ctx.fillRect(0, VH * 0.7, VW, VH * 0.3);
  const fx = VW * 0.93, fy = VH * 0.74;
  const glow = ctx.createRadialGradient(fx, fy, 10, fx, fy, VH * 0.55); glow.addColorStop(0, `rgba(255,150,60,${0.32 + 0.04 * Math.sin(t * 0.2)})`); glow.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = glow; ctx.fillRect(0, 0, VW, VH);
  // lều
  const tent = (x, y, s) => { ctx.beginPath(); ctx.moveTo(x - 90 * s, y); ctx.lineTo(x, y - 110 * s); ctx.lineTo(x + 90 * s, y); ctx.closePath(); ctx.fillStyle = '#5a3a22'; ctx.fill(); ctx.strokeStyle = '#1a0e06'; ctx.lineWidth = 3; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y - 110 * s); ctx.lineTo(x + 90 * s, y); ctx.lineTo(x + 20 * s, y); ctx.closePath(); ctx.fillStyle = '#3a2414'; ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 20 * s, y); ctx.lineTo(x, y - 60 * s); ctx.lineTo(x + 14 * s, y); ctx.closePath(); ctx.fillStyle = '#ffb060'; ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = '#2a1a0e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 110 * s); ctx.lineTo(x, y - 130 * s); ctx.stroke(); ctx.fillStyle = '#c0402e'; ctx.beginPath(); ctx.moveTo(x, y - 130 * s); ctx.lineTo(x + 26 * s, y - 124 * s + Math.sin(t * 0.1) * 3); ctx.lineTo(x, y - 118 * s); ctx.fill(); };
  tent(VW * 0.74, VH * 0.62, 0.75); tent(VW * 0.98, VH * 0.6, 0.6);
  // lửa trại
  ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 9; ctx.lineCap = 'round'; for (const a of [-0.4, 0.4, 0]) { ctx.beginPath(); ctx.moveTo(fx - Math.cos(a) * 34, fy + 6); ctx.lineTo(fx + Math.cos(a) * 34, fy - 4); ctx.stroke(); }
  for (let i = 0; i < 3; i++) { const f = 0.75 + 0.25 * Math.sin(t * 0.33 + i * 2.1); const h = (70 - i * 18) * f, w = 24 - i * 6; ctx.fillStyle = ['#ff5a1a', '#ff9a2e', '#ffe08a'][i]; ctx.beginPath(); ctx.moveTo(fx - w, fy); ctx.quadraticCurveTo(fx - w * 0.9, fy - h * 0.6, fx + Math.sin(t * 0.2 + i) * 6, fy - h); ctx.quadraticCurveTo(fx + w * 0.9, fy - h * 0.6, fx + w, fy); ctx.closePath(); ctx.fill(); }
  if (t % 3 === 0) CAMP.embers.push({ x: fx + rand(-14, 14), y: fy - 20, vx: rand(-0.4, 0.4), vy: rand(-1.6, -0.8), life: rand(60, 120), t: 0 });
  for (const e of CAMP.embers) { e.t++; e.x += e.vx + Math.sin(e.t * 0.05) * 0.3; e.y += e.vy; const a = 1 - e.t / e.life; ctx.fillStyle = `rgba(255,${160 + 60 * a},60,${a})`; ctx.fillRect(e.x, e.y, 2.5, 2.5); }
  CAMP.embers = CAMP.embers.filter((e) => e.t < e.life);
  // thợ săn xem trước trang bị
  if (VW >= 900 && typeof SAVE !== 'undefined') {
    const st = buildStats(SAVE, [], null);
    if (!CAMP.p || CAMP.key !== JSON.stringify(SAVE.equip)) { CAMP.p = makePlayer(st); CAMP.key = JSON.stringify(SAVE.equip); }
    const pp2 = CAMP.p; pp2.st = st; pp2.face = 0.3 * Math.sin(CAMP.t * 0.008); pp2.x = 0; pp2.y = 0;
    pp2.state = 'free'; pp2.charge = 0;
    const S0 = cam.S, cx0 = cam.x, cy0 = cam.y, sx0 = cam.sx, sy0 = cam.sy;
    cam.S = Math.min(230, VH * 0.26); cam.x = (VW / 2 - VW * 0.74) / cam.S; cam.y = (VH / 2 - VH * 0.9) / (cam.S * K); cam.sx = 0; cam.sy = 0;
    drawHunter(pp2, { preview: true, t: CAMP.t });
    cam.S = S0; cam.x = cx0; cam.y = cy0; cam.sx = sx0; cam.sy = sy0;
  }
  const v = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.4, VW / 2, VH / 2, Math.max(VW, VH) * 0.8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)'); ctx.fillStyle = v; ctx.fillRect(0, 0, VW, VH);
}
// ảnh thu nhỏ map cho Sảnh
function drawThumb(g, w, h, idx) {
  const T = THEME[idx]; const R = seeded(idx * 31 + 5);
  const sky = { forest: ['#1a2a16', '#2e4422'], desert: ['#e8a860', '#f0d098'], ice: ['#8ab8d8', '#dfeef8'], volcano: ['#2a0a06', '#6a1a0a'], ocean: ['#04121a', '#0e3440'] }[T.id];
  let gr = g.createLinearGradient(0, 0, 0, h * 0.55); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = T.base[0]; g.fillRect(0, h * 0.55, w, h * 0.45);
  for (let i = 0; i < 40; i++) { g.fillStyle = rgba(T.blot[i % T.blot.length], 0.6); g.beginPath(); g.ellipse(R() * w, h * 0.58 + R() * h * 0.42, 6 + R() * 18, 3 + R() * 6, 0, 0, TAU); g.fill(); }
  g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,0.6)';
  if (T.id === 'forest') { for (let i = 0; i < 7; i++) { const x = i * w / 6 + (R() - 0.5) * 16; g.fillStyle = '#2a1a0e'; g.fillRect(x - 3, h * 0.35, 6, h * 0.22); leafCluster(g, x, h * (0.22 + R() * 0.12), 20 + R() * 14, ['#16290f', '#22401a', '#2e5622', '#3f7029'][i % 4], R); leafCluster(g, x + 6, h * 0.18 + R() * 8, 10 + R() * 6, '#5c9238', R, 7); } g.fillStyle = 'rgba(255,240,180,0.18)'; g.beginPath(); g.moveTo(w * 0.3, 0); g.lineTo(w * 0.42, 0); g.lineTo(w * 0.6, h); g.lineTo(w * 0.45, h); g.fill(); }
  if (T.id === 'desert') { g.fillStyle = '#c2844c'; g.beginPath(); g.moveTo(0, h * 0.55); g.lineTo(w * 0.2, h * 0.3); g.lineTo(w * 0.45, h * 0.35); g.lineTo(w * 0.55, h * 0.55); g.closePath(); g.fill(); g.stroke(); for (let i = 0; i < 3; i++) { const x = w * (0.62 + i * 0.12); g.fillStyle = '#d8b88a'; g.fillRect(x, h * 0.32 + i * 5, 10, h * 0.24); g.strokeRect(x, h * 0.32 + i * 5, 10, h * 0.24); } }
  if (T.id === 'ice') { for (let i = 0; i < 4; i++) { const x = w * (0.1 + i * 0.25), s = 40 + R() * 30; g.fillStyle = '#eef6fb'; g.beginPath(); g.moveTo(x - s, h * 0.56); g.lineTo(x, h * 0.56 - s); g.lineTo(x + s, h * 0.56); g.fill(); g.stroke(); g.fillStyle = '#9ecbe6'; g.beginPath(); g.moveTo(x, h * 0.56 - s); g.lineTo(x + s, h * 0.56); g.lineTo(x + 6, h * 0.56); g.fill(); } }
  if (T.id === 'volcano') { g.fillStyle = '#1a1210'; g.beginPath(); g.moveTo(w * 0.15, h * 0.56); g.lineTo(w * 0.42, h * 0.12); g.lineTo(w * 0.58, h * 0.12); g.lineTo(w * 0.85, h * 0.56); g.fill(); g.stroke(); g.fillStyle = '#ff6a1a'; g.beginPath(); g.ellipse(w * 0.5, h * 0.12, w * 0.08, 5, 0, 0, TAU); g.fill(); g.strokeStyle = '#ff8a2e'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.48, h * 0.15); g.lineTo(w * 0.44, h * 0.35); g.lineTo(w * 0.47, h * 0.55); g.stroke(); g.strokeStyle = '#ff6a1a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(R() * w, h * 0.6 + R() * h * 0.4); g.lineTo(R() * w, h * 0.6 + R() * h * 0.4); g.stroke(); } }
  if (T.id === 'ocean') { for (let i = 0; i < 6; i++) { g.strokeStyle = ['#e86aa0', '#ff9a5a', '#a86aff', '#5ad8c8'][i % 4]; g.lineWidth = 4; const x = w * (0.08 + i * 0.17); g.beginPath(); g.moveTo(x, h * 0.62); g.lineTo(x - 6, h * 0.48); g.moveTo(x, h * 0.62); g.lineTo(x + 8, h * 0.5); g.stroke(); } g.fillStyle = 'rgba(120,230,220,0.15)'; g.beginPath(); g.moveTo(w * 0.5, 0); g.lineTo(w * 0.58, 0); g.lineTo(w * 0.7, h); g.lineTo(w * 0.55, h); g.fill(); }
  gr = g.createLinearGradient(0, h * 0.5, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.6)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
}
