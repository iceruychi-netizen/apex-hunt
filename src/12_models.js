// =====================================================================
//  MÔ HÌNH 3D: 5 ĐẠI BOSS + 5 MINI-BOSS — điêu khắc theo từng bộ phận
//  Mỗi bộ phận bám theo vị trí hurtbox nên phá bộ phận đổi hình ngay.
//  Không dùng cầu/trụ trơn: thân/cổ/đuôi = loft mặt cắt sống lưng (keel),
//  chi = loft có bắp cơ, gai/móng/nanh = loft cong vát mặt, giáp = tấm cong
//  có độ dày + viền, màng cánh = mặt cong 2 mặt có gân và mép lượn sóng.
// =====================================================================
const DEG3 = Math.PI / 180;
function P3(b, id) { const p = part(b, id); if (!p || !partActive(b, p)) return null; const q = vPos(b, p), q0 = partPos(b, p); const r = [q.x, q.y, q.z]; r.dz = q.z - q0.z; return r; }
const JAW = (b) => (b.anim ? clamp(b.anim.x.jaw, 0, 1.2) : 0);
const INF = (b) => 1 + (b.anim ? clamp(b.anim.x.inflate, -0.2, 0.35) : 0);
let ANIM_EYE = 0;
function bfr(b) { const fr = frameOf(b.dir + (b.spin || 0)); return { fr, F: fr.F, S: fr.S, U: fr.U, off: (p, f, s, u) => p && v3.at(p, fr, f, s, u) }; }
const lift = (b, ph) => (b.mem.moving ? Math.max(0, Math.sin(b.mem.walk * 2.2 + ph)) * 0.45 : 0);
const brk = (b, id) => { const p = part(b, id); return !!(p && p.broken); };
const bulgeAt = (c, w, a) => (t) => 1 + a * Math.exp(-Math.pow((t - c) / w, 2));
// hình 2D dùng chung (đơn vị)
const SH = {
  leaf: () => bzPath([[[0, 0], [0.45, 0.62], [1, 0]], [[1, 0], [0.45, -0.62], [0, 0]]], 4),
  petal: () => bzPath([[[0, 0], [0.25, 0.55], [0.85, 0.42]], [[0.85, 0.42], [1.02, 0.18], [0.9, 0]], [[0.9, 0], [1.02, -0.18], [0.85, -0.42]], [[0.85, -0.42], [0.25, -0.55], [0, 0]]], 3),
  almond: () => bzPath([[[-1, -0.05], [-0.1, 0.95], [1, 0.12]], [[1, 0.12], [0.1, -0.55], [-1, -0.05]]], 7),
  fin: () => bzPath([[[0, 0], [0.1, 0.7], [0.45, 1]], [[0.45, 1], [0.6, 0.55], [0.75, 0.62]], [[0.75, 0.62], [0.85, 0.3], [1, 0.25]], [[1, 0.25], [0.9, 0.05], [1, 0]]], 5),
  tri: () => [[0, -0.5], [1, 0], [0, 0.5]],
  ear: () => bzPath([[[0, -0.5], [0.45, -0.42], [1, 0.05]], [[1, 0.05], [0.4, 0.3], [0, 0.5]]], 5),
  bladeTail: () => bzPath([[[0, -0.25], [0.6, -0.55], [1, 0]], [[1, 0], [0.55, 0.2], [0, 0.25]]], 6),
  feather: () => bzPath([[[0, 0], [0.25, 0.17], [0.9, 0.11]], [[0.9, 0.11], [1.02, 0.02], [0.96, -0.03]], [[0.96, -0.03], [0.45, -0.13], [0, 0]]], 4),
  fluke: () => bzPath([[[0, -0.18], [0.12, 0.62], [0.92, 1.0]], [[0.92, 1.0], [1.04, 0.86], [0.88, 0.7]], [[0.88, 0.7], [0.6, 0.38], [0.86, 0.06]], [[0.86, 0.06], [0.55, -0.12], [0, -0.18]]], 6),
  pec: () => bzPath([[[0, -0.3], [0.2, 0.5], [0.8, 0.95]], [[0.8, 0.95], [1.0, 0.8], [0.95, 0.55]], [[0.95, 0.55], [0.75, 0.35], [0.85, 0.1]], [[0.85, 0.1], [0.5, -0.2], [0, -0.3]]], 6),
  barkPlate: () => [[0, -0.5], [0.2, -0.56], [0.55, -0.48], [0.9, -0.52], [1, -0.2], [0.95, 0.25], [1, 0.5], [0.6, 0.55], [0.25, 0.48], [0, 0.52], [-0.05, 0]],
};
// mắt hạnh nhân sắc lạnh, phát sáng — đặt trên bề mặt hướng n, đuôi mắt hướng ra ngoài
function eyeAt(E, c, n, outward, size, col, emis, o = {}) {
  if (!c) return;
  const X = v3.mul(v3.norm(outward), size), Up = v3.norm(v3.cross(n, outward)); const Y = v3.mul(Up[2] < 0 ? v3.mul(Up, -1) : Up, size * 0.62);
  const em0 = emis ? (Array.isArray(emis) ? emis : hex3(emis)).map((v) => Math.min(1.8, v * 1.9 + 0.08)) : null;
  const em = em0 && ANIM_EYE ? em0.map((v) => Math.min(1.9, v * (1 + ANIM_EYE * 1.2) + ANIM_EYE * 0.15)) : em0;
  E.ext('almond', SH.almond, 1, 0.3, c, X, Y, v3.mul(v3.norm(n), size * (0.28 + ANIM_EYE * 0.1)), col, Object.assign({ e: em, out: false, bump: 0.1, pat: 'none' }, o));
}
// ---------------- giữ độ dài xương: bộ phận không bị kéo giãn, không lún vào thân ----------------
// lần dựng đầu tiên ghi khoảng cách nghỉ; sau đó kẹp trong [lo, hi] × khoảng nghỉ
function keepLen(b, key, a, p, lo = 0.82, hi = 1.05) {
  if (!a || !p) return p; const rl = b.mem.rl || (b.mem.rl = {}); const v = v3.sub(p, a), d = v3.len(v);
  if (rl[key] == null) { rl[key] = d; return p; }
  const r = rl[key], k = clamp(d, r * lo, r * hi); if (Math.abs(k - d) < 1e-5) return p;
  const q = v3.add(a, d > 1e-6 ? v3.mul(v, k / d) : [k, 0, 0]); q.dz = p.dz; return q;
}
// IK 2 đốt: gốc a → đích c, độ dài L1, L2, gập theo hướng bend
function ikJoint(a, c, L1, L2, bend) {
  let v = v3.sub(c, a), d = v3.len(v); const dmax = (L1 + L2) * 0.999; if (d > dmax) { c = v3.add(a, v3.mul(v, dmax / d)); v = v3.sub(c, a); d = dmax; }
  d = Math.max(d, Math.abs(L1 - L2) + 1e-3); const n = v3.norm(v); let pb = v3.sub(bend, v3.mul(n, v3.dot(bend, n))); if (v3.len(pb) < 1e-4) pb = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]; pb = v3.norm(pb);
  const x = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - x * x));
  return { mid: v3.add(a, v3.add(v3.mul(n, x), v3.mul(pb, h))), end: c };
}
// ---------------- chân (đi bằng ngón, khớp gối + cổ chân, bàn chân có ngón và móng) ----------------
function legRig(b, E, hip, footXY, c, o = {}) {
  if (!hip || !footXY) return;
  const { fr, off } = bfr(b);
  const r0 = o.r0 || 0.5, r1 = o.r1 || 0.26;
  const foot = [footXY[0], footXY[1], 0.04 + lift(b, o.ph || 0) * (o.liftMul || 1) + (b.state === 'topple' ? 0.3 : 0) + Math.max(0, footXY.dz || 0)];
  // đang bay: chân rời đất, co gập ra sau
  if (b.z > 0.05) { foot[2] += b.z; const tk = clamp(b.z / 2.5, 0, 1), hz = Math.max(0.5, hip[2] - foot[2] + b.z * 0); const tuck = off(hip, -hz * 0.45, 0, -hz * 0.55); foot[0] = lerp(foot[0], tuck[0], tk); foot[1] = lerp(foot[1], tuck[1], tk); foot[2] = lerp(foot[2], tuck[2], tk); }
  // độ dài chân cố định (ghi ở lần dựng đầu) → gối/cổ chân giải IK, không kéo giãn
  const lkey = 'leg' + (o.part || '') + '_' + (o.ph || 0).toFixed(2) + '_' + r0;
  const rl = b.mem.rl || (b.mem.rl = {}); if (rl[lkey] == null) rl[lkey] = Math.max(0.6, v3.len(v3.sub(hip, [foot[0], foot[1], 0.04])));
  const R = rl[lkey], kSign = (o.kneeF != null ? o.kneeF : 0.5) >= 0 ? 1 : -1;
  let pts;
  if (o.digi) {
    const L3 = R * 0.28, mdir = v3.norm(v3.add(v3.mul(fr.F, -(o.hockB != null ? o.hockB : 0.55) * 0.7), [0, 0, 1]));
    let hock = v3.madd(foot, mdir, L3);
    const k = ikJoint(hip, hock, R * 0.46, R * 0.44, v3.mul(fr.F, kSign)); hock = k.end;
    const ft = v3.sub(hock, v3.mul(mdir, L3));
    pts = [hip, k.mid, hock, off(ft, 0, 0, r1 * 1.1)]; foot[0] = ft[0]; foot[1] = ft[1]; foot[2] = ft[2];
  } else {
    const k = ikJoint(hip, off(foot, 0, 0, r1 * 1.1), R * 0.53, R * 0.53, v3.mul(fr.F, kSign));
    pts = [hip, k.mid, k.end]; const ft = v3.sub(k.end, [0, 0, r1 * 1.1]); foot[0] = ft[0]; foot[1] = ft[1]; foot[2] = ft[2];
  }
  // bắp đùi/vai: khối cơ nối thân với chân để không lộ ống trụ cắm vào thân
  { const kd = v3.sub(pts[1], hip), kl = v3.len(kd); if (kl > 1e-3) { const hf = frameDir(kd); E.blob(v3.madd(hip, v3.norm(kd), kl * 0.22), hf, kl * 0.42, r0 * 1.32, r0 * 1.2, c.skin, { part: o.part, pat: o.pat || 'pebble', ps: o.ps || 3, rough: 0.04, front: 0.8, back: 1.1 }); } }
  E.loft(pts, c.skin, { part: o.part, pat: o.pat || 'pebble', ps: o.ps || 3, sub: 4, r: [r0, r0 * 0.9, r1 * 1.25, r1], sec: SEC.sup(12, 2.13), up: fr.F, rough: 0.05, bulge: bulgeAt(0.18, 0.18, 0.18), ridges: o.scales ? { n: 7, d: 0.04, tw: 0, p: 6, dark: 0.18 } : null, cap0: false });
  // bàn chân + ngón + móng
  const toes = o.toes || 3;
  E.blob(off(foot, r1 * 0.35, 0, r1 * 0.55), fr, r1 * 1.25, r1 * 1.15, r1 * 0.6, c.dark || c.skin, { part: o.part, pat: o.pat || 'pebble', ps: (o.ps || 3) * 1.5, front: 1.15, back: 0.85, rough: 0.06 });
  for (let k = 0; k < toes; k++) {
    const s = (k - (toes - 1) / 2) * r1 * 0.95;
    const base = off(foot, r1 * 0.95, s * 0.8, r1 * 0.4), knuck = off(foot, r1 * 1.75, s * 1.2, r1 * 0.28);
    E.loft([base, knuck], c.dark || c.skin, { pat: o.pat || 'pebble', ps: (o.ps || 3) * 2, sub: 0, r: [r1 * 0.46, r1 * 0.36], seg: 8, sec: SEC.sup(8, 2.23), up: fr.U });
    if (c.claw) E.spike(knuck, off(knuck, r1 * 0.85, s * 0.2, -r1 * 0.34), r1 * 0.3, c.claw, { bend: v3.mul(fr.U, r1 * 0.22), sec: SEC.claw(), up: fr.S, seg: 7 });
  }
}
const sstep = (a, b2, x) => { const t = clamp((x - a) / (b2 - a), 0, 1); return t * t * (3 - 2 * t); };
// ---------------- đầu bò sát/rồng: sọ rộng, mõm tù bo tròn, gờ mày, cơ hàm, lỗ mũi, hàm dưới + răng ----------------
function dragonHead(b, E, ho, hfr, c) {
  const k = c.k || 1, o = c.open || 0, W_ = c.w || 1.2, H_ = c.h || 0.82, pat = c.pat || 'pebble', ps = c.ps || 4.5;
  const P = (f, s, u) => ho(f * k, s * k, u * k);
  const ex = { gc: c.gc, glow: c.glow, e: c.e };
  // hộp sọ + mõm: rộng, đầu mõm vòm tù; trán gồ, môi trên phình hai bên
  E.loft([P(-0.8, 0, 0.04), P(-0.25, 0, 0.16), P(0.4, 0, 0.07), P(1.0, 0, -0.06), P(1.28, 0, -0.12)], c.top, Object.assign({ part: c.part, pat, ps, sub: 3, r: [0.6, 0.72, 0.62, 0.52, 0.46].map((v) => v * k), w: [0.95, 1.05, 0.95, 0.86, 0.82].map((v) => v * W_), h: [1.0, 1.05, 0.88, 0.74, 0.7].map((v) => v * H_), sec: SEC.sup(16, 2.25), up: hfr.U, rough: 0.025, dome: 0.5,
    bulge: (t, a, s0, u0) => 1 + 0.07 * sstep(0.1, 0.7, u0) * (1 - sstep(0.3, 0.6, t)) + 0.06 * sstep(0.55, 0.95, Math.abs(s0)) * sstep(-0.6, -0.2, u0) * (1 - sstep(0.05, 0.4, u0)) * sstep(0.2, 0.4, t) }, ex));
  for (const s of [-1, 1]) {
    // gờ mày nặng che mắt
    E.loft([P(-0.42, s * 0.29 * W_, 0.4), P(0.05, s * 0.4 * W_, 0.42), P(0.48, s * 0.38 * W_, 0.3)], c.dark, Object.assign({ part: c.part, sub: 3, r: [0.08, 0.13, 0.05].map((v) => v * k), sec: SEC.keel(10, 0.3, 0.6), up: hfr.U, pat, ps: ps * 1.4 }, ex));
    // cơ hàm / gò má
    E.blob(P(-0.42, s * 0.5, -0.1), hfr, 0.42 * k, 0.17 * k, 0.3 * k, c.top, Object.assign({ part: c.part, rough: 0.04, pat, ps, rings: 7, seg: 10 }, ex));
    // lỗ mũi gồ
    E.blob(P(1.1, s * 0.2, 0.2), hfr, 0.15 * k, 0.09 * k, 0.07 * k, c.top, { part: c.part, pat, ps: ps * 1.3, rings: 6, seg: 9 });
    E.dot(P(1.2, s * 0.22, 0.22), 0.04 * k, '#120a08');
    eyeAt(E, P(0.36, s * 0.585 * W_, 0.2), v3.add(v3.mul(hfr.S, s), v3.mul(hfr.F, 0.35)), v3.add(v3.mul(hfr.F, -1), v3.mul(hfr.S, s * 0.2)), (c.eyeR || 0.15) * k, c.eye, c.eyeE);
  }
  const jL = c.jawLen != null ? c.jawLen : 1;
  const jc = (f) => (f < 0.25 ? lerp(-0.32, -0.42 - o, (f + 0.6) / 0.85) : lerp(-0.42 - o, -0.4 - o * 1.35, (f - 0.25) / 0.7));
  if (!c.noJaw) E.loft([P(-0.6, 0, -0.32), P(0.25, 0, -0.42 - o), P(0.95 * jL, 0, -0.4 - o * 1.35), P(1.18 * jL, 0, -0.38 - o * 1.55)], c.jaw, { part: c.jawPart || c.part, pat: c.jawPat || pat, ps, sub: 3, r: [0.44, 0.4, 0.33, 0.28].map((v) => v * k), w: W_ * 0.92, h: 0.5, sec: SEC.sup(14, 2.2), up: hfr.U, rough: c.jawRough || 0.03, flat: c.jawFlat, dome: 0.45, e: c.jawE, gc: c.gc, glow: c.glow });
  if (o > 0.06 && !c.noJaw) E.blob(P(0.45, 0, jc(0.45) + 0.12), hfr, 0.55 * k, 0.25 * k, 0.07 * k, '#7a2a2a', { out: false, pat: 'none', bump: 0.2, e: c.mouthE });
  const n = c.teeth != null ? c.teeth : 5;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const f = 0.18 + i * (0.85 / n), fang = c.fang && i === 1 ? 1.6 : 1;
    E.spike(P(f, s * (0.5 - i * 0.035), -0.27), P(f + 0.03, s * (0.49 - i * 0.035), -0.27 - (0.2 - i * 0.015) * fang), 0.045 * k * fang, c.tooth || '#efe8d0', { out: false });
    if (!c.noJaw && f < 1.05 * jL) { const jt = jc(f) + 0.14; E.spike(P(f + 0.06, s * (0.36 - i * 0.03), jt), P(f + 0.07, s * (0.35 - i * 0.03), jt + 0.17), 0.04 * k, c.tooth || '#efe8d0', { out: false }); }
  }
  return P;
}
// ---------------- động học cánh: vai → khuỷu → cổ tay → ngón, gập khi đứng, vỗ khi bay ----------------
function rotP(p, piv, ax, a) { if (!p || Math.abs(a) < 1e-5) return p; const v = v3.sub(p, piv), c = Math.cos(a), s = Math.sin(a); const d = v3.dot(ax, v); const r = v3.add(v3.add(v3.mul(v, c), v3.mul(v3.cross(ax, v), s)), v3.mul(ax, d * (1 - c))); return v3.add(piv, r); }
function wingKin(b, body, wp, side, o = {}) {
  const { fr, off } = bfr(b);
  const wA = b.anim ? b.anim.x.wing : 0;
  const flyT = b.air || b.mem.fly ? 1 : 0; b.mem.flyK = (b.mem.flyK || 0) + (flyT - (b.mem.flyK || 0)) * 0.06; const fk = b.mem.flyK, fs = fk * fk * (3 - 2 * fk);
  const ph = b.t * (b.mem.fly === 'take' ? 0.22 : 0.15) + (o.ph || 0);
  const sh = off(body, o.shF || 0.8, side * (o.shS || 1.2), o.shU || 0.9);
  // độ xoè khi đứng đất: 0 = khép gọn sát sườn, 1 = dang (gầm); mượt bằng smoothstep
  b.mem.wsp = b.mem.wsp || {}; const kS = 'w' + side + (o.shF || 0); const spT = clamp(Math.max(0, wA) * 1.2, 0, 1); const sp0 = b.mem.wsp[kS] == null ? spT : b.mem.wsp[kS]; const spread = (b.mem.wsp[kS] = sp0 + (spT - sp0) * 0.1); const se = spread * spread * (3 - 2 * spread);
  const L = (p, f, s2, u) => off(p, f, side * s2, u);
  // ba tư thế khung xương: KHÉP (dọc sườn, ngón xếp chồng ra sau), DANG (gầm), BAY (sải hết)
  const fo = o.foldOut || 0; const FOLD = { el: L(sh, 0.45, 0.5 + fo * 0.6, 0.6), wr: L(sh, -1.15, 0.72 + fo, 1.05 - fo * 0.3), tp: [L(sh, -3.3, 0.7 + fo, 0.55 - fo * 0.3), L(sh, -3.6, 0.58 + fo, 0.15 - fo * 0.3), L(sh, -3.1, 0.46 + fo, -0.25 - fo * 0.3)] };
  const wrO = off(wp, 0.2, side * 1.2, 0.6), elO = L(sh, 0.3, 1.4, 1.0);
  const OPEN = { el: elO, wr: wrO, tp: [off(wrO, -1.5, side * 0.25, -0.45), off(wrO, -2.7, side * -0.6, -0.9), off(elO, -2.7, side * -0.5, -1.0)] };
  const wrA = off(wp, 0.5, side * 2.0, 0.4), elA = L(sh, 0.4, 2.0, 0.5);
  const FLY = { el: elA, wr: wrA, tp: [off(wrA, 0.3, side * 3.2, -0.3), off(wrA, -1.7, side * 2.5, -0.5), off(wrA, -3.0, side * 0.9, -0.7)] };
  const mix = (k) => v3.lerp(v3.lerp(FOLD[k], OPEN[k], se), FLY[k], fs);
  let elbowS = mix('el'), wristS = mix('wr'), tips0 = FOLD.tp.map((t, i) => v3.lerp(v3.lerp(t, OPEN.tp[i], se), FLY.tp[i], fs));
  const SCW = o.sc || 1;
  if (SCW !== 1) { const sc = (p) => v3.add(sh, v3.mul(v3.sub(p, sh), SCW)); elbowS = sc(elbowS); wristS = sc(wristS); tips0 = tips0.map(sc); }
  // vỗ cánh: nhịp xuống nhanh mạnh, nhịp lên chậm; khuỷu và cổ tay trễ pha → cánh uốn như sóng
  const wave = (x) => { const sn = Math.sin(x); return sn > 0 ? sn : sn * 0.8; };
  const g1 = 0.03 * Math.sin(b.t * 0.05) * (1 - se) + se * (0.4 + Math.sin(b.t * 0.3) * 0.12 * se);
  const AMP = o.amp || 1; const th1 = g1 * (1 - fs) + fs * AMP * (0.18 + 0.82 * wave(ph)), th2 = fs * 0.42 * Math.sin(ph - 0.9) + (1 - fs) * 0.03 * Math.sin(b.t * 0.05 - 0.6), th3 = fs * 0.38 * Math.sin(ph - 1.6);
  const ax = fr.F, A1 = side * th1, A2 = side * th2, A3 = side * th3;
  const elbow = rotP(elbowS, sh, ax, A1);
  const wrist = rotP(rotP(wristS, elbowS, ax, A2), sh, ax, A1);
  const tips = tips0.map((t) => rotP(rotP(rotP(t, wristS, ax, A3), elbowS, ax, A2), sh, ax, A1));
  const root = off(body, -1.4, side * 0.95, 0.55);
  // pháp tuyến & hướng sải ổn định (không lật đột ngột): khép → mặt cánh hướng ra ngoài sườn, mở → hướng lên
  const k = Math.max(se, fs);
  const N = v3.norm(rotP(v3.lerp(v3.mul(fr.S, side), fr.U, k), [0, 0, 0], ax, A1 * 0.9));
  const span = v3.norm(rotP(v3.lerp(fr.U, v3.mul(fr.S, side), k), [0, 0, 0], ax, A1 * 0.9));
  const sag = (0.2 * (1 - fs) + fs * 0.5 * -Math.cos(ph)) * (0.25 + 0.75 * k);
  return { fr, off, sh, elbow, wrist, tips, root, N, span, sag, fk, spread: se };
}
// ---------------- cánh màng: xương tay + 3 xương ngón + màng cong có gân, mép lượn sóng ----------------
function wingRig(b, E, body, wp, side, cols, broken, o = {}) {
  if (!body || !wp) return;
  const K = wingKin(b, body, wp, side, o); const { fr, sh, elbow, wrist, tips, root, N } = K;
  const pid = o.part;
  // cánh tay: bắp vai dày, xương cẳng thon, khớp gồ
  E.loft([sh, elbow, wrist], cols.bone, { part: pid, pat: 'pebble', ps: 3.5, sub: 4, r: [0.34, 0.2, 0.15], bulge: bulgeAt(0.15, 0.16, 0.25), sec: SEC.keel(10, 0.3, 0.8), up: N, rough: 0.03 });
  E.blob(elbow, frameDir(v3.sub(wrist, elbow), N), 0.24, 0.2, 0.2, cols.bone, { part: pid, rough: 0.05, rings: 6, seg: 10 });
  E.blob(wrist, frameDir(v3.sub(wrist, elbow), N), 0.22, 0.18, 0.17, cols.bone, { part: pid, rough: 0.05, rings: 6, seg: 10 });
  const fingers = broken ? [tips[0]] : tips;
  const bone = (a, t, bend) => { const m = v3.add(v3.lerp(a, t, 0.45), v3.mul(N, bend)); return [a, m, t]; };
  for (const t of fingers) { const bn = bone(wrist, t, 0.22); E.loft(bn, cols.bone, { part: pid, sub: 4, r: [0.12, 0.075, 0.022], seg: 8, up: N }); E.blob(bn[1], frameDir(v3.sub(t, wrist), N), 0.09, 0.08, 0.08, cols.bone, { part: pid, rings: 5, seg: 8 }); }
  // màng: lưới mịn, phồng theo nhịp vỗ, mép sau lõm vỏ sò giữa các ngón, gân toả từ cổ tay
  const memM = E.mat(cols.mem, { part: pid, a: o.alpha || 1, e: o.memEmis, bump: 0.2, pat: 'hide', ps: 1.4 });
  const vein = (t, u) => 1 - 0.2 * Math.pow(Math.abs(Math.sin(u * Math.PI * 4 + t * 0.6)), 18) - 0.1 * Math.pow(t, 3) + 0.08 * (1 - t);
  const membrane = (A, Bf, sc, R = 11, C = 11) => E.surf(R, C, (t, u) => { const a = A(t), bb = Bf(t); let p = v3.lerp(a, bb, u); const dirO = v3.norm(v3.sub(v3.lerp(A(1), Bf(1), 0.5), v3.lerp(A(0), Bf(0), 0.5))); p = v3.madd(p, dirO, -sc * Math.sin(Math.PI * u) * Math.pow(t, 1.6)); p = v3.madd(p, N, -K.sag * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, t * 1.1))); return p; }, memM, { shade: vein, tl: 4, ul: 4 });
  const along = (a, t, bend) => { const pts = catmull(bone(a, t, bend), 6); return (k) => { const x = k * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(x)); return v3.lerp(pts[i], pts[i + 1], x - i); }; };
  if (!broken) {
    membrane(along(wrist, tips[0], 0.22), along(wrist, tips[1], 0.22), 0.5);
    membrane(along(wrist, tips[1], 0.22), along(wrist, tips[2], 0.22), 0.55);
    membrane((t) => v3.lerp(wrist, tips[2], t), (t) => v3.lerp(v3.lerp(sh, elbow, 0.0), root, t), 0.45, 11, 9);
    membrane((t) => v3.lerp(sh, elbow, t), (t) => v3.lerp(sh, wrist, t * 0.98), 0.0, 6, 4);
  } else {
    const torn = E.mat(cols.mem, { a: 0.55, bump: 0.2, pat: 'hide', ps: 1.4 });
    E.surf(6, 7, (t, u) => v3.madd(v3.lerp(v3.lerp(wrist, tips[0], t * 0.7), v3.lerp(sh, root, t * 0.6), u), N, -0.15 * Math.sin(Math.PI * u)), torn, { shade: (t, u) => 1 - 0.3 * (hsh(Math.floor(t * 4) * 7 + Math.floor(u * 5)) > 0.6 ? 1 : 0) });
  }
  if (cols.edge) for (const t of fingers) E.spike(t, v3.madd(t, v3.norm(v3.sub(t, wrist)), 0.3), 0.06, cols.edge, { out: false });
  E.spike(wrist, v3.madd(v3.madd(wrist, v3.norm(v3.sub(wrist, elbow)), 0.4), N, 0.3), 0.11, cols.claw || '#e8dcc0', { bend: v3.mul(N, 0.1), sec: SEC.claw(), up: fr.S });
}
// hàng vảy/lá xếp lớp dọc một đường
function scaleRow(E, pts, key, shapeFn, size, col, o = {}) {
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]; if (!p) continue; const n = pts[Math.min(pts.length - 1, i + 1)], pv = pts[Math.max(0, i - 1)];
    const F = v3.norm(v3.sub(pv, n)); const up = o.up || [0, 0, 1]; const S = v3.norm(v3.cross(up, F)); const U = v3.cross(F, S);
    const sz = size * (o.taper ? 1 - (i / pts.length) * o.taper : 1);
    const lean = o.lean != null ? o.lean : 0.45;
    const X = v3.mul(v3.norm(v3.add(v3.mul(F, Math.cos(lean)), v3.mul(U, Math.sin(lean)))), sz);
    E.ext(key, shapeFn, 1, 0.18, p, X, v3.mul(S, sz * (o.wide || 0.7)), v3.mul(v3.cross(v3.norm(X), S), sz * (o.thick || 0.12)), o.cols ? o.cols[i % o.cols.length] : col, o);
  }
}
// ---------------- cánh lông vũ: xương tay + lông sơ cấp/thứ cấp/lông phủ xếp lớp ----------------
function wingFeather(b, E, body, wp, side, cols, broken, o = {}) {
  if (!body || !wp) return;
  const K = wingKin(b, body, wp, side, o); const { fr, off, sh, elbow, wrist, N } = K;
  const pid = o.part;
  E.loft([sh, elbow, wrist], cols.bone, { part: pid, pat: 'pebble', ps: 4, sub: 4, r: [0.34, 0.22, 0.15], bulge: bulgeAt(0.15, 0.16, 0.25), sec: SEC.keel(10, 0.3, 0.8), up: N });
  E.blob(elbow, frameDir(v3.sub(wrist, elbow), N), 0.24, 0.2, 0.2, cols.bone, { part: pid, rings: 6, seg: 10 });
  const back = v3.norm(v3.sub(v3.mul(fr.F, -1), v3.mul(N, v3.dot(v3.mul(fr.F, -1), N))));
  const outD = v3.norm(v3.sub(wrist, elbow));
  const feather = (base, dir, len, wid, col, lift) => { const X = v3.mul(v3.norm(dir), len); let Y = v3.norm(v3.cross(N, dir)); if (v3.dot(Y, K.span) < 0) Y = v3.mul(Y, -1); E.ext('feather', SH.feather, 1, 0.025, v3.madd(base, N, lift || 0), X, v3.mul(Y, len * wid * 3.2), v3.mul(N, 0.035), col, { pat: 'vane', ps: 1, part: pid }); };
  const WS = o.sc || 1; const FS = (1 + K.fk * 0.35) * WS; const feather0 = feather; const featherS = (base, dir, len, wid, col, lift) => feather0(base, dir, len * FS, wid, col, lift);
  const P = E.mat(cols.prim, { part: pid, bump: 0.12, pat: 'vane' }), S2 = E.mat(cols.sec, { part: pid, bump: 0.12, pat: 'vane', out: false }), C2 = E.mat(cols.cov, { part: pid, bump: 0.12, pat: 'vane', out: false });
  // lớp lông nền liền mạch dưới các lông rời → mép cánh mượt, không lộ khe
  if (!broken) { const lead = catmull([sh, elbow, wrist], 6); const nL = lead.length - 1; const BM = E.mat(cols.cov, { part: pid, pat: 'vane', ps: 1.5, bump: 0.1, out: false });
    E.surf(nL, 5, (t, u) => { const x = t * nL, i = Math.min(nL - 1, Math.floor(x)); const p0 = v3.lerp(lead[i], lead[i + 1], x - i); const d = v3.norm(v3.lerp(back, outD, Math.max(0, t - 0.75) * 1.6)); const ch = (0.9 + t * 1.3) * (o.sc || 1) * (1 + K.fk * 0.3); return v3.madd(v3.madd(p0, d, ch * u), N, -0.06 - 0.12 * Math.sin(Math.PI * u)); }, BM, {}); }
  const LT = o.lite; const nP = broken ? 3 : LT ? 6 : 9;
  for (let k = 0; k < nP; k++) { const t = k / (nP - 1 || 1); const dir = v3.norm(v3.lerp(outD, back, 0.15 + t * 0.75)); featherS(v3.lerp(wrist, v3.lerp(elbow, wrist, 0.7), t * 0.5), dir, (2.6 - t * 0.7) * (broken ? 0.55 : 1), 0.4, P, -0.025 * k); }
  for (let k = 0, n2 = LT ? 5 : 8; k < n2; k++) { const t = k / (n2 - 1); featherS(v3.lerp(elbow, wrist, 0.9 - t * 0.85), v3.norm(v3.lerp(back, outD, 0.12)), (broken ? 1.0 : 1.75) - t * 0.15, 0.36, S2, 0.05); }
  for (let k = 0; k < (LT ? 1 : 3); k++) feather(v3.lerp(sh, elbow, 0.85 - k * 0.3), v3.norm(v3.lerp(back, v3.mul(outD, -1), 0.15)), (1.35 - k * 0.2) * WS, 0.25, S2, 0.08);
  for (let k = 0, n3 = LT ? 4 : 8; k < n3; k++) { const t = k / (n3 - 1); feather(v3.lerp(sh, wrist, 0.12 + t * 0.85), v3.norm(v3.lerp(back, outD, 0.3)), (0.8 - t * 0.15) * WS, 0.3, C2, 0.16); }
  // lưỡi băng: đầu lông chính bị đóng băng thành lưỡi pha lê sắc
  if (o.ice && !broken) for (let k = 0; k < Math.ceil(nP * 0.6); k += 1) { const t = k / (nP - 1 || 1); const dir = v3.norm(v3.lerp(outD, back, 0.15 + t * 0.75)); const base = v3.lerp(wrist, v3.lerp(elbow, wrist, 0.7), t * 0.5); const L = (2.6 - t * 0.7) * FS; const tipP = v3.madd(base, dir, L * 0.78); E.shard(v3.madd(tipP, dir, L * 0.05), v3.madd(tipP, dir, L * 0.3), 0.07 * WS, o.ice, { part: pid, twist: 0.2 }); }
  E.spike(wrist, off(wrist, 0.45, side * 0.35, 0.35), 0.11, cols.claw || '#e8dcc0', { bend: v3.mul(fr.U, 0.12), sec: SEC.claw(), up: fr.S });
}
// ---------------- cánh tán cây (Thảo Long): xương là cành gỗ xương xẩu, màng là thảm lá, trên mặt cánh mọc các cụm tán ----------------
function wingCanopy(b, E, body, wp, side, broken, o = {}) {
  if (!body || !wp) return;
  const K = wingKin(b, body, wp, side, o); const { fr, sh, elbow, wrist, tips, root, N } = K; const pid = o.part;
  const wood = '#4a3826', R = seeded(side > 0 ? 71 : 37);
  E.loft([sh, elbow, wrist], wood, { part: pid, pat: 'bark', ps: 3.5, sub: 4, r: [0.4, 0.26, 0.18], rough: 0.08, sec: SEC.keel(10, 0.2, 0.8), up: N, ridges: { n: 6, d: 0.06, tw: 0.4, p: 3, dark: 0.35 } });
  E.blob(elbow, frameDir(v3.sub(wrist, elbow), N), 0.3, 0.26, 0.26, '#3a2a1c', { part: pid, pat: 'bark', ps: 6, rough: 0.12, rings: 6, seg: 10 });
  const fingers = broken ? [tips[0]] : tips;
  const branch = (t, k) => { const kink = v3.add(v3.mul(N, 0.32), v3.mul(fr.F, (R() - 0.5) * 0.4)); const mid = v3.add(v3.lerp(wrist, t, 0.45), kink); E.loft([wrist, mid, t], wood, { part: pid, pat: 'bark', ps: 5, sub: 4, r: [0.15, 0.09, 0.03], rough: 0.06, seg: 8 }); for (let q = 0; q < 2; q++) { const p0 = v3.lerp(mid, t, 0.3 + q * 0.3), tw = v3.add(p0, v3.add(v3.mul(N, 0.4 + R() * 0.3), v3.mul(v3.norm(v3.sub(t, wrist)), 0.3))); E.loft([p0, tw], wood, { sub: 0, r: [0.05, 0.01], seg: 5, pat: 'bark', ps: 8 }); } return mid; };
  const mids = fingers.map(branch);
  // thảm lá (mặt dưới tán)
  const leafM = E.mat('#2c5620', { part: pid, pat: 'pebble', ps: 4.5, bump: 0.35, e: o.memEmis });
  const along = (a, t, m) => { const pts = catmull([a, m, t], 6); return (k) => { const x = k * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(x)); return v3.lerp(pts[i], pts[i + 1], x - i); }; };
  const mem = (A, Bf, sc) => E.surf(10, 9, (t, u) => { let p = v3.lerp(A(t), Bf(t), u); p = v3.madd(p, N, -K.sag * 0.8 * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, t * 1.1))); const dO = v3.norm(v3.sub(v3.lerp(A(1), Bf(1), 0.5), v3.lerp(A(0), Bf(0), 0.5))); return v3.madd(p, dO, -sc * Math.sin(Math.PI * u) * t * t); }, leafM, { shade: (t, u) => 0.85 + 0.25 * Math.pow(Math.abs(Math.sin(u * 7 + t * 5)), 3) });
  if (!broken) { mem(along(wrist, tips[0], mids[0]), along(wrist, tips[1], mids[1]), 0.35); mem(along(wrist, tips[1], mids[1]), along(wrist, tips[2], mids[2]), 0.4); mem((t) => v3.lerp(wrist, tips[2], t), (t) => v3.lerp(sh, root, t), 0.3); }
  // các cụm tán lá dày trên mặt cánh — dáng như tán cây khi nhìn từ trên
  const greens = ['#3e7a2c', '#4f8a38', '#2f6a24', '#5e9a42', '#6fae46'];
  const clump = (p, r) => { E.blob(v3.madd(p, N, r * 0.4), frameDir(fr.F, N), r, r * 0.9, r * 0.55, greens[(R() * greens.length) | 0], { part: pid, pat: 'pebble', ps: 6, rough: 0.22, rings: 6, seg: 11, lod: false }); };
  fingers.forEach((t, i) => { for (const k of [0.35, 0.62, 0.9]) clump(v3.lerp(mids[i], t, k), (0.55 - k * 0.15) * (broken ? 0.6 : 1)); });
  if (!broken) { const cov = (u, v) => { const a0 = v3.lerp(wrist, tips[0], u), a1 = v3.lerp(wrist, tips[1], u), a2 = v3.lerp(wrist, tips[2], u), a3 = v3.lerp(sh, root, u); return v < 0.33 ? v3.lerp(a0, a1, v * 3) : v < 0.66 ? v3.lerp(a1, a2, (v - 0.33) * 3) : v3.lerp(a2, a3, (v - 0.66) * 3); }; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const u = 0.3 + i * 0.2, v = 0.08 + j * 0.28 + (i % 2) * 0.06; clump(cov(u, Math.min(0.95, v)), 0.62 + u * 0.18 - (j === 3 ? 0.12 : 0)); } clump(v3.lerp(elbow, wrist, 0.5), 0.45); }
  // lá rủ mép sau + vài bông hoa nhỏ
  for (let k = 0; k < 10; k++) { const t = k / 9, p0 = v3.lerp(fingers[Math.min(fingers.length - 1, Math.floor(t * fingers.length))], root, t * 0.3); const out = v3.norm(v3.sub(p0, sh)); E.ext('leafW', SH.leaf, 1, 0.2, p0, v3.mul(v3.norm(v3.add(out, v3.mul(N, -0.4))), 0.7), v3.mul(v3.norm(v3.cross(out, N)), 0.32), v3.mul(N, 0.02), greens[k % greens.length], { part: pid }); }
  if (!broken) for (let k = 0; k < 5; k++) { const t = tips[k % 3], p0 = v3.madd(v3.lerp(mids[k % 3], t, 0.5 + k * 0.08), N, 0.45); E.dot(p0, 0.09, k % 2 ? '#ff8ad8' : '#fff6a0', { e: k % 2 ? [0.3, 0.05, 0.2] : [0.3, 0.3, 0.1] }); }
  E.spike(wrist, v3.madd(v3.madd(wrist, v3.norm(v3.sub(wrist, elbow)), 0.45), N, 0.25), 0.12, '#3a2a1c', { bend: v3.mul(N, 0.1), pat: 'bark', ps: 8 });
}
const bellySel = (p) => (t, s, u) => (u < -0.4 ? 'belly' : p);
// nội suy Catmull-Rom 1 chiều theo tham số dây cung (mượt, không gãy khúc giữa các mốc)
function profFn(fr, vals) { return (t) => { let i = 0; while (i < fr.length - 2 && t > fr[i + 1]) i++; const u = clamp((t - fr[i]) / Math.max(1e-6, fr[i + 1] - fr[i]), 0, 1); const v0 = vals[Math.max(0, i - 1)], v1 = vals[i], v2 = vals[i + 1], v3_ = vals[Math.min(vals.length - 1, i + 2)]; const u2 = u * u, u3 = u2 * u; return Math.max(0.02, 0.5 * (2 * v1 + (-v0 + v2) * u + (2 * v0 - 5 * v1 + 4 * v2 - v3_) * u2 + (-v0 + 3 * v1 - 3 * v2 + v3_) * u3)); }; }
// cột sống liền một khối (đuôi → hông → bụng → ngực → cổ → gáy): st = [{p, r, w, h}]
function spineBody(E, st, col, o = {}) {
  st = st.filter((q) => q.p); const pts = st.map((q) => q.p);
  const L = [0]; for (let i = 1; i < pts.length; i++) L[i] = L[i - 1] + v3.len(v3.sub(pts[i], pts[i - 1])); const fr = L.map((l) => l / (L[L.length - 1] || 1));
  const rF = profFn(fr, st.map((q) => q.r)), wF = profFn(fr, st.map((q) => q.w || 1)), hF = profFn(fr, st.map((q) => q.h || 1));
  const keel = o.keel != null ? o.keel : 0.3;
  E.loft(pts, col, Object.assign({ sub: 4, r: rF, w: wF, h: hF, sec: SEC.keel(16, keel, o.belly || 0.7), rough: 0.03, dome: 0.6 }, o));
  // điểm trên sống lưng tại mốc i (lệch ngang s theo tỉ lệ bề rộng)
  return { top: (i, sOff = 0, k = 1) => v3.add(st[i].p, [0, 0, st[i].r * (st[i].h || 1) * (1 + keel) * k - Math.abs(sOff) * 0.3]), side: (i, sd) => st[i].r * (st[i].w || 1) * sd, st };
}
// chùm lông: 3–5 sợi nhọn toả theo hướng, mặt cắt dẹt
function furTuft(E, base, dir, len, r, col, o = {}) {
  if (!base) return; const d = v3.norm(dir), fr = frameDir(d); const n = o.n || 3;
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU + (o.rot || 0), sp = o.spread != null ? o.spread : 0.35; const dd = v3.norm(v3.add(d, v3.add(v3.mul(fr.S, Math.cos(a) * sp), v3.mul(fr.U, Math.sin(a) * sp * 0.6)))); E.spike(base, v3.madd(base, dd, len * (0.8 + 0.4 * hsh(k * 7 + len))), r, col, { sec: SEC.lens(6), up: fr.U, bend: v3.mul(o.droop || [0, 0, -0.1], len), flat: false, seg: 6, pat: 'fur', ps: 6 }); }
}
const sampleLine = (pts, n) => { const P = catmull(pts.filter(Boolean), 4); const out = []; for (let i = 0; i < n; i++) out.push(P[Math.round((i / Math.max(1, n - 1)) * (P.length - 1))]); return out; };

