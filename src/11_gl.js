// =====================================================================
//  DỰNG HÌNH 3D — bộ dựng WebGL2 riêng (không phụ thuộc thư viện ngoài)
//  Hình khối được "điêu khắc" mỗi khung từ các bộ tạo hình:
//    loft  : quét mặt cắt (tròn/vát/lưỡi/kitin...) dọc đường cong spline
//    lathe : xoay biên dạng gồ ghề quanh trục (loft thẳng có nhiễu)
//    plate : tấm giáp cong trên mặt elip, có độ dày và viền mép
//    ext   : đùn (extrude) hình 2D có vát cạnh (bevel), cache theo khoá
//    sheet : màng/vải 2 mặt giữa hai đường gân
//  Vật liệu: toon 3 dải + gân nhám (bump) theo toạ độ vật thể + nét gạch bóng,
//  viền đen bằng vỏ phồng đẩy lùi chiều sâu. Đồng bộ phép chiếu với sân 2.5D.
// =====================================================================
const GL = { ok: false };
const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  madd: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  // a + F*f + S*s + U*u
  at: (a, fr, f, s, u) => [a[0] + fr.F[0] * f + fr.S[0] * s + fr.U[0] * u, a[1] + fr.F[1] * f + fr.S[1] * s + fr.U[1] * u, a[2] + fr.F[2] * f + fr.S[2] * s + fr.U[2] * u],
  rot: (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), d = v3.dot(k, v), x = v3.cross(k, v); return [v[0] * c + x[0] * s + k[0] * d * (1 - c), v[1] * c + x[1] * s + k[1] * d * (1 - c), v[2] * c + x[2] * s + k[2] * d * (1 - c)]; },
};
const hex3 = (h) => { const [r, g, b] = hexRgb(h); return [r / 255, g / 255, b / 255]; };
const hsh = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function frameOf(yaw, pitch = 0, roll = 0) {
  const F0 = [Math.cos(yaw), Math.sin(yaw), 0], S0 = [-Math.sin(yaw), Math.cos(yaw), 0], U0 = [0, 0, 1];
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  let F = v3.add(v3.mul(F0, cp), v3.mul(U0, sp)), U = v3.sub(v3.mul(U0, cp), v3.mul(F0, sp)), S = S0;
  if (roll) { S = v3.rot(S, F, roll); U = v3.rot(U, F, roll); }
  return { F, S, U };
}
// khung từ một hướng chính (F) và gợi ý hướng lên
function frameDir(F, upHint = [0, 0, 1]) { F = v3.norm(F); let U = v3.sub(upHint, v3.mul(F, v3.dot(upHint, F))); if (v3.len(U) < 1e-4) U = Math.abs(F[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]; U = v3.norm(U); return { F, S: v3.cross(U, F), U }; }

// ---------------- bộ đệm đỉnh ----------------
// P3 N3 O3(pháp tuyến viền) C4(rgba) E4(phát sáng rgb + độ nhám) T3(toạ độ vân ổn định)
const FV = 22;
// mẫu bề mặt vẽ trong shader (vảy, da sần, lông, lông vũ, vỏ cây, đá nứt, kitin, da trơn, vảy bụng, da thuộc, kim loại rèn, vân gỗ)
const PAT_ID = { none: 0, scale: 1, pebble: 2, fur: 3, feather: 4, bark: 5, rock: 6, chitin: 7, hide: 8, belly: 9, leather: 10, hammered: 11, wood: 12, vane: 13, skin: 14, cloth: 15, hair: 16, hairv: 17 };
class MBuf {
  constructor() { this.a = new Float32Array(FV * 4096); this.n = 0; }
  reset() { this.n = 0; }
  grow(k) { const need = (this.n + k) * FV; if (need > this.a.length) { let L = this.a.length; while (L < need) L *= 2; const b = new Float32Array(L); b.set(this.a.subarray(0, this.n * FV)); this.a = b; } }
}
function newBuilder() { return { out: new MBuf(), plain: new MBuf(), trans: new MBuf(), reset() { this.out.reset(); this.plain.reset(); this.trans.reset(); } }; }
// vật liệu
function MAT(col, o = {}) {
  const c = Array.isArray(col) ? col : hex3(col);
  const e = o.e ? (Array.isArray(o.e) ? o.e : hex3(o.e)) : [0, 0, 0];
  const gc = o.gc ? (Array.isArray(o.gc) ? o.gc : hex3(o.gc)) : null;
  return { c, a: o.a != null ? o.a : 1, e, gc, out: o.out !== false, bump: o.bump != null ? o.bump : 0.55, flash: o.flash || 0, two: !!o.two, pat: PAT_ID[o.pat] || 0, ps: o.ps || 1 };
}
function bufOf(B, m) { return m.a < 0.99 ? B.trans : m.out ? B.out : B.plain; }
// ghi một đỉnh
function wv(buf, m, p, n, o, s, g, t, pt) {
  const a = buf.a, i = buf.n * FV, c = m.c, f = m.flash;
  let r = c[0] * s, gg = c[1] * s, bb = c[2] * s;
  if (f) { r += (1 - r) * f; gg += (1 - gg) * f; bb += (1 - bb) * f; }
  a[i] = p[0]; a[i + 1] = p[1]; a[i + 2] = p[2];
  a[i + 3] = n[0]; a[i + 4] = n[1]; a[i + 5] = n[2];
  a[i + 6] = o[0]; a[i + 7] = o[1]; a[i + 8] = o[2];
  a[i + 9] = r; a[i + 10] = gg; a[i + 11] = bb; a[i + 12] = m.a;
  const gc = m.gc;
  a[i + 13] = m.e[0] + (gc ? gc[0] * g : 0); a[i + 14] = m.e[1] + (gc ? gc[1] * g : 0); a[i + 15] = m.e[2] + (gc ? gc[2] * g : 0);
  a[i + 16] = m.two ? -m.bump - 0.01 : m.bump;
  a[i + 17] = t[0]; a[i + 18] = t[1]; a[i + 19] = t[2];
  a[i + 20] = pt != null ? pt : m.pat; a[i + 21] = m.ps;
  buf.n++;
}
// ---------------- lưới tổng quát rows×cols ----------------
// P: Float32Array(rows*cols*3); tuỳ chọn S(shade), G(glow), T(tex); wrapC: khép kín theo cột; wrapR: theo hàng
function emitGrid(B, m, R, C, P, o = {}) {
  const N = new Float32Array(R * C * 3), Sh = o.S, Gl = o.G, T = o.T, cen = o.cen;
  const id = (i, j) => (i * C + j) * 3;
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
    const i0 = o.wrapR ? (i - 1 + R) % R : Math.max(0, i - 1), i1 = o.wrapR ? (i + 1) % R : Math.min(R - 1, i + 1);
    const j0 = o.wrapC ? (j - 1 + C) % C : Math.max(0, j - 1), j1 = o.wrapC ? (j + 1) % C : Math.min(C - 1, j + 1);
    const a = id(i0, j), b = id(i1, j), c = id(i, j0), d = id(i, j1);
    const du = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], dv = [P[d] - P[c], P[d + 1] - P[c + 1], P[d + 2] - P[c + 2]];
    let n = v3.cross(dv, du); const k = id(i, j);
    let ref = null;
    if (o.refAt) ref = o.refAt(i, j);
    else if (cen) { const ci = cen[i]; ref = [P[k] - ci[0], P[k + 1] - ci[1], P[k + 2] - ci[2]]; if (v3.len(ref) < 1e-5) ref = o.tipN ? o.tipN(i) : null; }
    else if (o.ref) ref = o.ref;
    if (v3.len(n) < 1e-9) n = ref || [0, 0, 1];
    if (ref && v3.dot(n, ref) < 0) n = v3.mul(n, -1);
    n = v3.norm(n); N[k] = n[0]; N[k + 1] = n[1]; N[k + 2] = n[2];
  }
  const buf = bufOf(B, m); const nq = (R - (o.wrapR ? 0 : 1)) * (C - (o.wrapC ? 0 : 1)); buf.grow(nq * 6);
  const p = [0, 0, 0], n = [0, 0, 0], t = [0, 0, 0];
  const put = (i, j, fn) => { const k = id(i, j), q = i * C + j; p[0] = P[k]; p[1] = P[k + 1]; p[2] = P[k + 2]; n[0] = N[k]; n[1] = N[k + 1]; n[2] = N[k + 2]; if (T) { t[0] = T[k]; t[1] = T[k + 1]; t[2] = T[k + 2]; } else { t[0] = p[0]; t[1] = p[1]; t[2] = p[2]; } wv(buf, m, p, fn || n, n, Sh ? Sh[q] : 1, Gl ? Gl[q] : 0, t, o.PT ? o.PT[q] : null); };
  for (let i = 0; i < R - (o.wrapR ? 0 : 1); i++) for (let j = 0; j < C - (o.wrapC ? 0 : 1); j++) {
    const i2 = (i + 1) % R, j2 = (j + 1) % C;
    if (o.flat) {
      const A = id(i, j), Bq = id(i2, j), Cq = id(i2, j2), D = id(i, j2);
      const fa = (x, y, z) => { const u = [P[y] - P[x], P[y + 1] - P[x + 1], P[y + 2] - P[x + 2]], w = [P[z] - P[x], P[z + 1] - P[x + 1], P[z + 2] - P[x + 2]]; let f = v3.cross(u, w); const s = [N[x] + N[y] + N[z], N[x + 1] + N[y + 1] + N[z + 1], N[x + 2] + N[y + 2] + N[z + 2]]; if (v3.dot(f, s) < 0) f = v3.mul(f, -1); return v3.len(f) < 1e-12 ? v3.norm(s) : v3.norm(f); };
      const f1 = fa(A, Bq, Cq), f2 = fa(A, Cq, D);
      put(i, j, f1); put(i2, j, f1); put(i2, j2, f1); put(i, j, f2); put(i2, j2, f2); put(i, j2, f2);
    } else { put(i, j); put(i2, j); put(i2, j2); put(i, j); put(i2, j2); put(i, j2); }
  }
}
// nắp quạt cho đầu loft
function emitFan(B, m, center, ringP, nrm, T) {
  const buf = bufOf(B, m); const C = ringP.length / 3; buf.grow(C * 3);
  for (let j = 0; j < C; j++) { const j2 = (j + 1) % C; const a = [ringP[j * 3], ringP[j * 3 + 1], ringP[j * 3 + 2]], b = [ringP[j2 * 3], ringP[j2 * 3 + 1], ringP[j2 * 3 + 2]]; const oa = v3.norm(v3.add(v3.norm(v3.sub(a, center)), nrm)), ob = v3.norm(v3.add(v3.norm(v3.sub(b, center)), nrm)); wv(buf, m, center, nrm, nrm, 0.95, 0, T || center); wv(buf, m, a, nrm, oa, 0.95, 0, T || a); wv(buf, m, b, nrm, ob, 0.95, 0, T || b); }
}

