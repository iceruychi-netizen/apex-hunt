// =====================================================================
//  NHÂN VẬT CHIBI 2.5D (pixel-art, tự thiết kế) — dựng ảnh điểm thuần
//  Nữ thợ săn đầu to kiểu anime: tóc đuôi ngựa, mắt to, khăn quàng bay.
//  Giáp đổi theo bậc/nhánh hệ (mũ, vai, ngực, áo choàng, rune phát sáng),
//  vũ khí pixel theo loại × nút rèn. File này KHÔNG đụng vòng lặp game:
//  chỉ sinh lưới điểm (có thể chạy trong Node để xem trước).
//  Toạ độ khung: nhìn sang PHẢI, chân chạm đất ở hàng CHB.AY.
// =====================================================================
const CHB = { FW: 48, FH: 48, AX: 24, AY: 43, cache: new Map() };

// ---------- màu ----------
function chHexRGB(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function chRGBHex(r, g, b) { const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); return '#' + c(r) + c(g) + c(b); }
function chPk(h, a = 255) { const [r, g, b] = chHexRGB(h); return ((a << 24) | (b << 16) | (g << 8) | r) >>> 0; }
function chMix(a, b, t) { const A = chHexRGB(a), B = chHexRGB(b); return chRGBHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
function chHSL(h) {
  let [r, g, b] = chHexRGB(h).map((v) => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let H = 0, S = 0; const L = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; S = L > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); H = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; H *= 60; }
  return [H, S, L];
}
function chFromHSL(H, S, L) {
  H = ((H % 360) + 360) % 360; S = Math.max(0, Math.min(1, S)); L = Math.max(0, Math.min(1, L));
  const q = L < 0.5 ? L * (1 + S) : L + S - L * S, p = 2 * L - q;
  const f = (t) => { t = ((t % 1) + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return chRGBHex(f(H / 360 + 1 / 3) * 255, f(H / 360) * 255, f(H / 360 - 1 / 3) * 255);
}
// đổ bóng kiểu pixel-art: tối thì ngả tím-lam, sáng thì ngả vàng ấm
function chShift(h, k) {
  let [H, S, L] = chHSL(h);
  const toward = (a, b, t) => { let d = ((b - a + 540) % 360) - 180; return a + d * t; };
  if (k < 0) { H = toward(H, 255, Math.min(1, -k * 0.55)); S = S + 0.06 * -k * 3; L = L + k; }
  else { H = toward(H, 48, Math.min(1, k * 0.5)); S = S + 0.02; L = L + k; }
  return chFromHSL(H, S, L);
}
function chRamp(base) { return [chShift(base, -0.2), chShift(base, -0.1), base, chShift(base, 0.1), chShift(base, 0.2)]; }

// ---------- lưới điểm ----------
function PG(w, h) { return { w, h, d: new Uint32Array(w * h) }; }
function pgGet(G, x, y) { return x < 0 || y < 0 || x >= G.w || y >= G.h ? 0 : G.d[y * G.w + x]; }
function pgSet(G, x, y, c) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= G.w || y >= G.h || !c) return; G.d[y * G.w + x] = c; }
function pgClear(G) { G.d.fill(0); }
// in bản đồ ký tự (pal: ký tự → mã màu đã đóng gói). flip: lật ngang.
function pgStamp(G, map, x0, y0, pal, flip) {
  const w = map[0].length;
  for (let j = 0; j < map.length; j++) { const row = map[j]; for (let i = 0; i < row.length; i++) { const c = pal[row[i]]; if (c) pgSet(G, x0 + (flip ? w - 1 - i : i), y0 + j, c); } }
}
// mặt nạ cho hình thủ tục rồi tô 3 tông theo hướng sáng trên-trái
function PM(w, h) { return { w, h, m: new Uint8Array(w * h) }; }
function pmHas(M, x, y) { return x >= 0 && y >= 0 && x < M.w && y < M.h && M.m[y * M.w + x]; }
function pmSet(M, x, y) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < M.w && y < M.h) M.m[y * M.w + x] = 1; }
function pmDisc(M, cx, cy, r) { for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) { const dx = x - cx, dy = y - cy; if (dx * dx + dy * dy <= r * r + 0.15) pmSet(M, x, y); } }
function pmEll(M, cx, cy, rx, ry) { for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) { const dx = (x - cx) / rx, dy = (y - cy) / ry; if (dx * dx + dy * dy <= 1.05) pmSet(M, x, y); } }
function pmRect(M, x0, y0, w, h) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) pmSet(M, x, y); }
// đường cong (danh sách điểm) có bán kính thay đổi
function pmTube(M, pts, r0, r1) {
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay), st = Math.max(1, Math.ceil(L * 3));
    for (let s = 0; s <= st; s++) { const t = s / st, u = (i + t) / n, r = r0 + (r1 - r0) * u; const x = ax + (bx - ax) * t, y = ay + (by - ay) * t; if (r < 0.6) pmSet(M, x, y); else pmDisc(M, x, y, r); }
  }
}
function pmPoly(M, pts) {
  let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; for (const [x, y] of pts) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
    let ins = false; const px = x + 0.0, py = y + 0.0;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) ins = !ins; }
    if (ins) pmSet(M, x, y);
  }
}
// tô mặt nạ: pal = [tối, gốc, sáng] (+ tuỳ chọn viền sáng hl)
function pmPaint(G, M, pal, o = {}) {
  const P = pal.map((c) => (typeof c === 'number' ? c : chPk(c)));
  const dx = o.dx || 1, dy = o.dy || 1;
  for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) {
    if (!M.m[y * M.w + x]) continue;
    const dark = !pmHas(M, x + dx, y + dy) || !pmHas(M, x, y + 1) && !o.noBottomDark;
    const lit = !pmHas(M, x - dx, y - dy) || !pmHas(M, x, y - 1);
    let c = P[1]; if (dark) c = P[0]; else if (lit && P[2]) c = P[2];
    if (o.band && P[3] && ((x + y * o.band[0]) % o.band[1] === 0) && !dark) c = P[3];
    pgSet(G, x, y, c);
  }
}
// viền ngoài 1 điểm (4 hướng). Màu viền = màu điểm kề làm tối sâu.
const CH_OUT = '#160d1c', CH_OUTP = chPk(CH_OUT), CH_OUTC = new Map();
function chOutCol(c) {
  let v = CH_OUTC.get(c); if (v) return v;
  const r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255; const h = chRGBHex(r, g, b);
  v = chPk(chMix(h, CH_OUT, 0.8)); CH_OUTC.set(c, v); return v;
}
// ghép lớp L lên G kèm viền riêng của lớp (viền đè lên lớp dưới → tách khối rõ)
function pgCommit(G, L, o = {}) {
  const w = L.w, h = L.h, D = L.d;
  if (!o.noOutline) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (D[i]) continue;
      let n = 0; if (x > 0 && D[i - 1]) n = D[i - 1]; else if (x < w - 1 && D[i + 1]) n = D[i + 1]; else if (y > 0 && D[i - w]) n = D[i - w]; else if (y < h - 1 && D[i + w]) n = D[i + w];
      if (n && !(o.skipOutlineBelow && y > o.skipOutlineBelow)) G.d[i] = o.solidOutline ? CH_OUTP : chOutCol(n);
    }
  }
  for (let i = 0; i < D.length; i++) if (D[i]) G.d[i] = D[i];
  pgClear(L);
}

