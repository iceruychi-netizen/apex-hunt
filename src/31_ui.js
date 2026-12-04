// =====================================================================
//  GIAO DIỆN PIXEL — bộ khung 9 mảnh dựng bằng code (dùng cho cả canvas HUD
//  lẫn CSS border-image), chữ số pixel tự vẽ (không phụ thuộc phông web),
//  HUD trận đấu gọn: bảng người chơi trên-trái, thanh kỹ năng dưới-giữa,
//  thanh boss trên-giữa, tiến trình 20 màn trên-phải.
// =====================================================================
const PXUI = { img: {}, url: {}, font: '"VT323", "Courier New", monospace' };
// vòng màu từ ngoài vào: [màu cạnh trên-trái, màu cạnh dưới-phải]
const PXUI_DEF = {
  panel: { S: 24, B: 7, fill: '#1d1510', notch: true, rings: [['#0b0604', '#0b0604'], ['#6a4418', '#4a2e10'], ['#f2cc78', '#a86e24'], ['#c8902e', '#86581c'], ['#0b0604', '#0b0604'], ['#34261a', '#140e09'], ['#241a12', '#1a130d']], rivet: ['#ffe7a8', '#7a4e14'] },
  dark: { S: 16, B: 5, fill: '#15100b', notch: true, rings: [['#0b0604', '#0b0604'], ['#5a4630', '#2a1e14'], ['#3a2c20', '#221810'], ['#0b0604', '#0b0604'], ['#1e1610', '#120c08']] },
  inset: { S: 12, B: 4, fill: '#120c08', rings: [['#0b0604', '#0b0604'], ['#060402', '#3e2e20'], ['#0e0a06', '#20170f'], ['#100b07', '#140e09']] },
  btn: { S: 12, B: 4, fill: '#3a2c21', notch: true, rings: [['#0b0604', '#0b0604'], ['#7a6248', '#20160e'], ['#4e3c2c', '#2e2218'], ['#43342a', '#3a2c21']] },
  btnpri: { S: 12, B: 4, fill: '#d89a34', notch: true, rings: [['#0b0604', '#0b0604'], ['#fff0b8', '#7a4e14'], ['#f0c060', '#b07624'], ['#e8ac46', '#d09030']] },
  btnon: { S: 12, B: 4, fill: '#5a4020', notch: true, rings: [['#0b0604', '#0b0604'], ['#ffd27a', '#8a5a1a'], ['#b8822a', '#6a4418'], ['#6a4a22', '#5a4020']] },
  slot: { S: 16, B: 5, fill: '#120c08', notch: true, rings: [['#0b0604', '#0b0604'], ['#8a6a3a', '#3a2814'], ['#5a4428', '#2a1c10'], ['#0b0604', '#0b0604'], ['#0a0705', '#1a120c']] },
  gold: { S: 16, B: 5, fill: '#2a1e0e', notch: true, rings: [['#0b0604', '#0b0604'], ['#fff0b8', '#9a6a1a'], ['#f0c060', '#b07624'], ['#0b0604', '#0b0604'], ['#4a3418', '#2a1e0e']] },
};
function pxuiImg(kind) {
  if (PXUI.img[kind]) return PXUI.img[kind];
  const D = PXUI_DEF[kind], S = D.S, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), id = g.createImageData(S, S), A = id.data;
  const put = (x, y, h) => { if (!h) return; const [r, gg, b] = hexRgb(h), i = (y * S + x) * 4; A[i] = r; A[i + 1] = gg; A[i + 2] = b; A[i + 3] = 255; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const r = Math.min(x, y, S - 1 - x, S - 1 - y);
    if (D.notch && r === 0 && (x === 0 || x === S - 1) && (y === 0 || y === S - 1)) continue;
    if (r >= D.rings.length) { put(x, y, D.fill); continue; }
    const [tl, br] = D.rings[r], top = y === r || x === r, bot = y === S - 1 - r || x === S - 1 - r;
    put(x, y, top && !(bot && (x === S - 1 - r)) ? tl : br);
  }
  if (D.notch) for (const [x, y] of [[1, 1], [S - 2, 1], [1, S - 2], [S - 2, S - 2]]) put(x, y, D.rings[0][0]);
  if (D.rivet) for (const [cx, cy] of [[3, 3], [S - 4, 3], [3, S - 4], [S - 4, S - 4]]) { put(cx, cy, D.rivet[0]); put(cx + 1, cy, D.rivet[1]); put(cx, cy + 1, D.rivet[1]); put(cx - 1, cy, D.rivet[0]); put(cx, cy - 1, D.rivet[0]); }
  g.putImageData(id, 0, 0); c._B = D.B;
  return (PXUI.img[kind] = c);
}
function pxuiURL(kind) { return PXUI.url[kind] || (PXUI.url[kind] = pxuiImg(kind).toDataURL()); }
// vẽ khung 9 mảnh lên canvas (sc = số điểm màn hình mỗi điểm ảnh khung)
function pxNine(g, kind, x, y, w, h, sc = 2) {
  const c = pxuiImg(kind), S = c.width, B = c._B, b = B * sc;
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const m = S - 2 * B, iw = Math.max(0, w - 2 * b), ih = Math.max(0, h - 2 * b);
  g.save(); g.imageSmoothingEnabled = false;
  g.drawImage(c, 0, 0, B, B, x, y, b, b); g.drawImage(c, S - B, 0, B, B, x + w - b, y, b, b); g.drawImage(c, 0, S - B, B, B, x, y + h - b, b, b); g.drawImage(c, S - B, S - B, B, B, x + w - b, y + h - b, b, b);
  g.drawImage(c, B, 0, m, B, x + b, y, iw, b); g.drawImage(c, B, S - B, m, B, x + b, y + h - b, iw, b); g.drawImage(c, 0, B, B, m, x, y + b, b, ih); g.drawImage(c, S - B, B, B, m, x + w - b, y + b, b, ih);
  g.drawImage(c, B, B, m, m, x + b, y + b, iw, ih);
  g.restore();
}
// ---------- chữ số / ký hiệu pixel 3×5 (vẽ bằng ô vuông) ----------
const PXDIG = {
  '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'], '2': ['111', '001', '111', '100', '111'], '3': ['111', '001', '011', '001', '111'], '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'], '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '010', '010', '010'], '8': ['111', '101', '111', '101', '111'], '9': ['111', '101', '111', '001', '111'],
  '/': ['001', '001', '010', '100', '100'], '+': ['000', '010', '111', '010', '000'], '-': ['000', '000', '111', '000', '000'], '%': ['101', '001', '010', '100', '101'], ':': ['000', '010', '000', '010', '000'],
  '.': ['000', '000', '000', '000', '010'], '!': ['010', '010', '010', '000', '010'], 'x': ['000', '101', '010', '101', '000'], 's': ['000', '011', '010', '001', '011'], ' ': ['000', '000', '000', '000', '000'],
};
function pxNumW(str, u) { return str.length * 4 * u - u; }
// vẽ chuỗi số pixel: u = cỡ ô; viền tối 1 ô quanh chữ
function pxNum(g, str, x, y, u, col, o = {}) {
  str = String(str); const w = pxNumW(str, u); if (o.align === 'center') x -= w / 2; else if (o.align === 'right') x -= w;
  x = Math.round(x); y = Math.round(y);
  const cells = []; let cx = 0;
  for (const ch of str) { const m = PXDIG[ch] || PXDIG[' ']; for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (m[j][i] === '1') cells.push([cx + i, j]); cx += 4; }
  g.save();
  if (o.outline !== false) { g.fillStyle = o.oc || '#0b0604'; for (const [i, j] of cells) g.fillRect(x + (i - 1) * u, y + (j - 1) * u, u * 3, u * 3); }
  g.fillStyle = col; for (const [i, j] of cells) g.fillRect(x + i * u, y + j * u, u, u);
  if (o.hi) { g.fillStyle = o.hi; for (const [i, j] of cells) if (j === 0) g.fillRect(x + i * u, y, u, u); }
  g.restore();
  return w;
}
// chữ pixel (phông VT323, có dấu tiếng Việt) với viền đậm
function pxText(g, str, x, y, size, col, o = {}) {
  g.save(); g.font = `${size}px ${PXUI.font}`; g.textAlign = o.align || 'left'; g.textBaseline = o.base || 'alphabetic';
  if (o.stroke !== false) { g.lineJoin = 'round'; g.lineWidth = o.sw || Math.max(3, size * 0.2); g.strokeStyle = o.stroke || '#0b0604'; g.strokeText(str, x, y); }
  g.fillStyle = col; g.fillText(str, x, y); const w = g.measureText(str).width; g.restore(); return w;
}
// thanh pixel: viền tối, nền lõm, phần trễ (vệt trắng), dải sáng trên/tối dưới, vạch chia
function pxBar(g, x, y, w, h, v, lag, col, o = {}) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const u = o.u || 2, fw = Math.round(w * clamp(v, 0, 1)), lw = Math.round(w * clamp(lag == null ? v : lag, 0, 1));
  g.save();
  g.fillStyle = '#0b0604'; g.fillRect(x - u, y - u, w + 2 * u, h + 2 * u); g.clearRect(x - u, y - u, u, u); g.clearRect(x + w, y - u, u, u); g.clearRect(x - u, y + h, u, u); g.clearRect(x + w, y + h, u, u);
  g.fillStyle = o.bg || '#1e140d'; g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y, w, u);
  if (lw > fw) { g.fillStyle = o.lagCol || '#fff2d8'; g.fillRect(x + fw, y, lw - fw, h); }
  if (fw > 0) {
    g.fillStyle = col; g.fillRect(x, y, fw, h);
    g.fillStyle = o.hiCol || 'rgba(255,255,255,0.38)'; g.fillRect(x, y, fw, u);
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x, y + h - u, fw, u);
    if (o.pulse) { g.globalCompositeOperation = 'lighter'; g.fillStyle = rgba(col, o.pulse); g.fillRect(x, y, fw, h); g.globalCompositeOperation = 'source-over'; }
  }
  if (o.seg) { g.fillStyle = 'rgba(11,6,4,0.55)'; for (let s = o.seg; s < w - 1; s += o.seg) g.fillRect(x + Math.round(s), y, u / 2 >= 1 ? u / 2 : 1, h); }
  if (o.tick != null) { const tx = x + Math.round(w * o.tick); g.fillStyle = '#fff6dc'; g.fillRect(tx - 1, y - u, 2, h + 2 * u); }
  g.restore();
}
// ô phím nhỏ (vd "E", "Q", "F")
function pxKey(g, label, x, y, o = {}) {
  g.save(); g.font = `${o.size || 18}px ${PXUI.font}`; const w = Math.max(18, Math.round(g.measureText(label).width + 10)), h = o.h || 18;
  x = Math.round(x - (o.align === 'center' ? w / 2 : 0)); y = Math.round(y);
  pxNine(g, o.on ? 'btnpri' : 'btn', x, y, w, h, 1);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = o.on ? '#2a1606' : '#f0e2c8'; g.fillText(label, x + w / 2, y + h / 2 + 1);
  g.restore(); return w;
}

