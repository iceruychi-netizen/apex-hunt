// =====================================================================
//  SẢNH CHỜ (TRẠI SĂN) VẼ LẠI
//   · Nền: bãi cỏ đêm nổi khối, đường mòn nối các trạm, sân lát đá cuội
//     vát cạnh quanh lửa trại, đường lát tới cổng, sân cổng lát phiến,
//     sàn đá lò rèn ám khói, sàn gỗ bếp/kho; cỏ, hoa, nấm, lá, sỏi theo mép.
//   · Công trình: lều, lò rèn, đe, giá vũ khí, thùng tôi, bếp, nồi, rương,
//     thùng gỗ, ghế gỗ, bù nhìn, cột đèn, cổng đá — điêu khắc 3D, dựng ảnh
//     một lần; lửa/khói/hơi/rune/cổng xoáy vẫn vẽ động bên trên.
// =====================================================================
const HUBG = {
  plaza: [0, 2, 6.1],
  rects: { gpath: [-1.7, -7.2, 1.7, -3.7], court: [-5.2, -10.3, 5.2, -7.0], forge: [-12.8, -2.8, -6.3, 0.9], deckK: [7.2, -3.5, 11.9, -0.4], deckS: [7.6, 3.5, 12.3, 6.3] },
  paths: [[[-5.6, 1.6], [-7.4, 0.4]], [[5.7, 0.9], [7.5, -0.7]], [[5.2, 4.2], [8.0, 4.7]], [[-5.2, 4.4], [-8.4, 5.2]], [[0, 8.0], [0, 12]]],
};
function hubSegD(x, y, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); }
function hubRectM(x, y, r, soft = 0.25) { const dx = Math.max(r[0] - x, 0, x - r[2]), dy = Math.max(r[1] - y, 0, y - r[3]); return sstep(soft, 0, Math.hypot(dx, dy)); }
// đá cuội vát cạnh, định hướng theo góc a
function hubCobble(g, x, y, w, h, a, col, R) {
  g.save(); g.translate(x, y); g.rotate(a);
  const rr = Math.min(w, h) * 0.38, path = (ox, oy, k) => { g.beginPath(); g.roundRect ? g.roundRect(-w / 2 * k + ox, -h / 2 * k + oy, w * k, h * k, rr * k) : g.rect(-w / 2 * k + ox, -h / 2 * k + oy, w * k, h * k); };
  g.fillStyle = 'rgba(8,6,4,0.45)'; path(w * 0.06, h * 0.1, 1.02); g.fill();
  g.fillStyle = darkHex(col, 0.3); path(0, 0, 1); g.fill();
  g.fillStyle = col; path(-w * 0.04, -h * 0.06, 0.86); g.fill();
  g.fillStyle = shade(col, 0.22); path(-w * 0.1, -h * 0.16, 0.5); g.fill();
  if (R() < 0.25) { g.strokeStyle = darkHex(col, 0.5); g.lineWidth = Math.max(0.6, w * 0.05); g.beginPath(); g.moveTo(-w * 0.2, -h * 0.3); g.lineTo(w * 0.05, h * 0.1); g.stroke(); }
  g.restore();
}
function hubGround(R, T) {
  const m = MARG, ppm = PPM, Wm = W.aw + 2 * m, Hm = W.ah + 2 * m;
  const c = canvasWH(Wm * ppm, Hm * ppm), g = c.getContext('2d');
  const X = (x) => (x + W.aw / 2 + m) * ppm, Y = (y) => (y + W.ah / 2 + m) * ppm;
  const N = terNoise(9173), H = HUBG, [pcx, pcy, pr] = H.plaza;
  const C = { g0: rgb1('#1d3519'), g1: rgb1('#3a6228'), sun: rgb1('#557a34'), moss: rgb1('#172c17'), d0: rgb1('#3e3024'), d1: rgb1('#64503a'), stone: rgb1('#2a2722'), wood: rgb1('#2a1c12'), ash: rgb1('#2a2420') };
  const bio = (x, y, o) => {
    const big = N.fbm(x * 0.11 + 3, y * 0.11 + 7, 4), mid = N.fbm(x * 0.42 + 11, y * 0.42 + 2, 3), fine = N.n(x * 2.6, y * 2.6);
    let col = mix3(mix3(C.g0, C.g1, sstep(0.3, 0.78, mid * 0.65 + big * 0.35)), C.moss, sstep(0.42, 0.3, mid) * 0.5);
    const comb = N.n(x * 0.9 + y * 0.35, y * 3.2) - 0.5; col = [col[0] * (1 + comb * 0.14), col[1] * (1 + comb * 0.14), col[2] * (1 + comb * 0.1)];
    // đất nện quanh trạm + đường mòn
    let dirt = 0;
    for (const [a, b] of H.paths) dirt = Math.max(dirt, sstep(1.05, 0.55, hubSegD(x, y, a, b) + (fine - 0.5) * 0.35));
    for (const [cx, cy, rx, ry] of [[-9.2, -1.2, 4.6, 3.6], [9.4, -1.6, 3.8, 3.2], [9.8, 4.8, 3.2, 2.4], [-9, 5.2, 2.4, 1.9], [0, 2, 7.6, 6.4], [0, -6, 3.6, 3.4]]) dirt = Math.max(dirt, sstep(1.0, 0.7, Math.hypot((x - cx) / rx, (y - cy) / ry) + (mid - 0.5) * 0.35) * 0.85);
    col = mix3(col, mix3(C.d0, C.d1, fine * 0.6 + mid * 0.4), dirt);
    let h = big * 0.5 + mid * 0.12 + (1 - dirt) * 0.08 + fine * 0.015;
    // nền đá / gỗ (đá cuội, ván vẽ nét bên trên)
    const pd = Math.hypot(x - pcx, y - pcy), plaza = sstep(pr + 0.15, pr - 0.1, pd);
    let stone = plaza; for (const k of ['gpath', 'court', 'forge']) stone = Math.max(stone, hubRectM(x, y, H.rects[k], 0.2));
    let wood = Math.max(hubRectM(x, y, H.rects.deckK, 0.12), hubRectM(x, y, H.rects.deckS, 0.12));
    col = mix3(col, C.stone, stone); col = mix3(col, C.wood, wood);
    const ash = sstep(1.7, 1.1, Math.hypot(x - 0, y - 2)); col = mix3(col, C.ash, ash);
    h = h * (1 - stone * 0.6) + stone * 0.25;
    o[0] = col[0]; o[1] = col[1]; o[2] = col[2]; o[3] = h; o[7] = (1 - dirt) * (1 - stone) * (1 - wood); o[8] = Math.max(stone, wood);
  };
  const fd = terField(bio, TERR.F);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(terShade(fd, { relief: 1.5, contrast: 1.35, warm: [0.07, 0.06, 0.0], cool: [0.0, 0.02, -0.05] }), 0, 0, c.lw, c.lh);
  const stones = ['#6a665c', '#5e5a52', '#757064', '#646058', '#55524b', '#6e6a62'];
  // sân tròn: các vòng đá cuội đồng tâm + viền đá lớn
  for (let r = 1.95; r < pr - 0.35; r += 0.6) { const n = Math.floor((TAU * r) / 0.62); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r * 1.7 + (R() - 0.5) * 0.04; hubCobble(g, X(pcx + Math.cos(a) * r), Y(pcy + Math.sin(a) * r), 0.5 * ppm, 0.44 * ppm, a + Math.PI / 2, stones[(R() * stones.length) | 0], R); } }
  { const n = 30; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; hubCobble(g, X(pcx + Math.cos(a) * (pr - 0.05)), Y(pcy + Math.sin(a) * (pr - 0.05)), 0.62 * ppm, 0.5 * ppm, a + Math.PI / 2, ['#7a766c', '#6c685e'][i % 2], R); } }
  // đường lát tới cổng (so le) + sân cổng lát phiến lớn
  { const [x0, y0, x1, y1] = H.rects.gpath; let row = 0; for (let y = y0 + 0.25; y < y1; y += 0.5, row++) for (let x = x0 + 0.3 + (row % 2) * 0.28; x < x1 - 0.2; x += 0.56) hubCobble(g, X(x), Y(y), 0.5 * ppm, 0.42 * ppm, (R() - 0.5) * 0.08, stones[(R() * stones.length) | 0], R); }
  { const [x0, y0, x1, y1] = H.rects.court; for (let y = y0 + 0.55; y < y1; y += 1.05) for (let x = x0 + 0.55; x < x1; x += 1.05) terSlab(g, X(x), Y(y), 0.48 * ppm, (R() - 0.5) * 0.05, ['#64605a', '#5a5650', '#6c675e'][(R() * 3) | 0], R, null); }
  // sàn đá lò rèn: phiến tối + vệt muội
  { const [x0, y0, x1, y1] = H.rects.forge; for (let y = y0 + 0.45; y < y1; y += 0.88) for (let x = x0 + 0.45; x < x1; x += 0.88) terSlab(g, X(x), Y(y), 0.4 * ppm, (R() - 0.5) * 0.06, ['#46423c', '#3c3934', '#504b44'][(R() * 3) | 0], R, null);
    for (let i = 0; i < 16; i++) { const gr = g.createRadialGradient(X(-9.4 + (R() - 0.5) * 5), Y(-1 + (R() - 0.5) * 3), 0, X(-9.4), Y(-1), (0.8 + R()) * ppm); void gr; g.fillStyle = 'rgba(10,8,6,0.22)'; g.beginPath(); g.ellipse(X(-9.4 + (R() - 0.5) * 5.5), Y(-1 + (R() - 0.5) * 3.2), (0.4 + R()) * ppm, (0.3 + R() * 0.5) * ppm, R() * 3, 0, TAU); g.fill(); } }
  // sàn gỗ: ván so le, khe tối, đinh, mép sáng
  for (const k of ['deckK', 'deckS']) { const [x0, y0, x1, y1] = H.rects[k]; let row = 0;
    for (let y = y0; y < y1 - 0.01; y += 0.42, row++) { let x = x0 - (row % 3) * 0.6; while (x < x1) { const L = 1.4 + R() * 1.2, xa = Math.max(x0, x), xb = Math.min(x1, x + L); if (xb - xa > 0.15) { const col = ['#6a4a2e', '#5e4228', '#735234', '#664630'][(R() * 4) | 0]; g.fillStyle = darkHex(col, 0.45); g.fillRect(X(xa), Y(y), (xb - xa) * ppm, 0.42 * ppm); g.fillStyle = col; g.fillRect(X(xa) + 1.5, Y(y) + 1.5, (xb - xa) * ppm - 3, 0.42 * ppm - 4); g.fillStyle = shade(col, 0.2); g.fillRect(X(xa) + 1.5, Y(y) + 1.5, (xb - xa) * ppm - 3, 0.06 * ppm); g.strokeStyle = darkHex(col, 0.25); g.lineWidth = 1; for (let q = 0; q < 2; q++) { const yy = Y(y) + (0.14 + q * 0.12) * ppm; g.beginPath(); g.moveTo(X(xa) + 4, yy); g.lineTo(X(xb) - 4, yy + (R() - 0.5) * 2); g.stroke(); } g.fillStyle = '#1e1a16'; for (const xx of [xa + 0.12, xb - 0.12]) { g.beginPath(); g.arc(X(xx), Y(y) + 0.21 * ppm, 0.035 * ppm, 0, TAU); g.fill(); } } x += L; } }
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(X(x0), Y(y1), (x1 - x0) * ppm, 0.12 * ppm); }
  // vòng rune trước cổng
  g.save(); g.globalCompositeOperation = 'screen'; g.strokeStyle = 'rgba(122,255,224,0.35)'; g.lineWidth = 0.06 * ppm; g.beginPath(); g.ellipse(X(0), Y(-5.6), 2.5 * ppm, 1.25 * ppm, 0, 0, TAU); g.stroke(); g.lineWidth = 0.03 * ppm; g.beginPath(); g.ellipse(X(0), Y(-5.6), 2.1 * ppm, 1.0 * ppm, 0, 0, TAU); g.stroke(); g.restore();
  // rễ cây từ mép, đá rêu, cỏ, hoa, nấm, lá, sỏi
  for (let i = 0; i < 7; i++) { const sd = R() < 0.5 ? -1 : 1; drawRootPath(g, R, X, Y, ppm, sd * (W.aw / 2 + 0.4), (R() - 0.5) * W.ah * 0.8, sd < 0 ? (R() - 0.5) * 0.7 : Math.PI + (R() - 0.5) * 0.7, 2 + R() * 3, 0.18 + R() * 0.14); }
  const ax = W.aw / 2 + 1.5, ay = W.ah / 2 + 1.5;
  const near = (x, y) => { let mn = 1; for (const [dx, dy] of [[0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) mn = Math.min(mn, fd.at(x + dx, y + dy, 0)); return mn; };
  terScatter(R, 140, -ax, ax, -ay, ay, (x, y) => { const s0 = fd.at(x, y, 1), gm = fd.at(x, y, 0); return gm < 0.4 && s0 < 0.2 ? 0.8 : 0; }, (x, y) => TD.pebble(g, X(x), Y(y), (0.05 + R() * 0.08) * ppm, ['#7a7466', '#5e5a50', '#8a8474'][(R() * 3) | 0], R));
  terScatter(R, 110, -ax, ax, -ay, ay, (x, y) => (1 - fd.at(x, y, 0)) * (1 - fd.at(x, y, 1)) * 0.9, (x, y) => TD.leaf(g, X(x), Y(y), (0.07 + R() * 0.05) * ppm, R() * TAU, ['#a8682a', '#8a5224', '#b8902e', '#6a7a2a'][(R() * 4) | 0]));
  terScatter(R, 1000, -ax, ax, -ay, ay, (x, y) => { const gm = fd.at(x, y, 0); if (gm < 0.5) return 0; return near(x, y) < 0.4 ? 0.95 : 0.15; }, (x, y) => TD.tuft(g, X(x), Y(y), (0.16 + R() * 0.12) * ppm, '#16301a', '#3c6e2c', '#86b45a', R, 5 + ((R() * 4) | 0)));
  for (let p = 0; p < 10; p++) { let cx = 0, cy = 0, ok = false; for (let t = 0; t < 30 && !ok; t++) { cx = (R() - 0.5) * W.aw * 0.95; cy = (R() - 0.5) * W.ah * 0.95; ok = fd.at(cx, cy, 0) > 0.9; } if (!ok) continue; const kind = (R() * 3) | 0; for (let k = 0; k < 6 + R() * 7; k++) { const x = cx + (R() - 0.5) * 1.4, y = cy + (R() - 0.5) * 1.0; if (fd.at(x, y, 0) > 0.6) TD.flower(g, X(x), Y(y), (0.1 + R() * 0.04) * ppm, ['#e8e4f4', '#f4d23a', '#d88ae8'][kind], ['#f0c030', '#c87a1a', '#fff0a0'][kind], R); } }
  for (let i = 0; i < 9; i++) { const x = (R() < 0.5 ? -1 : 1) * (W.aw / 2 - 0.8 - R() * 2), y = (R() - 0.5) * W.ah * 0.85; if (fd.at(x, y, 0) < 0.6) continue; stoneG(g, X(x), Y(y), (0.28 + R() * 0.3) * ppm, ['#5a6254', '#525a4e'][(R() * 2) | 0], { cap: 'rgba(80,130,50,0.9)', rot: R() }); for (let k = 0; k < 3; k++) if (R() < 0.7) TD.mushroom(g, X(x + (R() - 0.4) * 0.9), Y(y + 0.3 + R() * 0.3), (0.11 + R() * 0.06) * ppm, R() < 0.5 ? '#c8402e' : '#a8743e', R() < 0.6 ? '#f4ead8' : null); }
  // ngoài sân tối + bóng chân vách
  g.fillStyle = T.out; g.fillRect(0, 0, c.lw, Y(-W.ah / 2)); g.fillRect(0, Y(W.ah / 2), c.lw, c.lh - Y(W.ah / 2)); g.fillRect(0, Y(-W.ah / 2), X(-W.aw / 2), Y(W.ah / 2) - Y(-W.ah / 2)); g.fillRect(X(W.aw / 2), Y(-W.ah / 2), c.lw - X(W.aw / 2), Y(W.ah / 2) - Y(-W.ah / 2));
  return c;
}
const _buildGroundHub = buildGround;
buildGround = function (R, T, deep) {
  if (W.kind !== 'hub') return _buildGroundHub(R, T, deep);
  try { return hubGround(R, T); } catch (e) { console.error(e); return _buildGroundHub(R, T, deep); }
};

// ---------------- điêu khắc công trình trại ----------------
const HBOX = () => [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
const HDISC = () => { const o = []; for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; o.push([Math.cos(a) * 0.5, Math.sin(a) * 0.5]); } return o; };
const HTRAP = () => [[-0.5, -0.5], [0.5, -0.5], [0.32, 0.5], [-0.32, 0.5]];
function hbox(E, x, y, z0, w, d, h, col, o = {}, a = 0) { const c = Math.cos(a), s = Math.sin(a); E.ext(o.bk || 'hbox', HBOX, 1, o.bv != null ? o.bv : 0.06, [x, y, z0 + h / 2], [c * w, s * w, 0], [-s * d, c * d, 0], [0, 0, h], col, o); }
function hcyl(E, x, y, z0, r, h, col, o = {}) { E.loft([[x, y, z0], [x, y, z0 + h]], col, Object.assign({ sub: 0, r: [r, r * (o.taper || 1)], seg: o.seg || 12, cap1: true }, o)); }
function hlog(E, a, b, r, col, end) { E.loft([a, b], col, { sub: 0, r: [r, r], seg: 12, pat: 'bark', ps: 3 }); const d = v3.norm(v3.sub(b, a)), up = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], X = v3.mul(v3.norm(v3.cross(d, up)), r * 2), Y = v3.mul(v3.norm(v3.cross(d, X)), r * 2); for (const p of [a, b]) E.ext('hdisc', HDISC, 1, 0.1, p, X, Y, v3.mul(d, 0.04), end || '#c8a070', { pat: 'wood', ps: 6 }); }
Object.assign(PROP_SCULPT, {
  hubTent(E, R, v) {
    const c = ['#6a4e34', '#5a4a3e'][v % 2], L = 1.6, Wd = 1.65, H = 2.5, lite = shade(c, 0.12);
    E.sheet([[0, -L, H], [0, L, H]], [[-Wd, -L, 0.02], [-Wd, L, 0.02]], lite, { rows: 4, sag: -0.08, pat: 'leather', ps: 3 });
    E.sheet([[0, -L, H], [0, L, H]], [[Wd, -L, 0.02], [Wd, L, 0.02]], shade(c, -0.08), { rows: 4, sag: -0.08, pat: 'leather', ps: 3 });
    E.sheet([[0, -L, H], [0, -L, H]], [[-Wd, -L, 0.02], [Wd, -L, 0.02]], c, { rows: 2, pat: 'leather', ps: 3 });
    E.sheet([[0, L, H], [0, L, H]], [[-Wd, L, 0.02], [-0.55, L + 0.05, 0.02]], c, { rows: 2, pat: 'leather', ps: 3 });
    E.sheet([[0, L, H], [0, L, H]], [[Wd, L, 0.02], [0.55, L + 0.05, 0.02]], c, { rows: 2, pat: 'leather', ps: 3 });
    for (const y of [-L - 0.05, L + 0.05]) hcyl(E, 0, y, 0, 0.06, H + 0.35, '#3a2614', { seg: 8, pat: 'wood' });
    E.loft([[0, -L - 0.1, H + 0.02], [0, L + 0.1, H + 0.02]], '#3a2614', { sub: 0, r: [0.05, 0.05], seg: 8 });
    for (const sx of [-1, 1]) for (const y of [-L, L]) E.blob([sx * (Wd + 0.5), y + Math.sign(y) * 0.3, 0.05], PF0, 0.08, 0.08, 0.06, '#4a3a2a', { rings: 4, seg: 6 });
  },
  hubCrate(E, R, v, sc) {
    const w = 1.2 * sc, col = '#8a6a42', dk = '#5a4226';
    hbox(E, 0, 0, 0, w, w * 0.85, w * 0.85, col, { pat: 'wood', ps: 4 });
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) hbox(E, x * (w / 2 - 0.05), y * (w * 0.425 - 0.05), 0, 0.12, 0.12, w * 0.86, dk, { pat: 'wood', ps: 5 });
    for (const z of [0.04, w * 0.81]) hbox(E, 0, 0, z, w + 0.02, w * 0.87, 0.07, dk, { pat: 'wood', ps: 5 });
  },
  hubBarrel(E, R, v, sc) {
    const h = 0.95 * sc, r = 0.42 * sc;
    E.loft([[0, 0, 0], [0, 0, h * 0.5], [0, 0, h]], '#7a5434', { sub: 2, r: [r * 0.88, r * 1.04, r * 0.88], seg: 16, pat: 'wood', ps: 5, ridges: { n: 12, d: 0.025, p: 8 }, cap1: true });
    for (const z of [0.18, 0.78]) E.loft([[0, 0, z * h - 0.03], [0, 0, z * h + 0.05]], '#2e2e34', { sub: 0, r: [r * (z < 0.5 ? 0.99 : 0.99) + 0.025, r * 0.99 + 0.025], seg: 16, pat: 'none' });
  },
  hubQuench(E) {
    E.loft([[0, 0, 0], [0, 0, 0.4], [0, 0, 0.7]], '#6a4a2e', { sub: 2, r: [0.42, 0.47, 0.46], seg: 16, pat: 'wood', ps: 5, ridges: { n: 10, d: 0.02, p: 8 } });
    E.loft([[0, 0, 0.6], [0, 0, 0.66]], '#2e2e34', { sub: 0, r: [0.49, 0.49], seg: 16 });
    E.ext('hdisc', HDISC, 1, 0.05, [0, 0, 0.62], [0.84, 0, 0], [0, 0.84, 0], [0, 0, 0.04], E.mat('#24495a', { e: [0.01, 0.04, 0.06], pat: 'none', bump: 0.05 }));
  },
  hubLog(E, R, v) {
    const a = [0, -0.5, 0.15, 0.5][v] || 0, L = 0.95, ca = Math.cos(a), sa = Math.sin(a);
    hlog(E, [-ca * L, -sa * L, 0.27], [ca * L, sa * L, 0.27], 0.27, '#5a3e24');
    E.blob([ca * 0.2, sa * 0.2, 0.5], PF0, 0.18, 0.12, 0.05, '#4e8a32', { pat: 'pebble', ps: 8, rings: 4, seg: 8 });
  },
  hubChest(E) {
    hbox(E, 0, 0, 0, 1.9, 1.1, 0.8, '#6a4424', { pat: 'wood', ps: 3 });
    E.loft([[-0.95, 0, 0.8], [0.95, 0, 0.8]], '#7a5230', { sub: 0, r: [0.55, 0.55], h: 0.75, seg: 16, sec: SEC.sup(16, 2), pat: 'wood', ps: 3, cap0: true, cap1: true });
    for (const x of [-0.62, 0.62]) { hbox(E, x, 0, -0.01, 0.16, 1.14, 0.82, '#3a3a42', { pat: 'none' }); E.loft([[x - 0.08, 0, 0.8], [x + 0.08, 0, 0.8]], '#3a3a42', { sub: 0, r: [0.57, 0.57], h: 0.77, seg: 16, sec: SEC.sup(16, 2) }); }
    hbox(E, 0, 0.56, 0.48, 0.28, 0.06, 0.34, E.mat('#e0b050', { e: [0.2, 0.14, 0.03], pat: 'none' }));
  },
  hubAnvil(E) {
    E.loft([[0, 0, 0], [0, 0, 0.55]], '#5a3d22', { sub: 0, r: [0.46, 0.42], seg: 14, pat: 'bark', ps: 3, cap1: true });
    const m = E.mat('#4e4e58', { pat: 'none', bump: 0.05 });
    hbox(E, 0, 0, 0.55, 0.46, 0.36, 0.26, m); hbox(E, -0.05, 0, 0.8, 1.0, 0.44, 0.22, m);
    E.spike([0.42, 0, 0.92], [0.85, 0, 0.94], 0.12, m, { sec: SEC.keel(8, 0.3, 0.6) });
    hbox(E, -0.05, 0, 1.01, 0.96, 0.4, 0.02, E.mat('#8a8a96', { pat: 'none' }));
  },
  hubRack(E) {
    for (const dx of [-0.8, 0.8]) hcyl(E, dx, 0, 0, 0.08, 2.0, '#5a3d22', { seg: 8, pat: 'wood' });
    E.loft([[-0.95, 0, 1.75], [0.95, 0, 1.75]], '#3a2614', { sub: 0, r: [0.07, 0.07], seg: 8, pat: 'wood' });
    E.loft([[-0.95, 0, 0.35], [0.95, 0, 0.35]], '#3a2614', { sub: 0, r: [0.06, 0.06], seg: 8, pat: 'wood' });
    const steel = E.mat('#c0c8d2', { pat: 'none' });
    hbox(E, -0.5, 0.12, 0.15, 0.12, 0.04, 1.7, steel, {}, 0); hbox(E, -0.5, 0.12, 1.5, 0.4, 0.08, 0.06, '#6a4a2a');
    hcyl(E, -0.15, 0.12, 0.1, 0.035, 1.6, '#4a3020', { seg: 6 }); hbox(E, -0.15, 0.12, 1.62, 0.5, 0.26, 0.3, '#6a6670', { pat: 'rock', ps: 4 });
    hcyl(E, 0.22, 0.12, 0.1, 0.03, 1.8, '#4a3020', { seg: 6 }); E.spike([0.22, 0.12, 1.88], [0.22, 0.12, 2.25], 0.06, steel);
    E.loft([[0.48, 0.12, 0.3], [0.62, 0.12, 1.0], [0.5, 0.12, 1.7]], '#5a4028', { sub: 2, r: [0.03, 0.035, 0.03], seg: 6 });
  },
  hubLantern(E) {
    hcyl(E, 0, 0, 0, 0.08, 3.15, '#3a2a1a', { seg: 8, pat: 'wood', taper: 0.8 });
    E.loft([[0, 0, 2.95], [0, 0.18, 2.95]], '#2a1e12', { sub: 0, r: [0.03, 0.03], seg: 6 });
    const glow = E.mat('#ffcf7a', { e: [1.0, 0.7, 0.3], pat: 'none' });
    hbox(E, 0, 0.22, 2.38, 0.3, 0.3, 0.42, glow); hbox(E, 0, 0.22, 2.8, 0.36, 0.36, 0.06, '#2a1e12'); hbox(E, 0, 0.22, 2.33, 0.34, 0.34, 0.05, '#2a1e12');
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) hbox(E, dx * 0.15, 0.22 + dy * 0.15, 2.38, 0.04, 0.04, 0.42, '#2a1e12');
  },
  hubCauldron(E) {
    for (const a of [-2.4, -0.7, 1.57]) E.loft([[Math.cos(a) * 0.9, Math.sin(a) * 0.65, 0], [0, 0, 2.0]], '#2a2a2e', { sub: 0, r: [0.04, 0.03], seg: 6 });
    E.blob([0, 0, 0.85], PF0, 0.66, 0.66, 0.55, E.mat('#2e2e34', { pat: 'pebble', ps: 6, bump: 0.15 }), { rings: 10, seg: 16 });
    E.loft([[0, 0, 1.18], [0, 0, 1.3]], '#3a3a42', { sub: 0, r: [0.62, 0.64], seg: 16 });
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; E.blob([Math.cos(a) * 0.85, Math.sin(a) * 0.6, 0.08], PF0, 0.16, 0.13, 0.1, '#5a5650', { pat: 'rock', ps: 6, rings: 4, seg: 7 }); }
  },
  hubFirepit(E, R) {
    for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; E.blob([Math.cos(a) * 0.95, Math.sin(a) * 0.68, 0.12], { F: [Math.cos(a), Math.sin(a), 0], S: [-Math.sin(a), Math.cos(a), 0], U: [0, 0, 1] }, 0.2, 0.26, 0.17, ['#6a6660', '#5a5650', '#76706a'][i % 3], { pat: 'rock', ps: 5, rings: 5, seg: 9, rough: 0.12 }); }
    for (const a of [0.3, 1.9, 3.5, 5.0]) { const ca = Math.cos(a), sa = Math.sin(a); hlog(E, [ca * 0.7, sa * 0.5, 0.12], [-ca * 0.15, -sa * 0.1, 0.42], 0.11, '#3a2614', '#2a1a0e'); }
    E.ext('hdisc', HDISC, 1, 0.1, [0, 0, 0.03], [1.3, 0, 0], [0, 0.95, 0], [0, 0, 0.04], E.mat('#1a120e', { e: [0.4, 0.12, 0.02], pat: 'rock', ps: 6 }));
  },
  hubForge(E) {
    const stone = E.mat('#5a524a', { pat: 'rock', ps: 1.6 }), dark = E.mat('#3a342e', { pat: 'rock', ps: 2 });
    hbox(E, 0, 0, 0, 3.4, 2.2, 2.0, stone);
    hbox(E, 0, 0, 2.0, 3.6, 2.4, 0.3, dark);
    hbox(E, -0.9, -0.4, 2.3, 1.2, 1.1, 2.9, stone); hbox(E, -0.9, -0.4, 5.2, 1.5, 1.4, 0.3, dark);
    hbox(E, 0.2, 1.08, 0.05, 1.7, 0.1, 1.55, E.mat('#1e1612', { pat: 'none' }));
    E.blob([1.75, 0.6, 0.9], PF0, 0.3, 0.5, 0.36, '#5a3a22', { pat: 'leather', ps: 6, rings: 6, seg: 10 });
    E.loft([[1.75, 0.95, 0.9], [1.2, 1.15, 0.6]], '#3a2a1a', { sub: 0, r: [0.08, 0.06], seg: 6 });
    for (const [x, y] of [[1.6, -1.2], [-1.9, 0.9]]) E.blob([x, y, 0.15], PF0, 0.3, 0.25, 0.2, '#2e2a26', { pat: 'rock', ps: 5, rings: 5, seg: 8, rough: 0.2 });
  },
  hubKitchen(E) {
    const wood = E.mat('#5a3d22', { pat: 'wood', ps: 4 });
    hbox(E, 0, -0.4, 0, 3.2, 0.6, 1.3, wood); hbox(E, 0, -0.4, 0.62, 3.25, 0.66, 0.06, '#3a2614');
    const jars = ['#8a5a3a', '#4a6a8a', '#8a7a4a', '#6a8a5a', '#9a4a3a', '#5a5a8a'];
    for (let i = 0; i < 6; i++) { const x = -1.3 + i * 0.52; E.loft([[x, -0.45, 1.3], [x, -0.45, 1.3 + 0.22 + (i % 3) * 0.06], [x, -0.45, 1.3 + 0.32 + (i % 3) * 0.08]], jars[i], { sub: 2, r: [0.14, 0.15, 0.08], seg: 10, cap1: true, pat: 'none' }); }
    for (const [dx, dy, h] of [[-1.9, -0.8, 3.1], [1.9, -0.8, 3.1], [-1.9, 1.1, 2.5], [1.9, 1.1, 2.5]]) hcyl(E, dx, dy, 0, 0.1, h, '#4a3420', { seg: 8, pat: 'wood' });
    for (let i = 0; i < 9; i++) { const x0 = -2.2 + (i / 9) * 4.4, x1 = -2.2 + ((i + 1) / 9) * 4.4; E.sheet([[x0, -0.9, 3.1], [x1, -0.9, 3.1]], [[x0, 1.3, 2.4], [x1, 1.3, 2.4]], i % 2 ? '#efe2c8' : '#b8402e', { rows: 3, sag: -0.06, pat: 'leather', ps: 4 }); }
    for (let i = 0; i < 9; i++) { const x0 = -2.2 + (i / 9) * 4.4, x1 = -2.2 + ((i + 1) / 9) * 4.4; E.sheet([[x0, 1.3, 2.4], [x1, 1.3, 2.4]], [[x0 + 0.1, 1.32, 2.1], [x1 - 0.1, 1.32, 2.1]], '#a8402e', { rows: 2 }); }
    hbox(E, 0, 1.05, 0, 3.0, 0.5, 0.95, wood); hbox(E, 0, 1.05, 0.95, 3.1, 0.6, 0.07, '#7a5636', { pat: 'wood', ps: 6 });
  },
  hubDummy(E) {
    hcyl(E, 0, 0, 0, 0.1, 1.25, '#5a3d22', { seg: 8, pat: 'wood' });
    E.loft([[-0.78, 0, 1.55], [0.78, 0, 1.5]], '#4a3018', { sub: 0, r: [0.07, 0.07], seg: 8, pat: 'wood' });
    E.blob([0, 0, 1.25], PF0, 0.45, 0.4, 0.5, '#c8a85a', { pat: 'fur', ps: 6, rings: 8, seg: 12 });
    E.blob([0, 0, 1.95], PF0, 0.27, 0.27, 0.27, '#d8b86a', { pat: 'fur', ps: 7, rings: 7, seg: 10 });
    for (const z of [1.0, 1.5]) E.loft([[0, 0, z - 0.03], [0, 0, z + 0.03]], '#7a5a2a', { sub: 0, r: [0.47, 0.47], seg: 12 });
  },
  hubGate(E) {
    const st = E.mat('#5e5a52', { pat: 'rock', ps: 1.2 }), dk = E.mat('#4a463f', { pat: 'rock', ps: 1.5 });
    hbox(E, 0, 0.9, 0, 7.0, 1.0, 0.36, '#6a665c', { pat: 'rock', ps: 2 }); hbox(E, 0, 1.75, 0, 8.0, 0.8, 0.18, '#5c584f', { pat: 'rock', ps: 2 });
    for (const x of [-3.4, 3.4]) {
      hbox(E, x, 0, 0, 2.0, 2.0, 0.7, dk);
      hbox(E, x, 0, 0.7, 1.5, 1.5, 4.9, st, { bk: 'hbox2', bv: 0.03 });
      for (let k = 0; k < 3; k++) hbox(E, x, 0, 1.6 + k * 1.3, 1.58, 1.58, 0.1, dk);
      hbox(E, x, 0, 5.6, 1.9, 1.9, 0.4, dk);
      E.blob([x - 0.5, 0.8, 1.0], PF0, 0.35, 0.2, 0.7, '#3e6a2a', { pat: 'pebble', ps: 6, rings: 5, seg: 8 });
    }
    hbox(E, 0, 0, 6.0, 9.4, 1.8, 1.0, st);
    E.ext('htrap', HTRAP, 1, 0.05, [0, 0.1, 7.6], [6.4, 0, 0], [0, 0, 1.3], [0, 1.6, 0], dk);
    // sọ rồng trên trán cổng
    const bone = E.mat('#d8ccb0', { pat: 'pebble', ps: 7 });
    E.blob([0, 0.95, 7.55], PF0, 0.62, 0.5, 0.48, bone, { rings: 8, seg: 12 });
    E.blob([0, 1.25, 7.25], PF0, 0.3, 0.32, 0.26, bone, { rings: 6, seg: 10 });
    for (const sd of [-1, 1]) E.spike([sd * 0.45, 0.85, 7.85], [sd * 1.9, 0.9, 8.6], 0.17, bone, { bend: [0, 0, 0.45] });
  },
});
// ---------- vẽ công trình bằng ảnh 3D + lớp động 2D ----------
const HUB_DRAW = {
  tent(o) { const s = propGet('hubTent', o.c === '#5a4a3e' ? 1 : 0, 1); if (!s) return false; drawShadow(o.x + 0.4, o.y + 0.4, 2.4, 0.45); propDraw(s, o.x, o.y); const fA = SP(o.x - 0.55, o.y + 1.65, 0), fB = SP(o.x + 0.55, o.y + 1.65, 0), fT = SP(o.x, o.y + 1.65, 1.55); ctx.save(); ctx.globalCompositeOperation = 'lighter'; poly([fA, fB, fT], `rgba(255,170,80,${0.28 + 0.06 * Math.sin(W.time * 0.1 + o.x)})`); ctx.restore(); return true; },
  crate(o) { const s = propGet('hubCrate', 0, o.s || 1); if (!s) return false; drawShadow(o.x + 0.15, o.y + 0.2, 0.9 * (o.s || 1), 0.4); propDraw(s, o.x, o.y); if ((o.s || 1) > 1) { const [gx, gy] = SP(o.x, o.y - 0.1, 1.4); ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(gx, gy, 0.7 * cam.S, gateCol(), 0.45); ctx.restore(); } return true; },
  barrel(o) { const s = propGet('hubBarrel', 0, 1); if (!s) return false; drawShadow(o.x + 0.1, o.y + 0.15, 0.6, 0.4); propDraw(s, o.x, o.y); return true; },
  quench(o) { const s = propGet('hubQuench', 0, 1); if (!s) return false; drawShadow(o.x, o.y + 0.1, 0.6, 0.4); propDraw(s, o.x, o.y); return true; },
  log(o) { const a = o.a || 0, v = a === -0.5 ? 1 : a === 0.5 ? 3 : 0; const s = propGet('hubLog', v, 1); if (!s) return false; drawShadow(o.x, o.y + 0.15, 1.1, 0.35); propDraw(s, o.x, o.y); return true; },
  hubchest(o) { const s = propGet('hubChest', 0, 1); if (!s) return false; drawShadow(o.x + 0.2, o.y + 0.3, 1.4, 0.45); propDraw(s, o.x, o.y); if (Object.values(SAVE.mats).some((v) => v > 0)) { const [kx, ky] = SP(o.x, o.y + 0.2, 1.35); ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(kx, ky, 0.9 * cam.S, '#ffd27a', 0.22 + 0.1 * Math.sin(W.time * 0.07)); ctx.restore(); } return true; },
  anvil(o) { const s = propGet('hubAnvil', 0, 1); if (!s) return false; drawShadow(o.x + 0.2, o.y + 0.15, 0.9, 0.45); propDraw(s, o.x, o.y); const hot = 0.6 + 0.4 * Math.sin(W.time * 0.05); const [ax, ay] = SP(o.x - 0.1, o.y - 0.05, 1.03); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,${140 + 80 * hot | 0},60,0.9)`; ctx.lineWidth = 0.09 * cam.S; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ax - 0.32 * cam.S, ay); ctx.lineTo(ax + 0.2 * cam.S, ay - 2); ctx.stroke(); softGlow(ax, ay, 0.5 * cam.S, '#ff8a3a', 0.3 * hot); ctx.restore(); return true; },
  rack(o) { const s = propGet('hubRack', 0, 1); if (!s) return false; drawShadow(o.x, o.y + 0.2, 1.2, 0.4); propDraw(s, o.x, o.y); return true; },
  lantern(o) { const s = propGet('hubLantern', 0, 1); if (!s) return false; drawShadow(o.x, o.y + 0.1, 0.35, 0.35); propDraw(s, o.x, o.y); const [lx, ly] = SP(o.x, o.y + 0.22, 2.6), f = 0.85 + 0.15 * Math.sin(W.time * 0.11 + o.x); ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(lx, ly, 1.3 * cam.S, '#ffb050', 0.32 * f); ctx.restore(); return true; },
  cauldron(o) {
    const s = propGet('hubCauldron', 0, 1); if (!s) return false; const { x, y } = o, S = cam.S, t = W.time;
    drawShadow(x, y + 0.2, 1.1, 0.45); drawCampfire(x, y + 0.05, 0.55); propDraw(s, x, y);
    const [rx, ry] = SP(x, y, 1.28), R2 = 0.6 * S; const mc = SAVE.meal != null ? ['#7ab04a', '#c0602a', '#9ad0e8', '#e0802a', '#4ad0c0'][SAVE.meal] : '#b07a3a';
    ctx.fillStyle = mc; ctx.beginPath(); ctx.ellipse(rx, ry, R2 * 0.85, R2 * 0.85 * K, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(rx - R2 * 0.25, ry - R2 * 0.12, R2 * 0.35, R2 * 0.12, -0.2, 0, TAU); ctx.fill();
    for (let i = 0; i < 5; i++) { const k = ((t * 0.02 + i * 0.37) % 1); ctx.fillStyle = `rgba(255,255,230,${0.55 * (1 - k)})`; ctx.beginPath(); ctx.arc(rx + Math.cos(i * 2.3) * R2 * 0.5, ry + Math.sin(i * 1.7) * R2 * 0.25, 2 + k * 4, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 0.08 * S; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(rx + R2 * 0.3, ry); ctx.lineTo(rx + R2 * 1.2, ry - R2 * 1.1); ctx.stroke();
    if (t % 6 === 0) HUBW.steam.push({ x: rx + rand(-R2 * 0.5, R2 * 0.5), y: ry, r: 6, t: 0, life: 90, vx: rand(-0.2, 0.2) });
    for (const st of HUBW.steam) { st.t++; st.y -= 0.7; st.x += st.vx + Math.sin(st.t * 0.06) * 0.3; st.r += 0.18; const a = 0.26 * (1 - st.t / st.life); ctx.fillStyle = `rgba(235,235,230,${a})`; ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, TAU); ctx.fill(); }
    HUBW.steam = HUBW.steam.filter((st) => st.t < st.life); return true;
  },
  hubfire(o) { const s = propGet('hubFirepit', 0, 1); if (!s) return false; propDraw(s, o.x, o.y); drawCampfire(o.x, o.y, 1.15); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const [fx, fy] = SP(o.x, o.y, 0.6); softGlow(fx, fy, 2.0 * cam.S, '#ff9a2e', 0.16 + 0.04 * Math.sin(W.time * 0.2)); ctx.restore(); return true; },
  hubforge(o) {
    const s = propGet('hubForge', 0, 1); if (!s) return false; const { x, y } = o, S = cam.S, t = W.time, fl = 0.8 + 0.2 * Math.sin(t * 0.3) * Math.sin(t * 0.13);
    drawShadow(x + 0.5, y + 0.4, 2.6, 0.5); propDraw(s, x, y);
    const [mx, my] = SP(x + 0.2, y + 1.14, 0.25), mw = 0.72 * S, mh = 1.05 * S;
    ctx.beginPath(); ctx.moveTo(mx - mw, my); ctx.lineTo(mx - mw, my - mh * 0.55); ctx.quadraticCurveTo(mx, my - mh * 1.25, mx + mw, my - mh * 0.55); ctx.lineTo(mx + mw, my); ctx.closePath();
    const gm = ctx.createLinearGradient(0, my - mh, 0, my); gm.addColorStop(0, '#2a0a04'); gm.addColorStop(0.6, `rgba(255,${120 + 40 * fl | 0},30,1)`); gm.addColorStop(1, '#ffe08a'); ctx.fillStyle = gm; ctx.fill(); ctx.strokeStyle = '#1a120c'; ctx.lineWidth = 0.12 * S; ctx.stroke();
    ctx.save(); ctx.clip(); flame(mx - mw * 0.35, my, 0.3 * S, 1); flame(mx + mw * 0.3, my, 0.26 * S, 2.4); ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(mx, my - mh * 0.4, 2.2 * S * fl, '#ff8a2e', 0.3); ctx.restore();
    const [cx, cy] = SP(x - 0.9, y - 0.4, 5.6);
    if (t % 7 === 0) HUBW.smoke.push({ x: cx, y: cy, vx: rand(0.1, 0.5), r: 0.25 * S, t: 0, life: 150 });
    for (const sm of HUBW.smoke) { sm.t++; sm.x += sm.vx; sm.y -= 0.55; sm.r += 0.12; const a = 0.3 * (1 - sm.t / sm.life); ctx.fillStyle = `rgba(60,58,62,${a})`; ctx.beginPath(); ctx.arc(sm.x, sm.y, sm.r, 0, TAU); ctx.fill(); }
    HUBW.smoke = HUBW.smoke.filter((sm) => sm.t < sm.life); return true;
  },
  hubkitchen(o) { const s = propGet('hubKitchen', 0, 1); if (!s) return false; drawShadow(o.x, o.y + 0.6, 2.6, 0.4); propDraw(s, o.x, o.y); const t = W.time, [ex0, ey0] = SP(o.x - 2.2, o.y + 1.32, 2.1), [ex1] = SP(o.x + 2.2, o.y + 1.32, 2.1); for (let i = 0; i < 5; i++) { const xx = ex0 + (ex1 - ex0) * ((i + 0.6) / 5.4), sw = Math.sin(t * 0.03 + i) * 3; ctx.strokeStyle = '#2a1a0c'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(xx, ey0); ctx.lineTo(xx + sw, ey0 + 14); ctx.stroke(); ctx.fillStyle = ['#c8a050', '#8a5a3a', '#d8d0b8', '#6a8a4a', '#b84a3a'][i]; ctx.beginPath(); ctx.ellipse(xx + sw, ey0 + 18, 4, 6, 0, 0, TAU); ctx.fill(); } return true; },
  dummy(o) { const s = propGet('hubDummy', 0, 1); if (!s) return false; const wob = o.wob ? Math.sin(o.wob * 0.9) * o.wob * 0.012 : 0, fl = o.wob > 9 ? 0.5 : 0; drawShadow(o.x + 0.2, o.y + 0.15, 0.8, 0.4); const [bx, by] = SP(o.x, o.y, 0); ctx.save(); ctx.translate(bx, by); ctx.rotate(wob * 0.9); ctx.translate(-bx, -by); propDraw(s, o.x, o.y, { flash: fl }); const [tx, ty] = SP(o.x, o.y + 0.42, 1.25); for (const [r, c] of [[0.26, '#e8e0d0'], [0.18, '#c03a2a'], [0.1, '#e8e0d0'], [0.04, '#c03a2a']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(tx, ty, r * cam.S, r * cam.S * 0.9, 0, 0, TAU); ctx.fill(); } ctx.restore(); return true; },
  hubgate(o) {
    const s = propGet('hubGate', 0, 1); if (!s) return false; const gy = o.y, S = cam.S, t = W.time, gc = gateCol();
    drawShadow(0.4, gy + 0.6, 5.5, 0.45); propDraw(s, 0, gy);
    const [cx, cyb] = SP(0, gy + 0.3, 0.36), [, cyt] = SP(0, gy + 0.3, 5.95), hw = 2.62 * S, rr = 1.3 * S;
    const open = () => { ctx.beginPath(); ctx.moveTo(cx - hw, cyb); ctx.lineTo(cx - hw, cyt + rr); ctx.quadraticCurveTo(cx - hw, cyt, cx - hw + rr, cyt); ctx.lineTo(cx + hw - rr, cyt); ctx.quadraticCurveTo(cx + hw, cyt, cx + hw, cyt + rr); ctx.lineTo(cx + hw, cyb); ctx.closePath(); };
    const mcy = (cyb + cyt) / 2, H = cyb - cyt;
    ctx.save(); open(); ctx.clip();
    let g = ctx.createRadialGradient(cx, mcy, 0, cx, mcy, H * 0.7); g.addColorStop(0, rgba(gc, 0.95)); g.addColorStop(0.35, rgba(darkHex(gc, 0.45), 0.9)); g.addColorStop(1, '#03070c'); ctx.fillStyle = g; ctx.fillRect(cx - hw, cyt, hw * 2, H);
    ctx.globalCompositeOperation = 'lighter';
    for (let arm = 0; arm < 4; arm++) { ctx.beginPath(); for (let q = 0; q <= 1.0001; q += 0.04) { const a = q * 5.2 + t * 0.035 + (arm * TAU) / 4, r = (1 - q) * H * 0.62; const x = cx + Math.cos(a) * r * 0.78, y = mcy + Math.sin(a) * r * 0.62; q ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.strokeStyle = rgba(gc, 0.35); ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.strokeStyle = rgba(gc, 0.7); ctx.lineWidth = 2; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - t * 0.01; runeGlyph(cx + Math.cos(a) * hw * 0.72, mcy + Math.sin(a) * H * 0.36, 7, i + 3); }
    softGlow(cx, mcy, H * 0.35, '#ffffff', 0.22 + 0.1 * Math.sin(t * 0.06)); ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; open(); ctx.strokeStyle = rgba(gc, 0.75); ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.2; ctx.stroke();
    // rune sáng trên mặt trước hai cột
    ctx.strokeStyle = rgba(gc, 0.55 + 0.25 * Math.sin(t * 0.05)); ctx.lineWidth = 2.2;
    for (const x of [-3.4, 3.4]) for (let k = 0; k < 3; k++) { const [rx2, ry2] = SP(x, gy + 0.76, 1.15 + k * 1.3); runeGlyph(rx2, ry2, 8, k + (x > 0 ? 5 : 1)); }
    // mắt sọ
    for (const sd of [-1, 1]) { const [ex, ey] = SP(sd * 0.26, gy + 1.38, 7.62); softGlow(ex, ey, 0.32 * S, gc, 0.7); }
    ctx.restore();
    HE_KEYS.forEach((k, i) => { const x = -2.2 + i * 1.1, [px2, py2] = SP(x, gy + 0.95, 6.0), sw = Math.sin(t * 0.04 + i) * 0.08 * S, L = 1.15 * S, w2 = 0.36 * S; poly([[px2 - w2, py2], [px2 + w2, py2], [px2 + w2 + sw, py2 + L * 0.8], [px2 + sw, py2 + L], [px2 - w2 + sw, py2 + L * 0.8]], darkHex(HE[k].col, 0.35), '#140e08', 2); ctx.fillStyle = rgba(HE[k].col, 0.9); ctx.beginPath(); ctx.arc(px2 + sw * 0.5, py2 + L * 0.42, w2 * 0.42, 0, TAU); ctx.fill(); });
    for (const x of [-3.4, 3.4]) { const [tx, ty] = SP(x, gy + 0.85, 4.2); ctx.fillStyle = '#2a1e14'; ctx.fillRect(tx - 4, ty, 8, 0.6 * S); flame(tx, ty, 0.32 * S, x); ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(tx, ty - 6, 1.2 * S, '#ffa040', 0.32); ctx.restore(); }
    if (t % 3 === 0) W.fx.push({ k: 'p', x: rand(-2.3, 2.3), y: gy + 0.6, z: rand(0.4, 1.2), vx: 0, vy: rand(0, 0.5), vz: rand(3, 5.5), col: gc, t: 0, life: 46, r: 0.05 });
    return true;
  },
};
const _drawObstacleVHub = drawObstacleV;
drawObstacleV = function (o) {
  if (W.kind === 'hub' && propOK() && HUB_DRAW[o.kind]) { try { if (HUB_DRAW[o.kind](o)) return true; } catch (e) { console.error(e); } }
  return _drawObstacleVHub(o);
};
// dựng sẵn ảnh công trình khi vào trại
const _ensureEnvHub = ensureEnv;
ensureEnv = function () {
  const k0 = GFX.key; _ensureEnvHub();
  if (GFX.key === k0 || W.kind !== 'hub' || !propOK()) return;
  PROPS.cache.clear();
  try { const pre = [['hubTent', 0, 1], ['hubTent', 1, 1], ['hubCrate', 0, 1.1], ['hubCrate', 0, 0.85], ['hubBarrel', 0, 1], ['hubQuench', 0, 1], ['hubLog', 0, 1], ['hubLog', 1, 1], ['hubLog', 3, 1], ['hubChest', 0, 1], ['hubAnvil', 0, 1], ['hubRack', 0, 1], ['hubLantern', 0, 1], ['hubCauldron', 0, 1], ['hubFirepit', 0, 1], ['hubForge', 0, 1], ['hubKitchen', 0, 1], ['hubDummy', 0, 1], ['hubGate', 0, 1]]; for (const [k, v, s] of pre) propGet(k, v, s); } catch (e) { console.error(e); }
};