// =====================================================================
// 1. THẢO MỘC LONG — Sylvaroth
// =====================================================================
MODELS.sylvaroth = (b, E) => {
  E.defPat = { pat: 'bark', ps: 2.2 };
  const { fr, off } = bfr(b);
  let body = P3(b, 'body'), neck = P3(b, 'neck'), head = P3(b, 'head'), t1 = P3(b, 'tail1'), t2 = P3(b, 'tail2'), club = P3(b, 'club'), fl = P3(b, 'flower');
  neck = keepLen(b, 'neck', off(body, 2.4, 0, 0.8), neck); head = keepLen(b, 'head', neck, head); t1 = keepLen(b, 't1', off(body, -2.3, 0, 0.15), t1); t2 = keepLen(b, 't2', t1, t2); club = keepLen(b, 'club', t2, club);
  const wood = '#5a4430', woodD = '#3a2a1c', woodL = '#7a5e40', dark = '#2a1e12';
  const em = b.enraged ? '#2a0818' : null, R = seeded(9173);
  // ---- thân GỖ cổ thụ: vỏ cây nứt dọc, bụng gỗ sáng có vân, rêu bám ----
  const headBack = off(head, -0.75, 0, -0.05);
  const tEnd = club || (t2 && off(t2, -1.4, 0, 0));
  const I = INF(b);
  const SP = spineBody(E, [
    { p: tEnd, r: 0.42 }, { p: t2, r: 0.66 }, { p: t1, r: 1.0, h: 0.95 },
    { p: off(body, -2.3, 0, 0.15), r: 1.25, w: 1.05 }, { p: off(body, -1.0, 0, 0.3), r: 1.42, w: 1.15 },
    { p: off(body, 0.4, 0, 0.05), r: 1.44 * I, w: 1.1, h: 1.1 }, { p: off(body, 1.5, 0, 0.2), r: 1.5 * I, w: 1.12, h: 1.14 },
    { p: off(body, 2.4, 0, 0.8), r: 1.08 }, { p: neck, r: 0.8 }, { p: headBack, r: 0.62, h: 0.95 },
  ], wood, { part: 'body', ps: 2.0, patSel: (t, s0, u) => (u < -0.45 ? 'wood' : 'bark'), e: em, gc: [0.28, 0.95, 0.5], glow: (t, a) => Math.pow(Math.max(0, Math.sin(a * 3 + t * 21) * Math.sin(t * 7 - a)), 14) * (0.55 + 0.25 * Math.sin(b.t * 0.05 + t * 6)), keel: 0.3, belly: 0.72, ridges: { n: 11, d: 0.045, tw: 0.15, p: 3, dark: 0.4 }, shade: (t, s0, u) => (u < -0.4 ? 1.35 : 1) });
  // rêu phủ lưng & hai sườn
  for (let i = 1; i <= 8; i++) { const tp = SP.top(i, 0, 0.9), r = SP.st[i].r; E.plate(v3.add(tp, [0, 0, -r * 0.2]), frameOf(b.dir), r * 0.75, r * 0.95, r * 0.32, -Math.PI, Math.PI, 0, 90 * DEG3, 0.05, i % 2 ? '#3a6a26' : '#4e8432', { part: 'body', pat: 'pebble', ps: 5, noInner: true, lump: (u, v) => 0.08 * Math.sin(u * 5 + v * 3 + i), nu: 14, nv: 4 }); }
  // ---- hệ sinh thái nhỏ trên lưng: dương xỉ, cây non, nấm, hoa dại, dây leo rủ ----
  const topAt = (i, sd) => v3.madd(SP.top(i, 0, 1.0), fr.S, SP.side(i, sd) * 0.35);
  for (const [i, sd, h] of [[4, -0.6, 1.6], [6, 0.7, 1.3], [3, 0.5, 1.0]]) { const b0 = topAt(i, sd), tip = v3.add(b0, [0, 0, h]); E.loft([b0, v3.add(v3.lerp(b0, tip, 0.5), [0.08, 0.05, 0]), tip], woodD, { sub: 3, r: [0.12, 0.08, 0.05], pat: 'bark', ps: 8, ridges: { n: 4, d: 0.08, p: 3 } }); for (let k = 0; k < 3; k++) E.blob(v3.add(tip, [(k - 1) * 0.3, (k % 2 - 0.5) * 0.3, 0.1 + k * 0.12]), fr, 0.45 - k * 0.08, 0.42 - k * 0.08, 0.3, ['#3e7a2c', '#5e9a42', '#4f8a38'][k], { pat: 'fur', ps: 6, rough: 0.25, rings: 5, seg: 9, lod: false }); }
  for (let k = 0; k < 9; k++) { const i = 2 + (k % 7), sd = (R() - 0.5) * 1.6; furTuft(E, topAt(i, sd), v3.add([0, 0, 1], v3.mul(fr.S, sd * 0.4)), 0.55 + R() * 0.3, 0.1, ['#4f8a38', '#3e7a2c', '#6fae46'][k % 3], { n: 3, spread: 0.7, rot: k }); }
  for (let k = 0; k < 7; k++) { const i = 2 + ((k * 3) % 7), sd = (R() - 0.5) * 1.4; const b0 = topAt(i, sd), hh = 0.18 + R() * 0.2, glowM = k % 3 === 0; E.loft([b0, v3.add(b0, [0, 0, hh])], '#e8e0c8', { sub: 0, r: [0.05, 0.04], seg: 6 }); E.blob(v3.add(b0, [0, 0, hh + 0.03]), fr, 0.13, 0.13, 0.07, glowM ? '#5affd8' : '#c8402a', { e: glowM ? [0.1, 0.5, 0.4] : null, pat: 'none', rings: 5, seg: 9 }); if (!glowM) for (let q = 0; q < 3; q++) E.dot(v3.add(b0, [Math.cos(q * 2) * 0.07, Math.sin(q * 2) * 0.07, hh + 0.08]), 0.025, '#fff6e8'); }
  for (let k = 0; k < 6; k++) { const i = 2 + (k % 7), sd = (R() - 0.5) * 1.8; const p0 = v3.add(topAt(i, sd), [0, 0, 0.12]); for (let q = 0; q < 5; q++) { const a = (q / 5) * TAU; E.ext('petalS', SH.petal, 1, 0.2, p0, [Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0.05], [-Math.sin(a) * 0.08, Math.cos(a) * 0.08, 0], [0, 0, 0.01], k % 2 ? '#ff8ad8' : '#fff0a0'); } E.dot(p0, 0.04, '#ffd23a'); }
  for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const i = 3 + k, p0 = v3.madd(SP.top(i, 0, 0.55), fr.S, SP.side(i, sd) * 0.85); const sw = Math.sin(b.t * 0.04 + k) * 0.08; const pts = [p0, v3.add(p0, [sw, sd * 0.15, -0.6]), v3.add(p0, [sw * 2, sd * 0.2, -1.2 - k * 0.15])]; E.loft(pts, '#2f5a1e', { sub: 3, r: 0.035, seg: 5, pat: 'none' }); for (let q = 1; q < 4; q++) { const lp = v3.lerp(pts[1], pts[2], q / 4); E.ext('leafV', SH.leaf, 1, 0.2, lp, [0.12, sd * 0.18, 0], [0, 0, 0.1], [0, 0, 0.01], '#4f8a38'); } }
  // ---- đầu gỗ + râu rêu ----
  const hfr = frameDir(v3.sub(head, headBack), [0, 0, 1]);
  const ho = (f, s0, u) => v3.at(head, hfr, f, s0, u);
  dragonHead(b, E, ho, hfr, { k: 1.2, top: '#5e5230', jaw: wood, dark: woodD, part: 'head', open: 0.03 + JAW(b) * 0.42, eye: '#b8ff5a', eyeE: '#5ad81a', eyeR: 0.18, pat: 'bark', ps: 5, fang: true, tooth: '#e8dcb8' });
  for (let k = 0; k < 5; k++) furTuft(E, ho(0.4 - k * 0.25, (k - 2) * 0.12, -0.7), [0, 0, -1], 0.5 + (k % 2) * 0.2, 0.09, k % 2 ? '#3e7a2c' : '#4f8a38', { n: 3, spread: 0.4, droop: [0, 0, -0.1] });
  // ---- cặp SỪNG DÊ dài cong vút ra sau, có ngấn vòng, dây hoa quấn ----
  const hb = brk(b, 'head');
  for (const sd of [-1, 1]) {
    const pts = [ho(-0.45, sd * 0.42, 0.62), ho(-0.95, sd * 0.62, 1.35), ho(-1.75, sd * 0.88, 1.6), ho(-2.55, sd * 1.15, 1.15), ho(-2.85, sd * 1.4, 0.45), ho(-2.6, sd * 1.55, -0.05)];
    const use = hb ? pts.slice(0, 3) : pts;
    E.loft(use, '#d8c8a0', { part: 'head', sub: 4, r: hb ? [0.3, 0.26, 0.2] : [0.3, 0.27, 0.22, 0.16, 0.09, 0.02], sec: SEC.keel(10, 0.35, 0.8), pat: 'hammered', ps: 14, shade: (t) => (1 - 0.32 * Math.pow(Math.abs(Math.sin(t * (hb ? 18 : 42))), 5)) * (1 - t * 0.35), cap1: hb, flat: false });
    if (!hb) for (let k = 1; k < 5; k++) { const p0 = v3.lerp(pts[k], pts[k + 1], 0.4); E.ext('leafH', SH.leaf, 1, 0.2, v3.add(p0, [0, 0, 0.18]), [0.12, sd * 0.18, 0.12], [0, 0, 0.1], [0, 0, 0.01], '#5e9a42'); if (k % 2) E.dot(v3.add(p0, [0, 0, 0.22]), 0.06, '#ff8ad8', { e: [0.4, 0.08, 0.3] }); }
  }
  // ---- hoa linh hồn trên lưng (bộ phận phá được) ----
  if (fl) { const flTop = SP.top(5, 0, 1.0); fl[2] = Math.max(fl[2], flTop[2] + 0.2);
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + ring * 0.5 + b.t * 0.002, r = ring ? 0.75 : 1.15, tilt = ring ? 0.9 : 0.45;
      const dir = [Math.cos(a), Math.sin(a), 0];
      E.ext('petal', SH.petal, 1, 0.22, v3.madd(fl, dir, 0.15), v3.mul(v3.norm(v3.add(dir, [0, 0, tilt])), r), v3.mul([-Math.sin(a), Math.cos(a), 0], r * 0.55), v3.mul(v3.norm(v3.cross(v3.norm(v3.add(dir, [0, 0, tilt])), [-Math.sin(a), Math.cos(a), 0])), 0.08), ring ? '#e87ac4' : '#c24f9e', { part: 'flower', e: ring ? '#3a0a2a' : '#22041a' });
    }
    E.blob(v3.add(fl, [0, 0, 0.2]), fr, 0.42, 0.42, 0.32, '#7affe0', { e: '#2fae90', out: false, rough: 0.12, pat: 'none' });
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; E.spike(v3.add(fl, [0, 0, 0.2]), v3.add(fl, [Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0.75]), 0.04, '#fff6a0', { e: '#a08a10', out: false, flat: false }); }
  }
  // ---- chân như gốc cây, móng như rễ ----
  for (const s0 of [-1, 1]) legRig(b, E, off(body, -1.0, s0 * 1.25, -0.25), P3(b, s0 < 0 ? 'legL' : 'legR'), { skin: wood, dark: woodD, claw: '#2a1e12' }, { r0: 0.98, r1: 0.52, digi: true, kneeF: 0.85, hockB: 0.6, ph: s0 > 0 ? Math.PI : 0, toes: 4, pat: 'bark', ps: 2.6 });
  // ---- cánh tán cây ----
  for (const s0 of [-1, 1]) { const id = s0 < 0 ? 'wingL' : 'wingR'; wingCanopy(b, E, body, P3(b, id), s0, brk(b, id), { part: id, shF: 1.3, shS: 1.15, shU: 1.75, foldOut: 0.75, amp: 0.6 }); }
  // ---- chuỳ đuôi: gốc cây u nần mọc gai gỗ ----
  if (club) {
    E.blob(club, fr, 1.05, 0.9, 0.85, woodD, { part: 'club', pat: 'bark', ps: 2.2, rough: 0.14, ridges: { n: 7, d: 0.12, tw: 0.6, p: 4, dark: 0.4 }, rings: 8, seg: 14 });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, el = (i % 3) * 0.35 - 0.1; const d = [Math.cos(a) * Math.cos(el), Math.sin(a) * Math.cos(el), Math.sin(el) + 0.2]; E.spike(v3.madd(club, d, 0.7), v3.madd(club, d, 1.6), 0.17, '#4a3826', { part: 'club', bend: [0, 0, 0.12], pat: 'bark', ps: 8 }); }
    furTuft(E, v3.add(club, [0, 0, 0.75]), [0, 0, 1], 0.6, 0.12, '#4f8a38', { n: 5, spread: 0.7 });
  }
};

