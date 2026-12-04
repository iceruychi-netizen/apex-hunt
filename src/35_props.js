// =====================================================================
//  ĐẠO CỤ 3D CHO MAP (cây, đá, cột, tinh thể băng, bazan, san hô...)
//  Điêu khắc bằng cùng bộ dựng GL với quái → cùng ánh sáng/viền; dựng MỘT LẦN
//  mỗi màn thành ảnh (sprite), mỗi khung chỉ vẽ ảnh theo thứ tự y → gần như
//  không tốn thêm GPU. Máy không có WebGL / chế độ 2D: giữ hình vẽ cũ.
// =====================================================================
const PROPS = { cache: new Map(), key: null, B: newBuilder() };
const PV3 = (x, y, z) => [x, y, z];
const PF0 = { F: [1, 0, 0], S: [0, 1, 0], U: [0, 0, 1] };
// dựng ảnh: sculpt(E, R) trong hệ toạ độ thế giới quanh gốc (0,0,0) mặt đất
function propRender(sculpt, seed, Sr) {
  const B = PROPS.B; B.reset(); LOFT_SEED = 1 + (seed % 97) * 13;
  const E = makeSculptor(B, () => 0), R = seeded(seed * 7919 + 13);
  const prevS = GL_SMOOTH; GL_SMOOTH = 1;
  try { sculpt(E, R); } finally { GL_SMOOTH = prevS; }
  if (!B.out.n && !B.plain.n && !B.trans.n) return null;
  const cs = { x: cam.x, y: cam.y, S: cam.S, sx: cam.sx, sy: cam.sy }, gm = GLM.mode;
  cam.x = 0; cam.y = -(VH * 0.28) / (Sr * K); cam.sx = 0; cam.sy = 0; cam.S = Sr;
  try {
    const [ox0, oy0] = W2S(0, 0, 0);
    let [rx, ry, rw, rh] = builderRect(B);
    GLM.mode = 'first'; glRender(B, { bias: 0.003, inf: Math.max(0.012, 1.5 / Sr) });
    const x0 = Math.max(0, rx), y0 = Math.max(0, ry), x1 = Math.min(VW, rx + rw), y1 = Math.min(VH, ry + rh);
    if (x1 <= x0 || y1 <= y0) return null;
    const c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0) * DPR); c.height = Math.ceil((y1 - y0) * DPR);
    c.getContext('2d').drawImage(GL.c, Math.floor(x0 * DPR), Math.floor(y0 * DPR), c.width, c.height, 0, 0, c.width, c.height);
    return { c, ax: (ox0 - Math.floor(x0 * DPR) / DPR) * DPR, ay: (oy0 - Math.floor(y0 * DPR) / DPR) * DPR, S: Sr };
  } finally { Object.assign(cam, cs); GLM.mode = gm; GLM.pending = false; }
}
function propS0() { return Math.min(VW / cam.viewW, VH / (cam.viewW * 0.66 * K)); }
// lấy ảnh từ bộ nhớ đệm (dựng nếu chưa có và đang an toàn để dùng GL)
function propGet(kind, v, sc = 1) {
  const S0 = propS0(), key = `${kind}:${v}:${sc.toFixed(2)}:${Math.round(S0 * 4)}`;
  let s = PROPS.cache.get(key); if (s !== undefined) return s;
  if (GLM.mode || GLM.pending) return null; // đang ghép chiều sâu boss+thợ săn: để khung sau
  const fn = PROP_SCULPT[kind]; if (!fn) return null;
  try { s = propRender((E, R) => fn(E, R, v, sc), (kind.length * 131 + v * 17 + Math.round(sc * 10)) | 0, S0); } catch (e) { console.error(e); s = null; }
  PROPS.cache.set(key, s); return s;
}
function propDraw(spr, x, y, o = {}) {
  const [sx, sy] = W2S(x, y, 0), k = cam.S / spr.S / DPR;
  if (sx + (spr.c.width - spr.ax) * k < -40 || sx - spr.ax * k > VW + 40 || sy - spr.ay * k > VH + 40 || sy + (spr.c.height - spr.ay) * k < -40) return;
  ctx.save(); if (o.alpha != null) ctx.globalAlpha = o.alpha;
  const dx = sx - spr.ax * k, dy = sy - spr.ay * k, dw = spr.c.width * k, dh = spr.c.height * k;
  ctx.drawImage(spr.c, dx, dy, dw, dh);
  if (o.flash) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, o.flash) * (o.alpha != null ? o.alpha : 1); ctx.drawImage(spr.c, dx, dy, dw, dh); }
  ctx.restore();
}
const propOK = () => GL.ok && !GL.flat;
const pvOf = (o) => (o._pv != null ? o._pv : (o._pv = Math.abs(Math.round(o.x * 7.3 + o.y * 13.1)) % 3));