// ---------------- mặt cắt chuẩn (s = ngang, u = lên) ----------------
const SEC = {};
const secCache = {};
function secMake(key, fn) { return secCache[key] || (secCache[key] = fn()); }
const SEC_ORG = new WeakSet(); const org = (a) => (SEC_ORG.add(a), a);
// làm mượt mặt cắt khép kín bằng Catmull-Rom tuần hoàn (n điểm/đoạn)
const secUpCache = new WeakMap();
function secUp(sec, n) {
  let m = secUpCache.get(sec); if (!m) secUpCache.set(sec, (m = {}));
  if (m[n]) return m[n];
  const C = sec.length, out = [];
  for (let i = 0; i < C; i++) { const p0 = sec[(i - 1 + C) % C], p1 = sec[i], p2 = sec[(i + 1) % C], p3 = sec[(i + 2) % C];
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3))); } }
  return (m[n] = out);
}
// nhiễu giá trị 3D mượt (cho u sần hữu cơ thay vì răng cưa từng đỉnh)
function vn3(x, y, z) { const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let fx = x - ix, fy = y - iy, fz = z - iz; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const h = (a, b, c) => hsh(a * 57.13 + b * 113.7 + c * 197.3); const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h(ix, iy, iz), h(ix + 1, iy, iz), fx), L(h(ix, iy + 1, iz), h(ix + 1, iy + 1, iz), fx), fy), L(L(h(ix, iy, iz + 1), h(ix + 1, iy, iz + 1), fx), L(h(ix, iy + 1, iz + 1), h(ix + 1, iy + 1, iz + 1), fx), fy), fz); }
let GL_SMOOTH = 1;
SEC.circle = (n = 12) => secMake('c' + n, () => org(Array.from({ length: n }, (_, j) => { const a = (j / n) * TAU; return [Math.cos(a), Math.sin(a)]; })));
// siêu elip: k>2 vuông vức, k<2 vát nhọn
SEC.sup = (n = 12, k = 3) => secMake('s' + n + '_' + k, () => org(Array.from({ length: n }, (_, j) => { const a = (j / n) * TAU, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.pow(Math.abs(c), 2 / k), Math.sign(s) * Math.pow(Math.abs(s), 2 / k)]; })));
// lưng gồ sống (keel) + bụng phẳng: dùng cho cổ, đuôi, thân bò sát
SEC.keel = (n = 14, keel = 0.35, belly = 0.75) => secMake('k' + n + keel + belly, () => org(Array.from({ length: n }, (_, j) => { const a = (j / n) * TAU; let s = Math.cos(a), u = Math.sin(a); if (u > 0) u *= 1 + keel * Math.pow(Math.max(0, 1 - Math.abs(s) * 1.6), 2); else u *= belly; return [s, u]; })));
// lưỡi kiếm: hai cạnh sắc, sống dày, rãnh máu (fuller) lõm giữa
SEC.blade = () => secMake('blade', () => [[1, 0], [0.62, 0.42], [0.3, 0.72], [0.1, 0.55], [-0.1, 0.55], [-0.3, 0.72], [-0.62, 0.42], [-1, 0], [-0.62, -0.42], [-0.3, -0.72], [-0.1, -0.55], [0.1, -0.55], [0.3, -0.72], [0.62, -0.42]]);
// lưỡi một cạnh (song đao): sống dày phía -s
SEC.edge1 = () => secMake('edge1', () => [[1, 0], [0.5, 0.35], [-0.6, 0.75], [-1, 0.6], [-1, -0.6], [-0.6, -0.75], [0.5, -0.35]]);
SEC.lens = (n = 10) => secMake('lens' + n, () => Array.from({ length: n }, (_, j) => { const a = (j / n) * TAU; return [Math.cos(a), Math.sin(a) * Math.pow(Math.abs(Math.sin(a)), 0.2) * 0.999]; }));
SEC.hex = () => SEC.circle(6);
SEC.oct = () => SEC.circle(8);
// càng/ móng dẹt hình lưỡi liềm mặt cắt
SEC.claw = () => secMake('claw', () => [[1, 0], [0.4, 0.6], [-0.4, 0.75], [-1, 0.2], [-1, -0.2], [-0.4, -0.75], [0.4, -0.6]]);

// ---------------- spline Catmull-Rom ----------------
function catmull(pts, sub) {
  if (pts.length < 3 || sub <= 1) return pts.map((p) => p.slice());
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < sub; k++) { const t = k / sub, t2 = t * t, t3 = t2 * t; out.push([0, 1, 2].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3))); }
  }
  out.push(pts[pts.length - 1].slice()); return out;
}
const sampleF = (v, t, d) => (v == null ? d : typeof v === 'function' ? v(t) : Array.isArray(v) ? (() => { const x = t * (v.length - 1), i = Math.min(v.length - 2, Math.floor(x)), f = x - i; return v[i] + (v[i + 1] - v[i]) * f; })() : v);

