// =====================================================================
//  MÔI TRƯỜNG NÂNG CẤP: SA MẠC · NÚI BĂNG · NÚI LỬA  +  SÀN ĐẤU RIÊNG TỪNG BOSS
//  Vẽ một lần vào canvas nền/vách/tiền cảnh (như map rừng): nhiều lớp, tông trung tính
//  có chiều sâu, chi tiết kể chuyện (xương, dấu cào, dòng dung nham...) theo chất boss.
// =====================================================================
Object.assign(THEME[1], { bg: '#24140a', base: ['#a87c48', '#8e663a'], blot: ['#b98c52', '#9a7040', '#c69a5c', '#82602f', '#ad7e46'], out: 'rgba(36,18,6,0.6)', ray: '255,214,150', vign: '50,22,4' });
Object.assign(THEME[2], { bg: '#121e2a', base: ['#a7b9c8', '#93a8ba'], blot: ['#bccbd8', '#8ea4b8', '#d2dde6', '#7f97ad', '#a9bccb'], out: 'rgba(10,24,40,0.6)', ray: '200,230,255', vign: '8,22,44' });
Object.assign(THEME[3], { bg: '#0e0806', base: ['#2a201c', '#1e1714'], blot: ['#382b26', '#1c1512', '#43342d', '#2a1e1a', '#4a2a1e'], out: 'rgba(0,0,0,0.6)', vign: '70,12,0' });
const APEX_KEYS = ['sylvaroth', 'karkadonn', 'glaciavern', 'ignis', 'thalassor'], MINI_KEYS = ['ape', 'centipede', 'wolf', 'turtle', 'eel'];
function arenaKey() { if (W.kind === 'apex') return APEX_KEYS[W.map.idx]; if (W.kind === 'mini') return MINI_KEYS[W.map.idx]; return null; }

