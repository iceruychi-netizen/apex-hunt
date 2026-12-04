// =====================================================================
//  ĐỊA HÌNH MỚI CHO 5 MAP
//   · Nền sinh từ nhiễu theo vùng có chủ đích (lối mòn, bãi trống, mảng băng,
//     mảng tro, gò cát...) + bản đồ độ cao được chiếu sáng → nền nổi khối.
//   · Chi tiết rải theo cụm ở mép vùng (cỏ, hoa, sỏi, lá, nấm, vết nứt...),
//     vẽ nét ở độ phân giải màn hình.
//   · Vùng nguy hiểm tĩnh (bùn, cát lún, băng trơn, dung nham) được "đúc" vào
//     địa hình với mép tự nhiên; mỗi khung chỉ vẽ thêm lớp động (sủi bọt, ánh).
// =====================================================================
const TERR = { F: 14, L: (() => { const v = [-0.6, -0.62, 0.5], l = Math.hypot(v[0], v[1], v[2]); return v.map((a) => a / l); })() };
const rgb1 = (h) => { const [r, g, b] = hexRgb(h); return [r / 255, g / 255, b / 255]; };
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function terNoise(seed) {
  const R = seeded(seed), perm = new Uint8Array(512), val = new Float32Array(256), p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) { const j = (R() * (i + 1)) | 0, t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  for (let i = 0; i < 256; i++) val[i] = R();
  const n = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = val[perm[X + perm[Y]]], b = val[perm[X + 1 + perm[Y]]], c = val[perm[X + perm[Y + 1]]], d = val[perm[X + 1 + perm[Y + 1]]];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, f = 1, t = 0; for (let i = 0; i < o; i++) { s += a * n(x * f + i * 17.3, y * f + i * 9.1); t += a; a *= 0.5; f *= 2.03; } return s / t; };
  const C = new Float32Array(4);
  // Voronoi: C[0]=F1, C[1]=F2, C[2]=mã ô (0..1), C[3]=góc tới tâm ô
  const cell = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y); let f1 = 9, f2 = 9, id = 0, ax = 0, ay = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = xi + i, cy = yi + j, hh = perm[(cx & 255) + perm[cy & 255]];
      const px = cx + 0.12 + 0.76 * val[hh], py = cy + 0.12 + 0.76 * val[(hh + 37) & 255], dx = px - x, dy = py - y, d = dx * dx + dy * dy;
      if (d < f1) { f2 = f1; f1 = d; id = hh; ax = dx; ay = dy; } else if (d < f2) f2 = d;
    }
    C[0] = Math.sqrt(f1); C[1] = Math.sqrt(f2); C[2] = val[id]; C[3] = Math.atan2(ay, ax); return C;
  };
  return { n, fbm, cell, R };
}
// ---------- trường nền: màu + độ cao + phát sáng + mặt nạ ----------
function terField(bio, F) {
  const m = MARG, Wm = W.aw + 2 * m, Hm = W.ah + 2 * m, w = Math.ceil(Wm * F), h = Math.ceil(Hm * F), N = w * h;
  const col = new Float32Array(N * 3), H = new Float32Array(N), E = new Float32Array(N * 3), M = new Float32Array(N * 2), o = new Float32Array(9);
  for (let j = 0; j < h; j++) {
    const y = -W.ah / 2 - m + (j + 0.5) / F;
    for (let i = 0; i < w; i++) {
      const x = -W.aw / 2 - m + (i + 0.5) / F, k = j * w + i;
      o[4] = o[5] = o[6] = o[7] = o[8] = 0; bio(x, y, o);
      col[k * 3] = o[0]; col[k * 3 + 1] = o[1]; col[k * 3 + 2] = o[2]; H[k] = o[3]; E[k * 3] = o[4]; E[k * 3 + 1] = o[5]; E[k * 3 + 2] = o[6]; M[k * 2] = o[7]; M[k * 2 + 1] = o[8];
    }
  }
  return { w, h, F, col, H, E, M, at(x, y, ch) { const i = clamp(Math.floor((x + W.aw / 2 + m) * F), 0, w - 1), j = clamp(Math.floor((y + W.ah / 2 + m) * F), 0, h - 1); return M[(j * w + i) * 2 + ch]; }, hAt(x, y) { const i = clamp(Math.floor((x + W.aw / 2 + m) * F), 0, w - 1), j = clamp(Math.floor((y + W.ah / 2 + m) * F), 0, h - 1); return H[j * w + i]; } };
}
function terBlur(A, w, h, r) {
  const T = new Float32Array(A.length), O = new Float32Array(A.length), n = 2 * r + 1;
  for (let j = 0; j < h; j++) { let s = 0; for (let i = -r; i <= r; i++) s += A[j * w + clamp(i, 0, w - 1)]; for (let i = 0; i < w; i++) { T[j * w + i] = s / n; s += A[j * w + Math.min(w - 1, i + r + 1)] - A[j * w + Math.max(0, i - r)]; } }
  for (let i = 0; i < w; i++) { let s = 0; for (let j = -r; j <= r; j++) s += T[clamp(j, 0, h - 1) * w + i]; for (let j = 0; j < h; j++) { O[j * w + i] = s / n; s += T[Math.min(h - 1, j + r + 1) * w + i] - T[Math.max(0, j - r) * w + i]; } }
  return O;
}
// chiếu sáng bản đồ độ cao: hướng sáng trên-trái, bóng hơi lạnh, sáng hơi ấm, hốc tối (AO)
function terShade(fd, o = {}) {
  const { w, h, H, col, E, F } = fd, L = TERR.L, relief = (o.relief || 1) * F * 0.5, aoK = o.ao || 2.2, warm = o.warm || [0.1, 0.06, 0], cool = o.cool || [0.03, 0.01, -0.08];
  const B = terBlur(H, w, h, 3), img = new ImageData(w, h), D = img.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, hl = H[i > 0 ? k - 1 : k], hr = H[i < w - 1 ? k + 1 : k], hu = H[j > 0 ? k - w : k], hd = H[j < h - 1 ? k + w : k];
    let nx = (hl - hr) * relief, ny = (hu - hd) * relief; const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1); nx *= inv; ny *= inv;
    const lam = nx * L[0] + ny * L[1] + inv * L[2];
    const s = clamp(1 + (lam - L[2]) * (o.contrast || 1.5), 0.42, 1.55), t = s - 1;
    const ao = clamp(1 + (H[k] - B[k]) * aoK, 0.66, 1.14);
    let r = col[k * 3] * s * ao, g = col[k * 3 + 1] * s * ao, b = col[k * 3 + 2] * s * ao;
    if (t > 0) { r += t * warm[0]; g += t * warm[1]; b += t * warm[2]; } else { r -= t * cool[0]; g -= t * cool[1]; b -= t * cool[2]; }
    r += E[k * 3]; g += E[k * 3 + 1]; b += E[k * 3 + 2];
    D[k * 4] = clamp(r, 0, 1) * 255; D[k * 4 + 1] = clamp(g, 0, 1) * 255; D[k * 4 + 2] = clamp(b, 0, 1) * 255; D[k * 4 + 3] = 255;
  }
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(img, 0, 0); return c;
}
// ---------- vùng nguy hiểm tĩnh được đúc vào địa hình ----------
const TER_BAKE = { mud: 1, sink: 1, icefloor: 1, lava: 1 };
function terZones() {
  const out = [];
  for (const z of W.zones) if (!z.life && z.alpha !== 0 && TER_BAKE[z.kind] && z.shape && z.shape.t === 'c') { z.baked = true; z.seed = z.seed || Math.random() * 100; out.push(z); }
  return out;
}
// d < 1 trong vùng; mép lượn theo nhiễu
function zoneD(N, z, x, y) { const dx = x - z.shape.x, dy = y - z.shape.y; return Math.sqrt(dx * dx + dy * dy) / z.shape.r + (N.fbm(x * 1.1 + z.seed, y * 1.1 - z.seed, 2) - 0.5) * 0.34; }

