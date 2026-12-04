// =====================================================================
//  QUÁI NHỎ 3D: 20 mô hình điêu khắc theo bộ phận, cùng shader/vân bề mặt với boss.
//  Khung cục bộ: F = +x (hướng nhìn), S = +y, U = +z, gốc tại mặt đất. 1 đơn vị ≈ thân quái.
//  Hoạt ảnh: nhịp đi (w), gồng (wk: lùi thấp, rung), ra đòn (at: chồm tới), bay vỗ cánh.
// =====================================================================
const MOB_B = newBuilder();
const MOBM = {};
const V3 = (x, y, z) => [x, y, z];
const F0 = { F: [1, 0, 0], S: [0, 1, 0], U: [0, 0, 1] };
// chân đốt (côn trùng/nhện): hông → gối nhô cao → bàn chân chạm đất, bước theo pha
function bugLeg(E, hip, s, i, n, A, o) {
  const ph = A.t * 0.45 * (o.sp || 1) + i * 1.9 + (s > 0 ? Math.PI : 0), up = Math.max(0, Math.sin(ph)) * 0.12 * A.mv, sw = Math.cos(ph) * 0.12 * A.mv;
  const foot = V3(hip[0] + (o.fwd || 0) * (i - (n - 1) / 2) * 0.25 + sw, s * (o.reach || 0.85), up), knee = V3((hip[0] + foot[0]) / 2, s * (Math.abs(hip[1]) + o.reach) * 0.55 * (o.kw || 1.1), (o.kh || 0.42) + up);
  E.loft([hip, knee, foot], o.col, { sub: 3, r: [o.r || 0.06, (o.r || 0.06) * 0.8, 0.012], seg: 6, flat: true, pat: 'chitin', ps: 9 });
  if (o.spur) E.spike(knee, V3(knee[0] - 0.05, knee[1] + s * 0.03, knee[2] + 0.14), 0.025, o.spur, { out: false });
}
// chân thú 4 chi: đùi → khuỷu → bàn, pha chạy
function beastLeg(E, hip, s, front, A, o) {
  const ph = A.t * 0.42 * (o.sp || 1) + (front ? 0 : Math.PI) + (s > 0 ? Math.PI * 0.5 : 0), sw = Math.sin(ph) * 0.16 * A.mv, up = Math.max(0, Math.cos(ph)) * 0.1 * A.mv;
  const foot = V3(hip[0] + sw, hip[1] * 1.05, up), mid = V3(hip[0] + sw * 0.5 + (front ? -0.06 : 0.08), hip[1] * 1.03, hip[2] * 0.48 + up * 0.5);
  E.loft([hip, mid, V3(foot[0], foot[1], foot[2] + 0.04)], o.col, { sub: 3, r: [o.r, o.r * 0.7, o.r * 0.55], pat: o.pat || 'fur', ps: o.ps || 8 });
  E.blob(V3(foot[0] + 0.03, foot[1], foot[2] + 0.035), F0, o.r * 0.9, o.r * 0.75, o.r * 0.45, o.paw || o.col, { pat: 'pebble', ps: 10, rings: 5, seg: 8 });
  if (o.claw) for (const k of [-1, 0, 1]) E.spike(V3(foot[0] + o.r * 0.75, foot[1] + k * o.r * 0.35, foot[2] + 0.02), V3(foot[0] + o.r * 1.15, foot[1] + k * o.r * 0.4, foot[2] - 0.01), 0.022, o.claw, { out: false });
}
function glowEye(E, p, r, col, e) { E.blob(p, F0, r, r, r, col, { e: e || col, out: false, pat: 'none', rings: 4, seg: 7 }); }
function wingPair(E, root, span, flap, col, o = {}) {
  for (const s of [-1, 1]) {
    const a = flap * s; const tip = V3(root[0] - span * 0.25, root[1] + s * span * Math.cos(flap), root[2] + span * Math.sin(flap));
    const mid = V3(root[0] + 0.05, root[1] + s * span * 0.5 * Math.cos(flap), root[2] + span * 0.5 * Math.sin(flap) + 0.04);
    const back = V3(root[0] - span * 0.55, root[1] + s * span * 0.45 * Math.cos(flap), root[2] + span * 0.4 * Math.sin(flap));
    if (o.bone) E.loft([root, mid, tip], o.bone, { sub: 2, r: [0.03, 0.022, 0.008], seg: 5 });
    E.surf(5, 5, (t, u) => { const A2 = v3.lerp(root, mid, t), B2 = v3.lerp(back, tip, t); const p = v3.lerp(A2, B2, u); return v3.add(p, [0, 0, -0.04 * Math.sin(Math.PI * t) * Math.sin(Math.PI * u)]); }, E.mat(col, { a: o.a || 0.95, e: o.e, pat: o.pat || 'hide', ps: o.ps || 3, bump: 0.15 }), { shade: (t, u) => 1 - 0.18 * Math.pow(Math.abs(Math.sin(u * 9)), 10) });
    void a;
  }
}

