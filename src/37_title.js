// =====================================================================
//  MÀN HÌNH BẮT ĐẦU — tranh đêm nhiều lớp:
//  trời sao + dải ngân hà + cực quang, trăng lớn, rặng núi xa phủ tuyết,
//  bóng rồng đậu trên mỏm đá in lên mặt trăng (mắt rực), rừng thông, sương,
//  trại săn ở tiền cảnh: lều sáng đèn, lửa trại, thợ rèn và nữ thợ săn.
//  Các lớp tĩnh vẽ sẵn theo kích thước màn hình; lớp động vẽ mỗi khung.
// =====================================================================
let TS_PLAYERS = null;
const TS = { key: '', t: 0, embers: [], flies: [], stars: [], shoot: null, mx: 0, my: 0, pmx: 0, pmy: 0 };
window.addEventListener('mousemove', (e) => { TS.mx = e.clientX / Math.max(1, VW) - 0.5; TS.my = e.clientY / Math.max(1, VH) - 0.5; });
function tsCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w * DPR); c.height = Math.ceil(h * DPR); const g = c.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0); return [c, g]; }
// đa giác mượt qua trung điểm
function tsSmooth(g, pts, close = true) {
  const n = pts.length; g.beginPath();
  if (!close) { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.lineTo(pts[n - 1][0], pts[n - 1][1]); return; }
  g.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
  g.closePath();
}
// rặng núi lởm chởm theo nhiễu nhiều tầng
function tsRidge(R, w, y0, amp, rough, step = 6) {
  const pts = []; let ph = [R() * 10, R() * 10, R() * 10];
  for (let x = -40; x <= w + 40; x += step) { const u = x / w; const y = y0 - amp * (0.55 * Math.abs(Math.sin(u * 3.1 + ph[0])) + 0.3 * Math.abs(Math.sin(u * 7.3 + ph[1])) + 0.15 * Math.abs(Math.sin(u * 17 + ph[2]))) - (R() - 0.5) * rough; pts.push([x, y]); }
  return pts;
}
function tsFillRidge(g, pts, h, top, bot) {
  const gr = g.createLinearGradient(0, Math.min(...pts.map((p) => p[1])), 0, h); gr.addColorStop(0, top); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.beginPath(); g.moveTo(pts[0][0], h + 10); for (const p of pts) g.lineTo(p[0], p[1]); g.lineTo(pts[pts.length - 1][0], h + 10); g.closePath(); g.fill();
}
// ---------- bóng rồng đậu, quay mặt về trại (trái) ----------
const TS_DRAGON = { eye: [-0.6, -0.755], snout: [-0.74, -0.69], feet: 0.2 };
function tsTube(g, pts, r0, r1, P, s) {
  const L = [], Rr = [], n = pts.length;
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, r = r0 + (r1 - r0) * (i / (n - 1)); L.push(P(pts[i][0] - (dy / l) * r, pts[i][1] + (dx / l) * r)); Rr.push(P(pts[i][0] + (dy / l) * r, pts[i][1] - (dx / l) * r)); }
  tsSmooth(g, L.concat(Rr.reverse())); g.fill(); void s;
}
function tsBez(p0, p1, p2, p3, n = 14) { const o = []; for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; o.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); } return o; }
function tsDragonPath(g, s, ox, oy) {
  const P = (x, y) => [ox + x * s, oy + y * s];
  const ell = (cx, cy, rx, ry, rot) => { const pts = []; for (let k = 0; k < 20; k++) { const a = (k / 20) * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; pts.push(P(cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot))); } tsSmooth(g, pts); g.fill(); };
  const wing = (sh, el, wr, tips, back, bone) => {
    tsTube(g, [sh, el], bone, bone * 0.8, P, s); tsTube(g, [el, wr], bone * 0.8, bone * 0.5, P, s);
    g.beginPath(); const W0 = P(wr[0], wr[1]); g.moveTo(...P(sh[0], sh[1])); g.lineTo(...P(el[0], el[1])); g.lineTo(...W0);
    let prev = wr; for (let k = 0; k < tips.length; k++) { const tp = tips[k], T = P(tp[0], tp[1]); if (k === 0) g.lineTo(...T); else { const mx = (prev[0] + tp[0]) / 2, my = (prev[1] + tp[1]) / 2, c = P(mx + (wr[0] - mx) * 0.32, my + (wr[1] - my) * 0.32); g.quadraticCurveTo(c[0], c[1], T[0], T[1]); } prev = tp; }
    const mx = (prev[0] + back[0]) / 2, my = (prev[1] + back[1]) / 2, c = P(mx + (wr[0] - mx) * 0.3, my + (wr[1] - my) * 0.3); const B = P(back[0], back[1]); g.quadraticCurveTo(c[0], c[1], B[0], B[1]); g.closePath(); g.fill();
    for (const tp of tips) tsTube(g, [wr, tp], bone * 0.42, bone * 0.12, P, s);
  };
  // cánh xa (sau cổ)
  wing([-0.04, -0.3], [-0.16, -0.52], [-0.22, -0.82], [[-0.14, -1.0], [0.0, -0.98], [0.08, -0.84]], [0.02, -0.4], 0.03);
  // đuôi vắt xuống vách
  tsTube(g, tsBez([0.36, -0.06], [0.62, 0.02], [0.66, 0.32], [0.48, 0.42], 18), 0.075, 0.03, P, s);
  tsTube(g, tsBez([0.48, 0.42], [0.36, 0.5], [0.5, 0.62], [0.6, 0.6], 10), 0.03, 0.012, P, s);
  { const t2 = P(0.6, 0.6); g.beginPath(); g.moveTo(t2[0] - 0.02 * s, t2[1] - 0.03 * s); g.lineTo(t2[0] + 0.07 * s, t2[1] - 0.02 * s); g.lineTo(t2[0] + 0.01 * s, t2[1] + 0.05 * s); g.closePath(); g.fill(); }
  // chân sau + đùi
  ell(0.3, -0.04, 0.14, 0.11, 0.3); tsTube(g, [[0.32, 0.02], [0.27, 0.14], [0.2, 0.2]], 0.06, 0.035, P, s);
  for (const dx of [0.11, 0.16, 0.21]) tsTube(g, [[0.21, 0.19], [dx, 0.215]], 0.022, 0.008, P, s);
  // thân + ngực nhô
  ell(0.1, -0.1, 0.34, 0.19, -0.32); ell(-0.12, -0.22, 0.16, 0.16, 0);
  // chân trước bám mép đá
  tsTube(g, [[-0.12, -0.14], [-0.22, 0.0], [-0.19, 0.13], [-0.25, 0.19]], 0.07, 0.035, P, s);
  for (const dx of [-0.33, -0.29, -0.24]) tsTube(g, [[-0.25, 0.18], [dx, 0.215]], 0.022, 0.008, P, s);
  // cổ chữ S
  tsTube(g, tsBez([-0.14, -0.28], [-0.36, -0.36], [-0.28, -0.62], [-0.46, -0.72], 16), 0.13, 0.065, P, s);
  // đầu: sọ, mõm, hàm hé
  ell(-0.51, -0.745, 0.095, 0.068, -0.15);
  g.beginPath(); g.moveTo(...P(-0.52, -0.8)); g.quadraticCurveTo(...P(-0.66, -0.77), ...P(-0.755, -0.7)); g.lineTo(...P(-0.745, -0.675)); g.quadraticCurveTo(...P(-0.62, -0.69), ...P(-0.5, -0.69)); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(...P(-0.5, -0.69)); g.quadraticCurveTo(...P(-0.6, -0.665), ...P(-0.7, -0.645)); g.lineTo(...P(-0.69, -0.63)); g.quadraticCurveTo(...P(-0.58, -0.64), ...P(-0.47, -0.66)); g.closePath(); g.fill();
  // sừng quặp ngược + mào gai sau đầu
  tsTube(g, tsBez([-0.47, -0.79], [-0.4, -0.86], [-0.33, -0.9], [-0.26, -0.95], 10), 0.028, 0.004, P, s);
  tsTube(g, tsBez([-0.52, -0.8], [-0.5, -0.88], [-0.45, -0.94], [-0.42, -0.98], 8), 0.02, 0.003, P, s);
  for (let k = 0; k < 3; k++) { const b = P(-0.43 + k * 0.03, -0.72 + k * 0.03); g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(b[0] + 0.07 * s, b[1] - 0.03 * s); g.lineTo(b[0] + 0.015 * s, b[1] + 0.03 * s); g.closePath(); g.fill(); }
  // gai dọc cổ + lưng
  const sp = tsBez([-0.42, -0.74], [-0.24, -0.66], [-0.3, -0.38], [0.36, -0.2], 12);
  for (let k = 1; k < sp.length - 1; k++) { const a = sp[k], b = sp[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l, h = 0.05 * (1 - Math.abs(k / sp.length - 0.45)); const q = P(a[0] + nx * 0.04, a[1] + ny * 0.04); g.beginPath(); g.moveTo(...P(a[0], a[1])); g.lineTo(q[0] + nx * h * s + dx / l * 0.02 * s, q[1] + ny * h * s + dy / l * 0.02 * s); g.lineTo(...P(b[0], b[1])); g.closePath(); g.fill(); }
  // cánh gần, giương cao
  wing([0.02, -0.27], [0.24, -0.5], [0.1, -0.9], [[0.26, -1.04], [0.54, -0.9], [0.7, -0.62], [0.64, -0.32]], [0.36, -0.12], 0.04);
}
// ---------- dựng các lớp tĩnh ----------
function tsBuild() {
  const w = VW, h = VH, R = seeded(4242);
  // TRỜI
  const [sky, gs] = tsCanvas(w, h);
  let gr = gs.createLinearGradient(0, 0, 0, h * 0.7); gr.addColorStop(0, '#05081a'); gr.addColorStop(0.45, '#0e1636'); gr.addColorStop(0.8, '#253058'); gr.addColorStop(1, '#3b3f68');
  gs.fillStyle = gr; gs.fillRect(0, 0, w, h);
  // quầng chân trời ấm dịu phía trái (ánh làng xa)
  gr = gs.createRadialGradient(w * 0.15, h * 0.62, 0, w * 0.15, h * 0.62, w * 0.5); gr.addColorStop(0, 'rgba(160,90,120,0.28)'); gr.addColorStop(1, 'rgba(160,90,120,0)'); gs.fillStyle = gr; gs.fillRect(0, 0, w, h);
  // dải ngân hà chéo
  gs.save(); gs.translate(w * 0.5, h * 0.25); gs.rotate(-0.38);
  for (let i = 0; i < 26; i++) { const x = (R() - 0.5) * w * 1.3, y = (R() - 0.5) * h * 0.08, r = h * (0.05 + R() * 0.09); const g2 = gs.createRadialGradient(x, y, 0, x, y, r); g2.addColorStop(0, `rgba(${150 + R() * 60 | 0},${150 + R() * 50 | 0},255,0.07)`); g2.addColorStop(1, 'rgba(150,150,255,0)'); gs.fillStyle = g2; gs.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 900; i++) { const x = (R() - 0.5) * w * 1.3, y = (R() + R() + R() - 1.5) * h * 0.06; gs.fillStyle = `rgba(230,235,255,${0.15 + R() * 0.45})`; gs.fillRect(x, y, 0.8 + R() * 0.6, 0.8 + R() * 0.6); }
  gs.restore();
  // sao
  TS.stars = [];
  for (let i = 0; i < 320; i++) { const x = R() * w, y = Math.pow(R(), 1.4) * h * 0.66, s = R() < 0.06 ? 1.6 + R() * 1.2 : 0.6 + R() * 0.9, c = R() < 0.2 ? '200,220,255' : R() < 0.15 ? '255,225,190' : '245,245,255'; if (s > 1.5) TS.stars.push({ x, y, s, c, ph: R() * TAU, sp: 0.02 + R() * 0.04 }); else { gs.fillStyle = `rgba(${c},${0.35 + R() * 0.5})`; gs.fillRect(x, y, s, s); } }
  // trăng
  const mx = w * 0.79, my = h * 0.25, mr = Math.min(w, h) * 0.105; TS.moon = [mx, my, mr];
  gr = gs.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 4.2); gr.addColorStop(0, 'rgba(200,215,255,0.32)'); gr.addColorStop(0.35, 'rgba(150,170,240,0.1)'); gr.addColorStop(1, 'rgba(120,140,220,0)'); gs.fillStyle = gr; gs.fillRect(0, 0, w, h);
  gr = gs.createRadialGradient(mx - mr * 0.35, my - mr * 0.35, mr * 0.1, mx, my, mr); gr.addColorStop(0, '#fbf8ec'); gr.addColorStop(0.7, '#e6e4dc'); gr.addColorStop(1, '#c8ccd8'); gs.fillStyle = gr; gs.beginPath(); gs.arc(mx, my, mr, 0, TAU); gs.fill();
  gs.save(); gs.beginPath(); gs.arc(mx, my, mr, 0, TAU); gs.clip();
  for (const [dx, dy, rr, a] of [[-0.3, -0.2, 0.22, 0.1], [0.25, 0.1, 0.3, 0.08], [-0.05, 0.42, 0.18, 0.09], [0.42, -0.35, 0.12, 0.08], [-0.48, 0.25, 0.14, 0.07], [0.05, -0.05, 0.1, 0.06]]) { gs.fillStyle = `rgba(120,125,150,${a})`; gs.beginPath(); gs.arc(mx + dx * mr, my + dy * mr, rr * mr, 0, TAU); gs.fill(); }
  gr = gs.createLinearGradient(mx - mr, my - mr, mx + mr, my + mr); gr.addColorStop(0.55, 'rgba(60,70,110,0)'); gr.addColorStop(1, 'rgba(60,70,110,0.35)'); gs.fillStyle = gr; gs.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
  gs.restore();
  // ĐẤT LIỀN (lớp xa → gần), lề rộng để thị sai
  const PAD = 40, [land, gl] = tsCanvas(w + PAD * 2, h); gl.translate(PAD, 0);
  // núi xa phủ tuyết
  // dãy núi xa: đỉnh nhọn rõ, sườn sáng phía trăng, tuyết trên các đỉnh cao
  const peaks = []; for (let x = -60; x < w + 60;) { const hw = w * (0.05 + R() * 0.07); peaks.push([x + hw, h * (0.36 + R() * 0.14), hw]); x += hw * (1.1 + R() * 0.6); }
  const farY = (x) => { let y = h * 0.62; for (const [px2, py2, hw] of peaks) { const d = Math.abs(x - px2) / hw; if (d < 1.6) y = Math.min(y, py2 + (h * 0.62 - py2) * Math.pow(d / 1.6, 1.15) + Math.sin(x * 0.09) * 2); } return y; };
  const far = []; for (let x = -PAD; x <= w + PAD; x += 3) far.push([x, farY(x)]);
  tsFillRidge(gl, far, h, '#3c466e', '#232a4a');
  gl.save(); gl.beginPath(); gl.moveTo(far[0][0], h); for (const p of far) gl.lineTo(p[0], p[1]); gl.lineTo(far[far.length - 1][0], h); gl.closePath(); gl.clip();
  for (const [px2, py2, hw] of peaks) {
    // sườn phải (phía trăng) sáng hơn
    gl.fillStyle = 'rgba(150,165,220,0.16)'; gl.beginPath(); gl.moveTo(px2, py2); gl.lineTo(px2 + hw * 1.6, h * 0.62); gl.lineTo(px2 + hw * 0.1, h * 0.62); gl.closePath(); gl.fill();
    if (py2 < h * 0.46) { const sz = (h * 0.5 - py2) * 1.1; gl.fillStyle = 'rgba(226,234,255,0.8)'; gl.beginPath(); gl.moveTo(px2 - sz * 0.62, py2 + sz * 0.5); for (let k = 0; k <= 6; k++) { const u = -0.62 + k * 0.2, yy = py2 + sz * (0.5 - 0.5 * (1 - Math.abs(u) / 0.62)) + (k % 2 ? sz * 0.16 : 0); gl.lineTo(px2 + u * sz, yy + Math.abs(u) * sz * 0.35); } gl.lineTo(px2 + sz * 0.62, py2 + sz * 0.5); gl.lineTo(px2, py2 - 1); gl.closePath(); gl.fill(); }
  }
  gr = gl.createLinearGradient(0, h * 0.45, 0, h * 0.64); gr.addColorStop(0, 'rgba(120,135,190,0)'); gr.addColorStop(1, 'rgba(120,135,190,0.5)'); gl.fillStyle = gr; gl.fillRect(-PAD, h * 0.45, w + PAD * 2, h * 0.25);
  gl.restore();
  // núi giữa + mỏm đá rồng
  let mid = tsRidge(R, w, h * 0.68, h * 0.16, h * 0.015, 4);
  const cragX = w * 0.79, cragTop = h * 0.5;
  mid = mid.map(([x, y]) => { const d = Math.abs(x - cragX) / (w * 0.09); return [x, d < 1 ? Math.min(y, cragTop + (h * 0.68 - cragTop) * Math.pow(d, 1.6) + (Math.sin(x * 0.2) * 3)) : y]; });
  tsFillRidge(gl, mid, h, '#1e2546', '#121630');
  gl.save(); gl.strokeStyle = 'rgba(170,185,240,0.35)'; gl.lineWidth = 1.5; gl.beginPath(); let on = false; for (let i = 1; i < mid.length; i++) { const [x0, y0] = mid[i - 1], [x1, y1] = mid[i]; if (y1 < y0 + 0.5 && x1 > w * 0.55) { if (!on) { gl.moveTo(x0, y0); on = true; } gl.lineTo(x1, y1); } else on = false; } gl.stroke(); gl.restore();
  // sương giữa các lớp
  gr = gl.createLinearGradient(0, h * 0.6, 0, h * 0.74); gr.addColorStop(0, 'rgba(110,120,170,0)'); gr.addColorStop(0.6, 'rgba(110,120,170,0.3)'); gr.addColorStop(1, 'rgba(110,120,170,0)'); gl.fillStyle = gr; gl.fillRect(-PAD, h * 0.6, w + PAD * 2, h * 0.14);
  // rồng: tô viền sáng trăng rồi phủ thân tối lệch về phía tối
  const ds = h * 0.36, dx = cragX + w * 0.01, dy = cragTop - TS_DRAGON.feet * ds + h * 0.012; TS.dragon = { x: dx, y: dy, s: ds };
  // mỏm đá rồng đậu: cột đá lởm chởm, sườn phải ánh trăng
  { const fy = dy + (TS_DRAGON.feet + 0.012) * ds, x0 = dx - 0.36 * ds, x1 = dx + 0.34 * ds, by = h * 0.74, Rc = seeded(77);
    const L = [], Rr = []; for (let k = 0; k <= 10; k++) { const t2 = k / 10, y = fy + (by - fy) * t2, sp = Math.pow(t2, 1.6) * ds * 0.32; L.push([x0 - sp + (Rc() - 0.5) * ds * 0.05, y]); Rr.push([x1 + sp * 0.8 + (Rc() - 0.5) * ds * 0.05, y]); }
    L[0] = [x0, fy]; Rr[0] = [x1, fy];
    const poly2 = L.concat(Rr.reverse()); gr = gl.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, '#0c0f20'); gr.addColorStop(1, '#1c2244'); gl.fillStyle = gr; gl.beginPath(); gl.moveTo(poly2[0][0], poly2[0][1]); for (const q of poly2) gl.lineTo(q[0], q[1]); gl.closePath(); gl.fill();
    gl.strokeStyle = 'rgba(180,195,250,0.5)'; gl.lineWidth = 1.6; gl.beginPath(); const rr2 = L.length; const RR = poly2.slice(rr2); gl.moveTo(x0 + 4, fy); gl.lineTo(x1, fy); for (const q of RR.slice().reverse()) gl.lineTo(q[0], q[1]); gl.stroke();
    gl.strokeStyle = 'rgba(0,0,0,0.35)'; gl.lineWidth = 1.2; for (let k = 0; k < 5; k++) { const yy = fy + (by - fy) * (0.15 + k * 0.17); gl.beginPath(); gl.moveTo(x0 + ds * 0.1, yy); gl.lineTo(x0 + ds * (0.25 + Rc() * 0.3), yy + ds * 0.04); gl.stroke(); } }
  gl.fillStyle = 'rgba(190,205,255,0.85)'; tsDragonPath(gl, ds, dx + 1.6, dy - 1.6);
  gl.fillStyle = '#080a18'; tsDragonPath(gl, ds, dx - 0.6, dy + 0.8);
  // rừng thông gần
  const pine = (x, yb, ht, col) => { gl.fillStyle = col; gl.beginPath(); const tiers = 5; gl.moveTo(x, yb - ht); for (let k = 0; k <= tiers; k++) { const t = k / tiers, wv = ht * (0.08 + t * 0.26), yy = yb - ht + t * ht * 0.92; gl.lineTo(x + wv, yy + ht * 0.05); gl.lineTo(x + wv * 0.45, yy + ht * 0.04); } for (let k = tiers; k >= 0; k--) { const t = k / tiers, wv = ht * (0.08 + t * 0.26), yy = yb - ht + t * ht * 0.92; gl.lineTo(x - wv * 0.45, yy + ht * 0.04); gl.lineTo(x - wv, yy + ht * 0.05); } gl.closePath(); gl.fill(); gl.fillRect(x - ht * 0.02, yb - ht * 0.1, ht * 0.04, ht * 0.12); };
  for (let i = 0; i < 70; i++) { const x = -PAD + R() * (w + PAD * 2), ht = h * (0.07 + R() * 0.08); pine(x, h * (0.73 + R() * 0.03), ht, '#141a30'); }
  gr = gl.createLinearGradient(0, h * 0.68, 0, h * 0.8); gr.addColorStop(0, 'rgba(70,80,120,0)'); gr.addColorStop(1, 'rgba(70,80,120,0.35)'); gl.fillStyle = gr; gl.fillRect(-PAD, h * 0.68, w + PAD * 2, h * 0.12);
  for (let i = 0; i < 46; i++) { const x = -PAD + R() * (w + PAD * 2), ht = h * (0.1 + R() * 0.09); pine(x, h * (0.79 + R() * 0.03), ht, '#0b0f1c'); }
  // TIỀN CẢNH: đồi trại
  const [fore, gf] = tsCanvas(w + PAD * 2, h); gf.translate(PAD, 0);
  const hill = []; for (let x = -PAD; x <= w + PAD; x += 8) { const u = x / w; hill.push([x, h * (0.82 - 0.06 * Math.exp(-Math.pow((u - 0.6) / 0.28, 2)) + 0.012 * Math.sin(u * 23))]); }
  gr = gf.createLinearGradient(0, h * 0.74, 0, h); gr.addColorStop(0, '#1a2416'); gr.addColorStop(1, '#070a07'); gf.fillStyle = gr;
  gf.beginPath(); gf.moveTo(-PAD, h); for (const p of hill) gf.lineTo(p[0], p[1]); gf.lineTo(w + PAD, h); gf.closePath(); gf.fill();
  // cỏ viền đồi
  gf.strokeStyle = '#1e2a18'; gf.lineWidth = 1.4; gf.lineCap = 'round';
  for (const [x, y] of hill) for (let k = 0; k < 3; k++) { const xx = x + R() * 8, hh = 4 + R() * 9; gf.beginPath(); gf.moveTo(xx, y + 2); gf.quadraticCurveTo(xx + (R() - 0.5) * 4, y - hh * 0.5, xx + (R() - 0.5) * 6, y - hh); gf.stroke(); }
  // đá + khúc gỗ
  for (let i = 0; i < 9; i++) { const x = w * (0.2 + R() * 0.75), y = h * (0.84 + R() * 0.1), r = h * (0.012 + R() * 0.02); gf.fillStyle = '#20241e'; gf.beginPath(); gf.ellipse(x, y, r * 1.4, r, 0, Math.PI, 0); gf.fill(); gf.fillStyle = 'rgba(160,170,200,0.12)'; gf.beginPath(); gf.ellipse(x + r * 0.2, y - r * 0.6, r * 0.8, r * 0.3, 0, 0, TAU); gf.fill(); }
  TS.hill = hill;
  // lớp cỏ sát mép dưới (rất gần, tối)
  const [near, gn] = tsCanvas(w + PAD * 2, h); gn.translate(PAD, 0);
  gn.fillStyle = '#05070a';
  for (let x = -PAD; x < w + PAD; x += 5) { const hh = h * (0.03 + R() * 0.07) * (0.5 + 0.5 * Math.abs(Math.sin(x * 0.004))); gn.beginPath(); gn.moveTo(x - 3, h); gn.quadraticCurveTo(x + (R() - 0.5) * 10, h - hh * 0.6, x + (R() - 0.5) * 18, h - hh); gn.quadraticCurveTo(x + 2, h - hh * 0.5, x + 4, h); gn.fill(); }
  Object.assign(TS, { sky, land, fore, near, PAD });
  // đom đóm
  TS.flies = []; for (let i = 0; i < 34; i++) TS.flies.push({ x: R() * w, y: h * (0.55 + R() * 0.4), ph: R() * TAU, sp: 0.3 + R() * 0.5 });
}
// ---------- nhân vật xem trước ----------
function tsChar(p, x, y, S, face, t) {
  const S0 = cam.S, cx0 = cam.x, cy0 = cam.y, sx0 = cam.sx, sy0 = cam.sy;
  cam.S = S; cam.x = (VW / 2 - x) / cam.S; cam.y = (VH / 2 - y) / (cam.S * K); cam.sx = 0; cam.sy = 0;
  p.x = 0; p.y = 0; p.face = face; p.state = 'free'; p.charge = 0;
  try { drawHunter(p, { preview: true, t }); } catch (e) { }
  cam.S = S0; cam.x = cx0; cam.y = cy0; cam.sx = sx0; cam.sy = sy0;
}
function tsFire(x, y, s, t) {
  // lửa nhiều lớp + than
  ctx.save();
  ctx.fillStyle = '#2a1a10'; for (const a of [-0.5, 0.5, 0]) { ctx.save(); ctx.translate(x, y); ctx.rotate(a * 0.6); ctx.fillRect(-s * 0.9, -s * 0.07, s * 1.8, s * 0.16); ctx.restore(); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; ctx.fillStyle = i % 2 ? '#3a3632' : '#2a2724'; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * s * 0.95, y + Math.sin(a) * s * 0.32, s * 0.2, s * 0.13, 0, 0, TAU); ctx.fill(); }
  ctx.globalCompositeOperation = 'lighter';
  const fl = (cx, w, h, col, ph) => { const k = 0.85 + 0.15 * Math.sin(t * 0.31 + ph) * Math.sin(t * 0.17 + ph * 2); const hh = h * k, sw = Math.sin(t * 0.12 + ph) * w * 0.3; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx - w, y); ctx.bezierCurveTo(cx - w * 1.1, y - hh * 0.45, cx - w * 0.2 + sw, y - hh * 0.6, cx + sw * 1.4, y - hh); ctx.bezierCurveTo(cx + w * 0.3 + sw, y - hh * 0.55, cx + w * 1.1, y - hh * 0.4, cx + w, y); ctx.closePath(); ctx.fill(); };
  fl(x - s * 0.25, s * 0.32, s * 1.5, 'rgba(255,80,20,0.75)', 0); fl(x + s * 0.28, s * 0.3, s * 1.35, 'rgba(255,90,20,0.7)', 2); fl(x, s * 0.42, s * 2.0, 'rgba(255,130,30,0.8)', 4);
  fl(x - s * 0.05, s * 0.26, s * 1.35, 'rgba(255,200,80,0.85)', 1); fl(x + s * 0.06, s * 0.14, s * 0.85, 'rgba(255,250,200,0.9)', 3);
  ctx.restore();
}
drawCampScene = function () {
  TS.t++; const t = TS.t, w = VW, h = VH;
  const key = `${w}x${h}@${DPR}`; if (TS.key !== key) { TS.key = key; try { tsBuild(); } catch (e) { console.error(e); } }
  TS.pmx += (TS.mx - TS.pmx) * 0.04; TS.pmy += (TS.my - TS.pmy) * 0.04;
  const px = (d) => -TS.pmx * d, py = (d) => -TS.pmy * d * 0.4;
  // trời
  ctx.drawImage(TS.sky, 0, 0, w, h);
  for (const s of TS.stars) { const a = 0.45 + 0.55 * Math.abs(Math.sin(t * s.sp + s.ph)); ctx.fillStyle = `rgba(${s.c},${a})`; ctx.fillRect(s.x, s.y, s.s, s.s); if (s.s > 2) { ctx.fillStyle = `rgba(${s.c},${a * 0.35})`; ctx.fillRect(s.x - s.s, s.y + s.s * 0.35, s.s * 3, s.s * 0.3); ctx.fillRect(s.x + s.s * 0.35, s.y - s.s, s.s * 0.3, s.s * 3); } }
  // cực quang
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let b = 0; b < 3; b++) { const base = h * (0.16 + b * 0.05), col = ['80,255,190', '90,200,255', '170,120,255'][b];
    for (let x = 0; x < w * 0.62; x += 6) { const u = x / (w * 0.62), yy = base + Math.sin(u * 5 + t * 0.006 + b * 1.7) * h * 0.04 + Math.sin(u * 11 - t * 0.01) * h * 0.012, hh = h * (0.12 + 0.05 * Math.sin(u * 7 + t * 0.012 + b)); const a = 0.075 * Math.sin(u * Math.PI) * (0.6 + 0.4 * Math.sin(u * 13 + t * 0.02 + b)); if (a <= 0) continue; const g2 = ctx.createLinearGradient(0, yy - hh, 0, yy); g2.addColorStop(0, `rgba(${col},0)`); g2.addColorStop(1, `rgba(${col},${a})`); ctx.fillStyle = g2; ctx.fillRect(x, yy - hh, 6, hh); } }
  ctx.restore();
  // sao băng
  if (!TS.shoot && Math.random() < 0.004) TS.shoot = { x: w * (0.2 + Math.random() * 0.5), y: h * (0.05 + Math.random() * 0.2), t: 0 };
  if (TS.shoot) { const s = TS.shoot; s.t++; const L = 90, k = s.t / 40, x = s.x + s.t * 9, y = s.y + s.t * 3.5; const g2 = ctx.createLinearGradient(x - L, y - L * 0.39, x, y); g2.addColorStop(0, 'rgba(255,255,255,0)'); g2.addColorStop(1, `rgba(255,255,255,${0.9 * (1 - k)})`); ctx.strokeStyle = g2; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - L, y - L * 0.39); ctx.lineTo(x, y); ctx.stroke(); if (s.t > 40) TS.shoot = null; }
  // mây mỏng trôi qua trăng
  const [mx, my, mr] = TS.moon;
  ctx.save(); for (let i = 0; i < 4; i++) { const cx = ((t * (0.08 + i * 0.03) + i * 360) % (w + 600)) - 300, cy = my + (i - 1.5) * mr * 0.55, rw = mr * (2.2 + i * 0.4); const g2 = ctx.createRadialGradient(cx, cy, 0, cx, cy, rw); g2.addColorStop(0, 'rgba(150,160,210,0.16)'); g2.addColorStop(1, 'rgba(150,160,210,0)'); ctx.fillStyle = g2; ctx.beginPath(); ctx.ellipse(cx, cy, rw, rw * 0.16, 0, 0, TAU); ctx.fill(); } ctx.restore();
  // đất liền + rồng
  ctx.drawImage(TS.land, -TS.PAD + px(10), py(10), w + TS.PAD * 2, h);
  // mắt rồng rực + hơi lửa từ mũi
  const D = TS.dragon, ex = D.x + px(10) + TS_DRAGON.eye[0] * D.s, ey = D.y + py(10) + TS_DRAGON.eye[1] * D.s, pulse = 0.65 + 0.35 * Math.sin(t * 0.05);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  let g3 = ctx.createRadialGradient(ex, ey, 0, ex, ey, D.s * 0.06); g3.addColorStop(0, `rgba(255,170,60,${0.9 * pulse})`); g3.addColorStop(1, 'rgba(255,90,20,0)'); ctx.fillStyle = g3; ctx.fillRect(ex - D.s * 0.06, ey - D.s * 0.06, D.s * 0.12, D.s * 0.12);
  ctx.fillStyle = `rgba(255,240,180,${pulse})`; ctx.beginPath(); ctx.ellipse(ex, ey, D.s * 0.012, D.s * 0.006, -0.3, 0, TAU); ctx.fill();
  const bt = t % 520; if (bt < 90) { const k = bt / 90, nx = D.x + px(10) + TS_DRAGON.snout[0] * D.s, ny = D.y + py(10) + TS_DRAGON.snout[1] * D.s; for (let i = 0; i < 6; i++) { const q = (k + i / 6) % 1, r = D.s * (0.01 + q * 0.05); ctx.fillStyle = `rgba(255,${120 + 80 * (1 - q) | 0},40,${0.35 * (1 - q) * Math.sin(k * Math.PI)})`; ctx.beginPath(); ctx.arc(nx - q * D.s * 0.18, ny - q * D.s * 0.05 + Math.sin(q * 9 + i) * D.s * 0.01, r, 0, TAU); ctx.fill(); } }
  ctx.restore();
  // tiền cảnh
  ctx.drawImage(TS.fore, -TS.PAD + px(18), py(18), w + TS.PAD * 2, h);
  const ox = px(18), oy = py(18), fx = w * 0.62 + ox, fy = h * 0.86 + oy;
  // quầng lửa lên đồi
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const fl = 0.9 + 0.1 * Math.sin(t * 0.21) * Math.sin(t * 0.13);
  g3 = ctx.createRadialGradient(fx, fy - h * 0.03, 0, fx, fy - h * 0.03, h * 0.42 * fl); g3.addColorStop(0, 'rgba(255,140,50,0.38)'); g3.addColorStop(0.4, 'rgba(255,100,40,0.12)'); g3.addColorStop(1, 'rgba(255,90,30,0)'); ctx.fillStyle = g3; ctx.fillRect(fx - h * 0.5, fy - h * 0.5, h, h * 0.7); ctx.restore();
  // lều sáng đèn
  const tx = w * 0.47 + ox, ty = h * 0.835 + oy, tw = h * 0.13, th = h * 0.15;
  ctx.fillStyle = '#3a2a1c'; ctx.beginPath(); ctx.moveTo(tx - tw, ty); ctx.lineTo(tx - tw * 0.05, ty - th); ctx.lineTo(tx + tw * 0.25, ty - th * 0.96); ctx.lineTo(tx + tw * 1.15, ty - th * 0.02); ctx.closePath(); ctx.fill();
  g3 = ctx.createLinearGradient(tx - tw, 0, tx + tw, 0); g3.addColorStop(0, '#4a3624'); g3.addColorStop(1, '#a8703a'); ctx.fillStyle = g3; ctx.beginPath(); ctx.moveTo(tx - tw * 0.05, ty - th); ctx.lineTo(tx + tw * 0.25, ty - th * 0.96); ctx.lineTo(tx + tw * 1.15, ty - th * 0.02); ctx.lineTo(tx + tw * 0.4, ty + th * 0.02); ctx.closePath(); ctx.fill();
  ctx.fillStyle = `rgba(255,${170 + 30 * fl | 0},90,0.9)`; ctx.beginPath(); ctx.moveTo(tx + tw * 0.12, ty - th * 0.62); ctx.lineTo(tx + tw * 0.36, ty + th * 0.01); ctx.lineTo(tx - tw * 0.18, ty); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(30,20,12,0.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(tx - tw * 0.05, ty - th); ctx.lineTo(tx - tw * 1.35, ty + th * 0.05); ctx.moveTo(tx + tw * 0.25, ty - th * 0.96); ctx.lineTo(tx + tw * 1.55, ty + th * 0.04); ctx.stroke();
  // cờ đuôi nheo năm hệ trên sào
  const bx = w * 0.405 + ox, by = h * 0.85 + oy; ctx.fillStyle = '#20160e'; ctx.fillRect(bx - 1.5, by - h * 0.26, 3, h * 0.26);
  ['#6fc04a', '#c8a060', '#9fe0ff', '#ff7a3a', '#5ac8ff'].forEach((c, i) => { const yy = by - h * 0.25 + i * h * 0.028, L = h * 0.075 * (1 - i * 0.08), sw = Math.sin(t * 0.06 + i * 0.7) * h * 0.006; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(bx + 1, yy); ctx.quadraticCurveTo(bx + L * 0.5, yy + sw - 2, bx + L, yy + h * 0.008 + sw); ctx.lineTo(bx + 1, yy + h * 0.02); ctx.closePath(); ctx.fill(); });
  // nhân vật: thợ rèn bên lửa, nữ thợ săn ngoảnh về phía rồng
  if (!TS_PLAYERS) { try { const st = buildStats(SAVE, [], null); const smith = makePlayer(smithStats()); smith.look = 'smith'; TS_PLAYERS = { hero: makePlayer(st), smith, key: '' }; } catch (e) { TS_PLAYERS = null; } }
  if (TS_PLAYERS) {
    const k2 = JSON.stringify(SAVE.equip); if (TS_PLAYERS.key !== k2) { TS_PLAYERS.hero = makePlayer(buildStats(SAVE, [], null)); TS_PLAYERS.key = k2; }
    const pu = Math.max(2, Math.round(h * 0.0052)), Sp = pu / 0.064;
    tsChar(TS_PLAYERS.smith, w * 0.545 + ox, h * 0.88 + oy, Sp * 0.92, 0.2, t);
    tsChar(TS_PLAYERS.hero, w * 0.7 + ox, h * 0.895 + oy, Sp, 0.35 * Math.sin(t * 0.004) - 0.2, t);
  }
  tsFire(fx, fy, h * 0.03, t);
  if (t % 2 === 0) TS.embers.push({ x: fx + rand(-8, 8), y: fy - h * 0.03, vx: rand(-0.3, 0.3), vy: rand(-1.8, -0.9), life: rand(70, 140), t: 0 });
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const e of TS.embers) { e.t++; e.x += e.vx + Math.sin(e.t * 0.05 + e.life) * 0.35; e.y += e.vy; const a = 1 - e.t / e.life; ctx.fillStyle = `rgba(255,${150 + 80 * a | 0},60,${a})`; ctx.fillRect(e.x, e.y, 2, 2); }
  TS.embers = TS.embers.filter((e) => e.t < e.life);
  // đom đóm
  for (const f of TS.flies) { f.ph += 0.01 * f.sp; const x = f.x + Math.sin(f.ph * 3) * 24 + px(14), y = f.y + Math.sin(f.ph * 2.3) * 14, a = 0.4 + 0.6 * Math.max(0, Math.sin(f.ph * 7 + f.x)); const g4 = ctx.createRadialGradient(x, y, 0, x, y, 7); g4.addColorStop(0, `rgba(200,255,140,${0.55 * a})`); g4.addColorStop(1, 'rgba(200,255,140,0)'); ctx.fillStyle = g4; ctx.fillRect(x - 7, y - 7, 14, 14); ctx.fillStyle = `rgba(240,255,200,${a})`; ctx.fillRect(x - 1, y - 1, 2, 2); }
  ctx.restore();
  // cỏ sát ống kính
  ctx.drawImage(TS.near, -TS.PAD + px(30), py(30), w + TS.PAD * 2, h);
  // khung tối viền + vệt tối bên trái cho chữ
  let v = ctx.createRadialGradient(w * 0.55, h * 0.5, Math.min(w, h) * 0.35, w * 0.55, h * 0.5, Math.max(w, h) * 0.78); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,6,0.62)'); ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
  v = ctx.createLinearGradient(0, 0, w * 0.55, 0); v.addColorStop(0, 'rgba(3,5,14,0.72)'); v.addColorStop(0.7, 'rgba(3,5,14,0.25)'); v.addColorStop(1, 'rgba(3,5,14,0)'); ctx.fillStyle = v; ctx.fillRect(0, 0, w * 0.55, h);
};
// ---------- chữ + nút ----------
showTitle = function () {
  SCENE = 'title'; RUN = null; PAUSED = false; HUBW.panel = null;
  showUI(`<div class="tscr2">
    <div class="tbox2">
      <div class="tlogo2"><span class="a">APEX</span><span class="h">HUNT</span></div>
      <div class="tsub2"><i></i>TRẠI SĂN<i></i></div>
      <p class="ttag2">Săn quái vật khổng lồ qua năm vùng đất. Mỗi chuyến 20 màn, Mini-Boss ở màn 10, Đại Boss ở màn 20. Rèn vũ khí từ chiến lợi phẩm và quay lại mạnh hơn.</p>
      <div class="tmenu">
        <button class="pri tgo" onclick="titleStart()">▶ BẮT ĐẦU</button>
        <button onclick="soundToggle();showTitle()">${SFX.on ? 'Âm thanh: Bật' : 'Âm thanh: Tắt'}</button>
        <button onclick="GL.flat=!GL.flat;store.set('apex_gfx2d',GL.flat);showTitle()">Đồ họa: ${GL.flat ? '2D (nhẹ)' : '3D'}</button>
      </div>
      <div class="thint2">Nhấn <span class="kbd">Enter</span> để vào trại</div>
    </div></div>`, false, 'title');
  musicUpdate(true);
};
(function () {
  const css = `
#ui:has(.tscr2){background:none;align-items:stretch;justify-content:flex-start}
.tscr2{position:fixed;inset:0;display:flex;align-items:center;padding-left:clamp(24px,7vw,120px)}
.tbox2{max-width:min(500px,44vw);animation:tin .9s ease-out both}
@keyframes tin{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.tlogo2{font-family:var(--pxf),"Courier New",monospace;line-height:.8;display:flex;flex-direction:column;letter-spacing:6px;user-select:none}
.tlogo2 span{font-size:clamp(78px,11vw,156px);display:block;background-clip:text;-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 5px 0 #1a0e04) drop-shadow(0 0 18px rgba(255,170,60,.25))}
.tlogo2 .a{background-image:linear-gradient(180deg,#fff3c4 0%,#ffd36a 38%,#e08a2a 62%,#9a4a12 100%);-webkit-text-stroke:2px #3a1e06}
.tlogo2 .h{background-image:linear-gradient(180deg,#ffffff 0%,#dfe6f4 45%,#8ea0c4 100%);-webkit-text-stroke:2px #141a2a;margin-left:.35em}
.tlogo2 .a{position:relative}
.tsub2{display:flex;align-items:center;gap:14px;font-family:var(--pxf),monospace;font-size:28px;letter-spacing:.5em;color:#ffd98a;margin:14px 0 14px;text-shadow:0 3px 0 #1a0e04}
.tsub2 i{flex:0 0 44px;height:4px;background:linear-gradient(90deg,transparent,#c8902e);box-shadow:0 2px 0 #1a0e04}.tsub2 i:last-child{background:linear-gradient(90deg,#c8902e,transparent)}
.ttag2{color:#d6cfe6;font-size:15px;line-height:1.6;margin:0 0 24px;max-width:440px;text-shadow:0 2px 6px #000}
.tmenu{display:flex;flex-direction:column;gap:10px;align-items:flex-start}
.tmenu button{min-width:260px;justify-content:flex-start;text-align:left}
.tmenu .tgo{font-size:32px!important;min-width:300px;padding:6px 26px!important;animation:tglow 2.4s ease-in-out infinite}
@keyframes tglow{50%{filter:brightness(1.18) drop-shadow(0 0 14px rgba(255,190,90,.55))}}
.thint2{margin-top:18px;color:#a8a0c0;font-family:var(--pxf),monospace;font-size:20px;letter-spacing:1px}
@media (max-width:820px){.tbox2{max-width:92vw}.tmenu button{min-width:200px}}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();
