'use strict';
// =====================================================================
//  CORE: toán học, hình học va chạm, camera 2.5D, input, vẽ cơ bản
// =====================================================================
const TAU = Math.PI * 2, DEG = Math.PI / 180, FPS = 60;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
const angNorm = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const angDiff = (a, b) => angNorm(b - a);
const angTo = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);
const fmt = (n) => Math.round(n).toLocaleString('vi-VN');
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---------- màu ----------
const _colCache = {};
function hexRgb(h) {
  if (_colCache[h]) return _colCache[h];
  const n = parseInt(h.slice(1), 16);
  const r = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  _colCache[h] = r; return r;
}
function shade(h, amt) {
  const [r, g, b] = hexRgb(h);
  const f = amt >= 0 ? (c) => Math.round(c + (255 - c) * amt) : (c) => Math.round(c * (1 + amt));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function darkHex(h, amt) { const [r, g, b] = hexRgb(h); const f = (c) => Math.round(c * (1 - amt)).toString(16).padStart(2, '0'); return '#' + f(r) + f(g) + f(b); }
function rgba(h, a) { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; }

// ---------- hình dạng (toạ độ mặt đất, đơn vị mét) ----------
const circ = (x, y, r) => ({ t: 'c', x, y, r });
const ring = (x, y, r0, r1) => ({ t: 'ring', x, y, r0, r1 });
const cone = (x, y, dir, ang, len) => ({ t: 'cone', x, y, dir, ang, len });
const rect = (x, y, dir, len, w) => ({ t: 'rect', x, y, dir, len, w });
const multi = (...s) => ({ t: 'multi', s });

function shapeHit(s, px, py, pad = 0) {
  if (!s) return false;
  switch (s.t) {
    case 'c': return dist(s.x, s.y, px, py) <= s.r + pad;
    case 'ring': { const d = dist(s.x, s.y, px, py); return d >= s.r0 - pad && d <= s.r1 + pad; }
    case 'cone': {
      const d = dist(s.x, s.y, px, py);
      if (d > s.len + pad) return false;
      if (d <= pad + 0.3) return true;
      if (s.ang >= TAU - 0.01) return true;
      const a = Math.abs(angDiff(s.dir, angTo(s.x, s.y, px, py)));
      return a <= s.ang / 2 + Math.asin(Math.min(1, pad / d));
    }
    case 'rect': {
      const c = Math.cos(s.dir), sn = Math.sin(s.dir);
      const dx = px - s.x, dy = py - s.y;
      const u = dx * c + dy * sn, v = -dx * sn + dy * c;
      return u >= -pad && u <= s.len + pad && Math.abs(v) <= s.w / 2 + pad;
    }
    case 'multi': return s.s.some((q) => shapeHit(q, px, py, pad));
    case 'fn': return s.test(px, py);
  }
  return false;
}

// ---------- canvas & camera ----------
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
let VW = 1280, VH = 720, DPR = 1;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  VW = window.innerWidth; VH = window.innerHeight;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
}
window.addEventListener('resize', resize);
resize();

const K = 0.62; // nén trục dọc ~ camera nghiêng 52°
const cam = { x: 0, y: 0, S: 40, shake: 0, sx: 0, sy: 0, viewW: 22, kx: 0, ky: 0 };
function kick(a, amt) { cam.kx += Math.cos(a) * amt; cam.ky += Math.sin(a) * amt * K; }
function W2S(x, y, z = 0) { return [(x - cam.x) * cam.S + VW / 2 + cam.sx, (y - cam.y) * cam.S * K + VH / 2 - z * cam.S + cam.sy]; }
function S2W(px, py) { return [(px - VW / 2 - cam.sx) / cam.S + cam.x, (py - VH / 2 - cam.sy) / (cam.S * K) + cam.y]; }
function onScreen(x, y, m = 2) { const [sx, sy] = W2S(x, y); return sx > -m * cam.S && sx < VW + m * cam.S && sy > -m * cam.S && sy < VH + m * cam.S; }

function shapePath(s, scale = 1) {
  const S = cam.S;
  switch (s.t) {
    case 'c': { const [x, y] = W2S(s.x, s.y); const r = Math.max(0.05, s.r * scale); ctx.moveTo(x + r * S, y); ctx.ellipse(x, y, r * S, r * S * K, 0, 0, TAU); break; }
    case 'ring': {
      const r1 = Math.max(s.r0 + 0.02, s.r0 + (s.r1 - s.r0) * scale);
      const [x, y] = W2S(s.x, s.y);
      ctx.moveTo(x + r1 * S, y); ctx.ellipse(x, y, r1 * S, r1 * S * K, 0, 0, TAU);
      if (s.r0 > 0.01) { ctx.moveTo(x + s.r0 * S, y); ctx.ellipse(x, y, s.r0 * S, s.r0 * S * K, 0, TAU, 0, true); }
      break;
    }
    case 'cone': {
      const [ox, oy] = W2S(s.x, s.y); ctx.moveTo(ox, oy);
      const n = Math.max(6, Math.ceil(s.ang / (6 * DEG)));
      for (let i = 0; i <= n; i++) {
        const a = s.dir - s.ang / 2 + (s.ang * i) / n;
        const [x, y] = W2S(s.x + Math.cos(a) * s.len * scale, s.y + Math.sin(a) * s.len * scale);
        ctx.lineTo(x, y);
      }
      ctx.closePath(); break;
    }
    case 'rect': {
      const c = Math.cos(s.dir), sn = Math.sin(s.dir), L = s.len * scale, h = s.w / 2;
      const pts = [[0, -h], [L, -h], [L, h], [0, h]].map(([u, v]) => W2S(s.x + c * u - sn * v, s.y + sn * u + c * v));
      ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); break;
    }
    case 'multi': s.s.forEach((q) => shapePath(q, scale)); break;
  }
}

