// =====================================================================
//  VẬT PHẨM: icon nguyên liệu vẽ tay theo hình dạng + màu hệ + khung độ hiếm,
//  vật phẩm rơi có cột sáng, icon vũ khí dựng từ mô hình 3D, bình thuốc,
//  rương, món ăn và huy hiệu cho thẻ talent / bùa lợi.
// =====================================================================
const RAR = [null,
  { name: 'Thường', col: '#a8aeb4' }, { name: 'Tốt', col: '#62c46e' }, { name: 'Hiếm', col: '#4aa2ff' },
  { name: 'Sử Thi', col: '#b878ff' }, { name: 'Huyền Thoại', col: '#ffb43a' }];
const ITEM_PAL = [
  { b: '#4f8a34', l: '#b6e07a', d: '#1c3610', g: '#c8ff8a' },
  { b: '#a8783a', l: '#f0cc7a', d: '#3e2810', g: '#ffd27a' },
  { b: '#7ab8dc', l: '#eefaff', d: '#244a66', g: '#bff4ff' },
  { b: '#4a2a22', l: '#9a5a40', d: '#140806', g: '#ff8a2e' },
  { b: '#1e6a78', l: '#7af0e0', d: '#08242c', g: '#7affe0' },
];
const ITEM_PAL_OVR = {
  'Lông Tuyết': { b: '#dfe8f0', l: '#ffffff', d: '#6a7c94', g: '#dff6ff' },
  'Vảy Đen Tuyền': { b: '#1c242e', l: '#6a8a9a', d: '#05080c', g: '#7affe0' },
  'Vây Tản Nhiệt Rực Cam': { b: '#d8601e', l: '#ffc060', d: '#5a1a08', g: '#ffb040' },
  'Sừng Khoan Huyền Thiết': { b: '#4a4a52', l: '#b8bac4', d: '#16161a', g: '#ffd27a' },
  'Giáp Đá Đen Nứt': { b: '#2e2c2a', l: '#6a6660', d: '#0c0b0a', g: '#ffb040' },
  'Cơ Quan Lôi Điện': { b: '#1e5a78', l: '#8ae8ff', d: '#08202c', g: '#ffe24a' },
  'Vuốt Sắt Nung': { b: '#3a3030', l: '#8a7a72', d: '#100c0a', g: '#ff8a2e' },
  'Sừng Hoa Lân Tinh': { b: '#7a9a5a', l: '#e8f0c0', d: '#2a3a18', g: '#ff9ae0' },
  'Rêu Lưng Hầu': { b: '#4f8a34', l: '#b6e07a', d: '#1c3610', g: '#c8ff8a' },
  'Da Bụng Cát Nung': { b: '#c08a50', l: '#f0d0a0', d: '#4a2a12', g: '#ffd27a' },
};
const SHAPE_KEYS = [['Ngọc', 'gem'], ['Tinh Thể', 'crystal'], ['Cơ Quan', 'organ'], ['Đèn', 'lure'], ['Xúc Tu', 'tentacle'], ['Vây', 'fin'], ['Màng', 'membrane'], ['Mào', 'crest'], ['Sừng', 'horn'], ['Chùy', 'club'], ['Kiếm', 'blade'], ['Vuốt', 'claw'], ['Càng', 'claw'], ['Hàm', 'jaw'], ['Giáp', 'plate'], ['Mai', 'shell'], ['Vảy', 'scale'], ['Da', 'hide'], ['Lông', 'fur'], ['Rêu', 'moss'], ['Đá', 'rock']];
// ---------- tra cứu: map, độ hiếm, nguồn rơi ----------
const MAT_INFO = {};
(function buildMatInfo() {
  const put = (n, map, r, src) => { if (!n || MAT_INFO[n]) return; MAT_INFO[n] = { map, r, src }; };
  MAPS.forEach((m, i) => {
    put(m.common, i, 1, `Quái thường ở ${m.name}`);
    put(BOSS_COMMON[i], i, 2, `Đại Boss ${BOSSDEF[m.apex].name}`);
    put(MINI_MATS[i], i, 3, `Mini-Boss ${BOSSDEF[m.mini].name}`);
    for (const key of [m.apex, m.mini]) for (const p of BOSSDEF[key].parts) if (p.mat) put(p.mat, i, 4, `Phá ${p.name.toLowerCase()} của ${BOSSDEF[key].name}`);
    for (const n of RECIPE_MATS[i]) put(n, i, 4, `Bộ phận Đại Boss ${BOSSDEF[m.apex].name}`);
    put(GEMS[i], i, 5, `Hiếm, rơi từ Đại Boss ${BOSSDEF[m.apex].name}`);
  });
})();
function matInfo(n) { return MAT_INFO[n] || { map: 0, r: 1, src: '' }; }
function matShape(n) { for (const [k, s] of SHAPE_KEYS) if (n.startsWith(k) || (k !== 'Đá' && k !== 'Da' && n.includes(' ' + k))) return s; return 'rock'; }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

