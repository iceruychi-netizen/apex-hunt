// =====================================================================
//  THỢ SĂN 3D — điêu khắc từng bộ phận + giáp đổi hình theo nhánh/bậc
//  + hệ thống tư thế vung vũ khí (mỗi đòn một quỹ đạo 3D riêng) + vệt lưỡi.
// =====================================================================
const HUN_B = newBuilder();
const HC = { skin: '#f2d2ad', hair: '#5a3418', tunic: '#7a5233', tunicD: '#5a3a20', pants: '#4a3a2a', boot: '#3a2616', cuff: '#6a4a2e', steel: '#a9b4be', steelD: '#6e7a86', trim: '#c9a24a', cape: '#a3312a', glove: '#4a3020', bone: '#efe4c8', belt: '#2e1e10', leather: '#5a3a20', iris: '#2a1608', wood: '#6a4426' };
function bakeB(fn) { const B = newBuilder(); LOFT_SEED = 101; fn(makeSculptor(B, null), B); const cp = (b) => b.a.slice(0, b.n * FV); return { out: cp(B.out), plain: cp(B.plain), trans: cp(B.trans) }; }
function placeMesh(B, mesh, o, X, Y, Z, emis) {
  const groups = [['out', B.out], ['plain', B.plain], ['trans', B.trans]];
  for (const [k, buf] of groups) {
    const src = mesh[k]; const n = src.length / FV; if (!n) continue; buf.grow(n);
    const a = buf.a; let j = buf.n * FV;
    for (let i = 0; i < src.length; i += FV) {
      const x = src[i], y = src[i + 1], z = src[i + 2];
      a[j] = o[0] + X[0] * x + Y[0] * y + Z[0] * z; a[j + 1] = o[1] + X[1] * x + Y[1] * y + Z[1] * z; a[j + 2] = o[2] + X[2] * x + Y[2] * y + Z[2] * z;
      for (const d of [3, 6]) { const nx = src[i + d], ny = src[i + d + 1], nz = src[i + d + 2]; a[j + d] = X[0] * nx + Y[0] * ny + Z[0] * nz; a[j + d + 1] = X[1] * nx + Y[1] * ny + Z[1] * nz; a[j + d + 2] = X[2] * nx + Y[2] * ny + Z[2] * nz; }
      for (let d = 9; d < FV; d++) a[j + d] = src[i + d];
      if (emis) { a[j + 13] += emis[0]; a[j + 14] += emis[1]; a[j + 15] += emis[2]; }
      j += FV;
    }
    buf.n += n;
  }
}
function xformBuilder(B, o, X, Y, Z) {
  const s = v3.len(X) || 1, Xn = v3.mul(X, 1 / s), Yn = v3.mul(Y, 1 / s), Zn = v3.mul(Z, 1 / s);
  for (const buf of [B.out, B.plain, B.trans]) {
    const a = buf.a;
    for (let i = 0; i < buf.n; i++) {
      const k = i * FV, x = a[k], y = a[k + 1], z = a[k + 2];
      a[k] = o[0] + X[0] * x + Y[0] * y + Z[0] * z; a[k + 1] = o[1] + X[1] * x + Y[1] * y + Z[1] * z; a[k + 2] = o[2] + X[2] * x + Y[2] * y + Z[2] * z;
      for (const d of [3, 6]) { const nx = a[k + d], ny = a[k + d + 1], nz = a[k + d + 2]; a[k + d] = Xn[0] * nx + Yn[0] * ny + Zn[0] * nz; a[k + d + 1] = Xn[1] * nx + Yn[1] * ny + Zn[1] * nz; a[k + d + 2] = Xn[2] * nx + Yn[2] * ny + Zn[2] * nz; }
    }
  }
}
// IK hai đoạn: trả về khuỷu
function ik2(a, c, l1, l2, bendHint) {
  const d = v3.sub(c, a), L = v3.len(d) || 1e-4, dn = v3.mul(d, 1 / L);
  const Lc = Math.min(L, (l1 + l2) * 0.999);
  const x = (l1 * l1 - l2 * l2 + Lc * Lc) / (2 * Lc), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let bd = v3.sub(bendHint, v3.mul(dn, v3.dot(bendHint, dn))); bd = v3.len(bd) < 1e-4 ? [0, 0, -1] : v3.norm(bd);
  return v3.add(v3.madd(a, dn, x), v3.mul(bd, h));
}
// ---------- áo choàng: lưới verlet trong toạ độ cục bộ ----------
const CAPE_R = 7, CAPE_C = 7;
function capeStep(p, anchors, wind, n = 2) {
  let c = p._cape;
  if (!c) { c = p._cape = { P: [], Q: [] }; for (let i = 0; i < CAPE_R; i++) for (let j = 0; j < CAPE_C; j++) { const a = anchors[j]; const q = [a[0] - 0.02 - i * 0.03, a[1], a[2] - i * 0.12]; c.P.push(q); c.Q.push(q.slice()); } }
  const rest = 0.12, restC = v3.len(v3.sub(anchors[0], anchors[1]));
  for (let it = 0; it < n; it++) {
    for (let i = 0; i < CAPE_R; i++) for (let j = 0; j < CAPE_C; j++) {
      const k = i * CAPE_C + j, P0 = c.P[k];
      if (i === 0) { c.P[k] = anchors[j].slice(); c.Q[k] = anchors[j].slice(); continue; }
      const v = v3.mul(v3.sub(P0, c.Q[k]), 0.9);
      c.Q[k] = P0.slice();
      const fl = Math.sin(performance.now() * 0.006 + i * 0.9 + j * 0.7) * 0.0012 * (1 + v3.len(wind) * 6);
      c.P[k] = v3.add(v3.add(P0, v), [wind[0] * i * 0.25, wind[1] * i * 0.25 + fl, -0.0035 + wind[2] * i * 0.2]);
    }
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < CAPE_R; i++) for (let j = 0; j < CAPE_C; j++) {
        const k = i * CAPE_C + j;
        const link = (k2, L) => { const a = c.P[k], b = c.P[k2]; const d = v3.sub(b, a), l = v3.len(d) || 1e-5, f = (l - L) / l; const wa = Math.floor(k / CAPE_C) === 0 ? 0 : 0.5, wb = Math.floor(k2 / CAPE_C) === 0 ? 0 : 0.5; const s = wa + wb || 1; c.P[k] = v3.madd(a, d, f * (wa / s)); c.P[k2] = v3.madd(b, d, -f * (wb / s)); };
        if (i + 1 < CAPE_R) link(k + CAPE_C, rest);
        if (j + 1 < CAPE_C) link(k + 1, restC * (1 + i * 0.035));
      }
      for (let k = CAPE_C; k < c.P.length; k++) { const q = c.P[k]; if (q[2] > 0.15 && q[2] < 0.95 && Math.abs(q[1]) < 0.26 && q[0] > -0.18) q[0] = -0.18; if (q[2] < 0.03) q[2] = 0.03; }
    }
  }
  return c.P;
}
// ---------- tư thế vũ khí ----------
// ---------- bảng màu giáp theo nhánh ----------
const APAL = {
  cloth: { plate: '#7a5c3e', plateD: '#5a4028', trim: '#9a7c54', cape: '#6a5640', glow: null, pat: 'leather', ps: 16, capePat: 'leather', capePs: 8 },
  leather: { plate: '#5e3c22', plateD: '#422a18', trim: '#9a7646', cape: '#5a2a1c', glow: null, pat: 'leather', ps: 12, capePat: 'leather', capePs: 6 },
  // giáp từ xác Thảo Mộc Long + Mộc Giáp Hầu: vỏ cây hoá thạch, rêu, sừng hoa tím
  moc: { plate: '#4a3a22', plateD: '#33281a', trim: '#8a6c40', cape: '#2e4a1e', glow: '#ff6ad0', horn: '#9e3a7a', pat: 'bark', ps: 10, capePat: 'scale', capePs: 6, accent: '#3e6a22' },
  // từ Huyền Thiết Giác Long + Sa Địa Trùng: phiến bazan đen nứt sáng cam, lớp kitin, sừng khoan
  tho: { plate: '#33302e', plateD: '#24201e', trim: '#a88444', cape: '#4a3a24', glow: '#ff8a2a', horn: '#5a524c', pat: 'rock', ps: 9, capePat: 'leather', capePs: 7, accent: '#b8945a' },
  // từ Vĩnh Hàn Băng Dực Long + Băng Nha Lang Vương: vảy băng, bờm lông sói, lông vũ
  bang: { plate: '#9cb8cc', plateD: '#5e7c98', trim: '#e8f2f8', cape: '#2e4a66', glow: '#8fe8ff', horn: '#d8f4ff', pat: 'scale', ps: 14, capePat: 'feather', capePs: 3, accent: '#eef3f7' },
  // từ Viêm Ngục Ma Long + Dung Nham Cự Quy: vảy rồng đen, viền dung nham, sừng rồng, mai núi lửa
  hoa: { plate: '#2a1c18', plateD: '#1a100e', trim: '#8a2e14', cape: '#3a1210', glow: '#ff6a1a', horn: '#140c0a', pat: 'scale', ps: 12, capePat: 'scale', capePs: 5, accent: '#5a1e10' },
  // từ Thâm Hải Cự Quái + Lôi Điện Hải Xà: da lươn đen phát quang, vây, cần mồi
  thuy: { plate: '#11303c', plateD: '#0a1e28', trim: '#3a9aa4', cape: '#0e2a36', glow: '#4ad8ff', horn: '#1f6e78', pat: 'hide', ps: 9, capePat: 'hide', capePs: 5, accent: '#e8ff5a' },
};
// lvl: 0 áo vải · 1 giáp da · 2 hệ I · 3 hệ II · 4 hệ III
function armorVis(anode) { const { he, lv } = parseNode(anode || 'g1'); const lvl = he ? lv + 1 : lv; return { lvl, he, pal: he ? APAL[he] : lv ? APAL.leather : APAL.cloth }; }

