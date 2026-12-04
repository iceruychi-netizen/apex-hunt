// =====================================================================
//  THÔNG BÁO + CHUYỂN CẢNH (pixel)
//   · Toast: tin hệ thống (dọn sạch, rương, đổi pha, cuồng nộ, phá bộ phận...)
//     trượt xuống dưới thanh boss, xếp chồng, tự mờ.
//   · Số sát thương / chữ nổi: chữ số pixel, nảy lên, bạo kích to vàng.
//   · Chuyển cảnh: màn hình mở ra từ tâm bằng các ô vuông (khi vào màn, về trại).
//   · Ngã: màn hình nhạt màu + viền đỏ trước bảng thất bại; hạ boss: băng rôn lớn.
// =====================================================================
const TOAST = { list: [] };
function toast(text, col = '#ffe2a0', o = {}) {
  if (!text) return;
  const last = TOAST.list[TOAST.list.length - 1]; if (last && last.text === text && last.t < 40) { last.t = 0; last.n = (last.n || 1) + 1; return; }
  TOAST.list.push({ text, col, sub: o.sub || '', icon: o.icon || null, big: !!o.big, t: 0, life: o.life || (o.big ? 170 : 130) });
  if (TOAST.list.length > 4) TOAST.list.shift();
}
// tin hệ thống đi qua floatText → chuyển thành toast
const TOAST_RULES = [
  [/^Đã dọn sạch!?$/, '#9fffb0', 'Mở cổng sang màn kế tiếp', true],
  [/^Rương xuất hiện!?$/, '#ffd27a', 'Tới gần và bấm F để mở'],
  [/^PHA [23]$/, '#ff9a6a', 'Boss mạnh lên'],
  [/^CUỒNG NỘ!?$/, '#ff5a3a', 'Đòn đánh nhanh và mạnh hơn'],
  [/^Bão cát!?$/, '#e0c070', 'Tầm nhìn bị che'],
  [/^HƠI THỞ THỨ HAI!?$/, '#9fffe0', 'Hồi lại 30% máu', true],
  [/^(PHÁ|CẮT ĐỨT) /, '#bfffa8', 'Nhận thêm nguyên liệu khi hạ boss'],
  [/^ĐÃ HẠ /, null],
];
const _floatTextT = floatText;
floatText = function (x, y, str, col, size, z) {
  if (typeof str === 'string' && SCENE === 'game') for (const [re, c, sub, big] of TOAST_RULES) if (re.test(str)) { if (!c) return; toast(str.replace(/!$/, '').toUpperCase(), c, { sub, big }); try { SFX.click && SFX.click(); } catch (e) { } return; }
  return _floatTextT(x, y, str, col, size, z);
};
function drawToasts() {
  const g = ctx, L = TOAST.list; if (!L.length) return;
  const steps = TOAST.lastT == null ? 1 : Math.max(0, Math.min(10, W.time - TOAST.lastT)); TOAST.lastT = W.time;
  const b = W.boss, baseY = b && !b.dead ? 132 + (b.parts.some((q) => q.brk) ? 36 : 0) : 96;
  let y = baseY;
  for (const t of L) {
    t.t += steps || (PAUSED ? 0 : 0);
    const k = t.t / t.life, inA = Math.min(1, t.t / 10), outA = Math.min(1, (t.life - t.t) / 20), a = Math.max(0, Math.min(inA, outA));
    if (a <= 0) continue;
    g.save(); g.font = `${t.big ? 34 : 26}px ${PXUI.font}`; const tw = g.measureText(t.text + (t.n > 1 ? ` x${t.n}` : '')).width; g.font = `16px ${PXUI.font}`; const sw = t.sub ? g.measureText(t.sub).width : 0; g.restore();
    const w = Math.round(Math.max(tw, sw) + 56), h = t.big ? (t.sub ? 64 : 48) : (t.sub ? 54 : 40), x = Math.round(VW / 2 - w / 2), yy = Math.round(y - (1 - inA) * 16);
    g.save(); g.globalAlpha = a;
    pxNine(g, t.big ? 'gold' : 'panel', x, yy, w, h, 2);
    g.fillStyle = t.col; g.fillRect(x + 12, yy + 12, 6, h - 24); g.fillRect(x + w - 18, yy + 12, 6, h - 24);
    pxText(g, t.text + (t.n > 1 ? ` x${t.n}` : ''), VW / 2, yy + (t.big ? 36 : 30), t.big ? 34 : 26, t.col, { align: 'center', sw: 5 });
    if (t.sub) pxText(g, t.sub, VW / 2, yy + h - 10, 16, '#d8c8a8', { align: 'center', sw: 3 });
    g.restore();
    y += h + 6; void k;
  }
  TOAST.list = L.filter((t) => t.t < t.life);
}
// ---------- số sát thương & chữ nổi kiểu pixel ----------
drawTexts = function () {
  const g = ctx, placed = [];
  for (const t of W.texts) {
    let [sx, sy] = W2S(t.x, t.y, t.z); const a = 1 - Math.max(0, (t.t - t.life * 0.6) / (t.life * 0.4)); if (a <= 0) continue;
    if (t.ox == null) { // lần đầu: lệch ngang nhẹ + xếp chồng nếu đè lên số vừa hiện
      t.ox = Math.round((Math.random() - 0.5) * 16); t.oy = 0;
      for (let k = 0; k < 5; k++) { const hit = placed.some((q) => q.t < 14 && Math.abs(q.x - (sx + t.ox)) < 34 && Math.abs(q.y - (sy + t.oy)) < 18); if (!hit) break; t.oy -= 18; }
    }
    sx += t.ox; sy += t.oy; placed.push({ x: sx, y: sy, t: t.t });
    const pop = Math.max(0, 1 - t.t / 6);
    g.save(); g.globalAlpha = a;
    const s = typeof t.str === 'string' ? t.str : String(t.str);
    const crit = /^\d+!$/.test(s), num = /^\d+$/.test(s);
    if (num || crit) {
      const v = parseInt(s, 10), u = crit ? 4 : (v >= 80 || (t.size || 15) >= 19) ? 3 : 2, col = crit ? '#ffcf3a' : t.col;
      const jump = Math.round(pop * 6);
      if (crit) pxText(g, 'BẠO KÍCH', sx, sy - u * 7 - 4 - jump, 18, '#fff4c0', { align: 'center', sw: 4, stroke: '#5a1a00' });
      pxNum(g, crit ? s.slice(0, -1) : s, sx, sy - u * 5 - jump, u + (pop > 0.5 ? 1 : 0), col, { align: 'center', hi: crit ? '#fff6c8' : 'rgba(255,255,255,0.55)' });
    } else {
      pxText(g, s, sx, sy - Math.round(pop * 5), Math.round((t.size || 15) * 1.35), t.col || '#fff', { align: 'center', sw: 4 });
    }
    g.restore();
  }
};
// ---------- chuyển cảnh mở bằng ô vuông ----------
const TRANS = { t: 99, dur: 34, col: '#07050a' };
function pxTransition(dur = 34) { TRANS.t = 0; TRANS.dur = dur; }
function drawTransition() {
  if (TRANS.t >= TRANS.dur) return;
  TRANS.t++;
  const g = ctx, cs = 32, k = TRANS.t / TRANS.dur, cx = VW / 2, cy = VH / 2, maxD = Math.hypot(cx, cy) / cs + 2;
  g.save(); g.fillStyle = TRANS.col;
  for (let y = 0; y < VH; y += cs) for (let x = 0; x < VW; x += cs) {
    const d = (Math.abs(x + cs / 2 - cx) + Math.abs(y + cs / 2 - cy)) / cs / maxD; // hình thoi
    const open = clamp((k * 1.35 - d * 0.75) * 3, 0, 1); if (open >= 1) continue;
    const sz = Math.round(cs * (1 - open)); g.fillRect(x + (cs - sz) / 2, y + (cs - sz) / 2, sz, sz);
  }
  g.restore();
}
const _loadStageT = loadStage; loadStage = function (...a) { const r = _loadStageT.apply(this, a); pxTransition(); TOAST.list.length = 0; return r; };
const _enterHubT = enterHub; enterHub = function (...a) { const r = _enterHubT.apply(this, a); pxTransition(40); TOAST.list.length = 0; return r; };
// ---------- ngã / hạ boss ----------
function drawEndOverlays() {
  const g = ctx;
  if (P && P.dead && W.kind !== 'hub') {
    const k = clamp((W.endT || 0) / 80, 0, 1);
    g.save(); g.globalCompositeOperation = 'saturation'; g.globalAlpha = k * 0.85; g.fillStyle = 'hsl(0,0%,50%)'; g.fillRect(0, 0, VW, VH); g.restore();
    const gr = g.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.25, VW / 2, VH / 2, Math.max(VW, VH) * 0.7); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(90,0,0,${0.6 * k})`); g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
    if (k > 0.3) { g.save(); g.globalAlpha = clamp((k - 0.3) / 0.3, 0, 1); pxText(g, 'GỤC NGÃ...', VW / 2, VH * 0.42, 64, '#ff8a7a', { align: 'center', sw: 8 }); g.restore(); }
  }
  const b = W.boss;
  if (b && b.dead && b.deadT < 100 && W.kind !== 'hub') {
    const t = b.deadT, a = Math.min(1, t / 12, (100 - t) / 16);
    if (a > 0) {
      g.save(); g.globalAlpha = a;
      const w = Math.min(820, VW - 60), h = 120, x = Math.round(VW / 2 - w / 2), y = Math.round(VH * 0.3 - h / 2);
      pxNine(g, 'gold', x, y, w, h, 3);
      pxText(g, 'ĐÃ HẠ', VW / 2, y + 40, 26, '#ffe2a0', { align: 'center', sw: 4 });
      pxText(g, b.def.name.toUpperCase(), VW / 2, y + 92, 58, '#fff2d8', { align: 'center', sw: 7 });
      g.restore();
    }
  }
}
// gắn vào HUD (vẽ trên cùng)
const _drawHUDFx = drawHUD;
drawHUD = function () { _drawHUDFx(); try { drawEndOverlays(); drawToasts(); drawTransition(); } catch (e) { console.error(e); } };