// ---------- vẽ vật phẩm (canvas 96×96, tâm 48,50) ----------
function iGrad(g, x0, y0, x1, y1, P, mid = 0.45) { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, P.l); gr.addColorStop(mid, P.b); gr.addColorStop(1, P.d); return gr; }
function iFill(g, fill, P, lw = 2.6) { g.fillStyle = fill; g.fill(); g.strokeStyle = darkHex(P.d, 0.55); g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); }
function iGloss(g, x, y, rx, ry, rot = -0.5, a = 0.55) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); }
function iSpark(g, x, y, s, col = '#ffffff') { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = col; g.beginPath(); g.moveTo(x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s); g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s); g.fill(); g.restore(); }
function iGlow(g, x, y, r, col, a = 0.6) { g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
const ISH = {
  scale(g, P, R) {
    const sc = (cx, cy, w, h, k) => { g.beginPath(); g.moveTo(cx, cy + h); g.bezierCurveTo(cx - w * 1.15, cy + h * 0.25, cx - w * 1.05, cy - h * 0.95, cx, cy - h); g.bezierCurveTo(cx + w * 1.05, cy - h * 0.95, cx + w * 1.15, cy + h * 0.25, cx, cy + h); g.closePath(); iFill(g, iGrad(g, cx - w, cy - h, cx + w, cy + h, P), P); g.save(); g.clip(); g.strokeStyle = rgba(P.l, 0.55); g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy - h * 0.8); g.quadraticCurveTo(cx + w * 0.1, cy, cx, cy + h * 0.85); g.stroke(); for (let i = 1; i < 4; i++) { g.strokeStyle = rgba(P.d, 0.35); g.beginPath(); g.arc(cx, cy - h * 1.3, h * (0.9 + i * 0.35), 0.3 * Math.PI, 0.7 * Math.PI); g.stroke(); } g.restore(); iGloss(g, cx - w * 0.4, cy - h * 0.45, w * 0.28, h * 0.16, -0.7, 0.5 * k); };
    sc(32, 38, 15, 20, 0.6); sc(64, 38, 15, 20, 0.6); sc(48, 54, 21, 28, 1);
    iSpark(g, 40, 34, 7);
  },
  shell(g, P) {
    g.beginPath(); g.moveTo(14, 66); g.bezierCurveTo(14, 26, 82, 26, 82, 66); g.quadraticCurveTo(48, 78, 14, 66); g.closePath(); iFill(g, iGrad(g, 20, 26, 76, 76, P), P, 3);
    g.save(); g.clip(); g.strokeStyle = rgba(P.d, 0.6); g.lineWidth = 3; for (const k of [0.33, 0.55, 0.77]) { g.beginPath(); g.moveTo(14 + 68 * k - 10, 72); g.quadraticCurveTo(14 + 68 * k, 30, 48 + (k - 0.55) * 10, 30); g.stroke(); }
    g.strokeStyle = rgba(P.l, 0.5); g.lineWidth = 2; g.beginPath(); g.moveTo(18, 58); g.bezierCurveTo(22, 34, 74, 34, 78, 58); g.stroke(); g.restore();
    iGloss(g, 34, 40, 12, 5, -0.4); iSpark(g, 30, 38, 6);
  },
  fur(g, P, R) {
    g.save(); g.lineCap = 'round';
    for (let i = 0; i < 22; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.4, L = 26 + R() * 16, x0 = 48 + (R() - 0.5) * 18, y0 = 72; const x1 = x0 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L; g.strokeStyle = darkHex(P.d, 0.3); g.lineWidth = 7; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + Math.cos(a + 0.6) * L * 0.5, y0 + Math.sin(a + 0.6) * L * 0.5, x1, y1); g.stroke(); }
    for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.2, L = 22 + R() * 16, x0 = 48 + (R() - 0.5) * 16, y0 = 72; const x1 = x0 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L; g.strokeStyle = i % 3 ? P.b : P.l; g.lineWidth = 3.5 + R() * 2; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + Math.cos(a + 0.5) * L * 0.5, y0 + Math.sin(a + 0.5) * L * 0.5, x1, y1); g.stroke(); }
    g.fillStyle = P.d; g.beginPath(); g.ellipse(48, 74, 16, 6, 0, 0, TAU); g.fill(); g.restore();
    iGloss(g, 40, 36, 9, 4, -0.5, 0.45); iSpark(g, 58, 30, 6);
  },
  rock(g, P, R) {
    const n = 8, pts = []; for (let k = 0; k < n; k++) { const a = (k / n) * TAU + R() * 0.4, d = 26 + R() * 9; pts.push([48 + Math.cos(a) * d, 52 + Math.sin(a) * d * 0.85]); }
    const c = [44, 46];
    for (let k = 0; k < n; k++) { const A = pts[k], B = pts[(k + 1) % n]; g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.closePath(); const lit = Math.cos(Math.atan2((A[1] + B[1]) / 2 - c[1], (A[0] + B[0]) / 2 - c[0]) + 2.3); g.fillStyle = lit > 0.3 ? P.l : lit > -0.3 ? P.b : P.d; g.fill(); }
    g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.strokeStyle = darkHex(P.d, 0.5); g.lineWidth = 2.8; g.lineJoin = 'round'; g.stroke();
    g.strokeStyle = rgba(P.d, 0.5); g.lineWidth = 1.2; for (const p of pts) { g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(p[0], p[1]); g.stroke(); }
    if (P === ITEM_PAL[3] || P.g === '#ffb040' || P.g === '#ff8a2e') { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = P.g; g.lineWidth = 2.5; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { let x = 48 + (R() - 0.5) * 20, y = 40 + R() * 10; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 4; s++) { x += (R() - 0.5) * 14; y += 5 + R() * 4; g.lineTo(x, y); } g.stroke(); } g.restore(); iGlow(g, 48, 56, 22, P.g, 0.35); }
    iSpark(g, 36, 34, 6);
  },
  moss(g, P, R) {
    ISH.rock(g, { b: '#6a6660', l: '#a8a49a', d: '#2a2824', g: '#000000' }, R);
    for (let i = 0; i < 14; i++) { const x = 30 + R() * 36, y = 32 + R() * 20, r = 6 + R() * 7; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = i % 3 ? P.b : P.l; g.fill(); g.strokeStyle = rgba(P.d, 0.7); g.lineWidth = 1.5; g.stroke(); }
    g.strokeStyle = P.l; g.lineWidth = 2; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const x = 34 + i * 7; g.beginPath(); g.moveTo(x, 30); g.quadraticCurveTo(x - 3, 20, x + 2, 14 + R() * 6); g.stroke(); g.fillStyle = P.g; g.beginPath(); g.arc(x + 2, 14 + R() * 6, 2.5, 0, TAU); g.fill(); }
    iGlow(g, 48, 30, 18, P.g, 0.25);
  },
  claw(g, P) {
    g.beginPath(); g.moveTo(24, 78); g.bezierCurveTo(16, 40, 40, 12, 76, 16); g.bezierCurveTo(54, 24, 40, 44, 46, 78); g.closePath();
    iFill(g, iGrad(g, 20, 16, 60, 80, P), P, 3);
    g.save(); g.clip(); g.strokeStyle = rgba(P.l, 0.6); g.lineWidth = 3; g.beginPath(); g.moveTo(28, 72); g.bezierCurveTo(24, 44, 44, 22, 70, 18); g.stroke(); for (let k = 0; k < 4; k++) { g.strokeStyle = rgba(P.d, 0.4); g.lineWidth = 2; g.beginPath(); g.arc(34 + k * 2, 60 - k * 10, 14, -0.4, 1.0); g.stroke(); } g.restore();
    g.beginPath(); g.ellipse(35, 78, 14, 6, 0, 0, TAU); iFill(g, P.d, P, 2); iSpark(g, 70, 20, 6, P.g);
  },
  jaw(g, P) {
    g.beginPath(); g.moveTo(14, 30); g.quadraticCurveTo(16, 80, 48, 80); g.quadraticCurveTo(80, 80, 82, 30); g.lineTo(70, 30); g.quadraticCurveTo(68, 66, 48, 66); g.quadraticCurveTo(28, 66, 26, 30); g.closePath(); iFill(g, iGrad(g, 14, 30, 82, 80, P), P, 3);
    for (let k = 0; k < 7; k++) { const t = k / 6, x = 27 + t * 42, y = 64 - Math.sin(t * Math.PI) * 4 - (k === 0 || k === 6 ? 24 : 0) * 0; const base = k === 0 || k === 6 ? 36 : 62; g.beginPath(); g.moveTo(x - 4, base + (k === 0 || k === 6 ? 0 : 2)); g.lineTo(x, base - 12); g.lineTo(x + 4, base + 2); g.closePath(); g.fillStyle = '#f0e8d0'; g.fill(); g.strokeStyle = '#3a2a1a'; g.lineWidth = 1.2; g.stroke(); void y; }
    iGlow(g, 48, 56, 18, P.g, 0.5); iGloss(g, 28, 46, 4, 12, 0.2, 0.4);
  },
  crystal(g, P) {
    iGlow(g, 48, 52, 34, P.g, 0.45);
    const prism = (x, y, w, h, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w, -h); g.lineTo(0, -h - w * 1.4); g.lineTo(w, -h); g.lineTo(w, 0); g.closePath(); iFill(g, iGrad(g, -w, -h, w, 0, P, 0.5), P, 2.2); g.beginPath(); g.moveTo(0, -h - w * 1.4); g.lineTo(0, 0); g.strokeStyle = rgba(P.l, 0.8); g.lineWidth = 1.5; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-w + 2, -h, w * 0.5, h - 2); g.restore(); };
    prism(34, 80, 8, 30, -0.45); prism(64, 80, 8, 28, 0.45); prism(48, 82, 11, 44, 0);
    g.beginPath(); g.ellipse(48, 80, 26, 7, 0, 0, TAU); iFill(g, '#3a3e46', P, 2);
    iSpark(g, 46, 24, 9); iSpark(g, 66, 44, 5);
  },
  organ(g, P) {
    iGlow(g, 48, 50, 40, P.g, 0.55);
    const gr = g.createRadialGradient(42, 42, 4, 48, 50, 28); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, P.l); gr.addColorStop(1, P.d);
    g.beginPath(); g.ellipse(48, 50, 26, 24, 0, 0, TAU); iFill(g, gr, P, 3);
    g.strokeStyle = rgba(P.d, 0.6); g.lineWidth = 2; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; g.beginPath(); g.moveTo(48 + Math.cos(a) * 8, 50 + Math.sin(a) * 8); g.quadraticCurveTo(48 + Math.cos(a + 0.5) * 16, 50 + Math.sin(a + 0.5) * 16, 48 + Math.cos(a + 0.3) * 24, 50 + Math.sin(a + 0.3) * 22); g.stroke(); }
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = P.g; g.lineWidth = 2.5; g.lineJoin = 'miter';
    for (const [x, y, s] of [[14, 22, 1], [78, 70, -1], [80, 24, -1]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 * s, y + 8); g.lineTo(x + 3 * s, y + 10); g.lineTo(x + 12 * s, y + 20); g.stroke(); } g.restore();
    iGloss(g, 40, 40, 8, 5);
  },
  hide(g, P) {
    g.beginPath(); g.moveTo(30, 20); g.quadraticCurveTo(48, 28, 66, 20); g.lineTo(78, 30); g.quadraticCurveTo(70, 50, 80, 72); g.lineTo(66, 80); g.quadraticCurveTo(48, 72, 30, 80); g.lineTo(16, 72); g.quadraticCurveTo(26, 50, 18, 30); g.closePath();
    iFill(g, iGrad(g, 18, 20, 78, 80, P), P, 3);
    g.save(); g.clip(); g.fillStyle = rgba(P.l, 0.4); g.beginPath(); g.ellipse(48, 50, 14, 22, 0, 0, TAU); g.fill(); g.strokeStyle = rgba(P.d, 0.4); g.lineWidth = 2; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(36, 34 + k * 10); g.quadraticCurveTo(48, 38 + k * 10, 60, 34 + k * 10); g.stroke(); } g.restore();
    g.setLineDash([3, 4]); g.strokeStyle = rgba(P.l, 0.85); g.lineWidth = 1.5; g.beginPath(); g.moveTo(32, 25); g.quadraticCurveTo(48, 32, 64, 25); g.stroke(); g.setLineDash([]);
  },
  horn(g, P) {
    g.beginPath(); g.moveTo(22, 80); g.bezierCurveTo(14, 46, 34, 20, 74, 12); g.bezierCurveTo(52, 30, 48, 54, 50, 80); g.closePath(); iFill(g, iGrad(g, 20, 12, 60, 80, P), P, 3);
    g.save(); g.clip(); for (let k = 0; k < 7; k++) { const t = k / 7; g.strokeStyle = rgba(P.d, 0.5); g.lineWidth = 2.5; g.beginPath(); g.moveTo(16 + t * 30, 78 - t * 56); g.lineTo(52 + t * 18, 80 - t * 60); g.stroke(); } g.restore();
    g.beginPath(); g.ellipse(36, 80, 15, 5, 0, 0, TAU); iFill(g, P.d, P, 2);
    iGloss(g, 30, 48, 4, 14, 0.4, 0.4); iGlow(g, 72, 14, 14, P.g, 0.6); iSpark(g, 72, 14, 7);
  },
  membrane(g, P) {
    g.beginPath(); g.moveTo(16, 74); g.lineTo(46, 14); g.quadraticCurveTo(60, 30, 82, 30); g.quadraticCurveTo(70, 42, 80, 56); g.quadraticCurveTo(62, 58, 62, 74); g.quadraticCurveTo(40, 66, 16, 74); g.closePath();
    const gr = g.createLinearGradient(16, 14, 82, 74); gr.addColorStop(0, rgba(P.l, 0.95)); gr.addColorStop(1, rgba(P.b, 0.85)); iFill(g, gr, P, 2.6);
    g.strokeStyle = darkHex(P.d, 0.2); g.lineWidth = 3; g.lineCap = 'round'; for (const [x, y] of [[46, 14], [82, 30], [80, 56], [62, 74]]) { g.beginPath(); g.moveTo(18, 72); g.quadraticCurveTo((18 + x) / 2 + 4, (72 + y) / 2 - 4, x, y); g.stroke(); }
    iGlow(g, 50, 46, 22, P.g, 0.3); iSpark(g, 48, 20, 6);
  },
  crest(g, P) {
    iGlow(g, 48, 40, 34, P.g, 0.45);
    const sp = [[22, 66, 30], [34, 62, 46], [48, 60, 58], [62, 62, 46], [74, 66, 30]];
    for (const [x, y, h] of sp) { g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x, y - h); g.lineTo(x + 8, y); g.closePath(); iFill(g, iGrad(g, x - 8, y - h, x + 8, y, P, 0.5), P, 2); g.strokeStyle = rgba(P.l, 0.9); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x, y); g.stroke(); }
    g.beginPath(); g.moveTo(14, 62); g.quadraticCurveTo(48, 54, 82, 62); g.lineTo(80, 76); g.quadraticCurveTo(48, 68, 16, 76); g.closePath(); iFill(g, iGrad(g, 14, 54, 82, 76, P), P, 2.6);
    iSpark(g, 48, 8, 7);
  },
  fin(g, P) {
    iGlow(g, 48, 46, 34, P.g, 0.35);
    g.beginPath(); g.moveTo(30, 80); for (let k = 0; k <= 6; k++) { const a = -2.6 + k * 0.36; g.lineTo(30 + Math.cos(a) * 54 + (k % 2) * 3, 80 + Math.sin(a) * 58); } g.closePath();
    const gr = g.createRadialGradient(30, 80, 4, 30, 80, 60); gr.addColorStop(0, P.b); gr.addColorStop(0.75, rgba(P.l, 0.9)); gr.addColorStop(1, rgba(P.g, 0.95)); iFill(g, gr, P, 2.6);
    g.strokeStyle = darkHex(P.d, 0.2); g.lineWidth = 2.6; g.lineCap = 'round'; for (let k = 0; k <= 6; k++) { const a = -2.6 + k * 0.36; g.beginPath(); g.moveTo(30, 80); g.lineTo(30 + Math.cos(a) * 52, 80 + Math.sin(a) * 56); g.stroke(); }
    g.beginPath(); g.ellipse(30, 80, 9, 6, 0, 0, TAU); iFill(g, P.d, P, 2); iSpark(g, 64, 32, 6);
  },
  lure(g, P) {
    g.strokeStyle = darkHex(P.d, 0.3); g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(22, 84); g.bezierCurveTo(16, 50, 40, 24, 58, 36); g.stroke(); g.strokeStyle = P.b; g.lineWidth = 4; g.stroke();
    iGlow(g, 60, 44, 36, P.g, 0.8);
    const gr = g.createRadialGradient(56, 40, 2, 60, 46, 16); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, P.g); gr.addColorStop(1, P.b); g.beginPath(); g.ellipse(60, 46, 14, 15, 0, 0, TAU); iFill(g, gr, P, 2.4);
    iSpark(g, 60, 46, 12);
  },
  tentacle(g, P) {
    const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push([22 + t * 50 + Math.sin(t * 5) * 10, 82 - t * 62 + Math.cos(t * 4) * 6, (1 - t) * 11 + 2]); }
    g.lineCap = 'round'; for (let i = 0; i < pts.length - 1; i++) { const [x0, y0, w] = pts[i], [x1, y1] = pts[i + 1]; g.strokeStyle = darkHex(P.d, 0.3); g.lineWidth = w * 2 + 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    for (let i = 0; i < pts.length - 1; i++) { const [x0, y0, w] = pts[i], [x1, y1] = pts[i + 1]; g.strokeStyle = i % 2 ? P.b : shade(P.b, 0.06); g.lineWidth = w * 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
    for (let i = 2; i < pts.length - 3; i += 2) { const [x, y, w] = pts[i]; g.fillStyle = P.l; g.beginPath(); g.arc(x + w * 0.5, y + w * 0.4, w * 0.35, 0, TAU); g.fill(); g.strokeStyle = P.d; g.lineWidth = 1; g.stroke(); }
    iGlow(g, 70, 22, 14, P.g, 0.6);
  },
  gem(g, P) {
    iGlow(g, 48, 50, 42, P.g, 0.7);
    const o = [], n = 8; for (let k = 0; k < n; k++) { const a = (k / n) * TAU + Math.PI / 8; o.push([48 + Math.cos(a) * 30, 50 + Math.sin(a) * 30]); }
    g.beginPath(); o.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); iFill(g, iGrad(g, 18, 20, 78, 80, P, 0.5), P, 3);
    const t = o.map(([x, y]) => [48 + (x - 48) * 0.5, 50 + (y - 50) * 0.5]);
    for (let k = 0; k < n; k++) { const A = o[k], B = o[(k + 1) % n], C = t[(k + 1) % n], D = t[k]; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(C[0], C[1]); g.lineTo(D[0], D[1]); g.closePath(); g.fillStyle = k % 2 ? rgba(P.l, 0.35) : rgba(P.d, 0.3); g.fill(); g.strokeStyle = rgba(P.l, 0.6); g.lineWidth = 1; g.stroke(); }
    g.beginPath(); t.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = rgba(P.l, 0.55); g.fill();
    iSpark(g, 38, 38, 12); iSpark(g, 62, 62, 5);
  },
  club(g, P) {
    g.strokeStyle = darkHex(P.d, 0.3); g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(18, 82); g.quadraticCurveTo(30, 60, 44, 50); g.stroke(); g.strokeStyle = P.b; g.lineWidth = 8; g.stroke();
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; g.beginPath(); g.moveTo(58 + Math.cos(a - 0.3) * 18, 38 + Math.sin(a - 0.3) * 18); g.lineTo(58 + Math.cos(a) * 32, 38 + Math.sin(a) * 32); g.lineTo(58 + Math.cos(a + 0.3) * 18, 38 + Math.sin(a + 0.3) * 18); g.closePath(); iFill(g, '#e8dcc0', P, 1.8); }
    g.beginPath(); g.arc(58, 38, 20, 0, TAU); iFill(g, iGrad(g, 40, 20, 76, 56, P), P, 3); iGloss(g, 52, 30, 7, 4);
  },
  blade(g, P) {
    iGlow(g, 50, 46, 34, P.g, 0.45);
    g.beginPath(); g.moveTo(18, 84); g.lineTo(26, 70); g.lineTo(78, 12); g.lineTo(38, 78); g.closePath(); iFill(g, iGrad(g, 26, 12, 78, 84, P, 0.5), P, 2.6);
    g.strokeStyle = rgba('#ffffff', 0.8); g.lineWidth = 1.5; g.beginPath(); g.moveTo(28, 74); g.lineTo(76, 16); g.stroke();
    g.beginPath(); g.ellipse(24, 78, 10, 6, -0.8, 0, TAU); iFill(g, P.d, P, 2); iSpark(g, 74, 18, 8);
  },
  plate(g, P, R) {
    g.beginPath(); g.moveTo(18, 22); g.quadraticCurveTo(48, 12, 78, 22); g.lineTo(76, 54); g.quadraticCurveTo(66, 76, 48, 84); g.quadraticCurveTo(30, 76, 20, 54); g.closePath(); iFill(g, iGrad(g, 18, 14, 78, 84, P), P, 3);
    g.save(); g.clip(); g.strokeStyle = rgba(P.l, 0.35); g.lineWidth = 3; g.beginPath(); g.moveTo(22, 26); g.quadraticCurveTo(48, 18, 74, 26); g.stroke();
    g.globalCompositeOperation = 'lighter'; g.strokeStyle = P.g; g.lineWidth = 2.6; g.lineCap = 'round'; let x = 52, y = 18; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += (R() - 0.5) * 14; y += 11; g.lineTo(x, y); } g.stroke(); g.restore();
    for (const [x2, y2] of [[26, 28], [70, 28], [30, 56], [66, 56]]) { g.beginPath(); g.arc(x2, y2, 3.6, 0, TAU); iFill(g, '#8a8a92', P, 1.2); }
    iGlow(g, 50, 50, 16, P.g, 0.35);
  },
};
const ICON_C = {};
function itemArt(name, size = 96) {
  const key = 'a:' + name + ':' + size; if (ICON_C[key]) return ICON_C[key];
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  const inf = matInfo(name), P = ITEM_PAL_OVR[name] || ITEM_PAL[inf.map], R = seeded(hashStr(name));
  g.save(); g.scale(size / 96, size / 96);
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(50, 86, 26, 6, 0, 0, TAU); g.fill();
  (ISH[matShape(name)] || ISH.rock)(g, P, R);
  g.restore();
  return (ICON_C[key] = c);
}
function itemIcon(name, size = 96) {
  const key = 'f:' + name + ':' + size; if (ICON_C[key]) return ICON_C[key];
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), s = size / 96;
  const r = matInfo(name).r, col = RAR[r].col;
  g.save(); g.scale(s, s);
  roundRectG(g, 3, 3, 90, 90, 16); const bg = g.createRadialGradient(48, 40, 6, 48, 52, 70); bg.addColorStop(0, rgba(col, 0.42)); bg.addColorStop(0.6, rgba(darkHex(col, 0.6), 0.9)); bg.addColorStop(1, '#0c0907'); g.fillStyle = bg; g.fill();
  g.save(); g.clip(); g.strokeStyle = rgba(col, 0.12); g.lineWidth = 1; for (let k = -96; k < 96; k += 8) { g.beginPath(); g.moveTo(k, 96); g.lineTo(k + 96, 0); g.stroke(); } g.restore();
  g.lineWidth = 3; g.strokeStyle = col; roundRectG(g, 3, 3, 90, 90, 16); g.stroke(); g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,0.25)'; roundRectG(g, 7, 7, 82, 82, 12); g.stroke();
  g.restore();
  g.drawImage(itemArt(name, size), size * 0.06, size * 0.04, size * 0.88, size * 0.88);
  g.save(); g.scale(s, s); for (let k = 0; k < r; k++) { const x = 13 + k * 9, y = 13; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x + 3.5, y); g.lineTo(x, y + 4); g.lineTo(x - 3.5, y); g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = '#0c0907'; g.lineWidth = 1; g.stroke(); } g.restore();
  return (ICON_C[key] = c);
}
const URL_C = {};
function iconURL(name, size = 96) { const k = name + ':' + size; return URL_C[k] || (URL_C[k] = itemIcon(name, size).toDataURL()); }
function matTitle(n) { const i = matInfo(n); return `${n} · ${RAR[i.r].name}${i.src ? ' · ' + i.src : ''}`; }
function matChip(n, cnt, extra = '') { const r = matInfo(n).r; return `<span class="ichip r${r} ${extra}" style="--rc:${RAR[r].col}" title="${esc(matTitle(n))}"><img src="${iconURL(n)}" alt=""><b>${esc(n)}</b>${cnt != null ? `<em>${cnt}</em>` : ''}</span>`; }
function matList(o) { return Object.entries(o).sort((a, b) => matInfo(b[0]).r - matInfo(a[0]).r).map(([m, n]) => matChip(m, '×' + n)).join('') || '<span class="cs">Không có</span>'; }