// ---------- bộ chi tiết vẽ nét ----------
const TD = {
  // đứng thẳng: bù nén dọc K để trông thẳng đứng trên màn hình
  up(g, x, y, fn) { g.save(); g.translate(x, y); g.scale(1, 1 / K); fn(); g.restore(); },
  tuft(g, x, y, s, cDark, cMid, cTip, R, n = 7) {
    TD.up(g, x, y, () => {
      g.lineCap = 'round';
      const bl = []; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 1.5 + (R() - 0.5) * 0.35, L = s * (0.55 + R() * 0.6) * (1 - Math.abs(a) * 0.25); bl.push([a, L, (R() - 0.5) * s * 0.5]); }
      for (const [a, L, ox] of bl) { const tx = ox + Math.sin(a) * L, ty = -Math.cos(a) * L; g.strokeStyle = cDark; g.lineWidth = s * 0.16; g.beginPath(); g.moveTo(ox * 0.5, 0); g.quadraticCurveTo(ox * 0.6 + tx * 0.25, ty * 0.55, tx, ty); g.stroke(); }
      for (const [a, L, ox] of bl) { const tx = ox + Math.sin(a) * L, ty = -Math.cos(a) * L; g.strokeStyle = cMid; g.lineWidth = s * 0.09; g.beginPath(); g.moveTo(ox * 0.5, -s * 0.05); g.quadraticCurveTo(ox * 0.6 + tx * 0.25, ty * 0.55, tx, ty); g.stroke(); }
      g.fillStyle = cTip; for (const [a, L, ox] of bl) { if (R() < 0.5) continue; const tx = ox + Math.sin(a) * L * 0.92, ty = -Math.cos(a) * L * 0.92; g.beginPath(); g.arc(tx, ty, s * 0.05, 0, TAU); g.fill(); }
    });
  },
  flower(g, x, y, s, petal, center, R) {
    TD.up(g, x, y, () => {
      g.strokeStyle = '#2e5a1e'; g.lineWidth = s * 0.12; g.beginPath(); g.moveTo(0, 0); g.lineTo((R() - 0.5) * s * 0.3, -s * 0.9); g.stroke();
      g.translate(0, -s * 0.9);
      const n = 5, a0 = R() * TAU; g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.arc(s * 0.08, s * 0.1, s * 0.42, 0, TAU); g.fill();
      for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU; g.fillStyle = petal; g.beginPath(); g.ellipse(Math.cos(a) * s * 0.24, Math.sin(a) * s * 0.2, s * 0.2, s * 0.13, a, 0, TAU); g.fill(); }
      g.fillStyle = center; g.beginPath(); g.arc(0, 0, s * 0.12, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(-s * 0.12, -s * 0.12, s * 0.06, 0, TAU); g.fill();
    });
  },
  leaf(g, x, y, s, rot, col) {
    g.save(); g.translate(x, y); g.rotate(rot);
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(s * 0.12, s * 0.14, s, s * 0.42, 0, 0, TAU); g.fill();
    g.fillStyle = col; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.6, s, 0); g.quadraticCurveTo(0, s * 0.6, -s, 0); g.fill();
    g.strokeStyle = darkHex(col, 0.35); g.lineWidth = Math.max(0.6, s * 0.09); g.beginPath(); g.moveTo(-s * 0.9, 0); g.lineTo(s * 0.9, 0); g.stroke();
    g.restore();
  },
  // đá cuội: bóng đổ phải-dưới, mặt sáng trên-trái, viền đậm
  pebble(g, x, y, s, col, R, cap) {
    const n = 7, pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + R() * 0.4, d = s * (0.75 + R() * 0.3); pts.push([Math.cos(a) * d, Math.sin(a) * d * 0.8]); }
    const path = (ox, oy, k) => { g.beginPath(); for (let i = 0; i <= n; i++) { const p0 = pts[i % n], p1 = pts[(i + 1) % n]; const mx = (p0[0] + p1[0]) / 2 * k + x + ox, my = (p0[1] + p1[1]) / 2 * k + y + oy; if (i === 0) g.moveTo(mx, my); else g.quadraticCurveTo(p0[0] * k + x + ox, p0[1] * k + y + oy, mx, my); } g.closePath(); };
    g.fillStyle = 'rgba(10,8,4,0.32)'; path(s * 0.22, s * 0.26, 1.04); g.fill();
    g.fillStyle = darkHex(col, 0.35); path(0, 0, 1); g.fill();
    g.fillStyle = col; path(-s * 0.08, -s * 0.12, 0.86); g.fill();
    g.fillStyle = shade(col, 0.28); path(-s * 0.2, -s * 0.24, 0.48); g.fill();
    if (cap) { g.fillStyle = cap; path(-s * 0.05, -s * 0.22, 0.72); g.fill(); }
    g.strokeStyle = darkHex(col, 0.65); g.lineWidth = Math.max(0.8, s * 0.08); path(0, 0, 1); g.stroke();
  },
  mushroom(g, x, y, s, cap, dots) {
    TD.up(g, x, y, () => {
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(s * 0.2, s * 0.05, s * 0.5, s * 0.16, 0, 0, TAU); g.fill();
      g.fillStyle = '#e8dcc0'; g.strokeStyle = '#4a3a28'; g.lineWidth = s * 0.08; g.beginPath(); g.moveTo(-s * 0.13, 0); g.lineTo(-s * 0.1, -s * 0.55); g.lineTo(s * 0.1, -s * 0.55); g.lineTo(s * 0.13, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = cap; g.beginPath(); g.moveTo(-s * 0.45, -s * 0.5); g.quadraticCurveTo(0, -s * 1.05, s * 0.45, -s * 0.5); g.quadraticCurveTo(0, -s * 0.4, -s * 0.45, -s * 0.5); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(-s * 0.15, -s * 0.72, s * 0.14, s * 0.07, -0.4, 0, TAU); g.fill();
      if (dots) { g.fillStyle = dots; for (const [dx, dy, r] of [[-0.2, -0.62, 0.06], [0.12, -0.74, 0.07], [0.27, -0.58, 0.05]]) { g.beginPath(); g.arc(dx * s, dy * s, r * s, 0, TAU); g.fill(); } }
    });
  },
  reed(g, x, y, s, R) {
    TD.up(g, x, y, () => {
      g.lineCap = 'round';
      for (let i = 0; i < 4; i++) { const ox = (i - 1.5) * s * 0.12, h = s * (0.8 + R() * 0.5), lean = (R() - 0.5) * s * 0.3; g.strokeStyle = '#3e5a26'; g.lineWidth = s * 0.07; g.beginPath(); g.moveTo(ox, 0); g.quadraticCurveTo(ox + lean * 0.3, -h * 0.5, ox + lean, -h); g.stroke(); if (i % 2 === 0) { g.fillStyle = '#5a3a1e'; g.beginPath(); g.ellipse(ox + lean, -h - s * 0.08, s * 0.05, s * 0.13, lean / s, 0, TAU); g.fill(); } }
    });
  },
  // vết nứt có chiều sâu: nét tối + mép sáng phía dưới-phải
  crack(g, pts, w, dark, lite) {
    if (pts.length < 2) return;
    const line = () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); };
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (lite) { g.save(); g.translate(w * 0.45, w * 0.55); g.strokeStyle = lite; g.lineWidth = w * 0.7; line(); g.stroke(); g.restore(); }
    g.strokeStyle = dark; g.lineWidth = w; line(); g.stroke();
  },
  walk(R, x, y, a, len, step, turn) { const p = [[x, y]]; for (let s = 0; s < len; s += step) { a += (R() - 0.5) * turn; x += Math.cos(a) * step; y += Math.sin(a) * step; p.push([x, y]); } return p; },
  sparkle(g, x, y, s, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.22, y - s * 0.22); g.lineTo(x + s, y); g.lineTo(x + s * 0.22, y + s * 0.22); g.lineTo(x, y + s); g.lineTo(x - s * 0.22, y + s * 0.22); g.lineTo(x - s, y); g.lineTo(x - s * 0.22, y - s * 0.22); g.closePath(); g.fill(); },
};
// rải điểm có chấp nhận theo xác suất
function terScatter(R, n, x0, x1, y0, y1, accept, fn) { let made = 0; for (let i = 0; i < n * 6 && made < n; i++) { const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0); if (R() < accept(x, y)) { fn(x, y); made++; } } }
// đường cong lối mòn từ chân phòng tới cổng ở đỉnh
function terPath(N, R) {
  const amp = (1.6 + R() * 1.6) * (R() < 0.5 ? -1 : 1), ph = R() * 2, ah = W.ah;
  return (y) => { const t = clamp((y + ah / 2) / ah, 0, 1), env = Math.sin(Math.PI * t); return env * (amp * Math.sin(t * Math.PI * 1.4 + ph) + (N.fbm(y * 0.16, 4.4, 2) - 0.5) * 3.2); };
}