// ---------------- tiện ích vẽ ----------------
function polyG(g, pts, fill, stroke, lw) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke(); } }
function jag(R, cx, cy, r, n, sq = 1, j = 0.35) { const p = []; for (let k = 0; k < n; k++) { const a = (k / n) * TAU + R() * 0.25; const d = r * (1 - j / 2 + R() * j); p.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d * sq]); } return p; }
function softBlob(g, x, y, rx, ry, col, a, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, ry / rx); const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); }
function crackNet(g, R, x, y, len, a, col, w, depth = 2) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); let cx = x, cy = y; for (let s = 0; s < len; s += 7) { a += (R() - 0.5) * 0.8; cx += Math.cos(a) * 7; cy += Math.sin(a) * 7; g.lineTo(cx, cy); if (depth > 0 && R() < 0.08) { g.stroke(); crackNet(g, R, cx, cy, len * 0.45, a + (R() < 0.5 ? 0.9 : -0.9), col, w * 0.6, depth - 1); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(cx, cy); } } g.stroke(); }
// xương sườn (lồng ngực) nằm nghiêng, nửa vùi
function ribcage(g, R, x, y, s, ang, bone = '#e6dcc4') {
  g.save(); g.translate(x, y); g.rotate(ang); g.lineCap = 'round';
  const spine = []; for (let i = 0; i <= 8; i++) spine.push([i * s * 0.32 - s * 1.3, Math.sin(i * 0.5) * s * 0.06]);
  g.strokeStyle = 'rgba(30,20,10,0.45)'; g.lineWidth = s * 0.18; g.beginPath(); spine.forEach((p, i) => (i ? g.lineTo(p[0] + 3, p[1] + 4) : g.moveTo(p[0] + 3, p[1] + 4))); g.stroke();
  for (let i = 1; i < 8; i++) { const [px, py] = spine[i]; const L = s * (1.15 - Math.abs(i - 3) * 0.12); for (const sd of [-1, 1]) { g.strokeStyle = 'rgba(30,20,10,0.4)'; g.lineWidth = s * 0.13; g.beginPath(); g.moveTo(px + 3, py + 4); g.quadraticCurveTo(px + sd * 2 + 3, py + sd * L * 0.8 + 4, px - s * 0.35 + 3, py + sd * L + 4); g.stroke(); g.strokeStyle = '#3a2c1c'; g.lineWidth = s * 0.12; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + sd * 2, py + sd * L * 0.8, px - s * 0.35, py + sd * L); g.stroke(); g.strokeStyle = bone; g.lineWidth = s * 0.08; g.stroke(); } }
  g.strokeStyle = '#3a2c1c'; g.lineWidth = s * 0.16; g.beginPath(); spine.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.strokeStyle = bone; g.lineWidth = s * 0.1; g.stroke();
  for (const [px, py] of spine) { g.fillStyle = bone; g.beginPath(); g.arc(px, py, s * 0.08, 0, TAU); g.fill(); g.strokeStyle = '#3a2c1c'; g.lineWidth = 1.5; g.stroke(); }
  g.restore();
}
// sọ thú lớn có sừng (nhìn từ trên)
function beastSkull(g, x, y, s, ang, bone = '#e6dcc4', horn = true) {
  g.save(); g.translate(x, y); g.rotate(ang);
  softBlob(g, 4, 6, s * 1.4, s * 0.9, '#140c06', 0.5);
  const pts = [[-s * 0.9, -s * 0.5], [-s * 0.2, -s * 0.62], [s * 0.6, -s * 0.38], [s * 1.15, -s * 0.16], [s * 1.2, s * 0.16], [s * 0.6, s * 0.38], [-s * 0.2, s * 0.62], [-s * 0.9, s * 0.5], [-s * 1.05, 0]];
  polyG(g, pts, bone, '#3a2c1c', 3);
  g.fillStyle = 'rgba(120,96,64,0.35)'; g.beginPath(); g.ellipse(-s * 0.2, s * 0.15, s * 0.7, s * 0.35, 0, 0, TAU); g.fill();
  for (const sd of [-1, 1]) { g.fillStyle = '#1a120a'; g.beginPath(); g.ellipse(s * 0.15, sd * s * 0.34, s * 0.2, s * 0.13, sd * 0.3, 0, TAU); g.fill(); }
  g.fillStyle = '#1a120a'; g.beginPath(); g.ellipse(s * 0.95, 0, s * 0.12, s * 0.07, 0, 0, TAU); g.fill();
  if (horn) { polyG(g, [[s * 0.75, -s * 0.12], [s * 2.0, -s * 0.05], [s * 0.75, s * 0.12]], '#c8b890', '#3a2c1c', 2.5); for (const sd of [-1, 1]) polyG(g, [[-s * 0.7, sd * s * 0.4], [-s * 1.3, sd * s * 1.25], [-s * 0.45, sd * s * 0.55]], '#b8a880', '#3a2c1c', 2.5); }
  g.restore();
}
// dải dung nham chảy: viền đen nguội, lõi cam, đường sáng, mảng vỏ nổi
function lavaPath(g, R, pts, w) {
  const path = () => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [col, lw] of [['rgba(255,90,10,0.18)', w * 3.2], ['#120806', w * 1.45], ['#7a1e06', w * 1.15], ['#e0480e', w * 0.9], ['#ff8a2a', w * 0.55], ['#ffd27a', w * 0.18]]) { path(); g.strokeStyle = col; g.lineWidth = lw; g.stroke(); }
  for (let i = 1; i < pts.length - 1; i++) if (R() < 0.55) { const [x, y] = pts[i]; const p = jag(R, x + (R() - 0.5) * w * 0.4, y + (R() - 0.5) * w * 0.3, w * (0.18 + R() * 0.18), 6, 0.7, 0.5); polyG(g, p, '#2a1410', '#120806', 1.5); }
}
function wander(R, x, y, a, len, step, turn) { const p = [[x, y]]; for (let s = 0; s < len; s += step) { a += (R() - 0.5) * turn; x += Math.cos(a) * step; y += Math.sin(a) * step; p.push([x, y]); } return p; }
// đá tầng (sa thạch) nhô lên: khối đa giác có vân tầng
function strataRock(g, R, x, y, r, cols) {
  softBlob(g, x + r * 0.3, y + r * 0.35, r * 1.3, r * 0.8, '#1a0c04', 0.55);
  const p = jag(R, x, y, r, 8, 0.72, 0.45); polyG(g, p, cols[0], '#3a1e0c', 2.5);
  g.save(); g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.clip();
  for (let k = -3; k < 4; k++) { g.strokeStyle = k % 2 ? cols[1] : cols[2]; g.lineWidth = r * 0.14; g.beginPath(); g.moveTo(x - r * 1.2, y + k * r * 0.22); g.quadraticCurveTo(x, y + k * r * 0.22 - r * 0.12, x + r * 1.2, y + k * r * 0.22 + r * 0.05); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(x + r * 0.35, y + r * 0.3, r * 0.9, r * 0.5, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,240,200,0.22)'; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.35, r * 0.6, r * 0.22, -0.2, 0, TAU); g.fill();
  g.restore();
}

// ---------------- NỀN ----------------
function groundDesert(g, R, c, X, Y, ppm, A, deep) {
  // đụn cát lớn: dải sáng/tối chéo theo hướng gió
  for (let i = 0; i < A * 0.02; i++) { const x = R() * c.width, y = R() * c.height, rx = (3 + R() * 6) * ppm; softBlob(g, x, y, rx, rx * 0.35, '#e8c88a', 0.22, -0.35); softBlob(g, x + rx * 0.25, y + rx * 0.22, rx * 0.9, rx * 0.25, '#4a2c10', 0.22, -0.35); }
  // gợn gió dày, cong
  for (let i = 0; i < A * 1.6; i++) { const x = R() * c.width, y = R() * c.height, L = (1 + R() * 2.2) * ppm, amp = 1.5 + R() * 2.5; for (const [col, dy] of [['rgba(70,40,14,0.32)', 2.2], ['rgba(255,226,170,0.28)', 0]]) { g.strokeStyle = col; g.lineWidth = 1.4; g.beginPath(); for (let t = 0; t <= L; t += 4) { const yy = y + dy + Math.sin(t / 10) * amp - t * 0.18; if (t === 0) g.moveTo(x + t, yy); else g.lineTo(x + t, yy); } g.stroke(); } }
  // mảng đất sét khô nứt nẻ (ô đa giác)
  for (let i = 0; i < A * (deep ? 0.012 : 0.007); i++) {
    const cx = R() * c.width, cy = R() * c.height, rr = (1.5 + R() * 2.5) * ppm;
    softBlob(g, cx, cy, rr * 1.2, rr * 0.8, deep ? '#5a2410' : '#6a4422', 0.45);
    for (let k = 0; k < 14; k++) { const a = R() * TAU, d = Math.sqrt(R()) * rr; const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.7; const p = jag(R, x, y, (0.28 + R() * 0.22) * ppm, 6, 0.75, 0.3); polyG(g, p, deep ? (R() < 0.5 ? '#9a4a2a' : '#8a4024') : R() < 0.5 ? '#b08454' : '#a27848', deep ? '#3a160a' : '#4a2c14', 2); g.fillStyle = 'rgba(255,230,190,0.18)'; g.beginPath(); g.ellipse(x - 3, y - 3, 6, 2.5, -0.3, 0, TAU); g.fill(); }
  }
  // đá tầng, sỏi
  for (let i = 0; i < A * 0.008; i++) strataRock(g, R, R() * c.width, R() * c.height, (0.4 + R() * 0.7) * ppm, deep ? ['#9a5034', '#7a3a24', '#b8603a'] : ['#b8844e', '#9a6a3c', '#cc9a60']);
  for (let i = 0; i < A * 0.05; i++) stoneG(g, R() * c.width, R() * c.height, (0.1 + R() * 0.25) * ppm, deep ? '#8a5a3a' : '#9e7a50', { rot: R() });
  // xương thú vùi cát
  for (let i = 0; i < A * 0.0025; i++) ribcage(g, R, R() * c.width, R() * c.height, (0.6 + R() * 0.6) * ppm, R() * TAU);
  for (let i = 0; i < A * 0.002; i++) beastSkull(g, R() * c.width, R() * c.height, (0.35 + R() * 0.3) * ppm, R() * TAU, '#e0d4ba', R() < 0.6);
  // bụi gai khô
  for (let i = 0; i < A * 0.04; i++) { const x = R() * c.width, y = R() * c.height; g.lineCap = 'round'; for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.4, L = 5 + R() * 9; g.strokeStyle = '#2a1608'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); g.strokeStyle = R() < 0.5 ? '#7a5a2a' : '#94703a'; g.lineWidth = 1.3; g.stroke(); } }
}
function groundIce(g, R, c, X, Y, ppm, A, deep) {
  // gió thổi tuyết thành vệt dài + bóng xanh
  for (let i = 0; i < A * 0.05; i++) { const x = R() * c.width, y = R() * c.height, rx = (1.5 + R() * 4) * ppm; softBlob(g, x + rx * 0.08, y + rx * 0.1, rx, rx * 0.22, '#4a6a8a', 0.22, 0.25); softBlob(g, x, y, rx, rx * 0.2, '#f4f8fb', 0.55, 0.25); }
  // mặt băng sông băng: tảng trong suốt xanh sâu, nứt trắng, mép tuyết
  for (let i = 0; i < A * (deep ? 0.012 : 0.008); i++) {
    const x = R() * c.width, y = R() * c.height, r = (1.2 + R() * 2.6) * ppm; const p = jag(R, x, y, r, 9, 0.62, 0.4);
    polyG(g, p, deep ? '#3e6a8e' : '#5e8eb2', null);
    g.save(); g.beginPath(); p.forEach((q, k) => (k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.clip();
    softBlob(g, x - r * 0.2, y - r * 0.15, r * 0.9, r * 0.5, '#bfe6ff', 0.45); softBlob(g, x + r * 0.3, y + r * 0.2, r * 0.8, r * 0.4, '#1a3a5a', 0.5);
    for (let k = 0; k < 4; k++) crackNet(g, R, x + (R() - 0.5) * r, y + (R() - 0.5) * r * 0.5, r * 1.2, R() * TAU, 'rgba(240,250,255,0.75)', 1.6);
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3; for (let k = 0; k < 3; k++) { const xx = x + (R() - 0.5) * r, yy = y + (R() - 0.5) * r * 0.4; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + r * 0.35, yy - r * 0.1); g.stroke(); }
    g.restore();
    g.strokeStyle = '#f4f8fb'; g.lineWidth = 5; g.beginPath(); p.forEach((q, k) => (k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.stroke(); g.strokeStyle = '#6a8aa8'; g.lineWidth = 1.5; g.stroke();
  }
  if (deep) for (let i = 0; i < A * 0.008; i++) crackNet(g, R, R() * c.width, R() * c.height, (2 + R() * 3) * ppm, R() * TAU, 'rgba(120,230,255,0.85)', 2.2);
  // đá đen phủ tuyết, cỏ đông cứng, dấu chân
  for (let i = 0; i < A * 0.012; i++) stoneG(g, R() * c.width, R() * c.height, (0.25 + R() * 0.5) * ppm, '#4e5e6e', { cap: 'rgba(244,248,251,0.97)', rot: R() * 0.5 });
  for (let i = 0; i < A * 0.05; i++) { const x = R() * c.width, y = R() * c.height; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (R() - 0.5) * 1.6; g.strokeStyle = R() < 0.5 ? '#7a8a6a' : '#5a6a5a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (5 + R() * 6), y + Math.sin(a) * (5 + R() * 6)); g.stroke(); } g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(x, y - 1, 5, 2, 0, 0, TAU); g.fill(); }
  for (let i = 0; i < A * 0.004; i++) { let x = R() * c.width, y = R() * c.height, a = R() * TAU; for (let k = 0; k < 8; k++) { x += Math.cos(a) * 14; y += Math.sin(a) * 14; a += (R() - 0.5) * 0.4; g.fillStyle = 'rgba(70,100,130,0.35)'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(x + Math.cos(a + Math.PI / 2) * sd * 5, y + Math.sin(a + Math.PI / 2) * sd * 5, 4, 2.5, a, 0, TAU); g.fill(); } } }
  g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < A * 0.4; i++) { const x = R() * c.width, y = R() * c.height; g.fillRect(x, y, 1.6, 1.6); }
}
function groundVolcano(g, R, c, X, Y, ppm, A, deep) {
  // nền bazan lục giác + tro
  const hs = 1.25 * ppm;
  for (let row = 0; row * hs * 0.86 < c.height + hs; row++) for (let col = 0; col * hs * 1.5 < c.width + hs; col++) {
    const x = col * hs * 1.5 + (row % 2 ? hs * 0.75 : 0), y = row * hs * 0.86; if (R() < 0.3) continue;
    const p = []; for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; p.push([x + Math.cos(a) * hs * 0.7, y + Math.sin(a) * hs * 0.6]); }
    polyG(g, p, rgba(R() < 0.5 ? '#3a2e29' : '#2e2420', 0.8), '#0c0806', 2.2);
    g.strokeStyle = 'rgba(130,100,86,0.3)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p[3][0], p[3][1]); g.lineTo(p[4][0], p[4][1]); g.lineTo(p[5][0], p[5][1]); g.stroke();
  }
  for (let i = 0; i < A * 0.05; i++) softBlob(g, R() * c.width, R() * c.height, (1 + R() * 3) * ppm, (0.6 + R() * 1.5) * ppm, R() < 0.6 ? '#6a625c' : '#1a1210', 0.28);
  // dung nham nguội dạng dây thừng (xoáy)
  for (let i = 0; i < A * 0.006; i++) { const x = R() * c.width, y = R() * c.height, r = (0.8 + R() * 1.4) * ppm; for (let k = 0; k < 6; k++) { g.strokeStyle = k % 2 ? 'rgba(20,12,10,0.7)' : 'rgba(90,70,60,0.45)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y + k * 5, r - k * 4, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); } }
  // khe nứt dung nham phát sáng
  const nC = A * (deep ? 0.045 : 0.025);
  for (let i = 0; i < nC; i++) { const p = wander(R, R() * c.width, R() * c.height, R() * TAU, (1 + R() * 3) * ppm, 8, 0.9); g.lineCap = 'round'; for (const [col, w] of [['rgba(255,90,16,0.28)', 8], ['#ff6a1a', 2.6], ['#ffd27a', 1]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); p.forEach((q, k) => (k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); } }
  // vũng magma nhỏ có vỏ nguội
  for (let i = 0; i < A * (deep ? 0.005 : 0.003); i++) { const x = R() * c.width, y = R() * c.height, r = (0.35 + R() * 0.5) * ppm; softBlob(g, x, y, r * 2.2, r * 1.4, '#ff5a10', 0.45); const p = jag(R, x, y, r, 9, 0.62, 0.3); polyG(g, p, '#ff8a2e', '#2a1008', 3); softBlob(g, x - r * 0.15, y - r * 0.1, r * 0.6, r * 0.3, '#ffe08a', 0.9); for (let k = 0; k < 3; k++) polyG(g, jag(R, x + (R() - 0.5) * r, y + (R() - 0.5) * r * 0.5, r * 0.22, 5, 0.7), '#3a1a10', '#120806', 1.2); }
  // mảnh hắc diện thạch
  for (let i = 0; i < A * 0.03; i++) { const x = R() * c.width, y = R() * c.height, s = (0.12 + R() * 0.25) * ppm, a = R() * TAU; polyG(g, [[x + Math.cos(a) * s * 1.6, y + Math.sin(a) * s], [x + Math.cos(a + 2.2) * s, y + Math.sin(a + 2.2) * s * 0.7], [x + Math.cos(a + 3.9) * s, y + Math.sin(a + 3.9) * s * 0.7]], '#0e0a12', '#000', 1.2); g.strokeStyle = 'rgba(180,170,220,0.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * s * 1.2, y + Math.sin(a) * s * 0.8); g.stroke(); }
  for (let i = 0; i < A * 0.0015; i++) beastSkull(g, R() * c.width, R() * c.height, (0.3 + R() * 0.25) * ppm, R() * TAU, '#6a5a50', R() < 0.5);
  for (let i = 0; i < A * 0.02; i++) stoneG(g, R() * c.width, R() * c.height, (0.15 + R() * 0.35) * ppm, '#3e3430', { rot: R() });
}

// ---------------- SÀN ĐẤU RIÊNG TỪNG BOSS ----------------
function arenaDecor(g, R, c, X, Y, ppm, key) {
  const aw = W.aw, ah = W.ah, cx = X(0), cy = Y(0), rx = (aw / 2) * ppm, ry = (ah / 2) * ppm;
  const edge = (k, n, inset = 0.88) => { const a = (k / n) * TAU + R() * 0.2; return [cx + Math.cos(a) * rx * inset, cy + Math.sin(a) * ry * inset, a]; };
  switch (key) {
    case 'sylvaroth': { // rừng cổ thụ hoa phát quang: vòng rễ khổng lồ ôm sân, thảm hoa, vũng bào tử
      for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU + R() * 0.2; drawRootPath(g, R, X, Y, ppm, Math.cos(a) * aw * 0.52, Math.sin(a) * ah * 0.52, a + Math.PI + (R() - 0.5) * 0.8, 2 + R() * 4, 0.55 + R() * 0.25); }
      for (let k = 0; k < 6; k++) { const [x, y] = edge(k, 6, 0.7); softBlob(g, x, y, 2.6 * ppm, 1.8 * ppm, '#b86bff', 0.22); for (let i = 0; i < 14; i++) { const a = R() * TAU, d = R() * 1.8 * ppm; const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.7; for (let p = 0; p < 5; p++) { const pa = (p / 5) * TAU; g.fillStyle = R() < 0.5 ? '#e87ac4' : '#c24f9e'; g.beginPath(); g.ellipse(px + Math.cos(pa) * 4, py + Math.sin(pa) * 3, 4, 2, pa, 0, TAU); g.fill(); } g.fillStyle = '#fff6a0'; g.beginPath(); g.arc(px, py, 1.8, 0, TAU); g.fill(); } }
      for (let i = 0; i < 260; i++) { g.fillStyle = rgba(R() < 0.5 ? '#ff8ad8' : '#e87ac4', 0.75); g.beginPath(); g.ellipse(R() * c.width, R() * c.height, 3, 1.5, R() * TAU, 0, TAU); g.fill(); }
      break;
    }
    case 'ape': { // đền cổ đổ nát: sàn đá lát rêu giữa sân, phiến đá vỡ, dây leo
      const tile = 1.3 * ppm;
      for (let yy = -ry * 0.55; yy < ry * 0.55; yy += tile) for (let xx = -rx * 0.55; xx < rx * 0.55; xx += tile) { if ((xx * xx) / (rx * rx * 0.3) + (yy * yy) / (ry * ry * 0.3) > 1 || R() < 0.12) continue; const x = cx + xx + (R() - 0.5) * 4, y = cy + yy + (R() - 0.5) * 4; polyG(g, [[x + 2, y + 2], [x + tile - 2, y + 3], [x + tile - 3, y + tile - 2], [x + 3, y + tile - 3]], R() < 0.5 ? '#6a6a58' : '#5e5e4c', '#26261a', 2); g.fillStyle = 'rgba(96,146,58,0.6)'; g.beginPath(); g.ellipse(x + tile * (0.2 + R() * 0.6), y + tile * 0.85, tile * 0.35, tile * 0.12, 0, 0, TAU); g.fill(); if (R() < 0.3) crackNet(g, R, x + tile * 0.3, y + tile * 0.3, tile * 0.7, R() * TAU, 'rgba(20,20,10,0.7)', 1.5, 1); }
      for (let k = 0; k < 8; k++) { const [x, y, a] = edge(k, 8, 0.75); g.save(); g.translate(x, y); g.rotate(a); polyG(g, [[-ppm * 1.2, -ppm * 0.35], [ppm * 1.1, -ppm * 0.4], [ppm * 1.2, ppm * 0.3], [-ppm * 1.0, ppm * 0.4]], '#7a7a64', '#26261a', 2.5); g.fillStyle = 'rgba(96,146,58,0.7)'; g.fillRect(-ppm * 1.1, ppm * 0.15, ppm * 2.2, ppm * 0.2); g.restore(); }
      break;
    }
    case 'karkadonn': { // đấu trường cổ: vòng đá khắc, sọ tê giác khổng lồ + xương sườn, rãnh khoan sâu
      for (let k = 0; k < 40; k++) { const a = (k / 40) * TAU; const x = cx + Math.cos(a) * rx * 0.62, y = cy + Math.sin(a) * ry * 0.62; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); polyG(g, [[-ppm * 0.55, -ppm * 0.3], [ppm * 0.55, -ppm * 0.3], [ppm * 0.5, ppm * 0.32], [-ppm * 0.5, ppm * 0.32]], k % 2 ? '#9a7a54' : '#8a6c48', '#3a2412', 2); g.strokeStyle = 'rgba(58,36,18,0.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-ppm * 0.25, 0); g.lineTo(ppm * 0.25, 0); g.moveTo(0, -ppm * 0.15); g.lineTo(0, ppm * 0.15); g.stroke(); g.restore(); }
      beastSkull(g, cx - rx * 0.72, cy - ry * 0.55, 2.2 * ppm, 0.4, '#e0d4ba', true); ribcage(g, R, cx + rx * 0.68, cy + ry * 0.52, 2.0 * ppm, -0.5); ribcage(g, R, cx + rx * 0.7, cy - ry * 0.6, 1.4 * ppm, 0.8);
      for (let k = 0; k < 5; k++) { const p = wander(R, cx + (R() - 0.5) * rx, cy + (R() - 0.5) * ry, R() * TAU, (4 + R() * 6) * ppm, 10, 0.15); g.lineCap = 'round'; for (const [col, w] of [['rgba(40,20,8,0.55)', ppm * 0.7], ['rgba(70,40,16,0.6)', ppm * 0.45], ['rgba(255,200,140,0.18)', ppm * 0.1]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); } for (let i = 0; i < p.length; i += 3) stoneG(g, p[i][0] + (R() - 0.5) * ppm, p[i][1] + (R() - 0.5) * ppm * 0.6, (0.1 + R() * 0.15) * ppm, '#8a6a44', { rot: R() }); }
      break;
    }
    case 'centipede': { // tổ rết: hố đào, xác lột kitin, xoáy cát
      for (let k = 0; k < 7; k++) { const x = cx + (R() - 0.5) * rx * 1.5, y = cy + (R() - 0.5) * ry * 1.4, r = (0.8 + R() * 0.6) * ppm; softBlob(g, x, y, r * 2.2, r * 1.5, '#5a3a18', 0.55); for (let i = 0; i < 5; i++) { g.strokeStyle = i % 2 ? 'rgba(90,60,28,0.6)' : 'rgba(230,200,150,0.35)'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, r * (1.9 - i * 0.22), r * (1.25 - i * 0.15), 0, 0, TAU); g.stroke(); } const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, '#0c0602'); gr.addColorStop(1, '#3a220c'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 0.62, 0, 0, TAU); g.fill(); }
      for (let k = 0; k < 4; k++) { let x = cx + (R() - 0.5) * rx * 1.4, y = cy + (R() - 0.5) * ry * 1.2, a = R() * TAU; for (let i = 0; i < 7; i++) { g.save(); g.translate(x, y); g.rotate(a); polyG(g, [[-ppm * 0.35, -ppm * 0.45], [ppm * 0.35, -ppm * 0.42], [ppm * 0.38, ppm * 0.42], [-ppm * 0.32, ppm * 0.45]], i % 2 ? 'rgba(176,138,68,0.75)' : 'rgba(150,114,52,0.75)', '#3a2810', 1.8); g.restore(); x += Math.cos(a) * ppm * 0.62; y += Math.sin(a) * ppm * 0.62; a += (R() - 0.5) * 0.5; } }
      break;
    }
    case 'glaciavern': { // hồ băng trên đỉnh: mặt hồ đóng băng giữa sân, vân sương hình lông vũ, mảnh băng quanh bờ
      const lr = rx * 0.58, lry = ry * 0.58; const gr = g.createRadialGradient(cx, cy, 0, cx, cy, lr); gr.addColorStop(0, '#2a5a86'); gr.addColorStop(0.7, '#4a82ae'); gr.addColorStop(1, '#8ab8d8'); g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, lr, lry, 0, 0, TAU); g.fill();
      g.save(); g.beginPath(); g.ellipse(cx, cy, lr, lry, 0, 0, TAU); g.clip();
      for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + R() * 0.2; crackNet(g, R, cx, cy, Math.max(lr, lry) * 1.1, a, 'rgba(235,248,255,0.8)', 2.2); }
      for (let k = 0; k < 7; k++) { const x = cx + (R() - 0.5) * lr * 1.4, y = cy + (R() - 0.5) * lry * 1.4, a = R() * TAU, L = (1.5 + R() * 1.5) * ppm; g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); for (let i = 1; i < 10; i++) { const px = x + Math.cos(a) * L * i / 10, py = y + Math.sin(a) * L * i / 10, bl = L * 0.22 * (1 - i / 12); for (const sd of [-1, 1]) { g.lineWidth = 1; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a + sd * 0.7 + Math.PI) * bl, py + Math.sin(a + sd * 0.7 + Math.PI) * bl); g.stroke(); } } }
      softBlob(g, cx - lr * 0.3, cy - lry * 0.35, lr * 0.5, lry * 0.2, '#ffffff', 0.35);
      g.restore();
      g.strokeStyle = '#eef6fb'; g.lineWidth = 7; g.beginPath(); g.ellipse(cx, cy, lr, lry, 0, 0, TAU); g.stroke(); g.strokeStyle = '#5a86a8'; g.lineWidth = 2; g.stroke();
      for (let k = 0; k < 26; k++) { const a = (k / 26) * TAU + R() * 0.15, d = 1.02 + R() * 0.1; const x = cx + Math.cos(a) * lr * d, y = cy + Math.sin(a) * lry * d, s = (0.25 + R() * 0.35) * ppm; polyG(g, [[x - s, y + s * 0.3], [x - s * 0.2, y - s * 1.6], [x + s * 0.8, y + s * 0.2]], '#cfeeff', '#3a6a90', 2); polyG(g, [[x - s * 0.2, y - s * 1.6], [x + s * 0.8, y + s * 0.2], [x + s * 0.1, y + s * 0.3]], '#8ab8d8', null); }
      break;
    }
    case 'wolf': { // hang sói: xương con mồi, gạc nai, vết cào 3 vạch, lối mòn tuyết
      for (let k = 0; k < 10; k++) { const x = cx + (R() - 0.5) * rx * 1.6, y = cy + (R() - 0.5) * ry * 1.5; g.save(); g.translate(x, y); g.rotate(R() * TAU); g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.strokeStyle = 'rgba(40,60,80,0.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(-ppm * 0.6, (i - 1) * 9); g.quadraticCurveTo(0, (i - 1) * 9 - 6, ppm * 0.6, (i - 1) * 11); g.stroke(); g.strokeStyle = 'rgba(200,225,245,0.7)'; g.lineWidth = 1.5; g.stroke(); } g.restore(); }
      for (let k = 0; k < 9; k++) { const x = cx + (R() - 0.5) * rx * 1.5, y = cy + (R() - 0.5) * ry * 1.4; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a = R() * TAU, L = (0.4 + R() * 0.5) * ppm; g.strokeStyle = '#3a3428'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L * 0.7); g.stroke(); g.strokeStyle = '#e6dcc4'; g.lineWidth = 3.5; g.stroke(); g.fillStyle = '#e6dcc4'; g.beginPath(); g.arc(x + Math.cos(a) * L, y + Math.sin(a) * L * 0.7, 4, 0, TAU); g.fill(); } }
      for (let k = 0; k < 3; k++) { const x = cx + (R() - 0.5) * rx, y = cy + (R() - 0.5) * ry; g.strokeStyle = '#5a4430'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + ppm, y - ppm * 0.3); g.moveTo(x + ppm * 0.5, y - ppm * 0.15); g.lineTo(x + ppm * 0.7, y - ppm * 0.7); g.moveTo(x + ppm, y - ppm * 0.3); g.lineTo(x + ppm * 1.3, y - ppm * 0.8); g.stroke(); }
      break;
    }
    case 'ignis': { // hõm hoả sơn: vòng sông dung nham quanh sân, sọ quái thú cháy đen, gai hắc diện thạch, vệt cháy toả từ tâm
      for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; g.strokeStyle = 'rgba(10,4,2,0.35)'; g.lineWidth = (0.3 + R() * 0.5) * ppm; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + Math.cos(a) * rx * 0.08, cy + Math.sin(a) * ry * 0.08); g.lineTo(cx + Math.cos(a) * rx * (0.4 + R() * 0.3), cy + Math.sin(a) * ry * (0.4 + R() * 0.3)); g.stroke(); }
      const ring = []; for (let k = 0; k <= 60; k++) { const a = (k / 60) * TAU; const d = 1.06 + Math.sin(a * 5) * 0.03 + (R() - 0.5) * 0.02; ring.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d]); } lavaPath(g, R, ring, 1.1 * ppm);
      for (let k = 0; k < 4; k++) { const [x, y, a] = edge(k + 0.5, 4, 1.0); lavaPath(g, R, wander(R, x, y, a + Math.PI, (2 + R() * 2) * ppm, 10, 0.4), 0.35 * ppm); }
      beastSkull(g, cx + rx * 0.62, cy - ry * 0.58, 2.4 * ppm, 2.6, '#4a3e36', true);
      for (let k = 0; k < 8; k++) { const [x, y] = edge(k + 0.3, 8, 0.8); for (let i = 0; i < 3; i++) { const s = (0.3 + R() * 0.3) * ppm, ox = (R() - 0.5) * ppm, oy = (R() - 0.5) * ppm * 0.5; polyG(g, [[x + ox - s * 0.5, y + oy], [x + ox, y + oy - s * 2], [x + ox + s * 0.5, y + oy]], '#120c16', '#000', 1.5); g.strokeStyle = 'rgba(200,180,255,0.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + ox, y + oy - s * 1.8); g.lineTo(x + ox + s * 0.3, y + oy - s * 0.2); g.stroke(); } }
      break;
    }
    case 'turtle': { // cánh đồng mạch phun: lỗ phun hơi viền lưu huỳnh, ao magma, mảng nứt
      for (let k = 0; k < 9; k++) { const x = cx + (R() - 0.5) * rx * 1.6, y = cy + (R() - 0.5) * ry * 1.5, r = (0.5 + R() * 0.5) * ppm; softBlob(g, x, y, r * 2.4, r * 1.6, '#d8c040', 0.5); polyG(g, jag(R, x, y, r * 1.5, 11, 0.62, 0.45), 'rgba(190,170,60,0.55)', 'rgba(70,60,10,0.6)', 2); for (let i = 0; i < 8; i++) { const a2 = R() * TAU; stoneG(g, x + Math.cos(a2) * r * 1.2, y + Math.sin(a2) * r * 0.75, r * (0.12 + R() * 0.12), '#c8b040', { rot: R() }); } g.fillStyle = '#140a06'; g.beginPath(); g.ellipse(x, y, r * 0.7, r * 0.42, 0, 0, TAU); g.fill(); softBlob(g, x, y, r * 0.5, r * 0.3, '#ff6a1a', 0.6); }
      for (let k = 0; k < 4; k++) { const [x, y] = edge(k + 0.5, 4, 0.82); const r = (0.9 + R() * 0.5) * ppm; softBlob(g, x, y, r * 2.4, r * 1.5, '#ff5a10', 0.5); polyG(g, jag(R, x, y, r, 10, 0.6, 0.3), '#ff8a2e', '#2a1008', 3); softBlob(g, x, y, r * 0.6, r * 0.3, '#ffe08a', 0.9); }
      break;
    }
    case 'thalassor': { // vực sâu: khe vực tối cắt ngang, xương cá voi, cây phát quang như cần mồi
      const p = wander(R, cx - rx * 1.1, cy + (R() - 0.5) * ry * 0.4, 0, rx * 2.2, 14, 0.25); g.lineCap = 'round'; for (const [col, w] of [['rgba(0,0,0,0.55)', ppm * 1.6], ['#02080c', ppm * 0.9], ['rgba(40,200,180,0.25)', ppm * 0.12]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); }
      ribcage(g, R, cx - rx * 0.55, cy - ry * 0.55, 2.4 * ppm, 0.3, '#b8c8c0'); ribcage(g, R, cx + rx * 0.6, cy + ry * 0.5, 1.8 * ppm, 2.8, '#b8c8c0');
      for (let k = 0; k < 18; k++) { const x = cx + (R() - 0.5) * rx * 1.8, y = cy + (R() - 0.5) * ry * 1.7; softBlob(g, x, y, ppm * 0.8, ppm * 0.5, '#5affd8', 0.3); g.strokeStyle = '#0e3a40'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 8); g.quadraticCurveTo(x + 4, y, x, y - 8); g.stroke(); g.fillStyle = '#bffff0'; g.beginPath(); g.arc(x, y - 9, 3, 0, TAU); g.fill(); }
      break;
    }
    case 'eel': { // tàu đắm: ván sàn, cột buồm gãy, xích, san hô điện
      g.save(); g.translate(cx - rx * 0.4, cy - ry * 0.3); g.rotate(-0.35); for (let i = 0; i < 9; i++) { polyG(g, [[-ppm * 3, i * ppm * 0.5], [ppm * 3 - R() * ppm, i * ppm * 0.5], [ppm * 3 - R() * ppm, i * ppm * 0.5 + ppm * 0.45], [-ppm * 3, i * ppm * 0.5 + ppm * 0.45]], i % 2 ? '#4a3a2a' : '#3e3022', '#140c06', 2); for (let n = -2; n <= 2; n++) { g.fillStyle = '#7a6a4a'; g.fillRect(n * ppm * 1.2, i * ppm * 0.5 + 5, 3, 3); } } g.restore();
      g.strokeStyle = '#2a2018'; g.lineWidth = ppm * 0.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + rx * 0.2, cy + ry * 0.5); g.lineTo(cx + rx * 0.75, cy - ry * 0.1); g.stroke(); g.strokeStyle = '#5a4630'; g.lineWidth = ppm * 0.3; g.stroke();
      for (let i = 0; i < 20; i++) { const x = cx - rx * 0.7 + i * ppm * 0.4, y = cy + ry * 0.62 + Math.sin(i * 0.8) * 6; g.strokeStyle = '#3a3a40'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 6, 3.5, i % 2 ? 0 : Math.PI / 2, 0, TAU); g.stroke(); }
      for (let k = 0; k < 10; k++) { const x = cx + (R() - 0.5) * rx * 1.7, y = cy + (R() - 0.5) * ry * 1.6; softBlob(g, x, y, ppm * 0.9, ppm * 0.6, '#e8ff5a', 0.25); g.strokeStyle = '#e8ff5a'; g.lineWidth = 2.2; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.45; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.lineTo(x + Math.cos(a + 0.5) * 14, y + Math.sin(a + 0.5) * 14); g.stroke(); } }
      break;
    }
  }
}