// ---------- dùng icon ở mọi nơi hiển thị nguyên liệu ----------
recHTML = function (rec) { return rec.map(([m, n]) => matChip(m, `${matCount(m)}/${n}`, matCount(m) >= n ? 'ok' : 'no')).join(''); };
hubStore = function () {
  const groups = MAPS.map((m, i) => {
    const names = [m.common, BOSS_COMMON[i], MINI_MATS[i], ...RECIPE_MATS[i]];
    for (const key of [m.apex, m.mini]) for (const p of BOSSDEF[key].parts) if (p.mat && !names.includes(p.mat)) names.push(p.mat);
    names.push(GEMS[i]);
    const tot = names.reduce((s, n) => s + matCount(n), 0), he = HE[HE_KEYS[i]];
    const slots = names.map((n) => { const c = matCount(n), r = matInfo(n).r; return `<div class="islot ${c ? '' : 'zero'}" style="--rc:${RAR[r].col}" title="${esc(matTitle(n))}"><img src="${iconURL(n)}" alt=""><span class="icnt">${c}</span><b>${esc(n)}</b><small>${RAR[r].name}</small></div>`; }).join('');
    return `<div class="sg2"><div class="sgh"><canvas data-map="${i}" width="120" height="58"></canvas><div><div class="wn">${m.name}</div><div class="cs"><span style="color:${he.col}">${he.ic} Hệ ${he.name}</span> · ${tot} vật phẩm</div></div></div><div class="sgrid">${slots}</div></div>`;
  }).join('');
  const leg = RAR.slice(1).map((q) => `<span><i style="background:${q.col}"></i>${q.name}</span>`).join('');
  return `<div class="rleg">${leg}</div>${groups}`;
};
// ---------- món ăn ----------
const DISH_C = {};
function dishIcon(i, size = 96) {
  const k = i + ':' + size; if (DISH_C[k]) return DISH_C[k];
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.scale(size / 96, size / 96);
  const P = { b: '#7a4a2a', l: '#c89060', d: '#2a160a', g: '#ffd27a' };
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(48, 84, 30, 6, 0, 0, TAU); g.fill();
  const steam = (x) => { g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 3; g.lineCap = 'round'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + k * 10 - 10, 30); g.bezierCurveTo(x + k * 10 - 16, 22, x + k * 10 - 4, 16, x + k * 10 - 10, 6); g.stroke(); } };
  const bowl = (soup, rim) => { g.beginPath(); g.moveTo(16, 50); g.quadraticCurveTo(20, 84, 48, 84); g.quadraticCurveTo(76, 84, 80, 50); g.closePath(); iFill(g, iGrad(g, 16, 50, 80, 84, P), P, 3); g.beginPath(); g.ellipse(48, 50, 32, 9, 0, 0, TAU); iFill(g, rim || P.l, P, 2.5); g.beginPath(); g.ellipse(48, 51, 27, 6.5, 0, 0, TAU); g.fillStyle = soup; g.fill(); };
  if (i === 0) { steam(48); bowl('#6aa83a'); for (const [x, y, c2] of [[38, 50, '#a8e070'], [54, 49, '#3a6a22'], [46, 53, '#c8f090'], [60, 52, '#8ac850']]) { g.fillStyle = c2; g.beginPath(); g.ellipse(x, y, 5, 2.5, 0.4, 0, TAU); g.fill(); } }
  if (i === 1) {
    g.strokeStyle = '#6a4a2a'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(16, 82); g.lineTo(80, 18); g.stroke();
    g.beginPath(); g.ellipse(52, 46, 24, 18, -0.75, 0, TAU); iFill(g, iGrad(g, 30, 28, 72, 66, { b: '#a8502a', l: '#e8945a', d: '#4a1a08' }), { d: '#2a0a04' }, 3);
    g.strokeStyle = 'rgba(40,10,0,0.7)'; g.lineWidth = 3; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(40 + k * 10, 40 + k * 4); g.lineTo(54 + k * 10, 54 + k * 4); g.stroke(); }
    g.beginPath(); g.ellipse(26, 72, 7, 5, -0.7, 0, TAU); iFill(g, '#f0e8d0', { d: '#4a3a2a' }, 2); iGloss(g, 46, 36, 8, 3, -0.7, 0.5);
  }
  if (i === 2) {
    steam(48); g.beginPath(); g.moveTo(22, 40); g.lineTo(26, 78); g.quadraticCurveTo(48, 86, 70, 78); g.lineTo(74, 40); g.closePath(); iFill(g, iGrad(g, 22, 40, 74, 86, { b: '#cfe4f0', l: '#ffffff', d: '#6a8aa8' }), { d: '#2a3a4a' }, 3);
    g.beginPath(); g.ellipse(48, 40, 26, 7, 0, 0, TAU); iFill(g, '#8ac8a0', { d: '#2a3a4a' }, 2.5);
    g.strokeStyle = '#4a8ac8'; g.lineWidth = 2; for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI; g.beginPath(); g.moveTo(48 + Math.cos(a) * 9, 62 + Math.sin(a) * 9); g.lineTo(48 - Math.cos(a) * 9, 62 - Math.sin(a) * 9); g.stroke(); }
    g.beginPath(); g.arc(76, 58, 9, -1.2, 1.2); g.strokeStyle = '#2a3a4a'; g.lineWidth = 6; g.stroke(); g.strokeStyle = '#dfeef8'; g.lineWidth = 3; g.stroke();
  }
  if (i === 3) {
    steam(48); g.beginPath(); g.moveTo(14, 46); g.quadraticCurveTo(14, 84, 48, 84); g.quadraticCurveTo(82, 84, 82, 46); g.closePath(); iFill(g, iGrad(g, 14, 46, 82, 84, { b: '#3a3a42', l: '#7a7a86', d: '#121216' }), { d: '#050506' }, 3);
    g.beginPath(); g.ellipse(48, 46, 34, 9, 0, 0, TAU); iFill(g, '#4a4a52', { d: '#050506' }, 2.5); g.beginPath(); g.ellipse(48, 47, 29, 6.5, 0, 0, TAU); g.fillStyle = '#e8781e'; g.fill();
    iGlow(g, 48, 46, 26, '#ffb040', 0.5); for (const [x, y, r] of [[38, 46, 3], [56, 48, 4], [48, 44, 2.5]]) { g.strokeStyle = '#ffe08a'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
    for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(48 + sd * 38, 52, 5, 4, 0, 0, TAU); iFill(g, '#3a3a42', { d: '#050506' }, 2); }
  }
  if (i === 4) {
    g.beginPath(); g.ellipse(48, 62, 36, 14, 0, 0, TAU); iFill(g, iGrad(g, 12, 48, 84, 76, { b: '#d8e4e8', l: '#ffffff', d: '#7a8a94' }), { d: '#2a3a44' }, 3);
    g.beginPath(); g.ellipse(48, 60, 28, 9, 0, 0, TAU); g.fillStyle = '#2a6a5a'; g.fill();
    for (let k = 0; k < 5; k++) { const x = 30 + k * 9; g.beginPath(); g.ellipse(x, 58 - (k % 2) * 3, 7, 4, 0.5, 0, TAU); iFill(g, k % 2 ? '#ffb0a0' : '#ff8a78', { d: '#6a2a20' }, 1.5); }
    iGlow(g, 48, 56, 28, '#7affe0', 0.55); for (let k = 0; k < 4; k++) iSpark(g, 28 + k * 14, 44 + (k % 2) * 8, 4, '#bffff0');
  }
  return (DISH_C[k] = c);
}
hubKitchen = function () {
  const meals = MEALS.map((m, i) => { const have = matCount(MAPS[m.map].common), r = MEAL_RES[i], ok = have >= 2; return `<button class="dish ${SAVE.meal === i ? 'on' : ''} ${ok ? '' : 'dim'}" ${ok ? '' : 'disabled'} onclick="pickMeal(${SAVE.meal === i ? 'null' : i});showLobby()">
    <img src="${dishIcon(i).toDataURL()}" alt=""><div><b>${m.name}</b><span>${m.desc}${r ? ` · Kháng ${RES_NAME[r]} (hiệu ứng −50%)` : ''}</span><div class="dcost">${matChip(MAPS[m.map].common, `${have}/2`, ok ? 'ok' : 'no')}</div></div>${SAVE.meal === i ? '<em>Đã chọn</em>' : ''}</button>`; }).join('');
  const extra = SAVE.extraPot || 0;
  const fl = flaskIcon(96).toDataURL();
  return `<h2>Bếp trại</h2><p class="hz">Chọn 1 món trước chuyến săn. Món ăn chỉ tiêu hao khi bước qua Cổng Săn.</p><div class="dgrid">${meals}</div>
    <h2 style="margin-top:20px">Túi thuốc</h2>
    <div class="pot2"><div class="pots">${Array.from({ length: 5 }, (_, k) => `<img src="${fl}" class="${k < 3 ? 'base' : k < 3 + extra ? 'add' : 'empty'}" alt="">`).join('')}</div>
      <div><b>Bình Hồi Phục</b><span>Mặc định 3 bình mỗi chuyến, mỗi bình hồi 40% máu. Pha thêm tối đa 2 bình, mỗi bình tốn 3 nguyên liệu quái thường bất kỳ.</span></div>
      <button class="pri" onclick="brewPotion()" ${extra >= 2 || totalCommon() < 3 ? 'disabled' : ''}>Pha thêm (+${extra}/2)</button></div>`;
};