// ---------- bảng màu nhân vật ----------
const CH_BASE = {
  skin: ['#d98e74', '#f6c3a2', '#ffe2cc'], blush: '#f48a8a', mouth: '#8e3040',
  hair: ['#3e1a1c', '#6e2c22', '#a44a2c', '#d77a44', '#f7b170'],
  eye: { k: '#24112a', i: '#1f6f9a', j: '#5fd0ee', w: '#ffffff', l: '#5a2a3a' },
  pants: ['#262033', '#3a3150', '#504670'], boot: ['#3c2018', '#6a3a24', '#93583a'], sole: '#2a1610',
};
// trang phục theo bậc giáp: lvl 0 áo vải · 1 giáp da · 2..4 hệ I..III
const CH_ARM = {
  cloth: { main: '#3f6ea8', trim: '#e9d6a8', belt: '#6a3c24', buckle: '#e8c060', scarf: '#d8433a', under: '#efe4cc' },
  leather: { main: '#8a5634', trim: '#e3c48a', belt: '#4a2816', buckle: '#e8c060', scarf: '#c53a32', under: '#efe4cc', pad: '#6a3e24' },
  moc: { main: '#4f7a34', trim: '#d9c9a0', belt: '#4a3520', buckle: '#ff7ad8', scarf: '#2f5a26', under: '#e8e0c0', pad: '#5e4628', plate: '#6a5232', glow: '#ff6ad0', cape: '#2e5a24', capeIn: '#7a2a5a', acc: '#ff8ae0' },
  tho: { main: '#b0763a', trim: '#f0cc78', belt: '#3a2a20', buckle: '#ff9a3a', scarf: '#6a4a2a', under: '#f0e0c0', pad: '#4a4240', plate: '#3e3634', glow: '#ff8a2a', cape: '#5a4030', capeIn: '#ff8a2a', acc: '#ffb45a' },
  bang: { main: '#5f93c4', trim: '#f2f8fc', belt: '#2c4a66', buckle: '#9ff0ff', scarf: '#e8f2fa', under: '#f4f8fc', pad: '#a9c9e0', plate: '#c7e2f2', glow: '#8fe8ff', cape: '#2f5a86', capeIn: '#e8f4fc', acc: '#d8fbff' },
  hoa: { main: '#8e2a22', trim: '#f0b040', belt: '#2a1612', buckle: '#ffcf4a', scarf: '#2a1a1a', under: '#f0dcc0', pad: '#2e1c1a', plate: '#3a2220', glow: '#ff6a1a', cape: '#3a1412', capeIn: '#c8401a', acc: '#ffb040' },
  thuy: { main: '#1c5a70', trim: '#5fe0d8', belt: '#10303c', buckle: '#e8ff5a', scarf: '#2a8aa0', under: '#dff4f4', pad: '#164a5a', plate: '#1a6a7e', glow: '#4ae8ff', cape: '#0f3a4a', capeIn: '#3fb8c4', acc: '#e8ff5a' },
};
function chArmor(anode) {
  const id = anode || 'g1'; let he = null, lv = 0;
  if (id === 'g2') lv = 1; else if (id !== 'g1') { he = id.slice(0, -1); lv = +id.slice(-1) + 1; }
  const C = he ? CH_ARM[he] : lv ? CH_ARM.leather : CH_ARM.cloth;
  return { he, lvl: lv, C };
}

// ---------- đầu (nhìn phải, 18 × 17, 2 hàng đầu là sợi tóc vểnh) ----------
// 1..5 tóc tối→sáng · S/s/L da · k mi · i/j tròng · w lấp lánh · r má hồng · m miệng
const CH_HEAD = [
  '..........44......',
  '.........43.......',
  '.....22333332.....',
  '...223333333332...',
  '..23345555543332..',
  '.2334433334433332.',
  '.2333333333333332.',
  '233333333333333332',
  '233343333433334332',
  '23332s3332s33323s2',
  '2332sss32sss332ss2',
  '232skkkssskkkss232',
  '232SwiiSSSwiiSS232',
  '232SijjSSSijjSS232',
  '232rSSSSmSSSrSS232',
  '.22sSSSSSSSSSSs22.',
  '.2.2sSSSSSSSSs2.2.',
  '.....ssssssss.....',
];
// bác thợ rèn: hói, khăn đỏ buộc trán, lông mày + râu bạc
const CH_HEAD_SMITH = [
  '..................',
  '..................',
  '......sSSSSs......',
  '....sSLLLSSSs.....',
  '...sSLLLSSSSSs....',
  '..sSSSSSSSSSSSs...',
  '.cCCCCCCCCCCCCCc..',
  'cCCDCCCCCCCCCCCCc.',
  '.sSSSSSSSSSSSSSSs.',
  '.sS33SSSSS333SSSs.',
  '.sSSkSSSSSSkSSSSs.',
  '.sSSSSSSSnnSSSSSs.',
  '.s4SSSSSSLnSSSS4s.',
  '.3444SSSSSSSS4443.',
  '.34444444444444443',
  '..34455555555444 3.'.replace(' ', '').slice(0, 18),
  '..34455555555443..',
  '...344555555443...',
  '....3344554433....',
  '......33443.......',
];
const CH_TORSO_SMITH = [
  '..UUUUUUU..',
  '.QAAUUUAAa.',
  'QAAPPPPPAAa',
  'QAAPPPPPAAa',
  'tBBPPGPPBBt',
  '.QAPPPPPAa.',
  'QAAPpPpPAaa',
];
// biểu cảm: thay 3 hàng mắt (cột 4..6 và 10..12)
const CH_EYES = {
  open: null,
  blink: { L: ['sss', 'kkk', 'SSS'], R: ['sss', 'kkk', 'SSS'] },
  fierce: { L: ['skk', 'kwi', 'ijj'], R: ['kks', 'wik', 'jji'] },
  hurt: { L: ['ksS', 'Skk', 'kSS'], R: ['Ssk', 'kkS', 'SSk'] },
  happy: { L: ['sks', 'kSk', 'SSS'], R: ['sks', 'kSk', 'SSS'] },
};
function chHeadMap(expr) {
  const M = CH_HEAD.slice();
  const E = CH_EYES[expr]; if (!E) return M;
  for (let k = 0; k < 3; k++) { const y = 11 + k; const row = M[y].split(''); for (let i = 0; i < 3; i++) { row[4 + i] = E.L[k][i]; row[10 + i] = E.R[k][i]; } M[y] = row.join(''); }
  if (expr === 'hurt') { const row = M[14].split(''); row[8] = 'm'; row[9] = 'm'; M[14] = row.join(''); }
  return M;
}