// ---------------- LOFT: quét mặt cắt dọc đường cong ----------------
// o: r, w, h (số | hàm(t) | mảng), sec, seg, up, sub, rough, ridges{n,d,tw,ph}, bulge(t,a), twist(t), cap0, cap1, flat, glow(t,a,i), shade(t,s,u), seed, loop, off(t)->[ds,du]
let LOFT_SEED = 1;
function loft(B, m, ctrl, o = {}) {
  if (!ctrl || ctrl.length < 2 || ctrl.some((p) => !p)) return;
  // bán kính lớn nhất → quyết định độ mịn (khối lớn của boss cần nhiều vòng/cạnh hơn)
  let maxR = 0; for (let q = 0; q <= 8; q++) { const t = q / 8, r = sampleF(o.r, t, 1); maxR = Math.max(maxR, r * Math.max(sampleF(o.w, t, 1), sampleF(o.h, t, 1))); }
  const organic = GL_SMOOTH && !o.flat && o.lod !== false && maxR > 0.25;
  let sub = o.sub;
  if (organic && sub !== 0) sub = (sub || 3) + (maxR > 0.9 ? 3 : 2);
  let pts = sub === 0 ? ctrl.map((p) => p.slice()) : catmull(o.loop ? [...ctrl, ctrl[0]] : ctrl, sub || 3);
  if (o.loop) pts.pop();
  let sec = o.sec || SEC.circle(o.seg || 12);
  if (organic && SEC_ORG.has(sec) && sec.length < 30) { const want = Math.min(34, Math.round(14 + maxR * 10)); const n = Math.max(1, Math.round(want / sec.length)); if (n > 1) sec = secUp(sec, n); }
  const R = pts.length, C = sec.length;
  const smoothRough = organic || (!o.flat && o.rough && o.rough < 0.08);
  const seed = o.seed != null ? o.seed : (LOFT_SEED = (LOFT_SEED * 7 + 3) % 997);
  const L = [0]; for (let i = 1; i < R; i++) L[i] = L[i - 1] + v3.len(v3.sub(pts[i], pts[i - 1]));
  const tot = L[R - 1] || 1;
  const P = new Float32Array(R * C * 3), S = new Float32Array(R * C), G = o.glow ? new Float32Array(R * C) : null, T = new Float32Array(R * C * 3), PT = o.patSel ? new Float32Array(R * C) : null;
  const cen = [], tans = [];
  let prevU = null; const up = o.up || [0, 0, 1];
  for (let i = 0; i < R; i++) {
    const a = pts[o.loop ? (i - 1 + R) % R : Math.max(0, i - 1)], b = pts[o.loop ? (i + 1) % R : Math.min(R - 1, i + 1)];
    const Tn = v3.norm(v3.sub(b, a)); tans.push(Tn);
    const upv = typeof up === 'function' ? up(L[i] / tot) : up;
    let U = v3.sub(upv, v3.mul(Tn, v3.dot(upv, Tn)));
    if (v3.len(U) < 1e-3) U = prevU ? v3.sub(prevU, v3.mul(Tn, v3.dot(prevU, Tn))) : (Math.abs(Tn[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]);
    U = v3.norm(U); prevU = U;
    const Sd = v3.cross(Tn, U);
    const t = L[i] / tot;
    const r = sampleF(o.r, t, 1), w = sampleF(o.w, t, 1) * r, h = sampleF(o.h, t, 1) * r, tw = sampleF(o.twist, t, 0);
    const off = o.off ? o.off(t) : null;
    const c = off ? v3.add(pts[i], v3.add(v3.mul(Sd, off[0]), v3.mul(U, off[1]))) : pts[i];
    cen.push(c);
    const ct = Math.cos(tw), st = Math.sin(tw);
    for (let j = 0; j < C; j++) {
      let [s0, u0] = sec[j]; const s = s0 * ct - u0 * st, u = s0 * st + u0 * ct;
      const ang = Math.atan2(u0, s0);
      let d = 1, sh = 1;
      if (o.rough) { if (smoothRough) { const fq = 1.6 / Math.max(0.05, maxR); d += o.rough * 2.2 * (vn3(L[i] * fq + seed, s0 * 1.6 + seed * 0.3, u0 * 1.6) - 0.5) * 2; } else d += o.rough * (hsh(seed * 31 + i * 13.7 + j * 7.3) - 0.5) * 2; }
      if (o.ridges) { const rg = o.ridges; const g = Math.pow(0.5 + 0.5 * Math.cos(ang * rg.n + (rg.tw || 0) * t * TAU + (rg.ph || 0)), rg.p || 8); d -= (rg.d || 0.1) * g; sh *= 1 - (rg.dark != null ? rg.dark : 0.35) * g; }
      if (o.bulge) d *= o.bulge(t, ang, s0, u0);
      if (o.shade) sh *= o.shade(t, s0, u0, i, j);
      const k = (i * C + j) * 3;
      P[k] = c[0] + (Sd[0] * s * w + U[0] * u * h) * d; P[k + 1] = c[1] + (Sd[1] * s * w + U[1] * u * h) * d; P[k + 2] = c[2] + (Sd[2] * s * w + U[2] * u * h) * d;
      S[i * C + j] = sh; if (G) G[i * C + j] = o.glow(t, ang, i, j, s0, u0); if (PT) PT[i * C + j] = PAT_ID[o.patSel(t, s0, u0)] || 0;
      T[k] = L[i] * 1.0 + seed * 0.37; T[k + 1] = (j / C) * (w + h) * 3.2; T[k + 2] = seed * 1.7 + u * 0.3;
    }
  }
  // đầu khối hữu cơ: bo tròn thành vòm thay vì cắt phẳng (hết dáng "hộp/ống")
  const endR = (i) => { let a = 0; for (let j = 0; j < C; j++) { const k = (i * C + j) * 3; a += Math.hypot(P[k] - cen[i][0], P[k + 1] - cen[i][1], P[k + 2] - cen[i][2]); } return a / C; };
  const dome0 = organic && !o.loop && o.cap0 !== false && o.dome !== false && o.dome0 !== false && endR(0) > maxR * 0.12, dome1 = organic && !o.loop && o.cap1 !== false && o.dome !== false && o.dome1 !== false && endR(R - 1) > maxR * 0.12;
  if (dome0 || dome1) {
    const K = 5, dk = o.dome != null && o.dome !== true ? o.dome : 0.85;
    const mk = (i, dir) => { const r0 = endR(i), rows = []; for (let k = 1; k <= K; k++) { const th = (k / K) * Math.PI * 0.5, cs = Math.max(0.04, Math.cos(th)), sn = Math.sin(th); const cc = v3.madd(cen[i], dir, r0 * dk * sn); const ring = new Float32Array(C * 3); for (let j = 0; j < C; j++) { const q = (i * C + j) * 3; ring[j * 3] = cc[0] + (P[q] - cen[i][0]) * cs; ring[j * 3 + 1] = cc[1] + (P[q + 1] - cen[i][1]) * cs; ring[j * 3 + 2] = cc[2] + (P[q + 2] - cen[i][2]) * cs; } rows.push({ ring, c: cc, src: i }); } return rows; };
    const pre = dome0 ? mk(0, v3.mul(tans[0], -1)).reverse() : [], post = dome1 ? mk(R - 1, tans[R - 1]) : [];
    const R2 = R + pre.length + post.length, P2 = new Float32Array(R2 * C * 3), S2 = new Float32Array(R2 * C), T2 = new Float32Array(R2 * C * 3), G2 = G ? new Float32Array(R2 * C) : null, PT2 = PT ? new Float32Array(R2 * C) : null, cen2 = [];
    const rowsAll = [...pre.map((r, k) => ({ ...r, ext: k - pre.length })), ...Array.from({ length: R }, (_, i) => ({ src: i, c: cen[i] })), ...post.map((r, k) => ({ ...r, ext: k + 1 }))];
    rowsAll.forEach((r, i) => { const si = r.src; cen2.push(r.c); for (let j = 0; j < C; j++) { const d3 = (i * C + j) * 3, s3 = (si * C + j) * 3; if (r.ring) { P2[d3] = r.ring[j * 3]; P2[d3 + 1] = r.ring[j * 3 + 1]; P2[d3 + 2] = r.ring[j * 3 + 2]; } else { P2[d3] = P[s3]; P2[d3 + 1] = P[s3 + 1]; P2[d3 + 2] = P[s3 + 2]; } S2[i * C + j] = S[si * C + j]; T2[d3] = T[s3] + (r.ext || 0) * maxR * 0.15; T2[d3 + 1] = T[s3 + 1]; T2[d3 + 2] = T[s3 + 2]; if (G2) G2[i * C + j] = G[si * C + j]; if (PT2) PT2[i * C + j] = PT[si * C + j]; } });
    emitGrid(B, m, R2, C, P2, { S: S2, G: G2, T: T2, PT: PT2, wrapC: true, cen: cen2, tipN: (i) => (i === 0 ? v3.mul(tans[0], -1) : tans[R - 1]) });
    const ring2 = (i) => P2.subarray(i * C * 3, (i + 1) * C * 3);
    if (!dome0 && o.cap0 !== false && sampleF(o.r, 0, 1) > 1e-4) emitFan(B, m, cen[0], ring2(0), v3.mul(tans[0], -1));
    else if (dome0) emitFan(B, m, cen2[0], ring2(0), v3.mul(tans[0], -1));
    if (!dome1 && o.cap1 !== false && sampleF(o.r, 1, 1) > 1e-4) emitFan(B, m, cen[R - 1], ring2(R2 - 1), tans[R - 1]);
    else if (dome1) emitFan(B, m, cen2[R2 - 1], ring2(R2 - 1), tans[R - 1]);
    return { pts, cen, tans, L };
  }
  emitGrid(B, m, R, C, P, { S, G, T, PT, wrapC: true, wrapR: !!o.loop, cen, tipN: (i) => (i === 0 ? v3.mul(tans[0], -1) : tans[R - 1]), flat: o.flat });
  if (!o.loop) {
    const ring = (i) => P.subarray(i * C * 3, (i + 1) * C * 3);
    if (o.cap0 !== false && sampleF(o.r, 0, 1) * Math.max(sampleF(o.w, 0, 1), sampleF(o.h, 0, 1)) > 1e-4) emitFan(B, m, cen[0], ring(0), v3.mul(tans[0], -1));
    if (o.cap1 !== false && sampleF(o.r, 1, 1) * Math.max(sampleF(o.w, 1, 1), sampleF(o.h, 1, 1)) > 1e-4) emitFan(B, m, cen[R - 1], ring(R - 1), tans[R - 1]);
  }
  return { pts, cen, tans, L };
}
// ---------------- tấm giáp cong (vỏ elip có độ dày + viền) ----------------
// u: góc phương vị quanh trục U (0 = hướng F), v: góc nâng (-90°..90°)
function plate(B, m, c, fr, rf, rs, ru, u0, u1, v0, v1, th, o = {}) {
  const full = u1 - u0 > TAU - 1e-3;
  const nu = o.nu || Math.max(4, Math.ceil(((u1 - u0) / TAU) * 24)), nv = o.nv || Math.max(3, Math.ceil(((v1 - v0) / Math.PI) * 14));
  const cols = full ? nu : nu + 1;
  const P = (u, v, k) => { const lf = Math.cos(v) * Math.cos(u), ls = Math.cos(v) * Math.sin(u), lu = Math.sin(v); const bm = o.lump ? 1 + o.lump(u, v) : 1; return v3.at(c, fr, lf * rf * k * bm, ls * rs * k * bm, lu * ru * k * bm); };
  const k2 = 1 - th / Math.max(rf, rs, ru);
  const uv = (i, j) => [u0 + ((u1 - u0) * j) / nu, v0 + ((v1 - v0) * i) / nv];
  const surf = (k, flip, mm) => {
    const Pa = new Float32Array((nv + 1) * cols * 3), Sh = new Float32Array((nv + 1) * cols), G = o.glow ? new Float32Array((nv + 1) * cols) : null, T = new Float32Array((nv + 1) * cols * 3);
    for (let i = 0; i <= nv; i++) for (let j = 0; j < cols; j++) { const [u, v] = uv(i, j); const q = P(u, v, k); Pa.set(q, (i * cols + j) * 3); T.set([u * (rf + rs) * 0.5, v * ru, k * 2], (i * cols + j) * 3); Sh[i * cols + j] = o.shade ? o.shade(u, v) : 1; if (G) G[i * cols + j] = o.glow(u, v); }
    const buf = bufOf(B, mm), n0 = buf.n;
    emitGrid(B, mm, nv + 1, cols, Pa, { S: Sh, G, T, wrapC: full, cen: Array.from({ length: nv + 1 }, () => c), flat: o.flat });
    if (flip) for (let q = n0; q < buf.n; q++) { const b = q * FV; for (let d = 3; d < 9; d++) buf.a[b + d] = -buf.a[b + d]; }
  };
  surf(1, false, m);
  if (!o.noInner) surf(k2, true, o.inner || Object.assign({}, m, { c: m.c.map((x) => x * 0.6), out: false }));
  const rimM = o.rim || m;
  // dải viền mép nối mặt ngoài – mặt trong
  const edge = (list, closed, inward) => {
    const n = list.length, Pa = new Float32Array(2 * n * 3), refs = [];
    list.forEach(([u, v], j) => { Pa.set(P(u, v, 1), j * 3); Pa.set(P(u, v, k2), (n + j) * 3); const [du, dv] = inward; refs.push(v3.sub(P(u, v, 1), P(u + du, v + dv, 1))); });
    emitGrid(B, rimM, 2, n, Pa, { wrapC: closed, refAt: (i, j) => refs[j] });
  };
  const ringAt = (v) => Array.from({ length: cols }, (_, j) => [u0 + ((u1 - u0) * j) / nu, v]);
  const eps = 0.05;
  if (v0 > -Math.PI / 2 + 1e-3) edge(ringAt(v0), full, [0, eps]);
  if (v1 < Math.PI / 2 - 1e-3) edge(ringAt(v1), full, [0, -eps]);
  if (!full) { const colAt = (u) => Array.from({ length: nv + 1 }, (_, i) => [u, v0 + ((v1 - v0) * i) / nv]); edge(colAt(u0), false, [eps, 0]); edge(colAt(u1), false, [-eps, 0]); }
  return (u, v, k = 1) => P(u, v, k);
}
// ---------------- màng / vải hai mặt giữa hai đường ----------------
function sheet(B, m, A, Bp, o = {}) {
  const rows = o.rows || 4, C = A.length; const P = new Float32Array((rows + 1) * C * 3), Sh = new Float32Array((rows + 1) * C);
  const nrm = o.nrm || v3.norm(v3.cross(v3.sub(A[C - 1], A[0]), v3.sub(Bp[0], A[0])));
  for (let i = 0; i <= rows; i++) { const t = i / rows; for (let j = 0; j < C; j++) { let p = v3.lerp(A[j], Bp[j], t); const sag = (o.sag || 0) * Math.sin(t * Math.PI) * (o.sagF ? o.sagF(j / (C - 1)) : 1); p = v3.madd(p, nrm, sag); if (o.fold) p = v3.madd(p, nrm, o.fold(t, j / (C - 1))); P.set(p, (i * C + j) * 3); Sh[i * C + j] = o.shade ? o.shade(t, j / (C - 1)) : 1; } }
  emitGrid(B, Object.assign({}, m, { two: true }), rows + 1, C, P, { S: Sh, ref: nrm });
}
// ---------------- đùn hình 2D có vát cạnh (cache hình học cục bộ) ----------------
function earcut2(pts) {
  const n = pts.length, idx = Array.from({ length: n }, (_, i) => i), tris = [];
  let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  if (area < 0) idx.reverse();
  const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inside = (p, a, b, c) => cr(a, b, p) >= 0 && cr(b, c, p) >= 0 && cr(c, a, p) >= 0;
  let guard = 0;
  while (idx.length > 3 && guard++ < 5000) {
    let cut = false;
    for (let k = 0; k < idx.length; k++) {
      const i0 = idx[(k - 1 + idx.length) % idx.length], i1 = idx[k], i2 = idx[(k + 1) % idx.length];
      const a = pts[i0], b = pts[i1], c = pts[i2];
      if (cr(a, b, c) <= 1e-12) continue;
      let ok = true; for (const j of idx) { if (j === i0 || j === i1 || j === i2) continue; if (inside(pts[j], a, b, c)) { ok = false; break; } }
      if (ok) { tris.push([i0, i1, i2]); idx.splice(k, 1); cut = true; break; }
    }
    if (!cut) break;
  }
  if (idx.length === 3) tris.push([idx[0], idx[1], idx[2]]);
  return tris;
}
const EXT = {};
// shape: mảng [x,y] (bất kỳ chiều); d: độ dày; bv: độ vát
function extLocal(key, shapeFn, d, bv, bz) {
  if (bz == null) bz = bv;
  if (EXT[key]) return EXT[key];
  let pts = shapeFn(); let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; } if (area < 0) pts = pts.slice().reverse();
  const n = pts.length;
  const nrm2 = pts.map((p, i) => { const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n]; const e1 = [p[0] - a[0], p[1] - a[1]], e2 = [b[0] - p[0], b[1] - p[1]]; const n1 = v3.norm([e1[1], -e1[0], 0]), n2 = v3.norm([e2[1], -e2[0], 0]); const s = v3.norm(v3.add(n1, n2)); const k = Math.max(0.35, v3.dot(s, n1)); return [s[0] / k, s[1] / k, s[0], s[1]]; });
  const inset = pts.map((p, i) => [p[0] - nrm2[i][0] * bv, p[1] - nrm2[i][1] * bv]);
  const tris = earcut2(inset);
  const V = []; // [p3,n3,o3,shade]
  const push = (p, nn, oo, s) => V.push(p, nn, oo, s);
  const h = d / 2;
  const rings = [[inset, -h, -1], [pts, -h + bz, 0], [pts, h - bz, 0], [inset, h, 1]];
  const rp = (r, i) => [rings[r][0][i][0], rings[r][0][i][1], rings[r][1]];
  const rn = (r, i) => { const z = rings[r][2]; const nx = nrm2[i][2], ny = nrm2[i][3]; return v3.norm([nx * (z ? 0.55 : 1), ny * (z ? 0.55 : 1), z * 0.85]); };
  const ro = (r, i) => { const z = rings[r][2] || (r === 1 ? -1 : 1); return v3.norm([nrm2[i][2] * 0.7, nrm2[i][3] * 0.7, z * 0.7]); };
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const i2 = (i + 1) % n; const q = [[r, i], [r + 1, i], [r + 1, i2], [r, i], [r + 1, i2], [r, i2]]; for (const [rr, ii] of q) push(rp(rr, ii), rn(rr, ii), ro(rr, ii), rr === 0 || rr === 3 ? 1.08 : 0.97); }
  for (const z of [-1, 1]) for (const t of tris) { const ord = z > 0 ? t : [t[0], t[2], t[1]]; for (const ii of ord) push([inset[ii][0], inset[ii][1], z * h], [0, 0, z], ro(z > 0 ? 3 : 0, ii), 1); }
  return (EXT[key] = V);
}
// đặt hình đùn: gốc o, trục X, Y (mặt phẳng hình), Z (độ dày) — vector đã có tỉ lệ
function extPlace(B, m, V, o, X, Y, Z) {
  const buf = bufOf(B, m); buf.grow(V.length / 4);
  const ix = 1 / (v3.dot(X, X) || 1), iy = 1 / (v3.dot(Y, Y) || 1), iz = 1 / (v3.dot(Z, Z) || 1);
  for (let k = 0; k < V.length; k += 4) {
    const p = V[k], nn = V[k + 1], oo = V[k + 2];
    const wp = [o[0] + X[0] * p[0] + Y[0] * p[1] + Z[0] * p[2], o[1] + X[1] * p[0] + Y[1] * p[1] + Z[1] * p[2], o[2] + X[2] * p[0] + Y[2] * p[1] + Z[2] * p[2]];
    const wn = v3.norm([X[0] * nn[0] * ix + Y[0] * nn[1] * iy + Z[0] * nn[2] * iz, X[1] * nn[0] * ix + Y[1] * nn[1] * iy + Z[1] * nn[2] * iz, X[2] * nn[0] * ix + Y[2] * nn[1] * iy + Z[2] * nn[2] * iz]);
    const wo = v3.norm([X[0] * oo[0] * ix + Y[0] * oo[1] * iy + Z[0] * oo[2] * iz, X[1] * oo[0] * ix + Y[1] * oo[1] * iy + Z[1] * oo[2] * iz, X[2] * oo[0] * ix + Y[2] * oo[1] * iy + Z[2] * oo[2] * iz]);
    wv(buf, m, wp, wn, wo, V[k + 3], 0, p);
  }
}
// hình 2D tiện ích: Bezier bậc 2 nối tiếp
function bzPath(segs, n = 6) { const out = []; for (const s of segs) { if (s.length === 1) { out.push(s[0]); continue; } const [a, c, b] = s; for (let k = 0; k < n; k++) { const t = k / n; out.push([(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]); } } return out; }

// ---------------- bộ "điêu khắc" theo khung (API cho mô hình) ----------------
function makeSculptor(B, flashOf) {
  const E = {
    B,
    mat(col, o = {}) { const f = o.part && flashOf ? flashOf(o.part) : 0; return MAT(col, Object.assign({}, o, { flash: (o.flash || 0) + f })); },
    defPat: null,
    pm(o) { return o.pat === undefined && E.defPat ? Object.assign({}, E.defPat, o) : o; },
    loft(pts, col, o = {}) { return loft(B, col.c ? col : E.mat(col, E.pm(o)), pts, o); },
    // khối hữu cơ (thay cho hình cầu trơn): elip có biên dạng không đối xứng + u sần
    blob(c, fr, rf, rs, ru, col, o = {}) {
      if (!c) return;
      const n = o.rings || 9, pts = [], rr = [];
      const fb = o.front != null ? o.front : 1, bk = o.back != null ? o.back : 1;
      for (let i = 0; i <= n; i++) { const t = i / n, x = -1 + 2 * t; pts.push(v3.at(c, fr, x * rf * (x > 0 ? fb : bk), 0, (o.sagU || 0) * (1 - x * x))); rr.push(Math.sqrt(Math.max(0, 1 - x * x))); }
      return loft(B, col.c ? col : E.mat(col, E.pm(o)), pts, Object.assign({ sub: 0, r: rr, w: rs, h: ru, up: fr.U, seg: o.seg || 14, rough: o.rough != null ? o.rough : 0.03, cap0: false, cap1: false }, o));
    },
    // gai / sừng / móng / nanh: cong, thuôn, mặt cắt vát
    spike(base, tip, r, col, o = {}) {
      if (!base || !tip) return;
      const mid = v3.add(v3.lerp(base, tip, 0.5), o.bend || [0, 0, 0]);
      return loft(B, col.c ? col : E.mat(col, o), [base, mid, tip], Object.assign({ sub: o.bend ? 4 : 0, r: o.rp || [r, r * 0.62, 0], seg: o.seg || 7, flat: true, cap0: true }, o));
    },
    // tinh thể / đá: lăng trụ lục giác vát chóp, mặt phẳng
    shard(base, tip, r, col, o = {}) {
      if (!base || !tip) return;
      const pts = [base, v3.lerp(base, tip, 0.12), v3.lerp(base, tip, 0.7), tip];
      return loft(B, col.c ? col : E.mat(col, o), pts, Object.assign({ sub: 0, sec: o.sec || SEC.hex(), r: [r * 0.75, r, r * 0.92, 0.001], flat: true, twist: o.twist || 0.2, cap0: true }, o));
    },
    plate(c, fr, rf, rs, ru, u0, u1, v0, v1, th, col, o = {}) { if (!c) return; return plate(B, col.c ? col : E.mat(col, E.pm(o)), c, fr, rf, rs, ru, u0, u1, v0, v1, th, o); },
    sheet(A, Bp, col, o = {}) { if (A.some((p) => !p) || Bp.some((p) => !p)) return; sheet(B, col.c ? col : E.mat(col, o), A, Bp, o); },
    ext(key, shapeFn, d, bv, o3, X, Y, Z, col, o = {}) { if (!o3) return; extPlace(B, col.c ? col : E.mat(col, o), extLocal(key, shapeFn, d, bv, o.bz), o3, X, Y, Z); },
    // mặt tham số (màng cánh, vây, vải): fn(t,u) -> điểm
    surf(R, C, fn, col, o = {}) {
      const P = new Float32Array(R * C * 3), Sh = new Float32Array(R * C), T = new Float32Array(R * C * 3), G = o.glow ? new Float32Array(R * C) : null; const sd = (LOFT_SEED = (LOFT_SEED * 7 + 3) % 997);
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const t = i / (R - 1), u = j / (C - 1); const p = fn(t, u); if (!p) return; P.set(p, (i * C + j) * 3); T.set([t * (o.tl || 3), u * (o.ul || 3), sd], (i * C + j) * 3); Sh[i * C + j] = o.shade ? o.shade(t, u) : 1; if (G) G[i * C + j] = o.glow(t, u); }
      const m = col.c ? col : E.mat(col, o);
      emitGrid(B, o.two === false ? m : Object.assign({}, m, { two: true }), R, C, P, { S: Sh, T, G, ref: o.ref || [0, 0, 1], flat: o.flat });
    },
    // đinh tán / mắt: nhỏ, không viền
    dot(c, r, col, o = {}) { if (!c) return; E.blob(c, frameOf(0), r, r, r * (o.flatten || 1), col, Object.assign({ out: false, rings: 4, seg: 6, rough: 0 }, o)); },
  };
  return E;
}