// ---------------- VÁCH SAU ----------------
function cliffDesert(g, R, c, top, bot, ppm, deep) {
  // vách hẻm núi sa thạch: tầng đá lượn, rãnh xói, mỏm nhô đổ bóng, vòm đá + tượng cổ
  const sky = g.createLinearGradient(0, 0, 0, top); sky.addColorStop(0, '#e8a860'); sky.addColorStop(1, '#c87a40'); g.fillStyle = sky; g.fillRect(0, 0, c.width, top);
  for (let x = -40; x < c.width + 40; x += (2 + R() * 3) * ppm) { const w = (1.5 + R() * 2.5) * ppm, h = (0.8 + R() * 1.6) * ppm; polyG(g, [[x, top], [x + w * 0.15, top - h], [x + w * 0.85, top - h * (0.9 + R() * 0.2)], [x + w, top]], '#8a4a2a', '#4a2010', 2); g.fillStyle = 'rgba(255,200,140,0.25)'; g.fillRect(x + w * 0.15, top - h, w * 0.7, 4); }
  const bands = deep ? ['#a8502e', '#8a3e22', '#b8603a', '#94462a', '#c06a3e'] : ['#b8744a', '#a0623c', '#c8845a', '#945634', '#d0946a'];
  let y = top; while (y < bot) { const h = (0.18 + R() * 0.4) * ppm; g.fillStyle = bands[(R() * bands.length) | 0]; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= c.width; x += 16) g.lineTo(x, y + Math.sin(x / 80 + y * 0.05) * 4); g.lineTo(c.width, y + h); for (let x = c.width; x >= 0; x -= 16) g.lineTo(x, y + h + Math.sin(x / 90 + y * 0.07) * 4); g.closePath(); g.fill(); g.strokeStyle = 'rgba(60,24,8,0.45)'; g.lineWidth = 1.2; g.stroke(); y += h; }
  for (let i = 0; i < c.width / ppm * 1.2; i++) { const x = R() * c.width, w = 4 + R() * 10; const gr = g.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, 'rgba(40,14,4,0)'); gr.addColorStop(0.5, 'rgba(40,14,4,0.35)'); gr.addColorStop(1, 'rgba(40,14,4,0)'); g.fillStyle = gr; g.fillRect(x - w, top + R() * 10, w * 2, bot - top); }
  // mỏm nhô trên đỉnh vách đổ bóng xuống
  g.fillStyle = '#6a3018'; g.beginPath(); g.moveTo(0, top - 4); for (let x = 0; x <= c.width; x += 14) g.lineTo(x, top + 6 + Math.abs(Math.sin(x / 70)) * 10 + R() * 4); g.lineTo(c.width, top - 4); g.closePath(); g.fill();
  const sh = g.createLinearGradient(0, top, 0, top + ppm * 1.2); sh.addColorStop(0, 'rgba(20,6,0,0.55)'); sh.addColorStop(1, 'rgba(20,6,0,0)'); g.fillStyle = sh; g.fillRect(0, top, c.width, ppm * 1.2);
  // cổng vòm + tượng thần sừng tê giác tạc vào vách
  for (let x = R() * 4 * ppm + 2 * ppm; x < c.width - 2 * ppm; x += (7 + R() * 6) * ppm) {
    const w = 2.2 * ppm, h = (bot - top) * 0.78, y0 = bot - 6;
    if (R() < 0.5) { polyG(g, [[x - w * 0.6, y0], [x - w * 0.6, y0 - h * 0.6], [x, y0 - h], [x + w * 0.6, y0 - h * 0.6], [x + w * 0.6, y0]], '#1e0c04', '#4a2010', 3); g.strokeStyle = '#d8a070'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - w * 0.6, y0); g.lineTo(x - w * 0.6, y0 - h * 0.6); g.lineTo(x, y0 - h); g.lineTo(x + w * 0.6, y0 - h * 0.6); g.lineTo(x + w * 0.6, y0); g.stroke(); }
    else { const s = (bot - top) * 0.32; polyG(g, [[x - s * 0.7, y0], [x - s * 0.6, y0 - s * 1.6], [x, y0 - s * 2.1], [x + s * 0.6, y0 - s * 1.6], [x + s * 0.7, y0]], '#b07448', '#4a2010', 3); polyG(g, [[x - s * 0.12, y0 - s * 1.75], [x, y0 - s * 2.6], [x + s * 0.12, y0 - s * 1.75]], '#d8a878', '#4a2010', 2); for (const sd of [-1, 1]) { g.fillStyle = '#2a1006'; g.beginPath(); g.ellipse(x + sd * s * 0.22, y0 - s * 1.45, s * 0.1, s * 0.06, 0, 0, TAU); g.fill(); } }
  }
  for (let i = 0; i < c.width / ppm * 0.5; i++) { const x = R() * c.width, L = (0.4 + R() * 1.4) * ppm; g.strokeStyle = '#3a2410'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, top + 8); g.bezierCurveTo(x + 6, top + L * 0.4, x - 6, top + L * 0.7, x + 3, top + L); g.stroke(); }
}
function cliffIce(g, R, c, top, bot, ppm, deep) {
  const sky = g.createLinearGradient(0, 0, 0, top); sky.addColorStop(0, '#1a2e4a'); sky.addColorStop(1, '#4a6a8e'); g.fillStyle = sky; g.fillRect(0, 0, c.width, top);
  // dãy núi tuyết xa + rừng thông
  for (const [col, hMul, snow] of [['#5a7a9a', 1.0, '#e8f2f8'], ['#3e5a78', 0.7, '#cfe0ec']]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, top); for (let x = 0; x <= c.width; x += (1 + R() * 1.5) * ppm) g.lineTo(x, top - (0.6 + R() * 1.6) * ppm * hMul * (top / ppm / 2.2)); g.lineTo(c.width, top); g.closePath(); g.fill(); g.strokeStyle = snow; g.lineWidth = 3; g.stroke(); }
  for (let x = R() * ppm; x < c.width; x += (0.6 + R() * 1.1) * ppm) { const h = (1 + R() * 1.4) * ppm, w = h * 0.42, y0 = top + 4; polyG(g, [[x - w / 2, y0], [x, y0 - h], [x + w / 2, y0]], '#163a44', '#08181e', 1.5); polyG(g, [[x - w * 0.3, y0 - h * 0.45], [x, y0 - h], [x + w * 0.25, y0 - h * 0.5]], '#eef6fb', null); }
  // tường sông băng: tầng băng xanh, khe nứt sâu, lớp tuyết
  g.fillStyle = deep ? '#2a5a80' : '#4a7ea6'; g.fillRect(0, top, c.width, bot - top);
  let y = top; while (y < bot) { const h = (0.15 + R() * 0.35) * ppm; g.fillStyle = ['#5a90b8', '#6aa0c8', '#4a80a8', '#7ab0d4', '#3e6e96'][(R() * 5) | 0]; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= c.width; x += 18) g.lineTo(x, y + Math.sin(x / 60 + y) * 3); g.lineTo(c.width, y + h); for (let x = c.width; x >= 0; x -= 18) g.lineTo(x, y + h + Math.sin(x / 70 + y) * 3); g.closePath(); g.fill(); y += h; }
  for (let x = R() * ppm; x < c.width; x += (0.8 + R() * 1.6) * ppm) { const w = (0.12 + R() * 0.3) * ppm; const gr = g.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, 'rgba(10,30,60,0)'); gr.addColorStop(0.5, 'rgba(10,30,60,0.65)'); gr.addColorStop(1, 'rgba(10,30,60,0)'); g.fillStyle = gr; g.fillRect(x - w, top + R() * 20, w * 2, bot - top); g.strokeStyle = 'rgba(220,240,255,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - w, top + 20); g.lineTo(x - w * 0.6, bot - 10); g.stroke(); }
  // thác băng đông cứng
  for (let x = R() * 5 * ppm + ppm; x < c.width; x += (6 + R() * 6) * ppm) { const w = (0.8 + R() * 0.8) * ppm; const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#bfe6ff'); gr.addColorStop(0.5, '#f4fbff'); gr.addColorStop(1, '#8ac4e8'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, top); for (let yy = top; yy <= bot; yy += 10) g.lineTo(x + Math.sin(yy / 14) * 4, yy); g.lineTo(x + w + 6, bot); for (let yy = bot; yy >= top; yy -= 10) g.lineTo(x + w + Math.sin(yy / 12) * 4, yy); g.closePath(); g.fill(); g.strokeStyle = '#3a6a90'; g.lineWidth = 1.5; g.stroke(); }
  // mũ tuyết + cột băng rủ
  g.fillStyle = '#f2f8fc'; g.beginPath(); g.moveTo(0, top + 14); for (let x = 0; x <= c.width; x += 12) g.lineTo(x, top - 2 - Math.abs(Math.sin(x / 45)) * 10 - R() * 3); g.lineTo(c.width, top + 14); g.closePath(); g.fill(); g.strokeStyle = '#8ab0cc'; g.lineWidth = 2; g.stroke();
  for (let x = 0; x < c.width; x += 5 + R() * 14) { const L = (0.15 + R() * 0.9) * ppm; polyG(g, [[x - 3 - L * 0.06, top + 12], [x + 3 + L * 0.06, top + 12], [x, top + 12 + L]], '#e8f6ff', '#6a9ac0', 1); }
}
function cliffVolcano(g, R, c, top, bot, ppm, deep) {
  const sky = g.createLinearGradient(0, 0, 0, top); sky.addColorStop(0, '#1a0604'); sky.addColorStop(1, '#5a1a08'); g.fillStyle = sky; g.fillRect(0, 0, c.width, top);
  // núi lửa xa phun khói + đỉnh rực
  for (let x = R() * 6 * ppm; x < c.width; x += (8 + R() * 8) * ppm) { const w = (3 + R() * 2) * ppm, h = top * (0.6 + R() * 0.3); polyG(g, [[x - w, top], [x - w * 0.18, top - h], [x + w * 0.18, top - h], [x + w, top]], '#1a0e0a', '#000', 2); softBlob(g, x, top - h, w * 0.5, w * 0.25, '#ff6a1a', 0.6); for (let k = 0; k < 6; k++) softBlob(g, x + k * w * 0.18, top - h - k * h * 0.18, w * (0.3 + k * 0.08), w * 0.2, '#2a1a16', 0.6); }
  g.fillStyle = '#140e0c'; g.fillRect(0, top, c.width, bot - top);
  // cột bazan
  for (let x = -10; x < c.width;) { const w = (0.4 + R() * 0.45) * ppm, tY = top - R() * ppm * 0.9; g.fillStyle = R() < 0.5 ? '#2a221f' : '#231c1a'; g.fillRect(x, tY, w, bot - tY); g.fillStyle = '#3a302c'; g.fillRect(x, tY, w * 0.22, bot - tY); g.fillStyle = '#4a3e3a'; polyG(g, [[x, tY], [x + w * 0.5, tY - 6], [x + w, tY]], '#4a3e3a', null); g.strokeStyle = '#060404'; g.lineWidth = 2; g.strokeRect(x, tY, w, bot - tY); for (let yy = tY + 20 + R() * 20; yy < bot; yy += 25 + R() * 30) { g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy + 3); g.stroke(); } x += w; }
  // thác dung nham chảy xuống vách
  for (let x = R() * 4 * ppm + ppm; x < c.width; x += (5 + R() * 6) * ppm) { const w = (0.35 + R() * 0.4) * ppm; const pts = []; for (let yy = top - 10; yy <= bot; yy += 12) pts.push([x + Math.sin(yy / 18) * 5, yy]); g.lineCap = 'round'; for (const [col, lw] of [['rgba(255,80,10,0.25)', w * 3], ['#7a1e06', w * 1.2], ['#ff6a1a', w * 0.8], ['#ffd27a', w * 0.25]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); } softBlob(g, x, bot - 4, w * 2.5, w * 0.8, '#ff8a2e', 0.7); }
  const gl = g.createLinearGradient(0, bot - 0.8 * ppm, 0, bot); gl.addColorStop(0, 'rgba(255,90,20,0)'); gl.addColorStop(1, 'rgba(255,90,20,0.35)'); g.fillStyle = gl; g.fillRect(0, bot - 0.8 * ppm, c.width, 0.8 * ppm);
}

