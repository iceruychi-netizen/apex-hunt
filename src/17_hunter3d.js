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
// ---------- ngoại hình nhân vật chính (chọn ở Lều Thay Đồ) ----------
const HAIR_STYLES = [['long', 'Thả dài'], ['pony', 'Đuôi ngựa'], ['braid', 'Tết lệch vai']];
const HAIR_COLS = [['Nâu hạt dẻ', '#4c2a1a', '#6e4026'], ['Đỏ đồng', '#8e3a1c', '#ae5228'], ['Đen tuyền', '#1f1b1d', '#3a3436'], ['Vàng lúa', '#b88a48', '#d8ac64'], ['Bạch kim', '#cfcac2', '#ece8e0']];
const OUTFITS = [['jacket', 'Áo lửng + váy da'], ['coat', 'Áo khoác dài']];
const OUTFIT_COLS = [
  ['Rêu rừng', { main: '#4b5e3a', dark: '#38482b', trim: '#e2cf9a', acc: '#8e2f2a' }],
  ['Mòng két', { main: '#2b6b68', dark: '#1f5250', trim: '#e3c98d', acc: '#c9922f' }],
  ['Đỏ rượu', { main: '#6e2430', dark: '#521a24', trim: '#e2c98a', acc: '#2f5566' }],
  ['Lam đêm', { main: '#2c3b5e', dark: '#1f2a45', trim: '#d8c08a', acc: '#a8442e' }],
];
const LOOK_DEF = { hair: 'long', hc: 0, outfit: 'jacket', oc: 0 };
function lookOf(p) { const L = Object.assign({}, LOOK_DEF, (typeof SAVE !== 'undefined' && SAVE.look) || {}, p.lookOv || {}); return { hair: L.hair, outfit: L.outfit, HC: HAIR_COLS[L.hc] || HAIR_COLS[0], OC: (OUTFIT_COLS[L.oc] || OUTFIT_COLS[0])[1] }; }
const HUN_SCALE = 1.3;
const HUN_HDB = newBuilder();
// chép một builder phụ vào builder chính: thu nhỏ quanh gốc rồi đặt vào tâm mới (giữ nguyên pháp tuyến)
function appendScaled(dst, src, c, k) {
  for (const [d, s] of [[dst.out, src.out], [dst.plain, src.plain], [dst.trans, src.trans]]) {
    if (!s.n) continue; d.grow(s.n); const A = d.a, S = s.a; let j = d.n * FV;
    for (let i = 0; i < s.n * FV; i += FV) { for (let q = 0; q < FV; q++) A[j + q] = S[i + q]; A[j] = c[0] + S[i] * k; A[j + 1] = c[1] + S[i + 1] * k; A[j + 2] = c[2] + S[i + 2] * k; j += FV; }
    d.n += s.n;
  }
}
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
  // ================= NỮ THỢ SĂN v3 — chân dài, tóc/trang phục tuỳ chọn =================
  const SM = p.look === 'smith', BW = SM ? 1.24 : 1, LIFT = SM ? 0.12 : 0.16;
  const LK = lookOf(p), OCc = LK.OC;
  const LG = (g) => (g ? [g[0], g[1], g[2] + LIFT] : g);
  const pz = (SM ? 0.56 : 0.68) + bob - crouch;
  const rest = (!moving && !dashing && p.state === 'free' && !(VP.hb > 0.5 && (w === 'gs' || w === 'hm')) && w !== 'bw') ? 1 : 0;
  p._rest = (p._rest || 0) + (rest - (p._rest || 0)) * (opt.preview ? 1 : 0.08); const RK = SM ? 0 : p._rest;
  const breath = Math.sin(T0 * 0.045) * 0.004;
  const SKIN = SM ? '#d9a07a' : '#f6d3b6';
  const MSK = M(SKIN, { pat: 'skin', bump: 0 }), MSK2 = M(SM ? '#c08460' : '#ecbd9e', { pat: 'skin', bump: 0 });
  const CL = (c, o = {}) => M(c, Object.assign({ pat: 'cloth', ps: 30, bump: 0.02 }, o));
  const LT = (c, o = {}) => M(c, Object.assign({ pat: 'leather', ps: 48, bump: 0.1 }, o));
  const MCO = CL(SM ? '#5a4634' : OCc.main), MCOD = CL(SM ? '#46362a' : OCc.dark), MTR = CL(SM ? '#a08458' : OCc.trim, { out: false }), MACC = CL(OCc.acc);
  const MLEG = CL(SM ? '#3a3028' : '#2a2729'), MBOOT = LT('#5a3922'), MBOOTL = LT('#7e5636'), MCOR = LT('#3a2414'), MSTRAP = LT('#4c2f19'), GOLD = M('#d6b264', { pat: 'hammered', ps: 40, bump: 0.05 });
  const MSKIRT = LT('#5e3c24'), MBL = CL('#e8dcc4');
  const HAIRC = SM ? ['#3a3530', '#4a443e'] : [LK.HC[1], LK.HC[2]];
  const MH = M(HAIRC[0], { pat: 'hair', ps: 70, bump: 0 }), MHV = M(HAIRC[0], { pat: 'hairv', ps: 70, bump: 0 }), MH2 = M(HAIRC[1], { pat: 'hair', ps: 70, bump: 0 });
  // ---- thân: mặt cắt theo độ cao (z so với hông, tâm trước/sau, nửa rộng, nửa dày) ----
  const TST = SM
    ? [[-0.1, 0, 0.15, 0.12], [-0.02, 0, 0.165, 0.13], [0.06, 0.004, 0.165, 0.135], [0.13, 0.01, 0.17, 0.14], [0.21, 0.016, 0.19, 0.15], [0.27, 0.012, 0.205, 0.145], [0.33, -0.004, 0.2, 0.12], [0.365, -0.01, 0.13, 0.085], [0.39, -0.01, 0.06, 0.05]]
    : [[-0.1, 0, 0.094, 0.075], [-0.035, 0, 0.115, 0.086], [0.03, 0.003, 0.104, 0.08], [0.1, 0.008, 0.084, 0.068], [0.165, 0.017, 0.097, 0.083 + breath], [0.225, 0.012, 0.115, 0.081 + breath], [0.28, -0.004, 0.124, 0.07], [0.31, -0.01, 0.088, 0.056], [0.335, -0.01, 0.042, 0.036]];
  const ZT = TST[TST.length - 1][0];
  const TSI = (z) => { const zz = z - pz; let i = 0; while (i < TST.length - 2 && TST[i + 1][0] < zz) i++; const A = TST[i], B = TST[i + 1], t = clamp((zz - A[0]) / (B[0] - A[0]), 0, 1); return [A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t, A[3] + (B[3] - A[3]) * t]; };
  const twK = (z) => clamp((z - pz + 0.1) / 0.45, 0, 1);
  const hipSh = RK * 0.014;
  const rzT = (q, z) => { const k = twK(z); const q2 = rz(q, k); return [q2[0], q2[1] + hipSh * (1 - k), q2[2]]; };
  const TS = (z, a, m = 0.006) => { const [cx, w0, h0] = TSI(z); const ca = Math.cos(a), sa = Math.sin(a); const e = 2 / 2.4, sx = Math.sign(ca) * Math.pow(Math.abs(ca), e), sy = Math.sign(sa) * Math.pow(Math.abs(sa), e); return rzT([cx + sx * (h0 + m), sy * (w0 + m), z], z); };
  const tpart = (z0, z1, mat, pad, o = {}) => { const n = 8, zs = Array.from({ length: n }, (_, i) => z0 + ((z1 - z0) * i) / (n - 1)), S = zs.map(TSI); E.loft(zs.map((z, i) => rzT([S[i][0], 0, z], z)), mat, Object.assign({ sub: 0, w: S.map((q) => q[1] + pad), h: S.map((q) => q[2] + pad), r: 1, seg: 22, sec: SEC.sup(22, 2.4), up: [Math.cos(twist), Math.sin(twist), 0], cap0: false, cap1: false }, o)); };
  const ring = (z, pad, mat, r = 0.0045, tilt = 0) => E.loft(Array.from({ length: 22 }, (_, i) => TS(z + tilt * Math.sin((i / 22) * TAU), (i / 22) * TAU, pad)), mat, { loop: true, sub: 0, r, seg: 5 });
  // ---- chân: thon dài, ủng cao dưới gối ----
  const knees = {};
  for (const s of [-1, 1]) {
    const phs = ph + (s > 0 ? Math.PI : 0), st0 = VP.stance * (s > 0 ? 0.14 : -0.12);
    const relax = s < 0 ? RK : 0; // chân phải chùng nhẹ khi đứng nghỉ
    const fx = Math.sin(phs) * 0.22 * mf + (dashing ? -0.12 : 0) + st0 + relax * 0.05, fz = Math.max(0, Math.cos(phs)) * 0.11 * mf + relax * 0.02;
    const hip = [0, s * 0.06 * BW + hipSh, pz - 0.03], ank = [fx, s * (0.074 + VP.stance * 0.03 + crouch * 0.5) * BW + hipSh * 0.3 - relax * 0.012 * s, 0.075 + fz];
    const L1 = SM ? 0.25 : 0.31, L2 = SM ? 0.25 : 0.3;
    const knee = ik2(hip, ank, L1, L2, [1, s * 0.08 - relax * s * 0.25, 0.06]); knees[s] = knee;
    E.loft([hip, v3.lerp(hip, knee, 0.4), knee], MLEG, { sub: 3, r: [0.06 * BW, 0.053 * BW, 0.038 * BW], seg: 14, up: [1, 0, 0] });
    E.loft([knee, v3.lerp(knee, ank, 0.32), v3.lerp(knee, ank, 0.75), ank], MLEG, { sub: 3, r: [0.037 * BW, 0.043 * BW, 0.033 * BW, 0.027 * BW], seg: 14, up: [1, 0, 0] });
    const bl = (k) => v3.lerp(ank, knee, k);
    const bootM = AL >= 2 ? M(PAL.plateD, { pat: PAL.pat, ps: PAL.ps * 1.6, e: crackE, bump: 0.15 }) : MBOOT;
    E.loft([bl(0.86), bl(0.62), bl(0.3), bl(0.0)], bootM, { sub: 3, r: [0.047 * BW, 0.048 * BW, 0.04 * BW, 0.034 * BW], seg: 14, up: [1, 0, 0] });
    E.loft([bl(0.95), bl(0.82)], AL >= 2 ? M(PAL.trim, { bump: 0.05 }) : MBOOTL, { sub: 0, r: [0.055 * BW, 0.051 * BW], seg: 14, up: [1, 0, 0] });
    for (const k of [0.24, 0.5]) { E.loft([bl(k - 0.025), bl(k + 0.025)], MCOR, { sub: 0, r: (k < 0.3 ? 0.0425 : 0.047) * BW, seg: 14, up: [1, 0, 0] }); E.dot(v3.add(bl(k), [0.004, s * 0.044 * BW, 0]), 0.008, GOLD, { flatten: 0.6 }); }
    if (AL >= 3) E.plate(v3.add(knee, [0.028, 0, 0.012]), frameDir([1, 0, -0.2], [0, 0, 1]), 0.034, 0.042, 0.045, -1.2, 1.2, -60 * DEG3, 60 * DEG3, 0.011, MSD, { rim: MT, nu: 5, nv: 3, noInner: true });
    const heel = v3.add(ank, [-0.04, 0, -0.046]), toe = v3.add(ank, [0.108, 0, -0.054]);
    E.loft([heel, v3.add(ank, [0.03, 0, -0.024]), toe], AL >= 2 ? M(PAL.plateD, { bump: 0.1 }) : MBOOT, { sub: 3, r: [0.036, 0.04, 0.024], w: 1, h: 0.8, sec: SEC.sup(12, 3), up: [0, 0, 1], cap0: true });
    E.loft([v3.add(heel, [-0.004, 0, -0.027]), v3.add(toe, [0.008, 0, -0.022])], '#1c130b', { sub: 0, r: [0.039, 0.027], w: 1.05, h: 0.24, sec: SEC.sup(12, 3.5), up: [0, 0, 1], bump: 0.05 });
    if (AL >= 4) E.plate(v3.add(ank, [0.055, 0, -0.01]), frameOf(0, -0.3), 0.046, 0.04, 0.03, -1.3, 1.3, 0, 80 * DEG3, 0.009, MS, { rim: MT, nu: 6, nv: 3, noInner: true });
  }
  // ---- thân + trang phục ----
  const isJ = !SM && LK.outfit === 'jacket';
  if (SM) {
    tpart(pz - 0.1, pz + ZT, MCO, 0, { cap0: true, cap1: true });
    E.surf(5, 5, (t, u) => rz([0.17 + t * 0.03, (u - 0.5) * 0.3, pz + 0.33 - t * 0.55], 0.5), LT('#6a4a2a'), { tl: 2, ul: 2 });
  } else {
    tpart(pz - 0.1, pz + 0.07, MLEG, 0, { cap0: true });
    if (isJ) {
      // áo ôm tới hông, nẹp viền + cúc
      tpart(pz + 0.035, pz + ZT, MCO, 0.006, { cap1: true });
      ring(pz + 0.04, 0.009, MTR, 0.0055);
      for (let k = 0; k < 4; k++) E.dot(TS(pz + 0.27 - k * 0.05, 0.0, 0.009), 0.0058, GOLD, { flatten: 0.5 });
      // khăn quàng quanh cổ + nút thắt + hai đuôi khăn bay
      E.loft(Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * TAU; return rzT([-0.006 + Math.cos(a) * 0.044, Math.sin(a) * 0.05, pz + 0.333 - Math.max(0, Math.cos(a)) * 0.014], pz + 0.33); }), MACC, { loop: true, sub: 0, r: 0.017, w: 1, h: 0.75, seg: 10 });
      const kn = rzT([0.03, 0.03, pz + 0.317], pz + 0.32);
      E.blob(kn, frameOf(twist + 0.6), 0.016, 0.016, 0.015, MACC, { rings: 6, seg: 10, rough: 0 });
      for (const q of [0, 1]) { const sw = Math.sin(T0 * 0.09 + q * 1.3) * 0.01; const t1 = v3.add(kn, [0.022 + wl[0] * 12, 0.004 + q * 0.014 + wl[1] * 12 + sw, -0.045]), t2 = v3.add(kn, [0.03 + wl[0] * 30, 0.008 + q * 0.024 + wl[1] * 30 + sw * 2, -0.095 + q * 0.018]); E.loft([kn, t1, t2], MACC, { sub: 3, r: [0.011, 0.013, 0.012], w: 1.4, h: 0.4, seg: 8, sec: SEC.sup(8, 3), up: [1, 0, 0] }); }
      // thắt lưng trễ hông + túi + dao găm
      const bz = pz + 0.035;
      E.loft(Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * TAU; return TS(bz + 0.018 * Math.sin(a), a, 0.012); }), MSTRAP, { loop: true, sub: 0, r: 1, w: 0.008, h: 0.022, seg: 6, sec: SEC.sup(6, 3), up: [0, 0, 1] });
      E.ext('buckle', () => [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], 1, 0.25, TS(bz - 0.005, -0.3, 0.02), [0, 0, 0.034], rzT([0, 0.03, 0], bz), rzT([0.008, 0, 0], bz), GOLD);
      for (const s of [-1, 1]) { const pc = TS(bz - 0.025 + s * 0.012, s * 1.45, 0.03); const fr2 = frameOf(twist * twK(bz) + s * 1.45); E.blob(pc, fr2, 0.024, 0.032, 0.03, LT('#6a4426'), { rings: 6, seg: 10, rough: 0 }); E.blob(v3.add(pc, [0, 0, 0.022]), fr2, 0.027, 0.035, 0.01, LT('#4c2f19'), { rings: 5, seg: 10, rough: 0 }); E.dot(v3.madd(v3.add(pc, [0, 0, 0.015]), fr2.F, 0.026), 0.005, GOLD, { flatten: 0.6 }); }
      { const d0 = TS(bz - 0.02, -2.2, 0.025); E.loft([d0, v3.add(d0, rzT([-0.02, -0.008, -0.1], bz))], LT('#3a2414'), { sub: 0, r: [0.012, 0.007], w: 1.5, h: 0.6, seg: 6, up: [1, 0, 0] }); E.loft([d0, v3.add(d0, rzT([0.01, 0.003, 0.045], bz))], LT('#6a4a2a'), { sub: 0, r: 0.008, seg: 6 }); E.dot(v3.add(d0, rzT([0.012, 0.004, 0.05], bz)), 0.008, GOLD); }
      // váy da xẻ trước: trước ngắn, sau dài
      const R6 = 6, C6 = 19, a0 = 0.26, a1 = TAU - 0.26;
      const skirt = (t, u) => {
        const a = a0 + (a1 - a0) * u, ca = Math.cos(a), sa = Math.sin(a), z0 = bz + 0.018 * sa - 0.004, [cx, w0, h0] = TSI(z0);
        const len = 0.16 + 0.12 * (1 - ca) / 2, fl = 1 + 0.3 * Math.sqrt(t), kn2 = knees[sa >= 0 ? 1 : -1];
        const push = kn2 ? kn2[0] * t * 0.8 * (0.4 + 0.6 * Math.abs(ca)) : 0, sw = Math.sin(T0 * 0.07 + u * 4) * 0.006 * t;
        return rzT([cx + ca * (h0 + 0.016) * fl + push + wl[0] * 50 * t * t + sw, sa * (w0 + 0.016) * fl + wl[1] * 50 * t * t, z0 - len * t], z0);
      };
      E.surf(R6, C6, skirt, MSKIRT, { shade: (t, u) => 1 - 0.18 * Math.pow(Math.abs(Math.sin(u * Math.PI * 6)), 2) * t, tl: 2, ul: 4 });
      E.loft(Array.from({ length: C6 }, (_, j) => skirt(1, j / (C6 - 1))), MTR, { sub: 2, r: 0.0055, seg: 6 });
    } else {
      // áo khoác dài + corset + vạt dài
      tpart(pz + 0.04, pz + ZT, MCO, 0.005, { cap1: true });
      const clos = (zz) => 0.6 * clamp((zz - 0.13) / 0.2, 0, 1) - 0.1;
      E.loft([0.32, 0.29, 0.25, 0.21, 0.17, 0.14].map((zz) => TS(pz + zz, clos(zz), 0.007)), MTR, { sub: 2, r: 0.0068, w: 1.6, h: 0.5, seg: 6, up: [0, 0, 1] });
      for (let k = 0; k < 4; k++) { const zz = 0.29 - k * 0.045; E.dot(TS(pz + zz, clos(zz) - 0.16, 0.009), 0.0058, GOLD, { flatten: 0.5 }); }
      const strapPts = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * TAU; return TS(pz + 0.18 + 0.1 * Math.sin(a), a, 0.012); });
      E.loft(strapPts, MSTRAP, { loop: true, sub: 0, r: 0.009, w: 0.55, h: 1.7, seg: 6, up: [0, 0, 1] });
      { const zA = pz + 0.05, zB = pz + 0.13; tpart(zA, zB, MCOR, 0.012); ring(zA, 0.015, MTR); ring(zB, 0.015, MTR);
        for (let k = 0; k < 3; k++) { const z0 = zA + 0.013 + k * 0.022; for (const sd of [-1, 1]) E.loft([TS(z0, sd * 0.14, 0.016), TS(z0 + 0.02, -sd * 0.14, 0.016)], MTR, { sub: 0, r: 0.0026, seg: 4, out: false }); }
        for (const s of [-1, 1]) { const pc = TS(pz + 0.06, s * 1.35, 0.034); const fr2 = frameOf(twist * twK(pz + 0.06) + s * 1.35); E.blob(pc, fr2, 0.024, 0.032, 0.03, LT('#6a4426'), { rings: 6, seg: 10, rough: 0 }); E.blob(v3.add(pc, [0, 0, 0.023]), fr2, 0.027, 0.035, 0.01, LT('#4c2f19'), { rings: 5, seg: 10, rough: 0 }); } }
      const R6 = 6, C6 = 15, a0 = 0.42, a1 = TAU - 0.42, len = 0.36;
      const skirt = (t, u) => {
        const a = a0 + (a1 - a0) * u, z0 = pz + 0.05, [cx, w0, h0] = TSI(z0), sa = Math.sin(a), ca = Math.cos(a);
        const fl = 1 + 0.36 * Math.sqrt(t), kn2 = knees[sa >= 0 ? 1 : -1];
        const push = kn2 ? kn2[0] * t * 0.85 * (0.4 + 0.6 * Math.abs(ca)) : 0, sw = Math.sin(T0 * 0.07 + u * 4) * 0.008 * t;
        return rzT([cx + ca * (h0 + 0.015) * fl + push + wl[0] * 55 * t * t + sw, sa * (w0 + 0.015) * fl + wl[1] * 55 * t * t, z0 - len * t + Math.max(0, -ca) * 0.012 * t], z0);
      };
      E.surf(R6, C6, skirt, MCO, { shade: (t, u) => 1 - 0.16 * Math.pow(Math.abs(Math.sin(u * Math.PI * 5)), 2) * t, tl: 2, ul: 4 });
      E.loft(Array.from({ length: C6 }, (_, j) => skirt(1, j / (C6 - 1))), MTR, { sub: 2, r: 0.0065, seg: 6 });
      for (const u of [0, 1]) E.loft(Array.from({ length: R6 }, (_, i) => skirt(i / (R6 - 1), u)), MTR, { sub: 2, r: 0.006, seg: 6 });
      // cổ đứng
      { const z0 = pz + 0.31, z1 = pz + 0.348; E.loft([rzT([-0.012, 0, z0], z0), rzT([-0.008, 0, z1], z1)], MCO, { sub: 0, w: [0.052, 0.047], h: [0.047, 0.043], r: 1, seg: 16, sec: SEC.sup(16, 2.2), up: [Math.cos(twist), Math.sin(twist), 0], cap0: false, cap1: false });
        E.loft(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TAU; return rzT([-0.008 + Math.cos(a) * 0.046, Math.sin(a) * 0.05, z1], z1); }), MTR, { loop: true, sub: 0, r: 0.0042, seg: 5 }); }
    }
  }
  // tassets kim loại cho giáp bậc cao
  if (AL >= 3) for (let k = -2; k <= 2; k++) { const a = k * 0.62; const c0 = [Math.cos(a) * 0.122 * BW, Math.sin(a) * 0.104 * BW, pz + 0.03]; const out = [Math.cos(a), Math.sin(a), 0]; E.ext('flap', () => bzPath([[[0, -0.5], [0.0, -0.5], [1, -0.42]], [[1, -0.42], [1.12, 0], [1, 0.42]], [[1, 0.42], [0, 0.5], [0, 0.5]]], 4), 1, 0.2, rz(c0, 0.2), rz(v3.norm(v3.add([0, 0, -1], v3.mul(out, 0.32))).map((v) => v * (0.13 + AL * 0.01)), 0.2), rz([-Math.sin(a) * 0.05, Math.cos(a) * 0.05, 0], 0.2), rz(v3.mul(out, 0.012), 0.2), k ? MS : MSD); }
  // ---- giáp ngực ----
  if (AL >= 1) {
    const chestC = rz([0.016, 0, pz + 0.19], 0.7), cfr = frameOf(twist * 0.7);
    const runes = GLW ? (u, v) => (Math.abs(Math.sin(u * 7)) < 0.12 && v > -0.2 && v < 0.8 ? 1 : 0) : null;
    const cp = E.plate(chestC, cfr, 0.1 * BW, 0.136 * BW, 0.125, -74 * DEG3, 74 * DEG3, -32 * DEG3, 56 * DEG3, 0.015, GLW ? M(PAL.plate, { bump: 0.1, gc: GLW }) : MS, { rim: MSD, nu: 12, nv: 7, noInner: true, glow: runes, shade: (u, v) => 1 + 0.15 * Math.max(0, Math.sin(v)) - 0.12 * Math.pow(Math.abs(Math.sin(u * 2.2)), 10) });
    if (AL >= 2) E.loft(Array.from({ length: 6 }, (_, i) => cp(0, (-24 + i * 14) * DEG3, 1.03)), MSD, { sub: 2, r: 0.0095, sec: SEC.keel(6, 0.6, 0.3), up: cfr.F });
    if (AL >= 2) for (const u of [-64, 64]) for (const v of [0, 34]) E.dot(cp(u * DEG3, v * DEG3, 1.04), 0.0075, MTd, { flatten: 0.6 });
    E.loft(Array.from({ length: 7 }, (_, i) => cp((-66 + i * 22) * DEG3, 54 * DEG3, 1.02)), MT, { sub: 2, r: 0.0065, seg: 6, up: [0, 0, 1] });
    if (GLW) E.ext('emb' + AV.he, AV.he === 'moc' ? SH.leaf : AV.he === 'thuy' ? SH.fin : SH.tri, 1, 0.2, cp(0, 14 * DEG3, 1.05), [0, 0, 0.042], v3.mul(cfr.S, 0.03), v3.mul(cfr.F, 0.007), M('#ffffff', { e: GLW.map((v) => v * 0.9), out: false }));
  }
  // ---- vai ----
  const shoulders = [];
  for (const s of [-1, 1]) {
    const sc = rz([-0.01, s * 0.142 * BW, pz + 0.282 + (s > 0 ? RK * 0.006 : -RK * 0.006)], 1);
    shoulders.push(sc);
    if (AL < 1) continue;
    const sfr = frameDir(rz([1, 0, 0]), v3.norm([0, s * 0.5, 1]));
    const k7 = 0.6;
    if (HE_ === 'tho' && AL >= 2) { for (let k = 0; k < 2 + (AL >= 3 ? 1 : 0); k++) E.plate(v3.madd(v3.madd(sc, sfr.U, 0.014 - k * 0.03), sfr.S, s * k * 0.017), sfr, 0.09 - k * 0.004, 0.094, 0.073, -2.2, 2.2, 0, 80 * DEG3, 0.015, ACC, { rim: M('#5a4428'), nu: 10, nv: 3, noInner: true }); }
    else if (AL >= 3) E.plate(v3.madd(sc, sfr.U, -0.024), sfr, 0.09, 0.09, 0.073, 0, TAU, -20 * DEG3, 22 * DEG3, 0.014, MSD, { rim: MT, nu: 12, nv: 2, noInner: true });
    const dp = E.plate(v3.madd(sc, sfr.U, 0.006), sfr, (0.135 + AL * 0.006) * k7, (0.135 + AL * 0.006) * k7, (0.115 + (HE_ === 'hoa' && AL >= 3 ? 0.04 : 0)) * k7, 0, TAU, 12 * DEG3, 90 * DEG3, 0.014, HE_ === 'hoa' && AL >= 3 ? M('#2a201e', { pat: 'rock', ps: 10, e: hex3(PAL.glow).map((v) => v * 0.4) }) : MS, { rim: MSD, nu: 14, nv: 5, noInner: true, lump: HE_ === 'hoa' && AL >= 3 ? (u, v) => 0.05 * Math.sin(u * 6) : null });
    if (HE_ === 'hoa' && AL >= 3) E.blob(dp(0, 88 * DEG3, 1.0), sfr, 0.021, 0.021, 0.008, '#ffb347', { e: hex3(PAL.glow).map((v) => v * 1.1), out: false, pat: 'none' });
    if (HE_ === 'moc' && AL >= 2) E.blob(dp(0.3, 60 * DEG3, 1.0), sfr, 0.046, 0.06, 0.024, ACC, { rough: 0.3, rings: 5, seg: 9 });
    if (AL >= 2) for (let k = 0; k < 3; k++) E.dot(dp((k / 3) * TAU + 0.4, 38 * DEG3, 1.04), 0.0075, MTd, { flatten: 0.6 });
    if (AL >= 4) {
      const top = dp(0, 70 * DEG3, 1.0);
      if (AV.he === 'bang') for (let k = 0; k < 3; k++) E.shard(dp(k * 1.2 - 1.2, 50 * DEG3, 1), v3.add(dp(k * 1.2 - 1.2, 50 * DEG3, 1.0), [0, s * 0.03, 0.085 - Math.abs(k - 1) * 0.026]), 0.015, M(PAL.trim, { a: 0.85, e: GLW.map((v) => v * 0.3) }));
      else if (AV.he === 'moc') for (let k = 0; k < 3; k++) E.ext('leafS', SH.leaf, 1, 0.18, dp(k * 1.3 - 1.3, 45 * DEG3, 1), [0, s * 0.047, 0.06], [0.03, 0, 0], [0, 0, 0.006], M(PAL.trim));
      else if (AV.he === 'thuy') E.ext('finS', SH.fin, 1, 0.18, top, [-0.12, 0, 0], [0, s * 0.036, 0.09], [0, 0.006, 0], M(PAL.horn, { a: 0.9, pat: 'hide', ps: 14, e: GLW.map((v) => v * 0.2) }));
      else E.spike(top, v3.add(top, [-0.026, s * 0.036, 0.074]), 0.018, AV.he === 'hoa' ? M(PAL.horn, { e: GLW.map((v) => v * 0.25) }) : M(PAL.horn), { bend: [0, s * 0.017, 0] });
    }
  }
  // ---- áo choàng (giáp) ----
  if (AL >= 1) {
    const anchors = Array.from({ length: CAPE_C }, (_, j) => rz([-0.075 - 0.02 * Math.cos((j / (CAPE_C - 1) - 0.5) * Math.PI), (0.13 - (0.26 * j) / (CAPE_C - 1)) * BW, pz + 0.305], 1));
    const CP = capeStep(p, anchors, wl, opt.preview ? 1 : 2);
    const capeLen = AL >= 4 ? 1.12 : AL >= 2 ? 1.04 : 0.92;
    E.surf(CAPE_R, CAPE_C, (t, u) => { const i = Math.round(t * (CAPE_R - 1)), j = Math.round(u * (CAPE_C - 1)); const q = CP[i * CAPE_C + j], a0 = CP[j]; const fold = 0.02 * t * Math.sin(u * Math.PI * 3); return [a0[0] + (q[0] - a0[0]) * capeLen - Math.abs(fold), a0[1] + (q[1] - a0[1]) * capeLen, a0[2] + (q[2] - a0[2]) * capeLen + fold * 0.3]; }, M(PAL.cape, { bump: 0.15, pat: PAL.capePat, ps: PAL.capePs, e: HE_ === 'thuy' && AL >= 2 ? hex3(PAL.glow).map((v) => v * 0.25) : null }), { shade: (t, u) => (1 - 0.22 * Math.pow(Math.abs(Math.sin(u * Math.PI * 3)), 3) * t) * (1 - 0.15 * Math.pow(Math.abs(u - 0.5) * 2, 4)), tl: 2, ul: 2 });
    E.loft(Array.from({ length: CAPE_C }, (_, j) => { const q = CP[(CAPE_R - 1) * CAPE_C + j], a0 = CP[j]; return v3.add(a0, v3.mul(v3.sub(q, a0), capeLen)); }), GLW ? M(PAL.trim, { e: GLW.map((v) => v * 0.5), out: false }) : MT, { sub: 2, r: 0.0075, seg: 5, out: false });
    for (const s of [-1, 1]) E.blob(rz([0.04, s * 0.112 * BW, pz + 0.3], 1), frameOf(twist + s * 0.4), 0.019, 0.019, 0.019, MT, { rings: 5, seg: 8 });
  }
  // ---- chi tiết chiến lợi phẩm theo hệ ----
  if (HE_ === 'bang' && AL >= 2) {
    E.loft(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU; return rz([Math.cos(a) * 0.106 - 0.01, Math.sin(a) * 0.146, pz + 0.318 - (Math.cos(a) > 0.3 ? 0.02 : 0)], 1); }), ACC, { loop: true, sub: 0, r: 1, w: 0.032, h: 0.028, seg: 8, rough: 0.1 });
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; const b0 = rz([Math.cos(a) * 0.128 - 0.01, Math.sin(a) * 0.17, pz + 0.318], 1); E.spike(b0, v3.add(b0, rz([Math.cos(a) * 0.034, Math.sin(a) * 0.034, -0.034], 1)), 0.015, ACC, { sec: SEC.lens(6), flat: false, seg: 6 }); }
  }
  if (HE_ === 'hoa' && AL >= 3) for (let k = 0; k < 3; k++) { const b0 = rz([-0.095, (k - 1) * 0.058, pz + 0.3 - Math.abs(k - 1) * 0.02], 1); E.ext('finBack', SH.fin, 1, 0.15, b0, rz([-0.095, 0, 0], 1), [0, 0, 0.12 - Math.abs(k - 1) * 0.03], rz([0, 0.008, 0], 1), M(PAL.accent, { e: hex3(PAL.glow).map((v) => v * (AL >= 4 ? 0.7 : 0.4)), pat: 'hide', ps: 12 })); }
  if (HE_ === 'thuy' && AL >= 3) for (let k = 0; k < 4; k++) { const a = Math.PI * 0.6 + (k / 3) * Math.PI * 0.8; const b0 = rz([Math.cos(a) * 0.118, Math.sin(a) * 0.104, pz + 0.02], 0.15); const sw = Math.sin(T0 * 0.08 + k) * 0.025; E.loft([b0, v3.add(b0, [Math.cos(a) * 0.03 + wl[0] * 20, Math.sin(a) * 0.03 + sw, -0.11]), v3.add(b0, [Math.cos(a) * 0.04 + wl[0] * 40, Math.sin(a) * 0.04 + sw * 2, -0.24])], M(PAL.horn, { pat: 'hide', ps: 18, e: hex3(PAL.glow).map((v) => v * 0.2) }), { sub: 3, r: [0.019, 0.013, 0.0], seg: 7 }); }
  if (HE_ === 'tho' && AL >= 3) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const b0 = rz([0.08 - k * 0.08, s * 0.118, pz + 0.02], 0.15); E.loft([b0, v3.add(b0, [0.015, s * 0.022, -0.08]), v3.add(b0, [0.035, 0, -0.13])], ACC, { sub: 3, r: [0.016, 0.011, 0], sec: SEC.claw(), up: [0, 0, 1], flat: true }); }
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
    const G = held ? LG(VP.G) : rz(LG(VP.G), 1), D = held ? VP.D : rz(VP.D, 1);
    const o = w === 'gs' ? v3.madd(G, D, -0.07) : v3.madd(G, D, 0.1);
    mesh = placeW(o, D, held ? VP.Y : null, 1);
    if (held) { hands.push({ s: -1, at: G, dir: D }, { s: 1, at: v3.madd(G, D, w === 'gs' ? -0.14 : -0.28), dir: D }); tipInfo = { o, D, len: mesh.len }; }
  } else if (w === 'db') {
    for (const [G0, D, Y, s] of [[VP.G, VP.D, VP.Y, -1], [VP.G2, VP.D2, VP.Y2, 1]]) {
      if (!G0) continue;
      const Gt = rz(LG(G0), 0.6); const Dt = rz(D, 0.6);
      mesh = placeW(Gt, Dt, Y ? rz(Y, 0.6) : null, s);
      hands.push({ s, at: Gt, dir: Dt });
      if (s < 0) tipInfo = { o: Gt, D: Dt, len: mesh.len };
      else if (tipInfo) { tipInfo.o2 = Gt; tipInfo.D2 = Dt; }
    }
  } else if (w === 'bw') {
    const o = [VP.G[0], VP.G[1], VP.G[2] + LIFT - crouch];
    mesh = placeW(o, [1, 0, 0], [0, 1, 0], 1);
    hands.push({ s: -1, at: v3.add(o, [0.03, 0, -0.085]), dir: [0.2, 0, -1] }, { s: 1, at: v3.add(o, [0.3, 0, -0.02]), dir: [0.2, 0, -1] });
    E.loft([[o[0] + 0.47, o[1] - 0.4, o[2] + 0.035], [o[0] + (p.firing > 8 ? 0.4 : 0.06), o[1], o[2] + 0.06], [o[0] + 0.47, o[1] + 0.4, o[2] + 0.035]], '#e8e0c8', { sub: 0, r: 0.005, seg: 4, out: false });
  }
  // tay liền mạch vai → cổ tay; bàn tay có ngón
  for (const s of [-1, 1]) {
    const sh = shoulders[s > 0 ? 1 : 0];
    let h = hands.find((q) => q.s === s);
    if (!h) { const sw = Math.sin(ph + (s > 0 ? Math.PI : 0)) * 0.16 * mf + (dashing ? -0.14 : 0); h = { at: rz([sw + 0.03 + RK * (s < 0 ? 0.03 : -0.01), s * (0.168 + RK * 0.006) * BW, pz - 0.13 + RK * (s < 0 ? 0.03 : 0)], 1), dir: [0.25, -s * 0.15, -1] }; }
    const el = ik2(sh, h.at, 0.255, 0.235, hands.length ? [-0.4, s * 0.8, -0.5] : [-0.6, s * 0.4, 0]);
    const fa = v3.norm(v3.sub(h.at, el)), inS = v3.add(sh, rz([0, -s * 0.03, 0.006], 1));
    const sleeveM = SM ? MSK : MCO;
    E.loft([inS, sh, v3.lerp(sh, el, 0.5), el, v3.lerp(el, h.at, 0.45)], sleeveM, { sub: 3, r: SM ? [0.05, 0.056, 0.05, 0.042, 0.038] : [0.03, 0.033, 0.031, 0.027, 0.025], seg: 14, cap0: false });
    if (!SM) { E.loft([v3.lerp(el, h.at, 0.4), v3.lerp(el, h.at, 0.5)], MTR, { sub: 0, r: [0.029, 0.03], seg: 12 }); E.loft([v3.lerp(el, h.at, 0.45), h.at], MSK, { sub: 0, r: [0.023, 0.019], seg: 12 }); }
    else E.loft([el, h.at], MSK, { sub: 0, r: [0.042, 0.034], seg: 12 });
    E.loft([v3.lerp(el, h.at, 0.55), v3.lerp(el, h.at, 0.72), v3.lerp(el, h.at, 0.92)], AL >= 2 ? MS : LT('#5a3a20'), { sub: 2, r: SM ? [0.046, 0.045, 0.041] : [0.027, 0.027, 0.023], seg: 12, flat: AL >= 2, sec: AL >= 2 ? SEC.oct() : null, glow: GLW ? (t, a) => (Math.abs(Math.sin(a * 2)) < 0.15 ? 1 : 0) : null, gc: GLW });
    for (const k of [0.62, 0.84]) E.loft([v3.lerp(el, h.at, k - 0.018), v3.lerp(el, h.at, k + 0.018)], AL >= 2 ? MT : MCOR, { sub: 0, r: SM ? 0.048 : 0.0285, seg: 10 });
    if (AL >= 3) E.blob(el, frameDir(fa), 0.028, 0.032, 0.032, MS, { rings: 5, seg: 8 });
    if (HE_ === 'moc' && AL >= 3) { const hel = []; const fr2 = frameDir(fa); for (let k = 0; k <= 12; k++) { const t = k / 12, a = k * 1.4; hel.push(v3.add(v3.lerp(el, h.at, t), v3.add(v3.mul(fr2.S, Math.cos(a) * 0.036), v3.mul(fr2.U, Math.sin(a) * 0.036)))); } E.loft(hel, '#2a4a16', { sub: 0, r: 0.006, seg: 5, pat: 'bark', ps: 30 }); }
    if (HE_ === 'bang' && AL >= 3) for (let k = 0; k < 3; k++) { const p0 = v3.lerp(el, h.at, 0.2 + k * 0.1); E.spike(p0, v3.add(p0, [-0.038, s * 0.018, -0.012]), 0.012, ACC, { sec: SEC.lens(6), flat: false, seg: 6 }); }
    // bàn tay: lòng bàn tay (găng hở ngón) + ngón khép cong + ngón cái
    const gd = v3.norm(h.dir), ffr = frameDir(fa, gd), HS = SM ? 1.3 : 1;
    const palm = v3.madd(h.at, ffr.F, 0.022 * HS);
    E.blob(palm, ffr, 0.028 * HS, 0.024 * HS, 0.013 * HS, AL >= 4 ? M(PAL.plateD) : LT(SM ? '#4a3020' : '#3e2818'), { rings: 7, seg: 12, rough: 0 });
    const f0 = v3.madd(palm, ffr.F, 0.02 * HS), f1 = v3.madd(v3.madd(f0, ffr.F, 0.026 * HS), ffr.U, -0.01 * HS), f2 = v3.madd(v3.madd(f1, ffr.F, 0.008 * HS), ffr.U, -0.022 * HS);
    E.loft([f0, f1, f2], MSK, { sub: 3, r: [0.0115 * HS, 0.011 * HS, 0.007 * HS], w: 1.9, h: 0.75, seg: 10, sec: SEC.sup(10, 2.4), up: ffr.U });
    E.loft([v3.madd(palm, ffr.S, s * 0.018 * HS), v3.madd(v3.madd(palm, ffr.S, s * 0.026 * HS), ffr.F, 0.022 * HS), v3.madd(v3.madd(v3.madd(palm, ffr.S, s * 0.016 * HS), ffr.F, 0.04 * HS), ffr.U, -0.012 * HS)], MSK, { sub: 3, r: [0.009 * HS, 0.008 * HS, 0.0055 * HS], seg: 8 });
  }
  // ---- cổ + đầu ----
  const hTw = twist * 0.4;
  E.loft([rz([-0.012, 0, pz + 0.3], 1), rz([-0.006, 0, pz + (SM ? 0.39 : 0.37)], 1)], MSK, { sub: 0, r: [SM ? 0.05 : 0.031, SM ? 0.046 : 0.028], seg: 12 });
  const hfr = frameOf(hTw, SM ? 0.04 : 0.12, SM ? 0 : RK * 0.07 + Math.sin(T0 * 0.02) * 0.015 * RK), HF = hfr.F;
  const hc0 = rz([0.008, 0, pz + (SM ? 0.4 : 0.352)], 1), HK = SM ? 1.14 : 0.9;
  const HO = (f, s, u) => v3.at(hc0, hfr, f * HK, s * HK, u * HK);
  const HU = [0, 0.015, 0.04, 0.07, 0.1, 0.13, 0.16, 0.19, 0.22, 0.245, 0.262, 0.272];
  const HFo = [0.032, 0.03, 0.022, 0.013, 0.006, 0.0, -0.004, -0.008, -0.011, -0.013, -0.013, -0.013];
  const HW = SM ? [0.03, 0.05, 0.066, 0.076, 0.08, 0.082, 0.083, 0.082, 0.075, 0.062, 0.042, 0.008] : [0.017, 0.036, 0.054, 0.066, 0.073, 0.077, 0.079, 0.079, 0.074, 0.062, 0.043, 0.008];
  const HH = SM ? [0.03, 0.055, 0.074, 0.086, 0.092, 0.096, 0.098, 0.098, 0.093, 0.083, 0.06, 0.01] : [0.018, 0.04, 0.061, 0.077, 0.088, 0.093, 0.096, 0.097, 0.094, 0.084, 0.06, 0.01];
  E.loft(HU.map((u, i) => HO(HFo[i], 0, u)), MSK, { sub: 3, w: HW.map((v) => v * HK), h: HH.map((v) => v * HK), seg: 22, sec: SEC.sup(22, 2.05), up: HF, cap0: true });
  for (const s of [-1, 1]) E.blob(HO(-0.008, s * 0.078, 0.122), frameOf(hTw + s * 0.25), 0.013 * HK, 0.008 * HK, 0.024 * HK, MSK2, { rings: 5, seg: 8, rough: 0 });
  // mắt hạnh nhân, lòng đen 2 lớp, mi cong
  const squint = TG.phase === 'strike' || TG.phase === 'charge' ? 0.62 : 1;
  const blink = (Math.floor(T0) % 230) < 6 ? 0.12 : 1;
  const IRIS = SM ? '#4a3a2a' : '#4a6b33', IRIS2 = SM ? '#6a5a44' : '#94b956';
  for (const s of [-1, 1]) {
    const ec = HO(0.083, s * 0.031, 0.127), n = v3.norm(v3.add(HF, v3.mul(hfr.S, s * 0.3)));
    const outw = v3.norm(v3.add(v3.mul(hfr.S, s), v3.mul(hfr.U, 0.16)));
    const op = squint * blink, Up = v3.norm(v3.cross(n, outw)); const Ue = v3.dot(Up, hfr.U) < 0 ? v3.mul(Up, -1) : Up;
    const EW = (SM ? 0.017 : 0.0195) * HK;
    E.ext('almond', SH.almond, 1, 0.3, ec, v3.mul(outw, EW), v3.mul(Ue, EW * 0.62 * op), v3.mul(n, 0.005 * HK), '#fbf7f2', { out: false, bump: 0 });
    if (op > 0.3) {
      const ic = v3.madd(v3.madd(ec, n, 0.0035 * HK), hfr.S, -s * 0.0015 * HK);
      E.blob(ic, frameDir(n, hfr.U), 0.003 * HK, 0.0104 * HK, 0.0118 * op * HK, IRIS, { out: false, rings: 5, seg: 12, rough: 0, bump: 0 });
      E.blob(v3.madd(v3.madd(ic, hfr.U, -0.0028 * op * HK), n, 0.0012 * HK), frameDir(n, hfr.U), 0.002 * HK, 0.0066 * HK, 0.0062 * op * HK, IRIS2, { out: false, rings: 4, seg: 10, rough: 0, bump: 0 });
      E.blob(v3.madd(ic, n, 0.0024 * HK), frameDir(n, hfr.U), 0.0016 * HK, 0.0045 * HK, 0.0054 * op * HK, '#120c08', { out: false, rings: 4, seg: 10, rough: 0, bump: 0 });
      E.dot(v3.madd(v3.madd(v3.madd(ic, n, 0.0042 * HK), hfr.S, s * 0.0038 * HK), hfr.U, 0.0045 * op * HK), 0.0026 * HK, '#ffffff', { e: [0.7, 0.7, 0.7] });
      E.dot(v3.madd(v3.madd(v3.madd(ic, n, 0.0042 * HK), hfr.S, -s * 0.0036 * HK), hfr.U, -0.0038 * op * HK), 0.0013 * HK, '#ffffff', { e: [0.5, 0.5, 0.5] });
    }
    E.loft([v3.madd(ec, outw, -EW * 1.05), v3.madd(v3.madd(ec, n, 0.003 * HK), Ue, EW * 0.6 * op), v3.madd(v3.madd(ec, outw, EW * 0.9), Ue, EW * 0.35 * op), v3.madd(v3.madd(ec, outw, EW * 1.34), Ue, EW * 0.56)], '#24130b', { sub: 3, r: [0.0016 * HK, 0.0036 * HK, 0.0032 * HK, 0.0007 * HK], seg: 5, out: false });
    if (op > 0.3) E.loft([v3.madd(v3.madd(ec, outw, -EW * 0.6), Ue, -EW * 0.42 * op), v3.madd(v3.madd(ec, n, 0.002 * HK), Ue, -EW * 0.62 * op), v3.madd(v3.madd(ec, outw, EW * 0.9), Ue, -EW * 0.3 * op)], '#8a5a44', { sub: 2, r: [0.0005 * HK, 0.0012 * HK, 0.0005 * HK], seg: 4, out: false });
    const bd = squint < 1 ? -0.006 : 0;
    E.loft([HO(0.092, s * 0.011, 0.152 + bd * 1.4), HO(0.091, s * 0.03, 0.161 + bd), HO(0.083, s * 0.05, 0.162), HO(0.071, s * 0.064, 0.154)], SM ? '#2a241e' : HAIRC[0], { sub: 3, r: [SM ? 0.006 : 0.0031, SM ? 0.0058 : 0.0033, SM ? 0.005 : 0.0025, 0.0009].map((v) => v * HK), w: 1, h: 0.55, seg: 6, sec: SEC.lens(6), out: false, up: hfr.U });
  }
  E.blob(HO(0.089, 0, 0.099), hfr, 0.0075 * HK, 0.0072 * HK, 0.016 * HK, MSK, { rings: 6, seg: 10, out: false, rough: 0 });
  E.blob(HO(0.093, 0, 0.087), hfr, 0.0075 * HK, 0.0105 * HK, 0.0085 * HK, MSK, { rings: 6, seg: 10, out: false, rough: 0 });
  for (const s of [-1, 1]) E.dot(HO(0.095, s * 0.0062, 0.0815), 0.0022 * HK, MSK2, { flatten: 0.4 });
  const LIP = SM ? '#8a5a4a' : '#b4625c', LIP2 = SM ? '#9a6a58' : '#dc8e86';
  E.loft([HO(0.08, -0.02, 0.064), HO(0.0885, -0.009, 0.061), HO(0.0905, 0, 0.0615), HO(0.0885, 0.009, 0.061), HO(0.08, 0.02, 0.064)], LIP, { sub: 2, r: [0.0012, 0.0028, 0.0026, 0.0028, 0.0012].map((v) => v * HK), seg: 6, out: false });
  E.blob(HO(0.0845, 0, 0.0535), hfr, 0.0045 * HK, 0.0125 * HK, 0.0048 * HK, LIP2, { rings: 5, seg: 10, out: false, rough: 0 });
  if (squint < 1) E.loft([HO(0.09, -0.011, 0.058), HO(0.091, 0.011, 0.058)], '#f6f0e6', { sub: 0, r: 0.0026 * HK, seg: 5, out: false });
  if (!SM) for (const [ss, uu] of [[0.013, 0.104], [-0.012, 0.101], [0.028, 0.1], [-0.03, 0.098], [0.041, 0.104], [-0.043, 0.102]]) E.dot(v3.madd(HO(0.0, ss, uu), HF, (0.091 - Math.abs(ss) * 0.24) * HK), 0.0018 * HK, M('#c4876a', { a: 0.55, pat: 'skin', bump: 0 }), { flatten: 0.4 });
  if (SM) {
    E.blob(HO(0.05, 0, 0.03), hfr, 0.058, 0.074, 0.05, M('#4a4038', { pat: 'hair', ps: 70, bump: 0 }), { rings: 7, seg: 12, rough: 0.12 });
    E.loft([HO(0.097, -0.03, 0.07), HO(0.103, 0, 0.074), HO(0.097, 0.03, 0.07)], M('#4a4038', { pat: 'hair', ps: 70, bump: 0 }), { sub: 2, r: [0.006, 0.01, 0.006], seg: 6 });
  }
  // ---- tóc ----
  const style = SM ? 'short' : LK.hair;
  const capC = HO(-0.012, 0, 0.152);
  const cap = E.plate(capC, hfr, 0.108 * HK, 0.097 * HK, 0.128 * HK, 0, TAU, (SM ? 8 : 15) * DEG3, 90 * DEG3, 0.01, MHV, { nu: 24, nv: 7, noInner: true });
  const backLow = style === 'long' ? -64 : style === 'short' ? -30 : -54, sideLow = style === 'long' ? -36 : -20;
  E.plate(capC, hfr, 0.11 * HK, 0.096 * HK, 0.134 * HK, 100 * DEG3, 260 * DEG3, backLow * DEG3, 18 * DEG3, 0.01, MHV, { nu: 12, nv: 5, noInner: true });
  for (const s of [-1, 1]) E.plate(capC, hfr, 0.109 * HK, 0.095 * HK, 0.133 * HK, s > 0 ? 48 * DEG3 : 248 * DEG3, s > 0 ? 112 * DEG3 : 312 * DEG3, sideLow * DEG3, 18 * DEG3, 0.01, MHV, { nu: 6, nv: 4, noInner: true });
  for (let k = 0; k < 7; k++) {
    const u = Math.PI + (k - 3) * 0.42, sd = 1.03;
    E.loft([cap(u * 0.15 + (k - 4) * 0.02, 82 * DEG3, sd), cap(u, 58 * DEG3, sd), cap(u, 30 * DEG3, sd * 1.01), cap(u, 6 * DEG3, sd * 1.02)], k % 2 ? MH : MH2, { sub: 3, r: [0.005, 0.012, 0.012, 0.003].map((v) => v * HK), w: 1.8, h: 0.45, seg: 8, sec: SEC.lens(8), up: (t) => v3.norm(v3.sub(cap(u, (82 - 76 * t) * DEG3, 1), capC)) });
  }
  if (!SM) {
    // mái lệch: rẽ ngôi trái, lọn vắt chéo sang phải
    for (let k = 0; k < 6; k++) {
      const t = k / 5, root = cap(0.6 - t * 0.48, 52 * DEG3 - t * 0.08, 0.985);
      const mid = HO(0.098 - t * 0.004, 0.03 - t * 0.04, 0.198 - t * 0.012);
      const tip = HO(0.093 - t * 0.03, -0.012 - t * 0.07, 0.168 - t * 0.038 - Math.sin(t * Math.PI) * 0.004);
      const mid2 = v3.madd(mid, HF, 0.004 * HK);
      E.loft([root, mid2, tip], k % 2 ? MH2 : MH, { sub: 3, r: [0.011, 0.017, 0.0022].map((v) => v * HK), w: 1.75, h: 0.4, seg: 8, sec: SEC.lens(8), up: (q) => v3.norm(v3.sub(q < 0.5 ? v3.lerp(root, mid2, q * 2) : v3.lerp(mid2, tip, q * 2 - 1), capC)) });
    }
    const spdK = Math.min(1, spd / 6);
    if (style === 'long') {
      // màn tóc dài sau lưng: đuôi tóc so le, bay theo chuyển động
      const Cn = 13, Rn = 7;
      const Ls = Array.from({ length: Cn }, (_, j) => { const a = (95 + (170 * j) / (Cn - 1)) * DEG3; return 0.31 + 0.045 * Math.sin(j * 2.3 + 1) + 0.03 * Math.cos(j * 4.1) - 0.1 * Math.pow(Math.abs(Math.cos(a)), 1.5); });
      const hairAt = (t, u, push = 0) => {
        const j = u * (Cn - 1), j0 = Math.floor(j), j1 = Math.min(Cn - 1, j0 + 1), L = Ls[j0] + (Ls[j1] - Ls[j0]) * (j - j0);
        const a = (95 + 170 * u) * DEG3, top = cap(a, -12 * DEG3, 1.04 + push);
        const z = top[2] - L * t, [cx, , h0] = TSI(Math.min(z, pz + ZT));
        const xb = z < pz + ZT + 0.01 ? Math.min(top[0] - 0.015 * t, cx - h0 * 0.95 - 0.03 - push * 0.1) : top[0] - 0.015 * t;
        const sw = Math.sin(T0 * 0.07 + u * 3.3) * 0.008 * t * t;
        return [xb - wl[0] * 55 * t * t - spdK * 0.05 * t * t, clamp(top[1] * (1 + 0.32 * t), -0.135, 0.135) - wl[1] * 55 * t * t + sw, z + spdK * 0.03 * t * t];
      };
      E.surf(Rn, Cn, (t, u) => hairAt(t, u), MH, { shade: (t, u) => 1 - 0.2 * Math.pow(Math.abs(Math.sin(u * Math.PI * 7)), 3), tl: 3, ul: 2 });
      for (let k = 0; k < 8; k++) { const u = (k + 0.5) / 8, Lk = 0.92 + 0.12 * Math.sin(k * 2.7); const pts = [0, 0.3, 0.6, 0.85, 1].map((t) => hairAt(t * Lk, u, 0.06)); E.loft(pts, k % 2 ? MH2 : MH, { sub: 3, r: [0.012, 0.016, 0.015, 0.011, 0.002], w: 1.8, h: 0.45, seg: 8, sec: SEC.lens(8), up: (t) => { const q = hairAt(t * Lk, u, 0.06); return v3.norm([q[0] + 0.02, q[1], 0]); } }); }
      // hai lọn trước vai
      for (const s of [-1, 1]) {
        const a0p = [HO(0.03, s * 0.084, 0.16), HO(0.03, s * 0.094, 0.06), rzT([0.03, s * 0.1, pz + 0.3], pz + 0.3), rzT([0.07, s * 0.094, pz + 0.235], pz + 0.23), rzT([0.07, s * 0.084, pz + 0.175 + (s > 0 ? 0.015 : 0)], pz + 0.17)];
        a0p[3] = v3.add(a0p[3], [wl[0] * 10, wl[1] * 10, 0]); a0p[4] = v3.add(a0p[4], [wl[0] * 25, wl[1] * 25, 0]);
        E.loft(a0p, MH2, { sub: 3, r: [0.012, 0.015, 0.016, 0.012, 0.002], w: 1.7, h: 0.5, seg: 8, sec: SEC.lens(8), up: (t) => (t < 0.35 ? hfr.S.map((v) => v * s) : [1, 0, 0]) });
      }
    } else {
      // tóc mai ôm mặt
      for (const s of [-1, 1]) { const t0 = cap(s * 62 * DEG3, 24 * DEG3, 1.03); E.loft([t0, HO(0.058, s * 0.086, 0.13), HO(0.062, s * 0.08, 0.05 + (s > 0 ? -0.014 : 0))], MH, { sub: 3, r: [0.012, 0.009, 0.0015].map((v) => v * HK), w: 1.6, h: 0.45, seg: 8, sec: SEC.lens(8), up: hfr.S }); }
      if (style === 'pony') {
        const tie = HO(-0.112, 0, 0.19), kb = spdK * 0.014 + (dashing ? 0.028 : 0);
        const tail = (i, off) => { const sw = Math.sin(T0 * 0.1 - i * 0.55) * 0.004 * i - wl[1] * 0.22 * i; const bx = [-0.03, -0.062, -0.08, -0.086, -0.08, -0.07, -0.058][i - 1] || 0, bz = [-0.012, -0.05, -0.11, -0.18, -0.25, -0.31, -0.355][i - 1] || 0; return v3.add(tie, v3.add(v3.mul(HF, bx - kb * i * 1.6 + off[0] * i * 0.15), v3.add(v3.mul(hfr.S, sw + off[1] * i * 0.004), [0, 0, bz + kb * i * 0.9 + wl[2] * 4 * i]))); };
        const tailPts = (off) => [tie, ...Array.from({ length: 7 }, (_, i) => tail(i + 1, off))];
        E.loft(tailPts([0, 0]), MH, { sub: 3, r: [0.026, 0.035, 0.04, 0.038, 0.032, 0.024, 0.014, 0.002], seg: 12, ridges: { n: 8, d: 0.12, tw: 0.5, p: 6, dark: 0.22 } });
        for (const sd of [-1, 1]) E.loft(tailPts([0.02, sd * 1.2]).slice(1), MH2, { sub: 3, r: [0.016, 0.02, 0.019, 0.015, 0.01, 0.005, 0.001], w: 1.4, h: 0.7, seg: 8, sec: SEC.lens(8), up: hfr.S });
        const tDir = v3.norm(v3.sub(tail(1, [0, 0]), tie)), tfr = frameDir(tDir), tc = v3.lerp(tie, tail(1, [0, 0]), 0.5);
        E.loft(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return v3.madd(v3.madd(tc, tfr.S, Math.cos(a) * 0.031), tfr.U, Math.sin(a) * 0.031); }), AL >= 2 ? MT : GOLD, { loop: true, sub: 0, r: 1, w: 0.006, h: 0.011, seg: 6 });
        const fc = PAL.glow || '#3fb0a4';
        for (let q = 0; q < 2; q++) E.ext('hfeather', SH.feather, 1, 0.025, v3.add(tc, v3.mul(hfr.S, 0.026)), v3.mul(v3.norm(v3.add(v3.mul(HF, -0.8), [0, 0.25 + q * 0.2, 0.5 - q * 0.3])), 0.11 - q * 0.02), v3.mul([0, 0, 1], 0.032), v3.mul(hfr.S, 0.006), M(q ? '#efe6d2' : fc, { pat: 'vane', ps: 1, e: GLW && !q ? GLW.map((v) => v * 0.3) : null }));
      } else if (style === 'braid') {
        // bím tóc lệch vai trái
        const sw = Math.sin(T0 * 0.08) * 0.006;
        const bp = [HO(-0.06, 0.07, 0.11), HO(-0.03, 0.1, 0.01), rzT([0.02, 0.122, pz + 0.31], pz + 0.31), rzT([0.06, 0.118, pz + 0.26], pz + 0.26), rzT([0.074 + wl[0] * 10, 0.108 + sw + wl[1] * 10, pz + 0.18], pz + 0.18), rzT([0.074 + wl[0] * 22, 0.1 + sw * 2 + wl[1] * 22, pz + 0.12], pz + 0.12)];
        E.loft(bp, MH, { sub: 4, r: [0.026, 0.026, 0.024, 0.022, 0.019, 0.015], seg: 12, ridges: { n: 2, d: 0.3, tw: 7, p: 2, dark: 0.3 } });
        const tieP = bp[5], tDir = v3.norm(v3.sub(bp[5], bp[4])), tfr = frameDir(tDir);
        E.loft(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return v3.madd(v3.madd(tieP, tfr.S, Math.cos(a) * 0.016), tfr.U, Math.sin(a) * 0.016); }), AL >= 2 ? MT : MACC, { loop: true, sub: 0, r: 1, w: 0.006, h: 0.009, seg: 6 });
        E.loft([tieP, v3.madd(tieP, tDir, 0.03), v3.madd(v3.add(tieP, [0, 0.006, 0]), tDir, 0.06)], MH2, { sub: 3, r: [0.016, 0.019, 0.002], seg: 10, ridges: { n: 6, d: 0.2, p: 4, dark: 0.2 } });
        const fc = PAL.glow || '#3fb0a4';
        E.ext('hfeather', SH.feather, 1, 0.025, v3.add(tieP, [0, 0.012, 0.004]), v3.mul(v3.norm([0.3, 0.4, -0.85]), 0.09), [0.02, 0, 0.012], [0, 0.005, 0], M(fc, { pat: 'vane', ps: 1, e: GLW ? GLW.map((v) => v * 0.3) : null }));
      }
    }
  }
  // ---- vòng đội đầu + trang trí hệ ----
  if (AL >= 1 && !SM) {
    const crc = (a) => HO(-0.012 + Math.cos(a) * 0.112, Math.sin(a) * 0.1, 0.19 - (1 - Math.cos(a)) * 0.012);
    E.loft(Array.from({ length: 22 }, (_, i) => crc((i / 22) * TAU)), AL >= 2 ? MT : LT('#5a3a20'), { loop: true, sub: 0, r: 1, w: 0.006 * HK, h: (AL >= 2 ? 0.012 : 0.01) * HK, seg: 6, sec: SEC.sup(6, 3), up: hfr.U });
    E.blob(v3.madd(crc(0), HF, 0.004), hfr, 0.005 * HK, 0.011 * HK, 0.013 * HK, AL >= 2 ? M(PAL.glow || PAL.trim, { e: GLW ? GLW.map((v) => v * 0.6) : null, pat: 'none' }) : GOLD, { rings: 5, seg: 8 });
    if (AL >= 2) {
      const HDB = HUN_HDB; HDB.reset(); const EH = makeSculptor(HDB, null);
      const dome = (u, v, k) => v3.at([0, 0, 0], hfr, Math.cos(v) * Math.cos(u) * 0.3 * k, Math.cos(v) * Math.sin(u) * 0.31 * k, Math.sin(v) * 0.31 * k);
      const hornLen = AL >= 4 ? 1.2 : AL >= 3 ? 0.9 : 0.55;
      for (const s of [-1, 1]) {
        const base = dome(s * 90 * DEG3, 34 * DEG3, 1.0), out = hfr.S.map((v) => v * s);
        const P2 = (a, b, c) => v3.add(v3.add(v3.add(base, v3.mul(out, a * hornLen)), v3.mul(hfr.U, b * hornLen)), v3.mul(hfr.F, c * hornLen));
        const he = AV.he;
        if (he === 'bang') { EH.shard(base, P2(0.12, 0.3, 0.02), 0.045, M(PAL.horn, { a: 0.85, e: [0.1, 0.25, 0.35] })); if (AL >= 3) for (let q = 0; q < 2; q++) EH.ext('feather', SH.feather, 1, 0.025, dome(s * (110 + q * 15) * DEG3, 30 * DEG3, 1.02), v3.mul(v3.norm(v3.add(v3.mul(hfr.F, -1), v3.add(v3.mul(out, 0.5), [0, 0, 0.6 - q * 0.3]))), 0.3), v3.mul([0, 0, 1], 0.1), v3.mul(out, 0.01), M(q ? '#a8d4ee' : '#e4f2fa', { pat: 'vane', ps: 1 })); }
        else if (he === 'moc') { if (AL >= 3) { for (const q of [0, 1]) { const tip = P2(0.06 + q * 0.12, 0.32 - q * 0.08, -0.08 - q * 0.04); EH.spike(base, tip, 0.035 - q * 0.008, M(PAL.horn, { e: hex3(PAL.glow).map((v) => v * 0.12), pat: 'pebble', ps: 30 }), { bend: v3.add(v3.mul(hfr.F, 0.04), [0, 0, 0.02]), sec: SEC.keel(8, 0.3, 0.9), flat: false }); EH.blob(tip, hfr, 0.03, 0.03, 0.026, '#ff8ad8', { e: hex3(PAL.glow).map((v) => v * 0.5), out: false, rough: 0.15, pat: 'none' }); } } else EH.loft([base, P2(0.1, 0.12, 0), P2(0.12, 0.28, 0.02)], '#5a4028', { sub: 3, r: [0.03, 0.022, 0.008], seg: 6, rough: 0.12, pat: 'bark', ps: 30 }); }
        else if (he === 'tho') EH.loft([base, P2(0.14, 0.02, -0.04), P2(0.2, -0.06, 0.06), P2(0.16, -0.02, 0.14)], M(PAL.horn, { pat: 'rock', ps: 20 }), { sub: 3, r: [0.06, 0.05, 0.035, 0.0], seg: 8 });
        else if (he === 'thuy') EH.ext('finHelm', SH.fin, 1, 0.18, base, v3.mul(hfr.F, -0.22 * hornLen), v3.mul(hfr.U, 0.22 * hornLen), v3.mul(out, 0.012), M(PAL.horn, { a: 0.92, pat: 'hide', ps: 14, e: hex3(PAL.glow).map((v) => v * 0.15) }));
        else EH.loft([base, P2(0.1, 0.05, -0.06), P2(0.18, 0.16, -0.22), P2(0.16, 0.3, -0.36)], M(PAL.horn, { gc: GLW, pat: 'pebble', ps: 30 }), { sub: 3, r: [0.07, 0.062, 0.042, 0.0], w: 0.42, h: 1, sec: SEC.hex(), flat: true, up: HF, glow: GLW ? (t) => (t > 0.8 ? 1 : 0) : null });
        EH.loft([v3.madd(base, out, -0.01), v3.madd(base, out, 0.05)], MT, { sub: 0, r: [0.072, 0.07], sec: SEC.oct(), flat: true, up: HF });
      }
      if (HE_ === 'thuy' && AL >= 3) { const b0 = dome(0, 45 * DEG3, 1.03); const sw = Math.sin(T0 * 0.1) * 0.02; const lp = [b0, v3.add(b0, v3.add(v3.mul(hfr.F, 0.08), [0, sw, 0.16])), v3.add(b0, v3.add(v3.mul(hfr.F, 0.24), [0, sw * 2, 0.18])), v3.add(b0, v3.add(v3.mul(hfr.F, 0.3), [0, sw * 2, 0.08]))]; EH.loft(lp, M(PAL.horn, { pat: 'hide', ps: 30 }), { sub: 3, r: [0.016, 0.012, 0.009, 0.008], seg: 6 }); EH.blob(v3.add(lp[3], [0, 0, -0.03]), hfr, 0.035, 0.035, 0.04, '#e8fff6', { e: hex3(PAL.glow).map((v) => v * 1.0), out: false, pat: 'none' }); }
      if (HE_ === 'moc' && AL >= 4) for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; const c0 = v3.add(dome(Math.PI, 40 * DEG3, 1.0), [0, 0, 0.02]); const dir = [Math.cos(a), Math.sin(a), 0]; EH.ext('petal', SH.petal, 1, 0.2, c0, v3.mul(v3.norm(v3.add(dir, [0, 0, 0.7])), 0.13), v3.mul([-Math.sin(a), Math.cos(a), 0], 0.07), [0, 0, 0.01], M('#c24f9e', { e: hex3(PAL.glow).map((v) => v * 0.25) })); }
      if (GLW) {
        const eM = M(PAL.trim, { e: GLW.map((v) => v * 0.45), out: true });
        if (AV.he === 'hoa') for (let k = -2; k <= 2; k++) EH.spike(dome(k * 0.22, 32 * DEG3, 1.04), v3.add(dome(k * 0.22, 32 * DEG3, 1.04), [0.03, k * 0.02, 0.12 - Math.abs(k) * 0.025]), 0.025, eM, { bend: [0, 0, 0.02] });
        else if (AV.he === 'bang') for (let k = -2; k <= 2; k++) EH.shard(dome(k * 0.22, 30 * DEG3, 1.04), v3.add(dome(k * 0.22, 30 * DEG3, 1.04), [0.02, k * 0.02, 0.14 - Math.abs(k) * 0.03]), 0.022, M(PAL.trim, { a: 0.85, e: GLW.map((v) => v * 0.4) }));
        else if (AV.he === 'moc') for (let k = -2; k <= 2; k++) EH.ext('leafC', SH.leaf, 1, 0.18, dome(k * 0.25, 28 * DEG3, 1.05), [0.02, k * 0.015, 0.11 - Math.abs(k) * 0.02], [0.03, 0, 0], [0.006, 0, 0], eM);
        else if (AV.he === 'tho') EH.shard(dome(0, 32 * DEG3, 1.05), v3.add(dome(0, 32 * DEG3, 1.05), [0.03, 0, 0.12]), 0.045, eM);
      }
      appendScaled(HUN_B, HDB, HO(-0.01, 0, 0.152), 0.37 * HK);
    }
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