// =====================================================================
//  HUD TRẬN ĐẤU
// =====================================================================
const HUD = { hpLag: null, bLag: null, enLag: 0, potFlash: 0, lastPot: null, lastHp: null, hurtT: 0 };
function hudPortrait(g, x, y, s) {
  // mặt nhân vật (cắt từ khung đứng nghỉ) trên nền màu hệ giáp
  const st = P.st, A = chArmor(st.anode), col = A.he ? CH_ARM[A.he].glow || '#c8b89a' : '#7a9ac8';
  pxNine(g, 'slot', x, y, s, s, 2);
  g.save(); g.beginPath(); g.rect(x + 10, y + 10, s - 20, s - 20); g.clip();
  const gr = g.createRadialGradient(x + s / 2, y + s * 0.4, 2, x + s / 2, y + s / 2, s * 0.6); gr.addColorStop(0, rgba(col, 0.55)); gr.addColorStop(1, '#0e0a07'); g.fillStyle = gr; g.fillRect(x, y, s, s);
  const fr = chFrame(st.anode || 'g1', false, HUD.hurtT > 0 ? 'hurt' : 'idle', 0, HUD.hurtT > 0 ? 'hurt' : (W.time % 240 < 8 ? 'blink' : ''));
  const k = Math.max(1, Math.floor((s - 14) / 20)); g.imageSmoothingEnabled = false;
  g.drawImage(fr.can, 13, 12, 22, 22, Math.round(x + s / 2 - 11 * k), Math.round(y + s / 2 - 10 * k), 22 * k, 22 * k);
  g.restore();
}
function hudPlayer() {
  const g = ctx, p = P, st = p.st, x = 12, y = 12, W0 = 330, H0 = 96;
  pxNine(g, 'panel', x, y, W0, H0, 2);
  hudPortrait(g, x + 12, y + 12, 72);
  if (p.hp < (HUD.lastHp ?? p.hp) - 0.5) HUD.hurtT = 22; HUD.lastHp = p.hp; if (HUD.hurtT > 0) HUD.hurtT--;
  const bx = x + 94, bw = W0 - 94 - 16;
  // máu
  HUD.hpLag = HUD.hpLag == null ? p.hp : Math.max(p.hp, HUD.hpLag - st.maxHp * 0.004);
  const low = p.hp / st.maxHp < 0.3, pulse = low ? 0.25 + 0.25 * Math.sin(W.time * 0.25) : 0;
  pxBar(g, bx, y + 16, bw, 18, p.hp / st.maxHp, HUD.hpLag / st.maxHp, low ? '#ff5a4a' : '#6ee05a', { seg: Math.max(10, (bw * 25) / st.maxHp), pulse, lagCol: '#ffe6c8' });
  pxNum(g, `${Math.ceil(p.hp)}/${Math.round(st.maxHp)}`, bx + bw - 6, y + 20, 2, '#ffffff', { align: 'right' });
  // thể lực
  const lowSt = p.stam < st.dashCost;
  pxBar(g, bx, y + 42, bw, 8, p.stam / 100, null, lowSt && W.time % 20 < 10 ? '#ffb070' : '#ffd84a', { tick: st.dashCost / 100 });
  // năng lượng + ngưỡng kỹ năng
  const info = SKILL_INFO[st.weapon], en = p.energy || 0, ready = en >= info[1] && (st.weapon !== 'bw' || p.skillCd <= 0);
  pxBar(g, bx, y + 58, bw - 30, 10, en / 100, null, ready ? '#8ff4ff' : '#3fb0e0', { tick: info[1] / 100, pulse: ready ? 0.2 + 0.2 * Math.sin(W.time * 0.2) : 0, seg: (bw - 30) / 10 });
  pxKey(g, 'E', bx + bw - 24, y + 54, { on: ready });
  // tên vũ khí + giáp
  const he = st.elem && HE[st.elem] ? HE[st.elem] : null;
  pxText(g, `${WEAPONS[st.weapon].name} ${st.weaponName || ''}`.toUpperCase(), bx, y + 86, 18, he ? he.col : '#f3dca8');
  // hiệu ứng trạng thái
  const S2 = p.status, ic = [];
  if (S2.poison) ic.push(['ĐỘC', '#b86bff', S2.poison]); if (S2.burn) ic.push(['BỎNG', '#ff8a2e', S2.burn]); if (S2.para) ic.push(['TÊ LIỆT', '#ffe24a', S2.para]);
  if (S2.reverse) ic.push(['ĐẢO PHÍM', '#c58bff', S2.reverse]); if (S2.blind) ic.push(['MẤT SÁNG', '#8ab', S2.blind]); if (S2.frost >= 25) ic.push([`TÊ CÓNG ${Math.floor(S2.frost / 25)}`, '#9fe3ff', 0]);
  if (p.perfectBuff) ic.push(['+50% ĐÒN KẾ', '#9fffe0', 0]);
  if (SAVE.meal != null && MEALS[SAVE.meal]) ic.push([MEALS[SAVE.meal].name.toUpperCase(), '#ffd27a', 0]);
  let cx = x;
  for (const [t, c, n] of ic) { g.save(); g.font = `16px ${PXUI.font}`; const w = g.measureText(t).width + 16 + (n > 60 ? 22 : 0); g.restore(); pxNine(g, 'dark', cx, y + H0 + 6, w, 22, 1); g.fillStyle = c; g.fillRect(cx + 5, y + H0 + 12, 4, 10); pxText(g, t, cx + 12, y + H0 + 22, 16, c, { sw: 3 }); if (n > 60) pxNum(g, String(Math.ceil(n / 60)), cx + w - 8, y + H0 + 13, 1, '#fff', { align: 'right' }); cx += w + 4; }
}
// thanh hành động dưới-giữa: chuột · E · Q · Space
function hudActions() {
  const g = ctx, p = P, st = p.st, s = 58, gap = 10, n = 4, tw = n * s + (n - 1) * gap, x0 = Math.round(VW / 2 - tw / 2 + (HUD.actDx || 0)), y0 = VH - s - 26;
  const info = SKILL_INFO[st.weapon], en = p.energy || 0, ready = en >= info[1] && (st.weapon !== 'bw' || p.skillCd <= 0);
  const slot = (i, kind, key, draw, label) => {
    const x = x0 + i * (s + gap); pxNine(g, kind, x, y0, s, s, 2);
    g.save(); g.beginPath(); g.rect(x + 8, y0 + 8, s - 16, s - 16); g.clip(); draw(x, y0); g.restore();
    pxKey(g, key, x + s / 2, y0 + s - 8, { align: 'center', on: kind === 'gold', size: 16, h: 16 });
    if (label) pxText(g, label, x + s / 2, y0 - 6, 14, '#d8c8a8', { align: 'center', sw: 3 });
  };
  // vũ khí
  slot(0, 'slot', st.weapon === 'bw' ? 'GIỮ' : st.weapon === 'db' ? 'BẤM' : 'GIỮ', (x, y) => {
    hudWeaponSprite(g, st.weapon, st.wnode || 'g1', x + s / 2, y + s / 2 - 4, s - 14);
    if (p.state === 'charge') { const lv = chLvlOf(p); g.globalCompositeOperation = 'lighter'; g.fillStyle = rgba(CHARGE_COL[lv], 0.3); g.fillRect(x, y + s * (1 - Math.min(1, p.charge / 90)), s, s); }
  });
  // kỹ năng E
  slot(1, ready ? 'gold' : 'slot', 'E', (x, y) => {
    const gc = ready ? (st.elem ? EL_COL[st.elem] : '#9fffe0') : '#3a4a52';
    const gr = g.createRadialGradient(x + s / 2, y + s / 2 - 4, 2, x + s / 2, y + s / 2, s * 0.5); gr.addColorStop(0, rgba(gc, ready ? 0.75 : 0.25)); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y, s, s);
    hudSkillGlyph(g, st.weapon, x + s / 2, y + s / 2 - 3, ready ? '#ffffff' : '#7a8a90');
    const frac = st.weapon === 'bw' && p.skillCd > 0 ? p.skillCd / 120 : Math.max(0, 1 - en / info[1]);
    if (frac > 0) { g.fillStyle = 'rgba(8,6,4,0.62)'; g.fillRect(x, y, s, Math.round(s * frac)); }
  }, info[0].toUpperCase());
  // thuốc Q
  if (p.potions !== HUD.lastPot) { if (HUD.lastPot != null && p.potions < HUD.lastPot) HUD.potFlash = 20; HUD.lastPot = p.potions; }
  slot(2, 'slot', 'Q', (x, y) => {
    drawFlask(x + s / 2, y + s / 2 - 2, 13, p.potions > 0 ? 1 : 0.05);
    pxNum(g, 'x' + p.potions, x + s - 9, y + 10, 2, p.potions > 0 ? '#e8ffd8' : '#ff8a7a', { align: 'right' });
    if (HUD.potFlash > 0) { HUD.potFlash--; g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(140,255,140,${HUD.potFlash / 30})`; g.fillRect(x, y, s, s); }
  });
  // lướt
  const canDash = p.stam >= st.dashCost;
  slot(3, 'slot', 'SPACE', (x, y) => {
    g.fillStyle = canDash ? '#bfe8ff' : '#4a5a64'; const cx = x + s / 2 - 10, cy = y + s / 2 - 4;
    for (const o of [0, 9]) { for (let k = 0; k < 6; k++) { g.fillRect(cx + o + k * 2, cy - 6 + k * 2, 3, 3); g.fillRect(cx + o + k * 2, cy + 6 - k * 2, 3, 3); } }
    if (!canDash) { g.fillStyle = 'rgba(8,6,4,0.55)'; g.fillRect(x, y, s, Math.round(s * (1 - p.stam / st.dashCost))); }
  });
}
// sprite vũ khí xoay chéo, phóng nguyên lần cho vừa ô
function hudWeaponSprite(g, kind, node, cx, cy, box) {
  const sp = chWeapon(kind, node, 0), c = chCan(sp.G), ang = kind === 'bw' ? -0.35 : -Math.PI / 4;
  const bw = Math.abs(sp.G.w * Math.cos(ang)) + Math.abs(sp.G.h * Math.sin(ang)), sc = Math.max(1, Math.floor(box / bw));
  g.save(); g.imageSmoothingEnabled = false; g.translate(Math.round(cx), Math.round(cy)); g.rotate(ang);
  const dd = (fl) => { g.save(); if (fl) g.scale(-1, 1); g.drawImage(c, (-sp.G.w / 2) * sc + (kind === 'db' ? (fl ? 3 : -3) * sc : 0), (-sp.G.h / 2) * sc, sp.G.w * sc, sp.G.h * sc); g.restore(); };
  dd(false); if (kind === 'db') dd(true);
  g.restore();
}
// biểu tượng kỹ năng theo vũ khí (vẽ bằng ô vuông)
function hudSkillGlyph(g, w, cx, cy, col) {
  const u = 3; g.fillStyle = col;
  const px = (x, y) => g.fillRect(Math.round(cx + x * u), Math.round(cy + y * u), u, u);
  if (w === 'gs') { for (let k = -4; k <= 3; k++) px(k * 0.5, k); for (const [x, y] of [[-3, 4], [-1, 5], [1, 4], [3, 5], [0, 5], [-2, 5], [2, 4]]) px(x, y); }
  else if (w === 'db') { for (let a = 0; a < 14; a++) { const r = 1 + a * 0.36, t = a * 0.75; px(Math.cos(t) * r, Math.sin(t) * r); } }
  else if (w === 'hm') { for (let x = -3; x <= 3; x++) for (let y = -5; y <= -2; y++) px(x, y); for (let y = -1; y <= 2; y++) px(0, y); for (const r of [3, 5]) for (let a = 0; a < 10; a++) { const t = (a / 10) * Math.PI; px(Math.cos(t) * r, 3 + Math.sin(t) * r * 0.35); } }
  else { for (let x = -5; x <= 4; x++) px(x, 0); for (const [x, y] of [[3, -1], [3, 1], [2, -2], [2, 2]]) px(x, y); for (const k of [-3, -1]) { px(k, -2); px(k, 2); px(k - 1, -3); px(k - 1, 3); } }
}
// thanh boss + bộ phận
function hudBoss() {
  const b = W.boss; if (!b || b.dead) return;
  const g = ctx, w = Math.min(640, VW - 760), x = Math.round((VW - w) / 2), y = 12, h = 74;
  pxNine(g, 'panel', x, y, w, h, 2);
  const nw = pxText(g, b.def.name.toUpperCase(), x + 18, y + 32, 26, '#ffe2a0');
  pxText(g, b.def.en.toUpperCase(), x + 26 + nw, y + 31, 16, '#bfa98a', { sw: 3 });
  HUD.bLag = HUD.bLag == null || HUD.bKey !== b ? b.hp : Math.max(b.hp, HUD.bLag - b.maxHp * 0.0025); HUD.bKey = b;
  const bx = x + 18, bw = w - 36;
  pxBar(g, bx, y + 42, bw, 16, b.hp / b.maxHp, HUD.bLag / b.maxHp, b.enraged ? '#ff5a3a' : '#e0443a', { lagCol: '#ffd8a8', pulse: b.enraged ? 0.15 + 0.15 * Math.sin(W.time * 0.3) : 0 });
  for (const m of b.def.apex ? [0.6, 0.25] : [0.5]) { g.fillStyle = '#ffe2a0'; g.fillRect(bx + Math.round(bw * m) - 1, y + 38, 3, 24); }
  // nhãn trạng thái bên phải tên
  const chips = [[`PHA ${b.phase}`, '#b8823a']];
  if (b.enraged) chips.push([b.enrageT === Infinity ? 'CUỒNG NỘ' : `CUỒNG NỘ ${Math.ceil(b.enrageT / 60)}s`, '#e0402a']);
  if (b.exhaustT > 0) chips.push([`KIỆT SỨC ${Math.ceil(b.exhaustT / 60)}s`, '#3a8ad8']);
  if (isDown(b)) chips.push(['ĐANG NGÃ', '#d8aa2a']);
  if (b.air) chips.push(['ĐANG BAY', '#3aa8b8']);
  if (b.hidden || b.burrow || b.offscreen) chips.push(['MẤT DẤU', '#6a6a6a']);
  let cx = x + w - 16;
  for (let i = chips.length - 1; i >= 0; i--) { const [t, c] = chips[i]; g.save(); g.font = `16px ${PXUI.font}`; const tw = Math.round(g.measureText(t).width + 14); g.restore(); cx -= tw; pxNine(g, 'dark', cx, y + 14, tw, 22, 1); g.fillStyle = c; g.fillRect(cx + 3, y + 18, 3, 14); pxText(g, t, cx + tw / 2 + 1, y + 31, 16, '#fff2d8', { align: 'center', sw: 3 }); cx -= 4; }
  // bộ phận phá được: hàng ô nhỏ dưới thanh
  const brk = b.parts.filter((q) => q.brk); if (!brk.length) return;
  g.save(); g.font = `15px ${PXUI.font}`; const ws = brk.map((q) => Math.round(Math.max(96, g.measureText(q.name).width + (q.broken ? 70 : 18)))); g.restore();
  const rows = [[]]; let rw = 0; const maxW = Math.max(w + 60, 420);
  brk.forEach((q, i) => { if (rw + ws[i] > maxW && rows[rows.length - 1].length) { rows.push([]); rw = 0; } rows[rows.length - 1].push(i); rw += ws[i] + 6; });
  rows.forEach((row, ri) => {
    const tot = row.reduce((a, i) => a + ws[i] + 6, -6); let px = Math.round(VW / 2 - tot / 2), py = y + h + 4 + ri * 34;
    for (const i of row) { const q = brk[i], cw = ws[i];
      pxNine(g, q.broken ? 'gold' : 'dark', px, py, cw, 30, 1);
      pxText(g, q.name, px + 8, py + 17, 15, q.broken ? '#bfffa8' : '#e8dcc8', { sw: 3 });
      if (q.broken) pxText(g, q.sever ? 'ĐÃ CẮT' : 'ĐÃ PHÁ', px + cw - 7, py + 17, 14, '#9fff8a', { align: 'right', sw: 3 });
      else pxBar(g, px + 8, py + 22, cw - 16, 3, q.bhp / (q.brk * b.maxHp), null, '#ffc070', { u: 1 });
      px += cw + 6; }
  });
}
// tiến trình 20 màn + khu + cấp + talent
function hudRun() {
  if (!RUN) return;
  const g = ctx, w = 300, x = VW - w - 12, y = 12, h = 74;
  pxNine(g, 'panel', x, y, w, h, 2);
  const kindLbl = W.kind === 'mini' ? 'MINI-BOSS' : W.kind === 'apex' ? 'ĐẠI BOSS' : RUN.stage >= 11 ? 'VÙNG SÂU' : 'DỌN QUÁI';
  g.save(); g.font = `16px ${PXUI.font}`; const kw = Math.round(g.measureText(kindLbl).width + 14); g.restore();
  pxNine(g, 'dark', x + w - 14 - kw, y + 13, kw, 22, 1); pxText(g, kindLbl, x + w - 14 - kw / 2, y + 29, 16, W.kind === 'room' ? '#9fe3ff' : '#ff9a6a', { align: 'center', sw: 3 });
  { const nm = W.map.name.toUpperCase(), room = w - 38 - kw; let fs = 20; g.save(); g.font = `${fs}px ${PXUI.font}`; while (fs > 14 && g.measureText(nm).width > room) { fs--; g.font = `${fs}px ${PXUI.font}`; } g.restore(); pxText(g, nm, x + 16, y + 30, fs, '#ffe2a0'); }
  // 20 chấm màn: xong = vàng, đang = trắng nhấp nháy, mini-boss/đại boss có dấu riêng
  const px0 = x + 16, pw = 9, pg = 2, py = y + 40;
  for (let i = 1; i <= 20; i++) {
    const xx = px0 + (i - 1) * (pw + pg), done = i < RUN.stage, cur = i === RUN.stage, boss = i === 10 || i === 20;
    g.fillStyle = '#0b0604'; g.fillRect(xx - 1, py - 1, pw + 2, pw + 2);
    g.fillStyle = cur ? (W.time % 40 < 20 ? '#ffffff' : '#ffe2a0') : done ? '#e0b050' : i >= 11 ? '#2a1f30' : '#2a2018'; g.fillRect(xx, py, pw, pw);
    if (boss) { g.fillStyle = i === 20 ? '#ff5a3a' : '#ffb347'; g.fillRect(xx + 2, py + 2, pw - 4, pw - 4); if (!done && !cur) { g.fillStyle = '#0b0604'; g.fillRect(xx + 3, py + 3, 1, 1); g.fillRect(xx + pw - 4, py + 3, 1, 1); } }
  }
  pxNum(g, `${RUN.stage}/20`, x + w - 14, py, 2, '#fff2d8', { align: 'right' });
  const zone = `KHU ${RUN.stage >= 11 ? 2 : 1}/2 · CẤP ${ROMAN[RUN.rank] || ''} ${RANK_NAMES[RUN.rank] ? '· ' + RANK_NAMES[RUN.rank].toUpperCase() : ''}`;
  pxText(g, zone, x + 16, y + 66, 15, '#c9b8ff', { sw: 3 });
  // quái còn lại
  if (W.kind === 'room' && !W.cleared) { const n = W.mobs.filter((m) => m.hp > 0).length + (W.pending || 0); const t = `CÒN ${n} QUÁI`; g.save(); g.font = `18px ${PXUI.font}`; const tw = g.measureText(t).width + 22; g.restore(); pxNine(g, 'dark', x + w - tw, y + h + 4, tw, 26, 1); pxText(g, t, x + w - tw / 2, y + h + 22, 18, '#ffcf8a', { align: 'center', sw: 3 }); }
  // bùa lợi + talent (biểu tượng nhỏ)
  const icons = [];
  for (const id of RUN.talents || []) { const t = TALENTS.find((q) => q.id === id); if (t) icons.push(emblem((typeof TALENT_ICON !== 'undefined' && TALENT_ICON[id]) || '✦', '#e0b050', 44)); }
  for (const id of RUN.boons || []) { const q = BOONS.find((z) => z.id === id); if (q) icons.push(emblem(q.icon, RARITY[q.r].col, 44)); }
  let ix = x + w - 26, iy = y + h + (W.kind === 'room' && !W.cleared ? 36 : 6);
  for (const c of icons.slice(0, 12)) { g.drawImage(c, ix, iy, 26, 26); ix -= 28; if (ix < x) { ix = x + w - 26; iy += 28; } }
}
drawHUD = function () {
  if (W.kind === 'hub') return drawHubHUD2();
  const g = ctx;
  const I = W.intro, bossIntro = I && (W.kind === 'mini' || W.kind === 'apex') && I.t < 150;
  if (bossIntro) g.globalAlpha = clamp((I.t - 110) / 40, 0, 1);
  hudPlayer(); hudActions(); hudBoss(); hudRun();
  g.globalAlpha = 1;
  // mũi tên chỉ hướng (cửa, rương...)
  for (const c of W.edgeCues) {
    const [sx, sy] = W2S(c.x, c.y), x = clamp(sx, 34, VW - 34), y = clamp(sy, 120, VH - 110), a = Math.atan2(sy - VH / 2, sx - VW / 2);
    g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(Math.round(a / (Math.PI / 4)) * (Math.PI / 4));
    const blink = W.time % 20 < 10; g.fillStyle = '#0b0604'; for (let k = 0; k < 6; k++) g.fillRect(-8 + k * 3 - 2, -10 + k * 2 - 2, 7, 24 - k * 4 + 4);
    g.fillStyle = blink ? '#ffd27a' : '#ff9a2e'; for (let k = 0; k < 6; k++) g.fillRect(-8 + k * 3, -10 + k * 2, 3, 24 - k * 4);
    g.restore();
    if (c.label) pxText(g, c.label, x, y - 18, 16, '#9fe3ff', { align: 'center', sw: 3 });
  }
  if (RUN && RUN.stage <= 1 && W.time < 900) pxText(g, 'WASD di chuyển · Chuột trái đánh · Space lướt · Chuột phải: bấm Đu Dây / giữ kỹ năng dây · R đổi vũ khí · E kỹ năng · Q thuốc', VW / 2, VH - 6, 16, 'rgba(255,240,220,0.85)', { align: 'center', sw: 3 });
  hudIntro();
};
// =====================================================================
//  HUD TRẠI
// =====================================================================
function drawHubHUD2() {
  const g = ctx, t = W.time;
  // tên trạm phía trên mỗi trạm + bong bóng tương tác
  for (const s of HUB_ST) {
    const [x0, y0] = SP(s.x, s.y, s.ty), near = HUBW.near === s && !PAUSED;
    pxText(g, s.name.toUpperCase(), x0, Math.max(24, y0), 20, s.col, { align: 'center', sw: 4 });
    if (!near) continue;
    const [x, y] = SP(P.x, P.y, 2.7), bob = Math.round(Math.sin(t * 0.12) * 3), w = 230, h = 50, bx = Math.round(x - w / 2), by = Math.round(y - h - 8 + bob);
    pxNine(g, 'panel', bx, by, w, h, 2);
    g.fillStyle = '#0b0604'; g.fillRect(Math.round(x) - 5, by + h - 2, 10, 4); g.fillStyle = '#c8902e'; g.fillRect(Math.round(x) - 3, by + h - 2, 6, 2);
    pxKey(g, 'F', bx + 16, by + 16, { on: true, size: 20, h: 20 });
    pxText(g, s.name.toUpperCase(), bx + 46, by + 26, 20, '#fff2d8');
    pxText(g, s.verb, bx + 46, by + 42, 15, '#c8b494', { sw: 3 });
  }
  // tiêu đề trại
  pxNine(g, 'panel', 12, 12, 300, 64, 2);
  pxText(g, 'TRẠI SĂN', 30, 46, 34, '#ffe0a0');
  pxText(g, 'Đi tới một trạm rồi bấm F', 30, 64, 15, '#c8b494', { sw: 3 });
  // thẻ trang bị dưới-trái
  const st = P.st, x0 = 12, y0 = VH - 118, w0 = 360, h0 = 106;
  pxNine(g, 'panel', x0, y0, w0, h0, 2);
  hudPortrait(g, x0 + 12, y0 + 16, 74);
  const wi = weaponIcon3D(st.weapon, st.wnode || 'g1', 84, 84);
  pxNine(g, 'slot', x0 + 92, y0 + 16, 74, 74, 2); if (wi) { g.save(); g.imageSmoothingEnabled = false; g.drawImage(wi, x0 + 92 + 37 - 26, y0 + 16 + 37 - 28, 52, 52); g.restore(); }
  const he = st.elem && HE[st.elem] ? HE[st.elem] : null;
  pxText(g, `${WEAPONS[st.weapon].name} ${st.weaponName || ''}`.toUpperCase(), x0 + 176, y0 + 34, 18, he ? he.col : '#f0dcb0');
  pxText(g, (st.armorName || '').toUpperCase(), x0 + 176, y0 + 52, 16, '#c8b494', { sw: 3 });
  [['ATK', Math.round(st.atk)], ['DEF', st.def], ['HP', Math.round(st.maxHp)], ['THUỐC', st.potions + (SAVE.extraPot || 0)]].forEach(([k, v], i) => {
    const xx = x0 + 176 + i * 44; pxText(g, k, xx, y0 + 72, 14, '#8a7a62', { sw: 3 }); pxNum(g, String(v), xx, y0 + 78, 2, '#fff2d8');
  });
  pxText(g, 'WASD di chuyển · F tương tác · Chuột phải thử Dây Tơ · R đổi vũ khí · Esc menu', VW - 12, VH - 10, 16, 'rgba(255,240,220,0.85)', { align: 'right', sw: 3 });
  hudIntro();
}
// băng rôn giới thiệu màn / boss (thay chữ giữa màn hình cũ)
function hudIntro() {
  const I = W.intro; if (!I) return;
  const T = I.t, dur = W.kind === 'hub' ? 170 : 150; if (T >= dur) return;
  const g = ctx, boss = W.kind === 'mini' || W.kind === 'apex';
  const inA = Math.min(1, T / 14), outA = Math.min(1, (dur - T) / 24), a = Math.min(inA, outA);
  const slide = (1 - inA) * 40;
  if (boss) {
    // dải điện ảnh trên/dưới + thẻ tên boss
    const bh = Math.round(VH * 0.09 * a); g.fillStyle = '#000'; g.fillRect(0, 0, VW, bh); g.fillRect(0, VH - bh, VW, bh);
  }
  const w = Math.min(760, VW - 80), h = boss ? 112 : 92, x = Math.round(VW / 2 - w / 2), y = Math.round(VH * (boss ? 0.3 : 0.26) - h / 2 - slide);
  g.save(); g.globalAlpha = a;
  pxNine(g, boss ? 'gold' : 'panel', x, y, w, h, 3);
  // dải ruy băng hai bên
  g.fillStyle = boss ? (W.kind === 'apex' ? '#a8261c' : '#a8641c') : '#2a5a6a';
  for (const s of [-1, 1]) { const rx = s < 0 ? x - 34 : x + w + 2; g.fillRect(rx, y + 20, 32, h - 40); g.fillStyle = '#0b0604'; g.fillRect(s < 0 ? rx : rx + 24, y + 20, 8, h - 40); g.fillStyle = boss ? (W.kind === 'apex' ? '#a8261c' : '#a8641c') : '#2a5a6a'; }
  pxText(g, (I.title || '').toUpperCase(), VW / 2, y + (boss ? 58 : 50), boss ? 52 : 44, boss ? '#ffe2a0' : '#fff2d8', { align: 'center', sw: 6 });
  pxText(g, I.sub || '', VW / 2, y + (boss ? 90 : 78), 20, boss ? '#ffb38a' : '#bfe8ff', { align: 'center', sw: 4 });
  g.restore();
}