// ---------------- TIỀN CẢNH ----------------
function frontNew(g, R, c, H, ppm, id) {
  const hb = g.createLinearGradient(0, H * ppm * 0.6, 0, c.height); const base = { desert: '#2a1406', ice: '#5a7a96', volcano: '#060302' }[id]; hb.addColorStop(0, rgba(base, 0)); hb.addColorStop(1, base); g.fillStyle = hb; g.fillRect(0, H * ppm * 0.6, c.width, c.height);
  for (const [k, yy, rr] of [[0, 1.0, 1.3], [1, 0.82, 1.05], [2, 0.66, 0.8]]) for (let x = -ppm; x < c.width + ppm; x += (0.6 + R() * 0.9) * ppm) {
    const y = H * ppm * yy + (R() - 0.5) * ppm * 0.5, r = (0.6 + R() * 1.0) * ppm * rr;
    if (id === 'desert') { const col = ['#2a1406', '#3e200c', '#5a3216'][k]; polyG(g, jag(R, x, y, r, 7, 0.55, 0.5), col, null); g.strokeStyle = 'rgba(255,190,120,0.3)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - r * 0.7, y - r * 0.35); g.lineTo(x + r * 0.4, y - r * 0.5); g.stroke(); if (R() < 0.3) { g.strokeStyle = '#1a0c04'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2; g.beginPath(); g.moveTo(x, y - r * 0.4); g.lineTo(x + Math.cos(a) * r * 0.8, y - r * 0.4 + Math.sin(a) * r * 0.8); g.stroke(); } } }
    else if (id === 'ice') { const col = ['#8aa6c0', '#b4c8da', '#e4eef6'][k]; g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r * 1.3, r * 0.55, 0, Math.PI, 0); g.lineTo(x + r * 1.3, y + r); g.lineTo(x - r * 1.3, y + r); g.closePath(); g.fill(); g.strokeStyle = 'rgba(60,100,140,0.5)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, r * 1.3, r * 0.55, 0, Math.PI, 0); g.stroke(); softBlob(g, x + r * 0.4, y - r * 0.1, r * 0.8, r * 0.3, '#3a5a7a', 0.25); }
    else { const col = ['#050202', '#0c0605', '#150c0a'][k]; polyG(g, [[x - r, y + r * 0.6], [x - r * 0.4, y - r * 0.8], [x, y - r * 0.2], [x + r * 0.45, y - r * 1.15], [x + r, y + r * 0.6]], col, null); g.strokeStyle = 'rgba(255,110,30,0.6)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x - r * 0.4, y - r * 0.8); g.lineTo(x, y - r * 0.2); g.lineTo(x + r * 0.45, y - r * 1.15); g.stroke(); }
  }
}

// ---------------- móc vào bộ dựng gốc ----------------
const NEW_BIOME = { desert: 1, ice: 1, volcano: 1 };
const _buildGround0 = buildGround;
buildGround = function (R, T, deep) {
  const c = _buildGround0(R, T, deep);
  const g = c.getContext('2d'); const m = MARG, ppm = PPM, Wm = W.aw + 2 * m, Hm = W.ah + 2 * m, A = Wm * Hm;
  const X = (x) => (x + W.aw / 2 + m) * ppm, Y = (y) => (y + W.ah / 2 + m) * ppm;
  if (NEW_BIOME[T.id]) {
    // vẽ lại nền từ đầu cho 3 map nâng cấp
    const bg = g.createLinearGradient(0, 0, 0, c.height); bg.addColorStop(0, T.base[0]); bg.addColorStop(1, T.base[1]); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    blots(g, R, c, T.blot, A * 0.45);
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (T.id === 'desert') groundDesert(g, R, c, X, Y, ppm, A, deep); else if (T.id === 'ice') groundIce(g, R, c, X, Y, ppm, A, deep); else groundVolcano(g, R, c, X, Y, ppm, A, deep);
  }
  const key = arenaKey(); if (key) { const R2 = seeded(key.length * 977 + W.aw * 13); arenaDecor(g, R2, c, X, Y, ppm, key); }
  if (NEW_BIOME[T.id] || key) {
    // viền ngoài sân tối + bóng chân vách (giữ như map rừng)
    g.fillStyle = T.out; g.fillRect(0, 0, c.width, Y(-W.ah / 2)); g.fillRect(0, Y(W.ah / 2), c.width, c.height - Y(W.ah / 2));
    g.fillRect(0, Y(-W.ah / 2), X(-W.aw / 2), Y(W.ah / 2) - Y(-W.ah / 2)); g.fillRect(X(W.aw / 2), Y(-W.ah / 2), c.width - X(W.aw / 2), Y(W.ah / 2) - Y(-W.ah / 2));
    // tối dần về mép sân → tâm sáng, có chiều sâu
    const vg = g.createRadialGradient(X(0), Y(0), Math.min(W.aw, W.ah) * ppm * 0.25, X(0), Y(0), Math.max(W.aw, W.ah) * ppm * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.28)'); g.fillStyle = vg; g.fillRect(0, 0, c.width, c.height);
  }
  return c;
};
const _buildCliff0 = buildCliff;
buildCliff = function (R, T, deep) {
  if (!NEW_BIOME[T.id]) return _buildCliff0(R, T, deep);
  const Wm = W.aw + 2 * MARG, ppm = PPM; const c = canvasWH(Wm * ppm, (CLIFF_H + TOP_H) * ppm), g = c.getContext('2d'); const top = TOP_H * ppm, bot = (CLIFF_H + TOP_H) * ppm;
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (T.id === 'desert') cliffDesert(g, R, c, top, bot, ppm, deep); else if (T.id === 'ice') cliffIce(g, R, c, top, bot, ppm, deep); else cliffVolcano(g, R, c, top, bot, ppm, deep);
  const sg = g.createLinearGradient(0, bot - 0.6 * ppm, 0, bot); sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = sg; g.fillRect(0, bot - 0.6 * ppm, c.width, 0.6 * ppm);
  return c;
};
const _buildFront0 = buildFront;
buildFront = function (R, T) {
  if (!NEW_BIOME[T.id]) return _buildFront0(R, T);
  const Wm = W.aw + 2 * MARG, ppm = PPM, H = FRONT_H; const c = canvasWH(Wm * ppm, (H + 1.5) * ppm), g = c.getContext('2d');
  frontNew(g, R, c, H, ppm, T.id); return c;
};
// đạo cụ hai bên: thay khối cầu đơn điệu bằng mỏm đá tầng / tảng băng / cột bazan + đạo cụ theo boss
const _buildSide0 = buildSide;
buildSide = function (R, T) {
  const list = _buildSide0(R, T);
  if (T.id === 'desert') list.forEach((d) => { if (d.k === 'rock') d.k = 'sandrock'; });
  if (T.id === 'ice') list.forEach((d) => { if (d.k === 'rock') d.k = 'icerock'; });
  if (T.id === 'volcano') list.forEach((d) => { if (d.k === 'rock') d.k = 'obsid'; });
  return list;
};
const _drawSideItem0 = drawSideItem;
drawSideItem = function (d) {
  const S = cam.S;
  if (d.k === 'sandrock' || d.k === 'icerock' || d.k === 'obsid') {
    const R = seeded(Math.round(d.ph * 1e5) + 3); const [x, y] = W2S(d.x, d.y); const r = d.r * S, h = (d.h * 0.9 + 0.5) * S;
    drawShadow(d.x + 0.3, d.y + 0.2, d.r * 1.2, 0.45);
    const cols = d.k === 'sandrock' ? ['#b8744a', '#94562f', '#d0946a', '#4a2010'] : d.k === 'icerock' ? ['#5a6a7a', '#3e4e5e', '#7a8a9a', '#1a2a3a'] : ['#1e1820', '#120e14', '#3a3040', '#000000'];
    const pts = [[x - r, y], [x - r * 0.9, y - h * 0.55], [x - r * 0.45, y - h], [x + r * (0.1 + R() * 0.3), y - h * (0.85 + R() * 0.2)], [x + r * 0.85, y - h * 0.5], [x + r, y]];
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fillStyle = cols[0]; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = cols[1]; ctx.beginPath(); ctx.moveTo(x + r * 0.15, y - h); ctx.lineTo(x + r, y - h * 0.4); ctx.lineTo(x + r, y); ctx.lineTo(x + r * 0.1, y); ctx.closePath(); ctx.fill();
    if (d.k === 'sandrock') { ctx.strokeStyle = cols[2]; ctx.lineWidth = 3; for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(x - r, y - h * k / 5); ctx.lineTo(x + r, y - h * k / 5 + 4); ctx.stroke(); } }
    if (d.k === 'icerock') { ctx.fillStyle = '#f2f8fc'; ctx.beginPath(); ctx.moveTo(x - r * 0.95, y - h * 0.55); ctx.lineTo(x - r * 0.45, y - h); ctx.lineTo(x + r * 0.4, y - h * 0.9); ctx.lineTo(x + r * 0.7, y - h * 0.6); ctx.lineTo(x, y - h * 0.7); ctx.closePath(); ctx.fill(); }
    if (d.k === 'obsid') { ctx.strokeStyle = 'rgba(200,180,255,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - r * 0.4, y - h * 0.9); ctx.lineTo(x - r * 0.2, y - h * 0.2); ctx.stroke(); ctx.strokeStyle = 'rgba(255,100,20,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - r * 0.6, y - 3); ctx.lineTo(x + r * 0.6, y - 5); ctx.stroke(); }
    ctx.restore();
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.strokeStyle = cols[3]; ctx.lineWidth = 2.5; ctx.stroke();
    return;
  }
  return _drawSideItem0(d);
};
// ánh sáng theo vibe: sa mạc nắng chiều + khói bụi, băng có cực quang, núi lửa khói đỏ
const _drawLightRays0 = drawLightRays;
drawLightRays = function () {
  const T = GFX.T;
  if (T.id === 'ice') {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) { const yb = VH * (0.06 + i * 0.05); ctx.beginPath(); for (let x = 0; x <= VW; x += 20) { const y = yb + Math.sin(x / 140 + W.time * 0.01 + i * 2) * 26; if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } for (let x = VW; x >= 0; x -= 20) ctx.lineTo(x, yb + 60 + Math.sin(x / 120 + W.time * 0.012 + i) * 20); ctx.closePath(); const g = ctx.createLinearGradient(0, yb - 30, 0, yb + 80); const col = i === 1 ? '140,120,255' : '90,255,190'; g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.4, `rgba(${col},${0.07 + 0.03 * Math.sin(W.time * 0.02 + i)})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fill(); }
    ctx.restore();
  }
  if (T.id === 'desert') { const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, 'rgba(255,170,90,0.14)'); g.addColorStop(0.5, 'rgba(255,170,90,0)'); g.addColorStop(1, 'rgba(90,40,10,0.18)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); }
  if (T.id === 'volcano') { ctx.save(); for (let i = 0; i < 7; i++) { const x = ((i * 260 + W.time * 0.35) % (VW + 400)) - 200, y = VH * (0.15 + (i % 3) * 0.12); const g = ctx.createRadialGradient(x, y, 0, x, y, 220); g.addColorStop(0, 'rgba(30,14,10,0.22)'); g.addColorStop(1, 'rgba(30,14,10,0)'); ctx.fillStyle = g; ctx.fillRect(x - 220, y - 220, 440, 440); } ctx.restore(); }
  return _drawLightRays0();
};