// ---------- bình thuốc ----------
function paintFlask(g, x, y, r, fill, t = 0) {
  g.save();
  const neckW = r * 0.42, neckH = r * 0.62, top = y - r * 0.92 - neckH;
  // bầu bình
  g.beginPath(); g.moveTo(x - neckW / 2, y - r * 0.9); g.lineTo(x - neckW / 2, top + 2); g.lineTo(x + neckW / 2, top + 2); g.lineTo(x + neckW / 2, y - r * 0.9); g.arc(x, y, r, -Math.PI / 2 + 0.42, Math.PI * 1.5 - 0.42); g.closePath();
  g.fillStyle = 'rgba(190,230,240,0.18)'; g.fill();
  g.save(); g.clip();
  const lv = y + r - 2 * r * clamp(fill, 0, 1) * 0.92;
  const lg = g.createLinearGradient(0, lv, 0, y + r); lg.addColorStop(0, '#ff7a8a'); lg.addColorStop(0.5, '#e0263e'); lg.addColorStop(1, '#7a0a1e'); g.fillStyle = lg; g.fillRect(x - r * 1.2, lv + Math.sin(t * 0.1) * r * 0.04, r * 2.4, r * 3);
  g.fillStyle = 'rgba(255,200,210,0.7)'; g.fillRect(x - r * 1.2, lv + Math.sin(t * 0.1) * r * 0.04, r * 2.4, Math.max(1, r * 0.12));
  if (fill > 0.2) for (let k = 0; k < 3; k++) { const ph = ((t * 0.02 + k * 0.33) % 1); g.fillStyle = `rgba(255,220,230,${0.7 * (1 - ph)})`; g.beginPath(); g.arc(x + (k - 1) * r * 0.35, y + r * 0.7 - ph * r * 1.2, r * 0.08 + k * r * 0.02, 0, TAU); g.fill(); }
  g.restore();
  g.strokeStyle = '#e8f6fa'; g.lineWidth = Math.max(1.4, r * 0.12); g.lineJoin = 'round'; g.stroke();
  g.strokeStyle = 'rgba(20,30,40,0.5)'; g.lineWidth = Math.max(1, r * 0.05); g.stroke();
  // nút gỗ + dây
  g.fillStyle = '#8a5a32'; g.beginPath(); g.roundRect ? g.roundRect(x - neckW * 0.62, top - r * 0.3, neckW * 1.24, r * 0.42, r * 0.1) : g.rect(x - neckW * 0.62, top - r * 0.3, neckW * 1.24, r * 0.42); g.fill(); g.strokeStyle = '#2a160a'; g.lineWidth = Math.max(1, r * 0.08); g.stroke();
  g.strokeStyle = '#c8a060'; g.lineWidth = Math.max(1, r * 0.1); g.beginPath(); g.moveTo(x - neckW / 2 - 1, y - r * 0.98); g.lineTo(x + neckW / 2 + 1, y - r * 1.02); g.stroke();
  // bóng kính
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(x - r * 0.45, y - r * 0.2, r * 0.13, r * 0.36, 0.45, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.arc(x + r * 0.45, y + r * 0.45, r * 0.08, 0, TAU); g.fill();
  g.restore();
}
drawFlask = function (x, y, r, fill) { paintFlask(ctx, x, y + r * 0.15, r * 1.05, fill, W.time || 0); };
function flaskIcon(size = 96) { const k = 'flask:' + size; if (ICON_C[k]) return ICON_C[k]; const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); iGlow(g, size / 2, size * 0.6, size * 0.45, '#ff4a6a', 0.35); paintFlask(g, size / 2, size * 0.62, size * 0.27, 0.85, 20); return (ICON_C[k] = c); }