// ---------------- điêu khắc ----------------
const PROP_SCULPT = {
  // thân cây cổ thụ: rễ bạnh vồng lên mặt đất, thân vặn, cành chĩa
  treeTrunk(E, R, v, sc) {
    const h = 2.5 * sc, r0 = 0.5 * sc, lean = (R() - 0.5) * 0.25;
    E.loft([PV3(0, 0, -0.05), PV3(lean * 0.3, 0, h * 0.35), PV3(lean * 0.7, 0.05, h * 0.75), PV3(lean, 0.08, h * 1.05)], '#4a3422', { sub: 3, r: [r0 * 1.15, r0 * 0.8, r0 * 0.66, r0 * 0.5], seg: 12, pat: 'bark', ps: 2.2 / sc, ridges: { n: 7, d: 0.06, p: 3 } });
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + R() * 0.5, L = (0.8 + R() * 0.6) * sc; E.spike(PV3(Math.cos(a) * r0 * 0.5, Math.sin(a) * r0 * 0.5, 0.45 * sc), PV3(Math.cos(a) * (r0 + L), Math.sin(a) * (r0 + L), -0.05), 0.26 * sc, '#3e2c1c', { bend: [0, 0, 0.2 * sc], pat: 'bark', ps: 3 / sc }); }
    for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + R(), b = PV3(lean * 0.8, 0.05, h * (0.7 + k * 0.1)); E.loft([b, PV3(b[0] + Math.cos(a) * 0.7 * sc, b[1] + Math.sin(a) * 0.7 * sc, b[2] + 0.5 * sc), PV3(b[0] + Math.cos(a) * 1.3 * sc, b[1] + Math.sin(a) * 1.3 * sc, b[2] + 0.75 * sc)], '#4a3422', { sub: 2, r: [0.16 * sc, 0.1 * sc, 0.04 * sc], pat: 'bark', ps: 4 }); }
    for (let k = 0; k < 4; k++) { const a = R() * TAU, d = r0 * 0.95; E.blob(PV3(Math.cos(a) * d, Math.sin(a) * d, (0.3 + R() * 1.4) * sc), { F: [Math.cos(a), Math.sin(a), 0], S: [-Math.sin(a), Math.cos(a), 0], U: [0, 0, 1] }, 0.1 * sc, 0.22 * sc, 0.18 * sc, '#5a8a34', { pat: 'fur', ps: 12, rings: 5, seg: 8 }); }
  },
  // tán lá: nhiều cụm lá tối→sáng chồng lên nhau
  treeCanopy(E, R, v, sc) {
    const h = 2.5 * sc, cz = h + 1.2 * sc;
    const cols = ['#1d3a17', '#29501f', '#356426', '#457a2e', '#5a9538', '#74ad44'];
    const blobs = [];
    for (let k = 0; k < 18; k++) { const a = R() * TAU, inner = k < 6, d = (inner ? 0.5 : 1.35) * sc * (0.55 + R() * 0.55), z = cz + (R() - 0.35) * 1.0 * sc + (inner ? 0.75 * sc : 0); blobs.push([Math.cos(a) * d, Math.sin(a) * d * 0.9, z, (inner ? 0.85 : 0.62 + R() * 0.3) * sc]); }
    blobs.sort((a, b) => a[2] - b[2]);
    blobs.forEach(([x, y, z, r], i) => E.blob(PV3(x, y, z), PF0, r, r * 0.95, r * 0.8, cols[Math.min(5, Math.floor((i / blobs.length) * 5.6 + R() * 0.8))], { pat: 'pebble', ps: 3.2 / sc, rings: 8, seg: 12, rough: 0.16 }));
    for (let k = 0; k < 5; k++) { const a = R() * TAU, d = 1.5 * sc; E.loft([PV3(Math.cos(a) * d, Math.sin(a) * d, cz - 0.2 * sc), PV3(Math.cos(a) * d * 1.05, Math.sin(a) * d * 1.05, cz - (0.9 + R() * 0.8) * sc)], '#3a6a28', { sub: 0, r: [0.05 * sc, 0.02 * sc], seg: 5, pat: 'none' }); }
  },
  // bụi bào tử: lá rậm + quả nang tím phát sáng
  sporeBush(E, R) {
    for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + R() * 0.4, d = 0.32; E.blob(PV3(Math.cos(a) * d, Math.sin(a) * d, 0.25 + R() * 0.12), { F: [Math.cos(a), Math.sin(a), 0], S: [-Math.sin(a), Math.cos(a), 0], U: [0, 0, 1] }, 0.36, 0.22, 0.2, ['#2e5a24', '#3e7a2c', '#4a8a34'][k % 3], { pat: 'scale', ps: 9, rings: 6, seg: 9 }); }
    for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + R(), d = 0.18 + R() * 0.12; E.blob(PV3(Math.cos(a) * d, Math.sin(a) * d, 0.5 + R() * 0.15), PF0, 0.13, 0.13, 0.16, '#b86ae0', { e: [0.35, 0.12, 0.45], pat: 'pebble', ps: 14, rings: 5, seg: 8 }); }
  },
  // tảng đá rêu
  mossRock(E, R, v, sc) {
    const r = 0.75 * sc, h = (0.55 + v * 0.18) * sc;
    E.blob(PV3(0, 0, h * 0.42), PF0, r, r * (0.78 + R() * 0.15), h * 0.62, ['#6a7062', '#5e6458', '#767c6c'][v], { pat: 'rock', ps: 2.4 / sc, rings: 8, seg: 12, rough: 0.14 });
    if (v !== 2) E.blob(PV3(R() * 0.1, 0, h * 0.85), PF0, r * 0.7, r * 0.6, h * 0.22, '#5a8a34', { pat: 'fur', ps: 8 / sc, rings: 5, seg: 10, rough: 0.1 });
    if (v === 1) E.blob(PV3(r * 0.7, r * 0.3, h * 0.2), PF0, r * 0.4, r * 0.35, h * 0.3, '#62685a', { pat: 'rock', ps: 4, rings: 6, seg: 9, rough: 0.12 });
  },
  // cột sa thạch cổ: đế, thân bát giác có đai khắc, đầu cột (hoặc gãy lởm chởm)
  sandPillar(E, R, v, sc) {
    const r = 1.1 * sc, H = 4 * sc, broken = v === 1, col = '#d4b07a', dark = '#a8845a';
    E.loft([PV3(0, 0, 0), PV3(0, 0, 0.4 * sc)], dark, { sub: 0, r: [r * 1.38, r * 1.3], seg: 8, flat: true, pat: 'rock', ps: 1.6, cap1: true });
    const top = broken ? H * 0.72 : H * 0.9;
    E.loft([PV3(0, 0, 0.38 * sc), PV3(0, 0, top * 0.5), PV3(0, 0, top)], col, { sub: 2, r: [r, r * 1.03, r * 0.94], seg: 8, flat: true, pat: 'rock', ps: 1.3, ridges: { n: 8, d: 0.035, p: 6 }, cap1: !broken });
    for (const z of [1.4, 2.5]) if (z * sc < top - 0.2) E.loft([PV3(0, 0, z * sc), PV3(0, 0, z * sc + 0.18 * sc)], dark, { sub: 0, r: [r * 1.06, r * 1.06], seg: 8, flat: true, pat: 'rock', ps: 3 });
    if (!broken) { E.loft([PV3(0, 0, top), PV3(0, 0, top + 0.45 * sc)], '#e0c08a', { sub: 0, r: [r * 1.3, r * 1.35], seg: 4, flat: true, pat: 'rock', ps: 1.8, cap1: true, twist: 0.785 }); }
    else for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + R(); E.shard(PV3(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, top - 0.25 * sc), PV3(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, top + (0.2 + R() * 0.5) * sc), 0.32 * sc, col, { pat: 'rock', ps: 3, sec: SEC.hex() }); }
    for (let k = 0; k < 5; k++) { const a = R() * TAU, d = r * (1.4 + R() * 0.5); E.blob(PV3(Math.cos(a) * d, Math.sin(a) * d, 0.12 * sc), PF0, (0.18 + R() * 0.15) * sc, (0.15 + R() * 0.1) * sc, 0.14 * sc, R() < 0.5 ? col : dark, { pat: 'rock', ps: 6, rings: 5, seg: 7, rough: 0.2 }); }
  },
  // khối sa thạch phân tầng
  sandRock(E, R, v, sc) {
    const r = 0.8 * sc, cols = ['#c98e58', '#b07444', '#dca870'];
    let z = 0; for (let k = 0; k < 3; k++) { const hh = (0.28 + R() * 0.18) * sc, rr = r * (1 - k * 0.22); E.blob(PV3((R() - 0.5) * 0.15, (R() - 0.5) * 0.1, z + hh * 0.5), PF0, rr, rr * 0.8, hh * 0.75, cols[(k + v) % 3], { pat: 'rock', ps: 2.4, rings: 6, seg: 10, rough: 0.12 }); z += hh * 0.85; }
  },
  // cụm tinh thể băng
  iceCrystal(E, R, v, sc) {
    const m = E.mat('#c8ecff', { e: [0.06, 0.14, 0.2], pat: 'none', bump: 0.1 });
    E.blob(PV3(0, 0, 0.05), PF0, 0.62 * sc, 0.55 * sc, 0.16 * sc, '#eef6fb', { pat: 'pebble', ps: 6, rings: 5, seg: 10 });
    E.shard(PV3(0, 0, 0), PV3(0.05 * sc, -0.05 * sc, 1.9 * sc), 0.3 * sc, m, { sec: SEC.hex() });
    for (let k = 0; k < 3 + v; k++) { const a = (k / (3 + v)) * TAU + R() * 0.5, d = 0.32 * sc; E.shard(PV3(Math.cos(a) * d * 0.5, Math.sin(a) * d * 0.5, 0), PV3(Math.cos(a) * d * 2.2, Math.sin(a) * d * 2.0, (0.7 + R() * 0.6) * sc), (0.13 + R() * 0.08) * sc, m, { sec: SEC.hex() }); }
  },
  // tảng băng lớn có tinh thể mọc
  iceBlock(E, R, v, sc) {
    const r = 1.6 * sc;
    E.blob(PV3(0, 0, 0.95 * sc), PF0, r, r * 0.85, 1.05 * sc, '#cfeeff', { e: [0.05, 0.1, 0.14], pat: 'rock', ps: 1.5, rings: 6, seg: 8, rough: 0.18 });
    E.blob(PV3(-0.3 * sc, -0.2 * sc, 1.7 * sc), PF0, r * 0.62, r * 0.55, 0.32 * sc, '#f4faff', { pat: 'pebble', ps: 4, rings: 5, seg: 10 });
    for (let k = 0; k < 5; k++) { const a = R() * TAU, d = r * (0.4 + R() * 0.4); E.shard(PV3(Math.cos(a) * d, Math.sin(a) * d * 0.8, 1.2 * sc), PV3(Math.cos(a) * d * 1.4, Math.sin(a) * d * 1.1, (2.2 + R() * 0.9) * sc), (0.18 + R() * 0.12) * sc, E.mat('#bfe6ff', { e: [0.08, 0.16, 0.22], bump: 0.1 }), { sec: SEC.hex() }); }
  },
  iceWall(E, R, v, sc) {
    const m = E.mat('#cfefff', { e: [0.06, 0.12, 0.16], bump: 0.1 });
    for (let k = -2; k <= 2; k++) E.shard(PV3(k * 0.38 * sc, (R() - 0.5) * 0.2, 0), PV3(k * 0.45 * sc, (R() - 0.5) * 0.25, (1.6 + R() * 0.7 - Math.abs(k) * 0.2) * sc), (0.26 + R() * 0.08) * sc, m, { sec: SEC.hex() });
  },
  // đá đội tuyết
  snowRock(E, R, v, sc) {
    const r = 0.72 * sc, h = (0.55 + v * 0.15) * sc;
    E.blob(PV3(0, 0, h * 0.4), PF0, r, r * 0.82, h * 0.6, ['#6e7e90', '#5e6e80', '#7a8a9c'][v], { pat: 'rock', ps: 2.4 / sc, rings: 8, seg: 11, rough: 0.16 });
    E.blob(PV3(-0.05 * sc, -0.05 * sc, h * 0.86), PF0, r * 0.82, r * 0.7, h * 0.24, '#f4f9fc', { pat: 'pebble', ps: 5, rings: 5, seg: 11, rough: 0.08 });
  },
  // thông phủ tuyết
  pine(E, R, v, sc) {
    E.loft([PV3(0, 0, 0), PV3(0, 0, 1.6 * sc)], '#4a3420', { sub: 0, r: [0.32 * sc, 0.24 * sc], seg: 8, pat: 'bark', ps: 4 });
    for (let k = 0; k < 4; k++) {
      const z0 = (1.1 + k * 1.15) * sc, rw = (2.0 - k * 0.42) * sc, hh = 1.55 * sc;
      E.loft([PV3(0, 0, z0), PV3(0, 0, z0 + hh * 0.35), PV3(0, 0, z0 + hh)], '#1c444c', { sub: 2, r: [rw, rw * 0.62, 0.02], seg: 14, pat: 'fur', ps: 3, ridges: { n: 9, d: 0.14, p: 2 }, cap0: true });
      E.loft([PV3(0, 0, z0 + hh * 0.3), PV3(0, 0, z0 + hh * 0.62), PV3(0, 0, z0 + hh * 0.98)], '#eef6fb', { sub: 2, r: [rw * 0.7, rw * 0.38, 0.02], seg: 14, pat: 'pebble', ps: 5, ridges: { n: 9, d: 0.12, p: 2 } });
    }
  },
  // cụm cột bazan lục giác, kẽ nứt âm ỉ
  basalt(E, R, v, sc) {
    const n = 4 + v, cols = ['#3a3432', '#453e3a', '#322c2a'];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + R() * 0.4, d = k === 0 ? 0 : 0.55 * sc, r = (0.36 + R() * 0.1) * sc, h = (k === 0 ? 2.3 : 1.0 + R() * 1.1) * sc;
      E.loft([PV3(Math.cos(a) * d, Math.sin(a) * d, 0), PV3(Math.cos(a) * d, Math.sin(a) * d, h)], cols[k % 3], { sub: 0, r: [r * 1.15, r * 1.1], sec: SEC.hex(), flat: true, cap1: true, pat: 'rock', ps: 0.9, twist: R() * 0.5 });
    }
  },
  // hắc diện thạch
  obsidian(E, R, v, sc) {
    const m = E.mat('#1a1418', { pat: 'none', bump: 0.05 });
    for (let k = 0; k < 4 + v; k++) { const a = R() * TAU, d = R() * 0.35 * sc; E.shard(PV3(Math.cos(a) * d, Math.sin(a) * d, 0), PV3(Math.cos(a) * d * 2 + (R() - 0.5) * 0.3, Math.sin(a) * d * 2, (0.6 + R() * 1.0) * sc), (0.16 + R() * 0.1) * sc, m, { sec: SEC.hex() }); }
  },
  // san hô phân nhánh, đầu nhánh phát sáng
  coral(E, R, v, sc, col) {
    const C = col || ['#ff6ad5', '#ff9a5a', '#a86aff', '#5ad8c8'][v % 4], tip = hex3(C);
    const branch = (p, dir, len, r, depth) => {
      const q = v3.add(p, v3.mul(dir, len)); E.loft([p, v3.add(v3.lerp(p, q, 0.5), [0, 0, len * 0.1]), q], C, { sub: 2, r: [r, r * 0.8, r * 0.62], seg: 7, pat: 'pebble', ps: 9 });
      if (depth <= 0) { E.dot(q, r * 1.1, C, { e: [tip[0] * 0.8, tip[1] * 0.8, tip[2] * 0.8] }); return; }
      for (let k = 0; k < 2 + (R() < 0.4 ? 1 : 0); k++) { const a = R() * TAU; const nd = v3.norm(v3.add(dir, [Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.15])); branch(q, nd, len * (0.62 + R() * 0.15), r * 0.68, depth - 1); }
    };
    E.blob(PV3(0, 0, 0.06), PF0, 0.35 * sc, 0.3 * sc, 0.12 * sc, '#3a2a40', { pat: 'rock', ps: 5, rings: 5, seg: 9 });
    for (let k = 0; k < 2; k++) branch(PV3((R() - 0.5) * 0.2, (R() - 0.5) * 0.2, 0.05), v3.norm([(R() - 0.5) * 0.6, (R() - 0.5) * 0.4, 1]), 0.75 * sc, 0.12 * sc, 2);
  },
  seaRock(E, R, v, sc) {
    const r = 0.72 * sc, h = (0.5 + v * 0.15) * sc;
    E.blob(PV3(0, 0, h * 0.4), PF0, r, r * 0.8, h * 0.6, ['#26424c', '#22404a', '#2e4e58'][v], { pat: 'rock', ps: 2.4 / sc, rings: 8, seg: 11, rough: 0.15 });
    E.blob(PV3(0, 0, h * 0.82), PF0, r * 0.66, r * 0.55, h * 0.22, '#2f7a5e', { pat: 'fur', ps: 7, rings: 5, seg: 10, e: [0.02, 0.08, 0.06] });
  },
};

