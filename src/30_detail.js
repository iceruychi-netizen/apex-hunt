// =====================================================================
//  CHI TIẾT THÊM CHO QUÁI NHỎ — bọc hàm dựng gốc, vẽ thêm gai, vảy, bờm,
//  lưỡi, sừng, vây, đốm phát sáng... (khung cục bộ: F=+x, S=+y, U=+z, đất z=0)
// =====================================================================
const MOB_BASE = Object.assign({}, MOBM);
function mobAdd(key, fn) { const base = MOB_BASE[key]; if (!base) return; MOBM[key] = (E, A) => { base(E, A); try { fn(E, A); } catch (e) { console.error(e); } }; }
// Thằn Lằn Nhảy: hàng gai lưng đỏ, gai cằm, lưỡi phóng khi vồ
mobAdd('0_1', (E, A) => {
  const z = 0.28 + A.at * 0.25;
  for (let k = 0; k < 7; k++) { const x = 0.32 - k * 0.12; E.spike(V3(x, 0, z + 0.14), V3(x - 0.07, 0, z + 0.27 - k * 0.012), 0.026, '#c8502a', { out: false }); }
  for (const s of [-1, 1]) E.spike(V3(0.66, s * 0.08, z + 0.04), V3(0.6, s * 0.15, z - 0.05), 0.02, '#e8dcc0', { out: false });
  if (A.at > 0.15) { const hd = V3(0.86 + A.at * 0.1, 0, z + 0.04); E.loft([hd, v3.add(hd, [0.28, 0, -0.03])], '#e0405a', { sub: 0, r: [0.016, 0.008], seg: 4 }); }
});
// Cây Ăn Thịt: gai dọc thân, tua cuốn xoắn, nụ hoa quanh gốc
mobAdd('0_2', (E, A) => {
  const sw = Math.sin(A.t * 0.06) * 0.08 + A.at * 0.25, top = V3(0.12 + sw, 0, 0.95 - A.wk * 0.15), mid = V3(0.05, 0, 0.45);
  const stem = (t) => (t < 0.5 ? v3.lerp(V3(0, 0, 0), mid, t * 2) : v3.lerp(mid, top, (t - 0.5) * 2));
  for (let k = 1; k < 8; k++) { const p = stem(k / 8), a = k * 2.4, d = v3.norm(V3(Math.cos(a), Math.sin(a), 0.35)); E.spike(v3.madd(p, d, 0.07), v3.madd(p, d, 0.16), 0.014, '#c8e08a', { out: false }); }
  for (let k = 0; k < 2; k++) { const a = k * Math.PI + 0.6, base = stem(0.3 + k * 0.25), pts = []; for (let i = 0; i <= 7; i++) { const u = i / 7, r = 0.05 + u * 0.13; pts.push(v3.add(base, V3(Math.cos(a + u * 5.5) * r, Math.sin(a + u * 5.5) * r, u * 0.14))); } E.loft(pts, '#4a8a2c', { sub: 2, r: [0.018, 0.006], seg: 4 }); }
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + 0.5, p = V3(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.12); E.loft([V3(Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.02), p], '#3e7a2c', { sub: 0, r: [0.015, 0.012], seg: 4 }); E.blob(p, F0, 0.05, 0.05, 0.07, '#c04a9a', { pat: 'hide', ps: 10, e: [0.12, 0.02, 0.08] }); }
});
// Ong Độc: râu, lông tơ ngực
mobAdd('0_3', (E, A) => {
  for (const s of [-1, 1]) E.loft([V3(0.33, s * 0.04, 0.09), V3(0.43, s * 0.08, 0.21), V3(0.51, s * 0.15, 0.24)], '#1a1008', { sub: 2, r: [0.012, 0.007], seg: 4 });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; E.spike(V3(0.05 + Math.cos(a) * 0.05, Math.sin(a) * 0.14, 0.12), V3(0.04 + Math.cos(a) * 0.08, Math.sin(a) * 0.19, 0.17), 0.012, '#e0b040', { out: false }); }
});
// Rắn Đuôi Chuông: đốm hình thoi dọc lưng, gờ mày, lưỡi chẻ thè ra
mobAdd('1_1', (E, A) => {
  const pts = []; for (let k = 0; k <= 9; k++) { const t = k / 9; pts.push(V3(0.35 - t * 1.4, Math.sin(t * 6 - A.t * 0.35) * 0.22 * (0.4 + t), 0.08 + (k < 2 ? (2 - k) * (0.18 + A.wk * 0.15) : 0))); }
  for (let k = 2; k < 9; k++) E.blob(v3.add(pts[k], [0, 0, 0.088]), F0, 0.055, 0.04, 0.012, '#4a2a12', { out: false, pat: 'none', rings: 3, seg: 6 });
  const h = pts[0], hd = V3(h[0] + 0.16 + A.at * 0.3, h[1], h[2] + 0.05);
  if (Math.sin(A.t * 0.2) > 0.55 || A.at > 0) { const tg = v3.add(hd, [0.14, 0, -0.02]), tp = v3.add(tg, [0.12, 0, 0]); E.loft([tg, tp], '#d8304a', { sub: 0, r: [0.01, 0.006], seg: 4 }); for (const s of [-1, 1]) E.loft([tp, v3.add(tp, [0.05, s * 0.025, 0])], '#d8304a', { sub: 0, r: [0.006, 0.003], seg: 3 }); }
  for (const s of [-1, 1]) E.spike(v3.add(hd, [-0.05, s * 0.07, 0.07]), v3.add(hd, [-0.12, s * 0.09, 0.12]), 0.02, '#8a6a3a', { out: false });
});
// Quái Vỏ Cứng: gai trên các vành giáp, sừng mũi
mobAdd('1_3', (E, A) => {
  for (let k = 0; k < 5; k++) { const x = 0.38 - k * 0.2; E.spike(V3(x, 0, 0.72), V3(x - 0.05, 0, 0.86), 0.035, '#f0c08a', { out: false }); for (const s of [-1, 1]) E.spike(V3(x, s * 0.34, 0.6), V3(x - 0.04, s * 0.46, 0.7), 0.03, '#e0a070', { out: false }); }
  const hd = V3(0.62 + A.at * 0.12, 0, 0.26 - A.wk * 0.06); E.spike(v3.add(hd, [0.14, 0, 0.06]), v3.add(hd, [0.25, 0, 0.21]), 0.04, '#f0d0a0', {});
});
// Sói Tuyết: bờm lông quanh cổ, tinh thể băng trên lưng, nhũ băng dưới bụng
mobAdd('2_0', (E, A) => {
  const z = 0.42 + A.at * 0.12, bob = Math.abs(Math.sin(A.t * 0.42)) * 0.04 * A.mv;
  for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI - Math.PI * 0.05; const base = V3(0.28, Math.cos(a) * 0.15, z + 0.06 + bob + Math.sin(a) * 0.14); furTuft(E, base, V3(-0.6, Math.cos(a) * 0.6, Math.sin(a) * 0.6 + 0.25), 0.17, 0.05, k % 2 ? '#f2f6fa' : '#c8d6e4', { n: 3, spread: 0.6, rot: k }); }
  const ice = E.mat('#bfe6ff', { a: 0.88, e: [0.08, 0.22, 0.4] });
  for (let k = 0; k < 3; k++) E.shard(V3(-0.05 - k * 0.13, k % 2 ? 0.04 : -0.04, z + 0.15 + bob), V3(-0.08 - k * 0.13, k % 2 ? 0.07 : -0.07, z + 0.36 + bob - k * 0.03), 0.035, ice, {});
  for (let k = 0; k < 4; k++) E.spike(V3(0.15 - k * 0.15, 0, z - 0.12 + bob), V3(0.15 - k * 0.15, 0, z - 0.24 + bob + (k % 2) * 0.04), 0.022, '#dff6ff', { out: false });
});
// Dơi Lửa: bụng rực than hồng, đuôi lửa
mobAdd('3_1', (E, A) => {
  E.blob(V3(-0.02, 0, -0.05), F0, 0.1, 0.09, 0.1, '#ff8a2e', { e: [0.9, 0.35, 0.05], out: false, pat: 'none' });
  const fl = Math.sin(A.t * 0.5) * 0.05;
  E.loft([V3(-0.14, 0, -0.02), V3(-0.32, fl, 0.03), V3(-0.46, fl * 2, 0.12)], E.mat('#ff9a3a', { e: [1.0, 0.45, 0.06], a: 0.85, out: false }), { sub: 2, r: [0.06, 0.035, 0.005], seg: 6 });
});
// Quái Miệng Núi Lửa: sừng mũi, gai lưng, vệt dung nham phát sáng hai bên sườn
mobAdd('3_3', (E, A) => {
  const z = 0.5, hd = V3(0.62 + A.at * 0.15, 0, z + 0.02 - A.wk * 0.06);
  E.spike(v3.add(hd, [0.2, 0, 0.1]), v3.add(hd, [0.34, 0, 0.36]), 0.07, '#2a1410', { pat: 'rock', ps: 10 });
  E.spike(v3.add(hd, [0.06, 0, 0.16]), v3.add(hd, [0.12, 0, 0.3]), 0.045, '#2a1410', {});
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) E.dot(V3(0.3 - k * 0.17, s * 0.31, z + 0.05 + Math.sin(k * 1.7) * 0.06), 0.024, '#ffb347', { e: [1.2, 0.5, 0.06] });
  for (let k = 0; k < 4; k++) E.spike(V3(0.24 - k * 0.17, 0, z + 0.28), V3(0.19 - k * 0.17, 0, z + 0.44), 0.05, '#1a0c08', {});
});
// Quái Vực Thẳm: vây ngực trong suốt, gai lưng phát quang
mobAdd('4_3', (E, A) => {
  const z = 0.45;
  for (const s of [-1, 1]) E.surf(3, 3, (t, u) => V3(0.15 - t * 0.25, s * (0.16 + t * 0.22), z - 0.06 - u * 0.05 + Math.sin(A.t * 0.3 + t * 3) * 0.03), E.mat('#1f5a6a', { a: 0.6, e: [0.04, 0.18, 0.2] }), {});
  for (let k = 0; k < 5; k++) E.spike(V3(0.25 - k * 0.15, 0, z + 0.18), V3(0.2 - k * 0.15, 0, z + 0.34 - k * 0.02), 0.02, '#0e2a34', { e: [0.05, 0.25, 0.22] });
});