// ---------- vật phẩm rơi: cột sáng theo độ hiếm + icon quay nhẹ ----------
drawPickups = function () {
  for (const k of W.pickups) {
    const inf = matInfo(k.mat), col = RAR[inf.r].col, t = k.t || 0, z = 0.75 + Math.sin(t * 0.08) * 0.12;
    const [gx, gy] = W2S(k.x, k.y, 0), S = cam.S, rise = Math.min(1, t / 20);
    drawShadow(k.x, k.y, 0.45, 0.35);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const bh = (1.2 + inf.r * 0.7) * S * rise, bw = 0.22 * S;
    const bg = ctx.createLinearGradient(0, gy - bh, 0, gy); bg.addColorStop(0, rgba(col, 0)); bg.addColorStop(1, rgba(col, 0.45)); ctx.fillStyle = bg; ctx.fillRect(gx - bw, gy - bh, bw * 2, bh);
    ctx.fillStyle = rgba('#ffffff', 0.35); ctx.fillRect(gx - bw * 0.25, gy - bh * 0.8, bw * 0.5, bh * 0.8);
    ctx.strokeStyle = rgba(col, 0.6 + 0.3 * Math.sin(t * 0.15)); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(gx, gy, 0.55 * S, 0.55 * S * K, 0, 0, TAU); ctx.stroke();
    const gg = ctx.createRadialGradient(gx, gy, 0, gx, gy, 0.9 * S); gg.addColorStop(0, rgba(col, 0.35)); gg.addColorStop(1, rgba(col, 0)); ctx.fillStyle = gg; ctx.fillRect(gx - S, gy - S, 2 * S, 2 * S);
    ctx.restore();
    const [ix, iy] = W2S(k.x, k.y, z), sz = (1.0 + inf.r * 0.07) * S * Math.min(1, 0.4 + rise), spin = Math.cos(t * 0.05);
    ctx.save(); ctx.translate(ix, iy); ctx.scale(0.6 + 0.4 * Math.abs(spin), 1); ctx.drawImage(itemArt(k.mat), -sz / 2, -sz / 2, sz, sz); ctx.restore();
    if (t % 18 === 0) W.fx.push({ k: 'p', x: k.x + rand(-0.3, 0.3), y: k.y, z: 0.2, vx: 0, vy: 0, vz: rand(2, 4), col, t: 0, life: 30, r: 0.04 });
  }
};
const _updatePickupsI = updatePickups;
updatePickups = function () {
  const n0 = W.texts.length; _updatePickupsI();
  for (let i = n0; i < W.texts.length; i++) { const tx = W.texts[i]; const m = /^\+\d+ (.+)$/.exec(tx.str || ''); if (m && MAT_INFO[m[1]]) { tx.col = RAR[MAT_INFO[m[1]].r].col; tx.size = 13 + MAT_INFO[m[1]].r; } }
};