// ---------------- shader ----------------
const VS = `#version 300 es
in vec3 aP; in vec3 aN; in vec3 aO; in vec4 aC; in vec4 aE; in vec3 aT; in vec2 aM;
uniform mat4 uProj; uniform float uInf; uniform float uBias;
out vec3 vN; out vec4 vC; out vec4 vE; out vec3 vT; out vec3 vP; flat out vec2 vM;
void main(){ vec3 o = aO; float l = length(o); vec3 w = aP + (l > 1e-5 ? o / l : vec3(0.0)) * uInf; vN = aN; vC = aC; vE = aE; vT = aT; vP = aP; vM = aM; gl_Position = uProj * vec4(w, 1.0); gl_Position.z += uBias * gl_Position.w; }`;
const FS = `#version 300 es
precision highp float;
in vec3 vN; in vec4 vC; in vec4 vE; in vec3 vT; in vec3 vP; flat in vec2 vM;
uniform vec3 uL; uniform float uAlpha; uniform float uMode; uniform vec3 uTint; uniform vec3 uTintAdd; uniform float uDpr;
uniform vec3 uKeyC; uniform vec3 uBounceC; uniform vec3 uRimC; uniform float uSpec;
uniform vec3 uRim2; uniform float uPunch; uniform float uPulse; uniform float uTime; uniform float uGloss;
out vec4 o;
float hh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
vec2 vor(vec2 x){ vec2 n = floor(x), f = fract(x); float F1 = 8.0, F2 = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)); vec2 r = g + h2(n + g) * 0.85 - f; float d = dot(r, r); if (d < F1) { F2 = F1; F1 = d; } else if (d < F2) F2 = d; }
  return vec2(sqrt(F1), sqrt(F2)); }
float n2(vec2 p){ return vn(vec3(p, 0.37)); }
// trả về: x = độ cao (0..1), y = độ sâu kẽ (0..1), z = vùng phát sáng (kẽ nứt)
vec3 pattern(int id, vec2 uv){
  vec3 r = vec3(0.5, 0.0, 0.0);
  if (id == 1) { vec2 p = uv * vec2(2.4, 2.4); p.y += 0.5 * mod(floor(p.x), 2.0); vec2 f = fract(p); float d = length((f - vec2(0.05, 0.5)) * vec2(0.95, 1.0));
    vec2 cid = floor(p); float hv = fract(sin(dot(cid, vec2(41.3, 289.1))) * 9137.7);
    r.x = clamp(1.0 - d * 1.05, 0.0, 1.0); r.x = pow(r.x, 0.6); r.y = smoothstep(0.66, 0.92, d); r.x *= (1.0 - r.y) * (0.7 + 0.55 * hv); }
  else if (id == 2) { vec2 v = vor(uv * 1.7); float e = v.y - v.x; r.x = clamp(1.0 - v.x * 1.5, 0.0, 1.0); r.y = 1.0 - smoothstep(0.03, 0.16, e); vec2 w = vor(uv * 5.3); r.x = r.x * 0.8 + (1.0 - w.x) * 0.2; }
  else if (id == 3) { float a = n2(vec2(uv.x * 1.6, uv.y * 13.0)), b = n2(vec2(uv.x * 3.1 + 7.0, uv.y * 27.0)); r.x = a * 0.65 + b * 0.35; r.y = smoothstep(0.45, 0.15, r.x) * 0.9; }
  else if (id == 4) { vec2 p = uv * vec2(1.5, 3.2); p.y += 0.5 * mod(floor(p.x), 2.0); vec2 f = fract(p); float w = pow(sin(3.1416 * clamp(f.x * 1.05, 0.0, 1.0)), 0.55) * 0.5; float d = abs(f.y - 0.5);
    float inside = step(d, w); float rach = 1.0 - smoothstep(0.0, 0.035, d); float barb = 0.5 + 0.5 * sin((f.x * 1.4 + d * 2.0) * 46.0);
    r.x = inside * (0.55 + barb * 0.25 + rach * 0.3) * (1.0 - f.x * 0.3); r.y = (1.0 - inside) * 0.9 + rach * 0.35; }
  else if (id == 5) { float a = n2(vec2(uv.x * 1.1, uv.y * 4.5)); float rid = 1.0 - abs(2.0 * a - 1.0); r.x = rid; r.y = smoothstep(0.35, 0.05, rid); }
  else if (id == 6) { vec2 v = vor(uv * 1.5); float e = v.y - v.x; float cr = 1.0 - smoothstep(0.0, 0.07, e); r.x = (1.0 - cr) * (0.6 + 0.4 * n2(uv * 6.0)); r.y = cr; r.z = cr; }
  else if (id == 7) { float f = fract(uv.x * 1.3); float seam = 1.0 - smoothstep(0.0, 0.07, f); vec2 v = vor(uv * 7.0); r.x = sin(3.1416 * f) * 0.85 + (1.0 - v.x) * 0.15; r.y = seam * 0.9 + (1.0 - smoothstep(0.05, 0.2, v.x)) * 0.25; }
  else if (id == 8) { vec2 v = vor(uv * 2.2); float spot = 1.0 - smoothstep(0.1, 0.2, v.x); float wr = n2(vec2(uv.x * 2.0, uv.y * 9.0)); r.x = 0.5 + wr * 0.25 + spot * 0.2; r.y = smoothstep(0.35, 0.15, wr) * 0.35; r.z = spot * 0.4; }
  else if (id == 9) { float f = fract(uv.x * 2.4); r.x = pow(sin(3.1416 * f), 0.5); r.y = 1.0 - smoothstep(0.0, 0.1, f); }
  else if (id == 10) { r.x = 0.5 + 0.3 * n2(uv * 14.0); r.y = smoothstep(0.55, 0.85, n2(uv * 6.0)) * 0.25; }
  else if (id == 11) { vec2 v = vor(uv * 3.2); r.x = v.x * 0.9; r.y = (1.0 - smoothstep(0.0, 0.1, v.y - v.x)) * 0.25; }
  else if (id == 13) { float ay = abs(uv.y); float rach = 1.0 - smoothstep(0.0, 0.014, ay); float barb = 0.5 + 0.5 * sin((uv.x * 0.7 + ay * 1.7) * 95.0); r.x = 0.55 + 0.25 * barb + 0.3 * rach - ay * 1.2; r.y = (1.0 - barb) * 0.3 + rach * 0.25; }
  else if (id == 15) { r.x = 0.5 + 0.1 * n2(uv * 2.5) + 0.04 * sin(uv.x * 7.0) * sin(uv.y * 7.0); }
  else if (id == 16) { float s = n2(vec2(uv.x * 0.1, uv.y * 1.7)); float s2 = n2(vec2(uv.x * 0.22 + 3.0, uv.y * 4.3)); r.x = 0.3 + 0.5 * s + 0.2 * s2; r.y = smoothstep(0.4, 0.1, s) * 0.35; }
  else if (id == 17) { float s = n2(vec2(uv.y * 0.1, uv.x * 1.7)); float s2 = n2(vec2(uv.y * 0.22 + 3.0, uv.x * 4.3)); r.x = 0.3 + 0.5 * s + 0.2 * s2; r.y = smoothstep(0.4, 0.1, s) * 0.35; }
  else if (id == 12) { float g = sin(uv.y * 26.0 + n2(uv * vec2(0.6, 2.0)) * 7.0); r.x = 0.5 + 0.5 * g; r.y = smoothstep(-0.6, -0.95, g) * 0.5; }
  return r;
}
void main(){
  float a = vC.a * uAlpha;
  if (uMode > 0.5) { vec3 lc = vC.rgb * 0.15 + vec3(0.025, 0.018, 0.012); o = vec4(lc * a, a); return; }
  vec3 V = normalize(vec3(0.0, 0.85, 0.53));
  vec3 n = normalize(vN);
  float bump = vE.w;
  bool two = bump < 0.0;
  if (two) { bump = -bump - 0.01; if (dot(n, V) < 0.0) n = -n; }
  int pid = int(vM.x + 0.5);
  vec3 pr = vec3(0.5, 0.0, 0.0);
  bool soft = pid >= 14;
  if (pid > 0) {
    pr = pattern(pid, vT.xy * vM.y);
    float fwp = length(fwidth(vT.xy * vM.y)) * (pid == 10 || pid == 3 ? 1.6 : 1.0);
    float paa = 1.0 - smoothstep(0.07, 0.2, fwp);
    pr = mix(vec3(0.5, pr.y * 0.35, pr.z), pr, paa);
    if (pid != 14 && pid != 15 && paa > 0.02) {
    // bump theo vi phân màn hình (không cần tiếp tuyến)
    vec3 dpx = dFdx(vP), dpy = dFdy(vP); float dhx = dFdx(pr.x), dhy = dFdy(pr.x);
    vec3 r1 = cross(dpy, n), r2 = cross(n, dpx); float det = dot(dpx, r1);
    float k = 0.16 / max(vM.y, 0.3) * paa;
    vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
    if (abs(det) > 1e-9) n = normalize(abs(det) * n - grad * k);
    }
  }
  vec3 q = vT * 6.0;
  vec3 g = 0.5 * sin(q * vec3(1.0, 1.3, 0.9) + 2.2 * sin(q.zxy * vec3(0.7, 0.6, 0.8)) + 1.7 * sin(q.yzx * 1.9));
  n = normalize(n + g * bump * (pid > 0 ? 0.25 : 0.75));
  if (!soft) { vec3 mq = vT * 15.0; vec3 mg = vec3(vn(mq), vn(mq + vec3(7.1, 1.3, 3.7)), vn(mq + vec3(2.9, 8.3, 5.1))) - 0.5; n = normalize(n + mg * 0.16); }
  float d = dot(n, uL);
  // toon mềm: 3 tông chuyển mượt + chuyển sắc ấm ở biên sáng/tối (giả tán xạ dưới da)
  vec3 c; float band;
  if (soft) {
    // da / vải / tóc: chuyển tông mềm, không lốm đốm, không gạch bóng; da có ánh hồng tán xạ
    band = mix(0.62, 1.0, smoothstep(-0.32, 0.5, d));
    float term = smoothstep(-0.4, 0.0, d) * (1.0 - smoothstep(0.0, 0.5, d));
    c = vC.rgb * band + vC.rgb * (pid == 14 ? vec3(0.24, 0.07, 0.035) : vec3(0.12, 0.05, 0.03)) * term;
    c *= 0.86 + 0.17 * smoothstep(-0.85, 0.6, n.z);
  } else {
  band = mix(0.5, 0.76, smoothstep(-0.2, 0.02, d)); band = mix(band, 1.0, smoothstep(0.3, 0.55, d));
  float term = smoothstep(-0.25, 0.0, d) * (1.0 - smoothstep(0.0, 0.3, d));
  c = vC.rgb * band + vC.rgb * vec3(0.16, 0.05, 0.02) * term;
  // khối: mặt hướng xuống tối dần (che khuất môi trường), lưng sáng hơn
  c *= 0.74 + 0.3 * smoothstep(-0.85, 0.6, n.z);
  float m1 = vn(vT * 2.1);
  c *= 0.87 + 0.17 * m1 + 0.1 * (g.x) * bump;
  }
  if (pid > 0) { c *= mix(1.0, 0.38, pr.y) * (0.9 + 0.22 * pr.x); }
  if (band < 0.58 && pid == 0) { float hz = mod(gl_FragCoord.x - gl_FragCoord.y, 4.0 * uDpr); if (hz < uDpr) c *= 0.84; }
  if (pid == 14) { vec3 H = normalize(uL + V); c += pow(max(dot(n, H), 0.0), 30.0) * 0.035; }
  if (pid == 16 || pid == 17) { vec3 H = normalize(uL + V); float sp = pow(max(dot(n, H), 0.0), 12.0); c += smoothstep(0.25, 0.85, sp) * (0.06 + 0.2 * pr.x) * (vC.rgb * 0.8 + vec3(0.32, 0.27, 0.2)); }
  float rim = smoothstep(0.62, 0.86, 1.0 - max(dot(n, V), 0.0));
  c += rim * 0.1 * (vC.rgb + 0.25);
  // ánh ướt/bóng trên vảy, da trơn, giáp
  if (pid == 1 || pid == 8 || pid == 9 || pid == 7 || pid == 11) { vec3 H = normalize(uL + V); float sp = pow(max(dot(n, H), 0.0), pid == 8 ? 40.0 : 26.0); c += smoothstep(0.35, 0.7, sp) * (0.16 + 0.1 * pr.x) * (pid == 8 ? 0.55 : 1.0) * vec3(1.0, 0.98, 0.94); }
  // ánh sáng theo map: tông ánh chính, ánh hắt từ mặt đất (dung nham/cát/tuyết/biển), viền màu tách khỏi nền
  c *= uKeyC;
  float down = smoothstep(0.2, -0.85, n.z);
  c += vC.rgb * uBounceC * down * (soft ? 0.6 : 1.0);
  float rimC = smoothstep(0.5, 0.92, 1.0 - max(dot(n, V), 0.0));
  c += rimC * uRimC * (0.55 + 0.45 * smoothstep(-0.2, 0.6, n.z));
  if (!soft && uSpec > 0.0) { vec3 H2 = normalize(uL + V); float spg = pow(max(dot(n, H2), 0.0), 22.0); c += spg * uSpec * (0.55 + 0.6 * pr.x) * (1.0 - pr.y) * uKeyC; }
  if (pid > 0) c *= 1.0 - pr.y * 0.18;
  // bóng loáng thêm cho vảy/giáp/sừng/kitin (boss)
  if (uGloss > 0.0 && !soft) { vec3 H3 = normalize(uL + V); float sg = pow(max(dot(n, H3), 0.0), 48.0); float hard = (pid == 1 || pid == 7 || pid == 11 || pid == 9 || pid == 0) ? 1.0 : 0.45; c += smoothstep(0.25, 0.9, sg) * uGloss * hard * (1.0 - pr.y) * vec3(1.0, 0.97, 0.92); }
  // viền ngược sáng màu riêng từng boss: tách hình khỏi nền
  if (uRim2.r + uRim2.g + uRim2.b > 0.0) { float rb = smoothstep(0.52, 0.95, 1.0 - max(dot(n, V), 0.0)); float away = 0.55 + 0.45 * (1.0 - max(dot(n, uL), 0.0)); c += rb * away * uRim2 * (0.6 + 0.4 * smoothstep(-0.3, 0.5, n.z)); }
  // tương phản & độ bão hoà (đậm nét hơn cho boss)
  if (uPunch > 0.0) { float lum = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(lum), c, 1.0 + uPunch * 0.6); c = (c - 0.32) * (1.0 + uPunch * 0.35) + 0.32; c = max(c, vec3(0.0)); }
  vec3 em = vE.rgb;
  if (pid == 6) em = vE.rgb * (0.12 + pr.z * 2.6);
  else if (pid == 8) em = vE.rgb * (0.4 + pr.z * 2.5);
  // phát sáng thở theo nhịp, gợn lan dọc thân
  if (uPulse > 0.0) em *= 1.0 + uPulse * (0.38 * sin(uTime * 2.4 - (vP.x + vP.y) * 1.3) + 0.12);
  c = c * uTint + uTintAdd + em;
  o = vec4(c * a, a);
}`;
function glInit() {
  try {
    const c = document.createElement('canvas');
    const g = c.getContext('webgl2', { premultipliedAlpha: true, antialias: true, alpha: true });
    if (!g) return;
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr));
    g.useProgram(pr);
    const U = {}; for (const n of ['uProj', 'uInf', 'uBias', 'uL', 'uAlpha', 'uMode', 'uTint', 'uTintAdd', 'uDpr', 'uKeyC', 'uBounceC', 'uRimC', 'uSpec', 'uRim2', 'uPunch', 'uPulse', 'uTime', 'uGloss']) U[n] = g.getUniformLocation(pr, n);
    const vao = g.createVertexArray(), vb = g.createBuffer(); g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, vb);
    const A = [['aP', 3, 0], ['aN', 3, 12], ['aO', 3, 24], ['aC', 4, 36], ['aE', 4, 52], ['aT', 3, 68], ['aM', 2, 80]];
    for (const [nm, sz, off] of A) { const l = g.getAttribLocation(pr, nm); if (l < 0) continue; g.enableVertexAttribArray(l); g.vertexAttribPointer(l, sz, g.FLOAT, false, FV * 4, off); }
    g.bindVertexArray(null);
    const L = v3.norm([-0.55, 0.35, 0.8]); g.uniform3f(U.uL, L[0], L[1], L[2]);
    Object.assign(GL, { c, g, pr, U, vao, vb, ok: true, cap: 0 });
  } catch (e) { console.warn('WebGL tắt, dùng bản vẽ 2D:', e); GL.ok = false; }
}
function glProj() {
  const S = cam.S, a = (2 * S) / VW;
  return new Float32Array([a, 0, 0, 0, 0, (-2 * S * K) / VH, -1 / 80, 0, 0, (2 * S) / VH, -K / 80, 0, -a * cam.x + (2 * cam.sx) / VW, (2 * S * K * cam.y) / VH - (2 * cam.sy) / VH, cam.y / 80, 1]);
}
// khung chữ nhật màn hình bao quanh hình (để chỉ xoá/vẽ đúng vùng cần)
function builderRect(B) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const S = cam.S;
  for (const buf of [B.out, B.plain, B.trans]) { const a = buf.a; for (let i = 0; i < buf.n; i++) { const k = i * FV, sx = (a[k] - cam.x) * S, sy = (a[k + 1] - cam.y) * S * K - a[k + 2] * S; if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy; } }
  const pad = 6;
  return [Math.floor(x0 + VW / 2 + cam.sx - pad), Math.floor(y0 + VH / 2 + cam.sy - pad), Math.ceil(x1 - x0 + 2 * pad), Math.ceil(y1 - y0 + 2 * pad)];
}
// ghép chiều sâu boss + thợ săn trong cùng một khung GL khi đứng sát nhau → che khuất đúng theo 3D, không đè hình
const GLM = { mode: null, pending: false, post: [] };
function glComposite() { const c = GL.c; ctx.save(); ctx.globalAlpha = 1; ctx.drawImage(c, 0, 0, c.width, c.height, 0, 0, VW, VH); ctx.restore(); GLM.pending = false; }
function glRender(B, opt = {}) {
  const g = GL.g, c = GL.c, U = GL.U;
  const nO = B.out.n, nP = B.plain.n, nT = B.trans.n, tot = nO + nP + nT; if (!tot) return;
  const w = Math.round(VW * DPR), h = Math.round(VH * DPR);
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const combo = GLM.mode;
  let [rx, ry, rw, rh] = combo ? [0, 0, VW, VH] : builderRect(B);
  rx = Math.max(0, rx); ry = Math.max(0, ry); rw = Math.min(VW - rx, rw); rh = Math.min(VH - ry, rh); if (rw <= 0 || rh <= 0) return;
  g.viewport(0, 0, w, h);
  g.enable(g.SCISSOR_TEST); g.scissor(Math.floor(rx * DPR), Math.floor(h - (ry + rh) * DPR), Math.ceil(rw * DPR), Math.ceil(rh * DPR));
  if (combo !== 'last') { g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); }
  g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.CULL_FACE);
  g.useProgram(GL.pr); g.bindVertexArray(GL.vao); g.bindBuffer(g.ARRAY_BUFFER, GL.vb);
  const bytes = tot * FV * 4;
  if (bytes > GL.cap) { GL.cap = Math.max(bytes, GL.cap * 2); g.bufferData(g.ARRAY_BUFFER, GL.cap, g.DYNAMIC_DRAW); }
  g.bufferSubData(g.ARRAY_BUFFER, 0, B.out.a, 0, nO * FV);
  if (nP) g.bufferSubData(g.ARRAY_BUFFER, nO * FV * 4, B.plain.a, 0, nP * FV);
  if (nT) g.bufferSubData(g.ARRAY_BUFFER, (nO + nP) * FV * 4, B.trans.a, 0, nT * FV);
  g.uniformMatrix4fv(U.uProj, false, glProj());
  const alpha = opt.alpha != null ? opt.alpha : 1;
  const tint = opt.tint || [1, 1, 1], tadd = opt.tintAdd || [0, 0, 0];
  g.uniform3f(U.uTint, tint[0], tint[1], tint[2]); g.uniform3f(U.uTintAdd, tadd[0], tadd[1], tadd[2]); g.uniform1f(U.uDpr, DPR);
  { const X = opt.flatLight ? GLX0 : GLX; g.uniform3f(U.uKeyC, X.key[0], X.key[1], X.key[2]); g.uniform3f(U.uBounceC, X.bounce[0], X.bounce[1], X.bounce[2]); g.uniform3f(U.uRimC, X.rim[0], X.rim[1], X.rim[2]); g.uniform1f(U.uSpec, X.spec); }
  { const r2 = opt.rim2 || [0, 0, 0]; g.uniform3f(U.uRim2, r2[0], r2[1], r2[2]); g.uniform1f(U.uPunch, opt.punch || 0); g.uniform1f(U.uPulse, opt.pulse || 0); g.uniform1f(U.uTime, (typeof W !== 'undefined' && W.time ? W.time : 0) / 60); g.uniform1f(U.uGloss, opt.gloss || 0); }
  g.disable(g.BLEND);
  if (alpha < 0.99) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); }
  // 4) bóng xuyên (x-ray): phần thợ săn bị thân boss che hiện thành viền sáng mờ để luôn thấy mình
  if (combo === 'last' && opt.xray) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); g.depthFunc(g.GREATER); g.uniform1f(U.uMode, 0); g.uniform1f(U.uAlpha, 0.55); g.uniform3f(U.uTint, 0.15, 0.2, 0.25); g.uniform3f(U.uTintAdd, 0.25, 0.55, 0.8); g.drawArrays(g.TRIANGLES, 0, nO + nP); g.depthFunc(g.LEQUAL); g.depthMask(true); g.uniform3f(U.uTint, tint[0], tint[1], tint[2]); g.uniform3f(U.uTintAdd, tadd[0], tadd[1], tadd[2]); if (alpha >= 0.99) g.disable(g.BLEND); }
  // 1) viền
  g.uniform1f(U.uMode, 1); g.uniform1f(U.uAlpha, alpha); g.uniform1f(U.uBias, opt.bias != null ? opt.bias : 0.0035); g.uniform1f(U.uInf, opt.inf != null ? opt.inf : Math.max(0.03, 2.0 / cam.S));
  if (nO) g.drawArrays(g.TRIANGLES, 0, nO);
  // 2) màu
  g.uniform1f(U.uMode, 0); g.uniform1f(U.uInf, 0); g.uniform1f(U.uBias, 0);
  g.drawArrays(g.TRIANGLES, 0, nO + nP);
  // 3) trong suốt
  if (nT) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); g.drawArrays(g.TRIANGLES, nO + nP, nT); g.depthMask(true); }
  g.disable(g.SCISSOR_TEST); g.bindVertexArray(null);
  if (combo === 'first') { GLM.pending = true; return [rx, ry, rw, rh]; }
  if (combo === 'last') { glComposite(); return [rx, ry, rw, rh]; }
  ctx.save(); ctx.globalAlpha = 1; ctx.drawImage(c, rx * DPR, ry * DPR, rw * DPR, rh * DPR, rx, ry, rw, rh); ctx.restore();
  return [rx, ry, rw, rh];
}