// =====================================================================
// 2. HUYỀN THIẾT GIÁC LONG — Karkadonn
// =====================================================================
MODELS.karkadonn = (b, E) => {
  E.defPat = { pat: 'pebble', ps: 1.5 };
  const { fr, off } = bfr(b);
  let body = P3(b, 'body'), head = P3(b, 'head'), tail = P3(b, 'tail');
  head = keepLen(b, 'head', off(body, 2.3, 0, 0.2), head); tail = keepLen(b, 'tail', off(body, -2.6, 0, 0.1), tail);
  const hide = '#3a3430', steel = '#24201e', rimC = '#8a8070', stud = '#a09888', crackC = b.enraged ? [1.4, 0.45, 0.08] : [0.75, 0.24, 0.04];
  const I = INF(b);
  const armor = (ps) => E.mat(steel, { pat: 'rock', ps: ps || 1.4, gc: crackC, bump: 0.25 });
  const rimM = E.mat(rimC, { pat: 'hammered', ps: 5 });
  // ---- lõi thân: thấp, rộng, lưng phẳng như thân xe tăng ----
  E.loft([off(body, -2.9, 0, -0.1), off(body, -1.2, 0, 0.05), off(body, 0.8, 0, 0.15), off(body, 2.4, 0, 0.2)], hide, { part: 'body', sub: 4, r: [0.8, 1, 1, 0.86], w: 2.55 * I, h: 1.55 * I, sec: SEC.keel(16, 0.12, 0.55), rough: 0.04, dome: 0.5 });
  // ---- 7 vành giáp ngang chồng lớp (như tê tê/giáp xác), vành vai cao hơn tạo u; đinh tán xương dọc mép ----
  const bandFr = frameOf(b.dir, -0.22), S = bandFr.S;
  for (let i = 0; i < 7; i++) {
    const f = 2.35 - i * 0.82, hump = 1 + 0.12 * Math.exp(-Math.pow((i - 1.2) / 1.2, 2)) - (i >= 5 ? (i - 4) * 0.05 : 0);
    const c = off(body, f, 0, -0.15), rs = 2.75 * hump * I, ru = 1.95 * hump * I;
    E.plate(c, bandFr, 0.62, rs, ru, -Math.PI, Math.PI, -12 * DEG3, 90 * DEG3, 0.22, armor(1.4), { part: 'body', rim: rimM, glow: (u, v) => Math.pow(Math.max(0, Math.sin(u * 4 + i * 1.7) * Math.cos(v * 2.5)), 16) * 1.8 + (v < 0 ? 0.35 : 0), lump: (u, v) => 0.025 * Math.sin(u * 9 + v * 6 + i), nu: 24, nv: 7 });
    for (let k = 0; k < 9; k++) { const th = (-0.8 + (k / 8) * 1.6) * Math.PI / 2; const n = v3.norm(v3.add(v3.mul(S, Math.sin(th)), [0, 0, Math.cos(th)])); const p = v3.add(v3.add(c, v3.mul(bandFr.F, -0.28)), v3.add(v3.mul(S, Math.sin(th) * rs * 1.01), [0, 0, Math.cos(th) * ru * 1.01])); E.spike(p, v3.madd(p, n, 0.22 + (k === 4 ? 0.2 : 0)), 0.15, stud, { rp: [0.15, 0.11, 0.04], seg: 7, pat: 'hammered', ps: 8 }); }
  }
  // ---- váy giáp hai bên che nửa trên chân (như xích xe tăng), mép dưới đinh tán + khe sáng ----
  for (const sd of [-1, 1]) {
    const c = off(body, -0.2, sd * 1.7, 0.0), sf = frameOf(b.dir + sd * Math.PI / 2, 0.12);
    E.plate(c, sf, 1.05, 3.55, 1.45, -1.25, 1.25, -62 * DEG3, 22 * DEG3, 0.2, armor(1.2), { part: 'body', rim: rimM, glow: (u, v) => (v < -0.85 ? 0.9 : 0) + Math.pow(Math.max(0, Math.sin(u * 7)), 30) * 0.6, lump: (u, v) => 0.03 * Math.sin(u * 8 + v * 5), nu: 20, nv: 6 });
    for (let k = 0; k < 8; k++) { const u = -1.1 + (k / 7) * 2.2, v = -55 * DEG3; const p = v3.at(c, sf, Math.cos(v) * Math.cos(u) * 1.07, Math.cos(v) * Math.sin(u) * 3.6, Math.sin(v) * 1.48); E.spike(p, v3.madd(p, sf.F, 0.2), 0.12, stud, { rp: [0.12, 0.09, 0.03], seg: 6 }); }
  }
  // ---- ống xả nhiệt trên vai ----
  for (const s of [-1, 1]) { const v0 = off(body, 1.2, s * 1.2, 1.7), v1 = off(body, 1.05, s * 1.55, 3.0); E.loft([v0, v3.lerp(v0, v1, 0.5), v1], steel, { pat: 'hammered', ps: 4, sub: 2, r: [0.42, 0.34, 0.36], seg: 12, ridges: { n: 6, d: 0.05, p: 6, dark: 0.3 }, cap1: false, dome: false }); E.loft([v1, v3.add(v1, [0, 0, 0.15])], rimC, { sub: 0, r: [0.42, 0.44], seg: 12, cap0: false, cap1: false, dome: false }); E.blob(v3.add(v1, [0, 0, 0.02]), fr, 0.3, 0.3, 0.05, '#ff7a2a', { e: b.enraged || b.mem.drill ? '#ff6a1a' : '#6a2004', out: false, pat: 'none' }); }
  // ---- cổ ngắn bọc giáp + đầu + khiên diềm cổ ----
  const nb = off(body, 2.3, 0, 0.2), hb0 = off(head, -0.9, 0, 0);
  E.loft([nb, v3.lerp(nb, hb0, 0.5), hb0], hide, { sub: 2, r: [1.25, 0.95, 0.8], w: 1.15, h: 0.95, sec: SEC.keel(14, 0.2, 0.7), rough: 0.04, shade: (t, s0) => 1 - 0.18 * Math.pow(Math.abs(Math.sin(t * 16)), 8) });
  const hfr = frameDir(v3.sub(head, hb0)); const ho = (f, s0, u) => v3.at(head, hfr, f, s0, u);
  dragonHead(b, E, ho, hfr, { k: 1.75, w: 1.3, h: 0.86, top: '#46403b', jaw: '#2e2824', dark: '#1e1a18', part: 'head', open: 0.05 + JAW(b) * 0.35, eye: '#ffb030', eyeE: '#b06000', eyeR: 0.16, teeth: 4, pat: 'pebble', ps: 3 });
  // giáp mũi chồng 2 lớp
  for (let k = 0; k < 2; k++) E.plate(ho(0.2 + k * 0.55, 0, 0.42 - k * 0.12), frameOf(b.dir, -0.15), 0.55, 0.85 - k * 0.15, 0.4, -Math.PI, Math.PI, 0, 90 * DEG3, 0.12, armor(2.2), { part: 'head', rim: rimM, nu: 14, nv: 4 });
  // khiên diềm cổ: tấm lớn dựng sau đầu, mép gai
  { const fc = ho(-1.45, 0, 0.75), ffr = frameOf(b.dir, 0.8);
    E.plate(fc, ffr, 0.55, 2.6, 2.3, Math.PI * 0.5, Math.PI * 1.5, -5 * DEG3, 88 * DEG3, 0.24, armor(1.6), { part: 'head', rim: rimM, glow: (u, v) => Math.pow(Math.max(0, Math.sin(u * 6) * Math.sin(v * 2)), 18) * 1.2, lump: (u, v) => 0.03 * Math.sin(u * 7 + v * 5), nu: 18, nv: 6 });
    for (let k = 0; k < 7; k++) { const th = (-0.85 + (k / 6) * 1.7) * Math.PI / 2; const d = v3.norm(v3.add(v3.mul(ffr.S, Math.sin(th)), v3.mul(ffr.U, Math.cos(th)))); const p = v3.add(v3.madd(fc, ffr.F, -0.4), v3.add(v3.mul(ffr.S, Math.sin(th) * 2.55), v3.mul(ffr.U, Math.cos(th) * 2.25))); E.spike(p, v3.add(v3.madd(p, d, 0.7 + (k === 3 ? 0.35 : 0)), v3.mul(ffr.F, -0.25)), 0.2, rimC, { sec: SEC.keel(8, 0.3, 0.9), pat: 'hammered', ps: 6 }); } }
  for (const s of [-1, 1]) E.spike(ho(-0.3, s * 0.95, -0.2), ho(-0.9, s * 1.55, -0.35), 0.18, rimC, { pat: 'hammered', ps: 6 });
  // sừng khoan: rãnh xoắn quay khi khoan
  const hbk = brk(b, 'horn');
  const hBase = ho(1.5, 0, 0.55), hTip = ho(hbk ? 2.4 : 4.6, 0, hbk ? 0.8 : 1.45);
  const spin = b.t * (b.mem.drill ? 0.6 : 0.015);
  E.loft([hBase, v3.lerp(hBase, hTip, 0.5), hTip], '#6a6662', { part: 'horn', pat: 'hammered', ps: 3, sub: 3, r: hbk ? [0.72, 0.58, 0.48] : [0.72, 0.42, 0.0], seg: 14, ridges: { n: 3, d: 0.16, tw: hbk ? 0.4 : 2.4, ph: spin, p: 2, dark: 0.45 }, flat: hbk, rough: hbk ? 0.14 : 0.02, up: hfr.U, cap1: hbk });
  // ---- 4 chân cột: đùi nằm dưới váy giáp, ống chân bọc vành giáp, móng tù to ----
  for (const [id, f, s, ph] of [['legFL', 2.1, -1, 0], ['legFR', 2.1, 1, Math.PI], ['legBL', -1.6, -1, Math.PI], ['legBR', -1.6, 1, 0]]) {
    const hip = off(body, f, s * 1.55, 0.0), leg = P3(b, id), pr = part(b, id);
    legRig(b, E, hip, leg, { skin: hide, dark: '#2a2624', claw: '#5a524a' }, { r0: 1.12, r1: 0.8, kneeF: 0.1, liftMul: 0.7, ph, toes: 3, part: id, pat: 'pebble', ps: 2 });
    if (leg && !pr.brk) for (let k = 0; k < 2; k++) { const fz = 0.04 + lift(b, ph) * 0.7; const c = v3.lerp(hip, [leg[0], leg[1], fz + 0.9], 0.55 + k * 0.25); E.plate(c, frameOf(b.dir), 0.98 - k * 0.06, 0.98 - k * 0.06, 0.42, 0, TAU, -35 * DEG3, 60 * DEG3, 0.12, armor(2), { rim: rimM, nu: 16, nv: 4 }); }
    if (pr.brk && leg) { const mid = v3.lerp(hip, [leg[0], leg[1], 0.6], 0.5); E.plate(mid, frameOf(b.dir), 0.95, 0.95, 0.75, 0, TAU, -40 * DEG3, 60 * DEG3, 0.14, pr.broken ? '#6a3a2e' : steel, { part: id, gc: crackC, glow: pr.broken ? (u, v) => 0.8 : null, lump: (u, v) => (pr.broken ? 0.12 * Math.sin(u * 9) : 0.03 * Math.sin(u * 6 + v * 4)), nu: 14, nv: 5, flat: pr.broken }); }
  }
  // ---- đuôi ngắn bọc vành giáp + chuỳ xương gai ----
  const tEnd = tail && off(tail, -1.7, 0, -0.35);
  E.loft([off(body, -2.6, 0, 0.1), tail, tEnd], hide, { part: 'tail', sub: 4, r: [1.2, 0.85, 0.42], w: 1.05, h: 0.8, sec: SEC.keel(12, 0.2, 0.7), rough: 0.04 });
  for (const p of sampleLine([off(body, -2.6, 0, 0.1), tail, tEnd], 5)) E.plate(v3.add(p, [0, 0, 0.0]), frameOf(b.dir, -0.25), 0.45, 1.0, 0.85, -Math.PI, Math.PI, -5 * DEG3, 90 * DEG3, 0.14, armor(2), { rim: rimM, nu: 14, nv: 4 });
  if (tEnd) { E.blob(tEnd, fr, 0.85, 0.95, 0.7, steel, { part: 'tail', pat: 'rock', ps: 2, rough: 0.08 }); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; const d = v3.norm(v3.add(v3.mul(fr.S, Math.cos(a)), [0, 0, Math.sin(a) * 0.8 + 0.1])); E.spike(v3.madd(tEnd, d, 0.6), v3.madd(tEnd, d, 1.2), 0.17, rimC, { pat: 'hammered', ps: 6 }); } }
};