// ---------- rương ----------
const _drawObstacleVI = drawObstacleV;
drawObstacleV = function (o) {
  if (o.kind !== 'chest') return _drawObstacleVI(o);
  o.t++;
  const S = cam.S, rare = o.rare, t = o.t, open = o.open ? Math.min(1, o.open++ / 14) : 0;
  const wood = rare ? '#3a2448' : '#7a4a24', woodL = rare ? '#5a3a70' : '#9a6234', metal = rare ? '#e8c35a' : '#9a9aa2', metalD = rare ? '#7a5a1a' : '#3a3a42', glowC = rare ? '#c77dff' : '#ffd34a';
  drawShadow(o.x + 0.15, o.y + 0.2, 1.0, 0.45);
  if (!o.open) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const [gx, gy] = W2S(o.x, o.y, 0); const gr = ctx.createRadialGradient(gx, gy, 2, gx, gy, 1.5 * S); gr.addColorStop(0, rgba(glowC, 0.3 + 0.1 * Math.sin(t * 0.08))); gr.addColorStop(1, rgba(glowC, 0)); ctx.fillStyle = gr; ctx.fillRect(gx - 1.5 * S, gy - 1.5 * S, 3 * S, 3 * S); ctx.restore(); }
  const w = 1.3, d = 0.8, hB = 0.62;
  const b = box3(o.x, o.y, w, d, 0, hB, wood, { front: wood, top: woodL, line: '#140a04' });
  const [fx0, fy0] = b.front[0], [fx1] = b.front[1], [, fyT] = b.front[3];
  // ván gỗ + đai kim loại
  ctx.strokeStyle = 'rgba(10,5,2,0.5)'; ctx.lineWidth = 1.5; for (const k of [0.33, 0.66]) { ctx.beginPath(); ctx.moveTo(fx0, fy0 + (fyT - fy0) * k); ctx.lineTo(fx1, fy0 + (fyT - fy0) * k); ctx.stroke(); }
  for (const k of [0.2, 0.8]) { const xx = fx0 + (fx1 - fx0) * k; ctx.fillStyle = metal; ctx.fillRect(xx - 0.06 * S, fyT, 0.12 * S, fy0 - fyT); ctx.strokeStyle = metalD; ctx.lineWidth = 1.5; ctx.strokeRect(xx - 0.06 * S, fyT, 0.12 * S, fy0 - fyT); }
  for (const [xx, yy] of [[fx0, fy0], [fx1, fy0], [fx0, fyT], [fx1, fyT]]) { ctx.fillStyle = metal; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + (xx < (fx0 + fx1) / 2 ? 1 : -1) * 0.18 * S, yy); ctx.lineTo(xx, yy + (yy > (fy0 + fyT) / 2 ? -1 : 1) * 0.18 * S); ctx.closePath(); ctx.fill(); ctx.strokeStyle = metalD; ctx.stroke(); }
  // ánh sáng bên trong khi mở
  const [mx, my] = SP(o.x, o.y, hB);
  if (o.open) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const a = Math.max(0, 0.85 - o.open * 0.006); const hgt = 2.6 * S * open; const lg = ctx.createLinearGradient(0, my - hgt, 0, my); lg.addColorStop(0, rgba(glowC, 0)); lg.addColorStop(1, rgba(glowC, a)); ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(mx - 0.5 * S, my); ctx.lineTo(mx - 0.9 * S, my - hgt); ctx.lineTo(mx + 0.9 * S, my - hgt); ctx.lineTo(mx + 0.5 * S, my); ctx.fill(); softGlow(mx, my, 1.1 * S, '#fff4c0', a * 0.8); ctx.restore(); }
  // nắp cong (xoay ra sau khi mở)
  ctx.save(); ctx.translate(mx, my - 0.4 * S * K * 0); ctx.translate(0, 0);
  const lw = (fx1 - fx0) / 2, lh = 0.42 * S, lift = open;
  ctx.translate(0, -lift * 0.35 * S); ctx.scale(1, 1 - lift * 1.6 < -1 ? -1 : 1 - lift * 1.6);
  ctx.beginPath(); ctx.moveTo(-lw, 0); ctx.lineTo(-lw, -lh * 0.45); ctx.bezierCurveTo(-lw, -lh * 1.25, lw, -lh * 1.25, lw, -lh * 0.45); ctx.lineTo(lw, 0); ctx.closePath();
  const lg2 = ctx.createLinearGradient(0, -lh, 0, 0); lg2.addColorStop(0, shade(woodL, 0.15)); lg2.addColorStop(1, wood); ctx.fillStyle = lg2; ctx.fill(); ctx.strokeStyle = '#140a04'; ctx.lineWidth = 2.5; ctx.stroke();
  for (const k of [-0.6, 0.6]) { ctx.fillStyle = metal; ctx.fillRect(k * lw - 0.06 * S, -lh * 0.93, 0.12 * S, lh * 0.93); }
  if (rare) { ctx.strokeStyle = metal; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-lw * 0.35, -lh * 0.3); ctx.bezierCurveTo(-lw * 0.2, -lh * 0.9, lw * 0.2, -lh * 0.9, lw * 0.35, -lh * 0.3); ctx.stroke(); }
  ctx.restore();
  if (!o.open) {
    // ổ khóa + đá quý
    const [kx, ky] = SP(o.x, o.y + d / 2, hB - 0.08); ctx.fillStyle = metal; ctx.beginPath(); ctx.moveTo(kx - 0.14 * S, ky - 0.1 * S); ctx.lineTo(kx + 0.14 * S, ky - 0.1 * S); ctx.lineTo(kx + 0.12 * S, ky + 0.14 * S); ctx.lineTo(kx, ky + 0.22 * S); ctx.lineTo(kx - 0.12 * S, ky + 0.14 * S); ctx.closePath(); ctx.fill(); ctx.strokeStyle = metalD; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = rare ? '#c77dff' : '#ff5a4a'; ctx.beginPath(); ctx.arc(kx, ky + 0.03 * S, 0.06 * S, 0, TAU); ctx.fill();
    // ánh lóe chạy qua
    const sw = ((t * 0.012) % 1.6) - 0.3; if (sw > 0 && sw < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const xx = fx0 + (fx1 - fx0) * sw; const sg = ctx.createLinearGradient(xx - 12, 0, xx + 12, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,240,0.35)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.fillRect(xx - 12, fyT - 0.45 * S, 24, fy0 - fyT + 0.45 * S); ctx.restore(); }
    if (t % 14 === 0) W.fx.push({ k: 'p', x: o.x + rand(-0.6, 0.6), y: o.y + 0.3, z: rand(0.3, 1), vx: 0, vy: 0, vz: rand(1.5, 3), col: glowC, t: 0, life: 34, r: 0.045 });
    if (P && dist(P.x, P.y, o.x, o.y) < 1.9) { const [px, py] = SP(o.x, o.y, 1.7); const bob = Math.sin(t * 0.15) * 3; ctx.fillStyle = 'rgba(14,10,6,0.9)'; roundRect(px - 64, py - 16 + bob, 128, 28, 7); ctx.fill(); ctx.strokeStyle = glowC; ctx.lineWidth = 1.8; ctx.stroke(); text(`[F] Mở ${rare ? 'Rương Quý' : 'rương'}`, px, py + 3 + bob, { size: 13, bold: true, align: 'center', color: '#fff2d0' }); }
  }
  return true;
};