// ---------- thân (nhìn phải, 11 × 7) ----------
// A/a/Q áo (gốc/tối/sáng) · T/t viền · B dây lưng · G khoá · C/c/D khăn · U áo lót
const CH_TORSO = [
  '..cCCCCDc..',
  '.QAAcCcAAa.',
  'QAAtAAAAAAa',
  'QAAAtAAAAAa',
  'tBBBBtBGBBt',
  '.QAAAAtPPa.',
  'QAAAAAAAAaa',
];
// ---------- mũ/trang sức đầu theo bậc giáp (toạ độ theo bản đồ đầu) ----------
// mỗi mục: [bản đồ, x, y]; ký tự → màu trong bảng hg (xem chHeadPal)
const CH_HG = {
  // khăn buộc đầu + đuôi khăn
  cloth: [[['.....CCCCCCCC.....', '...DCCCCCCCCCCCc..', '.cCCCCCCCCCCCCCCc.'], 0, 6]],
  // kính bảo hộ thợ săn trên trán
  leather: [[['..bbbbbbbbbbbbbb..', '.bBBBBBBggg.gggB..', '.....b..gOg.gOgb..', '........ggg.ggg...'], 0, 6]],
  moc1: [[['..lL.....', '.lLLl.Ll.', '..lLlLLl.', '...lpPl..', '....pPp..'], 3, 1], [['.pPp', 'pPwP', '.pPp'], 13, 6]],
  moc2: [[['.k....k.', 'kk...kk.', '.kk.kk..', '..kkk...'], 2, 0], [['..k....k', '.kk...kk', '..kk.kk.', '...kkk..'], 9, 0], [['.pPp', 'pPwP', '.pPp'], 13, 6], [['lLl', '.l.'], 1, 4]],
  moc3: [[['.k...k.', 'kk..kk.', '.kkkk..', '..kk...'], 1, -1], [['..k...k', '.kk..kk', '..kkkk.', '...kk..'], 10, -1], [['.pPp.', 'pPGPp', '.pPp.'], 13, 5], [['.pPp.', 'pPGPp', '.pPp.'], 3, 4], [['lLl.lLl', '.l...l.'], 6, 3]],
  // khăn quấn đầu màu cát (sa mạc) + ngọc cam phía trước
  tho1: [[['....vuuuuuuuuuv...', '..vuUUUuuuuuuuuuv.', '.vuuuuuuuuuuuyGuuv'], 0, 5], [['vu', 'uv', 'v.'], -1, 6]],
  tho2: [[['.....xxxxxxx......', '...xXXXXXXXXXx....', '..xXXyXXXXyXXXx...', '.xXXXXyXXXyXXXXx..', '.rRRRRRRRRRRoORRr.'], 0, 2], [['.h', 'hh', 'h.'], 15, 2]],
  tho3: [[['.....xxxxxxx......', '...xXXyXXXXXXx....', '..xXXyXXXXyXXXx...', '.xXXXXyXXXyXXXXx..', '.rRRRRRRoGoRRRRr.'], 0, 2], [['..h', '.hh', 'hh.', 'h..'], 14, -1], [['h..', 'hh.', '.hh'], 1, -1]],
  bang1: [[['..i.', '.iIi', '.iI.', 'iIi.', '.i..'], 11, -1], [['.i', 'iI', 'i.'], 14, 1]],
  bang2: [[['...i....i....i...', '..iIi..iIi..iIi..', '.fffffffffffffff.', 'fFFFFFFFFFFFFFFFf'], 0, 3], [['.i', 'iI'], 15, 6]],
  bang3: [[['.......i.........', '...i..iIi..i.....', '..iIi.iGi.iIi....', '.iIGIiIGIiIGIi...', '.fffffffffffffff.', 'fFFFFFFFFFFFFFFFf'], 1, 1]],
  hoa1: [[['k...', 'kk..', '.kk.', '..kh'], 3, 1], [['...k', '..kk', '.kk.', 'hk..'], 11, 1]],
  hoa2: [[['kk....', '.kk...', '..kk..', '..kkh.', '...kh.'], 1, 0], [['....kk', '...kk.', '..kk..', '.hkk..', '.hk...'], 11, 0], [['.e.e.e.', 'eEeEeEe'], 5, 1]],
  hoa3: [[['kk.....', '.kk....', '..kkk..', '..kkkh.', '...kkh.'], 0, -1], [['.....kk', '....kk.', '..kkk..', '.hkkk..', '.hkk...'], 11, -1], [['..e.e.e..', '.eEeGeEe.', 'eEEEEEEEe'], 4, 0]],
  thuy1: [[['.n..', 'nNn.', 'nNNn', '.nNN', '..nN', '...n'], 14, 5], [['o'], 15, 10]],
  thuy2: [[['...n.n.n....', '..nNnNnNn...', '.nNNNNNNNn..'], 3, 1], [['.n..', 'nNn.', 'nNNn', '.nNN', '..nN'], 14, 6], [['.....aa', '....a..', '...a...', '...a...', '..oo...', '..Go...'], 11, -4]],
  thuy3: [[['..n.n.n.n...', '.nNnNnNnNn..', 'nNNNGNNNNNn.'], 2, 1], [['.n..', 'nNn.', 'nNNn', '.nNN', '..nN'], 14, 6], [['......aa', '.....a..', '....a...', '....a...', '...oo...', '...GG...'], 10, -5]],
};
function chHeadPal(P) {
  const C = P.C, gl = C.glow || C.trim;
  const pk = (h) => chPk(h);
  const R = (c) => chRamp(c);
  const sc = R(C.scarf), lth = R('#6a3e22'), gold = R('#d8a640');
  return {
    C: pk(sc[2]), c: pk(sc[1]), D: pk(sc[3]),
    b: pk(lth[1]), B: pk(lth[2]), g: pk('#2a2a34'), O: pk('#8fe0ff'),
    l: pk('#3e7a2a'), L: pk('#6fb84a'), p: pk('#c04a9a'), P: pk('#ff8ad8'), w: pk('#fff0fa'), k: pk('#6a4a2c'),
    r: pk(R('#6a5a4e')[1]), R: pk('#8a7a6a'), o: pk('#a86a2a'), x: pk('#2a2422'), X: pk('#433b38'), y: pk('#ff8a2a'), h: pk('#c8a870'),
    i: pk('#a8e4ff'), I: pk('#f2fdff'), f: pk('#c8d8e4'), F: pk('#ffffff'),
    e: pk('#b8301a'), E: pk('#ff8a2a'),
    n: pk('#1f8a98'), N: pk('#4ed0d0'), a: pk('#2a3a44'), u: pk('#d8b878'), U: pk('#f2dca8'), v: pk('#a8844c'),
    G: pk(gl), _gold: pk(gold[2]),
    ...(P.he === 'hoa' ? { k: pk('#1c1214'), h: pk('#ff7a2a') } : P.he === 'tho' ? { h: pk('#b89050') } : {}),
  };
}