// =====================================================================
// 3. VĨNH HÀN BĂNG DỰC LONG — Glaciavern
// =====================================================================
MODELS.glaciavern = (b, E) => {
  E.defPat = { pat: 'scale', ps: 3.4 };
  const { fr, off } = bfr(b);
  let body = P3(b, 'body'), neck = P3(b, 'neck'), crest = P3(b, 'crest'), t1 = P3(b, 'tail1'), blade = P3(b, 'blade');
  neck = keepLen(b, 'neck', off(body, 2.1, 0, 0.7), neck); crest = keepLen(b, 'crest', neck, crest); t1 = keepLen(b, 't1', off(body, -1.9, 0, 0.1), t1); blade = keepLen(b, 'blade', t1, blade);
  const pearl = '#c8def0', ice = E.mat('#d8f4ff', { a: 0.86, e: [0.05, 0.18, 0.3], bump: 0.15 }), helm = E.mat('#c8e2f2', { e: [0.04, 0.1, 0.16], pat: 'rock', ps: 3.5, bump: 0.3 }), helmRim = E.mat('#f2fbff', { e: [0.25, 0.45, 0.6], pat: 'hammered', ps: 10 }), visorM = E.mat('#4e7a9e', { e: [0.03, 0.1, 0.18], pat: 'hammered', ps: 8 });
  // ---- thân RỒNG PHƯƠNG ĐÔNG: thon dài, uốn lượn như sóng ----
  const wv = (f, A) => Math.sin(f * 0.85 - b.t * 0.045) * A, wz = (f) => Math.sin(f * 0.95 - b.t * 0.05 + 1) * 0.35;
  const Pw = (f, k = 1) => off(body, f, wv(f, 1.15) * k, 0.25 + wz(f) * k);
  const cb0 = off(crest, -0.65, 0, -0.08);
  const tEnd = blade || (t1 && off(t1, -1.8, 0, -0.1));
  const I = INF(b);
  const SP = spineBody(E, [
    { p: tEnd, r: 0.2 }, { p: t1 && tEnd && v3.add(v3.lerp(t1, tEnd, 0.5), v3.mul(fr.S, wv(-4, 0.6))), r: 0.36 }, { p: t1, r: 0.48 },
    { p: Pw(-2.7), r: 0.52 }, { p: Pw(-1.7), r: 0.6 }, { p: Pw(-0.6), r: 0.66 }, { p: Pw(0.5), r: 0.7 * I }, { p: Pw(1.5, 0.5), r: 0.74 * I, h: 1.05 },
    { p: off(body, 2.3, 0, 0.85), r: 0.6 }, { p: neck, r: 0.52 }, { p: cb0, r: 0.46, h: 0.95 },
  ], pearl, { part: 'body', patSel: bellySel('scale'), e: b.enraged ? '#0a2a4a' : null, keel: 0.22, belly: 0.75, shade: (t, s0, u) => (u > 0.55 ? 0.68 : u < -0.35 ? 1.18 : 1) });
  // bờm sương dài phất phơ dọc sống lưng + vây pha lê
  for (let i = 1; i <= 7; i++) { const tp = SP.top(i, 0, 0.95), r = SP.st[i].r; for (let q = 0; q < 2; q++) { const sd = q ? 1 : -1; const d = v3.norm(v3.add(v3.mul(fr.F, -1), v3.add(v3.mul(fr.S, sd * 0.45), [0, 0, 0.5 + Math.sin(b.t * 0.06 + i) * 0.15]))); E.spike(tp, v3.madd(tp, d, 0.55 + r * 0.6), 0.1 + r * 0.06, q ? '#f4fbff' : '#dceefa', { sec: SEC.lens(6), flat: false, bend: v3.mul(fr.F, -0.12), pat: 'fur', ps: 10 }); } if (i % 2 === 0) E.shard(tp, v3.madd(v3.add(tp, [0, 0, 0.5 + r * 0.5]), fr.F, -0.3), 0.09 + r * 0.05, ice, {}); }
  // ---- MŨ GIÁP BĂNG kỵ sĩ: sọ bọc phiến băng góc cạnh, sống mũ, lưỡi che mày, khe mắt sáng, giáp má, sừng băng ----
  const hfr = frameDir(v3.sub(crest, cb0)); const ho = (f, s0, u) => v3.at(crest, hfr, f, s0, u);
  dragonHead(b, E, ho, hfr, { k: 0.95, top: helm, jaw: E.mat('#a8c8e0', { pat: 'rock', ps: 4, e: [0.03, 0.08, 0.12] }), dark: helmRim, part: 'crest', open: 0.03 + JAW(b) * 0.4, eye: '#5ad8ff', eyeE: '#1a90c0', eyeR: 0.13, pat: 'rock', ps: 3.5, tooth: '#eaf6ff', teeth: 5 });
  E.loft([ho(1.15, 0, 0.32), ho(0.55, 0, 0.62), ho(-0.1, 0, 0.82), ho(-0.75, 0, 0.62)], helmRim, { part: 'crest', sub: 3, r: [0.03, 0.07, 0.08, 0.05], sec: SEC.keel(6, 0.8, 0.5), flat: true });
  for (const s0 of [-1, 1]) {
    E.ext('visor', SH.tri, 1, 0.15, ho(0.0, s0 * 0.22, 0.6), v3.add(v3.mul(hfr.F, 0.85), v3.mul(hfr.U, -0.22)), v3.add(v3.mul(hfr.S, s0 * 0.5), v3.mul(hfr.U, -0.14)), v3.mul(hfr.U, 0.08), visorM, { part: 'crest' });
    E.loft([ho(0.18, s0 * 0.32, 0.36), ho(0.45, s0 * 0.52, 0.3), ho(0.66, s0 * 0.55, 0.22)], E.mat('#e8fbff', { e: [0.9, 1.4, 1.7], out: false }), { sub: 3, r: [0.03, 0.055, 0.025], w: 1, h: 0.5, seg: 6, pat: 'none' });
    E.ext('cheek', SH.tri, 1, 0.15, ho(0.15, s0 * 0.58, -0.05), v3.add(v3.mul(hfr.F, -0.6), v3.mul(hfr.U, -0.15)), v3.mul(hfr.U, -0.45), v3.mul(hfr.S, s0 * 0.06), visorM, { part: 'crest' });
    for (let q = 0; q < 3; q++) E.shard(ho(-0.4 - q * 0.15, s0 * (0.45 + q * 0.05), 0.4 - q * 0.08), ho(-1.3 - q * 0.35, s0 * (0.85 + q * 0.25), 0.75 - q * 0.25), 0.09 - q * 0.015, helm, { part: 'crest', twist: 0.3 });
  }
  // mào băng (bộ phận phá được) dựng như chùm lông mũ kỵ sĩ
  const cb = brk(b, 'crest');
  for (const k of [-2, -1, 0, 1, 2]) E.shard(ho(-0.25, k * 0.16, 0.6), ho(-1.1 - (2 - Math.abs(k)) * 0.35, k * 0.45, (cb ? 0.9 : 2.0) - Math.abs(k) * 0.25), 0.13 - Math.abs(k) * 0.015, ice, { part: 'crest' });
  // râu rồng dài uốn sóng
  for (const s0 of [-1, 1]) { const pts = []; for (let k = 0; k <= 5; k++) pts.push(v3.add(ho(0.95 - k * 0.55, s0 * (0.3 + k * 0.22), -0.12 - k * 0.12), [0, Math.sin(b.t * 0.08 + k * 0.9) * 0.12 * k * s0, Math.sin(b.t * 0.07 + k) * 0.08 * k])); E.loft(pts, '#eefaff', { sub: 3, r: [0.04, 0.035, 0.03, 0.02, 0.012, 0.0], seg: 6, e: [0.1, 0.2, 0.3], pat: 'none' }); }
  // ---- 4 chân thon có vuốt băng ----
  for (const s0 of [-1, 1]) {
    legRig(b, E, v3.madd(Pw(-1.7), fr.S, s0 * 0.45), P3(b, s0 < 0 ? 'legL' : 'legR'), { skin: pearl, dark: '#8aaac4', claw: '#eaf6ff' }, { r0: 0.52, r1: 0.26, digi: true, kneeF: 0.7, ph: s0 > 0 ? Math.PI : 0, toes: 4, pat: 'scale', ps: 4, key: 'h' });
    const fx = off(body, 1.6, s0 * 1.35, 0); legRig(b, E, v3.madd(Pw(1.5, 0.5), fr.S, s0 * 0.5), [fx[0], fx[1]], { skin: pearl, dark: '#8aaac4', claw: '#eaf6ff' }, { r0: 0.46, r1: 0.24, kneeF: -0.3, ph: s0 > 0 ? 0.6 : Math.PI + 0.6, toes: 4, pat: 'scale', ps: 4, part: 'f' + s0 });
  }
  // ---- 4 ĐÔI CÁNH LÔNG VŨ, đầu lông đóng băng thành lưỡi cắt ----
  const blades = E.mat('#cfefff', { a: 0.9, e: [0.15, 0.35, 0.55], bump: 0.1, pat: 'none' });
  const pairs = [[1.15, 1.0, 0], [0.25, 0.82, -0.55], [-0.65, 0.68, -1.1], [-1.55, 0.54, -1.65]];
  for (const s0 of [-1, 1]) { const id = s0 < 0 ? 'wingL' : 'wingR', wpM = P3(b, id); if (!wpM) continue; const broken = brk(b, id);
    pairs.forEach(([f, sc, ph], k) => { const wp = k === 0 ? wpM : [...off(body, f - 0.1, s0 * 3.6 * sc, 0).slice(0, 2), wpM[2] - k * 0.25]; wingFeather(b, E, body, wp, s0, { bone: '#9ab8d0', prim: k % 2 ? '#e8f4fa' : '#f4fbff', sec: '#b8dcf0', cov: '#8ec4e4', claw: '#d8f4ff' }, broken && k < 2, { part: k === 0 ? id : null, shF: f, shS: 0.72, shU: 0.75, sc, ph, ice: blades, lite: k > 0 }); }); }
  if (blade) { const bfr2 = frameDir(v3.sub(blade, t1 || body)); for (const a of [-0.55, 0, 0.55]) { const X = v3.mul(v3.norm(v3.add(v3.mul(bfr2.F, Math.cos(a)), v3.mul(bfr2.S, Math.sin(a)))), 2.4); E.ext('btail', SH.bladeTail, 1, 0.2, blade, X, v3.mul(bfr2.U, 0.9), v3.mul(v3.norm(v3.cross(X, bfr2.U)), 0.14), ice, { part: 'blade' }); } }
};