// ======================= RỪNG =======================
MOBM['0_0'] = (E, A) => { // Bọ Giáp Rừng: mai vỏ cây vòm, khiên sừng phía trước
  E.blob(V3(0, 0, 0.3), F0, 0.58, 0.42, 0.22, '#1e2a12', { pat: 'chitin', ps: 6 });
  E.plate(V3(-0.08, 0, 0.32), F0, 0.66, 0.52, 0.46, -Math.PI, Math.PI, 0, 90 * DEG3, 0.06, E.mat('#3e5a26', { pat: 'bark', ps: 5 }), { rim: E.mat('#1a2410'), nu: 16, nv: 5, lump: (u, v) => 0.04 * Math.sin(u * 5) });
  E.loft([V3(0.5, 0, 0.74), V3(-0.1, 0, 0.8), V3(-0.66, 0, 0.6)], '#1a2410', { sub: 3, r: 0.025, seg: 5, pat: 'none' });
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) E.blob(V3(-0.3 + k * 0.25, s * 0.28, 0.72 - k * 0.02), F0, 0.1, 0.12, 0.05, '#5e8a3a', { pat: 'fur', ps: 12, rings: 4, seg: 7 });
  E.plate(V3(0.52 + A.at * 0.12, 0, 0.36), F0, 0.22, 0.46, 0.42, -1.3, 1.3, -35 * DEG3, 75 * DEG3, 0.06, E.mat('#4e6a30', { pat: 'rock', ps: 6 }), { rim: E.mat('#22301a'), nu: 12, nv: 4 });
  E.spike(V3(0.7 + A.at * 0.12, 0, 0.6), V3(1.1 + A.at * 0.25, 0, 0.92 - A.wk * 0.2), 0.08, '#2a3a1a', { bend: [0, 0, 0.1], pat: 'pebble', ps: 14 });
  for (const s of [-1, 1]) { E.spike(V3(0.66, s * 0.14, 0.24), V3(0.9 + A.at * 0.1, s * (0.06 - A.wk * 0.08), 0.2), 0.04, '#c8b878', { bend: [0, -s * 0.04, 0], sec: SEC.claw(), up: [0, 0, 1] }); glowEye(E, V3(0.68, s * 0.2, 0.42), 0.04, '#e8ff7a'); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) bugLeg(E, V3(-0.2 + i * 0.22, s * 0.32, 0.28), s, i, 3, A, { col: '#1a2410', reach: 0.82, r: 0.055, spur: '#5a7a3a' });
};
MOBM['0_1'] = (E, A) => { // Thằn Lằn Nhảy: thân dẹt dài, diềm cổ, đuôi roi
  const z = 0.28 + A.at * 0.25, sway = Math.sin(A.t * 0.3) * 0.15 * (A.mv + 0.3);
  E.loft([V3(-0.5, 0, z - 0.02), V3(-0.05, 0, z + 0.02), V3(0.4, 0, z + 0.04 + A.at * 0.06)], '#5a8a32', { sub: 3, r: [0.16, 0.22, 0.17], w: 1.15, h: 0.8, sec: SEC.keel(10, 0.3, 0.6), pat: 'scale', ps: 9, patSel: (t, s0, u) => (u < -0.3 ? 'belly' : 'scale') });
  E.loft([V3(-0.48, 0, z - 0.03), V3(-0.95, sway, z - 0.12), V3(-1.4, sway * 2, z - 0.2)], '#4a7a2a', { sub: 3, r: [0.13, 0.07, 0.01], pat: 'scale', ps: 12 });
  const hd = V3(0.62 + A.at * 0.1, 0, z + 0.1);
  E.loft([V3(0.36, 0, z + 0.05), hd, V3(0.86 + A.at * 0.1, 0, z + 0.04)], '#6a9a3a', { sub: 2, r: [0.13, 0.13, 0.06], w: 1.1, h: 0.8, pat: 'pebble', ps: 14 });
  for (const s of [-1, 1]) { E.ext('frill', SH.fin, 1, 0.2, V3(0.48, s * 0.1, z + 0.12), V3(-0.25, s * 0.15, 0.05), V3(0, s * 0.12, 0.24 + A.wk * 0.12), V3(0, 0, 0.01), E.mat('#d86a3a', { e: [0.15, 0.04, 0], pat: 'hide', ps: 6 })); glowEye(E, V3(0.7 + A.at * 0.1, s * 0.1, z + 0.17), 0.035, '#ffcf3a'); }
  for (const s of [-1, 1]) for (const [f, fr] of [[0.25, true], [-0.35, false]]) beastLeg(E, V3(f, s * 0.2, z), s, fr, A, { col: '#4a7a2a', r: 0.07, claw: '#e8dcc0', sp: 1.4, pat: 'scale', ps: 14 });
};
MOBM['0_2'] = (E, A) => { // Cây Ăn Thịt: thân leo, đầu bẫy kẹp 2 hàm có răng, lá gốc
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; E.ext('leaf', SH.leaf, 1, 0.2, V3(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.03), V3(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.08), V3(-Math.sin(a) * 0.22, Math.cos(a) * 0.22, 0), V3(0, 0, 0.02), '#3e7a2c'); }
  const sw = Math.sin(A.t * 0.06) * 0.08 + A.at * 0.25, top = V3(0.12 + sw, 0, 0.95 - A.wk * 0.15);
  E.loft([V3(0, 0, 0), V3(0.05, 0, 0.45), top], '#2e5a20', { sub: 3, r: [0.11, 0.08, 0.07], pat: 'bark', ps: 10, ridges: { n: 5, d: 0.08, p: 4 } });
  const open = 0.25 + A.wk * 0.55 - A.at * 0.2, hc = v3.add(top, [0.18, 0, 0]);
  for (const s of [-1, 1]) {
    const fr = frameOf(0, s * open);
    E.plate(hc, fr, 0.34, 0.26, 0.24, -1.6, 1.6, s > 0 ? 0 : -80 * DEG3, s > 0 ? 80 * DEG3 : 0, 0.04, E.mat(s > 0 ? '#8a2a7a' : '#6a1e5a', { pat: 'hide', ps: 7, e: [0.08, 0, 0.06] }), { rim: E.mat('#3a0a2a'), nu: 12, nv: 4 });
    for (let k = 0; k < 6; k++) { const a = -1.2 + (k / 5) * 2.4; const p = v3.at(hc, fr, Math.cos(a) * 0.33, Math.sin(a) * 0.25, 0); E.spike(p, v3.add(p, [0, 0, -s * 0.09]), 0.022, '#f6eed8', { out: false }); }
  }
  E.blob(v3.add(hc, [0.05, 0, 0]), F0, 0.18, 0.14, 0.05 + open * 0.12, '#ff7ab8', { e: [0.4, 0.05, 0.2], out: false, pat: 'none' });
  for (let k = 0; k < 4; k++) E.dot(v3.add(hc, [-0.1 + k * 0.08, (k % 2 ? 1 : -1) * 0.16, 0.12]), 0.03, '#f0c0ff', { e: [0.3, 0.1, 0.3] });
};
MOBM['0_3'] = (E, A) => { // Ong Độc: bụng sọc vàng-đen, ngòi, 4 cánh vỗ nhanh, mắt kép
  E.blob(V3(0.05, 0, 0), F0, 0.17, 0.15, 0.15, '#3a2a10', { pat: 'fur', ps: 14 });
  E.loft([V3(-0.1, 0, 0), V3(-0.45, 0, -0.06), V3(-0.75 + A.at * 0.1, 0, -0.18 - A.at * 0.1)], '#ffcf2a', { sub: 4, r: [0.13, 0.2, 0.05], pat: 'chitin', ps: 7, shade: (t) => (Math.sin(t * 22) > 0 ? 1 : 0.18) });
  E.spike(V3(-0.75 + A.at * 0.1, 0, -0.18 - A.at * 0.1), V3(-0.98 + A.at * 0.3, 0, -0.3 - A.at * 0.15), 0.035, '#1a1008', {});
  E.blob(V3(0.27, 0, 0.02), F0, 0.11, 0.12, 0.1, '#2a1e0a', { pat: 'pebble', ps: 18 });
  for (const s of [-1, 1]) { E.blob(V3(0.3, s * 0.08, 0.05), F0, 0.06, 0.05, 0.07, '#b8102a', { e: [0.3, 0, 0.05], out: false, pat: 'none' }); E.spike(V3(0.34, s * 0.04, -0.05), V3(0.42, s * 0.03, -0.12), 0.02, '#1a1008', { out: false }); }
  const fl = Math.sin(A.t * 2.4) * 0.55;
  wingPair(E, V3(0.06, 0, 0.12), 0.55, 0.35 + fl, '#e8f4ff', { a: 0.55, e: [0.05, 0.08, 0.1], pat: 'vane', ps: 2 });
  wingPair(E, V3(-0.04, 0, 0.1), 0.4, 0.2 + fl * 0.8, '#d8ecff', { a: 0.5, pat: 'vane', ps: 2 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) E.loft([V3(0.05 - i * 0.07, s * 0.1, -0.08), V3(0.02 - i * 0.08, s * 0.2, -0.2), V3(-0.02 - i * 0.08, s * 0.18, -0.32)], '#2a1e0a', { sub: 0, r: [0.02, 0.015, 0.006], seg: 4, flat: true });
};
// ======================= SA MẠC =======================
MOBM['1_0'] = (E, A) => { // Bọ Cạp Cát: mai đốt, 2 càng kìm, đuôi cong có ngòi đâm
  for (let k = 0; k < 4; k++) E.plate(V3(0.2 - k * 0.2, 0, 0.22), F0, 0.16, 0.3 - k * 0.03, 0.18, -Math.PI, Math.PI, 0, 90 * DEG3, 0.04, E.mat(k % 2 ? '#b88a4a' : '#c89a56', { pat: 'chitin', ps: 6 }), { rim: E.mat('#5a3e1a'), nu: 12, nv: 3 });
  E.blob(V3(0.05, 0, 0.2), F0, 0.42, 0.26, 0.12, '#6a4a20', { pat: 'chitin', ps: 8 });
  for (const s of [-1, 1]) {
    const sh = V3(0.35, s * 0.18, 0.22), el = V3(0.55 + A.at * 0.1, s * 0.42, 0.3), cl = V3(0.85 + A.at * 0.2, s * 0.35, 0.26);
    E.loft([sh, el, cl], '#b88a4a', { sub: 3, r: [0.06, 0.07, 0.09], pat: 'chitin', ps: 10 });
    const op = 0.25 + A.wk * 0.3; E.loft([cl, V3(cl[0] + 0.25, cl[1] + s * op * 0.2, cl[2] + 0.03)], '#d8a860', { sub: 0, r: [0.08, 0.0], sec: SEC.claw(), up: [0, 0, 1], flat: true }); E.loft([cl, V3(cl[0] + 0.22, cl[1] - s * op * 0.15, cl[2] - 0.02)], '#c89a50', { sub: 0, r: [0.05, 0.0], sec: SEC.claw(), up: [0, 0, 1], flat: true });
    glowEye(E, V3(0.42, s * 0.06, 0.32), 0.025, '#ff4a2a');
  }
  const tl = []; for (let k = 0; k <= 6; k++) { const t = k / 6, a = t * Math.PI * (1.05 + A.wk * 0.2) - A.at * 0.9 * t; tl.push(V3(-0.42 - Math.sin(a) * 0.38, 0, 0.22 + (1 - Math.cos(a)) * 0.35)); }
  E.loft(tl, '#c89a56', { sub: 2, r: [0.09, 0.075, 0.06, 0.055, 0.05, 0.045, 0.04], pat: 'chitin', ps: 7, ridges: { n: 2, d: 0.05, p: 3 }, shade: (t) => 1 - 0.25 * Math.pow(Math.abs(Math.sin(t * 19)), 8) });
  const tip = tl[6]; E.blob(tip, F0, 0.08, 0.07, 0.07, '#8a5a2a', { rings: 5, seg: 8 }); E.spike(tip, v3.add(tip, [0.22 + A.at * 0.1, 0, -0.08]), 0.04, '#2a1a0a', { bend: [0, 0, -0.04], e: [0.25, 0, 0.3] });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) bugLeg(E, V3(0.15 - i * 0.14, s * 0.22, 0.18), s, i, 4, A, { col: '#8a6230', reach: 0.6, r: 0.03, kh: 0.32, sp: 1.3 });
};
MOBM['1_1'] = (E, A) => { // Rắn Đuôi Chuông: thân uốn sin, đầu ngẩng, nanh, chuông đuôi
  const pts = []; for (let k = 0; k <= 9; k++) { const t = k / 9; pts.push(V3(0.35 - t * 1.4, Math.sin(t * 6 - A.t * 0.35) * 0.22 * (0.4 + t), 0.08 + (k < 2 ? (2 - k) * (0.18 + A.wk * 0.15) : 0))); }
  E.loft(pts, '#a8804a', { sub: 2, r: profFn(pts.map((_, k) => k / 9), pts.map((_, k) => 0.1 - Math.abs(k - 3) * 0.008)), sec: SEC.keel(10, 0.2, 0.6), pat: 'scale', ps: 10, shade: (t, s0, u) => (Math.abs(Math.sin(t * 28)) > 0.85 && u > 0 ? 0.45 : 1) * (u < -0.3 ? 1.3 : 1) });
  const h = pts[0], hd = V3(h[0] + 0.16 + A.at * 0.3, h[1], h[2] + 0.05);
  E.loft([h, hd], '#b88a50', { sub: 0, r: [0.11, 0.08], w: 1.3, h: 0.7, pat: 'pebble', ps: 16 });
  for (const s of [-1, 1]) { glowEye(E, V3(hd[0] - 0.04, hd[1] + s * 0.08, hd[2] + 0.05), 0.025, '#ffcf3a'); if (A.wk || A.at) E.spike(V3(hd[0], hd[1] + s * 0.04, hd[2] - 0.03), V3(hd[0] + 0.02, hd[1] + s * 0.04, hd[2] - 0.12), 0.012, '#f6eed8', { out: false }); }
  const tail = pts[9]; for (let k = 0; k < 4; k++) E.blob(V3(tail[0] - k * 0.06, tail[1], tail[2] + 0.05 + Math.sin(A.t * 2 + k) * 0.01), F0, 0.04, 0.05 - k * 0.006, 0.045, '#e0c890', { rings: 4, seg: 7, pat: 'chitin', ps: 20 });
};
MOBM['1_2'] = (E, A) => { // Kền Kền: thân lông đen nâu, cổ trụi hồng, mỏ quặp, sải cánh lông
  E.blob(V3(0, 0, 0), F0, 0.3, 0.2, 0.18, '#4a3628', { pat: 'feather', ps: 6 });
  E.loft([V3(0.2, 0, 0.06), V3(0.34, 0, 0.12), V3(0.42 + A.at * 0.1, 0, 0.08 - A.at * 0.08)], '#c88a7a', { sub: 2, r: [0.07, 0.045, 0.05], pat: 'pebble', ps: 16 });
  E.blob(V3(0.2, 0, 0.08), F0, 0.08, 0.14, 0.08, '#e8e0d0', { pat: 'fur', ps: 14 });
  const hd = V3(0.44 + A.at * 0.1, 0, 0.09 - A.at * 0.08); E.blob(hd, F0, 0.07, 0.06, 0.06, '#d89a8a', { pat: 'pebble', ps: 18 });
  E.spike(v3.add(hd, [0.04, 0, 0.0]), v3.add(hd, [0.16, 0, -0.06]), 0.035, '#d8c070', { bend: [0.02, 0, 0.03], sec: SEC.claw(), up: [0, 1, 0] });
  for (const s of [-1, 1]) glowEye(E, v3.add(hd, [0.02, s * 0.04, 0.02]), 0.015, '#ff8a2a');
  const fl = Math.sin(A.t * 0.5) * 0.45 + A.wk * 0.3;
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const t = k / 5; const root = V3(0.05 - t * 0.12, s * (0.12 + t * 0.55) * Math.cos(fl), (0.05 + t * 0.55) * Math.sin(fl) + 0.04); E.ext('feather', SH.feather, 1, 0.025, root, V3(-0.5 + t * 0.12, s * (0.22 + t * 0.15), 0), V3(0.12, s * 0.32, 0), V3(0, 0, 0.015), E.mat(k > 3 ? '#2a1e16' : '#3e2e22', { pat: 'vane', ps: 1 })); }
  E.ext('tail', SH.fin, 1, 0.1, V3(-0.25, 0, 0.0), V3(-0.3, 0, -0.05), V3(0, 0.22, 0), V3(0, 0, 0.02), E.mat('#3e2e22', { pat: 'vane', ps: 1 }));
};
MOBM['1_3'] = (E, A) => { // Quái Vỏ Cứng: tê tê đỏ — vành giáp chồng lớp, đầu bọc giáp, đuôi giáp
  E.blob(V3(0, 0, 0.32), F0, 0.6, 0.42, 0.28, '#5a2a1e', { pat: 'pebble', ps: 8 });
  for (let k = 0; k < 5; k++) E.plate(V3(0.38 - k * 0.2, 0, 0.3), frameOf(0, -0.2), 0.2, 0.5 - Math.abs(k - 2) * 0.03, 0.45 - Math.abs(k - 2) * 0.03, -Math.PI, Math.PI, -10 * DEG3, 90 * DEG3, 0.06, E.mat(k % 2 ? '#a8483a' : '#b8584a', { pat: 'rock', ps: 5 }), { rim: E.mat('#e0a070', { pat: 'hammered', ps: 12 }), nu: 16, nv: 5 });
  const hd = V3(0.62 + A.at * 0.12, 0, 0.26 - A.wk * 0.06);
  E.loft([V3(0.45, 0, 0.3), hd, V3(hd[0] + 0.18, 0, hd[2] - 0.05)], '#5a2a1e', { sub: 2, r: [0.18, 0.15, 0.08], pat: 'pebble', ps: 12 });
  E.plate(v3.add(hd, [0, 0, 0.03]), F0, 0.18, 0.15, 0.12, -Math.PI, Math.PI, 0, 90 * DEG3, 0.03, E.mat('#b8584a', { pat: 'rock', ps: 8 }), { rim: E.mat('#e0a070'), nu: 10, nv: 3 });
  for (const s of [-1, 1]) { glowEye(E, v3.add(hd, [0.06, s * 0.09, 0.04]), 0.025, '#ffb030'); E.spike(v3.add(hd, [-0.05, s * 0.12, 0.08]), v3.add(hd, [-0.2, s * 0.2, 0.2]), 0.04, '#e0a070', {}); }
  E.loft([V3(-0.5, 0, 0.3), V3(-0.8, Math.sin(A.t * 0.15) * 0.08, 0.2), V3(-1.0, Math.sin(A.t * 0.15) * 0.12, 0.12)], '#a8483a', { sub: 3, r: [0.14, 0.09, 0.04], pat: 'rock', ps: 9, ridges: { n: 4, d: 0.1, p: 4 } });
  for (const s of [-1, 1]) for (const [f, fr] of [[0.3, true], [-0.3, false]]) beastLeg(E, V3(f, s * 0.3, 0.26), s, fr, A, { col: '#4a2218', r: 0.09, claw: '#e0c080', sp: 0.9, pat: 'pebble', ps: 10 });
};
// ======================= NÚI BĂNG =======================
MOBM['2_0'] = (E, A) => { // Sói Tuyết: thân săn chắc, đầu nhọn tai dựng, đuôi bông
  const z = 0.42 + A.at * 0.12, bob = Math.abs(Math.sin(A.t * 0.42)) * 0.04 * A.mv;
  E.loft([V3(-0.4, 0, z + bob), V3(0, 0, z + 0.02 + bob), V3(0.32, 0, z + 0.06 + bob)], '#dfe8f0', { sub: 3, r: [0.15, 0.14, 0.17], w: 1.0, h: 1.15, sec: SEC.keel(10, 0.2, 0.6), pat: 'fur', ps: 8 });
  const hd = V3(0.5 + A.at * 0.12, 0, z + 0.1 - A.wk * 0.08 + bob);
  E.loft([V3(0.32, 0, z + 0.07 + bob), hd, V3(hd[0] + 0.2, 0, hd[2] - 0.04)], '#e8eef5', { sub: 2, r: [0.12, 0.11, 0.05], w: 1.0, h: 0.9, pat: 'fur', ps: 12 });
  E.dot(V3(hd[0] + 0.21, 0, hd[2] - 0.03), 0.025, '#141c26');
  for (const s of [-1, 1]) { E.ext('ear', SH.ear, 1, 0.2, v3.add(hd, [-0.05, s * 0.06, 0.07]), V3(-0.02, s * 0.02, 0.14), V3(0.06, 0, 0), V3(0, s * 0.02, 0), '#cfdbe6'); glowEye(E, v3.add(hd, [0.07, s * 0.06, 0.04]), 0.022, '#5ad8ff'); if (A.wk || A.at) E.spike(v3.add(hd, [0.15, s * 0.03, -0.05]), v3.add(hd, [0.16, s * 0.03, -0.12]), 0.012, '#ffffff', { out: false }); }
  const tw = Math.sin(A.t * 0.2) * 0.1; E.loft([V3(-0.38, 0, z + 0.06 + bob), V3(-0.62, tw, z + 0.14), V3(-0.82, tw * 1.6, z + 0.06)], '#cfdbe6', { sub: 3, r: [0.06, 0.1, 0.03], pat: 'fur', ps: 10, rough: 0.1 });
  for (const s of [-1, 1]) for (const [f, fr] of [[0.25, true], [-0.3, false]]) beastLeg(E, V3(f, s * 0.12, z - 0.05 + bob), s, fr, A, { col: '#cfdbe6', r: 0.06, claw: '#2a3a4a', sp: 1.6, paw: '#9fb2c6' });
  for (let k = 0; k < 4; k++) E.spike(V3(0.1 - k * 0.12, 0, z + 0.16 + bob), V3(0.02 - k * 0.12, 0, z + 0.28 + bob), 0.04, '#b9cadb', { sec: SEC.lens(6), flat: false });
};
MOBM['2_1'] = (E, A) => { // Tinh Linh Băng: lõi tinh thể lục giác + mảnh băng quay quanh + mặt phát sáng
  const ice = E.mat('#bfe6ff', { a: 0.85, e: [0.1, 0.25, 0.4], bump: 0.15 }), core = E.mat('#e8f8ff', { e: [0.35, 0.6, 0.85], out: false });
  const pul = 1 + Math.sin(A.t * 0.15) * 0.06 + A.wk * 0.2;
  E.shard(V3(0, 0, -0.35 * pul), V3(0, 0, 0.42 * pul), 0.17 * pul, ice, { twist: A.t * 0.02 });
  E.blob(V3(0.05, 0, 0.05), F0, 0.11, 0.11, 0.11, core, {});
  for (const s of [-1, 1]) glowEye(E, V3(0.14, s * 0.06, 0.12), 0.022, '#ffffff', [1, 1, 1]);
  for (let k = 0; k < 5; k++) { const a = A.t * (0.05 + A.wk * 0.1) + (k / 5) * TAU, r = 0.42 + Math.sin(A.t * 0.1 + k) * 0.05; const p = V3(Math.cos(a) * r, Math.sin(a) * r, Math.sin(a * 2 + k) * 0.12); E.shard(p, v3.add(p, V3(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.22)), 0.05, ice, {}); }
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + A.t * 0.03; E.loft([V3(Math.cos(a) * 0.08, Math.sin(a) * 0.08, -0.3), V3(Math.cos(a) * 0.16, Math.sin(a) * 0.16, -0.55), V3(Math.cos(a + 0.4) * 0.12, Math.sin(a + 0.4) * 0.12, -0.8)], E.mat('#dff6ff', { a: 0.5, e: [0.1, 0.2, 0.3] }), { sub: 3, r: [0.04, 0.025, 0.0], seg: 6 }); }
};
MOBM['2_2'] = (E, A, m) => { // Gấu Băng Con: tròn ủm, tai tròn, mõm; khi lăn → cuộn tròn quay
  const roll = m.st === 'roll'; const ang = roll ? -m.t * 0.45 : 0, C = V3(0, 0, 0.45);
  const R = (p) => (roll ? rotP(p, C, [0, 1, 0], ang) : p);
  E.blob(R(V3(-0.02, 0, 0.45)), F0, 0.5, 0.42, 0.42, '#f2ece0', { pat: 'fur', ps: 7 });
  if (roll) { for (let k = 0; k < 6; k++) { const a = ang + (k / 6) * TAU; E.spike(V3(Math.cos(a) * 0.44, 0, 0.45 + Math.sin(a) * 0.44), V3(Math.cos(a) * 0.58, 0, 0.45 + Math.sin(a) * 0.58), 0.08, '#cfe8f8', { flat: true, sec: SEC.hex() }); } return; }
  const hd = V3(0.42 + A.at * 0.1, 0, 0.66 - A.wk * 0.08);
  E.blob(hd, F0, 0.24, 0.26, 0.22, '#f6f0e4', { pat: 'fur', ps: 10 });
  E.blob(v3.add(hd, [0.18, 0, -0.06]), F0, 0.12, 0.11, 0.08, '#d8ccb8', { pat: 'fur', ps: 16 }); E.dot(v3.add(hd, [0.29, 0, -0.03]), 0.04, '#1a1410');
  for (const s of [-1, 1]) { E.blob(v3.add(hd, [-0.05, s * 0.18, 0.17]), F0, 0.07, 0.08, 0.08, '#e8e0d0', { pat: 'fur', ps: 14 }); E.dot(v3.add(hd, [0.13, s * 0.1, 0.06]), 0.028, '#1a1410'); }
  for (const s of [-1, 1]) for (const [f, fr] of [[0.25, true], [-0.25, false]]) beastLeg(E, V3(f, s * 0.24, 0.28), s, fr, A, { col: '#ece4d6', r: 0.12, claw: '#3a3428', sp: 1.0, paw: '#d8ccb8' });
  for (let k = 0; k < 3; k++) E.shard(V3(-0.2 + k * 0.15, (k - 1) * 0.12, 0.82), V3(-0.25 + k * 0.15, (k - 1) * 0.16, 1.02), 0.05, E.mat('#bfe6ff', { a: 0.85, e: [0.05, 0.15, 0.25] }), {});
};
MOBM['2_3'] = (E, A) => { // Quái Khe Nứt: khối đá-băng lùn, gai pha lê lưng, khe nứt phát sáng, tay ngắn
  const pul = 1 + A.wk * 0.12 * (0.5 + 0.5 * Math.sin(A.t * 0.8));
  E.blob(V3(0, 0, 0.42), F0, 0.5 * pul, 0.46 * pul, 0.42 * pul, E.mat('#4a6a8a', { pat: 'rock', ps: 4, e: [0.1, 0.3, 0.45], gc: [0.3, 0.8, 1.0] }), { rough: 0.12, glow: (t, a) => Math.pow(Math.max(0, Math.sin(a * 4 + t * 7)), 20) * (0.8 + A.wk), rings: 8, seg: 12 });
  for (let k = 0; k < 5; k++) { const a = -0.8 + (k / 4) * 1.6; E.shard(V3(-0.15 + Math.abs(a) * 0.1, Math.sin(a) * 0.3, 0.72), V3(-0.3, Math.sin(a) * 0.5, 1.15 - Math.abs(a) * 0.2), 0.08, E.mat('#bfe6ff', { a: 0.88, e: [0.1, 0.3, 0.5] }), {}); }
  for (const s of [-1, 1]) { glowEye(E, V3(0.4, s * 0.14, 0.56), 0.04, '#7fe8ff', [0.5, 0.9, 1.1]); const sh = V3(0.15, s * 0.42, 0.5), hand = V3(0.42 + A.at * 0.25, s * 0.5, 0.16 + A.wk * 0.2); E.loft([sh, v3.lerp(sh, hand, 0.5), hand], '#3e5a78', { sub: 2, r: [0.12, 0.1, 0.13], pat: 'rock', ps: 8 }); for (let k = 0; k < 3; k++) E.spike(hand, v3.add(hand, V3(0.14, s * (k - 1) * 0.06, -0.08)), 0.03, '#cfeeff', { out: false }); }
  for (const s of [-1, 1]) E.blob(V3(-0.05, s * 0.22, 0.08), F0, 0.16, 0.13, 0.1, '#3e5a78', { pat: 'rock', ps: 8, rings: 5, seg: 8 });
};
// ======================= NÚI LỬA =======================
MOBM['3_0'] = (E, A) => { // Bọ Dung Nham: bụng magma phồng nứt sáng (phồng to khi sắp nổ)
  const sw = 1 + A.wk * (0.25 + 0.1 * Math.sin(A.t * 1.2));
  E.blob(V3(-0.12, 0, 0.32), F0, 0.45 * sw, 0.38 * sw, 0.32 * sw, E.mat('#2a1e1a', { pat: 'rock', ps: 4, gc: [1.4, 0.45, 0.06], e: [0.2 + A.wk * 0.5, 0.05, 0] }), { glow: (t, a) => Math.pow(Math.max(0, Math.sin(a * 5 + t * 8)), 14) * (1 + A.wk * 1.5), rings: 8, seg: 12 });
  E.blob(V3(0.38, 0, 0.26), F0, 0.16, 0.18, 0.14, '#1a1210', { pat: 'chitin', ps: 10 });
  for (const s of [-1, 1]) { glowEye(E, V3(0.5, s * 0.08, 0.32), 0.03, '#ff8a2a'); E.spike(V3(0.5, s * 0.06, 0.22), V3(0.64, s * 0.02, 0.2), 0.03, '#3a2a20', { sec: SEC.claw(), up: [0, 0, 1] }); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) bugLeg(E, V3(0.15 - i * 0.18, s * 0.26, 0.22), s, i, 3, A, { col: '#120a08', reach: 0.62, r: 0.04, kh: 0.34 });
};
MOBM['3_1'] = (E, A) => { // Dơi Lửa: thân nhỏ, tai to, cánh màng viền lửa vỗ
  E.blob(V3(0, 0, 0), F0, 0.16, 0.14, 0.18, '#3a1a1a', { pat: 'fur', ps: 12 });
  const hd = V3(0.13, 0, 0.12); E.blob(hd, F0, 0.1, 0.11, 0.1, '#4a2a2a', { pat: 'fur', ps: 16 });
  for (const s of [-1, 1]) { E.ext('ear', SH.ear, 1, 0.2, v3.add(hd, [0, s * 0.05, 0.06]), V3(0, s * 0.03, 0.16), V3(0.06, 0, 0), V3(0, s * 0.015, 0), '#5a2a2a'); glowEye(E, v3.add(hd, [0.08, s * 0.04, 0.02]), 0.02, '#ffd27a', [1.2, 0.6, 0.1]); }
  E.spike(v3.add(hd, [0.07, 0.02, -0.05]), v3.add(hd, [0.08, 0.02, -0.1]), 0.012, '#fff', { out: false }); E.spike(v3.add(hd, [0.07, -0.02, -0.05]), v3.add(hd, [0.08, -0.02, -0.1]), 0.012, '#fff', { out: false });
  const fl = Math.sin(A.t * 0.9) * 0.6;
  wingPair(E, V3(0.0, 0, 0.06), 0.7, fl, '#4a1a14', { bone: '#2a0e0a', e: [0.3, 0.08, 0.0], pat: 'hide', ps: 4 });
};
MOBM['3_2'] = (E, A) => { // Quỷ Đá Nhỏ: thân đá lùn, vai to, nắm đấm đá, sừng
  const punch = A.at * 0.35 - A.wk * 0.15;
  E.blob(V3(0, 0, 0.5), F0, 0.34, 0.38, 0.42, E.mat('#5a4a44', { pat: 'rock', ps: 4 }), { rough: 0.1 });
  const hd = V3(0.18, 0, 0.92); E.blob(hd, F0, 0.18, 0.2, 0.17, '#4a3e3a', { pat: 'rock', ps: 8, rough: 0.08 });
  for (const s of [-1, 1]) { glowEye(E, v3.add(hd, [0.14, s * 0.08, 0.02]), 0.03, '#ff6a1a'); E.spike(v3.add(hd, [-0.02, s * 0.12, 0.1]), v3.add(hd, [-0.12, s * 0.26, 0.32]), 0.05, '#2a2220', { bend: [0, s * 0.03, 0.04] }); }
  for (const s of [-1, 1]) { const sh = V3(0.05, s * 0.36, 0.74); E.blob(sh, F0, 0.18, 0.16, 0.16, '#4a3e3a', { pat: 'rock', ps: 8 }); const fist = V3(0.38 + punch * (s > 0 ? 1 : 0.4), s * 0.42, 0.34 + A.wk * 0.3), el = V3(0.12, s * 0.5, 0.5); E.loft([sh, el, fist], '#5a4a44', { sub: 3, r: [0.11, 0.09, 0.1], pat: 'rock', ps: 8 }); E.blob(fist, F0, 0.15, 0.14, 0.14, E.mat('#3a302c', { pat: 'rock', ps: 8, gc: [1, 0.35, 0.05] }), { glow: () => 0.3 + A.at, rough: 0.1 }); }
  for (const s of [-1, 1]) { const ph = A.t * 0.45 + (s > 0 ? Math.PI : 0); E.loft([V3(0, s * 0.18, 0.3), V3(Math.sin(ph) * 0.12 * A.mv, s * 0.2, 0.05)], '#4a3e3a', { sub: 0, r: [0.12, 0.13], pat: 'rock', ps: 8 }); }
};
MOBM['3_3'] = (E, A) => { // Quái Miệng Núi Lửa: thú bốn chân, lưng có miệng núi lửa rực, hàm dung nham
  const z = 0.5;
  E.loft([V3(-0.5, 0, z), V3(0, 0, z + 0.06), V3(0.42, 0, z + 0.02)], '#5a2a1e', { sub: 3, r: [0.25, 0.3, 0.26], w: 1.1, h: 0.95, sec: SEC.keel(12, 0.2, 0.7), pat: 'rock', ps: 5 });
  const cr = V3(-0.05, 0, z + 0.3); E.loft([v3.add(cr, [0, 0, -0.08]), v3.add(cr, [0, 0, 0.14])], '#3a1a12', { sub: 0, r: [0.24, 0.16], seg: 12, cap1: false, dome: false, pat: 'rock', ps: 8 }); E.blob(v3.add(cr, [0, 0, 0.12]), F0, 0.14, 0.14, 0.03, '#ffb347', { e: [1.2, 0.5, 0.08], out: false, pat: 'none' });
  const hd = V3(0.62 + A.at * 0.15, 0, z + 0.02 - A.wk * 0.06), jw = 0.05 + A.wk * 0.2 + A.at * 0.1;
  E.loft([V3(0.4, 0, z + 0.05), hd, V3(hd[0] + 0.26, 0, hd[2])], '#6a2a1a', { sub: 2, r: [0.2, 0.17, 0.11], w: 1.1, h: 0.8, pat: 'rock', ps: 8 });
  E.loft([V3(hd[0] - 0.05, 0, hd[2] - 0.1), V3(hd[0] + 0.24, 0, hd[2] - 0.12 - jw)], '#4a1a10', { sub: 0, r: [0.13, 0.08], w: 1.1, h: 0.5 });
  E.blob(V3(hd[0] + 0.1, 0, hd[2] - 0.08 - jw * 0.5), F0, 0.14, 0.09, 0.03 + jw * 0.3, '#ff8a2e', { e: [1.2, 0.45, 0.06], out: false, pat: 'none' });
  for (const s of [-1, 1]) { glowEye(E, v3.add(hd, [0.12, s * 0.1, 0.08]), 0.03, '#ffd27a', [1.2, 0.7, 0.1]); E.spike(v3.add(hd, [-0.08, s * 0.12, 0.1]), v3.add(hd, [-0.24, s * 0.2, 0.3]), 0.05, '#1a0c08', {}); }
  for (const s of [-1, 1]) for (const [f, fr] of [[0.3, true], [-0.32, false]]) beastLeg(E, V3(f, s * 0.22, z - 0.05), s, fr, A, { col: '#4a2218', r: 0.09, claw: '#ffb347', sp: 1.4, pat: 'rock', ps: 9 });
};
// ======================= ĐẠI DƯƠNG =======================
MOBM['4_0'] = (E, A) => { // Sứa Điện: chuông trong mờ phát quang, xúc tu lượn, chấm điện
  const pul = 1 + Math.sin(A.t * 0.12) * 0.08 + A.wk * 0.12;
  E.plate(V3(0, 0, 0), F0, 0.4 * pul, 0.4 * pul, 0.3 / pul, -Math.PI, Math.PI, -5 * DEG3, 90 * DEG3, 0.03, E.mat('#b8a0ff', { a: 0.62, e: [0.25, 0.2, 0.55], pat: 'hide', ps: 4 }), { rim: E.mat('#e8dcff', { a: 0.8, e: [0.4, 0.35, 0.8] }), nu: 16, nv: 5 });
  E.blob(V3(0, 0, 0.08), F0, 0.16, 0.16, 0.12, '#f0e8ff', { e: [0.6 + A.wk, 0.55 + A.wk, 1.0], out: false, pat: 'none' });
  for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; const pts = []; for (let i = 0; i <= 4; i++) pts.push(V3(Math.cos(a) * (0.25 + i * 0.02) + Math.sin(A.t * 0.1 + i + k) * 0.05 * i, Math.sin(a) * (0.25 + i * 0.02), -0.02 - i * 0.16)); E.loft(pts, E.mat('#d8c8ff', { a: 0.6, e: [0.2, 0.15, 0.4] }), { sub: 2, r: [0.025, 0.02, 0.015, 0.01, 0.0], seg: 5 }); }
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + A.t * 0.05; E.dot(V3(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.06), 0.03, '#ffe24a', { e: [1, 0.9, 0.2] }); }
};
MOBM['4_1'] = (E, A) => { // Cá Mập Đèn Lồng: thân cá mập, vây lưng/ngực, đuôi, cần đèn, răng
  const z = 0.45, sw = Math.sin(A.t * 0.3) * 0.12 * (0.5 + A.mv);
  E.loft([V3(-0.75, sw * 1.5, z), V3(-0.3, sw * 0.5, z + 0.02), V3(0.2, 0, z + 0.04), V3(0.55 + A.at * 0.1, 0, z)], '#2a4a5a', { sub: 3, r: [0.08, 0.2, 0.24, 0.12], w: 1.0, h: 1.15, sec: SEC.keel(12, 0.3, 0.7), pat: 'hide', ps: 7, patSel: (t, s0, u) => (u < -0.3 ? 'belly' : 'hide') });
  E.ext('fin', SH.fin, 1, 0.18, V3(0.05, 0, z + 0.22), V3(-0.4, 0, 0), V3(0, 0, 0.3), V3(0, 0.02, 0), '#1e3a48'); for (const s of [-1, 1]) E.ext('pec', SH.fin, 1, 0.18, V3(0.15, s * 0.18, z - 0.1), V3(-0.3, s * 0.15, -0.05), V3(0, s * 0.2, -0.1), V3(0, 0, 0.015), '#1e3a48');
  E.ext('tail', SH.fin, 1, 0.18, V3(-0.72, sw * 1.5, z), V3(-0.3, sw, 0), V3(0, 0, 0.35), V3(0, 0.02, 0), '#1e3a48'); E.ext('tail2', SH.fin, 1, 0.18, V3(-0.72, sw * 1.5, z), V3(-0.25, sw, 0), V3(0, 0, -0.25), V3(0, 0.02, 0), '#1e3a48');
  const lp = [V3(0.35, 0, z + 0.2), V3(0.6, 0, z + 0.45), V3(0.78 + A.at * 0.1, 0, z + 0.38)]; E.loft(lp, '#1e3a48', { sub: 3, r: 0.02, seg: 5 }); E.blob(lp[2], F0, 0.07, 0.07, 0.07, '#e8fff6', { e: [0.4, 1.2, 1.0], out: false, pat: 'none' });
  for (let k = 0; k < 5; k++) E.spike(V3(0.5 - k * 0.04, (k - 2) * 0.05, z - 0.06), V3(0.52 - k * 0.04, (k - 2) * 0.05, z - 0.16 - A.wk * 0.05), 0.015, '#f6f8ff', { out: false });
  for (const s of [-1, 1]) glowEye(E, V3(0.42, s * 0.12, z + 0.08), 0.03, '#7affe0', [0.3, 1, 0.8]);
};
MOBM['4_2'] = (E, A) => { // Cua Khổng Lồ: mai rộng gai, 2 càng lớn làm khiên, mắt cuống
  E.plate(V3(0, 0, 0.3), F0, 0.48, 0.62, 0.3, -Math.PI, Math.PI, -20 * DEG3, 90 * DEG3, 0.06, E.mat('#c0503a', { pat: 'pebble', ps: 5 }), { rim: E.mat('#7a2a1a'), nu: 18, nv: 5, lump: (u, v) => 0.06 * Math.pow(Math.abs(Math.sin(u * 3)), 4) });
  E.blob(V3(0, 0, 0.22), F0, 0.42, 0.52, 0.14, '#e8c8a0', { pat: 'belly', ps: 8 });
  for (let k = 0; k < 6; k++) { const a = -2.2 + (k / 5) * 4.4; E.spike(V3(Math.cos(a) * 0.44, Math.sin(a) * 0.58, 0.4), V3(Math.cos(a) * 0.56, Math.sin(a) * 0.72, 0.5), 0.04, '#e87a5a', {}); }
  for (const s of [-1, 1]) { const st = V3(0.36, s * 0.14, 0.42); E.loft([st, v3.add(st, [0.04, 0, 0.16])], '#7a2a1a', { sub: 0, r: 0.025, seg: 5 }); E.blob(v3.add(st, [0.04, 0, 0.18]), F0, 0.045, 0.045, 0.045, '#1a1410', { out: false }); }
  for (const s of [-1, 1]) { const op = 0.2 + A.wk * 0.4, sh = V3(0.35, s * 0.4, 0.28), cl = V3(0.75 + A.at * 0.15, s * 0.5, 0.32); E.loft([sh, V3(0.55, s * 0.6, 0.35), cl], '#a8402a', { sub: 3, r: [0.07, 0.09, 0.12], pat: 'pebble', ps: 9 }); E.blob(cl, F0, 0.22, 0.14, 0.14, E.mat('#d86a4a', { pat: 'pebble', ps: 8 }), {}); E.loft([v3.add(cl, [0.15, 0, 0.03]), v3.add(cl, [0.38, s * op * 0.1, 0.08])], '#e8a070', { sub: 0, r: [0.07, 0.0], sec: SEC.claw(), up: [0, 0, 1], flat: true }); E.loft([v3.add(cl, [0.15, 0, -0.03]), v3.add(cl, [0.34, -s * op * 0.08, -0.08])], '#d88a60', { sub: 0, r: [0.05, 0.0], sec: SEC.claw(), up: [0, 0, 1], flat: true }); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) bugLeg(E, V3(0.05 - i * 0.18, s * 0.45, 0.24), s, i, 3, A, { col: '#a8402a', reach: 0.95, r: 0.05, kh: 0.42, sp: 1.1 });
};
MOBM['4_3'] = (E, A) => { // Quái Vực Thẳm: cá dữ thân dài đen, răng phát sáng, vây trong suốt
  const z = 0.45, sw = Math.sin(A.t * 0.35) * 0.15;
  E.loft([V3(-0.95, sw * 2, z - 0.05), V3(-0.45, sw, z), V3(0.05, 0, z + 0.03), V3(0.45 + A.at * 0.15, 0, z)], '#0e161c', { sub: 3, r: [0.04, 0.15, 0.2, 0.16], w: 0.95, h: 1.1, sec: SEC.keel(12, 0.25, 0.7), pat: 'hide', ps: 7 });
  const hd = V3(0.45 + A.at * 0.15, 0, z), jw = 0.04 + A.wk * 0.15 + A.at * 0.08;
  E.loft([v3.add(hd, [-0.1, 0, -0.08]), v3.add(hd, [0.28, 0, -0.1 - jw])], '#141e26', { sub: 0, r: [0.12, 0.06], w: 1.1, h: 0.5 });
  for (let k = 0; k < 6; k++) { const s = k % 2 ? 1 : -1; E.spike(v3.add(hd, [0.25 - (k >> 1) * 0.08, s * 0.06, -0.04]), v3.add(hd, [0.27 - (k >> 1) * 0.08, s * 0.06, -0.18]), 0.016, '#bffff0', { out: false, e: [0.3, 0.9, 0.8] }); }
  for (const s of [-1, 1]) glowEye(E, v3.add(hd, [0.1, s * 0.1, 0.08]), 0.035, '#ff3a5a', [1.2, 0.2, 0.3]);
  E.surf(5, 3, (t, u) => V3(-0.6 + t * 0.9, sw * (1 - t), z + 0.15 + u * (0.25 + 0.05 * Math.sin(t * 9 + A.t * 0.2))), E.mat('#1f5a6a', { a: 0.55, e: [0.05, 0.2, 0.2] }), {});
  for (let k = 0; k < 5; k++) E.dot(V3(-0.6 + k * 0.22, 0.17, z - 0.05), 0.02, '#5affd8', { e: [0.3, 1, 0.9] });
};