// ---------- huy hiệu cho thẻ bùa lợi / talent ----------
const EMB_C = {};
function emblem(glyph, col, size = 88) {
  const k = glyph + col + size; if (EMB_C[k]) return EMB_C[k];
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.scale(size / 88, size / 88);
  iGlow(g, 44, 44, 44, col, 0.5);
  g.beginPath(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU - Math.PI / 2, r = i % 2 ? 34 : 39; g.lineTo(44 + Math.cos(a) * r, 44 + Math.sin(a) * r); } g.closePath();
  const rg = g.createLinearGradient(10, 6, 78, 82); rg.addColorStop(0, shade(col, 0.45)); rg.addColorStop(0.5, col); rg.addColorStop(1, darkHex(col, 0.55)); g.fillStyle = rg; g.fill(); g.strokeStyle = '#0c0806'; g.lineWidth = 2.5; g.stroke();
  const ig = g.createRadialGradient(40, 36, 4, 44, 44, 30); ig.addColorStop(0, darkHex(col, 0.35)); ig.addColorStop(1, '#0c0806'); g.beginPath(); g.arc(44, 44, 27, 0, TAU); g.fillStyle = ig; g.fill(); g.strokeStyle = shade(col, 0.3); g.lineWidth = 1.5; g.stroke();
  g.font = '700 30px "Segoe UI Symbol","Noto Sans Symbols 2","Be Vietnam Pro",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.save(); g.shadowColor = col; g.shadowBlur = 12; g.fillStyle = '#ffffff'; g.fillText(glyph, 44, 46); g.restore(); g.fillStyle = shade(col, 0.6); g.fillText(glyph, 44, 46);
  iGloss(g, 34, 26, 10, 4, -0.5, 0.35);
  return (EMB_C[k] = c);
}
const TALENT_ICON = { sharp: '⚔', crit: '◎', wind: '➶', heart: '♥', break: '✕', charge: '⚡', perfect: '✧', potion: '⚗', stone: '⛊', leech: '☾', tough: '❖', quake: '✺' };
showBoons = function (after, title = 'Bùa Lợi') {
  PAUSED = true; RUN.boons = RUN.boons || [];
  const opts = rollBoons(3);
  window._boonPick = (id) => { const b = BOONS.find((q) => q.id === id); RUN.boons.push(id); refreshStats(); if (b.now) b.now(); SFX.pickup(); hideUI(); PAUSED = false; floatText(P.x, P.y, b.name, RARITY[b.r].col, 16, 2.6); if (after) after(); };
  showUI(`<div class="modal boonm"><div class="title">${title}</div><div class="cs">Chọn 1 trong 3, hiệu lực đến hết chuyến săn</div>
    <div class="row">${opts.map((b) => `<button class="card2 r-${b.r}" style="--rc:${RARITY[b.r].col}" onclick="_boonPick('${b.id}')"><img src="${emblem(b.icon, RARITY[b.r].col).toDataURL()}" alt=""><em>${RARITY[b.r].name}</em><b>${b.name}</b><span>${b.desc}</span></button>`).join('')}</div>
    ${RUN.boons.length ? `<div class="have">${RUN.boons.map((id) => { const q = BOONS.find((x) => x.id === id); return `<img title="${esc(q.name)}" src="${emblem(q.icon, RARITY[q.r].col, 44).toDataURL()}" alt="">`; }).join('')}</div>` : ''}</div>`);
};
showTalents = function (after) {
  PAUSED = true;
  const opts = shuffle(TALENTS.filter((t) => !RUN.talents.includes(t.id) || t.id === 'potion')).slice(0, 3);
  window._talentPick = (id) => { RUN.talents.push(id); refreshStats(); hideUI(); PAUSED = false; after(); };
  showUI(`<div class="modal boonm"><div class="title">Chọn Talent</div><div class="cs">Hiệu lực đến hết chuyến săn này</div>
    <div class="row">${opts.map((t) => `<button class="card2 tal" style="--rc:#e0b050" onclick="_talentPick('${t.id}')"><img src="${emblem(TALENT_ICON[t.id] || '✦', '#e0b050').toDataURL()}" alt=""><em>Talent</em><b>${t.name}</b><span>${t.desc}</span></button>`).join('')}</div></div>`);
};

