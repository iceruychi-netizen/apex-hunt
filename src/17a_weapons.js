// =====================================================================
//  VŨ KHÍ CHIẾN LỢI PHẨM — rèn từ xác boss của map cùng hệ, nặng và tối
//   Mộc  (Thảo Mộc Long + Mộc Giáp Hầu): gỗ hoá thạch vân vỏ cây, gai chuỳ đuôi,
//         sừng hoa tím ở chắn tay, dây leo quấn chuôi, rêu
//   Thổ  (Huyền Thiết Giác Long + Sa Địa Trùng): phiến bazan đen nứt sáng cam,
//         chắn tay = cặp càng hàm rết, chuôi đốt kitin, mũi khoan xoắn
//   Băng (Vĩnh Hàn Băng Dực Long + Băng Nha Lang Vương): lõi băng xanh thẫm, nanh sói,
//         bờm lông trắng quanh chuôi, lông vũ treo ở chuôi
//   Hỏa  (Viêm Ngục Ma Long + Dung Nham Cự Quy): vảy rồng đen, khe dung nham, răng cưa,
//         chắn tay hàm rồng có sừng, vây lưng nung đỏ
//   Thủy (Thâm Hải Cự Quái + Lôi Điện Hải Xà): nanh cá lồng đèn khổng lồ, hàng răng,
//         chuôi da lươn, cần mồi phát sáng, cục phát điện
//  Toạ độ riêng: X dọc lưỡi (gốc = tâm chuôi), Y bề ngang, Z bề dày.
// =====================================================================
const WPAL = {
  base0: { blade: '#5c6268', grip: '#3a2416', guard: '#4a423a', wood: '#4a3020' },
  base1: { blade: '#727a80', grip: '#3e2618', guard: '#8a6a3a', gem: '#a02a2a', wood: '#4e3220' },
  moc: { blade: '#4a3a24', edge: '#d9c9a0', grip: '#2e3a16', guard: '#3a2e1c', gem: '#ff6ad0', core: '#c2309a', horn: '#9e3a7a', moss: '#3e6a22', wood: '#3a2c1a' },
  tho: { blade: '#2e2a28', edge: '#5a5048', grip: '#6a5432', guard: '#b89050', gem: '#ff9a3a', core: '#ff7a1a', chit: '#a88444', wood: '#3a3028' },
  bang: { blade: '#7aa8cc', edge: '#e8f6ff', grip: '#24384a', guard: '#e6edf3', gem: '#8fe8ff', core: '#7ae0ff', fur: '#eef3f7', wood: '#2a3a4a' },
  hoa: { blade: '#221614', edge: '#3a2420', grip: '#3a120c', guard: '#2a1a16', gem: '#ff5a1a', core: '#ff6a1a', teeth: '#e8dcc4', fin: '#5a1e10', wood: '#2a1a14' },
  thuy: { blade: '#d6d2c0', edge: '#1a2a34', grip: '#163a48', guard: '#1d5a70', gem: '#5affe0', core: '#4ad8ff', elec: '#e8ff5a', fin: '#1f6e78', wood: '#18303c' },
};
const WCACHE2 = {};
function weaponMesh(kind, node) {
  if (typeof node === 'number') node = node ? HE_KEYS[node - 1] + '1' : 'g1';
  const key = kind + ':' + node; if (WCACHE2[key]) return WCACHE2[key];
  const { he, lv } = parseNode(node);
  const P_ = he ? WPAL[he] : lv ? WPAL.base1 : WPAL.base0;
  const L = he ? lv : 0, sc = he ? 1 + 0.06 * lv : 1 + 0.03 * lv;
  const X = [1, 0, 0], Yv = [0, 1, 0], Z = [0, 0, 1];
  const st = he || (lv ? 'base1' : 'base0');
  const emis = (c, k) => (c ? hex3(c).map((v) => v * k) : null);
  const glowK = [0.25, 0.25, 0.5, 0.9][L] || 0.25;
  const M = (E, c, o = {}) => E.mat(c, o);
  // ---------- chuôi ----------
  const grip = (E, x0, x1, r) => {
    if (st === 'tho') { E.loft([[x0, 0, 0], [x1, 0, 0]], M(E, P_.chit, { pat: 'chitin', ps: 9 }), { sub: 0, r, seg: 10, up: Z, sec: SEC.sup(10, 2.6) }); return; }
    if (st === 'thuy') { E.loft([[x0, 0, 0], [x1, 0, 0]], M(E, P_.grip, { pat: 'hide', ps: 10 }), { sub: 0, r, seg: 10, up: Z }); return; }
    if (st === 'bang') { E.loft([[x0, 0, 0], [x1, 0, 0]], M(E, P_.grip, { pat: 'leather', ps: 12 }), { sub: 0, r, seg: 10, up: Z, ridges: { n: 2, d: 0.22, tw: (x1 - x0) * 24, p: 3, dark: 0.5 } }); return; }
    E.loft([[x0, 0, 0], [x1, 0, 0]], M(E, P_.grip, { pat: 'leather', ps: 12 }), { sub: 0, r, seg: 10, up: Z, ridges: { n: 2, d: 0.24, tw: (x1 - x0) * 28, p: 3, dark: 0.55 } });
    if (st === 'moc') { const hel = []; for (let k = 0; k <= 18; k++) { const t = k / 18, a = k * 1.3; hel.push([x0 + (x1 - x0) * t, Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15]); } E.loft(hel, M(E, '#2a4a16'), { sub: 0, r: r * 0.28, seg: 5 }); }
  };
  const pommel = (E, x) => {
    if (st === 'thuy') { const stalk = [[x, 0, 0], [x - 0.06, 0, 0.05], [x - 0.12, 0, 0.02]]; E.loft(stalk, M(E, P_.grip), { sub: 3, r: [0.018, 0.012, 0.01], seg: 6 }); E.blob([x - 0.14, 0, 0.0], frameOf(0), 0.045, 0.045, 0.05, '#e8fff6', { e: emis(P_.gem, 0.9), out: false, rough: 0.05, pat: 'none' }); return; }
    if (st === 'moc') { E.blob([x - 0.03, 0, 0], frameOf(0), 0.05, 0.05, 0.05, P_.horn, { e: emis(P_.core, 0.3), rough: 0.15, pat: 'none' }); E.dot([x - 0.07, 0, 0], 0.03, P_.gem, { e: emis(P_.gem, 0.6) }); return; }
    E.loft([[x - 0.06, 0, 0], [x - 0.02, 0, 0], [x + 0.01, 0, 0]], M(E, P_.guard, { bump: 0.15, pat: st === 'tho' ? 'rock' : 'hammered', ps: 14, gc: P_.core ? emis(P_.core, 0.6) : null }), { sub: 0, r: [0.035, 0.065, 0.04], sec: SEC.oct(), flat: true, up: Z });
    if (P_.gem) E.dot([x - 0.065, 0, 0], 0.033, P_.gem, { e: emis(P_.gem, 0.5) });
    if (st === 'bang') for (const s of [-1, 1]) E.ext('feather', SH.feather, 1, 0.025, [x - 0.03, s * 0.02, 0], [-0.05, s * 0.06, -0.26], [0.4, 0, 0], [0, 0.01, 0], M(E, s > 0 ? '#e4f2fa' : '#a8d4ee', { pat: 'vane', ps: 1 }));
  };
  // ---------- chắn tay (đầu thú / bộ phận boss) ----------
  const guard = (E, x, s = 1, k = 1) => {
    const ext = (key, shp, d, col) => E.ext(key, shp, 1, 0.012, [x, 0, 0], v3.mul(X, s * k), v3.mul(Yv, s * k), [0, 0, d * k], col, { bz: 0.3 });
    if (st === 'base0') ext('gd0', () => [[-0.035, -0.2], [0.035, -0.2], [0.035, 0.2], [-0.035, 0.2]], 0.075, M(E, P_.guard, { pat: 'hammered', ps: 14 }));
    else if (st === 'base1') ext('gd1', () => [[-0.04, -0.07], [-0.03, -0.2], [0.0, -0.29], [0.06, -0.32], [0.04, -0.21], [0.045, -0.07], [0.045, 0.07], [0.04, 0.21], [0.06, 0.32], [0.0, 0.29], [-0.03, 0.2], [-0.04, 0.07]], 0.09, M(E, P_.guard, { pat: 'hammered', ps: 14, bump: 0.15 }));
    else if (st === 'moc') {
      E.blob([x, 0, 0], frameOf(0), 0.07 * k, 0.15 * k, 0.09 * k, M(E, P_.guard, { pat: 'bark', ps: 14 }), { rough: 0.22, ridges: { n: 6, d: 0.15, tw: 0.7, p: 4, dark: 0.45 }, rings: 6, seg: 10 });
      for (const y of [-1, 1]) { const tip = [x + 0.2 * k, y * (0.2 + L * 0.03) * s * k, 0.1 * k]; E.spike([x, y * 0.08 * s * k, 0.02], tip, 0.04 * k, M(E, P_.horn, { e: emis(P_.core, 0.15) }), { bend: [0.05 * k, 0, 0.05 * k], sec: SEC.keel(8, 0.3, 0.9), up: Z, flat: false }); E.blob(tip, frameOf(0), 0.035 * k, 0.035 * k, 0.03 * k, '#ff8ad8', { e: emis(P_.gem, 0.5), out: false, rough: 0.15, pat: 'none' }); }
      E.blob([x - 0.01, 0, 0.05 * k], frameOf(0), 0.05 * k, 0.1 * k, 0.04 * k, M(E, P_.moss, { pat: 'fur', ps: 30 }), { rough: 0.3, rings: 5, seg: 8 });
    } else if (st === 'tho') {
      ext('gdT', () => [[-0.05, -0.12], [0.05, -0.13], [0.06, -0.08], [0.06, 0.08], [0.05, 0.13], [-0.05, 0.12]], 0.11, M(E, P_.blade, { pat: 'rock', ps: 18, gc: emis(P_.core, glowK) }));
      for (const y of [-1, 1]) { const a0 = [x, y * 0.1 * s * k, 0], m = [x + 0.12 * k, y * 0.28 * s * k, 0], tp = [x + 0.3 * k, y * 0.12 * s * k, 0]; E.loft([a0, m, tp], M(E, P_.chit, { pat: 'chitin', ps: 12 }), { sub: 4, r: [0.045 * k, 0.035 * k, 0], sec: SEC.claw(), up: Z, flat: true, twist: y * 0.3 }); for (let q = 1; q < 3; q++) { const p = v3.lerp(a0, m, q / 3); E.spike(p, v3.add(p, [0.02, -y * s * 0.05 * k, 0]), 0.012 * k, '#f0e0b0', { out: false }); } }
    } else if (st === 'bang') {
      const bone = M(E, P_.guard, { pat: 'pebble', ps: 22 });
      E.loft([[x - 0.04, 0, 0], [x + 0.06, 0, 0], [x + 0.14, 0, -0.01]], bone, { sub: 2, r: [0.06 * k, 0.09 * k, 0.05 * k], w: 1.6, h: 0.7, sec: SEC.sup(10, 1.8), up: Z, flat: true });
      for (const y of [-1, 1]) { E.spike([x + 0.06, y * 0.1 * s * k, -0.02], [x + 0.18 * k, y * 0.12 * s * k, -0.07], 0.018 * k, '#f6f8ff', { out: false }); E.ext('ear', SH.ear, 1, 0.2, [x - 0.02, y * 0.1 * k, 0.04], [-0.04, y * 0.02, 0.1 * k], [0.06 * k, 0, 0], [0, 0.01, 0], bone); E.dot([x + 0.05, y * 0.07 * s * k, 0.035], 0.012 * k, P_.gem, { e: emis(P_.gem, 0.9) }); }
      for (let q = 0; q < 6; q++) { const a = (q / 6) * TAU; furTuftW(E, [x - 0.06, Math.cos(a) * 0.05, Math.sin(a) * 0.05], [-0.5, Math.cos(a), Math.sin(a)], 0.09 * k, 0.018 * k, P_.fur); }
    } else if (st === 'hoa') {
      const sk = M(E, P_.guard, { pat: 'scale', ps: 30 });
      E.loft([[x - 0.05, 0, 0], [x + 0.06, 0, 0.0], [x + 0.13, 0, -0.01]], sk, { sub: 2, r: [0.07 * k, 0.09 * k, 0.05 * k], w: 1.7, h: 0.75, sec: SEC.sup(10, 2.2), up: Z });
      for (const y of [-1, 1]) { E.spike([x - 0.02, y * 0.1 * s * k, 0.03], [x - 0.2 * k, y * 0.3 * s * k, 0.12 * k], 0.04 * k, M(E, '#1a100e', { pat: 'none' }), { bend: [0, y * 0.05, 0.08 * k], sec: SEC.keel(8, 0.3, 0.9), up: Z }); E.dot([x + 0.06, y * 0.08 * s * k, 0.05 * k], 0.015 * k, '#ffcf3a', { e: emis(P_.gem, 1.2) }); for (let q = 0; q < 3; q++) E.spike([x + 0.05 + q * 0.03, y * (0.1 - q * 0.02) * k, -0.03], [x + 0.055 + q * 0.03, y * (0.1 - q * 0.02) * k, -0.08 * k], 0.012 * k, P_.teeth, { out: false }); }
    } else if (st === 'thuy') {
      E.ext('gdW', SH.fin, 1, 0.012, [x - 0.04, 0, 0], [0.18 * k, 0, 0], [0, 0.28 * k * s, 0], [0, 0, 0.03 * k], M(E, P_.fin, { a: 0.92, pat: 'hide', ps: 14 }), { bz: 0.25 });
      E.ext('gdW2', SH.fin, 1, 0.012, [x - 0.04, 0, 0], [0.18 * k, 0, 0], [0, -0.28 * k * s, 0], [0, 0, 0.03 * k], M(E, P_.fin, { a: 0.92, pat: 'hide', ps: 14 }), { bz: 0.25 });
      for (const y of [-1, 1]) for (let q = 0; q < 2; q++) E.dot([x + 0.02 + q * 0.04, y * 0.07 * k, 0.03], 0.018 * k, P_.elec, { e: emis(P_.elec, 0.8) });
    }
  };
  // ---------- lưỡi ----------
  const blade = (E, x0, len, w0, curve, small) => {
    const n = 14, pts = [], ws = [];
    const prof = {
      base0: (t) => (t < 0.85 ? 1 - t * 0.1 : (1 - t) / 0.15 * 0.9),
      base1: (t) => (t < 0.08 ? 0.86 : t < 0.86 ? 1 - t * 0.12 : (1 - t) / 0.14 * 0.9),
      moc: (t) => (t < 0.1 ? 0.85 : t < 0.88 ? 0.9 + 0.35 * Math.sin(((t - 0.1) / 0.78) * Math.PI * 0.9) : (1 - t) / 0.12 * 0.75),
      tho: (t) => (t < 0.06 ? 1.05 : t < 0.94 ? 1.3 + t * 0.2 : 1.5 - (t - 0.94) / 0.06 * 0.9),
      bang: (t) => (t < 0.08 ? 0.95 : t < 0.8 ? 1.08 - t * 0.12 : (1 - t) / 0.2 * 0.98),
      hoa: (t) => (t < 0.1 ? 0.95 : t < 0.86 ? (1.12 - t * 0.15) * (1 + 0.07 * Math.sin(t * 34)) : (1 - t) / 0.14 * 0.95),
      thuy: (t) => (t < 0.1 ? 1.25 : Math.max(0.001, 1.25 * (1 - t) ** 0.85)),
    }[st];
    const cy = (t) => (curve ? curve * t * t : st === 'thuy' ? 0.2 * t * t * len : 0);
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x0 + t * len, cy(t), 0]); ws.push(w0 * Math.max(0.001, prof(t))); }
    const crystal = st === 'bang';
    const pat = { base0: 'hammered', base1: 'hammered', moc: 'bark', tho: 'rock', bang: 'none', hoa: 'scale', thuy: 'pebble' }[st];
    const gcol = st === 'tho' || st === 'hoa' ? emis(P_.core, glowK * 1.2) : null;
    const m = E.mat(P_.blade, { bump: crystal ? 0.05 : 0.2, a: crystal ? 0.9 : 1, e: crystal ? [0.04, 0.12, 0.22] : null, pat, ps: st === 'tho' ? 7 : st === 'hoa' ? 14 : st === 'moc' ? 7 : 12, gc: gcol });
    const sec = crystal ? SEC.hex() : st === 'thuy' || st === 'tho' || small ? SEC.edge1() : SEC.blade();
    const edgeDark = st === 'thuy' ? (t, s) => (s < -0.3 ? 0.35 + 0.65 * t : 1) : (t, s) => (Math.abs(s) > 0.62 ? 1.25 : Math.abs(s) < 0.2 ? 0.8 : 1);
    E.loft(pts, m, { sub: 0, r: ws, w: 1, h: crystal ? 0.34 : st === 'tho' ? 0.4 : 0.32, sec, up: Z, flat: crystal || st === 'tho', cap0: true, shade: edgeDark, glow: gcol ? (t, a, i, j, s0) => (Math.abs(s0) < 0.25 ? 1 : 0) : null });
    const along = (t) => [x0 + t * len, cy(t), 0];
    const nDec = small ? 2 + L : 4 + L * 2;
    if (crystal) { E.loft([along(0.02), along(0.75)], E.mat('#ffffff', { e: emis(P_.core, glowK + 0.1), out: false, a: 0.7 }), { sub: 0, r: [w0 * 0.25, 0.002], seg: 6, up: Z }); for (let k = 0; k < nDec; k++) { const t = 0.08 + k * (0.8 / nDec); const c = along(t); E.spike([c[0], c[1] + w0 * prof(t) * 0.95 * (k % 2 ? 1 : -1), 0], [c[0] + 0.05, c[1] + w0 * prof(t) * 1.4 * (k % 2 ? 1 : -1), 0], 0.018, P_.edge, { out: false }); } }
    if (st === 'moc') { for (let k = 0; k < nDec; k++) { const t = 0.1 + k * (0.75 / nDec); const c = along(t); E.spike([c[0], c[1] - w0 * prof(t) * 0.9, 0], [c[0] + 0.03, c[1] - w0 * prof(t) * 0.9 - 0.06 - L * 0.012, 0.01], 0.022, P_.edge, { bend: [0.02, 0, 0.01] }); } E.loft([along(0.02), along(0.92)], M(E, P_.edge, { pat: 'pebble', ps: 20 }), { sub: 0, r: [w0 * 0.25, w0 * 0.08], w: 1, h: 0.5, off: () => [w0 * 0.55, 0], up: Z, seg: 6 }); if (L >= 2) E.blob(along(0.08), frameOf(0), 0.06, 0.06, 0.05, M(E, P_.moss, { pat: 'fur', ps: 30 }), { rough: 0.3, rings: 5, seg: 8 }); }
    if (st === 'tho') { for (let k = 0; k < 2 + L; k++) { const t = 0.1 + k * (0.75 / (2 + L)); const c = along(t); E.loft([[c[0], c[1] - w0 * prof(t) * 1.02, 0], [c[0] + 0.08, c[1] - w0 * prof(t) * 1.02 - 0.05, 0]], M(E, P_.chit, { pat: 'chitin', ps: 14 }), { sub: 0, r: [0.03, 0.005], sec: SEC.oct(), flat: true, up: Z }); } }
    if (st === 'hoa') { for (let k = 0; k < nDec + 2; k++) { const t = 0.1 + k * (0.78 / (nDec + 2)); const c = along(t); const y = c[1] + w0 * prof(t) * 0.98; E.spike([c[0], y, 0], [c[0] + 0.015, y + 0.035, 0], 0.012, P_.teeth, { out: false }); } if (L >= 2) for (let k = 0; k < 2 + L; k++) { const t = 0.15 + k * 0.18; const c = along(t); E.ext('finB', SH.fin, 1, 0.12, [c[0], c[1] - w0 * prof(t) * 0.95, 0], [0.13, 0, 0], [0, -0.06 - L * 0.012, 0], [0, 0, 0.012], M(E, P_.fin, { e: emis(P_.core, glowK * 0.6), pat: 'hide', ps: 12 })); } }
    if (st === 'thuy') { for (let k = 0; k < nDec + 2; k++) { const t = 0.1 + k * (0.8 / (nDec + 2)); const c = along(t); const y = c[1] + w0 * prof(t) * 0.95; E.spike([c[0], y, 0], [c[0] + 0.01, y + 0.05 + (k % 2) * 0.03, 0], 0.014, '#f2f0e6', { out: false, bend: [0.015, 0, 0] }); } for (let k = 0; k < 1 + L; k++) { const c = along(0.12 + k * 0.12); E.dot([c[0], c[1] - w0 * 0.6, 0.02], 0.02, P_.elec, { e: emis(P_.elec, 0.7) }); } }
    if (!he && lv) for (const zz of [-1, 1]) for (let k = 0; k < 3; k++) E.ext('rune' + (k % 2), () => (k % 2 ? [[0, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]] : [[-0.5, -0.4], [0.5, -0.4], [0.1, 0], [0.5, 0.4], [-0.5, 0.4], [-0.1, 0]]), 1, 0.2, [x0 + 0.25 + k * 0.17 * len, 0, zz * 0.02], [0.055, 0, 0], [0, 0.03, 0], [0, 0, 0.005], E.mat('#20242a', { out: false }));
  };
  const res = { rest: null, blade: null, len: 1 };
  if (kind === 'gs') {
    const len = 1.42 * sc;
    res.rest = bakeB((E) => { grip(E, -0.22, 0.05, 0.036); pommel(E, -0.25); guard(E, 0.09, 1, 1.15); });
    res.blade = bakeB((E) => blade(E, 0.12, len, 0.135));
    res.len = 0.12 + len;
  } else if (kind === 'db') {
    const len = 0.66 * sc;
    res.rest = bakeB((E) => {
      grip(E, -0.12, 0.02, 0.028); pommel(E, -0.14);
      if (st === 'tho' || st === 'hoa' || st === 'moc') guard(E, 0.035, 1, 0.55);
      else E.ext('dbGuardS', () => [[-0.02, -0.035], [0.0, -0.1], [0.035, -0.11], [0.025, -0.035], [0.025, 0.035], [0.045, 0.08], [0.0, 0.07], [-0.02, 0.035]], 1, 0.008, [0.03, 0, 0], X, Yv, [0, 0, 0.055], E.mat(P_.guard, { pat: 'hammered', ps: 16 }), { bz: 0.25 });
    });
    res.blade = bakeB((E) => {
      if (st === 'tho') { const a0 = [0.05, 0, 0], m = [0.4, 0.14, 0], tp = [0.72, 0.02, 0]; E.loft([a0, m, tp], E.mat(P_.chit, { pat: 'chitin', ps: 8 }), { sub: 5, r: [0.065, 0.05, 0], sec: SEC.claw(), up: Z, flat: true }); for (let q = 1; q < 5; q++) { const p = v3.lerp(a0, m, q / 5); E.spike(p, v3.add(p, [0.02, -0.06, 0]), 0.014, '#f0e0b0', { out: false }); } }
      else if (st === 'hoa') { E.loft([[0.05, 0, 0], [0.35, 0.08, 0], [0.62, 0.22, -0.04], [0.74, 0.36, -0.1]], E.mat('#2a1612', { pat: 'scale', ps: 16, gc: emis(P_.core, glowK) }), { sub: 4, r: [0.06, 0.055, 0.035, 0.0], sec: SEC.claw(), up: Z, flat: true, glow: (t, a, i, j, s0) => (Math.abs(s0) < 0.3 ? 1 : 0) }); }
      else if (st === 'moc') { E.loft([[0.05, 0, 0], [0.35, 0.05, 0.02], [0.6, 0.16, 0.06], [0.72, 0.28, 0.1]], E.mat(P_.horn, { e: emis(P_.core, 0.12), pat: 'pebble', ps: 16 }), { sub: 4, r: [0.05, 0.045, 0.03, 0.0], sec: SEC.keel(8, 0.35, 0.85), up: Z }); for (let q = 0; q < 2 + L; q++) { const p = [0.12 + q * 0.12, 0.03 + q * 0.025, 0]; E.spike(p, v3.add(p, [0.03, -0.06, 0.02]), 0.015, P_.edge, {}); } }
      else blade(E, 0.05, len, 0.06, st === 'thuy' ? 0 : 0.13, true);
    });
    res.len = 0.05 + len;
  } else if (kind === 'hm') {
    res.rest = bakeB((E) => {
      E.loft([[-0.5, 0, 0], [0.92, 0, 0]], E.mat(P_.wood, { pat: st === 'tho' ? 'chitin' : st === 'thuy' ? 'hide' : 'wood', ps: 10 }), { sub: 0, r: 0.036, seg: 10, up: Z, ridges: { n: 5, d: 0.05, p: 4, dark: 0.25 } });
      grip(E, -0.46, -0.04, 0.04);
      for (const x of [-0.04, 0.55, 0.86]) E.loft([[x - 0.02, 0, 0], [x + 0.02, 0, 0]], E.mat(P_.guard, { pat: 'hammered', ps: 14 }), { sub: 0, r: 0.05, sec: SEC.oct(), flat: true, up: Z });
      pommel(E, -0.5);
    });
    res.blade = bakeB((E) => {
      const hc = 1.0, hl = 0.28 * sc, hr = 0.16 * sc;
      if (st === 'moc') {
        E.blob([hc, 0, 0], frameDir([0, 1, 0], [1, 0, 0]), hl * 1.15, hr * 1.35, hr * 1.3, E.mat(P_.blade, { pat: 'bark', ps: 8 }), { rough: 0.16, ridges: { n: 7, d: 0.14, tw: 0.6, p: 4, dark: 0.45 }, rings: 8, seg: 12 });
        for (let k = 0; k < 7 + L * 2; k++) { const a = k * 2.39, el = (k % 3) * 0.5 - 0.5; const d = [Math.cos(a) * Math.cos(el), Math.sin(el) * 0.9, Math.sin(a) * Math.cos(el)]; E.spike(v3.madd([hc, 0, 0], d, hr * 1.05), v3.madd([hc, 0, 0], d, hr * 1.05 + 0.12 + L * 0.02), 0.035, P_.edge, { bend: [0, 0, 0.02] }); }
        E.blob([hc + 0.05, 0, hr * 0.9], frameOf(0), 0.12, 0.16, 0.06, E.mat(P_.moss, { pat: 'fur', ps: 24 }), { rough: 0.3, rings: 5, seg: 9 });
        if (L >= 2) for (const y of [-1, 1]) { const b0 = [hc - 0.05, y * hl * 0.6, hr * 0.8]; E.spike(b0, v3.add(b0, [-0.08, y * 0.12, 0.2]), 0.035, E.mat(P_.horn, { e: emis(P_.core, 0.15) }), { bend: [0.04, 0, 0.04], sec: SEC.keel(8, 0.3, 0.9), flat: false }); }
      } else if (st === 'tho') {
        const rk = E.mat(P_.blade, { pat: 'rock', ps: 9, gc: emis(P_.core, glowK) });
        E.loft([[hc, -hl * 0.6, 0], [hc, 0, 0], [hc, hl * 0.25, 0]], rk, { sub: 0, r: [hr * 1.15, hr * 1.25, hr * 1.1], sec: SEC.oct(), flat: true, up: X, cap0: true, cap1: true, glow: () => 1 });
        E.loft([[hc, hl * 0.25, 0], [hc, hl * 0.7, 0], [hc, hl * 1.45, 0]], E.mat('#4a4440', { pat: 'hammered', ps: 10 }), { sub: 0, r: [hr * 1.05, hr * 0.7, 0], seg: 12, up: X, ridges: { n: 3, d: 0.2, tw: 2.2, p: 2, dark: 0.5 }, cap0: true });
        for (let k = 0; k < 2 + L; k++) { const a = k * 2.4; E.loft([[hc + Math.cos(a) * hr, -hl * 0.3, Math.sin(a) * hr], [hc + Math.cos(a) * (hr + 0.12), -hl * 0.45, Math.sin(a) * (hr + 0.12)]], E.mat(P_.chit, { pat: 'chitin', ps: 14 }), { sub: 0, r: [0.05, 0.0], sec: SEC.oct(), flat: true }); }
      } else if (st === 'bang') {
        const C = E.mat(P_.blade, { a: 0.92, e: [0.04, 0.12, 0.22], bump: 0.05 });
        E.blob([hc, 0, 0], frameDir([0, 1, 0], [1, 0, 0]), hl, hr * 1.1, hr * 1.1, E.mat('#3a5a78', { pat: 'rock', ps: 9, gc: emis(P_.core, 0.5) }), { rough: 0.1, flat: true, rings: 6, seg: 8 });
        for (const y of [-1, 1]) E.shard([hc, y * hl * 0.5, 0], [hc, y * (hl + 0.14), 0], hr * 0.95, C);
        for (let k = 0; k < 3 + L; k++) { const a = k * 2.2 + 0.5; E.shard([hc, (k % 2 ? 0.06 : -0.06), 0], [hc + Math.cos(a) * (hr + 0.16), (k % 2 ? 0.12 : -0.12), Math.sin(a) * (hr + 0.16)], 0.05, C); }
        for (let q = 0; q < 6; q++) { const a = (q / 6) * TAU; furTuftW(E, [0.8, Math.cos(a) * 0.04, Math.sin(a) * 0.04], [-0.4, Math.cos(a), Math.sin(a)], 0.13, 0.022, P_.fur); }
      } else if (st === 'hoa') {
        E.plate([hc, 0, -0.02], frameDir([0, 0, 1], [1, 0, 0]), hr * 1.6, hl * 1.1, hr * 1.4, 0, TAU, -30 * DEG3, 70 * DEG3, 0.06, E.mat('#2a201e', { pat: 'rock', ps: 9, gc: emis(P_.core, glowK) }), { flat: true, nu: 12, nv: 4, glow: () => 1, lump: (u, v) => 0.06 * Math.sin(u * 7) });
        E.blob([hc, 0, hr * 1.25], frameDir([0, 0, 1], [1, 0, 0]), 0.03, 0.09, 0.09, '#ffb347', { e: emis(P_.core, 1.2), out: false, pat: 'none' });
        for (let k = 0; k < 3 + L; k++) { const a = (k / (3 + L)) * TAU; E.spike([hc + Math.cos(a) * hr * 1.3, Math.sin(a) * hl * 0.9, -0.02], [hc + Math.cos(a) * (hr * 1.3 + 0.14), Math.sin(a) * (hl * 0.9 + 0.1), -0.08], 0.04, '#c4401a', { bend: [0, 0, 0.05], sec: SEC.claw(), e: emis(P_.core, 0.2) }); }
      } else if (st === 'thuy') {
        const hide = E.mat(P_.grip, { pat: 'hide', ps: 9, e: emis(P_.core, 0.15) });
        E.loft([[hc - 0.05, 0, -hl * 0.2], [hc, 0, 0], [hc + 0.08, 0, hl * 0.9]], hide, { sub: 3, r: [hr * 1.1, hr * 1.25, hr * 0.7], seg: 12, up: [1, 0, 0], cap0: true, cap1: true });
        for (let k = 0; k < 7; k++) { const a = (k / 6 - 0.5) * 2.2; E.spike([hc + Math.cos(a) * hr * 1.15, Math.sin(a) * hr * 1.1, hl * 0.3], [hc + Math.cos(a) * hr * 1.35, Math.sin(a) * hr * 1.2, hl * 0.3 + 0.13 + (k % 2) * 0.05], 0.025, '#f2f0e6', { out: false, bend: [0.02, 0, 0] }); }
        E.loft([[hc - 0.06, 0, hl * 0.5], [hc - 0.2, 0, hl * 0.9], [hc - 0.1, 0, hl * 1.2]], E.mat(P_.grip), { sub: 3, r: [0.022, 0.016, 0.012], seg: 6 });
        E.blob([hc - 0.08, 0, hl * 1.26], frameOf(0), 0.06, 0.06, 0.065, '#e8fff6', { e: emis(P_.gem, 0.9), out: false, pat: 'none' });
      } else {
        const metal = E.mat(P_.blade, { bump: 0.25, pat: 'hammered', ps: 10 });
        E.loft([[hc, -hl, 0], [hc, -hl * 0.82, 0], [hc, hl * 0.82, 0], [hc, hl, 0]], metal, { sub: 0, r: [hr * 0.78, hr, hr, hr * 0.78], sec: SEC.oct(), flat: true, up: X, cap0: true, cap1: true });
        for (const y of [-0.15, 0.15]) E.loft([[hc, y - 0.025, 0], [hc, y + 0.025, 0]], E.mat(P_.guard, { bump: 0.1, pat: 'hammered', ps: 14 }), { sub: 0, r: hr * 1.1, sec: SEC.oct(), flat: true, up: X });
        E.spike([hc, -hl, 0], [hc, -hl - 0.18, 0], 0.08, metal, { sec: SEC.sup(4, 2), up: X });
        E.spike([hc + hr * 0.9, 0, 0], [hc + hr + 0.18, 0, 0], 0.07, metal, { sec: SEC.sup(4, 2), up: Z });
      }
    });
    res.len = 1.2;
  } else if (kind === 'bw') {
    res.rest = bakeB((E) => {
      E.ext('xbStock', () => [[-0.36, -0.07], [-0.36, 0.045], [-0.12, 0.035], [0.52, 0.035], [0.55, 0.005], [0.52, -0.03], [0.06, -0.03], [0.02, -0.13], [-0.05, -0.13], [-0.05, -0.04], [-0.2, -0.055]], 1, 0.012, [0, 0, 0], X, Z, [0, 0.075, 0], E.mat(P_.wood, { pat: st === 'tho' ? 'chitin' : st === 'thuy' ? 'hide' : st === 'hoa' ? 'scale' : 'wood', ps: 14 }), { bz: 0.25 });
      E.loft([[0.0, 0, 0.045], [0.52, 0, 0.045]], E.mat(P_.guard, { bump: 0.1, pat: 'hammered', ps: 16 }), { sub: 0, r: 0.015, sec: SEC.sup(6, 3), up: Z });
      E.ext('xbTrig', () => [[0, 0], [0.03, -0.06], [0.01, -0.07], [-0.02, -0.01]], 1, 0.008, [0.06, 0, -0.03], X, Z, [0, 0.02, 0], E.mat('#3a3a40'), { bz: 0.25 });
      if (P_.gem) E.dot([-0.3, 0, 0.0], 0.03, P_.gem, { e: emis(P_.gem, 0.5) });
    });
    res.blade = bakeB((E) => {
      const sp = 0.42 + 0.03 * L;
      const limbM = st === 'bang' ? E.mat('#dfeef8', { pat: 'pebble', ps: 18 }) : st === 'moc' ? E.mat(P_.blade, { pat: 'bark', ps: 14 }) : st === 'tho' ? E.mat(P_.chit, { pat: 'chitin', ps: 12 }) : st === 'hoa' ? E.mat('#241a18', { pat: 'rock', ps: 14, gc: emis(P_.core, glowK) }) : st === 'thuy' ? E.mat(P_.guard, { pat: 'hide', ps: 14 }) : E.mat('#6a5a40', { pat: 'wood', ps: 14 });
      E.loft([[0.47, -sp, 0.035], [0.5, -sp * 0.55, 0.04], [0.52, 0, 0.042], [0.5, sp * 0.55, 0.04], [0.47, sp, 0.035]], limbM, { sub: 3, r: [0.02, 0.038, 0.05, 0.038, 0.02], w: 0.55, h: 1, up: X, sec: SEC.lens(8), flat: st === 'tho', glow: st === 'hoa' ? () => 1 : null });
      if (st === 'moc') for (const y of [-1, 1]) { E.ext('leafX', SH.leaf, 1, 0.18, [0.48, y * sp * 0.8, 0.04], [0.06, y * 0.12, 0.06], [0.05, 0, 0], [0, 0, 0.01], E.mat('#3e6a22', { pat: 'vane', ps: 1 })); E.blob([0.48, y * sp, 0.04], frameOf(0), 0.04, 0.04, 0.04, '#ff8ad8', { e: emis(P_.gem, 0.4), out: false, pat: 'none' }); }
      if (st === 'thuy') for (const y of [-1, 1]) E.ext('finX', SH.fin, 1, 0.18, [0.47, y * sp * 0.7, 0.04], [-0.16, 0, 0], [0, y * 0.13, 0], [0, 0, 0.01], E.mat(P_.fin, { a: 0.9, pat: 'hide', ps: 12 }));
      if (st === 'bang') for (const y of [-1, 1]) for (let q = 0; q < 3; q++) E.ext('feather', SH.feather, 1, 0.025, [0.47, y * sp * (0.4 + q * 0.25), 0.04], [-0.22, y * 0.04, 0], [0, y * 0.3, 0], [0, 0, 0.008], E.mat(q % 2 ? '#a8d4ee' : '#e4f2fa', { pat: 'vane', ps: 1 }));
      if (st === 'tho') for (const y of [-1, 1]) E.loft([[0.47, y * sp, 0.035], [0.56, y * (sp - 0.04), 0.04], [0.6, y * (sp - 0.14), 0.04]], E.mat('#e8d6a8', { pat: 'chitin', ps: 14 }), { sub: 3, r: [0.025, 0.018, 0], sec: SEC.claw(), up: Z, flat: true });
      if (st === 'hoa') for (const y of [-1, 1]) E.spike([0.47, y * sp, 0.035], [0.4, y * (sp + 0.08), 0.1], 0.025, '#1a100e', { bend: [0, 0, 0.03], sec: SEC.keel(8, 0.3, 0.9) });
      E.loft([[0.06, 0, 0.065], [0.6, 0, 0.065]], E.mat('#4a3a2a'), { sub: 0, r: 0.012, seg: 6, up: Z });
      E.spike([0.6, 0, 0.065], [0.7, 0, 0.065], 0.028, E.mat(P_.gem || '#8a9298', { e: P_.core ? emis(P_.core, 0.35) : null }), { sec: SEC.sup(4, 2), up: Z });
      for (const s of [-1, 1]) E.ext('fletch', SH.tri, 1, 0.2, [0.08, 0, 0.065], [0.1, 0, 0], [0, 0, 0.03 * s], [0, 0.004, 0], E.mat(P_.gem || '#8a2a20', { out: false }));
    });
    res.len = 0.6;
  }
  return (WCACHE2[key] = res);
}
// chùm lông nhỏ cho vũ khí (bờm sói)
function furTuftW(E, base, dir, len, r, col) { const d = v3.norm(dir); E.spike(base, v3.madd(base, d, len), r, E.mat(col, { pat: 'fur', ps: 40 }), { sec: SEC.lens(6), flat: false, seg: 6, bend: [0, 0, -len * 0.15] }); }