// ---------- bảng màu tổng cho một bộ giáp ----------
function chPal(anode, smith) {
  const A = chArmor(anode), C = A.C, R = chRamp, pk = chPk;
  const main = R(C.main), trim = R(C.trim), belt = R(C.belt), sc = R(C.scarf);
  const P = { he: A.he, lvl: A.lvl, C, smith: !!smith };
  P.skin = (smith ? ['#b8724e', '#dc9870', '#f0b48a'] : CH_BASE.skin).map((c) => pk(c));
  P.hair = (smith ? ['#2a2426', '#4a4244', '#6a6062', '#8a8082', '#a8a0a0'] : CH_BASE.hair).map((c) => pk(c));
  if (smith) {
    const ap = R('#7a4a2a'), sh = R('#56687a'), bd = R('#c8402e');
    P.smithHead = { 2: pk('#5a5254'), 3: pk('#8a8082'), 4: pk('#b8b0ae'), 5: pk('#e4dedc'), S: P.skin[1], s: P.skin[0], L: P.skin[2], k: pk('#24112a'), n: pk('#c07a58'), C: pk(bd[2]), c: pk(bd[1]), D: pk(bd[3]) };
    P.smithTorso = { A: pk(sh[2]), a: pk(sh[1]), Q: pk(sh[3]), P: pk(ap[2]), p: pk(ap[1]), G: pk('#d8d0c0'), U: pk('#e8dcc8'), B: pk('#3a2416'), t: pk('#2a1a10') };
  }
  P.headPal = Object.assign({
    1: P.hair[0], 2: P.hair[1], 3: P.hair[2], 4: P.hair[3], 5: P.hair[4],
    S: P.skin[1], s: P.skin[0], L: P.skin[2], k: pk(CH_BASE.eye.k), i: pk(CH_BASE.eye.i), j: pk(CH_BASE.eye.j), w: pk(CH_BASE.eye.w), r: pk(CH_BASE.blush), m: pk(CH_BASE.mouth),
  });
  P.torsoPal = { A: pk(main[2]), a: pk(main[1]), Q: pk(main[3]), T: pk(trim[2]), t: pk(trim[1]), B: pk(belt[2]), G: pk(C.buckle), C: pk(sc[2]), c: pk(sc[1]), D: pk(sc[3]), U: pk(C.under), P: pk(belt[3]), p: pk(belt[1]) };
  P.main = main.map((c) => pk(c)); P.trim = trim.map((c) => pk(c)); P.scarf = [sc[1], sc[2], sc[3]].map((c) => pk(c));
  P.pants = CH_BASE.pants.map((c) => pk(c)); P.boot = CH_BASE.boot.map((c) => pk(c));
  P.pad = C.pad ? R(C.pad).map((c) => pk(c)) : null;
  P.plate = C.plate ? R(C.plate).map((c) => pk(c)) : null;
  P.glow = C.glow ? pk(C.glow) : 0; P.glowL = C.glow ? pk(chShift(C.glow, 0.18)) : 0;
  P.cape = C.cape ? [R(C.cape)[1], R(C.cape)[2], R(C.cape)[3]].map((c) => pk(c)) : null;
  P.capeIn = C.capeIn ? pk(C.capeIn) : 0;
  P.hg = chHeadPal(P);
  return P;
}

// ---------- tư thế → các thông số điểm ----------
// up: lệch thân trên · hd: lệch thêm cho đầu · lf/lb: [lệch bàn chân, nhấc] chân trước/sau
// wind: tóc/khăn bay ngang (0..1) · ph: pha sóng · arms: vị trí tay (null = tay cầm vũ khí, vẽ ở vũ khí)
function chPose(kind, f) {
  const P = { up: [0, 0], hd: [0, 0], lf: [1, 0], lb: [-1, 0], wind: 0.1, ph: f * 1.3, expr: 'open', crouch: 0 };
  switch (kind) {
    case 'idle': { P.up = [0, f % 4 >= 2 ? 1 : 0]; P.ph = f * 0.9; P.wind = 0.08; break; }
    case 'run': {
      const th = (f / 6) * Math.PI * 2;
      P.lf = [Math.round(2.2 * Math.cos(th)), Math.max(0, Math.round(1.6 * Math.sin(th)))];
      P.lb = [Math.round(-2.2 * Math.cos(th)), Math.max(0, Math.round(-1.6 * Math.sin(th)))];
      P.up = [0, [1, 0, 0, 1, 0, 0][f % 6]]; P.wind = 0.75; P.ph = f * 1.05; break;
    }
    case 'dash': P.up = [1, 1]; P.hd = [1, 0]; P.lf = [3, 1]; P.lb = [-3, 0]; P.wind = 1; P.ph = f * 1.4; P.expr = 'fierce'; break;
    case 'charge': P.up = [0, 1 + (f % 2)]; P.lf = [2, 0]; P.lb = [-2, 0]; P.crouch = 1; P.wind = 0.25; P.ph = f * 1.7; P.expr = 'fierce'; break;
    case 'atk': P.up = [1, 0]; P.hd = [1, 0]; P.lf = [2, 0]; P.lb = [-2, 0]; P.wind = 0.55; P.ph = f * 1.2; P.expr = 'fierce'; break;
    case 'jump': P.up = [0, 0]; P.lf = [1, 2]; P.lb = [-1, 2]; P.wind = 0.2; P.ph = f; P.expr = 'fierce'; break;
    case 'hurt': P.up = [-1, 0]; P.hd = [-1, 0]; P.lf = [1, 0]; P.lb = [-2, 0]; P.wind = 0.4; P.expr = 'hurt'; break;
    case 'happy': P.up = [0, f % 4 >= 2 ? 1 : 0]; P.expr = 'happy'; P.ph = f * 0.9; break;
  }
  return P;
}