// =====================================================================
// 4. VIÊM NGỤC MA LONG — Ignis
// =====================================================================
MODELS.ignis = (b, E) => {
  E.defPat = { pat: 'rock', ps: 1.15 };
  const { fr, off } = bfr(b);
  let body = P3(b, 'body'), head = P3(b, 'head'), jaw = P3(b, 'jaw'), fins = P3(b, 'fins'), t1 = P3(b, 'tail1'), t2 = P3(b, 'tail2');
  head = keepLen(b, 'head', off(body, 2.1, 0, 1.5), head); t1 = keepLen(b, 't1', off(body, -2.2, 0, 0.1), t1); t2 = keepLen(b, 't2', t1, t2);
  const skin = '#2b1c1a', dark = '#140a08';
  const heat = b.enraged ? 0.8 + 0.35 * Math.sin(b.t * 0.25) : 0.5 + 0.08 * Math.sin(b.t * 0.06);
  const lava = [1.3 * heat, 0.4 * heat, 0.05 * heat];
  const crack = (t, a) => Math.pow(Math.max(0, Math.sin(a * 5 + t * 9) * Math.sin(t * 13 - a * 2)), 7) * 1.9;
  const I = INF(b);
  // ---- bạo chúa: một khối liền từ chóp đuôi → hông cao → ngực sâu dựng nghiêng → cổ ngắn dày → gáy ----
  const hb0 = off(head, -0.95, 0, -0.1), nb = off(body, 2.0, 0, 1.45);
  const SP = spineBody(E, [
    { p: t2 && off(t2, -1.8, 0, -0.5), r: 0.2 }, { p: t2, r: 0.6 }, { p: t1, r: 1.0, h: 0.95 },
    { p: off(body, -2.2, 0, 0.15), r: 1.32, w: 1.05 }, { p: off(body, -1.0, 0, 0.3), r: 1.5, w: 1.12 },
    { p: off(body, 0.3, 0, 0.45), r: 1.5 * I, w: 1.1, h: 1.12 }, { p: off(body, 1.25, 0, 0.95), r: 1.42 * I, w: 1.08, h: 1.15 },
    { p: nb, r: 1.12 }, { p: v3.add(v3.lerp(nb, hb0, 0.55), [0, 0, 0.15]), r: 0.95 }, { p: hb0, r: 0.86 },
  ], skin, { part: 'body', patSel: bellySel('rock'), e: [0.42 * heat + 0.05, 0.11 * heat + 0.01, 0.01], keel: 0.25, belly: 0.75, gc: lava, glow: crack, shade: (t, s0, u) => (u < -0.1 ? 1.25 : 1) });
  // đầu sừng + hàm (to, nặng)
  const hfr = frameDir(v3.sub(head, hb0)); const ho = (f, s, u) => v3.at(head, hfr, f, s, u);
  const jb = brk(b, 'jaw'), mouth = b.mouthGlow;
  const jo = jaw ? Math.max(mouth ? 0.35 : 0.04, JAW(b) * 0.45) : 0;
  dragonHead(b, E, ho, hfr, { k: 1.38, top: '#4a2a22', jaw: jb ? '#4a1a14' : '#5a2820', dark, part: 'head', jawPart: 'jaw', noJaw: !jaw, open: jo, jawLen: jb ? 0.6 : 1, jawFlat: jb, jawRough: jb ? 0.12 : 0.03, jawE: mouth ? '#5a1a00' : null, mouthE: mouth ? '#ff6a1a' : null, gc: lava, glow: crack, eye: '#fff0a0', eyeE: '#ffa020', eyeR: 0.16, fang: true, teeth: jb ? 3 : 6, pat: 'rock', ps: 2.6, e: [0.42 * heat + 0.05, 0.11 * heat + 0.01, 0.01] });
  for (const s of [-1, 1]) {
    E.spike(ho(-0.5, s * 0.65, 0.6), ho(-1.9, s * 1.15, 1.45), 0.3, '#1e1210', { bend: v3.add(v3.mul(hfr.U, 0.4), v3.mul(hfr.F, -0.1)), sec: SEC.keel(8, 0.3, 0.9), pat: 'pebble', ps: 8 });
    E.spike(ho(-1.55, s * 1.06, 1.42), ho(-2.02, s * 1.2, 1.6), 0.1, '#ff8a2e', { e: [1.2 * heat + 0.3, 0.35 * heat + 0.08, 0.02], out: false });
    E.spike(ho(-0.85, s * 0.5, 0.3), ho(-1.7, s * 0.75, 0.65), 0.17, '#1e1210', {});
  }
  if (mouth) E.blob(ho(0.8, 0, -0.42), hfr, 0.75, 0.48, 0.25, '#ffb347', { e: '#ff8a2e', out: false, pat: 'none' });
  // vây lưng phát nhiệt mọc từ sống lưng
  const fb = brk(b, 'fins');
  const finE = b.finGlow || b.enraged ? 0.75 + 0.3 * Math.sin(b.t * 0.3) : 0.32 + 0.06 * Math.sin(b.t * 0.08);
  [7, 6, 5, 4, 3, 2].forEach((si, i) => { const p = SP.top(si, 0, 0.85); const h = (fb ? 0.6 : 2.1) * (1 - i * 0.12); E.ext('fin', SH.fin, 1, 0.16, p, v3.mul(fr.F, -1.2 * (1 - i * 0.08)), v3.mul([0, 0, 1], h), v3.mul(fr.S, 0.14), '#5a1e10', { part: 'fins', e: [finE * 0.9, finE * 0.28, finE * 0.04] }); });
  // vảy giáp hắc diện thạch hai bên sống lưng
  for (const sd of [-1, 1]) for (const si of [2, 3, 4, 5, 6, 7]) { const p = v3.madd(SP.top(si, 0, 0.78), fr.S, SP.side(si, sd) * 0.5); const n = v3.norm(v3.add(v3.mul(fr.S, sd * 0.8), [0, 0, 1])); E.spike(v3.madd(p, n, -0.05), v3.madd(v3.madd(p, n, 0.32), fr.F, -0.12), 0.16, '#1a100e', { rp: [0.16, 0.1, 0.02], pat: 'rock', ps: 6, gc: lava, glow: () => 0.4 }); }
  // tay ngắn mà khoẻ: vai cơ bắp liền thân, khuỷu IK, vuốt sắt nung
  for (const s of [-1, 1]) {
    const id = s < 0 ? 'clawL' : 'clawR'; let c = P3(b, id); if (!c) continue;
    const sh = off(body, 1.3, s * 1.2, 0.55);
    const AL = (b.mem.rl || (b.mem.rl = {}))['arm' + s] || (b.mem.rl['arm' + s] = v3.len(v3.sub(c, sh)));
    const k = ikJoint(sh, c, AL * 0.56, AL * 0.56, v3.add(v3.mul(fr.F, -0.6), [0, 0, -1])); c = k.end;
    E.loft([sh, k.mid, c], skin, { sub: 4, r: profFn([0, 0.3, 0.5, 0.8, 1], [0.6, 0.48, 0.36, 0.42, 0.3]), sec: SEC.sup(12, 2.13), rough: 0.04, gc: lava, glow: crack, pat: 'rock', ps: 2.2, e: [0.42 * heat + 0.05, 0.11 * heat + 0.01, 0.01] });
    const cb2 = brk(b, id);
    for (const kk of [-1, 0, 1]) E.spike(v3.add(c, v3.mul(fr.S, kk * 0.15)), v3.add(c, v3.add(v3.mul(fr.F, cb2 ? 0.25 : 0.75), v3.add(v3.mul(fr.S, kk * 0.24), [0, 0, -0.4]))), 0.11, '#c4401a', { part: id, bend: [0, 0, 0.17], sec: SEC.claw(), up: fr.S, e: cb2 ? null : '#3a0a00' });
  }
  // chân sau bạo chúa: đùi khổng lồ, ống chân dày, bàn chân 3 ngón
  for (const s of [-1, 1]) legRig(b, E, off(body, -1.0, s * 1.3, -0.3), P3(b, s < 0 ? 'legL' : 'legR'), { skin, dark, claw: '#e8c090' }, { r0: 1.12, r1: 0.56, digi: true, kneeF: 0.85, hockB: 0.6, ph: s > 0 ? Math.PI : 0, toes: 3, scales: true, pat: 'rock', ps: 1.8 });
  for (const si of [1, 2]) { const p = SP.top(si, 0, 1.0); E.spike(p, v3.madd(v3.add(p, [0, 0, 0.7]), fr.F, -0.2), 0.16, dark, { bend: v3.mul(fr.F, -0.15) }); }
};