function fillEllipseW(x, y, r, col, z = 0) { const [sx, sy] = W2S(x, y, z); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(sx, sy, r * cam.S, r * cam.S * K, 0, 0, TAU); ctx.fill(); }

// khối cel-shaded: mảng phẳng sáng/tối + viền đậm (không gradient bóng nhựa)
function drawBlob(x, y, z, r, col, opt = {}) {
  const [sx, sy] = W2S(x, y, z);
  const R = r * cam.S, ry = R * (opt.squash || 0.86), rot = opt.rot || 0;
  const hex = col && col[0] === '#' ? col : '#888888';
  const dark = darkHex(hex, 0.38), line = opt.stroke || darkHex(hex, 0.72);
  ctx.beginPath(); ctx.ellipse(sx, sy, R, ry, rot, 0, TAU);
  ctx.fillStyle = dark; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = hex; ctx.beginPath(); ctx.ellipse(sx - R * 0.16, sy - ry * 0.2, R * 0.9, ry * 0.86, rot, 0, TAU); ctx.fill();
  ctx.fillStyle = shade(hex, 0.32); ctx.beginPath(); ctx.ellipse(sx - R * 0.38, sy - ry * 0.46, R * 0.34, ry * 0.2, rot - 0.35, 0, TAU); ctx.fill();
  if (opt.flash) { ctx.fillStyle = `rgba(255,255,255,${opt.flash})`; ctx.fillRect(sx - R, sy - ry, R * 2, ry * 2); }
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(sx, sy, R, ry, rot, 0, TAU);
  ctx.lineWidth = opt.lw || Math.max(1.6, Math.min(4, R * 0.075)); ctx.strokeStyle = line; ctx.stroke();
}
function drawShadow(x, y, r, a = 0.28) { const [sx, sy] = W2S(x + r * 0.12, y + r * 0.06); const R = r * cam.S; const g = ctx.createRadialGradient(sx, sy, R * 0.35, sx, sy, R); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(sx, sy, R, R * K, 0, 0, TAU); ctx.fill(); }

function text(str, x, y, o = {}) {
  ctx.font = `${o.bold ? '700 ' : ''}${o.size || 14}px "Be Vietnam Pro", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'alphabetic';
  if (o.stroke) { ctx.lineWidth = o.sw || 3; ctx.strokeStyle = o.stroke; ctx.strokeText(str, x, y); }
  ctx.fillStyle = o.color || '#fff'; ctx.fillText(str, x, y);
}
function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

// mẫu sọc cho decal T3 / chế độ mù màu
function makeStripe(col, gap) {
  const c = document.createElement('canvas'); c.width = c.height = gap; const g = c.getContext('2d');
  g.strokeStyle = col; g.lineWidth = gap * 0.28; g.beginPath();
  g.moveTo(-gap, gap); g.lineTo(gap, -gap); g.moveTo(0, gap * 2); g.lineTo(gap * 2, 0); g.moveTo(-gap * 0.0, gap); g.lineTo(gap, 0); g.stroke();
  return ctx.createPattern(c, 'repeat');
}
let STRIPE_T3 = null, STRIPE_T2 = null;
function initPatterns() { STRIPE_T3 = makeStripe('rgba(0,0,0,0.38)', 12); STRIPE_T2 = makeStripe('rgba(0,0,0,0.22)', 18); }

// ---------- input ----------
const input = { keys: {}, pressed: {}, mx: VW / 2, my: VH / 2, mdown: false, mpressed: false, mreleased: false, rdown: false, rpressed: false };
const BLOCK_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
  if (!input.keys[e.code]) input.pressed[e.code] = true;
  input.keys[e.code] = true;
  if (BLOCK_KEYS.has(e.code)) e.preventDefault();
});
window.addEventListener('keyup', (e) => { input.keys[e.code] = false; });
window.addEventListener('blur', () => { input.keys = {}; input.mdown = false; input.rdown = false; });
cv.addEventListener('mousemove', (e) => { input.mx = e.clientX; input.my = e.clientY; });
cv.addEventListener('mousedown', (e) => {
  if (e.button === 0) { input.mdown = true; input.mpressed = true; }
  if (e.button === 2) { input.rdown = true; input.rpressed = true; }
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) { if (input.mdown) input.mreleased = true; input.mdown = false; }
  if (e.button === 2) input.rdown = false;
});
cv.addEventListener('contextmenu', (e) => e.preventDefault());
function clearPressed() { input.pressed = {}; input.mpressed = false; input.mreleased = false; input.rpressed = false; }
const key = (c) => !!input.keys[c];
const keyP = (c) => !!input.pressed[c];

// ---------- lưu trữ ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } },
};