// ---------- ghép một khung ----------
const CH_L = PG(CHB.FW, CHB.FH), CH_M = PM(CHB.FW, CHB.FH);
function chCompose(P, pose, o = {}) {
  const G = PG(CHB.FW, CHB.FH), L = CH_L, M = CH_M;
  const AX = CHB.AX, AY = CHB.AY, lvl = P.lvl, he = P.he;
  const ux = AX - 5 + pose.up[0], uy = AY - 11 + pose.up[1] + pose.crouch;           // góc trên-trái thân
  const hx = AX - 8 + pose.up[0] + pose.hd[0], hy = uy - 18 + pose.hd[1];              // góc trên-trái bản đồ đầu
  const W = pose.wind, ph = pose.ph;
  // ===== lớp sau: áo choàng, khăn, đuôi tóc =====
  const capeOn = lvl >= 3 && P.cape;
  if (capeOn) {
    M.m.fill(0);
    const len = lvl >= 4 ? 13 : 10, F = W, wav = (k) => Math.sin(ph + k) * (0.45 + F * 0.9);
    const bl = [ux - 3 - F * 7 + wav(0), uy + len - F * 5.5], bm = [ux + 0.5 - F * 5 + wav(1.6), uy + len + 1 - F * 5], br = [ux + 5 - F * 3 + wav(2.8), uy + len - F * 4];
    pmPoly(M, [[ux + 1, uy + 0.5], [ux + 6, uy + 0.5], [br[0] + 1, br[1] - 2], br, bm, [(bm[0] + bl[0]) / 2, Math.max(bm[1], bl[1]) - 1.2], bl, [ux - 1.5 - F * 3, uy + 4]]);
    pmPaint(L, M, P.cape);
    if (lvl >= 4 && P.capeIn) for (let y = 0; y < CHB.FH; y++) for (let x = 0; x < CHB.FW; x++) if (pmHas(M, x, y) && (!pmHas(M, x, y + 1) || (F > 0.3 && !pmHas(M, x - 1, y)))) pgSet(L, x, y, P.capeIn);
  }
  if (!capeOn && !P.smith && W >= 0.4) {
    // đuôi khăn quàng bay về sau khi chạy/lướt
    M.m.fill(0); const pts = [], len = 9;
    for (let i = 0; i <= len; i++) { const t = i / len; pts.push([ux + 3 - i * (0.55 + W * 0.6), uy + 1.5 + i * (0.75 - W * 0.62) + Math.sin(ph * 1.2 + i * 0.85) * (0.3 + W * 0.8) * t]); }
    pmTube(M, pts, 0.8, 0.45); pmPaint(L, M, P.scarf, { noBottomDark: true });
  }
  if (!P.smith) {
    // đuôi ngựa: bám sau đầu, xoã xuống/bay ra sau
    M.m.fill(0); const pts = [], n = 9, ax0 = hx + 1.5, ay0 = hy + 5;
    for (let i = 0; i <= n; i++) {
      const t = i / n, sw = Math.sin(ph + t * 2.4) * (0.4 + W * 0.8) * t;
      pts.push([ax0 - 4.2 * Math.sin(t * 2.2) * (1 - W) - W * t * 10 + sw * 0.4, ay0 + t * 14 * (1 - W * 0.74) + sw]);
    }
    pmTube(M, pts, 2.9, 0.8);
    pmPaint(L, M, [P.hair[1], P.hair[2], P.hair[3], P.hair[4]], { band: [1, 6] });
    // dây buộc tóc
    pgSet(L, ax0, ay0 - 1, P.torsoPal.C); pgSet(L, ax0 + 1, ay0 - 1, P.torsoPal.D); pgSet(L, ax0, ay0, P.torsoPal.c); pgSet(L, ax0 + 1, ay0, P.torsoPal.C);
  }
  pgCommit(G, L);
  // ===== thân: chân, tay sau, thân, giáp =====
  const legTop = AY - 4 + pose.crouch, hipB = AX - 3, hipF = AX + 1;
  const leg = (hip, ft, dark) => {
    const [dx, lift] = ft, pc = dark ? P.pants[0] : P.pants[1], pc2 = dark ? P.pants[0] : P.pants[2];
    const bc = dark ? [P.boot[0], P.boot[0], P.boot[1]] : [P.boot[0], P.boot[1], P.boot[2]];
    const footY = AY - lift, bootTop = footY - 1;
    for (let y = legTop; y < bootTop; y++) { const k = (y - legTop + 1) / (bootTop - legTop + 1); const x = hip + Math.round(dx * k); pgSet(L, x, y, pc); pgSet(L, x + 1, y, y === legTop ? pc2 : pc); }
    const fx = hip + dx;
    pgSet(L, fx, bootTop, bc[2]); pgSet(L, fx + 1, bootTop, bc[1]);
    pgSet(L, fx, footY, bc[1]); pgSet(L, fx + 1, footY, bc[1]); pgSet(L, fx + 2, footY, bc[0]);
    if (lvl >= 3 && P.plate) { pgSet(L, fx, bootTop, P.plate[3]); pgSet(L, fx + 1, bootTop, P.plate[2]); }
  };
  leg(hipB, pose.lb, true);
  // tay sau
  const arm = (x, y, sleeve, hand) => { pgSet(L, x, y, sleeve); pgSet(L, x, y + 1, sleeve); pgSet(L, x, y + 2, hand); };
  if (o.backHand !== false) { const bx = ux - 1 + (o.backHand ? o.backHand[0] : 0), by = uy + 2 + (o.backHand ? o.backHand[1] : 0); arm(bx, by, P.main[1], lvl >= 4 && P.plate ? P.plate[1] : P.skin[0]); }
  leg(hipF, pose.lf, false);
  if (P.smith) { pgStamp(L, CH_TORSO_SMITH, ux, uy, P.smithTorso); pgCommit(G, L); pgStamp(L, CH_HEAD_SMITH, hx, hy, P.smithHead); pgCommit(G, L); return G; }
  pgStamp(L, CH_TORSO, ux, uy, P.torsoPal);
  // áo lót cổ chữ V
  pgSet(L, ux + 5, uy + 2, P.torsoPal.U);
  // giáp da: cầu vai trước + đường chỉ
  if (lvl >= 1) {
    M.m.fill(0); pmEll(M, ux + 9.2, uy + 1.6, 1.9, 1.3);
    pmPaint(L, M, lvl >= 2 && P.plate ? [P.plate[1], P.plate[2], P.plate[3]] : [P.pad ? P.pad[1] : P.main[0], P.pad ? P.pad[2] : P.main[1], P.pad ? P.pad[3] : P.main[2]]);
    pgSet(L, ux + 2, uy + 3, P.trim[1]); pgSet(L, ux + 3, uy + 3, P.trim[2]);
  }
  // giáp ngực hệ: tấm giáp 2 hàng + viền, bậc III có ngọc phát sáng
  if (lvl >= 2 && P.plate) {
    const pl = P.plate;
    for (let x = ux + 1; x <= ux + 9; x++) { pgSet(L, x, uy + 2, x === ux + 1 || x === ux + 9 ? P.trim[1] : pl[3]); pgSet(L, x, uy + 3, x === ux + 1 || x === ux + 9 ? pl[0] : pl[2]); }
    pgSet(L, ux + 5, uy + 3, lvl >= 4 ? P.glowL : P.trim[2]); if (lvl >= 4) { pgSet(L, ux + 4, uy + 3, P.glow); pgSet(L, ux + 6, uy + 3, P.glow); }
    if (lvl >= 3) { pgSet(L, ux + 5, uy + 2, P.trim[3]); }
  }
  // cầu vai 2 lớp (bậc II+): thêm vai sau + lớp viền
  if (lvl >= 3 && P.plate) {
    M.m.fill(0); pmEll(M, ux + 0.6, uy + 1.8, 1.6, 1.2); pmPaint(L, M, [P.plate[0], P.plate[1], P.plate[2]]);
    M.m.fill(0); pmEll(M, ux + 9.6, uy + 2.6, 2.0, 1.0); pmPaint(L, M, [P.pad[1], P.pad[2], P.pad[3]]);
    pgSet(L, ux + 9, uy + 1, P.trim[3]); pgSet(L, ux + 10, uy + 1, P.trim[2]);
    if (lvl >= 4) pgSet(L, ux + 9, uy + 2, P.glow);
  }
  // tay trước (khi không cầm vũ khí)
  if (o.frontHand) { const fx = ux + 10 + o.frontHand[0], fy = uy + 2 + o.frontHand[1]; arm(fx, fy, P.main[2], lvl >= 4 && P.plate ? P.plate[2] : P.skin[1]); }
  pgCommit(G, L);
  // ===== đầu =====
  pgStamp(L, chHeadMap(pose.expr), hx, hy, P.headPal);
  const hgKey = lvl === 0 ? 'cloth' : lvl === 1 ? 'leather' : he + (lvl - 1);
  const HG = CH_HG[hgKey];
  if (HG) for (const [map, x, y] of HG) pgStamp(L, map, hx + x, hy + y, P.hg);
  if (lvl <= 1) {
    // đuôi khăn buộc đầu / dây kính bay sau gáy
    M.m.fill(0); const pts = []; for (let i = 0; i <= 4; i++) pts.push([hx + 1 - i * (0.9 + W * 0.5), hy + 7 + i * (0.7 - W * 0.4) + Math.sin(ph * 1.3 + i) * 0.5 * (i / 4)]);
    pmTube(M, pts, 0.7, 0.5); pmPaint(L, M, lvl === 0 ? P.scarf : [P.hg.b, P.hg.B, P.hg.B]);
  }
  pgCommit(G, L);
  return G;
}