// ---------------- vẽ boss 3D trong danh sách sắp theo y ----------------
const GLX0 = { key: [1, 1, 1], bounce: [0, 0, 0], rim: [0.06, 0.06, 0.07], spec: 0.05 }, GLX = Object.assign({}, GLX0);
const MODELS = {}, OVERLAYS = {};
const BOSS_B = newBuilder();
GL.flat = store.get('apex_gfx2d', false);
function drawBossAny(b) { if (GL.ok && !GL.flat && MODELS[b.key]) drawBoss3D(b); else drawBoss(b); }
function drawBoss3D(b) {
  const d = b.def;
  if (b.dead && b.deadT > 90) return;
  if (b.offscreen) { if (OVERLAYS[b.key]) OVERLAYS[b.key](b); return; }
  const alpha = b.dead ? Math.max(0, 1 - b.deadT / 90) : 1;
  if (b.burrow) { if (d.drawBurrow) d.drawBurrow(b); return; }
  if (b.hidden) return;
  const mv = b.mem._px != null ? dist(b.mem._px, b.mem._py, b.x, b.y) : 0; b.mem._px = b.x; b.mem._py = b.y;
  b.mem.walk = (b.mem.walk || 0) + Math.min(0.5, mv * 1.6);
  b.mem.moving = mv > 0.005;
  // bước chân nặng: mỗi nhịp chân chạm đất tung bụi, rung nhẹ máy quay, tiếng thịch
  if (b.mem.moving && !b.air && (b.z || 0) < 0.1 && !b.dead) { const st = Math.floor((b.mem.walk * 2.2) / Math.PI); if (b.mem._step != null && st !== b.mem._step) { const legs = b.parts.filter((p) => p.leg && partActive(b, p)); const lp = legs.length ? legs[((st % legs.length) + legs.length) % legs.length] : null; const q = lp ? partPos(b, lp) : { x: b.x, y: b.y }; const big = d.apex ? 1 : 0.6; burst(q.x, q.y, d.dust || ['#5a6a3a', '#c8a070', '#e8f4fa', '#4a3a34', '#3a6a7a'][d.map || 0], Math.round(5 * big) + 2, 2.5, 0.1, 22); W.fx.push({ k: 'ring', x: q.x, y: q.y, r: (lp ? lp.r : 1) * 1.6, col: d.dust || ['#5a6a3a', '#c8a070', '#e8f4fa', '#4a3a34', '#3a6a7a'][d.map || 0], t: 0, life: 18, w: 2 }); if (dist(q.x, q.y, P.x, P.y) < 16) { shake(1.1 * big); if (SFX.thud && throttle('step', 120)) SFX.thud(0.3 * big); } } b.mem._step = st; }
  for (const p of b.parts) { if (!partActive(b, p) || p.vis === 'none' || p.noShadow) continue; const q = vPos(b, p); drawShadow(q.x, q.y, p.r * 1.05 * (1 - Math.min(0.4, Math.max(0, q.z - p.h - b.z) * 0.12)), b.z > 1 ? 0.2 : 0.3); }
  BOSS_B.reset(); LOFT_SEED = 1;
  const E = makeSculptor(BOSS_B, (id) => { const p = part(b, id); return p && p.flash ? 0.55 : 0; });
  E.b = b;
  ANIM_EYE = b.anim ? clamp(b.anim.x.eye, 0, 1.2) : 0;
  MODELS[b.key](b, E);
  ANIM_EYE = 0;
  glRender(BOSS_B, Object.assign({ alpha, bias: 0.003 }, bossLook(b)));
  const post = () => {
    if (typeof drawBossSmears === 'function') drawBossSmears(b);
    for (const p of b.parts) { if (!partActive(b, p) || !p.glow) continue; if (b.neon || p.alwaysGlow || (p.glowWhen && p.glowWhen(b))) { const q = vPos(b, p); glowAt(q.x, q.y, q.z, p.r * 1.5, p.glow, b.enraged ? 0.6 : 0.42); } }
    if (OVERLAYS[b.key]) OVERLAYS[b.key](b);
    drawBossStatus(b);
  };
  if (GLM.mode) GLM.post.push(post); else post();
}
function drawBossStatus(b) {
  if (b.enraged && b.t % 6 === 0) burst(b.x + rand(-2, 2), b.y + rand(-1, 1), b.def.enrageCol || '#ff4a3a', 1, 1, 2.5, 26);
  if (isDown(b) || b.state === 'stumble') {
    const hp = b.parts.find((p) => p.head && partActive(b, p)) || b.parts[0]; const q = vPos(b, hp);
    for (let i = 0; i < 3; i++) { const a = b.t * 0.12 + (i * TAU) / 3; const [x, y] = W2S(q.x + Math.cos(a) * 0.9, q.y + Math.sin(a) * 0.9, q.z + 1.4); text('★', x, y, { size: 18, color: '#ffe24a', align: 'center', stroke: '#3a2a00', sw: 3 }); }
  }
  if (b.exhaustT > 0 && b.t % 20 === 0) floatText(b.x, b.y, '…', '#9fd0ff', 18, 3);
}