// ---------------- gắn vào vật cản & đạo cụ hai bên ----------------
const OBST_PROP = {
  tree: (o) => { const t = propGet('treeTrunk', pvOf(o), 1), c = propGet('treeCanopy', pvOf(o), 1); if (!t || !c) return false; drawShadow(o.x + 1.0, o.y + 0.6, 2.8, 0.42); const fl = o.flash ? 0.5 : 0; propDraw(t, o.x, o.y, { flash: fl }); const behind = P && P.y < o.y && Math.abs(P.x - o.x) < 2.6 && o.y - P.y < 5.5; propDraw(c, o.x, o.y, { alpha: behind ? 0.4 : 1, flash: fl }); return true; },
  bush: (o) => { const s = propGet('sporeBush', pvOf(o), 1); if (!s) return false; drawShadow(o.x, o.y, 0.75, 0.35); propDraw(s, o.x, o.y, { flash: o.flash ? 0.5 : 0 }); glowAt(o.x, o.y, 0.6, 1.0, '#e0a0ff', 0.25 + 0.12 * Math.sin(W.time * 0.1 + o.x)); if (W.time % 30 === 0) vfx({ k: 'smoke', x: o.x, y: o.y, r: 0.2, life: 70, vx: 0, col: '160,90,210' }); return true; },
  pillar: (o) => { const s = propGet('sandPillar', pvOf(o) === 1 ? 1 : 0, o.r / 1.4); if (!s) return false; drawShadow(o.x + 0.7, o.y + 0.45, o.r * 1.5, 0.45); propDraw(s, o.x, o.y, { flash: o.flash ? 0.45 : 0 }); return true; },
  icecol: (o) => { const s = propGet('iceCrystal', pvOf(o), o.r / 0.6); if (!s) return false; drawShadow(o.x + 0.3, o.y + 0.2, o.r * 1.2, 0.32); propDraw(s, o.x, o.y, { flash: o.flash ? 0.5 : 0 }); return true; },
  iceblock: (o) => { const s = propGet('iceBlock', pvOf(o), o.r / 1.8); if (!s) return false; drawShadow(o.x + 0.5, o.y + 0.3, o.r * 1.15, 0.35); propDraw(s, o.x, o.y, { flash: o.flash ? 0.5 : 0 }); return true; },
  icewall: (o) => { const s = propGet('iceWall', pvOf(o), o.r / 0.9); if (!s) return false; drawShadow(o.x + 0.3, o.y + 0.2, o.r * 1.4, 0.32); propDraw(s, o.x, o.y, { flash: o.flash ? 0.5 : 0, alpha: o.life != null && o.life < 30 ? o.life / 30 : 1 }); return true; },
  basalt: (o) => { const s = propGet('basalt', pvOf(o), o.r / 1.3); if (!s) return false; drawShadow(o.x + 0.4, o.y + 0.3, o.r * 1.3, 0.45); propDraw(s, o.x, o.y, { flash: o.flash ? 0.45 : 0 }); if (o.beams) { const [x, y] = W2S(o.x, o.y, 2.6); text('✶'.repeat(o.beams), x, y, { size: 12, color: '#ffd27a', align: 'center', stroke: '#000' }); } return true; },
  coral: (o) => { const s = propGet('coral', pvOf(o), o.r / 0.8); if (!s) return false; drawShadow(o.x, o.y, o.r, 0.3); propDraw(s, o.x, o.y, { flash: o.flash ? 0.6 : 0 }); glowAt(o.x, o.y, 0.9, 1.4, '#ff9ae0', 0.35); return true; },
};
const _drawObstacleVP = drawObstacleV;
drawObstacleV = function (o) {
  const f = propOK() && OBST_PROP[o.kind];
  if (f) { try { if (f(o)) return true; } catch (e) { console.error(e); } }
  return _drawObstacleVP(o);
};
const SIDE_PROP = {
  rock: (d) => { const id = GFX.T.id, k = { forest: 'mossRock', desert: 'sandRock', ice: 'snowRock', ocean: 'seaRock' }[id]; return k ? [k, (d.ph * 3) | 0, clamp(d.r / 1.2, 0.55, 1.4)] : null; },
  sandrock: (d) => ['sandRock', (d.ph * 3) | 0, clamp(d.r / 1.2, 0.55, 1.4)],
  icerock: (d) => ['snowRock', (d.ph * 3) | 0, clamp(d.r / 1.2, 0.55, 1.4)],
  obsid: (d) => ['obsidian', (d.ph * 3) | 0, clamp(d.r / 1.2, 0.55, 1.4)],
  crystal: (d) => ['iceCrystal', (d.ph * 3) | 0, clamp(d.r / 1.1, 0.6, 1.5)],
  basaltcol: (d) => ['basalt', (d.ph * 2) | 0, 0.8],
  basaltbig: (d) => ['basalt', 2, 1.45],
  ruin: (d) => ['sandPillar', 1, 0.55],
  ruinbig: (d) => ['sandPillar', d.ph < 0.5 ? 0 : 1, 0.85],
  pine: () => ['pine', 0, 1],
  coralS: (d) => ['coral', Math.floor(d.ph * 4), 0.8],
  coralbig: (d) => ['coral', Math.floor(d.ph * 4), 1.5],
};
const _drawSideItemP = drawSideItem;
drawSideItem = function (d) {
  if (propOK()) {
    try {
      if (d.k === 'trunk') { const t = propGet('treeTrunk', (d.ph * 3) | 0, 1.3), c = propGet('treeCanopy', (d.ph * 3) | 0, 1.3); if (t && c) { drawShadow(d.x + 1, d.y + 0.6, 3, 0.45); propDraw(t, d.x, d.y); propDraw(c, d.x, d.y); return; } }
      const f = SIDE_PROP[d.k], a = f && f(d);
      if (a) { const s = propGet(a[0], a[1], a[2]); if (s) { drawShadow(d.x + 0.3, d.y + 0.2, d.r * 1.1, 0.4); propDraw(s, d.x, d.y); if (d.k === 'coralS' || d.k === 'coralbig') glowAt(d.x, d.y, 1, d.r * (d.k === 'coralbig' ? 1.6 : 0.8), '#ff9ae0', 0.2); return; } }
    } catch (e) { console.error(e); }
  }
  return _drawSideItemP(d);
};
// dựng sẵn toàn bộ ảnh đạo cụ của màn ngay khi dựng nền (tránh giật giữa trận)
const _ensureEnvP = ensureEnv;
ensureEnv = function () {
  const k0 = GFX.key; _ensureEnvP();
  if (GFX.key === k0 || !propOK() || W.kind === 'hub') return;
  PROPS.cache.clear();
  try {
    for (const o of W.obstacles) if (!o.dead && OBST_PROP[o.kind]) { const v = pvOf(o); if (o.kind === 'tree') { propGet('treeTrunk', v, 1); propGet('treeCanopy', v, 1); } }
    for (const d of GFX.side) { if (d.k === 'trunk') { propGet('treeTrunk', (d.ph * 3) | 0, 1.3); propGet('treeCanopy', (d.ph * 3) | 0, 1.3); continue; } const f = SIDE_PROP[d.k], a = f && f(d); if (a) propGet(a[0], a[1], a[2]); }
  } catch (e) { console.error(e); }
};