// =====================================================================
// 5. THÂM HẢI CỰ QUÁI — Thalassor
// =====================================================================
MODELS.thalassor = (b, E) => {
  E.defPat = { pat: 'hide', ps: 1.5 };
  const { fr, off } = bfr(b);
  let body = P3(b, 'body'), head = P3(b, 'head'), lure = P3(b, 'lure'), fin = P3(b, 'fin'), t1 = P3(b, 'tail1'), t2 = P3(b, 'tail2');
  head = keepLen(b, 'head', off(body, 1.5, 0, 0.05), head); lure = keepLen(b, 'lure', head, lure, 0.85, 1.08); t1 = keepLen(b, 't1', off(body, -2.0, 0, 0), t1); t2 = keepLen(b, 't2', t1, t2);
  const neon = b.neon, ink = neon ? '#1a4a52' : '#141c26', glow = neon ? [0.25, 0.9, 0.8] : [0.05, 0.4, 0.36];
  const photo = (t, a) => (Math.abs(Math.sin(a) + 0.1) < 0.14 && Math.sin(t * 40) > 0.6 ? 1 : 0);
  const photo2 = (t, a) => { const row = Math.abs(Math.sin(a) + 0.15) < 0.09 || Math.abs(Math.sin(a) - 0.55) < 0.06 ? 1 : 0; return row && Math.sin(t * 34) > 0.55 ? 1.4 : 0; };
  E.loft([off(body, -2.6, 0, 0), off(body, -0.5, 0, 0.05), off(body, 1.5, 0, 0.05), off(head, -1.0, 0, 0)], ink, { part: 'body', e: neon ? '#062a28' : null, sub: 4, r: [0.42, 0.8, 0.86, 0.74], w: 2.0 * INF(b), h: 1.55 * INF(b), bulge: (t, a, s0, u0) => 1 + (u0 < 0 ? 0.12 * Math.sin(t * Math.PI) : 0), sec: SEC.keel(16, 0.2, 0.8), rough: 0.03, gc: glow, glow: photo2, dome1: false, shade: (t, s, u) => (u < -0.25 ? 1.5 : 1) });
  const hfr = frameDir(v3.sub(head, off(head, -1, 0, 0))); const ho = (f, s, u) => v3.at(head, hfr, f, s, u);
  // đầu cá lồng đèn: sọ rộng, hàm dưới chìa ra (móm), nanh dài cong
  E.loft([ho(-1.0, 0, 0.1), ho(-0.2, 0, 0.25), ho(0.8, 0, 0.1), ho(1.4, 0, -0.1)], ink, { part: 'head', sub: 3, r: [1.3, 1.38, 1.1, 0.6], w: 1.25, h: 0.88, sec: SEC.sup(14, 2.18), up: hfr.U, e: neon ? '#062a28' : null, rough: 0.03 });
  const tj = JAW(b);
  E.loft([ho(-0.8, 0, -0.55), ho(0.5, 0, -0.85 - tj * 0.35), ho(1.75, 0, -0.6 - tj * 0.75)], '#1c2834', { part: 'head', sub: 3, r: [0.85, 0.85, 0.5], w: 1.3, h: 0.45, sec: SEC.sup(12, 2.18), up: hfr.U });
  for (let k = 0; k < 8; k++) { const s = (k / 7 - 0.5) * 2; const base = ho(1.5 - Math.abs(s) * 0.55, s * 0.9, -0.45 - tj * 0.65); E.spike(base, v3.add(base, v3.add(v3.mul(hfr.U, 0.75 + (k % 2) * 0.35), v3.mul(hfr.F, -0.15))), 0.08, '#e8eef2', { bend: v3.mul(hfr.F, 0.18), out: false }); }
  for (let k = 0; k < 6; k++) { const s = (k / 5 - 0.5) * 1.6; const base = ho(1.25 - Math.abs(s) * 0.5, s * 0.8, -0.1); E.spike(base, v3.add(base, v3.add(v3.mul(hfr.U, -0.6), v3.mul(hfr.F, 0.1))), 0.07, '#e8eef2', { bend: v3.mul(hfr.F, 0.14), out: false }); }
  for (const s of [-1, 1]) eyeAt(E, ho(0.75, s * 0.95, 0.4), v3.add(v3.mul(hfr.S, s), [0, 0, 0.4]), v3.mul(hfr.F, -1), 0.26, '#7affe0', '#2fbfa0');
  // cần câu + mồi
  const lb = brk(b, 'lure');
  const stalk = [ho(-0.3, 0, 0.95), ho(0.5, 0, 2.0), lure || ho(0.7, 0, 2.0)];
  E.loft(stalk, ink, { sub: 4, r: [0.16, 0.11, 0.07], seg: 8, ridges: { n: 1, d: 0, p: 2 } });
  if (lure) { E.blob(lure, fr, 0.46, 0.46, 0.5, '#e8fff6', { part: 'lure', e: '#5affd8', out: false, rough: 0.06 }); E.surf(3, 6, (t, u) => { const a = u * TAU; return v3.add(lure, [Math.cos(a) * (0.5 + t * 0.25), Math.sin(a) * (0.5 + t * 0.25), -0.2 - t * 0.5]); }, E.mat('#bff6ea', { a: 0.6, e: '#1a6a5a' }), {}); }
  // xúc tu có giác hút
  for (const id of ['tentL', 'tentR']) {
    const base = P3(b, id); if (!base) continue; const s = id === 'tentL' ? -1 : 1;
    // gốc xúc tu cắm vào dưới hàm, nối liền thân
    const root = ho(-1.3, s * 1.1, -0.75); const base2 = keepLen(b, 'tb' + id, root, base, 0.8, 1.05); base[0] = base2[0]; base[1] = base2[1]; base[2] = base2[2];
    E.loft([root, v3.lerp(root, base, 0.5), base], neon ? '#2a6a70' : '#22303e', { part: id, sub: 4, r: [0.62, 0.48, 0.38], sec: SEC.keel(12, 0.1, 0.7), e: neon ? '#0e5a50' : null });
    for (const o2 of [-0.35, 0.35]) {
      const pts = [base]; for (let k = 1; k <= 5; k++) { const cu = k * k * 0.06; pts.push(off(base, k * 0.45 - cu * 2.2 + (o2 > 0 ? -0.3 : 0.1) * k * 0.3, s * (k * 0.55 + o2 * 0.6 + cu * 0.6) + Math.sin(b.t * 0.08 + k * 0.9 + o2 * 3) * 0.25, -k * 0.13 + Math.cos(b.t * 0.06 + k) * 0.12)); }
      E.loft(pts, neon ? '#2a6a70' : '#2a3a4a', { part: id, sub: 3, r: [0.4, 0.3, 0.2, 0.12, 0.06, 0.0], sec: SEC.keel(10, 0.1, 0.6), e: neon ? '#0e5a50' : null, shade: (t, sx, u) => (u < -0.3 && Math.sin(t * 50) > 0.3 ? 1.5 : 1) });
    }
  }
  // vây ngực: gốc dày bám sườn sau mang, màng có tia vây, quạt chậm
  for (const s of [-1, 1]) {
    const pr = ho(-1.6, s * 1.55, -0.1), sw = Math.sin(b.t * 0.06 + (s > 0 ? 0 : 1.3)) * 0.35;
    const X = v3.add(v3.mul(fr.F, -2.4), v3.mul(fr.S, s * 0.8)), Y = v3.add(v3.mul(fr.S, s * 2.2), [0, 0, 0.1 + sw]);
    E.blob(pr, frameDir(X), 0.55, 0.35, 0.4, ink, { rings: 7, seg: 10 });
    E.ext('pec', SH.pec, 1, 0.3, pr, X, Y, v3.mul(v3.norm(v3.cross(X, Y)), 0.08), E.mat(neon ? '#3a9aa0' : '#245466', { a: 0.95, pat: 'hide', ps: 3, e: [glow[0] * 0.4, glow[1] * 0.4, glow[2] * 0.4] }));
    for (let k = 0; k < 5; k++) { const t = 0.15 + k * 0.18; const tip = v3.add(pr, v3.add(v3.mul(X, 0.95 - Math.abs(t - 0.5) * 0.3), v3.mul(Y, t))); E.spike(v3.madd(pr, fr.U, 0.06), v3.madd(tip, fr.U, 0.06), 0.05, '#7affe0', { out: false, flat: false, e: [glow[0] * 0.8, glow[1] * 0.8, glow[2] * 0.8] }); }
  }
  // vây lưng: gai xương + màng phát sáng ở mép
  if (fin) {
    const fb = brk(b, 'fin'); const h = fb ? 0.6 : 1.9;
    const A = (t) => off(fin, 0.6 - t * 1.6, 0, -0.9), Bf = (t) => off(fin, 0.6 - t * 1.6 - 0.4 * t, 0, -0.9 + h * (1 - 0.4 * t) + 0.15 * Math.sin(t * 9 + b.t * 0.05));
    E.surf(6, 4, (t, u) => v3.lerp(A(t), Bf(t), u), E.mat('#1f6e78', { part: 'fin', a: 0.9, e: fb ? null : [glow[0] * 0.5, glow[1] * 0.5, glow[2] * 0.5] }), { shade: (t, u) => 1 + 0.6 * Math.pow(u, 6) });
    for (let k = 0; k < 5; k++) { const t = k / 4; E.spike(A(t), Bf(t), 0.07, '#0e3a40', { part: 'fin' }); }
  }
  // đuôi + vây đuôi 2 thuỳ
  // cuống đuôi khoẻ, dẹt ngang + vây đuôi ngang khổng lồ (như cá voi), đập lên xuống
  const tailEnd = t2 ? off(t2, -0.9, 0, 0) : null;
  E.loft([off(body, -2.0, 0, 0), t1, t2, tailEnd], ink, { part: 'tail2', sub: 4, r: [1.5, 1.15, 0.72, 0.5], w: 1.25, h: 0.9, sec: SEC.keel(14, 0.3, 0.75), gc: glow, glow: photo, shade: (t, s, u) => (u < -0.25 ? 1.35 : 1), dome: 0.6 });
  if (tailEnd) { const beat = Math.sin(b.t * 0.07) * 0.45; const tf = frameDir(v3.sub(tailEnd, t2)); for (const s of [-1, 1]) { const X = v3.add(v3.mul(tf.F, 2.6), [0, 0, beat * 1.2]), Y = v3.mul(fr.S, s * 3.2); E.ext('fluke', SH.fluke, 1, 0.3, off(tailEnd, 0.5, 0, 0), X, Y, v3.mul(v3.norm(v3.cross(X, Y)), 0.2), E.mat(ink, { pat: 'hide', ps: 2, gc: glow, e: [glow[0] * 0.12, glow[1] * 0.12, glow[2] * 0.12] })); for (let k = 0; k < 4; k++) { const tp = v3.add(off(tailEnd, 0.5, 0, 0), v3.add(v3.mul(X, 0.55 + k * 0.1), v3.mul(Y, 0.25 + k * 0.18))); E.dot(tp, 0.09, '#bffff0', { e: [glow[0] * 1.5, glow[1] * 1.5, glow[2] * 1.5] }); } } }
};

// =====================================================================
// MINI 1. MỘC GIÁP HẦU — vượn đầu bè, lưng vòm vỏ cây + rêu, tay dài quấn dây leo gai
// =====================================================================
MODELS.ape = (b, E) => {
  E.defPat = { pat: 'fur', ps: 2.4 };
  const { fr, off } = bfr(b);
  let body = P3(b, 'body'), face = P3(b, 'face'), back = P3(b, 'back');
  face = keepLen(b, 'face', off(body, 0.45, 0, 1.75), face, 0.85, 1.06);
  const fur = '#4a3426', furD = '#2e2016', skinC = '#3a2c24';
  const I = INF(b);
  // ---- thân khỉ đột: hông → eo → ngực → vai rộng → u cơ thang, một khối liền (nghiêng ra trước) ----
  const torso = [
    { p: off(body, -0.75, 0, -0.6), r: 1, w: 1.0, h: 0.85 }, { p: off(body, -0.4, 0, 0.1), r: 1, w: 0.95, h: 0.82 },
    { p: off(body, 0.05, 0, 0.85), r: 1, w: 1.35 * I, h: 1.0 * I }, { p: off(body, 0.35, 0, 1.45), r: 1, w: 1.6, h: 0.9 },
    { p: off(body, 0.5, 0, 1.85), r: 1, w: 0.95, h: 0.62 },
  ];
  { const pts = torso.map((q) => q.p); const L = [0]; for (let i = 1; i < pts.length; i++) L[i] = L[i - 1] + v3.len(v3.sub(pts[i], pts[i - 1])); const frc = L.map((l) => l / L[L.length - 1]);
    E.loft(pts, fur, { part: 'body', sub: 5, r: 1, w: profFn(frc, torso.map((q) => q.w)), h: profFn(frc, torso.map((q) => q.h)), sec: SEC.sup(16, 2.15), up: fr.F, rough: 0.05, dome: 0.5, shade: (t, s0, u) => (u > 0.55 && t > 0.3 ? 0.82 : 1) * (Math.abs(s0) < 0.35 && u > 0.6 && t > 0.35 ? 0.85 : 1) }); }
  // ngực trần da sẫm (mảng da phía trước)
  E.plate(off(body, 0.55, 0, 0.75), frameOf(b.dir), 0.6, 1.05, 0.9, -1.1, 1.1, -45 * DEG3, 55 * DEG3, 0.06, skinC, { pat: 'leather', ps: 5, nu: 12, nv: 5, noInner: true });
  // lưng: mảng vỏ cây nứt dọc + cụm rêu
  if (back) {
    const bb = brk(b, 'back'), bfr2 = frameOf(b.dir, -0.35);
    if (!bb) {
      for (let i = 0; i < 6; i++) { const u0 = -2.6 + i * 0.36, c = off(back, -0.15, 0, -0.15); E.plate(c, bfr2, 1.1, 1.35, 0.95, Math.PI + u0 - 0.17, Math.PI + u0 + 0.19, -5 * DEG3, 75 * DEG3, 0.14, i % 2 ? '#5a4128' : '#4a3420', { part: 'back', pat: 'bark', ps: 3, rim: E.mat('#2a1a0c'), lump: (u, v) => 0.05 * Math.sin(v * 9 + i), nu: 2, nv: 6, flat: true }); }
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3, p = v3.at(back, bfr2, -0.3 + Math.cos(a) * 0.5, Math.sin(a) * 0.85, 0.5 + (i % 3) * 0.08); furTuft(E, p, v3.add([0, 0, 1], v3.mul(fr.F, -0.5)), 0.42, 0.11, i % 2 ? '#4e8a32' : '#2f5a22', { n: 4, spread: 0.7, rot: i }); }
    } else {
      E.plate(off(back, -0.15, 0, -0.15), bfr2, 1.05, 1.28, 0.9, Math.PI - 1.2, Math.PI + 1.2, -5 * DEG3, 70 * DEG3, 0.08, '#3a2414', { part: 'back', flat: true, lump: (u, v) => 0.12 * Math.sin(u * 11) * Math.cos(v * 7), nu: 10, nv: 5 });
      for (let i = 0; i < 4; i++) E.spike(off(back, -0.4, -0.6 + i * 0.4, 0.4), off(back, -0.55, -0.6 + i * 0.4, 0.75), 0.08, '#2a1a0c', {});
    }
  }
  // đầu: thấp, nhô trước vai, gờ mày nặng, mào sọ dọc, mõm bạnh, nanh
  if (face) {
    const hfr = frameOf(b.dir, 0.1); const ho = (f, s, u) => v3.at(face, hfr, f, s, u); const jw = JAW(b);
    E.loft([off(body, 0.45, 0, 1.75), ho(-0.55, 0, 0.1)], fur, { sub: 0, r: [0.75, 0.55], w: 1.2, h: 0.9, sec: SEC.sup(14, 2.2) });
    E.loft([ho(-0.6, 0, 0.05), ho(-0.1, 0, 0.18), ho(0.3, 0, 0.05)], fur, { part: 'face', sub: 3, r: [0.55, 0.66, 0.5], w: 1.15, h: 0.95, sec: SEC.sup(14, 2.2), up: hfr.U, rough: 0.04, dome: 0.5 });
    E.loft([ho(-0.7, 0, 0.5), ho(-0.25, 0, 0.72), ho(0.1, 0, 0.5)], furD, { part: 'face', sub: 3, r: [0.05, 0.12, 0.05], w: 0.5, h: 1.6, sec: SEC.keel(10, 0.4, 0.6), up: hfr.U });
    E.loft([ho(0.25, -0.5, 0.25), ho(0.42, 0, 0.32), ho(0.25, 0.5, 0.25)], skinC, { part: 'face', sub: 3, r: [0.11, 0.17, 0.11], sec: SEC.keel(10, 0.3, 0.6), up: hfr.F, pat: 'leather', ps: 8 });
    E.loft([ho(0.1, 0, -0.08), ho(0.42, 0, -0.18), ho(0.6, 0, -0.12)], skinC, { part: 'face', pat: 'leather', ps: 8, sub: 3, r: [0.42, 0.4, 0.3], w: 1.3, h: 0.72, sec: SEC.sup(12, 2.15), up: hfr.U, dome: 0.5 });
    E.loft([ho(-0.05, 0, -0.35), ho(0.38, 0, -0.48 - jw * 0.25), ho(0.55, 0, -0.42 - jw * 0.38)], '#2e221c', { part: 'face', pat: 'leather', ps: 8, sub: 3, r: [0.45, 0.4, 0.3], w: 1.35, h: 0.5, sec: SEC.sup(12, 2.2), up: hfr.U, dome: 0.5 });
    for (const s of [-1, 1]) {
      E.blob(ho(0.38, s * 0.24, 0.12), hfr, 0.09, 0.12, 0.08, '#120a06', { out: false, rings: 5, seg: 8 });
      eyeAt(E, ho(0.44, s * 0.24, 0.12), v3.add(hfr.F, v3.mul(hfr.S, s * 0.25)), v3.add(v3.mul(hfr.S, s), v3.mul(hfr.U, 0.25)), 0.09, b.enraged ? '#ff4a2a' : '#ffcf3a', b.enraged ? '#c01a00' : '#9a6a00');
      E.dot(ho(0.6, s * 0.1, -0.05), 0.05, '#0a0604');
      E.spike(ho(0.5, s * 0.3, -0.42 - jw * 0.35), ho(0.56, s * 0.32, -0.1 - jw * 0.35), 0.07, '#efe6cf', { bend: v3.mul(hfr.F, 0.06), out: false });
      E.spike(ho(0.5, s * 0.3, -0.12), ho(0.54, s * 0.3, -0.42), 0.06, '#efe6cf', { out: false });
    }
  }
  // tay: vai → bắp tay → khuỷu → cẳng tay phình → cổ tay, liền một khối; bàn tay chống đốt ngón xuống đất
  const armR = profFn([0, 0.22, 0.45, 0.72, 1], [0.72, 0.6, 0.44, 0.62, 0.4]);
  for (const s of [-1, 1]) {
    const id = s < 0 ? 'armL' : 'armR', fist = P3(b, id), sh = off(body, 0.3, s * 1.35, 1.3);
    for (let k = 0; k < 3; k++) furTuft(E, off(sh, -0.25 + k * 0.15, s * 0.45, 0.3 - k * 0.12), v3.add(v3.mul(fr.S, s), [0, 0, 0.3 - k * 0.2]), 0.45, 0.12, k % 2 ? fur : furD, { n: 3, spread: 0.55, rot: k });
    if (!fist) continue;
    let wr = v3.add(fist, [0, 0, 0.45]);
    const AL = (b.mem.rl || (b.mem.rl = {}))['arm' + s] || (b.mem.rl['arm' + s] = v3.len(v3.sub(wr, sh)));
    const ak = ikJoint(sh, wr, AL * 0.55, AL * 0.55, v3.add(v3.mul(fr.F, -1), v3.mul(fr.S, s * 0.8))); wr = ak.end; const el = ak.mid;
    const fd = v3.sub(wr, v3.add(fist, [0, 0, 0.45])); if (v3.len(fd) > 1e-4) { fist[0] += fd[0]; fist[1] += fd[1]; fist[2] += fd[2]; }
    E.loft([sh, el, wr], fur, { part: id, sub: 5, r: armR, w: 1.0, h: 0.92, sec: SEC.sup(14, 2.15), up: fr.U, rough: 0.04 });
    // bàn tay: lòng bàn tay + 4 ngón co, đốt ngón chạm đất
    const hf = frameDir(v3.add(v3.mul(fr.F, 1), v3.mul(fr.S, s * 0.2)));
    const kn = v3.at(fist, hf, 0.18, 0, -0.05);
    E.loft([wr, v3.lerp(wr, kn, 0.6), kn], skinC, { part: id, sub: 3, r: [0.4, 0.44, 0.42], w: 1.25, h: 0.72, sec: SEC.sup(12, 2.2), up: hf.U, pat: 'leather', ps: 7, dome: 0.4 });
    for (let k = 0; k < 4; k++) { const sd = (k - 1.5) * 0.17; const a0 = v3.at(kn, hf, 0.05, sd, 0.05), a1 = v3.at(kn, hf, 0.3, sd * 1.1, -0.12), a2 = v3.at(kn, hf, 0.25, sd * 1.15, -0.42); E.loft([a0, a1, a2], skinC, { part: id, sub: 3, r: [0.12, 0.11, 0.09], pat: 'leather', ps: 9, seg: 8 }); }
    E.loft([v3.at(wr, hf, 0.1, -s * 0.35, -0.1), v3.at(wr, hf, 0.3, -s * 0.42, -0.3)], skinC, { sub: 0, r: [0.11, 0.08], seg: 7 });
    // dây leo gai quấn cẳng tay
    const helix = []; const pts = catmull([el, wr], 8); pts.forEach((p, k) => { const t = k / (pts.length - 1), a = t * TAU * 2.2 + s; const fd = frameDir(v3.sub(wr, el)); const r = armR(0.5 + t * 0.5) + 0.04; helix.push(v3.add(p, v3.add(v3.mul(fd.S, Math.cos(a) * r), v3.mul(fd.U, Math.sin(a) * r)))); });
    E.loft(helix, '#2f5a1e', { sub: 0, r: 0.07, seg: 6 });
    helix.forEach((p, k) => { if (k % 2) return; const q = helix[Math.min(helix.length - 1, k + 1)]; const out = v3.norm(v3.sub(p, pts[k])); E.spike(p, v3.add(p, v3.add(v3.mul(out, 0.26), v3.mul(v3.norm(v3.sub(q, p)), 0.08))), 0.045, '#c8d080', { out: false }); });
    for (let k = 0; k < 2; k++) furTuft(E, v3.add(v3.lerp(el, wr, 0.25 + k * 0.3), v3.mul(fr.F, -0.45)), v3.add(v3.mul(fr.F, -1), v3.mul(fr.S, s * 0.5)), 0.42, 0.11, furD, { n: 3, spread: 0.6, rot: k });
    // chân ngắn, đùi dày nối hông
    const leg = P3(b, s < 0 ? 'legL' : 'legR');
    legRig(b, E, off(body, -0.55, s * 0.72, -0.7), leg, { skin: fur, dark: skinC, claw: '#2a1a10' }, { pat: 'fur', ps: 3, r0: 0.62, r1: 0.42, kneeF: 0.4, ph: s > 0 ? Math.PI : 0, toes: 4 });
  }
};