// ---------- icon vũ khí dựng từ mô hình 3D ----------
const WICON = {}, WICON_B = newBuilder();
function weaponIcon3D(kind, node, w, h, cachedOnly) {
  if (!GL.ok || GL.flat || GL.hunterFail) return null;
  const key = kind + ':' + node + ':' + w + 'x' + h; if (key in WICON || cachedOnly) return WICON[key] || null;
  try {
    const mesh = weaponMesh(kind, node), B = WICON_B; B.reset();
    const a = 0.68, b2 = 0.73, D = v3.norm([a, 0, b2]), Y = v3.norm([-b2, 0, a]), Z = v3.cross(D, Y);
    const place = (o, Dd, Yy) => { const Zz = v3.cross(Dd, Yy); placeMesh(B, mesh.rest, o, Dd, Yy, Zz); placeMesh(B, mesh.blade, o, Dd, Yy, Zz, null); };
    if (kind === 'db') { const D2 = v3.norm([-a, 0, b2]), Y2 = v3.norm([-b2, 0, -a]); place([-0.28, 0, 0], D, Y); place([0.28, 0, 0], D2, Y2); }
    else place([0, 0, 0], D, Y); void Z;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const buf of [B.out, B.plain, B.trans]) { const A = buf.a; for (let i = 0; i < buf.n; i++) { const k = i * FV, sx = A[k], sy = A[k + 1] * K - A[k + 2]; if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy; } }
    if (!(x1 > x0)) return null;
    const keep = { x: cam.x, y: cam.y, S: cam.S, sx: cam.sx, sy: cam.sy };
    const S = Math.min((w * 0.84) / (x1 - x0), (h * 0.84) / (y1 - y0));
    cam.S = S; cam.x = (x0 + x1) / 2; cam.y = (y0 + y1) / 2 / K; cam.sx = cam.sy = 0;
    let out = null;
    try {
      const mode = GLM.mode; GLM.mode = null;
      const r = glRender(B, { bias: 0.002, inf: Math.max(0.006, 1.6 / S) }); GLM.mode = mode;
      if (r) { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'); const [rx, ry, rw, rh] = r; const ox = VW / 2 - w / 2, oy = VH / 2 - h / 2; g.drawImage(GL.c, rx * DPR, ry * DPR, rw * DPR, rh * DPR, (rx - ox) * 2, (ry - oy) * 2, rw * 2, rh * 2); out = c; }
    } finally { Object.assign(cam, keep); }
    return (WICON[key] = out);
  } catch (e) { console.error(e); return null; }
}
const _drawWeaponIconI = drawWeaponIcon;
drawWeaponIcon = function (g, kind, tier, w, h, glow, node) {
  const nd = node || (typeof tier === 'string' ? tier : tier ? HE_KEYS[tier - 1] + '1' : 'g1');
  const ic = weaponIcon3D(kind, nd, Math.min(w, 520), Math.min(h, 320));
  if (ic) { g.clearRect(0, 0, w, h); g.drawImage(ic, 0, 0, w, h); return; }
  _drawWeaponIconI(g, kind, typeof tier === 'number' ? tier : 0, w, h, glow);
};
paintHubCanvases = function () {
  for (const c of UI.el.querySelectorAll('canvas[data-w]')) drawWeaponIcon(c.getContext('2d'), c.dataset.w, c.dataset.node || +c.dataset.t, c.width, c.height, null, c.dataset.node);
  for (const c of UI.el.querySelectorAll('canvas[data-map]')) drawThumb(c.getContext('2d'), c.width, c.height, +c.dataset.map);
};
weaponCanvasHTML = function (k, t, cls = 'wcv') { return `<canvas class="${cls}" data-w="${k}" data-t="${typeof t === 'number' ? t : 0}" ${typeof t === 'string' ? `data-node="${t}"` : ''} width="440" height="240"></canvas>`; };
// icon vũ khí trên các nút cây rèn + khung xem trước theo nút đang chọn
const _treeHTMLI = treeHTML;
treeHTML = function (kind) {
  let s = _treeHTMLI(kind);
  if (kind !== 'armor' && GL.ok && !GL.flat) s = s.replace(/onclick="HUB\.fsel='([a-z0-9]+)';showLobby\(\)" title="([^"]*)">\s*<i>[^<]*<\/i>/g, (m0, id, ti) => `onclick="HUB.fsel='${id}';showLobby()" title="${ti}"><canvas class="bico" data-w="${kind}" data-node="${id}" width="112" height="112"></canvas>`);
  return s;
};
const _hubForgeI = hubForge;
hubForge = function () {
  const k = HUB.ftab; let s = _hubForgeI();
  if (k !== 'armor') { const id = HUB.fsel || SAVE.equip.wn[k]; s = s.replace(/<canvas class="wcv" data-w="[a-z]+" data-t="\d+" *width="440" height="240"><\/canvas>/, weaponCanvasHTML(k, id)); }
  return s;
};
// ô vũ khí trên thanh HUD dùng icon 3D
const _drawHunterPanelI = drawHunterPanel;
drawHunterPanel = function () {
  _drawHunterPanelI();
  const st = P.st, ic = weaponIcon3D(st.weapon, st.wnode || 'g1', 112, 112, true); if (!ic) return;
  const ph = 140, x = 14, y = VH - ph - 14, ex = x + 54, ey = y + 62, er = 36;
  ctx.save(); ctx.beginPath(); ctx.arc(ex, ey, er - 7, 0, TAU); ctx.clip();
  const g = ctx.createRadialGradient(ex, ey - 6, 2, ex, ey, er); const hc = st.elem && EL_COL[st.elem] ? EL_COL[st.elem] : '#8a7a62'; g.addColorStop(0, rgba(hc, 0.45)); g.addColorStop(1, '#120c08'); ctx.fillStyle = g; ctx.fillRect(ex - er, ey - er, er * 2, er * 2);
  ctx.drawImage(ic, ex - er + 5, ey - er + 5, (er - 5) * 2, (er - 5) * 2);
  if (P.state === 'charge') { const lv = P.charge >= 90 ? 3 : P.charge >= 60 ? 2 : P.charge >= 30 ? 1 : 0; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(CHARGE_COL[lv], 0.25); ctx.fillRect(ex - er, ey - er, er * 2, er * 2); }
  ctx.restore();
};
function warmWeaponIcon() { if (P && P.st) setTimeout(() => { try { weaponIcon3D(P.st.weapon, P.st.wnode || 'g1', 112, 112); } catch (e) { } }, 0); }
const _enterHubI = enterHub; enterHub = function () { _enterHubI(); warmWeaponIcon(); };
const _startRunI = startRun; startRun = function (...a) { _startRunI(...a); warmWeaponIcon(); };
// kết quả / thất bại dùng thẻ vật phẩm
const _showResultsI = showResults;
showResults = function () { _showResultsI(); itemizeUI(); };
const _showDeathI = showDeath;
showDeath = function () { _showDeathI(); itemizeUI(); };
function itemizeUI() { for (const s of UI.el.querySelectorAll('span.mat')) { const m = /^(.*) ×(\d+)$/.exec(s.textContent); if (m && MAT_INFO[m[1]]) s.outerHTML = matChip(m[1], '×' + m[2]); } }

(function () {
  const css = `
.ichip{display:inline-flex;align-items:center;gap:6px;background:linear-gradient(90deg,color-mix(in srgb,var(--rc) 18%,#1a120b),#1a120b);border:1px solid color-mix(in srgb,var(--rc) 55%,#2a1e14);border-radius:8px;padding:3px 9px 3px 3px;font-size:12px;line-height:1.2}
.ichip img{width:30px;height:30px;border-radius:6px;flex:none}.ichip b{font-weight:600;color:#f0e2c8}.ichip em{font-style:normal;font-weight:800;font-variant-numeric:tabular-nums;color:var(--rc)}
.ichip.ok em{color:#9fe08a}.ichip.no em{color:#ff9a8a}.ichip.no{filter:saturate(.75)}
.rec .ichip,.fdet .rec .ichip{background:linear-gradient(90deg,color-mix(in srgb,var(--rc) 18%,#1a120b),#1a120b);padding:3px 9px 3px 3px}
.modal .mats{gap:8px}
.rleg{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12px;color:var(--mute);margin-bottom:12px}.rleg span{display:flex;align-items:center;gap:6px}.rleg i{width:12px;height:12px;border-radius:3px;display:inline-block}
.sg2{background:#1a120b;border:1px solid #3a2a1c;border-radius:12px;padding:12px;margin-bottom:12px}
.sgh{display:flex;gap:12px;align-items:center;margin-bottom:10px}.sgh canvas{width:120px;height:58px;border-radius:7px}
.sgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
.islot{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;text-align:center;padding:6px 4px 8px;border-radius:10px;background:#120c08;border:1px solid color-mix(in srgb,var(--rc) 35%,#2a1e14)}
.islot img{width:68px;height:68px;filter:drop-shadow(0 3px 4px #000)}.islot b{font-size:11.5px;line-height:1.25;color:#f0e2c8;font-weight:600}.islot small{font-size:10px;color:var(--rc);font-weight:700;letter-spacing:.04em;text-transform:uppercase}
.islot .icnt{position:absolute;top:58px;right:14px;min-width:24px;padding:1px 6px;border-radius:9px;background:#0c0806;border:1.5px solid var(--rc);font-weight:800;font-size:12px;color:#fff}
.islot.zero{opacity:.38;filter:grayscale(.7)}
.dgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}
.dish{position:relative;display:grid;grid-template-columns:84px 1fr;gap:10px;align-items:center;text-align:left;background:#1b130c;border:2px solid #3a2a1c;padding:8px 12px 8px 6px;border-radius:12px}
.dish>img{width:84px;height:84px;filter:drop-shadow(0 4px 5px #000)}.dish>div>b{display:block;font-family:"Barlow Condensed",sans-serif;font-size:19px}.dish>div>span{display:block;font-size:12.5px;color:var(--mute);margin:2px 0 6px}
.dish.on{border-color:var(--brass);background:linear-gradient(180deg,#3a2a14,#1b130c);box-shadow:0 0 18px -6px var(--brass)}.dish.dim{opacity:.5}
.dish>em{position:absolute;top:8px;right:10px;font-style:normal;font-size:11px;font-weight:800;color:var(--brass);text-transform:uppercase;letter-spacing:.06em}
.pot2{display:grid;grid-template-columns:auto 1fr auto;gap:16px;align-items:center;background:#1b130c;border:2px solid #3a2a1c;border-radius:12px;padding:12px 14px}
.pots{display:flex;gap:2px}.pots img{width:44px;height:44px}.pots .add{filter:drop-shadow(0 0 6px #ff6a8a)}.pots .empty{opacity:.22;filter:grayscale(1)}
.pot2 b{display:block;font-size:15px}.pot2 span{font-size:12.5px;color:var(--mute)}
.card2{display:flex;flex-direction:column;align-items:center;gap:4px;width:210px;min-height:250px;padding:14px 12px;text-align:center;border-radius:14px;border:2px solid color-mix(in srgb,var(--rc) 60%,#3a2a1c);
  background:radial-gradient(ellipse at 50% 20%,color-mix(in srgb,var(--rc) 26%,#22180f),#140e09 70%);box-shadow:0 10px 30px #0008,inset 0 0 0 1px rgba(255,255,255,.04);transition:transform .15s,box-shadow .15s}
.card2:hover{transform:translateY(-4px);box-shadow:0 14px 34px #000a,0 0 24px -6px var(--rc)}
.card2 img{width:88px;height:88px}.card2 em{font-style:normal;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--rc)}
.card2 b{font-family:"Barlow Condensed",sans-serif;font-size:22px;color:#fff2d8}.card2 span{font-size:12.5px;color:#cbb898;line-height:1.45}
.boonm .row{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:12px}.boonm{max-width:min(760px,94vw)}
.have{display:flex;gap:4px;justify-content:center;margin-top:14px}.have img{width:36px;height:36px}
.bnode .bico{width:118%;height:118%;margin:-9%;pointer-events:none;filter:drop-shadow(0 2px 2px #000)}
`;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
})();