// ---------- thư viện đòn vung (toạ độ cục bộ: x trước, y trái, z lên; tay phải ở phía −y) ----------
const nv = (x, y, z) => v3.norm([x, y, z]);
const SWL = {
  // ĐẠI KIẾM
  diag: { name: 'Chém chéo', w: { G: [-0.02, -0.2, 1.0], D: nv(-0.25, -0.45, 0.86) }, m: { G: [0.32, -0.05, 0.74], D: nv(1, 0.05, 0.25) }, e: { G: [0.3, 0.2, 0.4], D: nv(0.45, 0.72, -0.55) }, tw: [-0.75, 0, 0.6], lean: [-0.08, 0.15, 0.25], crouch: [0, 0.03, 0.08], step: [0, 0.14, 0.24], stance: 1 },
  sweep: { name: 'Quét ngang', w: { G: [0.0, 0.28, 0.66], D: nv(-0.55, 0.82, 0.12) }, m: { G: [0.36, 0, 0.62], D: nv(1, 0, 0.06) }, e: { G: [0.12, -0.3, 0.62], D: nv(-0.35, -0.92, 0.12) }, tw: [0.85, 0, -0.95], lean: [0, 0.1, 0.05], crouch: [0.05, 0.08, 0.07], step: [0, 0.2, 0.26], stance: 1 },
  rise: { name: 'Hất ngược', w: { G: [0.05, -0.22, 0.42], D: nv(-0.3, -0.35, -0.88) }, m: { G: [0.33, -0.05, 0.62], D: nv(1, 0, -0.1) }, e: { G: [0.25, 0.05, 1.05], D: nv(0.25, 0.1, 0.97) }, tw: [-0.5, 0, 0.3], lean: [0.18, 0.05, -0.18], crouch: [0.1, 0.04, 0], step: [0, 0.15, 0.2], stance: 0.8 },
  cleave: { name: 'Bổ dọc', w: { G: [-0.06, -0.02, 1.18], D: nv(-0.6, -0.05, 0.8) }, m: { G: [0.25, 0, 1.06], D: nv(0.5, 0, 0.86) }, e: { G: [0.46, 0, 0.36], D: nv(0.85, 0, -0.53) }, tw: [-0.2, 0, 0], lean: [-0.18, 0.1, 0.38], crouch: [0.02, 0.02, 0.13], step: [0, 0.26, 0.42], stance: 1.2 },
  // BÚA
  hook: { name: 'Vung ngang', w: { G: [0.02, -0.3, 0.6], D: nv(-0.5, -0.85, 0.15) }, m: { G: [0.36, 0, 0.6], D: nv(1, 0, 0.1) }, e: { G: [0.15, 0.3, 0.62], D: nv(-0.3, 0.95, 0.1) }, tw: [-0.95, 0, 0.85], lean: [0, 0.12, 0.05], crouch: [0.06, 0.08, 0.06], step: [0, 0.2, 0.25], stance: 1 },
  upper: { name: 'Đập hất', w: { G: [0.05, -0.2, 0.38], D: nv(-0.4, -0.3, -0.85) }, m: { G: [0.3, -0.05, 0.6], D: nv(1, 0, 0.0) }, e: { G: [0.22, 0.05, 1.02], D: nv(0.2, 0.05, 0.98) }, tw: [-0.55, 0, 0.3], lean: [0.2, 0.05, -0.2], crouch: [0.12, 0.05, 0], step: [0, 0.15, 0.2], stance: 0.8 },
  smash: { name: 'Nện', w: { G: [-0.08, -0.05, 1.12], D: nv(-0.55, -0.1, 0.83) }, m: { G: [0.25, 0, 1.0], D: nv(0.6, 0, 0.8) }, e: { G: [0.5, 0, 0.26], D: nv(0.7, 0, -0.71) }, tw: [-0.25, 0, 0], lean: [-0.2, 0.1, 0.4], crouch: [0.02, 0.02, 0.16], step: [0, 0.25, 0.4], stance: 1.2 },
};
const GUARD = { gs: { G: [0.26, -0.1, 0.5], D: nv(0.85, 0.2, -0.48) }, hm: { G: [0.24, -0.12, 0.48], D: nv(0.75, 0.15, -0.64) } };
const CHARGE_POSE = { gs: { G: [-0.06, -0.06, 1.16], D: nv(-0.62, -0.18, 0.76) }, hm: { G: [0.0, -0.26, 0.6], D: nv(-0.62, -0.4, 0.68) } };
const SHEATH = { gs: { G: [-0.2, -0.1, 1.42], D: nv(-0.1, 0.32, -1) }, hm: { G: [-0.22, -0.08, 0.42], D: nv(-0.12, 0.22, 1) } };
function pickSwing(p, w) {
  const a = p.atk; if (a._sw) return a._sw;
  const now = W.time; const chain = now - (p._lastAtkT || -999) < 80; p._lastAtkT = now;
  p._vcombo = chain ? ((p._vcombo || 0) + 1) % 3 : 0;
  let id;
  if (w === 'gs') id = a.fx === 'gsE' || a.lvl === 3 ? 'cleave' : a.lvl === 2 ? 'sweep' : a.lvl === 1 ? 'diag' : ['diag', 'sweep', 'rise'][p._vcombo];
  else id = a.fx === 'hmE' || a.lvl === 3 ? 'smash' : a.lvl === 2 ? 'hook' : a.lvl === 1 ? 'upper' : ['hook', 'upper', 'smash'][p._vcombo];
  return (a._sw = id);
}
const bez = (a, m, e, s) => { const c = [2 * m[0] - 0.5 * (a[0] + e[0]), 2 * m[1] - 0.5 * (a[1] + e[1]), 2 * m[2] - 0.5 * (a[2] + e[2])], u = 1 - s; return [u * u * a[0] + 2 * u * s * c[0] + s * s * e[0], u * u * a[1] + 2 * u * s * c[1] + s * s * e[1], u * u * a[2] + 2 * u * s * c[2] + s * s * e[2]]; };
const pw3 = (arr, s) => (s < 0.5 ? arr[0] + (arr[1] - arr[0]) * s * 2 : arr[1] + (arr[2] - arr[1]) * (s - 0.5) * 2);
const mir = (v) => [v[0], -v[1], v[2]];
const perpTo = (m, D) => { let y = v3.sub(m, v3.mul(D, v3.dot(m, D))); return v3.len(y) < 1e-4 ? null : v3.norm(y); };
// tư thế mục tiêu
function swingTarget(p, w, moving, ph) {
  const T = { tw: 0, lean: 0, crouch: 0, step: 0, stance: 0, hb: 0, spin: 0, G: null, D: null, Y: null, G2: null, D2: null, Y2: null, phase: 'idle', s: 0, k: 0.22 };
  const a = p.atk;
  if (w === 'gs' || w === 'hm') {
    if (p.state === 'charge') {
      const c = CHARGE_POSE[w], tr = Math.min(1, p.charge / 90) * 0.012;
      T.G = v3.add(c.G, [Math.sin(W.time * 1.7) * tr, 0, Math.cos(W.time * 2.3) * tr]); T.D = c.D; T.hb = 1; T.crouch = 0.05 + Math.min(1, p.charge / 90) * 0.04; T.stance = 1.1; T.tw = w === 'gs' ? -0.35 : -0.7; T.lean = -0.06; T.phase = 'charge'; T.k = 0.25;
    } else if (p.state === 'atk' && a && a.hits && a.hits.length) {
      const S = SWL[pickSwing(p, w)], su = a.hits[0].at, t = p.atkT, t0 = su * 0.45, t2 = su + 5;
      let s = 0, rec = 0;
      if (t < t0) { s = 0; T.phase = 'wind'; T.k = 0.38; }
      else if (t < su) { s = 0.5 * Math.pow((t - t0) / Math.max(1, su - t0), 1.6); T.phase = 'strike'; T.k = 0.8; }
      else if (t < t2) { s = 0.5 + 0.5 * Math.pow((t - su) / (t2 - su), 0.6); T.phase = 'strike'; T.k = 0.85; }
      else { s = 1; rec = clamp((t - t2 - 5) / Math.max(1, a.total - t2 - 5), 0, 1); T.phase = 'recover'; T.k = 0.25; }
      T.s = s;
      T.G = bez(S.w.G, S.m.G, S.e.G, s); T.D = v3.norm(bez(S.w.D, S.m.D, S.e.D, s));
      const s1 = Math.min(1, s + 0.06), s0 = Math.max(0, s - 0.06);
      T.Y = perpTo(v3.sub(v3.norm(bez(S.w.D, S.m.D, S.e.D, s1)), v3.norm(bez(S.w.D, S.m.D, S.e.D, s0))), T.D);
      T.tw = pw3(S.tw, s); T.lean = pw3(S.lean, s); T.crouch = pw3(S.crouch, s); T.step = pw3(S.step, s); T.stance = S.stance; T.hb = 1;
      if (rec > 0) { const g = GUARD[w]; T.G = v3.lerp(T.G, g.G, rec); T.D = v3.norm(v3.lerp(T.D, g.D, rec)); T.tw *= 1 - rec; T.lean *= 1 - rec; T.step *= 1 - rec * 0.5; T.crouch *= 1 - rec * 0.6; }
    } else { const sh = SHEATH[w]; T.G = sh.G; T.D = sh.D; T.hb = 0; T.k = 0.16; T.phase = 'sheath'; }
  } else if (w === 'db') {
    if (p.state === 'atk' && a && a.spin) {
      T.spin = p.atkT * 0.5; T.crouch = 0.08; T.hb = 1; T.phase = 'strike'; T.k = 0.7;
      T.G = [0.06, -0.38, 0.66]; T.D = nv(0.25, -1, 0.05); T.G2 = mir(T.G); T.D2 = mir(T.D); T.Y = [0, 0, 1]; T.Y2 = [0, 0, 1];
    } else if (p.state === 'atk' && a && a.fx === 'db') {
      if (a._ci == null) a._ci = (p.combo + 3) % 4;
      const ci = a._ci, su = a.hits[0].at, t = p.atkT;
      const s = t < su * 0.4 ? 0 : t < su ? 0.5 * ((t - su * 0.4) / (su * 0.6)) : Math.min(1, 0.5 + 0.5 * Math.pow((t - su) / 4, 0.6));
      T.phase = s === 0 ? 'wind' : s < 1 ? 'strike' : 'recover'; T.k = s === 0 ? 0.45 : 0.85; T.hb = 1; T.s = s;
      const R = { w: { G: [0.0, -0.3, 0.86], D: nv(-0.25, -0.55, 0.8) }, m: { G: [0.3, -0.1, 0.7], D: nv(1, 0.1, 0.15) }, e: { G: [0.22, 0.18, 0.5], D: nv(0.45, 0.8, -0.35) } };
      const guardB = { G: [0.18, 0.24, 0.62], D: nv(0.85, 0.25, 0.35) };
      const path = (P0, mirror) => { const f = mirror ? mir : (v) => v; const G = bez(f(P0.w.G), f(P0.m.G), f(P0.e.G), s), D = v3.norm(bez(f(P0.w.D), f(P0.m.D), f(P0.e.D), s)); const Dn = v3.norm(bez(f(P0.w.D), f(P0.m.D), f(P0.e.D), Math.min(1, s + 0.08))); return [G, D, perpTo(v3.sub(Dn, D), D)]; };
      if (ci === 0 || ci === 1) {
        const m = ci === 1; const [G, D, Y] = path(R, m); const g2 = m ? guardB : { G: mir(guardB.G), D: mir(guardB.D) };
        if (!m) { T.G = G; T.D = D; T.Y = Y; T.G2 = g2.G === guardB.G ? guardB.G : guardB.G; T.D2 = guardB.D; } else { T.G2 = G; T.D2 = D; T.Y2 = Y; T.G = mir(guardB.G); T.D = mir(guardB.D); }
        T.tw = (m ? 1 : -1) * (s < 0.5 ? 0.6 - s * 1.2 : -(s - 0.5) * 1.0); T.step = 0.1 + s * 0.12; T.stance = 0.8;
      } else if (ci === 2) {
        const X_ = { w: { G: [0.05, -0.3, 0.92], D: nv(-0.1, -0.6, 0.8) }, m: { G: [0.32, -0.12, 0.74], D: nv(1, -0.1, 0.25) }, e: { G: [0.3, 0.12, 0.5], D: nv(0.5, 0.7, -0.5) } };
        [T.G, T.D, T.Y] = path(X_, false); [T.G2, T.D2, T.Y2] = path(X_, true); T.lean = 0.2 * s; T.crouch = 0.06; T.step = 0.18 * s; T.stance = 1;
      } else {
        const O_ = { w: { G: [0.25, 0.08, 0.76], D: nv(0.3, 0.6, 0.7) }, m: { G: [0.32, -0.08, 0.68], D: nv(1, -0.2, 0.2) }, e: { G: [0.18, -0.32, 0.6], D: nv(0.25, -0.95, 0.1) } };
        [T.G, T.D, T.Y] = path(O_, false); [T.G2, T.D2, T.Y2] = path(O_, true); T.step = 0.22 * s; T.crouch = 0.05; T.stance = 1.1;
      }
    } else {
      T.hb = 1; T.k = 0.2; T.phase = 'idle';
      if (moving) { T.G = [-0.02, -0.3, 0.55]; T.D = nv(-0.6, -0.35, -0.5); T.lean = 0.12; }
      else { T.G = [0.12, -0.28, 0.5]; T.D = nv(0.25, -0.2, -0.95); }
      T.G2 = mir(T.G); T.D2 = mir(T.D);
    }
  } else if (w === 'bw') {
    T.hb = 1; T.k = 0.35; T.G = [0.24 - (p.firing > 8 ? 0.045 : 0), -0.02, 0.72]; T.D = [1, 0, 0]; T.Y = [0, 1, 0];
    if (p.state === 'atk') { T.crouch = 0.1; T.lean = 0.14; T.stance = 1; T.G = [0.28, -0.02, 0.64]; }
  }
  return T;
}
function lerpPose(V, T, k) {
  for (const c of ['tw', 'lean', 'crouch', 'step', 'stance', 'hb', 'spin']) V[c] = c === 'spin' ? T.spin : V[c] + (T[c] - V[c]) * k;
  for (const [g, d, y] of [['G', 'D', 'Y'], ['G2', 'D2', 'Y2']]) {
    if (!T[g]) { V[g] = null; V[d] = null; V[y] = null; continue; }
    if (!V[g]) { V[g] = T[g].slice(); V[d] = T[d].slice(); V[y] = T[y] ? T[y].slice() : null; continue; }
    V[g] = v3.lerp(V[g], T[g], k); V[d] = v3.norm(v3.lerp(V[d], T[d], k));
    if (T[y]) V[y] = V[y] ? v3.norm(v3.lerp(V[y], T[y], Math.min(1, k * 1.2))) : T[y].slice();
  }
}
const HUN_SCALE = 1.28;
function drawHunter3D(p, opt = {}) {
  const st = p.st, w = st.weapon, T0 = opt.t || W.time;
  const spd = Math.hypot(p.vx, p.vy);
  p._walk = (p._walk || 0) + (spd / 60) * 2.6;
  const moving = spd > 0.6, dashing = p.dashT >= 0;
  const dust = GFX.T ? { forest: '120,100,70', desert: '210,180,120', ice: '235,245,255', volcano: '90,80,76', ocean: '120,170,180' }[GFX.T.id] : '150,128,90';
  if (!opt.preview) {
    if (dashing) { if (p.dashT % 2 === 0) { vfx({ k: 'dust', x: p.x - Math.cos(p.dashDir) * 0.3 + rand(-0.15, 0.15), y: p.y - Math.sin(p.dashDir) * 0.3, r: 0.3 + Math.random() * 0.2, life: 26, col: dust }); vfx({ k: 'ghost', x: p.x, y: p.y, life: 14 }); } }
    else if (moving && W.time % 7 === 0) vfx({ k: 'dust', x: p.x + rand(-0.15, 0.15), y: p.y + 0.05, r: 0.16 + Math.random() * 0.1, life: 22, col: dust });
  }
  const pose0 = weaponPose(p), jump = pose0.jump || 0;
  let lvl = 0; if (p.state === 'charge') lvl = p.charge >= 90 ? 3 : p.charge >= 60 ? 2 : p.charge >= 30 ? 1 : 0;
  if (!opt.preview) { if (p.state === 'charge' && lvl > GFX.lastLvl) { shake(1.5 + lvl); kick(-Math.PI / 2, 2 + lvl); } GFX.lastLvl = p.state === 'charge' ? lvl : 0; }
  const ph = p._walk, mf = moving ? 1 : 0;
  // ---- tư thế (làm mượt về mục tiêu) ----
  const TG = swingTarget(p, w, moving, ph);
  if (!p._vp || p._vp.w !== w) p._vp = { w, tw: 0, lean: 0, crouch: 0, step: 0, stance: 0, hb: TG.hb, spin: 0 };
  const VP = p._vp; lerpPose(VP, TG, opt.preview ? 1 : TG.k);
  const AV = armorVis(st.anode), PAL = AV.pal, AL = AV.lvl;
  drawShadow(p.x + Math.cos(p.face) * VP.step * HUN_SCALE, p.y + Math.sin(p.face) * VP.step * HUN_SCALE, 0.62 * (1 - jump * 0.3), 0.45);
  const bob = (moving ? Math.abs(Math.sin(ph)) * 0.045 : Math.sin(T0 * 0.06) * 0.012);
  const crouch = VP.crouch;
  const cf = Math.cos(p.face), sf = Math.sin(p.face);
  const vx = dashing ? Math.cos(p.dashDir) * 14 : p.vx, vy = dashing ? Math.sin(p.dashDir) * 14 : p.vy;
  const wl = [-(vx * cf + vy * sf) * 0.0011, -(-vx * sf + vy * cf) * 0.0011, Math.min(0.004, spd * 0.0002)];
  const twist = VP.tw;
  const rz = (q, k = 1) => { const c = Math.cos(twist * k), s = Math.sin(twist * k); return [q[0] * c - q[1] * s, q[0] * s + q[1] * c, q[2]]; };
  HUN_B.reset(); LOFT_SEED = 7;
  const E = makeSculptor(HUN_B, null);
  const M = (c, o) => E.mat(c, o);
  const HE_ = AV.he, gK = AL >= 4 ? 0.45 : AL >= 3 ? 0.3 : 0.15;
  const crackE = PAL.glow && (HE_ === 'tho' || HE_ === 'thuy') && AL >= 2 ? hex3(PAL.glow).map((v) => v * gK * (HE_ === 'thuy' ? 0.35 : 1)) : null;
  const MS = M(PAL.plate, { bump: 0.2, pat: PAL.pat, ps: PAL.ps, e: crackE }), MSD = M(PAL.plateD, { bump: 0.2, pat: PAL.pat, ps: PAL.ps * 1.2, e: crackE }), MT = M(PAL.trim, { bump: 0.08, pat: 'hammered', ps: 18, e: HE_ === 'hoa' && AL >= 3 ? hex3(PAL.glow).map((v) => v * 0.35) : null }), MTd = M(PAL.trim, { bump: 0.05, out: false });
  const ACC = PAL.accent ? M(PAL.accent, { pat: HE_ === 'bang' || HE_ === 'moc' ? 'fur' : HE_ === 'tho' ? 'chitin' : 'hide', ps: HE_ === 'tho' ? 10 : 22 }) : MT;
  const GLW = PAL.glow && AL >= 4 ? hex3(PAL.glow) : null;
  const pz = 0.42 + bob - crouch;
  // ---- chân + ủng (thế đứng trước/sau khi ra đòn) ----
  for (const s of [-1, 1]) {
    const phs = ph + (s > 0 ? Math.PI : 0);
    const st0 = VP.stance * (s > 0 ? 0.13 : -0.11);
    const fx = Math.sin(phs) * 0.17 * mf + (dashing ? -0.12 : 0) + st0, fz = Math.max(0, Math.cos(phs)) * 0.09 * mf;
    const hip = [0, s * 0.1, pz], ank = [fx, s * (0.115 + VP.stance * 0.03 + crouch * 0.5), 0.1 + fz];
    const knee = ik2(hip, ank, 0.18, 0.19, [1, s * 0.15, 0.1]);
    E.loft([hip, knee, ank], HC.pants, { sub: 3, r: [0.078, 0.062, 0.052], seg: 10, sec: SEC.sup(10, 2.3), up: [1, 0, 0], bulge: bulgeAt(0.2, 0.2, 0.12), ridges: { n: 4, d: 0.04, tw: 0.4, p: 6, dark: 0.18 } });
    if (AL >= 3) E.plate(v3.add(knee, [0.02, 0, 0.01]), frameDir([1, 0, -0.2], [0, 0, 1]), 0.05, 0.06, 0.06, -1.2, 1.2, -60 * DEG3, 60 * DEG3, 0.015, MSD, { rim: MT, nu: 5, nv: 3, noInner: true });
    const shaftTop = v3.add(ank, [0, 0, AL >= 1 ? 0.13 : 0.09]);
    E.loft([shaftTop, ank], AL >= 2 ? PAL.plateD : HC.boot, { sub: 0, r: [0.066, 0.06], seg: 10, up: [1, 0, 0] });
    E.loft([v3.add(shaftTop, [0, 0, 0.025]), v3.add(shaftTop, [0, 0, -0.02])], AL >= 2 ? PAL.trim : HC.cuff, { sub: 0, r: [0.078, 0.074], seg: 10, up: [1, 0, 0], ridges: { n: 5, d: 0.08, p: 4, dark: 0.25 } });
    const heel = v3.add(ank, [-0.06, 0, -0.06]), toe = v3.add(ank, [0.13, 0, -0.065]);
    E.loft([heel, v3.add(ank, [0.03, 0, -0.04]), toe], HC.boot, { sub: 3, r: [0.055, 0.06, 0.035], w: 1, h: 0.85, sec: SEC.sup(10, 3), up: [0, 0, 1], cap0: true });
    E.loft([v3.add(heel, [-0.005, 0, -0.035]), v3.add(toe, [0.012, 0, -0.03])], '#1e140a', { sub: 0, r: [0.06, 0.042], w: 1.05, h: 0.28, sec: SEC.sup(10, 3.5), up: [0, 0, 1] });
    if (AL >= 4) E.plate(v3.add(ank, [0.07, 0, -0.01]), frameOf(0, -0.3), 0.06, 0.055, 0.04, -1.3, 1.3, 0, 80 * DEG3, 0.012, MS, { rim: MT, nu: 6, nv: 3, noInner: true });
  }
  // ---- thân áo ----
  const tor = [[0, 0, pz - 0.06], [0, 0, pz + 0.08], [0.01, 0, pz + 0.26], [-0.005, 0, pz + 0.4], [-0.01, 0, pz + 0.49]].map((q, i) => rz(q, i / 4));
  E.loft(tor, AL === 0 ? '#8a6a4a' : HC.tunic, { sub: 3, w: [0.17, 0.158, 0.195, 0.205, 0.12], h: [0.135, 0.125, 0.145, 0.14, 0.09], seg: 14, sec: SEC.sup(14, 2.6), up: [Math.cos(twist), Math.sin(twist), 0], ridges: { n: 6, d: 0.035, p: 5, dark: 0.18 }, cap0: true });
  // vạt quanh hông: da → kim loại theo bậc
  if (AL >= 1) for (let k = -2; k <= 2; k++) { const a = k * 0.55; const c0 = [Math.cos(a) * 0.17, Math.sin(a) * 0.145, pz + 0.02]; const out = [Math.cos(a), Math.sin(a), 0]; E.ext('flap', () => bzPath([[[0, -0.5], [0.0, -0.5], [1, -0.42]], [[1, -0.42], [1.12, 0], [1, 0.42]], [[1, 0.42], [0, 0.5], [0, 0.5]]], 4), 1, 0.2, c0, v3.norm(v3.add([0, 0, -1], v3.mul(out, 0.28))).map((v) => v * (0.15 + AL * 0.012)), [-Math.sin(a) * 0.075, Math.cos(a) * 0.075, 0], v3.mul(out, 0.016), AL >= 3 ? (k ? MS : MSD) : k ? HC.leather : HC.tunicD); }
  const beltPts = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU; return rz([Math.cos(a) * 0.178, Math.sin(a) * 0.14, pz + 0.075], 0.15); });
  E.loft(beltPts, HC.belt, { loop: true, sub: 0, r: 1, w: 0.024, h: 0.04, sec: SEC.sup(8, 3), up: [0, 0, 1] });
  E.ext('buckle', () => [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], 1, 0.25, rz([0.19, 0, pz + 0.075], 0.15), [0, 0, 0.07], rz([0, 0.07, 0]), rz([0.018, 0, 0]), AL >= 1 ? MT : '#8a7a60');
  // ---- giáp ngực ----
  if (AL >= 1) {
    const chestC = rz([0.012, 0, pz + 0.25], 0.7), cfr = frameOf(twist * 0.7);
    const runes = GLW ? (u, v) => (Math.abs(Math.sin(u * 7)) < 0.12 && v > -0.2 && v < 0.8 ? 1 : 0) : null;
    const cp = E.plate(chestC, cfr, 0.17, 0.245, 0.215, -78 * DEG3, 78 * DEG3, -28 * DEG3, 62 * DEG3, 0.028, GLW ? M(PAL.plate, { bump: 0.12, gc: GLW }) : MS, { rim: MSD, nu: 10, nv: 6, noInner: true, glow: runes, shade: (u, v) => 1 + 0.15 * Math.max(0, Math.sin(v)) - 0.12 * Math.pow(Math.abs(Math.sin(u * 2.2)), 10) });
    if (AL >= 2) E.loft(Array.from({ length: 6 }, (_, i) => cp(0, (-22 + i * 15) * DEG3, 1.03)), MSD, { sub: 2, r: 0.016, sec: SEC.keel(6, 0.6, 0.3), up: cfr.F });
    if (AL >= 2) for (const u of [-70, 70]) for (const v of [0, 40]) E.dot(cp(u * DEG3, v * DEG3, 1.04), 0.014, MTd, { flatten: 0.6 });
    E.loft(Array.from({ length: 7 }, (_, i) => cp((-70 + i * (140 / 6)) * DEG3, 60 * DEG3, 1.02)), MT, { sub: 2, r: 0.012, seg: 6, up: [0, 0, 1] });
    // biểu tượng hệ trên ngực (bậc III)
    if (GLW) E.ext('emb' + AV.he, AV.he === 'moc' ? SH.leaf : AV.he === 'thuy' ? SH.fin : SH.tri, 1, 0.2, cp(0, 18 * DEG3, 1.05), [0, 0, 0.07], v3.mul(cfr.S, 0.05), v3.mul(cfr.F, 0.01), M('#ffffff', { e: GLW.map((v) => v * 0.9), out: false }));
  } else {
    // áo vải: khăn quàng cổ
    E.loft(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return rz([Math.cos(a) * 0.13, Math.sin(a) * 0.12, pz + 0.47 - (Math.cos(a) > 0 ? 0.02 : 0)], 1); }), '#a8442e', { loop: true, sub: 0, r: 1, w: 0.04, h: 0.05, seg: 8, ridges: { n: 4, d: 0.15, p: 4, dark: 0.3 } });
  }
  // ---- giáp vai ----
  const shoulders = [];
  for (const s of [-1, 1]) {
    const sc = rz([-0.01, s * 0.255, pz + 0.39], 1);
    shoulders.push(sc);
    if (AL < 1) continue;
    const sfr = frameDir(rz([1, 0, 0]), v3.norm([0, s * 0.5, 1]));
    if (HE_ === 'tho' && AL >= 2) { for (let k = 0; k < 2 + (AL >= 3 ? 1 : 0); k++) E.plate(v3.madd(v3.madd(sc, sfr.U, 0.02 - k * 0.05), sfr.S, s * k * 0.03), sfr, 0.15 - k * 0.005, 0.16, 0.12, -2.2, 2.2, 0, 80 * DEG3, 0.025, ACC, { rim: M('#5a4428'), nu: 10, nv: 3, noInner: true }); }
    else if (AL >= 3) E.plate(v3.madd(sc, sfr.U, -0.04), sfr, 0.15, 0.15, 0.12, 0, TAU, -20 * DEG3, 22 * DEG3, 0.022, MSD, { rim: MT, nu: 12, nv: 2, noInner: true });
    const dp = E.plate(sc, sfr, 0.135 + AL * 0.006, 0.135 + AL * 0.006, 0.115 + (HE_ === 'hoa' && AL >= 3 ? 0.04 : 0), 0, TAU, 12 * DEG3, 90 * DEG3, 0.022, HE_ === 'hoa' && AL >= 3 ? M('#2a201e', { pat: 'rock', ps: 10, e: hex3(PAL.glow).map((v) => v * 0.4) }) : MS, { rim: MSD, nu: 12, nv: 4, noInner: true, lump: HE_ === 'hoa' && AL >= 3 ? (u, v) => 0.05 * Math.sin(u * 6) : null });
    if (HE_ === 'hoa' && AL >= 3) E.blob(dp(0, 88 * DEG3, 1.0), sfr, 0.035, 0.035, 0.012, '#ffb347', { e: hex3(PAL.glow).map((v) => v * 1.1), out: false, pat: 'none' });
    if (HE_ === 'moc' && AL >= 2) E.blob(dp(0.3, 60 * DEG3, 1.0), sfr, 0.08, 0.1, 0.04, ACC, { rough: 0.3, rings: 5, seg: 9 });
    if (AL >= 2) for (let k = 0; k < 3; k++) E.dot(dp((k / 3) * TAU + 0.4, 38 * DEG3, 1.04), 0.013, MTd, { flatten: 0.6 });
    // gai/đồ trang trí vai theo hệ ở bậc III
    if (AL >= 4) {
      const top = dp(0, 70 * DEG3, 1.0), out = v3.norm(v3.add(sfr.U, v3.mul(sfr.S, s * 0.0)));
      if (AV.he === 'bang') for (let k = 0; k < 3; k++) E.shard(dp(k * 1.2 - 1.2, 50 * DEG3, 1), v3.add(dp(k * 1.2 - 1.2, 50 * DEG3, 1.0), [0, s * 0.05, 0.14 - Math.abs(k - 1) * 0.04]), 0.025, M(PAL.trim, { a: 0.85, e: GLW.map((v) => v * 0.3) }));
      else if (AV.he === 'moc') for (let k = 0; k < 3; k++) E.ext('leafS', SH.leaf, 1, 0.18, dp(k * 1.3 - 1.3, 45 * DEG3, 1), [0, s * 0.08, 0.1], [0.05, 0, 0], [0, 0, 0.008], M(PAL.trim));
      else if (AV.he === 'thuy') E.ext('finS', SH.fin, 1, 0.18, top, [-0.2, 0, 0], [0, s * 0.06, 0.15], [0, 0.008, 0], M(PAL.horn, { a: 0.9, pat: 'hide', ps: 14, e: GLW.map((v) => v * 0.2) }));
      else E.spike(top, v3.add(top, [-0.04, s * 0.06, 0.12]), 0.03, AV.he === 'hoa' ? M(PAL.horn, { e: GLW.map((v) => v * 0.25) }) : M(PAL.horn), { bend: [0, s * 0.03, 0] });
    }
  }
  // ---- áo choàng ----
  if (AL >= 1) {
    const anchors = Array.from({ length: CAPE_C }, (_, j) => rz([-0.13 - 0.03 * Math.cos((j / (CAPE_C - 1) - 0.5) * Math.PI), 0.21 - (0.42 * j) / (CAPE_C - 1), pz + 0.44], 1));
    const CP = capeStep(p, anchors, wl, opt.preview ? 1 : 2);
    const capeLen = AL >= 4 ? 1 : AL >= 2 ? 0.92 : 0.8;
    E.surf(CAPE_R, CAPE_C, (t, u) => { const i = Math.round(t * (CAPE_R - 1)), j = Math.round(u * (CAPE_C - 1)); const q = CP[i * CAPE_C + j], a0 = CP[j]; const fold = 0.028 * t * Math.sin(u * Math.PI * 3); return [a0[0] + (q[0] - a0[0]) * capeLen - Math.abs(fold), a0[1] + (q[1] - a0[1]) * capeLen, a0[2] + (q[2] - a0[2]) * capeLen + fold * 0.3]; }, M(PAL.cape, { bump: 0.35, pat: PAL.capePat, ps: PAL.capePs, e: HE_ === 'thuy' && AL >= 2 ? hex3(PAL.glow).map((v) => v * 0.25) : null }), { shade: (t, u) => (1 - 0.22 * Math.pow(Math.abs(Math.sin(u * Math.PI * 3)), 3) * t) * (1 - 0.15 * Math.pow(Math.abs(u - 0.5) * 2, 4)), tl: 2, ul: 2 });
    E.loft(Array.from({ length: CAPE_C }, (_, j) => { const q = CP[(CAPE_R - 1) * CAPE_C + j], a0 = CP[j]; return v3.add(a0, v3.mul(v3.sub(q, a0), capeLen)); }), GLW ? M(PAL.trim, { e: GLW.map((v) => v * 0.5), out: false }) : MT, { sub: 2, r: 0.012, seg: 5, out: false });
    for (const s of [-1, 1]) E.blob(rz([0.06, s * 0.2, pz + 0.43], 1), frameOf(twist + s * 0.4), 0.035, 0.035, 0.035, MT, { rings: 5, seg: 8 });
  }
  // ---- chi tiết chiến lợi phẩm theo hệ ----
  if (HE_ === 'bang' && AL >= 2) {
    // bờm lông sói khoác vai
    E.loft(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU; return rz([Math.cos(a) * 0.2 - 0.01, Math.sin(a) * 0.27, pz + 0.45 - (Math.cos(a) > 0.3 ? 0.03 : 0)], 1); }), ACC, { loop: true, sub: 0, r: 1, w: 0.075, h: 0.07, seg: 8, rough: 0.12 });
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; const b0 = rz([Math.cos(a) * 0.24 - 0.01, Math.sin(a) * 0.31, pz + 0.45], 1); E.spike(b0, v3.add(b0, rz([Math.cos(a) * 0.08, Math.sin(a) * 0.08, -0.07], 1)), 0.035, ACC, { sec: SEC.lens(6), flat: false, seg: 6 }); }
  }
  if (HE_ === 'hoa' && AL >= 3) for (let k = 0; k < 3; k++) { const b0 = rz([-0.18, (k - 1) * 0.09, pz + 0.42 - Math.abs(k - 1) * 0.03], 1); E.ext('finBack', SH.fin, 1, 0.15, b0, rz([-0.16, 0, 0], 1), [0, 0, 0.2 - Math.abs(k - 1) * 0.05], rz([0, 0.012, 0], 1), M(PAL.accent, { e: hex3(PAL.glow).map((v) => v * (AL >= 4 ? 0.7 : 0.4)), pat: 'hide', ps: 12 })); }
  if (HE_ === 'thuy' && AL >= 3) for (let k = 0; k < 4; k++) { const a = Math.PI * 0.6 + (k / 3) * Math.PI * 0.8; const b0 = rz([Math.cos(a) * 0.17, Math.sin(a) * 0.15, pz + 0.04], 0.15); const sw = Math.sin(T0 * 0.08 + k) * 0.03; E.loft([b0, v3.add(b0, [Math.cos(a) * 0.04 + wl[0] * 20, Math.sin(a) * 0.04 + sw, -0.12]), v3.add(b0, [Math.cos(a) * 0.05 + wl[0] * 40, Math.sin(a) * 0.05 + sw * 2, -0.26])], M(PAL.horn, { pat: 'hide', ps: 18, e: hex3(PAL.glow).map((v) => v * 0.2) }), { sub: 3, r: [0.03, 0.02, 0.0], seg: 7 }); }
  if (HE_ === 'tho' && AL >= 3) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const b0 = rz([0.12 - k * 0.12, s * 0.17, pz + 0.05], 0.15); E.loft([b0, v3.add(b0, [0.02, s * 0.03, -0.1]), v3.add(b0, [0.05, s * 0.0, -0.16])], ACC, { sub: 3, r: [0.025, 0.018, 0], sec: SEC.claw(), up: [0, 0, 1], flat: true }); }
  // ---- vũ khí + tay ----
  const hands = [];
  const elemCol = st.elem ? EL_COL[st.elem] : null;
  const glowOf = (col, k) => (col ? hex3(col).map((v) => v * k) : null);
  const chargeGlow = p.state === 'charge' ? CHARGE_COL[lvl] : (p.state === 'atk' && p.atk && p.atk.lvl >= 2 && TG.phase !== 'recover' ? CHARGE_COL[p.atk.lvl] : null);
  const wGlow = glowOf(chargeGlow || elemCol, chargeGlow ? 0.25 + Math.max(lvl, p.atk && p.atk.lvl || 0) * 0.15 : 0.1);
  const placeW = (o, D, Yh, side) => {
    let Y = Yh || (Math.abs(D[2]) > 0.95 ? [1, 0, 0] : v3.norm(v3.cross([0, 0, 1], D)));
    Y = v3.norm(v3.sub(Y, v3.mul(D, v3.dot(Y, D)))); if (side < 0) Y = v3.mul(Y, -1);
    const Z = v3.cross(D, Y);
    const mesh = weaponMesh(w, st.wnode || 'g1');
    placeMesh(HUN_B, mesh.rest, o, D, Y, Z); placeMesh(HUN_B, mesh.blade, o, D, Y, Z, wGlow);
    return mesh;
  };
  let tipInfo = null, mesh = null;
  if (w === 'gs' || w === 'hm') {
    const held = VP.hb > 0.5;
    const G = held ? VP.G : rz(VP.G, 1), D = held ? VP.D : rz(VP.D, 1);
    const o = w === 'gs' ? v3.madd(G, D, -0.07) : v3.madd(G, D, 0.1);
    mesh = placeW(o, D, held ? VP.Y : null, 1);
    if (held) { hands.push({ s: -1, at: G, dir: D }, { s: 1, at: v3.madd(G, D, w === 'gs' ? -0.14 : -0.28), dir: D }); tipInfo = { o, D, len: mesh.len }; }
  } else if (w === 'db') {
    for (const [G, D, Y, s] of [[VP.G, VP.D, VP.Y, -1], [VP.G2, VP.D2, VP.Y2, 1]]) {
      if (!G) continue;
      const Gt = rz(G, 0.6); const Dt = rz(D, 0.6);
      mesh = placeW(Gt, Dt, Y ? rz(Y, 0.6) : null, s);
      hands.push({ s, at: Gt, dir: Dt });
      if (s < 0) tipInfo = { o: Gt, D: Dt, len: mesh.len };
      else if (tipInfo) { tipInfo.o2 = Gt; tipInfo.D2 = Dt; }
    }
  } else if (w === 'bw') {
    const o = [VP.G[0], VP.G[1], VP.G[2] - crouch];
    mesh = placeW(o, [1, 0, 0], [0, 1, 0], 1);
    hands.push({ s: -1, at: v3.add(o, [0.03, 0, -0.085]), dir: [0.2, 0, -1] }, { s: 1, at: v3.add(o, [0.3, 0, -0.02]), dir: [0.2, 0, -1] });
    E.loft([[o[0] + 0.47, o[1] - 0.4, o[2] + 0.035], [o[0] + (p.firing > 8 ? 0.4 : 0.06), o[1], o[2] + 0.06], [o[0] + 0.47, o[1] + 0.4, o[2] + 0.035]], '#e8e0c8', { sub: 0, r: 0.005, seg: 4, out: false });
  }
  // tay: IK; ống tay + bao cổ tay; găng giáp theo bậc
  for (const s of [-1, 1]) {
    const sh = v3.add(shoulders[s > 0 ? 1 : 0], [0, 0, -0.04]);
    let h = hands.find((q) => q.s === s);
    if (!h) { const sw = Math.sin(ph + (s > 0 ? Math.PI : 0)) * 0.12 * mf + (dashing ? -0.12 : 0); h = { at: rz([sw, s * 0.3, pz + 0.04], 1), dir: [0.15, 0, -1] }; }
    const el = ik2(sh, h.at, 0.2, 0.2, [-0.4, s * 0.8, -0.5]);
    E.loft([sh, el, h.at], AL === 0 ? '#8a6a4a' : HC.tunic, { sub: 3, r: [0.062, 0.05, 0.046], seg: 10, bulge: bulgeAt(0.25, 0.15, 0.12), ridges: { n: 3, d: 0.05, tw: 0.3, p: 5, dark: 0.15 } });
    E.loft([v3.lerp(el, h.at, 0.25), v3.lerp(el, h.at, 0.92)], AL >= 2 ? MS : HC.leather, { sub: 0, r: [0.056, 0.052], seg: 10, flat: AL >= 2, sec: AL >= 2 ? SEC.oct() : null, glow: GLW ? (t, a) => (Math.abs(Math.sin(a * 2)) < 0.15 ? 1 : 0) : null, gc: GLW });
    if (AL >= 1) E.loft([v3.lerp(el, h.at, 0.55), v3.lerp(el, h.at, 0.65)], AL >= 2 ? MT : MSD, { sub: 0, r: 0.06, seg: 8, sec: SEC.oct(), flat: true });
    if (AL >= 3) E.blob(el, frameDir(v3.sub(h.at, el)), 0.05, 0.055, 0.055, MS, { rings: 5, seg: 8 });
    if (HE_ === 'moc' && AL >= 3) { const hel = []; const fa = frameDir(v3.sub(h.at, el)); for (let k = 0; k <= 12; k++) { const t = k / 12, a = k * 1.4; hel.push(v3.add(v3.lerp(el, h.at, t), v3.add(v3.mul(fa.S, Math.cos(a) * 0.065), v3.mul(fa.U, Math.sin(a) * 0.065)))); } E.loft(hel, '#2a4a16', { sub: 0, r: 0.011, seg: 5, pat: 'bark', ps: 30 }); for (let k = 2; k < 12; k += 3) E.spike(hel[k], v3.madd(hel[k], v3.norm(v3.sub(hel[k], v3.lerp(el, h.at, k / 12))), 0.04), 0.008, '#d9c9a0', { out: false }); }
    if (HE_ === 'bang' && AL >= 3) for (let k = 0; k < 3; k++) { const p0 = v3.lerp(el, h.at, 0.2 + k * 0.1); E.spike(p0, v3.add(p0, [-0.06, s * 0.03, -0.02]), 0.02, ACC, { sec: SEC.lens(6), flat: false, seg: 6 }); }
    const gd = v3.norm(h.dir), ffr = frameDir(v3.norm(v3.sub(h.at, el)), gd);
    E.blob(v3.madd(h.at, ffr.F, 0.02), ffr, 0.055, 0.048, 0.052, AL >= 4 ? PAL.plateD : HC.glove, { rings: 6, seg: 10, ridges: { n: 4, d: 0.07, p: 6, dark: 0.3 }, front: 1.2, rough: 0.02 });
    E.spike(v3.madd(h.at, ffr.S, s * 0.035), v3.madd(v3.madd(h.at, ffr.S, s * 0.02), ffr.F, 0.06), 0.02, HC.glove, { flat: false, seg: 6 });
  }
  // ---- cổ + đầu ----
  const hTw = twist * 0.4;
  const hz = pz + 0.5;
  E.loft([rz([-0.01, 0, hz - 0.03], 1), rz([0, 0, hz + 0.08], 1)], HC.skin, { sub: 0, r: 0.06, seg: 8 });
  const HF = [Math.cos(hTw), Math.sin(hTw), 0], hfr = frameOf(hTw);
  const HO = (f, s, u) => v3.at([0, 0, hz], hfr, f, s, u);
  E.loft([HO(0.035, 0, 0.04), HO(0.025, 0, 0.12), HO(0.005, 0, 0.24), HO(-0.01, 0, 0.36), HO(-0.02, 0, 0.47), HO(-0.02, 0, 0.55), HO(-0.02, 0, 0.6)], HC.skin, { sub: 2, w: [0.1, 0.215, 0.275, 0.285, 0.26, 0.17, 0.01], h: [0.12, 0.22, 0.27, 0.28, 0.26, 0.17, 0.01], seg: 16, sec: SEC.sup(16, 2.25), up: HF, cap0: true, bump: 0.15, rough: 0 });
  for (const s of [-1, 1]) E.blob(HO(-0.03, s * 0.275, 0.24), frameOf(hTw + s * 0.3), 0.045, 0.025, 0.06, '#e8c39c', { rings: 5, seg: 8 });
  // mắt: nheo lại khi ra đòn
  const squint = TG.phase === 'strike' || TG.phase === 'charge' ? 0.7 : 1;
  for (const s of [-1, 1]) {
    const ec = HO(0.262, s * 0.1, 0.235), n = v3.norm(v3.add(HF, v3.mul(hfr.S, s * 0.32)));
    const outw = v3.norm(v3.add(v3.mul(hfr.S, s), [0, 0, 0.18]));
    const Xe = v3.mul(outw, 0.06), Up = v3.norm(v3.cross(n, outw)); const Ye = v3.mul(Up[2] < 0 ? v3.mul(Up, -1) : Up, 0.06 * 0.62 * squint);
    E.ext('almond', SH.almond, 1, 0.3, ec, Xe, Ye, v3.mul(n, 0.017), '#fbf7f0', { out: false, bump: 0.05 });
    E.blob(v3.madd(v3.madd(ec, n, 0.012), hfr.S, -s * 0.008), frameDir(n), 0.012, 0.032, 0.042 * squint, HC.iris, { out: false, rings: 5, seg: 10, rough: 0 });
    E.dot(v3.add(v3.madd(v3.madd(ec, n, 0.022), hfr.S, -s * 0.018), [0, 0, 0.016 * squint]), 0.009, '#ffffff', { e: [0.6, 0.6, 0.6] });
    E.loft([v3.madd(ec, outw, -0.066), v3.madd(v3.madd(ec, n, 0.01), [0, 0, 1], 0.036 * squint), v3.add(v3.madd(ec, outw, 0.07), [0, 0, 0.018 * squint])], '#2a1408', { sub: 3, r: [0.008, 0.013, 0.006], seg: 6, out: false });
    const bd = squint < 1 ? -0.015 : 0;
    E.loft([HO(0.27, s * 0.035, 0.29 + bd * 1.5), HO(0.262, s * 0.1, 0.305 + bd), HO(0.235, s * 0.165, 0.325)], HC.hair, { sub: 3, r: [0.019, 0.015, 0.005], w: 1, h: 0.55, seg: 8, sec: SEC.lens(8), out: false, up: [0, 0, 1] });
  }
  E.blob(HO(0.29, 0, 0.17), hfr, 0.02, 0.018, 0.022, '#e4b48e', { rings: 5, seg: 8, out: false });
  // miệng: nghiến răng khi ra đòn, mím khi bình thường
  if (squint < 1) E.blob(HO(0.262, 0, 0.098), frameDir(HF), 0.008, 0.04, 0.012, '#f6f0e6', { out: false, rings: 4, seg: 8 });
  E.loft([HO(0.255, -0.035, 0.1), HO(0.268, 0, 0.095), HO(0.255, 0.035, 0.103)], '#7a3a2a', { sub: 2, r: 0.006, seg: 5, out: false });
  for (const s of [-1, 1]) E.blob(HO(0.23, s * 0.17, 0.15), frameDir(v3.add(HF, v3.mul(hfr.S, s * 0.6))), 0.006, 0.035, 0.018, '#f0a090', { out: false, a: 0.5, rings: 4, seg: 8 });
  for (let k = -2; k <= 2; k++) E.spike(HO(0.24, k * 0.06, 0.4), HO(0.285, k * 0.075 + 0.02, 0.32 - Math.abs(k) * 0.01), 0.035, HC.hair, { sec: SEC.lens(6), up: HF, bend: [0, 0, 0.015] });
  for (const s of [-1, 1]) E.spike(HO(0.12, s * 0.27, 0.32), HO(0.16, s * 0.28, 0.15), 0.035, HC.hair, { sec: SEC.lens(6), up: hfr.S });
  // ---- mũ: áo vải = tóc + băng đô; giáp da = mũ da; hệ = mũ giáp, thêm ốp má/sừng/vương miện theo bậc ----
  const hc = [0, 0, hz + 0.3];
  if (AL === 0) {
    const hair = E.plate(hc, hfr, 0.3, 0.3, 0.31, 0, TAU, 25 * DEG3, 90 * DEG3, 0.02, HC.hair, { nu: 14, nv: 4, noInner: true, lump: (u, v) => 0.06 * Math.pow(Math.abs(Math.sin(u * 4)), 3) * Math.cos(v) });
    for (let k = 0; k < 7; k++) { const u = Math.PI + (k - 3) * 0.4; E.spike(hair(u, 50 * DEG3, 0.98), v3.add(hair(u, 20 * DEG3, 1.05), [0, 0, -0.04]), 0.05, HC.hair, { sec: SEC.lens(6), up: [0, 0, 1] }); }
    E.loft(Array.from({ length: 16 }, (_, i) => hair((i / 16) * TAU, 26 * DEG3, 1.06)), '#a8442e', { loop: true, sub: 0, r: 1, w: 0.02, h: 0.04, seg: 6 });
    for (const k of [-1, 1]) E.loft([hair(Math.PI, 26 * DEG3, 1.06), v3.add(hair(Math.PI + k * 0.2, 10 * DEG3, 1.1), [-0.08 + wl[0] * 30, wl[1] * 30, -0.06])], '#a8442e', { sub: 0, r: [0.018, 0.004], seg: 5, sec: SEC.lens(6) });
  } else {
    const domeM = AL >= 2 ? MS : M(PAL.plate, { bump: 0.45 });
    const dome = E.plate(hc, hfr, 0.3, 0.31, 0.31, 0, TAU, 30 * DEG3, 90 * DEG3, 0.03, domeM, { rim: MSD, nu: 16, nv: 4, noInner: true, shade: (u, v) => 1 + 0.12 * Math.sin(v) });
    if (AL >= 2) E.plate(hc, hfr, 0.3, 0.315, 0.32, 52 * DEG3, 308 * DEG3, -38 * DEG3, 33 * DEG3, 0.03, MS, { rim: MT, nu: 12, nv: 3 });
    E.loft(Array.from({ length: 18 }, (_, i) => dome((i / 18) * TAU, 30 * DEG3, 1.07)), AL >= 2 ? MSD : M(PAL.plateD), { loop: true, sub: 0, r: 1, w: 0.03, h: 0.048, sec: SEC.sup(6, 3), up: [0, 0, 1] });
    if (AL >= 2) for (let k = 0; k < 6; k++) E.dot(dome((k / 6) * TAU + 0.2, 30 * DEG3, 1.17), 0.013, MTd, { flatten: 0.7 });
    if (AL >= 3) for (const s of [-1, 1]) E.plate(hc, hfr, 0.32, 0.335, 0.33, s > 0 ? 34 * DEG3 : -76 * DEG3, s > 0 ? 76 * DEG3 : -34 * DEG3, -52 * DEG3, -14 * DEG3, 0.034, MSD, { rim: MT, nu: 3, nv: 4, noInner: true, lump: (u, v) => -0.08 * Math.max(0, -Math.sin(v)) });
    if (AL >= 2) { const ridge = [...Array.from({ length: 5 }, (_, i) => dome(0, (34 + i * 14) * DEG3, 1.06)), ...Array.from({ length: 5 }, (_, i) => dome(Math.PI, (88 - i * 15) * DEG3, 1.06))]; E.loft(ridge, MT, { sub: 2, r: 0.03, w: 0.55, h: 1, sec: SEC.keel(8, 0.7, 0.4), up: (t) => v3.norm(v3.sub(dome(t < 0.5 ? 0 : Math.PI, (34 + 56 * Math.sin(Math.PI * t)) * DEG3, 1), hc)) }); }
    // sừng / mào theo hệ
    const hornLen = AL >= 4 ? 1.35 : AL >= 3 ? 1 : 0.55;
    for (const s of [-1, 1]) {
      const base = dome(s * 90 * DEG3, 42 * DEG3, 1.0), out = hfr.S.map((v) => v * s);
      const P2 = (a, b, c) => v3.add(v3.add(v3.add(base, v3.mul(out, a * hornLen)), [0, 0, b * hornLen]), v3.mul(hfr.F, c * hornLen));
      const he = AV.he;
      if (AL === 1) { E.spike(base, P2(0.12, 0.1, 0), 0.04, HC.bone, {}); continue; }
      if (he === 'bang') { E.shard(base, P2(0.12, 0.3, 0.02), 0.045, M(PAL.horn, { a: 0.85, e: [0.1, 0.25, 0.35] })); if (AL >= 3) { E.ext('ear', SH.ear, 1, 0.2, dome(s * 60 * DEG3, 55 * DEG3, 1.0), v3.mul(v3.norm(v3.add([0, 0, 1], v3.mul(hfr.F, 0.3))), 0.16), v3.mul(hfr.F, 0.08), v3.mul(out, 0.015), ACC); for (let q = 0; q < 2; q++) E.ext('feather', SH.feather, 1, 0.025, dome(s * (110 + q * 15) * DEG3, 35 * DEG3, 1.02), v3.mul(v3.norm(v3.add(v3.mul(hfr.F, -1), v3.add(v3.mul(out, 0.5), [0, 0, 0.6 - q * 0.3]))), 0.3), v3.mul([0, 0, 1], 0.1), v3.mul(out, 0.01), M(q ? '#a8d4ee' : '#e4f2fa', { pat: 'vane', ps: 1 })); } }
      else if (he === 'moc') { if (AL >= 3) { for (const q of [0, 1]) { const tip = P2(0.06 + q * 0.12, 0.32 - q * 0.08, -0.08 - q * 0.04); E.spike(base, tip, 0.035 - q * 0.008, M(PAL.horn, { e: hex3(PAL.glow).map((v) => v * 0.12), pat: 'pebble', ps: 30 }), { bend: v3.add(v3.mul(hfr.F, 0.04), [0, 0, 0.02]), sec: SEC.keel(8, 0.3, 0.9), flat: false }); E.blob(tip, hfr, 0.03, 0.03, 0.026, '#ff8ad8', { e: hex3(PAL.glow).map((v) => v * 0.5), out: false, rough: 0.15, pat: 'none' }); } } else E.loft([base, P2(0.1, 0.12, 0), P2(0.12, 0.28, 0.02)], '#5a4028', { sub: 3, r: [0.03, 0.022, 0.008], seg: 6, rough: 0.12, pat: 'bark', ps: 30 }); }
      else if (he === 'tho') { E.loft([base, P2(0.14, 0.02, -0.04), P2(0.2, -0.06, 0.06), P2(0.16, -0.02, 0.14)], M(PAL.horn, { pat: 'rock', ps: 20 }), { sub: 3, r: [0.06, 0.05, 0.035, 0.0], seg: 8 }); if (AL >= 3) { const c0 = dome(s * 35 * DEG3, -20 * DEG3, 1.08); E.loft([c0, v3.add(c0, v3.add(v3.mul(hfr.F, 0.12), v3.mul(out, 0.06))), v3.add(c0, v3.add(v3.mul(hfr.F, 0.2), v3.mul(out, -0.05)))], ACC, { sub: 4, r: [0.025, 0.02, 0], sec: SEC.claw(), up: [0, 0, 1], flat: true }); } }
      else if (he === 'thuy') E.ext('finHelm', SH.fin, 1, 0.18, base, v3.mul(hfr.F, -0.22 * hornLen), [0, 0, 0.22 * hornLen], v3.mul(out, 0.012), M(PAL.horn, { a: 0.92, pat: 'hide', ps: 14, e: hex3(PAL.glow).map((v) => v * 0.15) }));
      else E.loft(he === 'hoa' ? [base, P2(0.1, 0.05, -0.06), P2(0.18, 0.16, -0.22), P2(0.16, 0.3, -0.36)] : [base, P2(0.1, 0.03, 0), P2(0.2, 0.14, -0.03), P2(0.21, 0.34, 0.05)], he === 'hoa' ? M(PAL.horn, { gc: GLW, pat: 'pebble', ps: 30 }) : HC.bone, { sub: 3, r: [0.07, 0.062, 0.042, 0.0], w: 0.42, h: 1, sec: SEC.hex(), flat: true, up: HF, glow: he === 'hoa' && GLW ? (t) => (t > 0.8 ? 1 : 0) : null });
      E.loft([v3.madd(base, out, -0.01), v3.madd(base, out, 0.05)], MT, { sub: 0, r: [0.072, 0.07], sec: SEC.oct(), flat: true, up: HF });
    }
    if (HE_ === 'tho' && AL >= 3) { const b0 = dome(0, 40 * DEG3, 1.02); E.loft([b0, v3.add(b0, v3.add(v3.mul(hfr.F, 0.12), [0, 0, 0.08])), v3.add(b0, v3.add(v3.mul(hfr.F, 0.16 + AL * 0.03), [0, 0, 0.22 + AL * 0.03]))], M('#5a524c', { pat: 'hammered', ps: 26 }), { sub: 3, r: [0.055, 0.04, 0.0], seg: 10, ridges: { n: 3, d: 0.22, tw: 2.0, p: 2, dark: 0.5 } }); }
    if (HE_ === 'thuy' && AL >= 2) E.ext('finCrest', SH.fin, 1, 0.15, dome(0, 75 * DEG3, 1.02), v3.mul(hfr.F, -0.32), [0, 0, 0.16 + AL * 0.02], v3.mul(hfr.S, 0.012), M(PAL.horn, { a: 0.92, pat: 'hide', ps: 14, e: hex3(PAL.glow).map((v) => v * 0.2) }));
    if (HE_ === 'thuy' && AL >= 3) { const b0 = dome(0, 45 * DEG3, 1.03); const sw = Math.sin(T0 * 0.1) * 0.02; const lp = [b0, v3.add(b0, v3.add(v3.mul(hfr.F, 0.08), [0, sw, 0.16])), v3.add(b0, v3.add(v3.mul(hfr.F, 0.24), [0, sw * 2, 0.18])), v3.add(b0, v3.add(v3.mul(hfr.F, 0.3), [0, sw * 2, 0.08]))]; E.loft(lp, M(PAL.horn, { pat: 'hide', ps: 30 }), { sub: 3, r: [0.016, 0.012, 0.009, 0.008], seg: 6 }); E.blob(v3.add(lp[3], [0, 0, -0.03]), hfr, 0.035, 0.035, 0.04, '#e8fff6', { e: hex3(PAL.glow).map((v) => v * 1.0), out: false, pat: 'none' }); }
    if (HE_ === 'moc' && AL >= 4) for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; const c0 = v3.add(dome(0, 90 * DEG3, 1.0), [0, 0, 0.02]); const dir = [Math.cos(a), Math.sin(a), 0]; E.ext('petal', SH.petal, 1, 0.2, c0, v3.mul(v3.norm(v3.add(dir, [0, 0, 0.7])), 0.13), v3.mul([-Math.sin(a), Math.cos(a), 0], 0.07), [0, 0, 0.01], M('#c24f9e', { e: hex3(PAL.glow).map((v) => v * 0.25) })); }
    // vương miện hệ (bậc III)
    if (GLW) {
      const eM = M(PAL.trim, { e: GLW.map((v) => v * 0.45), out: true });
      if (AV.he === 'hoa') for (let k = -2; k <= 2; k++) E.spike(dome(k * 0.22, 40 * DEG3, 1.04), v3.add(dome(k * 0.22, 40 * DEG3, 1.04), [0.03, k * 0.02, 0.12 - Math.abs(k) * 0.025]), 0.025, eM, { bend: [0, 0, 0.02] });
      else if (AV.he === 'bang') for (let k = -2; k <= 2; k++) E.shard(dome(k * 0.22, 38 * DEG3, 1.04), v3.add(dome(k * 0.22, 38 * DEG3, 1.04), [0.02, k * 0.02, 0.14 - Math.abs(k) * 0.03]), 0.022, M(PAL.trim, { a: 0.85, e: GLW.map((v) => v * 0.4) }));
      else if (AV.he === 'moc') for (let k = -2; k <= 2; k++) E.ext('leafC', SH.leaf, 1, 0.18, dome(k * 0.25, 36 * DEG3, 1.05), [0.02, k * 0.015, 0.11 - Math.abs(k) * 0.02], [0.03, 0, 0], [0.006, 0, 0], eM);
      else if (AV.he === 'tho') E.shard(dome(0, 40 * DEG3, 1.05), v3.add(dome(0, 40 * DEG3, 1.05), [0.03, 0, 0.12]), 0.045, eM);
      else E.dot(dome(0, 36 * DEG3, 1.08), 0.03, '#ffffff', { e: GLW.map((v) => v * 0.9) });
    }
    // chùm lông
    if (AL >= 2) for (let k = -1; k <= 1; k++) { const b0 = dome(Math.PI + k * 0.25, 62 * DEG3, 1.03); const sway = Math.sin(T0 * 0.15 + k) * 0.02; E.loft([b0, v3.add(b0, [-0.08 + wl[0] * 30, k * 0.03 + wl[1] * 30 + sway, 0.08]), v3.add(b0, [-0.2 + wl[0] * 60, k * 0.06 + wl[1] * 60 + sway * 2, 0.02 + wl[2] * 30])], PAL.cape, { sub: 3, r: [0.03, 0.028, 0.0], sec: SEC.lens(6), up: [0, 0, 1] }); }
  }
  // ---- đặt vào thế giới ----
  const lean = (dashing ? 0.32 : moving ? 0.08 : 0) + VP.lean;
  const fr = frameOf(p.face + (VP.spin || 0), -lean);
  const sc = HUN_SCALE, stepW = [Math.cos(p.face) * VP.step * sc, Math.sin(p.face) * VP.step * sc];
  const org = [p.x + stepW[0], p.y + stepW[1], jump];
  xformBuilder(HUN_B, org, v3.mul(fr.F, sc), v3.mul(fr.S, sc), v3.mul(fr.U, sc));
  const hurt = p.hurtFlash ? p.hurtFlash / 20 : 0;
  glRender(HUN_B, { xray: true, alpha: p.iframe ? 0.6 : 1, bias: 0.0012, inf: Math.max(0.014, 1.5 / cam.S), tintAdd: [hurt * 0.7, hurt * 0.08, hurt * 0.05], tint: [1, 1 - hurt * 0.4, 1 - hurt * 0.4] });
  const toW = (q) => [org[0] + (fr.F[0] * q[0] + fr.S[0] * q[1] + fr.U[0] * q[2]) * sc, org[1] + (fr.F[1] * q[0] + fr.S[1] * q[1] + fr.U[1] * q[2]) * sc, org[2] + (fr.F[2] * q[0] + fr.S[2] * q[1] + fr.U[2] * q[2]) * sc];
  // ---- vệt lưỡi 3D theo đúng quỹ đạo vung ----
  if (!opt.preview) {
    const tr = p._trail || (p._trail = []);
    const swinging = (TG.phase === 'strike' || (w === 'db' && p.state === 'atk')) && tipInfo;
    if (swinging) {
      const seg = (o, D) => [toW(v3.madd(o, D, (w === 'hm' ? 0.95 : 0.3))), toW(v3.madd(o, D, tipInfo.len + (w === 'hm' ? 0.12 : 0)))];
      tr.unshift({ a: seg(tipInfo.o, tipInfo.D), b: tipInfo.o2 ? seg(tipInfo.o2, tipInfo.D2) : null, t: W.time });
    }
    while (tr.length && (W.time - tr[tr.length - 1].t > 7 || tr.length > 9)) tr.pop();
    if (tr.length > 1) {
      const col = chargeGlow || elemCol || '#eaf6ff';
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const key of ['a', 'b']) for (let i = 0; i < tr.length - 1; i++) {
        const A = tr[i][key], B = tr[i + 1][key]; if (!A || !B || tr[i].t - tr[i + 1].t > 2) continue;
        const k = 1 - i / (tr.length - 1);
        const q = [A[0], A[1], B[1], B[0]].map((v) => W2S(v[0], v[1], v[2]));
        ctx.fillStyle = rgba(col, 0.42 * k); ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let j = 1; j < 4; j++) ctx.lineTo(q[j][0], q[j][1]); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = `rgba(255,255,255,${0.75 * k})`; ctx.lineWidth = 1.5 + 2.5 * k; ctx.beginPath(); ctx.moveTo(q[1][0], q[1][1]); ctx.lineTo(q[2][0], q[2][1]); ctx.stroke();
      }
      ctx.restore();
    }
  }
  // ---- lớp 2D: vòng nạp, kim cương cấp nạp, trạng thái ----
  if (p.state === 'charge' && tipInfo) {
    const col = CHARGE_COL[lvl]; const tp = toW(v3.madd(tipInfo.o, tipInfo.D, tipInfo.len * 0.85)); const [mx, my] = W2S(tp[0], tp[1], tp[2]); const U = cam.S * HS;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) { const k = ((T0 * (0.025 + lvl * 0.008)) + i / 3) % 1; const r = (1 - k) * (1.5 + lvl * 0.25) * U; ctx.strokeStyle = rgba(col, 0.75 * k); ctx.lineWidth = 2 + k * 3; ctx.beginPath(); ctx.ellipse(mx, my, r, r * 0.55, 0, 0, TAU); ctx.stroke(); }
    const g = ctx.createRadialGradient(mx, my, 0, mx, my, (0.5 + lvl * 0.25) * U); g.addColorStop(0, rgba(col, 0.55)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mx, my, (0.5 + lvl * 0.25) * U, 0, TAU); ctx.fill();
    ctx.restore();
    if (!opt.preview && W.time % (lvl >= 2 ? 2 : 4) === 0) vfx({ k: 'chargeP', cx: tp[0], cy: tp[1], cz: tp[2], a: rand(0, TAU), d: 1.4 + Math.random(), col, life: 24 });
    const [hx, hy] = W2S(p.x, p.y, 2.45);
    for (let i = 0; i < 3; i++) { const on = lvl > i; const px = hx + (i - 1) * 15, py = hy; ctx.fillStyle = on ? CHARGE_COL[i + 1] : 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.moveTo(px, py - 7); ctx.lineTo(px + 6, py); ctx.lineTo(px, py + 7); ctx.lineTo(px - 6, py); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#1a1208'; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  if (opt.preview) return;
  if (p.perfectBuff) glowAt(p.x, p.y, 0.8, 1.0, '#9fffe0', 0.4);
  if (p.drinkT > 0) { const [sx, sy] = W2S(p.x, p.y, 2.4); drawFlask(sx + 18, sy, 10, 0.6 + 0.4 * Math.sin(W.time * 0.3)); }
  const S2 = p.status, ic = [];
  if (S2.poison) ic.push(['Độc', '#b86bff']); if (S2.burn) ic.push(['Bỏng', '#ff8a2e']); if (S2.reverse) ic.push(['Đảo ' + Math.ceil(S2.reverse / 60), '#c58bff']);
  if (S2.para) ic.push(['Tê liệt', '#ffe24a']); if (S2.blind) ic.push(['Mất sáng', '#7aa']); if (S2.frost >= 25) ic.push(['Tê cóng ' + Math.floor(S2.frost / 25), '#9fe3ff']);
  if (ic.length) { const [sx, sy] = W2S(p.x, p.y, 2.7); ic.forEach((t, i) => text(t[0], sx, sy - i * 15, { size: 12, color: t[1], align: 'center', stroke: '#000', sw: 3, bold: true })); }
}
const _drawHunter2D = drawHunter;
drawHunter = function (p, opt = {}) {
  if (!GL.ok || GL.flat || p.dead || GL.hunterFail) return _drawHunter2D(p, opt);
  try { drawHunter3D(p, opt); } catch (e) { console.error(e); GL.hunterFail = true; _drawHunter2D(p, opt); }
};
// vệt chém 2D cũ chỉ dùng khi ở chế độ 2D
const _vfx0 = vfx;
vfx = function (o) { if (o && o.k === 'slash' && GL.ok && !GL.flat && !GL.hunterFail) return; return _vfx0(o); };