// =====================================================================
//  RỪNG
// =====================================================================
function terForest(g, c, N, R, deep, zones, X, Y) {
  const arena = W.kind !== 'room';
  const P = arena ? null : terPath(N, R);
  const C = deep
    ? { g0: rgb1('#20391f'), g1: rgb1('#3d6534'), sun: rgb1('#5f8a45'), moss: rgb1('#1c3220'), d0: rgb1('#4a3a2a'), d1: rgb1('#6e5840'), path: rgb1('#77654e'), m0: rgb1('#2c2116'), m1: rgb1('#3c2e1e') }
    : { g0: rgb1('#29491f'), g1: rgb1('#4e7d2d'), sun: rgb1('#7da044'), moss: rgb1('#22401f'), d0: rgb1('#5a4330'), d1: rgb1('#866848'), path: rgb1('#94795a'), m0: rgb1('#2b2015'), m1: rgb1('#40301f') };
  const bio = (x, y, o) => {
    const big = N.fbm(x * 0.11 + 3.1, y * 0.11 + 7.7, 4), mid = N.fbm(x * 0.42 + 11, y * 0.42 + 2, 3), fine = N.n(x * 2.6, y * 2.6);
    let pathM = 0;
    if (P) { const pd = Math.abs(x - P(y)), pw = 0.9 + 0.35 * N.n(y * 0.45 + 5, 1.7); pathM = sstep(pw + 0.32, pw - 0.12, pd + (fine - 0.5) * 0.3); }
    let dirtM = sstep(0.37, 0.3, big + (mid - 0.5) * 0.24);
    if (arena && arenaKey() === 'ape') { const rr = Math.hypot(x / (W.aw * 0.28), y / (W.ah * 0.3)); dirtM = Math.max(dirtM, sstep(1.0, 0.75, rr + (mid - 0.5) * 0.5) * 0.85); }
    const dirt = Math.max(pathM, dirtM * 0.9);
    const lt = sstep(0.3, 0.78, mid * 0.65 + big * 0.35), sun = sstep(0.58, 0.72, N.fbm(x * 0.07 + 40, y * 0.07 + 13, 3));
    let c0 = mix3(C.g0, C.g1, lt); c0 = mix3(c0, C.sun, sun * 0.38);
    c0 = mix3(c0, C.moss, sstep(0.42, 0.3, mid) * 0.55);
    // vệt cỏ theo hướng gió (chải nhẹ) cho cảm giác thảm cỏ
    const comb = N.n(x * 0.9 + y * 0.35, y * 3.2) - 0.5; c0 = [c0[0] * (1 + comb * 0.16), c0[1] * (1 + comb * 0.16), c0[2] * (1 + comb * 0.1)];
    let dc = mix3(C.d0, C.d1, fine * 0.7 + mid * 0.3); dc = mix3(dc, C.path, pathM * 0.7);
    let col = mix3(c0, dc, dirt);
    let h = big * 0.55 + mid * 0.14 + (1 - dirt) * 0.09 + fine * 0.02 + comb * 0.012 * (1 - dirt);
    let grassM = 1 - dirt;
    for (const z of zones) {
      if (z.kind !== 'mud') continue;
      const d = zoneD(N, z, x, y); if (d > 1.4) continue;
      const inM = sstep(1.0, 0.9, d), rim = sstep(1.35, 1.0, d) * (1 - inM);
      const wet = mix3(C.m1, C.m0, sstep(0.95, 0.25, d));
      col = mix3(mix3(col, C.m1, rim * 0.55), wet, inM);
      h += -inM * 0.1 * (1.2 - d * 0.6) + inM * (N.n(x * 3, y * 3) - 0.5) * 0.015;
      grassM *= 1 - Math.max(inM, rim * 0.7);
    }
    o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; o[3] = h; o[7] = grassM; o[8] = pathM;
  };
  const fd = terField(bio, TERR.F);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(terShade(fd, { relief: 1.6, contrast: 1.4, warm: [0.08, 0.07, 0.0], cool: [0.0, 0.02, -0.06] }), 0, 0, c.lw, c.lh);
  const ppm = PPM, ax = W.aw / 2 + 1.5, ay = W.ah / 2 + 1.5;
  const inZone = (x, y) => zones.some((z) => Math.hypot(x - z.shape.x, y - z.shape.y) < z.shape.r * 1.15);
  // rễ cây lớn bò vào từ vách
  for (let i = 0; i < (arena ? 5 : 4); i++) {
    const side = (R() * 3) | 0; let x, y, a;
    if (side === 0) { x = -W.aw / 2 - 0.5; y = (R() - 0.5) * W.ah * 0.8; a = (R() - 0.5) * 0.8; } else if (side === 1) { x = W.aw / 2 + 0.5; y = (R() - 0.5) * W.ah * 0.8; a = Math.PI + (R() - 0.5) * 0.8; } else { x = (R() - 0.5) * W.aw * 0.8; y = -W.ah / 2 - 0.4; a = Math.PI / 2 + (R() - 0.5) * 0.8; }
    drawRootPath(g, R, X, Y, ppm, x, y, a, 2.5 + R() * 3.5, 0.2 + R() * 0.16);
  }
  // đá lát trên lối mòn (bậc đá cũ) + sỏi mép lối
  if (P) for (let y = -W.ah / 2 + 0.8; y < W.ah / 2 - 0.4; y += 0.9 + R() * 0.7) {
    if (R() < 0.35) continue; const x = P(y) + (R() - 0.5) * 0.7; if (inZone(x, y)) continue;
    const s = (0.22 + R() * 0.16) * ppm; TD.pebble(g, X(x), Y(y), s, ['#8e8676', '#9a917e', '#7f786a'][(R() * 3) | 0], R, R() < 0.4 ? 'rgba(96,140,60,0.75)' : null);
  }
  terScatter(R, deep ? 60 : 90, -ax, ax, -ay, ay, (x, y) => { const p = fd.at(x, y, 1), gm = fd.at(x, y, 0); return (p > 0.2 && p < 0.85 ? 0.9 : 0) + (gm < 0.5 && gm > 0.1 ? 0.3 : 0); }, (x, y) => { if (inZone(x, y)) return; TD.pebble(g, X(x), Y(y), (0.06 + R() * 0.08) * ppm, ['#8a8272', '#6e685c', '#a09884'][(R() * 3) | 0], R); });
  // lá rụng trên đất
  terScatter(R, deep ? 160 : 120, -ax, ax, -ay, ay, (x, y) => 1 - fd.at(x, y, 0) * 0.85, (x, y) => { if (inZone(x, y)) return; TD.leaf(g, X(x), Y(y), (0.07 + R() * 0.06) * ppm, R() * TAU, ['#b8742e', '#9a5a26', '#c9a03a', '#7a8a2e', '#8a4a22'][(R() * 5) | 0]); });
  // đá rêu lớn sát mép sân
  for (let i = 0; i < (arena ? 8 : 6); i++) {
    const edge = R() < 0.5; const x = edge ? (R() < 0.5 ? -1 : 1) * (W.aw / 2 - 0.6 - R() * 2.2) : (R() - 0.5) * W.aw * 0.8, y = edge ? (R() - 0.5) * W.ah * 0.85 : (R() < 0.5 ? -1 : 1) * (W.ah / 2 - 0.6 - R() * 1.8);
    if (inZone(x, y)) continue;
    stoneG(g, X(x), Y(y), (0.3 + R() * 0.45) * ppm, ['#6f7766', '#62695c', '#7a8070'][(R() * 3) | 0], { cap: R() < 0.8 ? 'rgba(96,146,58,0.95)' : null, rot: (R() - 0.5) * 0.6 });
    for (let k = 0; k < 3; k++) if (R() < 0.6) TD.mushroom(g, X(x + (R() - 0.3) * 0.9), Y(y + 0.25 + R() * 0.4), (0.12 + R() * 0.08) * ppm, R() < 0.6 ? '#c8402e' : '#a8743e', R() < 0.6 ? '#f4ead8' : null);
  }
  // cỏ: dày ở mép đất/lối mòn và quanh bùn, thưa ở giữa bãi cỏ
  const near = (x, y) => { let mn = 1; for (const [dx, dy] of [[0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) mn = Math.min(mn, fd.at(x + dx, y + dy, 0)); return mn; };
  const cols = deep ? ['#1c3418', '#3a6a2e', '#86b45a'] : ['#24461a', '#4f8a2e', '#a8d468'];
  terScatter(R, deep ? 900 : 1100, -ax, ax, -ay, ay, (x, y) => { const gm = fd.at(x, y, 0); if (gm < 0.5) return 0; const e = near(x, y); return e < 0.4 ? 0.95 : 0.16; }, (x, y) => TD.tuft(g, X(x), Y(y), (0.16 + R() * 0.13) * ppm, cols[0], cols[1], cols[2], R, 5 + ((R() * 4) | 0)));
  // cụm hoa trên đồng cỏ sáng
  if (!deep) for (let p = 0; p < 9; p++) {
    let cx = 0, cy = 0, ok = false; for (let t = 0; t < 20 && !ok; t++) { cx = (R() - 0.5) * W.aw * 0.9; cy = (R() - 0.5) * W.ah * 0.9; ok = fd.at(cx, cy, 0) > 0.85 && !inZone(cx, cy); }
    if (!ok) continue; const kind = (R() * 3) | 0, petal = ['#f4f0e4', '#f4d23a', '#e88ac8'][kind], cen = ['#f0c030', '#c87a1a', '#f8e8a0'][kind];
    for (let k = 0; k < 7 + R() * 8; k++) { const x = cx + (R() - 0.5) * 1.6, y = cy + (R() - 0.5) * 1.1; if (fd.at(x, y, 0) > 0.6) TD.flower(g, X(x), Y(y), (0.1 + R() * 0.05) * ppm, petal, cen, R); }
  }
  // quanh vùng bùn: lau sậy + ánh nước ướt
  for (const z of zones) if (z.kind === 'mud') {
    const r = z.shape.r;
    for (let k = 0; k < 4; k++) { const a = R() * TAU, d = r * (1.0 + R() * 0.15); TD.reed(g, X(z.shape.x + Math.cos(a) * d), Y(z.shape.y + Math.sin(a) * d), (0.35 + R() * 0.2) * ppm, R); }
    g.save(); g.globalCompositeOperation = 'screen';
    for (let k = 0; k < 4; k++) { const a = R() * TAU, d = r * R() * 0.6, x = X(z.shape.x + Math.cos(a) * d), y = Y(z.shape.y + Math.sin(a) * d), rw = (0.25 + R() * 0.35) * r * ppm; const gr = g.createRadialGradient(x, y, 0, x, y, rw); gr.addColorStop(0, 'rgba(150,170,190,0.28)'); gr.addColorStop(1, 'rgba(150,170,190,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rw, rw * 0.6, R(), 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(220,230,240,0.35)'; g.lineWidth = 0.05 * ppm; g.lineCap = 'round';
    for (let k = 0; k < 5; k++) { const a = R() * TAU, d = r * R() * 0.55, x = X(z.shape.x + Math.cos(a) * d), y = Y(z.shape.y + Math.sin(a) * d), L = (0.2 + R() * 0.3) * ppm; g.beginPath(); g.moveTo(x - L, y); g.quadraticCurveTo(x, y - L * 0.25, x + L, y); g.stroke(); }
    g.restore();
  }
}

// =====================================================================
//  SA MẠC — đồi cát gợn sóng gió, mảng đất sét nứt nẻ, bậc đá sa thạch cổ
// =====================================================================
function terDesert(g, c, N, R, deep, zones, X, Y) {
  const C = deep
    ? { s0: rgb1('#9c5432'), s1: rgb1('#cc8150'), hp: rgb1('#d39a70'), damp: rgb1('#7a4026'), dampC: rgb1('#5e2e1a') }
    : { s0: rgb1('#c08a52'), s1: rgb1('#e4bb7e'), hp: rgb1('#ead3a6'), damp: rgb1('#a27242'), dampC: rgb1('#8a5c32') };
  const th = 0.42 + (R() - 0.5) * 0.3, ct = Math.cos(th), st = Math.sin(th);
  const bio = (x, y, o) => {
    const big = N.fbm(x * 0.07 + 2, y * 0.07 + 9, 4), mid = N.fbm(x * 0.3 + 5, y * 0.3 + 1, 3), warp = N.fbm(x * 0.22 + 20, y * 0.22 + 3, 2);
    const hp = sstep(0.6, 0.66, N.fbm(x * 0.15 + 11, y * 0.15 + 5, 3));
    const wl = 0.5 + 0.25 * N.n(x * 0.12 + 3, y * 0.12), rip = Math.sin((x * ct + y * st + warp * 3.4) * TAU / wl), ripM = sstep(0.35, 0.7, mid) * (1 - hp) * (0.5 + 0.5 * big);
    let col = mix3(C.s0, C.s1, big * 0.65 + mid * 0.35);
    col = mix3(col, C.hp, hp * 0.9);
    let h = big * 1.15 + mid * 0.12 + rip * 0.0085 * ripM - hp * 0.02;
    for (const z of zones) {
      if (z.kind !== 'sink') continue;
      const dx = x - z.shape.x, dy = y - z.shape.y, d = zoneD(N, z, x, y); if (d > 1.45) continue;
      const inM = sstep(1.02, 0.88, d), rim = sstep(1.4, 1.0, d) * (1 - inM), a = Math.atan2(dy, dx);
      col = mix3(col, mix3(C.damp, C.dampC, sstep(0.9, 0.1, d)), inM * 0.85);
      h += -inM * 0.2 * Math.pow(Math.max(0, 1 - d), 1.4) + inM * 0.007 * Math.sin(d * TAU * 3.2 - a * 1.0) + rim * 0.025;
    }
    o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; o[3] = h; o[7] = hp; o[8] = ripM;
  };
  const fd = terField(bio, TERR.F);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(terShade(fd, { relief: 1.8, contrast: 1.55, warm: [0.1, 0.06, 0.0], cool: [0.0, 0.0, -0.07] }), 0, 0, c.lw, c.lh);
  const ppm = PPM, ax = W.aw / 2 + 1.5, ay = W.ah / 2 + 1.5, arena = W.kind !== 'room';
  const inZone = (x, y) => zones.some((z) => Math.hypot(x - z.shape.x, y - z.shape.y) < z.shape.r * 1.2);
  // đất sét nứt nẻ: mạng nứt đa giác trong các mảng sáng
  for (let i = 0; i < 70; i++) {
    const x = (R() - 0.5) * W.aw * 1.1, y = (R() - 0.5) * W.ah * 1.1; if (fd.at(x, y, 0) < 0.6 || inZone(x, y)) continue;
    const pts = TD.walk(R, x, y, R() * TAU, 0.8 + R() * 1.4, 0.22, 1.1).filter(([px, py]) => fd.at(px, py, 0) > 0.35).map(([px, py]) => [X(px), Y(py)]);
    TD.crack(g, pts, 0.05 * ppm, deep ? '#6a3a22' : '#9a7446', deep ? 'rgba(255,200,170,0.35)' : 'rgba(255,246,220,0.6)');
  }
  // bậc đá sa thạch cổ nửa vùi cát
  for (let cl = 0; cl < (arena ? 0 : 2); cl++) {
    let cx = 0, cy = 0, ok = false; for (let t = 0; t < 20 && !ok; t++) { cx = (R() - 0.5) * W.aw * 0.75; cy = (R() - 0.5) * W.ah * 0.75; ok = !inZone(cx, cy) && Math.hypot(cx, cy - W.ah / 2 + 2) > 3; }
    if (!ok) continue; const rot = (R() - 0.5) * 0.5;
    for (let i = 0; i < 6; i++) { if (R() < 0.3) continue; const u = (i % 3) - 1, v = Math.floor(i / 3) - 0.5; const x = cx + (u * Math.cos(rot) - v * Math.sin(rot)) * 0.95, y = cy + (u * Math.sin(rot) + v * Math.cos(rot)) * 0.95; terSlab(g, X(x), Y(y), 0.42 * ppm, rot + (R() - 0.5) * 0.15, deep ? '#b87a52' : '#d8bb8a', R); }
  }
  // sỏi thành cụm
  for (let cl = 0; cl < 10; cl++) { const cx = (R() - 0.5) * W.aw, cy = (R() - 0.5) * W.ah; if (inZone(cx, cy)) continue; for (let k = 0; k < 4 + R() * 7; k++) TD.pebble(g, X(cx + (R() - 0.5) * 1.2), Y(cy + (R() - 0.5) * 0.9), (0.05 + R() * 0.1) * ppm, deep ? ['#8a4a30', '#a86a48', '#6e3a26'][(R() * 3) | 0] : ['#a88a5e', '#8e7350', '#c0a070'][(R() * 3) | 0], R); }
  // tảng đá tầng sát mép
  for (let i = 0; i < 7; i++) { const sx = R() < 0.5 ? -1 : 1, x = sx * (W.aw / 2 - 0.5 - R() * 2), y = (R() - 0.5) * W.ah * 0.85; strataRock(g, R, X(x), Y(y), (0.35 + R() * 0.5) * ppm, deep ? ['#9a5034', '#7a3a24', '#b8643c'] : ['#b88a58', '#a07448', '#cfa46c']); }
  // bụi cây khô + xương
  terScatter(R, 18, -ax, ax, -ay, ay, (x, y) => (Math.abs(x) > W.aw / 2 - 3 || Math.abs(y) > W.ah / 2 - 2.5 ? 0.8 : 0.08), (x, y) => { if (!inZone(x, y)) TD.tuft(g, X(x), Y(y), (0.22 + R() * 0.12) * ppm, '#4a3018', '#8a6a34', '#c8a860', R, 6 + ((R() * 4) | 0)); });
  if (!arena) { const bx = (R() - 0.5) * W.aw * 0.7, by = (R() - 0.5) * W.ah * 0.6; if (!inZone(bx, by)) ribcage(g, R, X(bx), Y(by), (0.7 + R() * 0.4) * ppm, R() * TAU, '#e9dfc8'); const sx = (R() - 0.5) * W.aw * 0.8, sy = (R() - 0.5) * W.ah * 0.7; if (!inZone(sx, sy)) beastSkull(g, X(sx), Y(sy), (0.4 + R() * 0.2) * ppm, R() * TAU, '#e6dcc4', R() < 0.6); }
  // vệt gió quét cát
  g.lineCap = 'round';
  for (let i = 0; i < 26; i++) { const x = (R() - 0.5) * W.aw, y = (R() - 0.5) * W.ah, L = (0.6 + R() * 1.2) * ppm; g.strokeStyle = deep ? 'rgba(255,210,170,0.22)' : 'rgba(255,248,225,0.35)'; g.lineWidth = 0.03 * ppm; g.beginPath(); g.moveTo(X(x), Y(y)); g.quadraticCurveTo(X(x) + L * 0.5 * ct, Y(y) + L * 0.5 * st - 3, X(x) + L * ct, Y(y) + L * st); g.stroke(); }
  // miệng cát lún: vòng gợn đồng tâm sắc nét
  for (const z of zones) if (z.kind === 'sink') {
    const r = z.shape.r; g.strokeStyle = deep ? 'rgba(60,24,10,0.25)' : 'rgba(90,60,30,0.24)'; g.lineWidth = 0.03 * ppm;
    for (let k = 1; k <= 2; k++) { const rr = r * k * 0.3; g.beginPath(); g.ellipse(X(z.shape.x), Y(z.shape.y), rr * ppm, rr * ppm, 0, 0, TAU); g.stroke(); }
  }
}
// phiến đá lát vát cạnh, nửa vùi
function terSlab(g, x, y, s, rot, col, R, drift = '228,190,130') {
  g.save(); g.translate(x, y); g.rotate(rot);
  const w = s * (0.9 + R() * 0.2), h = s * (0.85 + R() * 0.2), b = s * 0.12;
  g.fillStyle = 'rgba(40,24,8,0.35)'; g.fillRect(-w + b, -h + b * 1.6, w * 2, h * 2);
  g.fillStyle = darkHex(col, 0.32); g.fillRect(-w, -h, w * 2, h * 2);
  g.fillStyle = col; g.fillRect(-w + b, -h + b, w * 2 - b * 2, h * 2 - b * 2);
  g.fillStyle = shade(col, 0.25); g.fillRect(-w, -h, w * 2, b); g.fillRect(-w, -h, b, h * 2);
  g.strokeStyle = darkHex(col, 0.5); g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(-w * 0.3, -h); g.lineTo(-w * 0.1, -h * 0.2); g.lineTo(w * 0.4, h * 0.3); g.stroke();
  if (drift) { const sg = g.createLinearGradient(0, h * 0.2, 0, h); sg.addColorStop(0, `rgba(${drift},0)`); sg.addColorStop(1, `rgba(${drift},0.9)`); g.fillStyle = sg; g.fillRect(-w, h * 0.2, w * 2, h * 0.8 + 1); }
  g.restore();
}
// =====================================================================
//  NÚI BĂNG — tuyết dồn theo gió, mặt băng xanh trong có vết nứt và bọt khí
// =====================================================================
function terIce(g, c, N, R, deep, zones, X, Y) {
  const C = deep
    ? { s0: rgb1('#93abc2'), s1: rgb1('#cddcea'), i0: rgb1('#3a74a2'), i1: rgb1('#72aad4'), iD: rgb1('#2a5a86'), p0: rgb1('#8ec6e6'), p1: rgb1('#cdeaf8') }
    : { s0: rgb1('#bcd0e0'), s1: rgb1('#f3f8fc'), i0: rgb1('#6aa2ca'), i1: rgb1('#a6d0ea'), iD: rgb1('#4a84b2'), p0: rgb1('#9fd0ec'), p1: rgb1('#e2f4fc') };
  const bio = (x, y, o) => {
    const big = N.fbm(x * 0.09 + 1, y * 0.09 + 4, 4), mid = N.fbm(x * 0.32, y * 0.32, 3), sas = N.n(x * 0.55 + y * 0.25, y * 2.4);
    const iceM = sstep(0.61, 0.66, N.fbm(x * 0.13 + 40, y * 0.13 + 2, 3));
    let snow = mix3(C.s0, C.s1, big * 0.45 + mid * 0.55);
    let ice = mix3(C.i0, C.i1, mid); ice = mix3(ice, C.iD, sstep(0.55, 0.85, N.n(x * 1.1 + 7, y * 1.1)) * 0.45);
    const frost = iceM * (1 - iceM) * 4, deepI = sstep(0.66, 0.8, N.fbm(x * 0.13 + 40, y * 0.13 + 2, 3));
    ice = mix3(ice, C.iD, deepI * 0.35);
    let col = mix3(mix3(snow, ice, iceM), [0.93, 0.97, 1.0], frost * 0.55);
    let h = big * 0.95 + mid * 0.16 + sas * 0.05 * (1 - iceM) - iceM * 0.012;
    let snowM = 1 - iceM;
    for (const z of zones) {
      if (z.kind !== 'icefloor') continue;
      const d = zoneD(N, z, x, y); if (d > 1.4) continue;
      const inM = sstep(1.0, 0.9, d), rim = sstep(1.35, 1.0, d) * (1 - inM);
      col = mix3(col, mix3(C.p0, C.p1, sstep(1.0, 0.15, d)), inM);
      h = h - inM * 0.01 - inM * sas * 0.05 + rim * 0.01; col = mix3(col, [0.94, 0.97, 1.0], rim * 0.5); snowM *= 1 - inM;
    }
    o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; o[3] = h; o[7] = snowM; o[8] = iceM;
  };
  const fd = terField(bio, TERR.F);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(terShade(fd, { relief: 1.5, contrast: 1.35, warm: [0.05, 0.04, 0.02], cool: [0.03, 0.0, -0.1] }), 0, 0, c.lw, c.lh);
  const ppm = PPM, ax = W.aw / 2 + 1.5, ay = W.ah / 2 + 1.5;
  const inZone = (x, y) => zones.some((z) => Math.hypot(x - z.shape.x, y - z.shape.y) < z.shape.r * 1.1);
  // vết nứt + bọt khí trên mặt băng
  const iceCrack = (x, y, len) => { const pts = TD.walk(R, x, y, R() * TAU, len, 0.2, 0.9).map(([px, py]) => [X(px), Y(py)]); TD.crack(g, pts, 0.035 * ppm, 'rgba(40,100,150,0.4)', null); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 0.02 * ppm; g.beginPath(); g.moveTo(pts[0][0] - 1, pts[0][1] - 1); for (const p of pts) g.lineTo(p[0] - 1, p[1] - 1); g.stroke(); };
  for (let i = 0; i < 60; i++) { const x = (R() - 0.5) * W.aw * 1.05, y = (R() - 0.5) * W.ah * 1.05; if (fd.at(x, y, 1) > 0.6 && !inZone(x, y)) iceCrack(x, y, 0.6 + R() * 1.4); }
  for (const z of zones) if (z.kind === 'icefloor') { for (let k = 0; k < 6; k++) { const a = R() * TAU; iceCrack(z.shape.x + Math.cos(a) * z.shape.r * 0.2, z.shape.y + Math.sin(a) * z.shape.r * 0.2, z.shape.r * (0.5 + R() * 0.5)); } g.save(); g.globalCompositeOperation = 'screen'; const x = X(z.shape.x - z.shape.r * 0.3), y = Y(z.shape.y - z.shape.r * 0.35), rr = z.shape.r * 0.45 * ppm; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rr, rr * 0.45, -0.4, 0, TAU); g.fill(); g.restore(); }
  // vệt bóng loáng trên mặt băng
  g.save(); g.globalCompositeOperation = 'screen'; g.lineCap = 'round';
  terScatter(R, 36, -ax, ax, -ay, ay, (x, y) => (fd.at(x, y, 1) > 0.85 ? 1 : 0), (x, y) => { const L = (0.5 + R() * 1.0) * ppm, a = -0.55 + (R() - 0.5) * 0.2, px = X(x), py = Y(y); for (const [w, al] of [[0.16, 0.12], [0.06, 0.3]]) { g.strokeStyle = `rgba(255,255,255,${al})`; g.lineWidth = w * ppm; g.beginPath(); g.moveTo(px - Math.cos(a) * L / 2, py - Math.sin(a) * L / 2); g.lineTo(px + Math.cos(a) * L / 2, py + Math.sin(a) * L / 2); g.stroke(); } });
  g.restore();
  terScatter(R, 140, -ax, ax, -ay, ay, (x, y) => (fd.at(x, y, 1) > 0.7 || inZone(x, y) ? 0.9 : 0), (x, y) => { g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(X(x), Y(y), (0.02 + R() * 0.04) * ppm, (0.015 + R() * 0.03) * ppm, R(), 0, TAU); g.fill(); });
  // đá đội tuyết sát mép + cỏ khô nhú khỏi tuyết
  for (let i = 0; i < 10; i++) {
    const edge = R() < 0.6, x = edge ? (R() < 0.5 ? -1 : 1) * (W.aw / 2 - 0.5 - R() * 2) : (R() - 0.5) * W.aw * 0.8, y = edge ? (R() - 0.5) * W.ah * 0.85 : (R() < 0.5 ? -1 : 1) * (W.ah / 2 - 0.5 - R() * 1.6);
    if (inZone(x, y)) continue; TD.pebble(g, X(x), Y(y), (0.2 + R() * 0.35) * ppm, deep ? '#5e6e80' : '#7a8a9a', R, 'rgba(250,252,255,0.96)');
    for (let k = 0; k < 2; k++) if (R() < 0.7) TD.tuft(g, X(x + (R() - 0.5) * 1.2), Y(y + 0.2 + R() * 0.5), (0.14 + R() * 0.08) * ppm, '#6a6450', '#b8ad86', '#e4dcc0', R, 5);
  }
  terScatter(R, 26, -ax, ax, -ay, ay, (x, y) => fd.at(x, y, 0) * 0.5, (x, y) => { if (!inZone(x, y)) TD.tuft(g, X(x), Y(y), (0.13 + R() * 0.07) * ppm, '#6a6450', '#a89e7a', '#ddd4b4', R, 4 + ((R() * 3) | 0)); });
  // vệt chân sói băng ngang tuyết
  if (W.kind === 'room') { let x = -W.aw / 2 + 1, y = (R() - 0.5) * W.ah * 0.6, a = (R() - 0.5) * 0.6; for (let i = 0; i < 26; i++) { a += (R() - 0.5) * 0.25; x += Math.cos(a) * 0.75; y += Math.sin(a) * 0.75; if (Math.abs(x) > W.aw / 2 - 0.5 || Math.abs(y) > W.ah / 2 - 0.5) break; if (inZone(x, y) || fd.at(x, y, 1) > 0.5) continue; const side = i % 2 ? 1 : -1, px = x - Math.sin(a) * side * 0.16, py = y + Math.cos(a) * side * 0.16; terPaw(g, X(px), Y(py), 0.09 * ppm, a); } }
  // lấp lánh trên tuyết
  terScatter(R, 60, -ax, ax, -ay, ay, (x, y) => fd.at(x, y, 0), (x, y) => TD.sparkle(g, X(x), Y(y), (0.04 + R() * 0.05) * ppm, 'rgba(255,255,255,0.95)'));
}
function terPaw(g, x, y, s, a) {
  g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.fillStyle = 'rgba(70,100,140,0.32)';
  g.beginPath(); g.ellipse(0, s * 0.35, s * 0.55, s * 0.45, 0, 0, TAU); g.fill();
  for (const [dx, dy] of [[-0.55, -0.35], [-0.2, -0.75], [0.2, -0.75], [0.55, -0.35]]) { g.beginPath(); g.ellipse(dx * s, dy * s, s * 0.2, s * 0.26, 0, 0, TAU); g.fill(); }
  g.restore();
}
// =====================================================================
//  NÚI LỬA — phiến bazan nứt, kẽ nứt âm ỉ, mảng tro, hồ dung nham có vỏ nguội
// =====================================================================
function terVolcano(g, c, N, R, deep, zones, X, Y) {
  const C = { b0: rgb1('#241d1b'), b1: rgb1('#3c312d'), ash: rgb1('#5c5450'), glow: rgb1('#ff5e14'), m0: rgb1('#9c2608'), m1: rgb1('#f08c2c'), crust: rgb1('#241614'), rim: rgb1('#161010') };
  const gk = deep ? 1.25 : 1;
  const bio = (x, y, o) => {
    const cc = N.cell(x / 1.5, y / 1.5), edge = (cc[1] - cc[0]) * 1.5, pid = cc[2];
    const big = N.fbm(x * 0.1, y * 0.1, 3), mid = N.fbm(x * 0.4 + 3, y * 0.4 + 9, 3);
    const ashM = sstep(0.56, 0.7, N.fbm(x * 0.12 + 30, y * 0.12 + 8, 3));
    const crack = sstep(0.1, 0.015, edge) * (1 - ashM * 0.85);
    let col = mix3(C.b0, C.b1, mid * 0.6 + pid * 0.4); const ps = 0.85 + pid * 0.3; col = [col[0] * ps, col[1] * ps, col[2] * ps];
    col = mix3(col, C.ash, ashM * 0.85); col = mix3(col, [0.05, 0.035, 0.03], crack);
    let h = 0.12 + pid * 0.06 + mid * 0.05 + big * 0.3 - crack * 0.14; h = h * (1 - ashM) + ashM * (0.12 + big * 0.3 + mid * 0.03);
    let glowM = crack * sstep(0.56, 0.72, N.fbm(x * 0.18 + 50, y * 0.18 + 11, 3)) * gk;
    let er = 0, eg = 0, eb = 0;
    for (const z of zones) {
      if (z.kind !== 'lava') continue;
      const d = zoneD(N, z, x, y); if (d > 2.2) continue;
      glowM = Math.max(glowM, crack * sstep(2.1, 1.1, d));
      const spill = sstep(1.7, 1.0, d) * 0.1; er += 1.0 * spill; eg += 0.35 * spill; eb += 0.05 * spill;
      if (d > 1.45) continue;
      const inM = sstep(1.0, 0.9, d), rim = sstep(1.35, 1.0, d) * (1 - inM);
      const k2 = N.cell(x / 0.55 + z.seed, y / 0.55), crustM = sstep(0.48, 0.6, k2[2]) * sstep(0.05, 0.14, (k2[1] - k2[0]) * 0.55) * sstep(0.1, 0.7, d);
      const hot = sstep(1.0, 0.25, d), mol = mix3(C.m0, C.m1, hot);
      const lava = mix3(mol, C.crust, crustM);
      col = mix3(mix3(col, C.rim, rim * 0.8), lava, inM);
      h = h * (1 - inM) + inM * (0.04 + crustM * 0.05) + rim * 0.07;
      const ek = inM * (1 - crustM) * (0.1 + hot * 0.14); er += mol[0] * ek; eg += mol[1] * ek * 0.85; eb += mol[2] * ek * 0.5;
    }
    er += C.glow[0] * glowM * 0.95; eg += C.glow[1] * glowM * 0.8; eb += C.glow[2] * glowM * 0.5;
    o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; o[3] = h; o[4] = er; o[5] = eg; o[6] = eb; o[7] = ashM; o[8] = crack;
  };
  const fd = terField(bio, TERR.F);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(terShade(fd, { relief: 1.9, contrast: 1.6, ao: 2.6, warm: [0.12, 0.04, 0.0], cool: [0.0, 0.0, 0.0] }), 0, 0, c.lw, c.lh);
  const ppm = PPM, ax = W.aw / 2 + 1.5, ay = W.ah / 2 + 1.5;
  const inZone = (x, y) => zones.some((z) => Math.hypot(x - z.shape.x, y - z.shape.y) < z.shape.r * 1.2);
  // kẽ nứt nóng sắc nét (quanh hồ dung nham + rải rác)
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
  const hotCrack = (x, y, len) => { const pts = TD.walk(R, x, y, R() * TAU, len, 0.18, 1.0).map(([px, py]) => [X(px), Y(py)]); for (const [col, w] of [['rgba(255,80,10,0.22)', 0.16], ['rgba(255,120,30,0.6)', 0.06], ['rgba(255,220,120,0.9)', 0.022]]) { g.strokeStyle = col; g.lineWidth = w * ppm; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.stroke(); } };
  for (const z of zones) if (z.kind === 'lava') for (let k = 0; k < 5; k++) { const a = R() * TAU, d = z.shape.r * (1.05 + R() * 0.2); hotCrack(z.shape.x + Math.cos(a) * d, z.shape.y + Math.sin(a) * d, 0.8 + R() * 1.5); }
  for (let i = 0; i < (deep ? 14 : 8); i++) hotCrack((R() - 0.5) * W.aw, (R() - 0.5) * W.ah, 0.6 + R() * 1.4);
  g.restore();
  // mảnh hắc diện thạch bóng loáng
  for (let i = 0; i < 26; i++) { const x = (R() - 0.5) * W.aw * 1.05, y = (R() - 0.5) * W.ah * 1.05; if (inZone(x, y)) continue; terShard(g, X(x), Y(y), (0.08 + R() * 0.14) * ppm, R() * TAU, R); }
  // đá vụn tối
  terScatter(R, 60, -ax, ax, -ay, ay, (x, y) => 0.5 + fd.at(x, y, 1) * 0.5, (x, y) => { if (!inZone(x, y)) TD.pebble(g, X(x), Y(y), (0.05 + R() * 0.12) * ppm, ['#3e3430', '#4a3e3a', '#2e2624'][(R() * 3) | 0], R); });
  // lưu huỳnh kết tinh
  for (let cl = 0; cl < 3; cl++) { const cx = (R() - 0.5) * W.aw * 0.8, cy = (R() - 0.5) * W.ah * 0.8; if (inZone(cx, cy)) continue; for (let k = 0; k < 8; k++) { const x = X(cx + (R() - 0.5) * 0.9), y = Y(cy + (R() - 0.5) * 0.6), s = (0.05 + R() * 0.07) * ppm; g.fillStyle = 'rgba(40,30,0,0.4)'; g.beginPath(); g.ellipse(x + s * 0.3, y + s * 0.3, s, s * 0.7, 0, 0, TAU); g.fill(); g.fillStyle = ['#e8d040', '#d8b830', '#f4e878'][(R() * 3) | 0]; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x - s * 0.3, y - s * 0.8); g.lineTo(x + s * 0.6, y - s * 0.5); g.lineTo(x + s, y + s * 0.3); g.lineTo(x, y + s * 0.6); g.closePath(); g.fill(); } }
  // mép hồ dung nham: vỏ nguội lởm chởm
  for (const z of zones) if (z.kind === 'lava') { const r = z.shape.r; for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU + R() * 0.3, d = r * (0.98 + R() * 0.12); terShard(g, X(z.shape.x + Math.cos(a) * d), Y(z.shape.y + Math.sin(a) * d), (0.1 + R() * 0.1) * ppm, a, R, '#1e1614'); } }
}
function terShard(g, x, y, s, a, R, col = '#141012') {
  g.save(); g.translate(x, y); g.rotate(a);
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.moveTo(-s * 0.8, s * 0.35); g.lineTo(s * 0.2, -s * 0.25); g.lineTo(s * 1.1, s * 0.45); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.moveTo(-s, s * 0.2); g.lineTo(0, -s * 0.5); g.lineTo(s, s * 0.25); g.lineTo(0, s * 0.35); g.closePath(); g.fill();
  g.fillStyle = 'rgba(150,140,160,0.55)'; g.beginPath(); g.moveTo(-s, s * 0.2); g.lineTo(0, -s * 0.5); g.lineTo(-s * 0.1, s * 0.05); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,140,80,0.35)'; g.lineWidth = Math.max(0.6, s * 0.06); g.beginPath(); g.moveTo(0, -s * 0.5); g.lineTo(s, s * 0.25); g.stroke();
  g.restore();
}
// =====================================================================
//  ĐÁY BIỂN SÂU — cát gợn mềm, mỏm đá rêu, cỏ biển, vỏ sò, đốm phát quang
// =====================================================================
function terOcean(g, c, N, R, deep, zones, X, Y) {
  const C = deep
    ? { s0: rgb1('#0f2730'), s1: rgb1('#1c414c'), rock: rgb1('#0b1a20'), alg: rgb1('#174a3e') }
    : { s0: rgb1('#15333e'), s1: rgb1('#265461'), rock: rgb1('#0e2028'), alg: rgb1('#1d5a48') };
  const bio = (x, y, o) => {
    const big = N.fbm(x * 0.08 + 6, y * 0.08 + 2, 4), mid = N.fbm(x * 0.33 + 1, y * 0.33 + 7, 3), warp = N.fbm(x * 0.2 + 9, y * 0.2 + 4, 2);
    const rockM = sstep(0.62, 0.69, N.fbm(x * 0.14 + 7, y * 0.14 + 3, 3)), cc = N.cell(x / 0.7, y / 0.7);
    const rip = Math.sin((x * 0.3 + y * 0.95 + warp * 2.4) * TAU / 0.8);
    let col = mix3(C.s0, C.s1, big * 0.6 + mid * 0.4);
    col = mix3(col, C.alg, sstep(0.5, 0.75, N.fbm(x * 0.25 + 40, y * 0.25, 3)) * 0.5 * (1 - rockM));
    const rk = mix3(C.rock, C.s0, cc[2] * 0.5); col = mix3(col, rk, rockM);
    let h = big * 0.9 + mid * 0.12 + rip * 0.02 * (1 - rockM) + rockM * (0.25 + cc[2] * 0.08 - sstep(0.12, 0.02, (cc[1] - cc[0]) * 0.7) * 0.1);
    o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; o[3] = h; o[7] = 1 - rockM; o[8] = rockM;
  };
  const fd = terField(bio, TERR.F);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(terShade(fd, { relief: 1.6, contrast: 1.45, warm: [0.0, 0.05, 0.05], cool: [0.0, 0.0, 0.0] }), 0, 0, c.lw, c.lh);
  const ppm = PPM, ax = W.aw / 2 + 1.5, ay = W.ah / 2 + 1.5;
  // cỏ biển thành cụm
  for (let cl = 0; cl < 12; cl++) { const cx = (R() - 0.5) * W.aw * 1.05, cy = (R() - 0.5) * W.ah * 1.05; for (let k = 0; k < 4 + R() * 6; k++) TD.tuft(g, X(cx + (R() - 0.5) * 1.1), Y(cy + (R() - 0.5) * 0.8), (0.26 + R() * 0.2) * ppm, '#0c2a22', '#2a7a5e', '#5ad0a0', R, 5 + ((R() * 3) | 0)); }
  // vỏ sò, sao biển
  for (let i = 0; i < 26; i++) { const x = X((R() - 0.5) * W.aw), y = Y((R() - 0.5) * W.ah), s = (0.06 + R() * 0.06) * ppm; if (R() < 0.5) terShell(g, x, y, s, R() * TAU, ['#e8d0c0', '#f0b8a0', '#d8c0e0'][(R() * 3) | 0]); else terStar(g, x, y, s * 1.4, R() * TAU, ['#ff8a5a', '#e86aa0', '#ffb04a'][(R() * 3) | 0]); }
  // đá rêu
  terScatter(R, 40, -ax, ax, -ay, ay, (x, y) => 0.2 + fd.at(x, y, 1) * 0.8, (x, y) => TD.pebble(g, X(x), Y(y), (0.08 + R() * 0.2) * ppm, ['#2a4a54', '#22404a', '#345a64'][(R() * 3) | 0], R, R() < 0.5 ? 'rgba(70,150,110,0.6)' : null));
  // đốm sinh vật phát quang
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let cl = 0; cl < 14; cl++) { const cx = (R() - 0.5) * W.aw, cy = (R() - 0.5) * W.ah, col = R() < 0.6 ? '90,255,220' : R() < 0.5 ? '255,110,220' : '150,140,255'; for (let k = 0; k < 6 + R() * 8; k++) { const x = X(cx + (R() - 0.5) * 1.4), y = Y(cy + (R() - 0.5) * 1.0), r = (0.04 + R() * 0.06) * ppm; const gr = g.createRadialGradient(x, y, 0, x, y, r * 4); gr.addColorStop(0, `rgba(${col},0.55)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8); g.fillStyle = `rgba(${col},0.95)`; g.beginPath(); g.arc(x, y, r * 0.6, 0, TAU); g.fill(); } }
  g.restore();
}
function terShell(g, x, y, s, a, col) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(s * 0.2, s * 0.25, s, s * 0.8, 0, 0, TAU); g.fill(); g.fillStyle = col; g.beginPath(); g.moveTo(0, s * 0.8); for (let k = 0; k <= 8; k++) { const t = Math.PI + (k / 8) * Math.PI; g.lineTo(Math.cos(t) * s, Math.sin(t) * s * 0.9 + s * 0.2); } g.closePath(); g.fill(); g.strokeStyle = darkHex(col, 0.4); g.lineWidth = Math.max(0.6, s * 0.08); for (let k = 1; k < 6; k++) { const t = Math.PI + (k / 6) * Math.PI; g.beginPath(); g.moveTo(0, s * 0.8); g.lineTo(Math.cos(t) * s * 0.95, Math.sin(t) * s * 0.85 + s * 0.2); g.stroke(); } g.restore(); }
function terStar(g, x, y, s, a, col) { g.save(); g.translate(x, y); g.rotate(a); const p = () => { g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? s * 0.4 : s, t = (k / 10) * TAU - Math.PI / 2; g.lineTo(Math.cos(t) * r, Math.sin(t) * r); } g.closePath(); }; g.translate(s * 0.15, s * 0.2); g.fillStyle = 'rgba(0,0,0,0.3)'; p(); g.fill(); g.translate(-s * 0.15, -s * 0.2); g.fillStyle = col; p(); g.fill(); g.strokeStyle = darkHex(col, 0.45); g.lineWidth = Math.max(0.6, s * 0.08); p(); g.stroke(); g.fillStyle = 'rgba(255,240,220,0.7)'; for (let k = 0; k < 5; k++) { const t = (k / 5) * TAU - Math.PI / 2; g.beginPath(); g.arc(Math.cos(t) * s * 0.5, Math.sin(t) * s * 0.5, s * 0.07, 0, TAU); g.fill(); } g.restore(); }

// =====================================================================
//  DỰNG NỀN
// =====================================================================
function terBuild(R, T, deep) {
  const m = MARG, ppm = PPM, Wm = W.aw + 2 * m, Hm = W.ah + 2 * m;
  const c = canvasWH(Wm * ppm, Hm * ppm), g = c.getContext('2d');
  const X = (x) => (x + W.aw / 2 + m) * ppm, Y = (y) => (y + W.ah / 2 + m) * ppm;
  const seed = (RUN ? RUN.stage : 1) * 131 + W.map.idx * 977 + W.aw * 7 + (W.kind === 'apex' ? 5 : W.kind === 'mini' ? 3 : 0);
  const N = terNoise(seed), zones = terZones();
  g.lineCap = 'round'; g.lineJoin = 'round';
  const fn = TER_BIOME[T.id];
  fn(g, c, N, R, deep, zones, X, Y);
  const key = arenaKey(); if (key) { const R2 = seeded(key.length * 977 + W.aw * 13); arenaDecor(g, R2, c, X, Y, ppm, key); }
  // ngoài sân tối hẳn + bóng chân vách 4 phía
  g.fillStyle = T.out; g.fillRect(0, 0, c.lw, Y(-W.ah / 2)); g.fillRect(0, Y(W.ah / 2), c.lw, c.lh - Y(W.ah / 2));
  g.fillRect(0, Y(-W.ah / 2), X(-W.aw / 2), Y(W.ah / 2) - Y(-W.ah / 2)); g.fillRect(X(W.aw / 2), Y(-W.ah / 2), c.lw - X(W.aw / 2), Y(W.ah / 2) - Y(-W.ah / 2));
  const ao = 1.4 * ppm, x0 = X(-W.aw / 2), x1 = X(W.aw / 2), y0 = Y(-W.ah / 2), y1 = Y(W.ah / 2);
  for (const [a0, a1, b0, b1, hz] of [[x0, x0 + ao, y0, y1, 1], [x1, x1 - ao, y0, y1, 1], [y0, y0 + ao * 1.3, x0, x1, 0], [y1, y1 - ao * 0.6, x0, x1, 0]]) {
    const gr = hz ? g.createLinearGradient(a0, 0, a1, 0) : g.createLinearGradient(0, a0, 0, a1); gr.addColorStop(0, 'rgba(0,0,0,0.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr;
    if (hz) g.fillRect(Math.min(a0, a1), b0, Math.abs(a1 - a0), b1 - b0); else g.fillRect(b0, Math.min(a0, a1), b1 - b0, Math.abs(a1 - a0));
  }
  return c;
}
// ---------------- sàn đấu vẽ lại: Thảo Mộc Long, Mộc Giáp Hầu, Băng Nha Lang Vương, Dung Nham Cự Quy ----------------
function terLavaPool(g, R, x, y, r, ppm) {
  const pts = []; for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU, d = r * (0.82 + R() * 0.3); pts.push([x + Math.cos(a) * d, y + Math.sin(a) * d]); }
  const path = (k2, ox = 0, oy = 0) => { g.beginPath(); for (let i = 0; i <= pts.length; i++) { const p0 = pts[i % pts.length], p1 = pts[(i + 1) % pts.length]; const mx = x + ((p0[0] + p1[0]) / 2 - x) * k2 + ox, my = y + ((p0[1] + p1[1]) / 2 - y) * k2 + oy; if (i === 0) g.moveTo(mx, my); else g.quadraticCurveTo(x + (p0[0] - x) * k2 + ox, y + (p0[1] - y) * k2 + oy, mx, my); } g.closePath(); };
  g.fillStyle = '#120c0a'; path(1.25); g.fill();
  g.fillStyle = '#2a1c18'; path(1.12, -r * 0.04, -r * 0.05); g.fill();
  const gr = g.createRadialGradient(x - r * 0.15, y - r * 0.15, 0, x, y, r); gr.addColorStop(0, '#ffd070'); gr.addColorStop(0.5, '#ff8a26'); gr.addColorStop(1, '#b8300c'); g.fillStyle = gr; path(1); g.fill();
  g.save(); path(1); g.clip();
  for (let k = 0; k < 7; k++) { const a = R() * TAU, d = r * (0.3 + R() * 0.55), cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d, s = r * (0.12 + R() * 0.14); g.fillStyle = '#2a1814'; g.beginPath(); for (let i = 0; i < 6; i++) { const b = (i / 6) * TAU + R() * 0.4; g.lineTo(cx + Math.cos(b) * s * (0.7 + R() * 0.4), cy + Math.sin(b) * s * (0.7 + R() * 0.4)); } g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,200,90,0.8)'; g.lineWidth = Math.max(1, r * 0.03); g.stroke(); }
  g.restore();
  g.strokeStyle = 'rgba(255,140,40,0.7)'; g.lineWidth = Math.max(1, r * 0.04); path(1); g.stroke();
}
const ARENA_NEW = {
  sylvaroth(g, R, c, X, Y, ppm) {
    const aw = W.aw, ah = W.ah;
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU + R() * 0.2; drawRootPath(g, R, X, Y, ppm, Math.cos(a) * aw * 0.53, Math.sin(a) * ah * 0.53, a + Math.PI + (R() - 0.5) * 0.7, 2 + R() * 3.5, 0.34 + R() * 0.24); }
    // thảm hoa phát quang + vòng nấm tiên
    for (let p = 0; p < 10; p++) { const a = R() * TAU, d = 0.35 + R() * 0.5, cx = Math.cos(a) * aw * 0.5 * d, cy = Math.sin(a) * ah * 0.5 * d, col = R() < 0.5 ? ['#f3a8e8', '#ffe8fb'] : ['#c8a0ff', '#fff6c0'];
      g.save(); g.globalCompositeOperation = 'screen'; const gr = g.createRadialGradient(X(cx), Y(cy), 0, X(cx), Y(cy), 1.4 * ppm); gr.addColorStop(0, 'rgba(255,170,240,0.18)'); gr.addColorStop(1, 'rgba(255,170,240,0)'); g.fillStyle = gr; g.fillRect(X(cx) - 1.4 * ppm, Y(cy) - 1.4 * ppm, 2.8 * ppm, 2.8 * ppm); g.restore();
      for (let k = 0; k < 10 + R() * 8; k++) TD.flower(g, X(cx + (R() - 0.5) * 2), Y(cy + (R() - 0.5) * 1.4), (0.1 + R() * 0.05) * ppm, col[0], col[1], R); }
    for (let r2 = 0; r2 < 2; r2++) { const cx = (R() - 0.5) * aw * 0.6, cy = (R() - 0.5) * ah * 0.6, rr = 1.1 + R() * 0.6; for (let k = 0; k < 11; k++) { const a = (k / 11) * TAU; TD.mushroom(g, X(cx + Math.cos(a) * rr), Y(cy + Math.sin(a) * rr * 0.9), (0.14 + R() * 0.06) * ppm, R() < 0.5 ? '#9a6ae0' : '#e06aa8', '#f4e8ff'); } }
  },
  ape(g, R, c, X, Y, ppm) {
    const aw = W.aw, ah = W.ah, t = 1.25, rot = 0.04;
    for (let yy = -ah * 0.3; yy <= ah * 0.3; yy += t) for (let xx = -aw * 0.3; xx <= aw * 0.3; xx += t) {
      if ((xx * xx) / (aw * aw * 0.09) + (yy * yy) / (ah * ah * 0.09) > 1 || R() < 0.1) continue;
      const col = ['#5e6456', '#565c4f', '#666b5c', '#50564a'][(R() * 4) | 0];
      terSlab(g, X(xx + (R() - 0.5) * 0.08), Y(yy + (R() - 0.5) * 0.08), 0.56 * ppm, rot + (R() - 0.5) * 0.08, col, R, R() < 0.4 ? '70,110,44' : null);
      if (R() < 0.5) { g.strokeStyle = 'rgba(86,138,52,0.85)'; g.lineWidth = 0.07 * ppm; g.beginPath(); g.moveTo(X(xx - t * 0.45), Y(yy + t * 0.48)); g.lineTo(X(xx + t * 0.45), Y(yy + t * 0.5)); g.stroke(); }
      if (R() < 0.2) TD.tuft(g, X(xx + t * 0.5), Y(yy + t * 0.5), 0.16 * ppm, '#24461a', '#4f8a2e', '#a8d468', R, 5);
    }
    for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + R() * 0.3, x = Math.cos(a) * aw * 0.38, y = Math.sin(a) * ah * 0.38; terSlab(g, X(x), Y(y), (0.5 + R() * 0.25) * ppm, a + R(), '#5a6052', R, '70,110,44'); if (R() < 0.6) stoneG(g, X(x + 0.6), Y(y + 0.3), 0.22 * ppm, '#6f7766', { cap: 'rgba(96,146,58,0.95)', rot: R() }); }
  },
  wolf(g, R, c, X, Y, ppm) {
    const aw = W.aw, ah = W.ah;
    for (let k = 0; k < 2; k++) ribcage(g, R, X((R() - 0.5) * aw * 0.6), Y((R() - 0.5) * ah * 0.5), (0.8 + R() * 0.4) * ppm, R() * TAU, '#e9e2d2');
    beastSkull(g, X((R() - 0.5) * aw * 0.5), Y((R() - 0.5) * ah * 0.4), 0.55 * ppm, R() * TAU, '#e6dfd0', true);
    // vết cào 3 vạch trên tuyết/băng
    for (let k = 0; k < 5; k++) { const x = X((R() - 0.5) * aw * 0.8), y = Y((R() - 0.5) * ah * 0.75), a = R() * TAU, L = (0.7 + R() * 0.4) * ppm; g.save(); g.translate(x, y); g.rotate(a); for (let i = -1; i <= 1; i++) { g.strokeStyle = 'rgba(60,90,130,0.45)'; g.lineWidth = 0.07 * ppm; g.beginPath(); g.moveTo(-L / 2, i * 0.16 * ppm); g.quadraticCurveTo(0, i * 0.16 * ppm - 0.08 * ppm, L / 2, i * 0.2 * ppm); g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.025 * ppm; g.stroke(); } g.restore(); }
    // ba vệt chân sói vòng quanh hang
    for (let tr = 0; tr < 3; tr++) { let a = R() * TAU, rr = 0.25 + R() * 0.2; for (let i = 0; i < 22; i++) { a += 0.09; const x = Math.cos(a) * aw * rr, y = Math.sin(a) * ah * rr, side = i % 2 ? 1 : -1; terPaw(g, X(x + Math.cos(a) * side * 0.15), Y(y + Math.sin(a) * side * 0.15), 0.1 * ppm, a + Math.PI / 2); } }
  },
  turtle(g, R, c, X, Y, ppm) {
    const aw = W.aw, ah = W.ah;
    // lỗ phun: miệng hố bazan, viền lưu huỳnh kết tinh
    for (let k = 0; k < 7; k++) {
      const x = X((R() - 0.5) * aw * 0.8), y = Y((R() - 0.5) * ah * 0.75), r = (0.45 + R() * 0.3) * ppm;
      g.fillStyle = 'rgba(200,180,40,0.28)'; g.beginPath(); g.ellipse(x, y, r * 2.1, r * 1.8, 0, 0, TAU); g.fill();
      for (let i = 0; i < 14; i++) { const a = R() * TAU, d = r * (1.05 + R() * 0.7), s = (0.05 + R() * 0.06) * ppm; g.fillStyle = ['#e8d040', '#f4e878', '#c8a830'][(R() * 3) | 0]; g.beginPath(); g.moveTo(x + Math.cos(a) * d - s, y + Math.sin(a) * d); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d - s); g.lineTo(x + Math.cos(a) * d + s, y + Math.sin(a) * d); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d + s * 0.6); g.closePath(); g.fill(); }
      const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r * 1.2); gr.addColorStop(0, '#5a4a36'); gr.addColorStop(1, '#2a2018'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * 1.2, r, 0, 0, TAU); g.fill();
      g.fillStyle = '#0a0604'; g.beginPath(); g.ellipse(x + r * 0.05, y + r * 0.08, r * 0.55, r * 0.45, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,230,140,0.55)'; g.lineWidth = 0.03 * ppm; g.beginPath(); g.ellipse(x, y, r * 1.2, r, 0, Math.PI * 1.05, Math.PI * 1.75); g.stroke();
    }
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.6 + R() * 0.3; terLavaPool(g, R, X(Math.cos(a) * aw * 0.36), Y(Math.sin(a) * ah * 0.34), (0.9 + R() * 0.5) * ppm, ppm); }
  },
};
const _arenaDecorT = arenaDecor;
arenaDecor = function (g, R, c, X, Y, ppm, key) { if (ARENA_NEW[key]) return ARENA_NEW[key](g, R, c, X, Y, ppm); return _arenaDecorT(g, R, c, X, Y, ppm, key); };
const TER_BIOME = { forest: terForest, desert: terDesert, ice: terIce, volcano: terVolcano, ocean: terOcean };
const _buildGroundTer = buildGround;
buildGround = function (R, T, deep) {
  if (W.kind === 'hub' || !TER_BIOME[T.id]) return _buildGroundTer(R, T, deep);
  try { return terBuild(R, T, deep); } catch (e) { console.error(e); for (const z of W.zones) z.baked = false; return _buildGroundTer(R, T, deep); }
};
// vùng đã đúc vào nền: không vẽ elip phẳng nữa, chỉ lớp động
const _drawZonesVTer = drawZonesV;
drawZonesV = function () {
  const all = W.zones; if (!all.some((z) => z.baked)) return _drawZonesVTer();
  W.zones = all.filter((z) => !z.baked); try { _drawZonesVTer(); } finally { W.zones = all; }
  for (const z of all) if (z.baked) terZoneFx(z);
};
function terZoneFx(z) {
  const s = z.shape, t = W.time;
  if (z.kind === 'mud') { zoneSpawn(z, 'ring2', 46, { r: 0.1, life: 34, col: '120,100,70' }); return; }
  if (z.kind === 'lava') {
    const [x, y] = W2S(s.x, s.y), R2 = s.r * cam.S, a = 0.07 + 0.04 * Math.sin(t * 0.06 + s.x);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(x, y, 0, x, y, R2 * 1.1); gr.addColorStop(0, `rgba(255,170,60,${a})`); gr.addColorStop(0.7, `rgba(255,90,20,${a * 0.6})`); gr.addColorStop(1, 'rgba(255,60,10,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x, y, R2 * 1.1, R2 * 1.1 * K, 0, 0, TAU); ctx.fill(); ctx.restore();
    zoneSpawn(z, 'bub', 18, { r: 0.1, life: 30, col: '255,150,40', rim: '255,230,160' }); zoneSpawn(z, 'emberv', 12, { life: 50 }); return;
  }
  if (z.kind === 'icefloor') {
    const [x, y] = W2S(s.x, s.y), R2 = s.r * cam.S, u = ((t * 0.006 + s.x * 0.1) % 1.6) - 0.3;
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, R2 * 0.92, R2 * 0.92 * K, 0, 0, TAU); ctx.clip(); ctx.globalCompositeOperation = 'screen';
    const gx = x + (u * 2 - 1) * R2, gr = ctx.createLinearGradient(gx - R2 * 0.3, y - R2 * 0.3, gx + R2 * 0.3, y + R2 * 0.3); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.32)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gr; ctx.fillRect(x - R2, y - R2, R2 * 2, R2 * 2); ctx.restore();
    return;
  }
  if (z.kind === 'sink') {
    const [x, y] = W2S(s.x, s.y), R2 = s.r * cam.S;
    ctx.save(); ctx.strokeStyle = 'rgba(70,40,15,0.3)'; ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) { const f = 1 - (((t * 0.004 + k / 3) % 1)); ctx.globalAlpha = Math.sin(f * Math.PI) * 0.9; ctx.beginPath(); ctx.ellipse(x, y, R2 * f * 0.95, R2 * f * 0.95 * K, 0, 0, TAU); ctx.stroke(); }
    ctx.restore(); if (z.pull) zoneSpawn(z, 'ring2', 30, { r: 0.12, life: 40, col: '120,80,40' }); return;
  }
}