// ---------------- vẽ ----------------
const _drawMob2D = drawMob;
drawMob = function (m) {
  const d = m.def, fn = MOBM[d.kind];
  if (!GL.ok || GL.flat || !fn) return _drawMob2D(m);
  try { drawMob3D(m, fn); } catch (e) { console.error(e); MOBM[d.kind] = null; _drawMob2D(m); }
};
function drawMob3D(m, fn) {
  const d = m.def, z = m.z || 0;
  { const [cx, cy] = W2S(m.x, m.y, z); if (cx < -120 || cx > VW + 120 || cy < -160 || cy > VH + 120) return; }
  const winding = m.st === 'wind' || m.st === 'crouch' || m.st === 'back';
  const atk = m.st === 'hit' || m.st === 'leap' || m.st === 'dash' || m.st === 'dart' || m.st === 'roll' || (m.st === 'rec' && m.tt > 24);
  m._wk = lerp(m._wk || 0, winding ? 1 : 0, 0.25); m._at = lerp(m._at || 0, atk ? 1 : 0, 0.35);
  const mv = m._px != null ? clamp(dist(m._px, m._py, m.x, m.y) * 25, 0, 1) : 0; m._px = m.x; m._py = m.y; m._mv = lerp(m._mv || 0, mv, 0.2);
  const A = { t: m.t, wk: m._wk, at: m._at, mv: Math.max(m._mv, d.fly ? 0 : 0.15) };
  drawShadow(m.x, m.y, m.r * (1.15 - Math.min(0.4, z * 0.12)), 0.34);
  MOB_B.reset(); LOFT_SEED = 7;
  const E = makeSculptor(MOB_B, () => 0);
  const prev = GL_SMOOTH; GL_SMOOTH = 0;
  try { fn(E, A, m); } finally { GL_SMOOTH = prev; }
  const sc = m.r * 1.9 * (d.fly ? 1.15 : 1) * (1 + (winding ? 0.04 * Math.sin(m.t * 0.8) : 0)), fr = frameOf(m.face, d.fly ? -A.at * 0.4 : -A.at * 0.12 + A.wk * 0.06);
  const hover = d.fly ? Math.sin(m.t * 0.08) * 0.08 : 0;
  xformBuilder(MOB_B, [m.x, m.y, z + hover], v3.mul(fr.F, sc), v3.mul(fr.S, sc), v3.mul(fr.U, sc));
  let alpha = 1; if (d.stealth && !m.reveal && m.st === 'move' && dist(m.x, m.y, P.x, P.y) > 4) alpha = 0.18;
  const fl = m.flash ? 0.55 : 0, el = m.elite ? 0.12 + 0.06 * Math.sin(W.time * 0.1) : 0;
  glRender(MOB_B, { alpha, bias: 0.002, inf: Math.max(0.014, 1.6 / cam.S), tintAdd: [fl + el, fl + el * 0.8, fl * 0.9], tint: [1, 1, 1], punch: 0.18, gloss: 0.25, pulse: 0.6, rim2: MOB_RIM[GFX.T ? GFX.T.id : 'forest'] });
  const [sx, sy] = W2S(m.x, m.y, z), u = cam.S;
  if (m.elite) { const [ex, ey] = W2S(m.x, m.y); ctx.strokeStyle = '#ffd34a'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.ellipse(ex, ey, m.r * u * 1.25, m.r * u * K * 1.25, W.time * 0.02, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  if (m.armor > 0 && d.shell) text('◆', sx, sy - m.r * u * 1.8, { size: 12, color: '#bfe6ff', align: 'center' });
  if (winding) text('!', sx, sy - m.r * u * 2.2 - 12, { size: 20, color: '#ffe08a', align: 'center', bold: true, stroke: '#000' });
  if (m.hp < m.maxHp) { const by = sy - m.r * u * 2.1 - 4; ctx.fillStyle = '#000a'; roundRect(sx - 18, by, 36, 5, 2); ctx.fill(); ctx.fillStyle = m.elite ? '#ffd34a' : '#ff6b6b'; roundRect(sx - 18, by, (36 * Math.max(0, m.hp)) / m.maxHp, 5, 2); ctx.fill(); }
}