// =====================================================================
// MINI 2. SA ĐỊA TRÙNG — đầu dẹt, càng hàm lưỡi hái có khía, đốt thân kitin vát, vây lưng
// =====================================================================
MODELS.centipede = (b, E) => {
  E.defPat = { pat: 'chitin', ps: 2 };
  const segs = []; for (let i = 0; i < 12; i++) { const p = part(b, i === 0 ? 'head' : 's' + i); const q = vPos(b, p); segs.push({ p: [q.x, q.y, q.z], r: p.r, id: p.id }); }
  for (let i = 1; i < 12; i++) segs[i].p = keepLen(b, 'seg' + i, segs[i - 1].p, segs[i].p, 0.85, 1.05);
  // lõi thân mềm nối các đốt
  E.loft(segs.map((s) => s.p), '#4a3418', { sub: 3, r: segs.map((s) => s.r * 0.85), sec: SEC.keel(10, 0.1, 0.6) });
  for (let i = 0; i < 12; i++) {
    const s = segs[i], nx = segs[Math.min(11, i + 1)].p, pv = segs[Math.max(0, i - 1)].p;
    const yaw = Math.atan2(pv[1] - nx[1], pv[0] - nx[0]) || b.dir; const sfr = frameOf(yaw);
    const col = i % 2 ? '#7a5a2a' : '#94703a';
    if (i > 0) {
      // mai kitin: tấm cong vát mép
      E.plate(v3.add(s.p, [0, 0, -s.r * 0.15]), sfr, s.r * 0.85, s.r * 1.45, s.r * 0.95, 0, TAU, 0, 90 * DEG3, 0.16, col, { part: s.id, rim: E.mat('#5a3e1a'), lump: (u, v) => 0.06 * Math.pow(Math.abs(Math.sin(u * 3)), 6), nu: 14, nv: 4, shade: (u, v) => 1 - 0.25 * Math.pow(Math.abs(Math.cos(u)), 18) });
      // chân đốt thuôn nhọn, cong về sau, nhịp theo sóng
      for (const sd of [-1, 1]) {
        const ph = b.t * 0.3 + i * 0.9 + (sd > 0 ? Math.PI : 0);
        const hip = v3.at(s.p, sfr, 0, sd * s.r * 0.85, -s.r * 0.2);
        const knee = v3.at(s.p, sfr, Math.sin(ph) * 0.2, sd * (s.r * 1.3 + 0.45), 0.25 + Math.max(0, Math.cos(ph)) * 0.15);
        const foot = v3.at(s.p, sfr, -0.25 + Math.sin(ph) * 0.3, sd * (s.r * 1.3 + 0.9), 0.02);
        E.loft([hip, knee, foot], '#3a2810', { sub: 3, r: [0.17, 0.12, 0.025], seg: 6, flat: true, pat: 'chitin', ps: 8 });
        E.spike(knee, v3.add(knee, [0, 0, 0.28]), 0.06, '#c8a860', { out: false });
        const pl = v3.at(s.p, sfr, 0, sd * s.r * 1.38, s.r * 0.15); E.spike(pl, v3.at(s.p, sfr, -0.2, sd * (s.r * 1.38 + 0.4), s.r * 0.45), 0.12, '#5a4020', { sec: SEC.claw(), up: sfr.U, flat: true });
      }
      if (i % 2 === 0) E.ext('fin', SH.fin, 1, 0.18, v3.add(s.p, [0, 0, s.r * 0.45]), v3.mul(sfr.F, -0.9), [0, 0, 0.8], v3.mul(sfr.S, 0.1), '#9a7230', {});
    } else {
      // đầu dẹt thuôn về trước
      const hfr = frameOf(b.dir); const ho = (f, sd, u) => v3.at(s.p, hfr, f, sd, u);
      E.loft([ho(-0.5, 0, 0), ho(0.1, 0, 0.05), ho(0.7, 0, -0.05)], '#8a6a34', { part: 'head', sub: 3, r: [0.95, 1.0, 0.6], w: 1.15, h: 0.55, sec: SEC.sup(12, 2.27), up: hfr.U, rough: 0.04 });
      E.plate(ho(-0.05, 0, 0.05), hfr, 0.9, 1.08, 0.55, 0, TAU, 10 * DEG3, 90 * DEG3, 0.1, '#a07a3c', { part: 'head', rim: E.mat('#6a4a1a'), nu: 14, nv: 3 });
      for (const sd of [-1, 1]) {
        eyeAt(E, ho(0.35, sd * 0.42, 0.18), v3.add(v3.mul(hfr.S, sd), [0, 0, 0.5]), v3.mul(hfr.F, -1), 0.11, '#ff4a2a', '#9a1a00');
        // càng hàm lưỡi hái + răng khía mặt trong
        const jb = brk(b, 'jaw');
        const jw = JAW(b); const a0 = ho(0.5, sd * 0.42, -0.05), mid = ho(1.2, sd * (0.75 + jw * 0.35), -0.05), tip = ho(jb ? 1.3 : 1.85 - jw * 0.15, sd * (jb ? 0.6 : 0.2 + jw * 0.85), -0.02);
        E.loft([a0, mid, tip], '#d8bc80', { part: 'jaw', sub: 5, r: [0.26, 0.19, jb ? 0.1 : 0.0], sec: SEC.claw(), up: hfr.U, flat: true, twist: sd * 0.3 });
        if (!jb) for (let k = 1; k < 5; k++) { const p = v3.lerp(a0, mid, k / 5); E.spike(p, v3.add(p, v3.mul(hfr.S, -sd * 0.18)), 0.035, '#fff0c8', { out: false }); }
        // râu cảm biến
        E.loft([ho(0.55, sd * 0.2, 0.15), ho(1.0, sd * 0.55, 0.7), ho(1.6, sd * 1.0, 0.85 + Math.sin(b.t * 0.1 + sd) * 0.1)], '#3a2a10', { sub: 4, r: [0.035, 0.025, 0.008], seg: 5 });
      }
    }
    if (i === 11) for (const sd of [-1, 1]) E.loft([v3.at(s.p, sfr, -0.3, sd * 0.3, 0), v3.at(s.p, sfr, -1.1, sd * 0.75, 0.1), v3.at(s.p, sfr, -1.7, sd * 0.25, 0.05)], '#d8bc80', { sub: 4, r: [0.18, 0.12, 0.0], sec: SEC.claw(), up: sfr.U, flat: true });
    if (i > 0 && i % 2 === 1) E.spike(v3.add(s.p, [0, 0, s.r * 0.55]), v3.add(s.p, [-Math.cos(yaw) * 0.35, -Math.sin(yaw) * 0.35, s.r * 0.55 + 0.6]), 0.16, '#a88440', { bend: [0, 0, 0.1] });
  }
};

// =====================================================================
// MINI 3. BĂNG NHA LANG VƯƠNG — đầu sói góc cạnh, bờm xù cụm nhọn, tinh thể băng vát cạnh
// =====================================================================
MODELS.wolf = (b, E) => {
  E.defPat = { pat: 'fur', ps: 2.3 };
  const { fr, off } = bfr(b);
  let body = P3(b, 'body'), head = P3(b, 'head'), tail = P3(b, 'tail');
  head = keepLen(b, 'head', off(body, 1.75, 0, 0.6), head, 0.85, 1.05); tail = keepLen(b, 'tail', off(body, -1.5, 0, 0.05), tail);
  const fur = '#cfdbe6', furS = '#9fb2c6', blue = '#5a7898', I = INF(b);
  const ice = E.mat('#a8e0ff', { a: 0.85, e: [0.04, 0.16, 0.3], bump: 0.12 });
  // ---- sói tuyết khổng lồ: vai u cao, ngực sâu, eo thắt, mông chắc — một khối liền tới gáy ----
  const hb0 = off(head, -0.45, 0, 0);
  const SP = spineBody(E, [
    { p: off(body, -1.5, 0, 0.05), r: 0.8, w: 1.0 }, { p: off(body, -0.6, 0, 0.05), r: 0.7, w: 0.9, h: 0.95 },
    { p: off(body, 0.5, 0, 0.12), r: 0.96 * I, w: 1.0, h: 1.18 }, { p: off(body, 1.2, 0, 0.35), r: 1.02, w: 1.15, h: 1.1 },
    { p: off(body, 1.75, 0, 0.62), r: 0.8 }, { p: hb0, r: 0.56 },
  ], fur, { part: 'body', keel: 0.25, belly: 0.62, rough: 0.05, shade: (t, s0, u) => (u > 0.4 ? 0.86 : 1) * (u < -0.3 ? 1.1 : 1) });
  // bờm: cụm lông nhọn dày toả quanh vai/cổ
  const neckC = SP.st[4].p;
  for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, ring = i % 2; const d = v3.norm(v3.add(v3.add(v3.mul(fr.S, Math.cos(a)), [0, 0, Math.sin(a) * 0.9 + 0.35]), v3.mul(fr.F, -0.55))); E.spike(v3.madd(neckC, d, 0.6), v3.madd(v3.madd(neckC, d, 1.45 + ring * 0.3), fr.F, -0.45), 0.28, ring ? fur : furS, { sec: SEC.lens(6), up: fr.F, bend: v3.mul(fr.F, -0.14) }); }
  // đầu sói: sọ rộng, mõm dài vuông, mũi đen, tai dựng, hàm nanh
  const hfr = frameDir(v3.sub(head, hb0)); const K = 1.22; const ho = (f, s0, u) => v3.at(head, hfr, f * K, s0 * K, u * K);
  const jo = 0.03 + JAW(b) * 0.24;
  E.loft([ho(-0.45, 0, 0.05), ho(0.05, 0, 0.12), ho(0.55, 0, -0.02), ho(1.08, 0, -0.1)], fur, { part: 'head', sub: 3, r: [0.47, 0.5, 0.33, 0.24].map((v) => v * K), w: [1.15, 1.2, 0.95, 0.85], h: [0.9, 0.85, 0.72, 0.65], sec: SEC.sup(14, 2.15), up: hfr.U, dome: 0.45 });
  E.loft([ho(0.1, 0, -0.22), ho(0.6, 0, -0.28 - jo), ho(1.0, 0, -0.26 - jo)], blue, { part: 'head', pat: 'leather', ps: 6, sub: 3, r: [0.26, 0.21, 0.14].map((v) => v * K), w: 1.1, h: 0.5, sec: SEC.sup(12, 2.15), up: hfr.U, dome: 0.4 });
  E.blob(ho(1.1, 0, -0.06), hfr, 0.09 * K, 0.11 * K, 0.08 * K, '#141c26', { out: false, pat: 'none' });
  for (const s0 of [-1, 1]) {
    E.loft([ho(-0.1, s0 * 0.2, 0.3), ho(0.2, s0 * 0.27, 0.3), ho(0.42, s0 * 0.22, 0.2)], furS, { sub: 3, r: [0.05, 0.08, 0.03].map((v) => v * K), sec: SEC.keel(8, 0.3, 0.6), up: hfr.U });
    eyeAt(E, ho(0.3, s0 * 0.3, 0.14), v3.add(v3.mul(hfr.S, s0), v3.mul(hfr.F, 0.5)), v3.add(v3.mul(hfr.F, -1), v3.mul(hfr.U, 0.25)), 0.1 * K, '#5ad8ff', '#1a8ac0');
    E.ext('ear', SH.ear, 1, 0.2, ho(-0.2, s0 * 0.27, 0.36), v3.mul(v3.norm(v3.add(hfr.U, v3.mul(hfr.F, -0.25))), 0.6 * K), v3.mul(hfr.F, 0.3 * K), v3.mul(hfr.S, 0.09), fur, { part: 'head' });
    E.spike(ho(0.85, s0 * 0.14, -0.2), ho(0.88, s0 * 0.14, -0.46), 0.05 * K, '#f6f8ff', { out: false });
    E.spike(ho(0.85, s0 * 0.14, -0.3 - jo), ho(0.88, s0 * 0.14, -0.08 - jo), 0.04 * K, '#f6f8ff', { out: false });
    furTuft(E, ho(-0.05, s0 * 0.42, -0.14), v3.add(v3.mul(hfr.S, s0), v3.mul(hfr.F, -0.6)), 0.45, 0.09, fur, { n: 3 });
  }
  // tinh thể băng mọc dọc sống lưng
  const cb = brk(b, 'crystal');
  [3, 2, 1, 0].forEach((si, i) => { const p = SP.top(si, 0, 0.92); E.shard(p, v3.madd(v3.add(p, [0, 0, (cb ? 0.35 : 1.05) - i * 0.1]), fr.S, (i % 2 ? 0.22 : -0.22)), 0.19, ice, { part: 'crystal' }); if (!cb) E.shard(v3.madd(p, fr.F, -0.35), v3.madd(v3.add(p, [0, 0, 0.6 - i * 0.08]), fr.S, (i % 2 ? -0.3 : 0.3)), 0.12, ice, { part: 'crystal' }); });
  // 4 chân: chân trước thẳng như cột có vai cơ, chân sau gập kiểu sói
  for (const [id, f, s0, ph] of [['legFL', 1.0, -1, 0], ['legFR', 1.0, 1, Math.PI], ['legBL', -1.2, -1, Math.PI], ['legBR', -1.2, 1, 0]]) {
    const hip = off(body, f, s0 * 0.62, f > 0 ? -0.1 : 0.0), leg = P3(b, id);
    legRig(b, E, hip, leg, { skin: fur, dark: furS, claw: '#2a3a4a' }, { pat: 'fur', ps: 3.5, r0: f > 0 ? 0.52 : 0.6, r1: 0.27, liftMul: 0.8, ph, digi: f < 0, kneeF: f > 0 ? -0.15 : 0.6, hockB: 0.65, toes: 4, part: id });
    if (f > 0 && !cb && leg) { const p = v3.lerp(hip, [leg[0], leg[1], 0.5], 0.45); E.shard(p, v3.add(p, v3.add(v3.mul(fr.S, s0 * 0.4), [0, 0, 0.6])), 0.11, ice, {}); }
  }
  // đuôi bông xù cong theo đà
  const tEnd = tail && off(tail, -0.9, Math.sin(b.t * 0.12) * 0.3, 0.3);
  E.loft([off(body, -1.55, 0, 0.35), tail, tEnd], fur, { part: 'tail', sub: 4, r: [0.36, 0.5, 0.12], rough: 0.12, seg: 12, ridges: { n: 6, d: 0.18, tw: 1.2, p: 3, dark: 0.15 } });
  if (tEnd) furTuft(E, tEnd, v3.sub(tEnd, tail), 0.6, 0.14, fur, { n: 5, spread: 0.45 });
  // lông xù dọc lưng, sườn, ngực
  for (let k = 0; k < 4; k++) furTuft(E, SP.top(k, 0, 0.9), v3.add(v3.mul(fr.F, -1), [0, 0, 0.5]), 0.45, 0.11, k % 2 ? fur : furS, { n: 3, spread: 0.6 });
  for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) furTuft(E, v3.madd(SP.st[k + 1].p, fr.S, SP.side(k + 1, sd) * 0.92), v3.add(v3.mul(fr.S, sd), [0, 0, -0.35]), 0.38, 0.1, furS, { n: 3, spread: 0.5, rot: k });
  furTuft(E, v3.add(SP.st[3].p, v3.add(v3.mul(fr.F, 0.9), [0, 0, -0.55])), v3.add(fr.F, [0, 0, -0.9]), 0.65, 0.15, fur, { n: 5, spread: 0.5 });
};