// =====================================================================
//  VŨ KHÍ PIXEL — vẽ hướng sang phải, tâm xoay = chỗ cầm (px, py).
//  Mỗi nhánh hệ một chất liệu riêng (lấy từ xác boss cùng map), bậc càng
//  cao lưỡi càng dài + thêm chi tiết; bậc III có phần phát sáng (glow).
// =====================================================================
const CH_WPAL = {
  base0: { blade: '#7c838c', edge: '#b4bcc4', grip: '#5a3a24', guard: '#5e564e', gem: '#8a8a8a', acc: '#8a6a4a' },
  base1: { blade: '#a3b0bd', edge: '#f0f7fc', grip: '#7a2a24', guard: '#d8a640', gem: '#d23a3a', acc: '#e8c060' },
  moc: { blade: '#6a4c2c', edge: '#efe2bc', grip: '#3a5222', guard: '#4e3a22', gem: '#ff6ad0', acc: '#5aa034', acc2: '#ff9ade', glow: '#ff6ad0' },
  tho: { blade: '#3e3836', edge: '#7a6e64', grip: '#7a5a34', guard: '#c8964a', gem: '#ffb04a', acc: '#a88444', glow: '#ff8a2a' },
  bang: { blade: '#8cc6ea', edge: '#f4fdff', grip: '#2a4258', guard: '#eef4f8', gem: '#8fe8ff', acc: '#5aa0d4', glow: '#9ff0ff' },
  hoa: { blade: '#2c1e1c', edge: '#ff7a2a', grip: '#4a1410', guard: '#3a2622', gem: '#ff5a1a', acc: '#e8dcc4', glow: '#ff6a1a' },
  thuy: { blade: '#e4dcc6', edge: '#ffffff', grip: '#164a58', guard: '#2a8a9a', gem: '#5affe0', acc: '#1f6e78', acc2: '#e8ff5a', glow: '#4ae8ff' },
};
function chNode(node) { const id = node || 'g1'; if (id === 'g1') return { he: null, lv: 0 }; if (id === 'g2') return { he: null, lv: 1 }; return { he: id.slice(0, -1), lv: +id.slice(-1) }; }
// tạo lớp vẽ vũ khí: trả về {G, glow(mảng điểm), px, py}
function chWeapon(kind, node, handCol) {
  const key = 'W|' + kind + '|' + node + '|' + (handCol || 0);
  if (CHB.cache.has(key)) return CHB.cache.get(key);
  const { he, lv } = chNode(node);
  const WP = he ? CH_WPAL[he] : lv ? CH_WPAL.base1 : CH_WPAL.base0;
  const R = (c) => chRamp(c).map((h) => chPk(h));
  const bl = R(WP.blade), ed = R(WP.edge), gr = R(WP.grip), gd = R(WP.guard), gm = chPk(WP.gem), ac = WP.acc ? R(WP.acc) : gd, ac2 = WP.acc2 ? chPk(WP.acc2) : gm;
  const GL = he && lv >= 3, glowC = WP.glow ? chPk(WP.glow) : gm, glow = [];
  const FW = 48, FH = 32, G = PG(FW, FH), L = PG(FW, FH);
  const put = (x, y, c) => pgSet(L, x, y, c);
  const lit = (x, y, c) => { pgSet(L, x, y, c); glow.push([x, y]); };
  const cy = 16; let px = 4, py = cy;
  const ext = he ? lv : lv ? 0.5 : 0;           // độ "lớn" theo bậc
  if (kind === 'gs') {
    // chuôi + núm
    put(0, cy - 1, gd[2]); put(1, cy - 1, gd[3]); put(0, cy, gd[1]); put(1, cy, gd[2]);
    for (let x = 2; x <= 6; x++) { put(x, cy - 1, (x % 2 ? gr[3] : gr[2])); put(x, cy, (x % 2 ? gr[1] : gr[2])); }
    // chắn tay
    const gh = 4 + Math.round(ext * 0.7);
    for (let y = cy - gh; y <= cy + gh - 1; y++) { put(7, y, y < cy - 1 ? gd[3] : gd[2]); put(8, y, y < cy ? gd[2] : gd[1]); }
    put(7, cy - gh - 1, gd[3]); put(8, cy + gh, gd[0]);
    // lưỡi
    const bx0 = 9, BL = 20 + Math.round(ext * 2), tipL = 6;
    const wTop = 3 + (he === 'tho' ? 1 : 0) + (lv >= 3 && he ? 1 : 0), wBot = 2 + (he === 'tho' ? 1 : 0);
    for (let i = 0; i < BL; i++) {
      const x = bx0 + i, tk = Math.max(0, (i - (BL - tipL)) / tipL);
      let top = cy - wTop, bot = cy + wBot;
      if (he === 'tho') { if (i >= BL - 3) { top += 1; bot -= 1; } }
      else if (he === 'thuy') { top = cy - wTop + Math.round(tk * tk * 1.2 * wTop); bot = cy + wBot - Math.round(tk * (wBot + 2.5)); if (i > BL * 0.4) bot += 0; }
      else { top = cy - wTop + Math.round(tk * wTop * 1.05); bot = cy + wBot - Math.round(tk * (wBot + 1)); }
      if (bot < top) bot = top;
      for (let y = top; y <= bot; y++) {
        let c = bl[2];
        if (y === top) c = ed[3]; else if (y === top + 1) c = bl[3]; else if (y === bot) c = ed[1]; else if (y === bot - 1 && bot - top > 3) c = bl[1];
        if (y === cy && i > 1 && i < BL * 0.62 && he !== 'tho' && he !== 'bang') c = bl[0];
        put(x, y, c);
      }
      // trang trí theo hệ
      if (he === 'moc') {
        if (y2(i) && i < BL - 3) put(x, top - 1, ed[2]);                                   // răng xương trên sống
        if (i < 6 + lv && (i + cy) % 3 === 0) put(x, cy + 1, ac[2]);                         // dây leo quấn
        if (i % 4 === 1 && i < BL - 4) put(x, cy - 1, bl[1]);                                 // vân vỏ cây
      } else if (he === 'tho') {
        const cyc = cy + (((i * 7) % 5) - 2) * 0.5;                                          // vết nứt dung nham
        if (i > 1 && i < BL - 2 && (i % 5 !== 0)) { const yy = Math.round(cyc); (GL || lv >= 2 ? lit : put)(x, yy, glowC); }
        if (i % 3 === 0) put(x, bot, ac[1]);
      } else if (he === 'bang') {
        const fac = (i % 6) < 3; if (fac) put(x, top + 1, ed[2]); else put(x, bot - 1, bl[1]);
        if (lv >= 2 && i % 5 === 2 && i < BL - 4) { put(x, top - 1, ed[3]); put(x, top - 2, ed[2]); if (lv >= 3) put(x + 1, top - 3, ed[3]); }
        if (GL && i % 4 === 0) lit(x, cy, glowC);
      } else if (he === 'hoa') {
        if (i % 2 === 0 && i < BL - 2) put(x, bot + 1, ed[1]);                                // răng cưa
        (GL ? lit : put)(x, bot, ed[2]);
        if (GL && i % 3 === 0 && i > 2) lit(x, top - 1, ed[3]);
        if (i % 4 === 2) put(x, cy - 1, bl[3]);
      } else if (he === 'thuy') {
        put(x, top, R(WP.acc)[2]); if (top + 1 <= bot) put(x, top + 1, R(WP.acc)[3]);        // sống lưng lươn xanh
        if (lv >= 2 && i % 4 === 1 && i < BL - 4) (GL ? lit : put)(x, top - 1, ac2);         // tia điện
      } else if (lv >= 1 && i > 2 && i < BL * 0.55 && i % 6 === 3) put(x, cy, bl[1]);
    }
    if (he === 'moc' && lv >= 2) { put(9, cy - 5, ac[3]); put(10, cy - 6, ac[2]); put(11, cy - 6, ac[3]); put(8, cy + 4, ac[2]); }
    if (he === 'moc') { put(7, cy - 1, gm); put(8, cy - 1, ac2); if (GL) { lit(7, cy - 1, glowC); for (const t of [0.35, 0.6]) { const x = bx0 + Math.round(BL * t); lit(x, cy - wTop - 1, ac2); put(x - 1, cy - wTop - 1, gm); put(x + 1, cy - wTop - 1, gm); } } }
    else if (he === 'tho') { put(7, cy - gh - 2, ac[3]); put(6, cy - gh - 3, ac[2]); put(7, cy + gh + 1, ac[1]); put(6, cy + gh + 2, ac[1]); (lv >= 2 ? lit : put)(8, cy - 1, gm); if (GL) { const x = bx0 + BL; put(x, cy - 1, bl[3]); put(x, cy, bl[2]); put(x + 1, cy, ed[2]); } }
    else if (he === 'bang') { for (let y = cy - gh; y <= cy + gh; y += 2) put(6, y, gd[3]); (lv >= 2 ? lit : put)(8, cy - 1, gm); }
    else if (he === 'hoa') { put(7, cy - gh - 1, gd[3]); put(6, cy - gh - 2, gd[3]); put(5, cy - gh - 2, gd[2]); put(6, cy + gh + 1, gd[2]); put(5, cy + gh + 2, gd[1]); (lv >= 2 ? lit : put)(8, cy - 1, gm); }
    else if (he === 'thuy') { (lv >= 2 ? lit : put)(8, cy - 1, gm); if (GL) { const x = bx0 + BL - 2; lit(x + 1, cy - 5, glowC); lit(x + 2, cy - 5, glowC); put(x, cy - 4, R(WP.acc)[2]); put(x - 1, cy - 4, R(WP.acc)[2]); } }
    else if (lv >= 1) put(8, cy - 1, gm);
    px = 4; py = cy;
  } else if (kind === 'db') {
    // dao găm cong: chuôi 4, chắn nhỏ, lưỡi 10..12 cong lên ở mũi
    for (let x = 0; x <= 3; x++) { put(x, cy, x % 2 ? gr[1] : gr[2]); put(x, cy - 1, x % 2 ? gr[3] : gr[2]); }
    put(-0 + 0, cy - 1, gd[3]);
    for (let y = cy - 3; y <= cy + 2; y++) put(4, y, y < cy ? gd[3] : gd[1]);
    const BL = 10 + Math.round(ext);
    for (let i = 0; i < BL; i++) {
      const x = 5 + i, u = i / (BL - 1), lift = Math.round(u * u * 2.4);
      let top = cy - 2 - lift + (i > BL - 3 ? 0 : 0), bot = cy + 1 - Math.round(u * u * 3.2);
      if (i === BL - 1) { top = cy - 2 - lift; bot = top; }
      for (let y = top; y <= bot; y++) { let c = bl[2]; if (y === top) c = ed[3]; else if (y === bot) c = bl[1]; put(x, y, c); }
      if (he === 'hoa' && i % 2 === 0 && i < BL - 2) put(x, bot + 1, ed[1]);
      if (he === 'thuy') put(x, top, R(WP.acc)[2]);
      if (he === 'tho' && i > 0 && i < BL - 2 && i % 3) (GL ? lit : put)(x, cy - 1 - Math.round(u * u * 1.6), glowC);
      if (he === 'bang' && lv >= 2 && i % 4 === 1) put(x, top - 1, ed[3]);
      if (he === 'moc' && i % 3 === 0 && i < BL - 2) put(x, top - 1, ed[2]);
      if (GL && he !== 'tho' && i % 3 === 1) lit(x, he === 'hoa' ? bot : top, he === 'hoa' ? ed[2] : glowC);
    }
    (lv >= 2 && he ? lit : put)(4, cy - 1, gm);
    if (he === 'moc' && lv >= 2) { put(3, cy - 3, ac[3]); put(2, cy - 3, ac[2]); }
    px = 2; py = cy;
  } else if (kind === 'hm') {
    // cán dài 18, đầu búa vuông góc 8×(12..14) — búa to quá khổ kiểu chibi
    for (let x = 0; x <= 18; x++) { put(x, cy, x % 4 === 1 ? gd[2] : gr[1]); put(x, cy - 1, x % 4 === 1 ? gd[3] : gr[2]); }
    put(0, cy - 1, gd[3]); put(0, cy, gd[2]); put(1, cy + 1, gd[1]);
    const hx0 = 16, hw = 8 + (he === 'tho' ? 1 : 0), hh = 6 + Math.round(ext * 0.7);
    for (let x = hx0; x < hx0 + hw; x++) for (let y = cy - hh; y <= cy + hh - 1; y++) {
      let c = bl[2]; const ex = x - hx0, ey = y - (cy - hh);
      if (ey === 0) c = ed[3]; else if (ey === 2 * hh - 1) c = bl[0]; else if (ex === 0) c = bl[3]; else if (ex === hw - 1) c = bl[1];
      if ((ey === 1 || ey === 2 * hh - 2) && ex > 0 && ex < hw - 1) c = ed[2];
      put(x, y, c);
    }
    for (const [x, y] of [[hx0, cy - hh], [hx0 + hw - 1, cy - hh], [hx0, cy + hh - 1], [hx0 + hw - 1, cy + hh - 1]]) L.d[y * L.w + x] = 0;
    // đai kim loại quanh đầu búa + chi tiết hệ
    for (let y = cy - hh + 1; y <= cy + hh - 2; y++) put(hx0 + 2, y, gd[2]);
    if (he === 'moc') { for (let y = cy - hh; y <= cy + hh - 1; y += 3) put(hx0 + hw - 2, y, ac[2]); put(hx0 + 4, cy - hh - 1, ac[3]); put(hx0 + 5, cy - hh - 1, ac[2]); put(hx0 + 4, cy - 1, gm); if (lv >= 2) { put(hx0 + 1, cy - hh - 1, ac2); put(hx0 + 6, cy + hh, ac[2]); } if (GL) { lit(hx0 + 4, cy - 1, ac2); lit(hx0 + 1, cy - hh - 1, ac2); } }
    else if (he === 'tho') { for (let k = 0; k < 2 * hh; k++) if (k % 3) (lv >= 2 ? lit : put)(hx0 + 4 + ((k >> 1) % 2), cy - hh + k, glowC); put(hx0 + hw, cy - 1, ed[2]); put(hx0 + hw + 1, cy - 1, ed[3]); put(hx0 + hw, cy, ed[1]); if (GL) { put(hx0 + hw + 2, cy - 1, ed[3]); } }
    else if (he === 'bang') { for (let x = hx0; x < hx0 + hw; x += 2) { put(x, cy - hh - 1, ed[3]); if (lv >= 2) put(x, cy - hh - 2, ed[2]); } (lv >= 2 ? lit : put)(hx0 + 4, cy - 1, gm); if (GL) { lit(hx0 + 3, cy - hh - 3, glowC); lit(hx0 + 5, cy + hh + 1, glowC); put(hx0 + 5, cy + hh, ed[3]); } }
    else if (he === 'hoa') { for (let x = hx0; x < hx0 + hw; x += 2) { (GL ? lit : put)(x, cy + hh, ed[2]); } put(hx0 + hw, cy - hh, gd[3]); put(hx0 + hw + 1, cy - hh - 1, gd[3]); (lv >= 2 ? lit : put)(hx0 + 4, cy - 1, gm); if (GL) for (let x = hx0 + 1; x < hx0 + hw; x += 2) lit(x, cy - hh - 1, ed[3]); }
    else if (he === 'thuy') { for (let y = cy - hh + 2; y <= cy + hh - 3; y += 2) put(hx0 + hw - 1, y, R(WP.acc)[2]); (lv >= 2 ? lit : put)(hx0 + 4, cy - 1, gm); if (lv >= 2) { put(hx0 + hw, cy - hh + 1, ac2); put(hx0 + hw + 1, cy - hh, ac2); } if (GL) { lit(hx0 + hw, cy - hh + 1, ac2); lit(hx0 + hw + 1, cy - hh, ac2); lit(hx0 + 4, cy - 1, glowC); } }
    else if (lv >= 1) { put(hx0 + 4, cy - 1, gm); }
    px = 4; py = cy;
  } else {
    // nỏ: báng 15, cánh cung vuông góc, dây, mũi tên lắp sẵn
    for (let x = 0; x <= 14; x++) { put(x, cy, gr[1]); put(x, cy - 1, x < 5 ? gr[2] : bl[2]); }
    put(0, cy + 1, gr[1]); put(1, cy + 1, gr[0]); put(2, cy + 1, gr[0]); put(0, cy + 2, gr[0]); put(1, cy + 2, gr[0]);
    put(5, cy + 1, gd[1]); put(5, cy + 2, gd[1]); put(6, cy + 2, gd[0]);
    const lim = 6 + Math.round(ext * 0.6);
    for (let k = -lim; k <= lim; k++) { const x = 12 - Math.round((k * k) / (lim * lim) * 3); put(x, cy - 1 + k, Math.abs(k) > lim - 2 ? ed[2] : (k < 0 ? bl[3] : bl[1])); put(x + 1, cy - 1 + k, gd[1]); }
    const sx = 9 - Math.round(ext * 0.3);
    for (let k = -lim + 1; k <= lim - 1; k++) { const t = Math.abs(k) / lim; const x = Math.round(sx + (12 - 3 - sx) * t); if (k !== 0) put(x, cy - 1 + k, chPk('#e8dcc0')); }
    for (let x = 6; x <= 16; x++) put(x, cy - 2, x >= 15 ? ed[3] : chPk('#c8b090'));
    put(17, cy - 2, ed[2]);
    if (he === 'moc') { put(13, cy - lim - 1, ac[3]); put(14, cy - lim - 2, ac[2]); put(13, cy + lim - 1, ac[2]); put(3, cy - 2, gm); if (lv >= 2) put(14, cy + lim, ac2); if (GL) { lit(3, cy - 2, ac2); lit(14, cy - lim - 2, ac2); } }
    else if (he === 'tho') { for (let x = 6; x <= 13; x += 2) (lv >= 2 ? lit : put)(x, cy, glowC); put(14, cy - 1, ac[3]); }
    else if (he === 'bang') { put(11, cy - lim - 2, ed[3]); put(11, cy + lim, ed[3]); (lv >= 2 ? lit : put)(3, cy - 2, gm); if (GL) { lit(16, cy - 2, glowC); lit(15, cy - 3, glowC); } }
    else if (he === 'hoa') { for (let k = -lim; k <= lim; k += 3) (GL ? lit : put)(13 - Math.round((k * k) / (lim * lim) * 3) + 1, cy - 1 + k, ed[2]); (lv >= 2 ? lit : put)(3, cy - 2, gm); }
    else if (he === 'thuy') { put(12, cy - lim - 1, R(WP.acc)[3]); put(12, cy + lim - 1, R(WP.acc)[2]); (lv >= 2 ? lit : put)(3, cy - 2, gm); if (lv >= 2) { put(16, cy - 3, ac2); } if (GL) lit(16, cy - 3, ac2); }
    else if (lv >= 1) put(3, cy - 2, gm);
    px = 3; py = cy;
  }
  pgCommit(G, L);
  // bàn tay ở chỗ cầm (có viền riêng, đè lên chuôi)
  if (handCol) { const hc = chRamp(handCol).map((h) => chPk(h)); put(px - 1, py - 1, hc[3]); put(px, py - 1, hc[2]); put(px - 1, py, hc[2]); put(px, py, hc[1]); if (kind !== 'db') { put(px + 1, py - 1, hc[2]); put(px + 1, py, hc[1]); } pgCommit(G, L); }
  // cắt khung gọn
  let x0 = FW, x1 = 0, y0 = FH, y1 = 0;
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) if (G.d[y * FW + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const out = PG(x1 - x0 + 1, y1 - y0 + 1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.d[(y - y0) * out.w + (x - x0)] = G.d[y * FW + x];
  const res = { G: out, px: px - x0 + 0.5, py: py - y0 + 0.5, glow: glow.map(([x, y]) => [x - x0, y - y0]), len: x1 - px, he, lv, kind };
  CHB.cache.set(key, res);
  return res;
  function y2(i) { return i % 2 === 0; }
}