// =====================================================================
// MINI 4. DUNG NHAM CỰ QUY — mai núi lửa bazan nứt sáng, miệng núi trên đỉnh, chân trụ đá
// =====================================================================
MODELS.turtle = (b, E) => {
  E.defPat = { pat: 'pebble', ps: 3 };
  const { fr, off } = bfr(b);
  let shell = P3(b, 'shell'), crater = P3(b, 'crater'), head = P3(b, 'head');
  head = keepLen(b, 'head', shell && off(shell, 2.0, 0, -0.3), head, 0.6, 1.06);
  const rock = '#33282a', lavaC = [1.3, 0.42, 0.06];
  const cracks = (u, v) => Math.pow(Math.max(0, Math.sin(u * 6 + Math.sin(v * 4) * 1.5)), 30) * (v < 1.2 ? 1 : 0) * 1.3;
  if (b.flipped) {
    E.plate(off(shell, 0, 0, 0.3), frameOf(b.dir, 0, Math.PI), 2.9, 2.5, 1.6, 0, TAU, 0, 85 * DEG3, 0.25, rock, { flat: true, lump: (u, v) => 0.06 * Math.sin(u * 7) * Math.cos(v * 5), nu: 18, nv: 5 });
    E.plate(off(shell, 0, 0, 0.35), frameOf(b.dir), 2.4, 2.0, 0.45, 0, TAU, 0, 90 * DEG3, 0.1, '#c8a070', { part: 'belly', pat: 'belly', ps: 1.2, rim: E.mat('#8a6a40'), shade: (u, v) => 1 - 0.2 * Math.pow(Math.abs(Math.sin(u * 3)), 12), nu: 16, nv: 3 });
    for (const [f, s] of [[1.6, -1.8], [1.6, 1.8], [-1.6, -1.8], [-1.6, 1.8]]) E.loft([off(shell, f, s, 0.4), off(shell, f * 1.1, s * 1.15, 1.6 + Math.sin(b.t * 0.3 + f) * 0.2)], '#5a3428', { sub: 0, r: [0.5, 0.42], sec: SEC.oct(), flat: true });
    return;
  }
  // mai vòm cao như ngọn núi lửa nhỏ
  E.plate(off(shell, 0, 0, -0.15), fr, 3.0, 2.6, 1.85, 0, TAU, -8 * DEG3, 72 * DEG3, 0.3, rock, { part: 'shell', pat: 'rock', ps: 1.1, gc: lavaC, glow: cracks, flat: true, lump: (u, v) => 0.07 * Math.sin(u * 8 + v * 3) + 0.05 * Math.sin(u * 13 - v * 7), nu: 22, nv: 7, rim: E.mat('#4a3430') });
  // gờ đá nổi quanh mai
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2, rr = 1.8 + (i % 2) * 0.35; const p = off(shell, Math.cos(a) * rr, Math.sin(a) * rr * 0.86, 0.75 - (i % 2) * 0.2); E.shard(p, v3.add(p, [Math.cos(a) * 0.35, Math.sin(a) * 0.3, 0.6]), 0.32, '#241c1c', { sec: SEC.circle(5), r: [0.32, 0.36, 0.24, 0.05] }); }
  // miệng núi lửa phát sáng
  const cb = brk(b, 'crater');
  if (crater) {
    const c0 = off(crater, 0, 0, -0.7);
    E.loft([c0, v3.add(c0, [0, 0, 0.5]), v3.add(c0, [0, 0, 0.85])], '#3e2618', { part: 'crater', sub: 0, r: [1.25, 1.0, 0.8], sec: SEC.circle(10), flat: true, rough: 0.12, up: fr.F, cap1: false });
    E.loft([v3.add(c0, [0, 0, 0.85]), v3.add(c0, [0, 0, 0.55])], '#2a1408', { sub: 0, r: [0.72, 0.5], sec: SEC.circle(10), flat: true, up: fr.F, cap0: false, gc: lavaC, glow: () => (cb ? 0 : 0.7) });
    E.blob(v3.add(c0, [0, 0, 0.6]), fr, 0.55, 0.55, 0.08, cb ? '#2a1a10' : '#ffb347', { e: cb ? null : '#ff6a1a', out: false, part: 'crater' });
  }
  if (!b.mem.roll) {
    if (head) {
      const hfr = frameOf(b.dir), ho0 = (f, s, u) => v3.at(head, hfr, f, s, u), K = 1.25, ho = (f, s, u) => ho0(f * K, s * K, u * K);
      const o = b.state === 'attack' ? 0.05 + JAW(b) * 0.4 : 0.03;
      // cổ dày da nhăn chùng, thụt ra từ mai
      const n0 = off(shell, 2.0, 0, -0.3);
      E.loft([n0, v3.lerp(n0, ho(-0.55, 0, -0.05), 0.5), ho(-0.55, 0, -0.05)], '#5a3e32', { sub: 3, r: [0.85, 0.66, 0.58], w: 1.15, h: 0.9, sec: SEC.keel(14, 0.15, 0.8), pat: 'pebble', ps: 4, rough: 0.05, shade: (t, s0, u0) => 1 - 0.22 * Math.pow(Math.abs(Math.sin(t * 22 + s0 * 0.8)), 6) - (u0 < -0.3 ? -0.12 : 0), bulge: (t, a2, s0, u0) => 1 + 0.06 * Math.sin(t * 22 + s0) });
      // hộp sọ rộng dẹt, đỉnh có vảy sừng lớn
      E.loft([ho(-0.6, 0, 0.0), ho(-0.1, 0, 0.1), ho(0.4, 0, 0.06), ho(0.68, 0, -0.02)], '#5e4234', { part: 'head', sub: 3, r: [0.5, 0.56, 0.5, 0.4], w: 1.25, h: 0.78, sec: SEC.sup(16, 2.25), up: hfr.U, pat: 'pebble', ps: 5, rough: 0.03, dome: 0.45 });
      E.plate(ho(-0.05, 0, 0.14), hfr, 0.42, 0.42, 0.34, -Math.PI, Math.PI, 35 * DEG3, 90 * DEG3, 0.05, '#3a2a22', { part: 'head', pat: 'rock', ps: 4, rim: E.mat('#2a1e18'), nu: 12, nv: 3, lump: (u, v) => 0.05 * Math.sin(u * 5) });
      for (const s of [-1, 1]) E.plate(ho(-0.05, s * 0.35, -0.02), frameDir(v3.add(v3.mul(hfr.S, s), [0, 0, 0.2])), 0.28, 0.3, 0.22, -1.2, 1.2, -40 * DEG3, 60 * DEG3, 0.04, '#4a3428', { pat: 'rock', ps: 6, nu: 8, nv: 3, rim: E.mat('#2a1e18') });
      // mỏ móc sừng (hàm trên) + hàm dưới sắc
      E.loft([ho(0.35, 0, 0.12), ho(0.72, 0, 0.06), ho(0.92, 0, -0.12), ho(0.9, 0, -0.32)], '#2a1e18', { part: 'head', sub: 3, r: [0.32, 0.27, 0.16, 0.02], w: 1.15, h: 0.85, sec: SEC.keel(12, 0.35, 0.6), up: hfr.U, pat: 'hammered', ps: 7 });
      E.loft([ho(-0.45, 0, -0.28), ho(0.35, 0, -0.33 - o), ho(0.78, 0, -0.3 - o * 1.4)], '#3a2a22', { part: 'head', sub: 3, r: [0.4, 0.33, 0.14], w: 1.15, h: 0.48, sec: SEC.sup(14, 2.2), up: hfr.U, pat: 'hammered', ps: 7, dome: 0.4 });
      if (o > 0.08) E.blob(ho(0.3, 0, -0.26 - o * 0.5), hfr, 0.4 * K, 0.2 * K, 0.06 * K, '#ff8a2a', { e: '#ff5a10', out: false, pat: 'none' });
      E.loft([ho(0.2, -0.42, -0.2), ho(0.7, 0, -0.26 - o * 0.5), ho(0.2, 0.42, -0.2)], '#140c08', { sub: 3, r: 0.03, seg: 5, out: false, pat: 'none' });
      const glowE = b.state === 'attack' ? '#ff8a10' : '#a06a00';
      for (const s of [-1, 1]) {
        E.loft([ho(-0.15, s * 0.36, 0.3), ho(0.15, s * 0.46, 0.3), ho(0.4, s * 0.38, 0.2)], '#3a2a22', { sub: 3, r: [0.05, 0.09, 0.04].map((v) => v * K), sec: SEC.keel(8, 0.3, 0.6), up: hfr.U, pat: 'pebble', ps: 6 });
        eyeAt(E, ho(0.2, s * 0.52, 0.13), v3.add(v3.mul(hfr.S, s), v3.mul(hfr.F, 0.3)), v3.mul(hfr.F, -1), 0.11 * K, '#ffcf3a', glowE);
        E.dot(ho(0.78, s * 0.09, 0.12), 0.035 * K, '#0e0806');
        E.blob(ho(-0.35, s * 0.46, -0.12), hfr, 0.3 * K, 0.13 * K, 0.22 * K, '#5e4234', { pat: 'pebble', ps: 5, rings: 6, seg: 9 });
      }
    }
    // bốn chân trụ đá vát cạnh, nứt rãnh có dung nham
    for (const [id, f, s, ph] of [['legFL', 2.0, -2.2, 0], ['legFR', 2.0, 2.2, Math.PI], ['legBL', -2.0, -2.2, Math.PI], ['legBR', -2.0, 2.2, 0]]) {
      const leg = P3(b, id); if (!leg) continue; const top = off(shell, f * 0.9, s * 0.9, -0.2);
      const ft = [leg[0], leg[1], 0.05 + lift(b, ph) * 0.4];
      // chân voi da sần, vảy đá sừng hoá phía trước, móng tù
      ft.dz = 0; legRig(b, E, top, [ft[0], ft[1]], { skin: '#4a2e24', dark: '#3a221a', claw: '#2a1a14' }, { r0: 0.82, r1: 0.62, kneeF: 0.05, liftMul: 0.4, ph, toes: 4, part: id, pat: 'pebble', ps: 2.4 });
      const lfr = frameDir(v3.sub(ft, top)); for (let q = 0; q < 3; q++) E.plate(v3.lerp(top, ft, 0.3 + q * 0.2), frameDir(v3.add(v3.mul(fr.F, f > 0 ? 1 : -1), v3.mul(fr.S, s > 0 ? 0.4 : -0.4))), 0.62, 0.5, 0.3, -1.1, 1.1, -30 * DEG3, 60 * DEG3, 0.08, '#5a3428', { pat: 'rock', ps: 2.5, gc: lavaC, glow: (u, v) => Math.pow(Math.max(0, Math.sin(u * 4 + q)), 20) * 0.9, nu: 8, nv: 3, lump: (u, v) => 0.06 * Math.sin(u * 5 + v * 3 + q) });
    }
  }
};

// =====================================================================
// MINI 5. LÔI ĐIỆN HẢI XÀ — đầu lươn dẹt, vây viền gáy, thân uốn mềm, cụm cơ quan phát điện
// =====================================================================
MODELS.eel = (b, E) => {
  E.defPat = { pat: 'hide', ps: 2.4 };
  const segs = []; for (let i = 0; i < 14; i++) { const id = i === 0 ? 'head' : i === 5 ? 'organ' : 's' + i; const p = part(b, id); const q = vPos(b, p); segs.push({ p: [q.x, q.y, q.z], r: p.r, id }); }
  for (let i = 1; i < 14; i++) segs[i].p = keepLen(b, 'seg' + i, segs[i - 1].p, segs[i].p, 0.85, 1.05);
  const pts = segs.map((s) => s.p);
  const ob = brk(b, 'organ'), bright = b.coil ? 1 : 0.5;
  E.loft(pts, '#0e2e3c', { patSel: bellySel('hide'), sub: 3, r: segs.map((s) => s.r * 1.05), w: 1.1, h: 0.88, sec: SEC.keel(12, 0.25, 0.7), rough: 0.02, shade: (t, s, u) => (u < -0.3 ? 1.5 : 1) * (1 - 0.12 * Math.pow(Math.abs(Math.sin(t * 60)), 6)) });
  // vây viền lưng mềm dọc thân
  const top = catmull(pts.slice(1), 3);
  E.surf(top.length, 3, (t, u) => { const k = Math.min(top.length - 1, Math.round(t * (top.length - 1))); const p = top[k]; const r = segs[Math.min(13, 1 + Math.floor(t * 12))].r; return v3.add(p, [0, 0, r * 0.7 + u * (0.55 + 0.1 * Math.sin(t * 30 + b.t * 0.2))]); }, E.mat('#1d6278', { a: 0.85, bump: 0.2 }), { shade: (t, u) => 1 + 0.4 * u });
  // cơ quan phát điện hai bên hông
  for (let i = 1; i < 14; i++) {
    const s = segs[i], nx = segs[Math.min(13, i + 1)].p, pv = segs[i - 1].p; const yaw = Math.atan2(pv[1] - nx[1], pv[0] - nx[0]); const sfr = frameOf(yaw);
    if (i % 2 === 1 || i === 5) for (const sd of [-1, 1]) { const dim = ob && i === 5; for (let k = 0; k < (i === 5 ? 3 : 2); k++) E.blob(v3.at(s.p, sfr, -0.15 + k * 0.22, sd * s.r * 0.82, 0.05), sfr, 0.16, 0.1, 0.12, dim ? '#3a4a20' : '#e8ff5a', { e: dim ? null : [0.9 * bright, 0.85 * bright, 0.1 * bright], out: false, part: i === 5 ? 'organ' : null, rings: 5, seg: 8 }); }
  }
  // đầu lươn: thuôn dài hơi dẹt, mang có vây, mắt sáng
  const h = segs[0], hfr = frameOf(b.dir), ho = (f, s, u) => v3.at(h.p, hfr, f, s, u);
  E.loft([ho(-0.7, 0, 0), ho(0, 0, 0.05), ho(0.75, 0, -0.02), ho(1.15, 0, -0.08)], '#1a5068', { part: 'head', sub: 3, r: [0.7, 0.76, 0.56, 0.32], w: 1.2, h: 0.72, sec: SEC.sup(12, 2.13), up: hfr.U, dome: 0.5 });
  E.loft([ho(-0.3, 0, -0.25), ho(0.5, 0, -0.32 - JAW(b) * 0.25), ho(1.05, 0, -0.22 - JAW(b) * 0.42)], '#2a7a90', { sub: 3, r: [0.35, 0.28, 0.12], w: 1.1, h: 0.4, up: hfr.U });
  for (const sd of [-1, 1]) {
    const g0 = ho(-0.35, sd * 0.5, 0.05);
    E.surf(4, 4, (t, u) => v3.add(v3.lerp(g0, ho(-0.15, sd * 0.55, -0.25), u), v3.mul(hfr.S, sd * t * (0.55 + 0.08 * Math.sin(b.t * 0.2 + u * 3)))).map((x, k) => x - hfr.F[k] * t * 0.35), E.mat('#2a8aa0', { a: 0.9, bump: 0.15 }), { shade: (t, u) => 1 - 0.25 * Math.pow(Math.abs(Math.sin(u * 9)), 8) });
    eyeAt(E, ho(0.45, sd * 0.33, 0.2), v3.add(v3.mul(hfr.S, sd), [0, 0, 0.5]), v3.mul(hfr.F, -1), 0.12, '#ffe24a', '#c0a000');
  }
  E.plate(ho(0.1, 0, 0.12), hfr, 0.75, 0.62, 0.45, -Math.PI, Math.PI, 20 * DEG3, 90 * DEG3, 0.08, '#0a2430', { part: 'head', pat: 'rock', ps: 4, rim: E.mat('#2a7a90'), nu: 14, nv: 4 });
  for (let k = 0; k < 6; k++) { const f = -0.4 + k * 0.12; E.spike(ho(f, 0, 0.5), ho(f - 0.18, 0, 1.0 - k * 0.06), 0.07, '#0e3a48', { e: [0.4, 0.45, 0.05] }); }
};

// ---------------- lớp hiệu ứng 2D vẽ đè lên mô hình ----------------
OVERLAYS.ignis = (b) => { if (b.mem.beam) { const m = b.mem.beam; const h = pp(b, 'head'); const [x0, y0] = W2S(h.x, h.y, h.z - 0.4); const [x1, y1] = W2S(h.x + Math.cos(m.a) * m.len, h.y + Math.sin(m.a) * m.len, 0.5); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,140,40,0.55)'; ctx.lineWidth = 2 * cam.S * 0.9; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.strokeStyle = 'rgba(255,240,200,0.9)'; ctx.lineWidth = 0.5 * cam.S; ctx.stroke(); ctx.restore(); } };
OVERLAYS.glaciavern = (b) => { if (b.mem.orb) { const [x, y] = W2S(0, 0, 9); const r = b.mem.orb * cam.S * 3; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#9fdcff'); g.addColorStop(1, 'rgba(120,200,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); } };
OVERLAYS.karkadonn = (b) => { if (b.mem.drill && b.t % 2 === 0) { const t = fwd(b, 7.6); burst(t.x, t.y, '#ffd08a', 3, 4, 1.8, 10); } };
