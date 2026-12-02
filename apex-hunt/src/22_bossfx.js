// =====================================================================
//  HIỆU ỨNG CHIÊU THỨC RIÊNG TỪNG BOSS
//  Mỗi khi boss/mini-boss tạo vùng sát thương, vùng đó "nở" thành hiệu ứng theo chất của nó:
//  gai xuyên đất, lửa cuộn, sét giật, nước bắn, cánh hoa, lông băng… theo hình vùng đánh
//  (tròn = nện, nón = quét/phun, chữ nhật = lao/xuyên, vành = sóng). Chiêu tối thượng (tier 3)
//  thêm vòng ấn chú, cột sáng trời, loé màn hình và rung mạnh.
// =====================================================================
const BFX = [];
const BTH = {
  sylvaroth: { c1: '#8aff5a', c2: '#ff7ae0', c3: '#2e5a20', glow: '170,255,120', spike: 'thorn', mote: 'petal', mist: '190,120,255', motes2: ['#ff8ad8', '#e87ac4', '#c24f9e', '#fff6a0'] },
  ape: { c1: '#c8a060', c2: '#7fd04a', c3: '#3a2a18', glow: '220,255,160', spike: 'root', mote: 'leaf', mist: '140,118,80', motes2: ['#5e9a3a', '#3e7a2c', '#8a6a3a'] },
  karkadonn: { c1: '#ffb060', c2: '#ff6a1a', c3: '#4a3a30', glow: '255,170,80', spike: 'rock', mote: 'debris', mist: '200,160,100', motes2: ['#8a7a6a', '#5a4a40', '#c8a070'] },
  centipede: { c1: '#e8c070', c2: '#c86bff', c3: '#5a3a18', glow: '230,190,255', spike: 'sand', mote: 'debris', mist: '210,175,115', motes2: ['#d8b070', '#a08050', '#c86bff'] },
  glaciavern: { c1: '#bfe8ff', c2: '#ffffff', c3: '#3a6a90', glow: '150,220,255', spike: 'ice', mote: 'snow', mist: '210,240,255', motes2: ['#ffffff', '#dff6ff', '#a8d8f8'] },
  wolf: { c1: '#dff6ff', c2: '#6ad8ff', c3: '#3a5a78', glow: '170,235,255', spike: 'ice', mote: 'snow', mist: '225,242,255', motes2: ['#ffffff', '#cfeeff'], claw: true },
  ignis: { c1: '#ff7a1a', c2: '#ffe08a', c3: '#1a0c08', glow: '255,120,30', spike: 'obsidian', mote: 'ember', mist: '70,34,20', motes2: ['#ffb347', '#ff6a1a', '#ffe08a'], fire: true },
  turtle: { c1: '#ff8a2e', c2: '#ffe08a', c3: '#2a1a14', glow: '255,140,40', spike: 'magma', mote: 'ember', mist: '200,190,170', motes2: ['#ff8a2e', '#ffd27a', '#5a4a44'], fire: true },
  thalassor: { c1: '#5affd8', c2: '#bffff0', c3: '#0e3a48', glow: '90,255,220', spike: 'coral', mote: 'bubble', mist: '20,70,100', motes2: ['#7affe0', '#bffff0', '#2fbfa0'], water: true },
  eel: { c1: '#f0ff6a', c2: '#8ae0ff', c3: '#123a4a', glow: '240,255,140', spike: 'bolt', mote: 'spark', mist: '120,200,255', motes2: ['#f0ff6a', '#ffffff', '#8ae0ff'], elec: true },
};
const fxAdd = (o) => { bfxCheck(); if (BFX.length > 900) BFX.splice(0, BFX.length - 800); o.t0 = W.time; BFX.push(o); return o; };
const rnd = (a, b) => a + Math.random() * (b - a);
let BFX_W = null, BFX_T = 0;
function bfxCheck() { if (BFX_W !== W || W.time < BFX_T) { BFX.length = 0; BFX_W = W; } BFX_T = W.time; }

// ---------------- sinh hiệu ứng theo hình vùng đánh ----------------
function fxImpact(T, x, y, r, big) {
  const S = big ? 1.6 : 1;
  fxAdd({ k: 'glow', x, y, z: 0.4, r: Math.min(r * 1.1 * S, 7), col: T.glow, life: 14 });
  fxAdd({ k: 'shock', x, y, r: r * 1.15, col: T.c1, col2: T.c2, life: 22, w: big ? 16 : 10 });
  if (big) fxAdd({ k: 'shock', x, y, r: r * 1.8, col: T.c2, col2: '#ffffff', life: 34, w: 8, delay: 4 });
  const n = Math.round((6 + r * 4) * S * (T.fire || T.elec || T.water ? 0.45 : 1));
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU), d = Math.sqrt(Math.random()) * r * 0.95; fxAdd({ k: 'spike', style: T.spike, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, h: rnd(0.5, 1.3) * (0.6 + r * 0.25) * S * (1 - d / r * 0.4), w: rnd(0.16, 0.3) * S, lean: rnd(-0.3, 0.3), life: rnd(38, 52), delay: Math.round(d / r * 6), T }); }
  for (let i = 0; i < 14 * S; i++) { const a = rnd(0, TAU), s = rnd(3, 9) * S; fxAdd({ k: 'shard', x, y, z: 0.3, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rnd(4, 9), rot: rnd(0, TAU), vr: rnd(-0.4, 0.4), s: rnd(0.08, 0.2) * S, col: T.motes2[i % T.motes2.length], life: rnd(32, 48), T }); }
  for (let i = 0; i < 6 * S; i++) { const a = rnd(0, TAU); fxAdd({ k: 'mist', x: x + Math.cos(a) * r * 0.6, y: y + Math.sin(a) * r * 0.4, r: rnd(0.8, 1.4) * (0.5 + r * 0.2), col: T.mist, life: rnd(40, 60), vx: Math.cos(a) * 0.8, vy: Math.sin(a) * 0.5 }); }
  fxMotes(T, x, y, r, 10 * S);
  if (T.fire) for (let i = 0; i < 12 * S; i++) { const a = rnd(0, TAU), d = Math.random() * r; fxAdd({ k: 'flame', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, s: rnd(0.4, 0.8) * S, life: rnd(26, 40), delay: Math.round(rnd(0, 8)) }); }
  if (T.elec) { for (let i = 0; i < 5 * S; i++) { const a = rnd(0, TAU), d = r * rnd(0.6, 1.2); fxAdd({ k: 'bolt', x0: x, y0: y, z0: 0.6, x1: x + Math.cos(a) * d, y1: y + Math.sin(a) * d, z1: 0.1, col: T.c1, life: 12, delay: Math.round(rnd(0, 6)) }); } fxAdd({ k: 'bolt', x0: x, y0: y, z0: 14, x1: x, y1: y, z1: 0, col: '#ffffff', w: 5, life: 10 }); }
  if (T.water) { for (let i = 0; i < 22 * S; i++) { const a = rnd(0, TAU), s = rnd(2, 6); fxAdd({ k: 'drop', x: x + Math.cos(a) * r * 0.3, y: y + Math.sin(a) * r * 0.3, z: 0.2, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rnd(6, 12), col: T.c2, life: 40 }); } for (let k = 0; k < 3; k++) fxAdd({ k: 'ripple', x, y, r: r * (0.6 + k * 0.4), col: T.c1, life: 30, delay: k * 5 }); }
  if (T.claw) fxAdd({ k: 'claw', x, y, a: rnd(0, TAU), r: r * 1.1, col: T.c2, life: 14 });
  if (big) { fxAdd({ k: 'pillar', x, y, r: r * 0.5, col: T.glow, life: 30 }); fxAdd({ k: 'rune', x, y, r: r * 1.25, col: T.c1, life: 46 }); }
}
function fxSweep(T, x, y, dir, ang, len, big) {
  const S = big ? 1.5 : 1;
  fxAdd({ k: 'wedge', x, y, dir, ang, len, col: T.c1, col2: T.c2, glow: T.glow, life: 16 });
  const n = Math.round(len * 3 * S);
  for (let i = 0; i < n; i++) { const a = dir + rnd(-ang / 2, ang / 2), d = rnd(0.3, 1) * len; const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; const dl = Math.round(d / len * 8);
    if (T.fire) fxAdd({ k: 'flame', x: px, y: py, s: rnd(0.4, 0.75) * S, life: rnd(22, 36), delay: dl });
    else if (T.elec) { if (i % 3 === 0) fxAdd({ k: 'bolt', x0: x, y0: y, z0: 0.8, x1: px, y1: py, z1: 0.2, col: T.c1, life: 10, delay: dl }); }
    else if (T.water) fxAdd({ k: 'drop', x: x + Math.cos(a) * 0.5, y: y + Math.sin(a) * 0.5, z: 0.8, vx: Math.cos(a) * d * 2.4, vy: Math.sin(a) * d * 2.4, vz: rnd(2, 5), col: i % 2 ? T.c1 : T.c2, life: 26, delay: dl });
    else if (i % 2 === 0) fxAdd({ k: 'spike', style: T.spike, x: px, y: py, h: rnd(0.4, 1.0) * S, w: rnd(0.14, 0.24), lean: rnd(-0.3, 0.3), life: rnd(30, 42), delay: dl, T });
    if (i % 2) fxAdd({ k: 'mote', type: T.mote, x: px, y: py, z: rnd(0.2, 1.5), vx: Math.cos(a) * 2, vy: Math.sin(a) * 2, col: T.motes2[i % T.motes2.length], life: rnd(30, 50), delay: dl });
  }
  if (T.claw || (!T.fire && !T.water && !T.elec)) fxAdd({ k: 'claw', x: x + Math.cos(dir) * len * 0.5, y: y + Math.sin(dir) * len * 0.5, a: dir + Math.PI / 2, r: len * 0.55, col: T.c2, life: 14, n: T.claw ? 3 : 2 });
  for (let i = 0; i < 4 * S; i++) { const a = dir + rnd(-ang / 2, ang / 2), d = rnd(0.4, 0.9) * len; fxAdd({ k: 'mist', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, r: rnd(0.8, 1.4), col: T.mist, life: 44, vx: Math.cos(a), vy: Math.sin(a) * 0.6 }); }
}
function fxLine(T, x, y, dir, len, w, big) {
  const S = big ? 1.5 : 1, c = Math.cos(dir), s = Math.sin(dir);
  fxAdd({ k: 'streak', x, y, dir, len, w, col: T.c1, glow: T.glow, life: 18 });
  const n = Math.max(4, Math.round(len * 1.5 * S));
  for (let i = 0; i < n; i++) { const d = (i + 0.5) / n * len, off = rnd(-0.5, 0.5) * w; const px = x + c * d - s * off, py = y + s * d + c * off; const dl = Math.round(i / n * 14);
    if (T.fire) { fxAdd({ k: 'flame', x: px, y: py, s: rnd(0.5, 0.9) * S, life: rnd(26, 40), delay: dl }); }
    else if (T.elec) { if (i % 2 === 0) fxAdd({ k: 'bolt', x0: px - c * len / n, y0: py - s * len / n, z0: 0.5, x1: px, y1: py, z1: 0.4, col: T.c1, life: 12, delay: dl }); }
    else if (T.water) { fxAdd({ k: 'drop', x: px, y: py, z: 0.2, vx: -s * rnd(-3, 3), vy: c * rnd(-3, 3), vz: rnd(5, 9), col: T.c2, life: 34, delay: dl }); }
    else fxAdd({ k: 'spike', style: T.spike, x: px, y: py, h: rnd(0.6, 1.3) * S, w: rnd(0.18, 0.3), lean: rnd(-0.25, 0.25), life: rnd(34, 46), delay: dl, T });
    if (i % 2 === 0) fxAdd({ k: 'mist', x: px, y: py, r: rnd(0.6, 1.0) * Math.max(1, w * 0.5), col: T.mist, life: 40, delay: dl });
  }
}
function fxRing(T, x, y, r0, r1, big) {
  fxAdd({ k: 'shock', x, y, r: r1, col: T.c1, col2: T.c2, life: 26, w: 12 });
  const n = Math.round((r1 + r0) * 2.2);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rnd(-0.1, 0.1), d = rnd(r0, r1); fxAdd({ k: 'spike', style: T.spike, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, h: rnd(0.6, 1.2) * (big ? 1.4 : 1), w: rnd(0.16, 0.26), lean: rnd(-0.2, 0.2), life: 40, delay: Math.round((d - r0) * 1.5), T }); }
  if (T.water) for (let k = 0; k < 3; k++) fxAdd({ k: 'ripple', x, y, r: r1 * (0.7 + k * 0.2), col: T.c1, life: 30, delay: k * 4 });
}
function fxMotes(T, x, y, r, n) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), d = Math.random() * r; fxAdd({ k: 'mote', type: T.mote, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, z: rnd(0.2, 1.2), vx: Math.cos(a) * rnd(0.5, 2), vy: Math.sin(a) * rnd(0.5, 2), col: T.motes2[i % T.motes2.length], life: rnd(40, 70) }); } }
function fxScreen(T, big) { fxAdd({ k: 'screen', col: T.glow, life: big ? 22 : 12, a: big ? 0.2 : 0.1 }); }

function fxForShape(T, shape, big) {
  if (!shape) return;
  if (typeof shape === 'function') { try { shape = shape(); } catch (e) { return; } }
  if (!shape) return;
  switch (shape.t) {
    case 'c': fxImpact(T, shape.x, shape.y, Math.min(shape.r, 12), big); break;
    case 'cone': fxSweep(T, shape.x, shape.y, shape.dir, shape.ang, Math.min(shape.len, 16), big); break;
    case 'rect': fxLine(T, shape.x, shape.y, shape.dir, Math.min(shape.len, 40), shape.w, big); break;
    case 'ring': fxRing(T, shape.x, shape.y, shape.r0, Math.min(shape.r1, 18), big); break;
    case 'multi': (shape.s || []).forEach((q) => fxForShape(T, q, big)); break;
    case 'fn': fxScreen(T, true); fxStorm(T); break;
  }
}
// chiêu phủ toàn sân: bão hiệu ứng khắp đấu trường
function fxStorm(T) {
  for (let i = 0; i < 26; i++) { const x = rnd(-W.aw / 2, W.aw / 2), y = rnd(-W.ah / 2, W.ah / 2); fxImpact(T, x, y, rnd(1.2, 2.2), false); }
  for (let i = 0; i < 6; i++) fxAdd({ k: 'pillar', x: rnd(-W.aw / 2, W.aw / 2), y: rnd(-W.ah / 2, W.ah / 2), r: 1.2, col: T.glow, life: 34, delay: i * 3 });
}
function bossKey(b) { return b && b.def ? (b.key || (MODELS && Object.keys(MODELS).find((k) => MODELS[k] && b.def.en && b.def.en.toLowerCase().includes(k)))) : null; }
function fxOnBossHit(b, shape, o, life) {
  const T = BTH[b.key]; if (!T) return;
  if (BFX_W !== W) { BFX.length = 0; BFX_W = W; }
  const big = (o && o.tier === 3) || (b.cur && b.cur.tier === 3);
  if (typeof shape === 'function' && life > 12) fxAdd({ k: 'follow', fn: shape, T, life, big }); else fxForShape(T, shape, big);
  if (big) { fxScreen(T, true); shake(16); hitStop = Math.max(hitStop, 4); }
}
// ---- móc vào hệ thống đòn ----
const _hitFx0 = hit;
hit = function (b, shape, pct, life, o = {}) { const h = _hitFx0(b, shape, pct, life, o); if (h && b && b.def && BTH[b.key] && !o.noFx) try { fxOnBossHit(b, shape, o, life); } catch (e) { console.error(e); } return h; };
const _rawHitFx0 = rawHit;
rawHit = function (b, shape, pct, life, o = {}) { const h = _rawHitFx0(b, shape, pct, life, o); if (b && b.def && BTH[b.key] && !o.noFx && shape) try { fxOnBossHit(b, shape, o, life); } catch (e) { console.error(e); } return h; };
// điềm báo chiêu tối thượng: vòng ấn chú + hào quang quanh boss ngay khi bắt đầu gồng
const _decalFx0 = decal;
decal = function (b, shape, f, tier, extra) {
  const d = _decalFx0(b, shape, f, tier, extra);
  if (tier === 3 && b && b.def && BTH[b.key]) { const T = BTH[b.key]; if (BFX_W !== W) { BFX.length = 0; BFX_W = W; } const s = shape && shape.t === 'c' ? shape : { x: b.x, y: b.y, r: 6 }; fxAdd({ k: 'rune', x: s.x, y: s.y, r: Math.min(s.r || 6, 14), col: T.c1, life: f, charge: true }); fxAdd({ k: 'aura', b, col: T.glow, life: f, T }); }
  return d;
};
// quái nhỏ cũng có tia nhỏ theo hệ map khi ra đòn
const MOB_TH = ['ape', 'centipede', 'wolf', 'turtle', 'eel'];
const _mobHitFx0 = mobHit;
mobHit = function (m, shape, pct, life, o = {}) { _mobHitFx0(m, shape, pct, life, o); try { const T = BTH[MOB_TH[m.def.map]]; if (!T) return; if (BFX_W !== W) { BFX.length = 0; BFX_W = W; } if (shape.t === 'cone') { fxAdd({ k: 'claw', x: shape.x + Math.cos(shape.dir) * shape.len * 0.6, y: shape.y + Math.sin(shape.dir) * shape.len * 0.6, a: shape.dir + Math.PI / 2, r: shape.len * 0.6, col: T.c2, life: 10, n: 2 }); fxMotes(T, shape.x + Math.cos(shape.dir), shape.y + Math.sin(shape.dir), 0.8, 4); } else if (shape.t === 'c') { fxAdd({ k: 'shock', x: shape.x, y: shape.y, r: shape.r, col: T.c1, col2: T.c2, life: 16, w: 6 }); fxMotes(T, shape.x, shape.y, shape.r, 6); } } catch (e) { /* bỏ qua */ } };

// ---------------- vẽ ----------------
function spikePoly(st, x, y, hS, wS, lean) {
  // trả về đa giác gai (toạ độ màn hình) + màu theo kiểu
  return [[x - wS, y], [x - wS * 0.35 + lean * hS * 0.4, y - hS * 0.62], [x + lean * hS, y - hS], [x + wS * 0.45 + lean * hS * 0.3, y - hS * 0.55], [x + wS, y]];
}
const SPK = {
  thorn: ['#2e5a20', '#4e8a32', '#10200a', '#ff8ad8'], root: ['#5a4028', '#86643e', '#1e140a', '#7fd04a'], rock: ['#6a5a4a', '#8a7a68', '#2a2018', '#ffb060'], sand: ['#c8a060', '#e8c88a', '#5a3a18', '#fff0c0'],
  ice: ['#9fd8f8', '#e8f8ff', '#2a6a96', '#ffffff'], obsidian: ['#1a1220', '#3a3048', '#000000', '#ff7a1a'], magma: ['#3a1a10', '#ff8a2e', '#120604', '#ffe08a'], coral: ['#1f6e78', '#5affd8', '#062a30', '#bffff0'], bolt: ['#3a5a7a', '#f0ff6a', '#0a1a2a', '#ffffff'],
};
function drawBossFx() {
  bfxCheck();
  if (!BFX.length) return;
  const S = cam.S, now = W.time;
  ctx.save();
  for (let i = 0; i < BFX.length; i++) {
    const f = BFX[i]; const age = now - f.t0 - (f.delay || 0); if (age < 0) continue; if (age > f.life) { f.dead = true; continue; }
    const k = age / f.life, a = 1 - k;
    switch (f.k) {
      case 'glow': { const [x, y] = W2S(f.x, f.y, f.z); const R = f.r * S * (0.5 + k); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(255,255,255,${0.9 * a})`); g.addColorStop(0.25, `rgba(${f.col},${0.7 * a})`); g.addColorStop(1, `rgba(${f.col},0)`); ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2); break; }
      case 'shock': { const [x, y] = W2S(f.x, f.y, 0.05); const e = 1 - Math.pow(1 - k, 3), R = f.r * (0.2 + 0.85 * e) * S; ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = f.w * a + 2; ctx.strokeStyle = rgba(f.col, 0.85 * a); ctx.beginPath(); ctx.ellipse(x, y, R, R * K, 0, 0, TAU); ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = rgba(f.col2 || '#ffffff', 0.9 * a); ctx.beginPath(); ctx.ellipse(x, y, R * 0.97, R * K * 0.97, 0, 0, TAU); ctx.stroke(); const g = ctx.createRadialGradient(x, y, R * 0.6, x, y, R); g.addColorStop(0, rgba(f.col, 0)); g.addColorStop(1, rgba(f.col, 0.22 * a)); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, R, R * K, 0, 0, TAU); ctx.fill(); break; }
      case 'spike': {
        const st = f.style, cols = SPK[st] || SPK.rock; const [x, y] = W2S(f.x, f.y, 0);
        const rise = Math.min(1, age / 5), ov = rise < 1 ? 1 + Math.sin(rise * Math.PI) * 0.25 : 1, sink = age > f.life - 10 ? (f.life - age) / 10 : 1;
        const hS = f.h * S * rise * ov * sink, wS = f.w * S;
        if (st === 'sand') { ctx.globalCompositeOperation = 'source-over'; const g = ctx.createLinearGradient(x, y - hS * 1.6, x, y); g.addColorStop(0, rgba(cols[1], 0)); g.addColorStop(0.4, rgba(cols[0], 0.7 * sink)); g.addColorStop(1, rgba(cols[2], 0.6 * sink)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - wS * 1.2, y); ctx.quadraticCurveTo(x - wS * 0.2, y - hS, x - wS * 1.4, y - hS * 1.6); ctx.lineTo(x + wS * 1.4, y - hS * 1.6); ctx.quadraticCurveTo(x + wS * 0.2, y - hS, x + wS * 1.2, y); ctx.closePath(); ctx.fill(); break; }
        if (st === 'bolt') { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(cols[1], sink); ctx.lineWidth = 3; ctx.beginPath(); let yy = y, xx = x; ctx.moveTo(xx, yy); for (let s2 = 0; s2 < 5; s2++) { xx = x + (Math.random() - 0.5) * wS * 2; yy -= hS / 5; ctx.lineTo(xx, yy); } ctx.stroke(); ctx.strokeStyle = `rgba(255,255,255,${sink})`; ctx.lineWidth = 1.2; ctx.stroke(); break; }
        const p = spikePoly(st, x, y, hS, wS, f.lean);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = st === 'ice' ? 0.88 : 1;
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x + wS * 0.3, y + 2, wS * 1.4, wS * 0.45, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); p.forEach((q, j) => (j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fillStyle = cols[0]; ctx.fill();
        ctx.fillStyle = cols[1]; ctx.beginPath(); ctx.moveTo(p[2][0], p[2][1]); ctx.lineTo(p[1][0], p[1][1]); ctx.lineTo(p[0][0], p[0][1]); ctx.lineTo((p[0][0] + p[4][0]) / 2 - wS * 0.1, y); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = cols[2]; ctx.lineWidth = 2; ctx.beginPath(); p.forEach((q, j) => (j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.stroke();
        ctx.globalAlpha = 1;
        if (st === 'ice' || st === 'obsidian' || st === 'magma' || st === 'coral' || st === 'thorn') { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(cols[3], (st === 'ice' ? 0.9 : 0.7) * sink); ctx.lineWidth = st === 'magma' ? 2.5 : 1.5; ctx.beginPath(); ctx.moveTo(p[2][0], p[2][1]); ctx.lineTo((p[0][0] + p[4][0]) / 2, y - hS * 0.1); ctx.stroke(); }
        if (st === 'thorn' && rise >= 1) { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = cols[3]; ctx.beginPath(); ctx.arc(p[2][0], p[2][1] + 3, Math.max(2, wS * 0.35), 0, TAU); ctx.fill(); }
        if (age < 6) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(cols[3], 0.6 * (1 - age / 6)); ctx.beginPath(); ctx.ellipse(x, y, wS * 2.4, wS * 0.8, 0, 0, TAU); ctx.fill(); }
        break;
      }
      case 'shard': { const t = age / 60; const px = f.x + f.vx * t, py = f.y + f.vy * t, pz = Math.max(0, f.z + f.vz * t - 9 * t * t); const [x, y] = W2S(px, py, pz); const r = f.s * S * (pz <= 0 ? a : 1), rot = f.rot + f.vr * age; ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, a * 2); ctx.fillStyle = f.col; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); for (let j = 0; j < 3; j++) { const aa = rot + j * 2.1; ctx.lineTo(x + Math.cos(aa) * r * (j ? 0.7 : 1.4), y + Math.sin(aa) * r * (j ? 0.7 : 1.4)); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; break; }
      case 'mist': { const px = f.x + (f.vx || 0) * age / 60, py = f.y + (f.vy || 0) * age / 60; const [x, y] = W2S(px, py, 0.3 + k * 0.8); const R = f.r * (0.6 + k * 1.2) * S; ctx.globalCompositeOperation = 'source-over'; const g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(${f.col},${0.32 * Math.sin(Math.PI * k)})`); g.addColorStop(1, `rgba(${f.col},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, R, R * 0.75, 0, 0, TAU); ctx.fill(); break; }
      case 'flame': { const [x, y] = W2S(f.x + Math.sin(age * 0.3 + f.x) * 0.08, f.y, k * 1.6); const R = f.s * S * (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) * 0.9); if (R <= 0.5) break; ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y - R * 0.3, R); const c1 = k < 0.3 ? '255,250,210' : k < 0.6 ? '255,190,80' : '255,90,20'; g.addColorStop(0, `rgba(${c1},${0.95 * a})`); g.addColorStop(0.5, `rgba(255,110,20,${0.6 * a})`); g.addColorStop(1, 'rgba(120,20,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - R * 0.7, y); ctx.quadraticCurveTo(x - R * 0.6, y - R * 1.1, x, y - R * 1.9); ctx.quadraticCurveTo(x + R * 0.6, y - R * 1.1, x + R * 0.7, y); ctx.quadraticCurveTo(x, y + R * 0.5, x - R * 0.7, y); ctx.fill(); break; }
      case 'bolt': {
        if (!f.pts || age % 2 === 0) { const n = 9; f.pts = []; for (let j = 0; j <= n; j++) { const t = j / n; const jit = j === 0 || j === n ? 0 : 0.35; f.pts.push([lerp(f.x0, f.x1, t) + rnd(-jit, jit), lerp(f.y0, f.y1, t) + rnd(-jit, jit), lerp(f.z0, f.z1, t) + rnd(-jit, jit) * 0.6]); } }
        ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const [col, w] of [[rgba(f.col, 0.35 * a), (f.w || 3) * 3.5], [rgba(f.col, 0.95 * a), f.w || 3], [`rgba(255,255,255,${a})`, (f.w || 3) * 0.4]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); f.pts.forEach((q, j) => { const [x, y] = W2S(q[0], q[1], q[2]); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); }
        break;
      }
      case 'drop': { const t = age / 60; const px = f.x + f.vx * t, py = f.y + f.vy * t, pz = f.z + f.vz * t - 14 * t * t; if (pz < 0) { if (!f.sp) { f.sp = 1; fxAdd({ k: 'ripple', x: px, y: py, r: 0.4, col: f.col, life: 14 }); } break; } const [x, y] = W2S(px, py, pz); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(f.col, 0.9 * a); ctx.beginPath(); ctx.ellipse(x, y, 3, 4, 0, 0, TAU); ctx.fill(); break; }
      case 'ripple': { const [x, y] = W2S(f.x, f.y, 0.02); const R = f.r * (0.4 + k) * S; ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(f.col, 0.7 * a); ctx.lineWidth = 2.5 * a + 0.5; ctx.beginPath(); ctx.ellipse(x, y, R, R * K, 0, 0, TAU); ctx.stroke(); break; }
      case 'mote': {
        const t = age / 60; let px = f.x + f.vx * t, py = f.y + f.vy * t, pz = f.z;
        if (f.type === 'petal' || f.type === 'leaf' || f.type === 'snow') { pz = Math.max(0, f.z + 1.2 - t * 1.4) ; px += Math.sin(age * 0.12 + f.x) * 0.3; }
        else if (f.type === 'ember' || f.type === 'spark') pz = f.z + t * 2.2;
        else if (f.type === 'bubble') pz = f.z + t * 1.6;
        else pz = Math.max(0, f.z + 2.5 * t - 6 * t * t);
        const [x, y] = W2S(px, py, pz); const r = 3.2;
        if (f.type === 'petal' || f.type === 'leaf') { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = rgba(f.col, Math.min(1, a * 2)); ctx.save(); ctx.translate(x, y); ctx.rotate(age * 0.15 + f.x); ctx.beginPath(); ctx.ellipse(0, 0, r * 1.5, r * 0.7, 0, 0, TAU); ctx.fill(); ctx.restore(); }
        else if (f.type === 'snow') { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 1.2; for (let j = 0; j < 3; j++) { const aa = j * Math.PI / 3 + age * 0.05; ctx.beginPath(); ctx.moveTo(x - Math.cos(aa) * r, y - Math.sin(aa) * r); ctx.lineTo(x + Math.cos(aa) * r, y + Math.sin(aa) * r); ctx.stroke(); } }
        else if (f.type === 'bubble') { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(f.col, 0.8 * a); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }
        else if (f.type === 'ember' || f.type === 'spark') { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(f.col, a); ctx.fillRect(x - 1.5, y - 1.5, 3, 3); ctx.fillStyle = rgba(f.col, 0.25 * a); ctx.fillRect(x - 4, y - 4, 8, 8); }
        else { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = rgba(f.col, Math.min(1, a * 2)); ctx.fillRect(x - 2.5, y - 2.5, 5, 5); }
        break;
      }
      case 'wedge': {
        const [x, y] = W2S(f.x, f.y, 0.06); const sweep = Math.min(1, k * 2.2), a0 = f.dir - f.ang / 2, a1 = a0 + f.ang * sweep;
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(x, y, 0, x, y, f.len * S); g.addColorStop(0, `rgba(${f.glow},0)`); g.addColorStop(0.6, `rgba(${f.glow},${0.22 * a})`); g.addColorStop(1, `rgba(${f.glow},${0.45 * a})`); ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(x, y); for (let j = 0; j <= 16; j++) { const aa = a0 + (a1 - a0) * j / 16; ctx.lineTo(x + Math.cos(aa) * f.len * S, y + Math.sin(aa) * f.len * S * K); } ctx.closePath(); ctx.fill();
        ctx.strokeStyle = rgba(f.col2, 0.9 * a); ctx.lineWidth = 4 * a + 1; ctx.beginPath(); ctx.moveTo(x + Math.cos(a1) * f.len * S * 0.15, y + Math.sin(a1) * f.len * S * K * 0.15); ctx.lineTo(x + Math.cos(a1) * f.len * S, y + Math.sin(a1) * f.len * S * K); ctx.stroke();
        ctx.strokeStyle = rgba(f.col, 0.8 * a); ctx.lineWidth = 3; ctx.beginPath(); for (let j = 0; j <= 16; j++) { const aa = a0 + (a1 - a0) * j / 16; const px = x + Math.cos(aa) * f.len * S, py = y + Math.sin(aa) * f.len * S * K; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke();
        break;
      }
      case 'claw': {
        const n = f.n || 3; ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        for (let j = 0; j < n; j++) { const off = (j - (n - 1) / 2) * 0.32 * f.r; const cx = f.x + Math.cos(f.a + Math.PI / 2) * off, cy = f.y + Math.sin(f.a + Math.PI / 2) * off; const prog = Math.min(1, k * 3); const pts = []; for (let q = 0; q <= 10; q++) { const t = q / 10 * prog; const aa = f.a + (t - 0.5) * 1.1; pts.push(W2S(cx + Math.cos(f.a) * (t - 0.5) * f.r * 2, cy + Math.sin(f.a) * (t - 0.5) * f.r * 2, 0.6 + Math.sin(t * Math.PI) * 0.6)); void aa; }
          for (const [col, w] of [[rgba(f.col, 0.35 * a), 10 * a + 2], [rgba(f.col, 0.95 * a), 4 * a + 1], [`rgba(255,255,255,${a})`, 1.5]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); pts.forEach((q, i2) => (i2 ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); } }
        break;
      }
      case 'streak': {
        const c = Math.cos(f.dir), s = Math.sin(f.dir), prog = Math.min(1, k * 2.5);
        const [x0, y0] = W2S(f.x, f.y, 0.1), [x1, y1] = W2S(f.x + c * f.len * prog, f.y + s * f.len * prog, 0.1);
        ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        for (const [col, w] of [[`rgba(${f.glow},${0.25 * a})`, f.w * S * 1.6], [`rgba(${f.glow},${0.5 * a})`, f.w * S * 0.7], [rgba(f.col, 0.9 * a), Math.max(3, f.w * S * 0.15)], [`rgba(255,255,255,${0.8 * a})`, 2]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
        break;
      }
      case 'pillar': { const [x, y] = W2S(f.x, f.y, 0); const R = f.r * S * (1 - k * 0.5) * (k < 0.15 ? k / 0.15 : 1); const H = VH * 1.2; ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(x - R, 0, x + R, 0); g.addColorStop(0, `rgba(${f.col},0)`); g.addColorStop(0.5, `rgba(${f.col},${0.65 * a})`); g.addColorStop(1, `rgba(${f.col},0)`); ctx.fillStyle = g; ctx.fillRect(x - R, y - H, R * 2, H); ctx.fillStyle = `rgba(255,255,255,${0.5 * a})`; ctx.fillRect(x - R * 0.15, y - H, R * 0.3, H); break; }
      case 'rune': {
        const [x, y] = W2S(f.x, f.y, 0.03); const R = f.r * S * (f.charge ? 0.9 + 0.1 * k : 1 + k * 0.2), al = f.charge ? Math.min(1, k * 3) * (0.6 + 0.4 * Math.sin(age * 0.3)) : a;
        ctx.globalCompositeOperation = 'lighter'; ctx.save(); ctx.translate(x, y); ctx.scale(1, K);
        ctx.strokeStyle = rgba(f.col, 0.8 * al); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke(); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R * 0.82, 0, TAU); ctx.stroke();
        ctx.rotate(age * 0.03); ctx.beginPath(); for (let j = 0; j <= 6; j++) { const aa = (j * 2 / 6) * TAU; const px = Math.cos(aa) * R * 0.82, py = Math.sin(aa) * R * 0.82; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke();
        for (let j = 0; j < 12; j++) { const aa = (j / 12) * TAU; ctx.save(); ctx.translate(Math.cos(aa) * R * 0.91, Math.sin(aa) * R * 0.91); ctx.rotate(aa); ctx.strokeStyle = rgba(f.col, al); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-5, -4); ctx.lineTo(0, 4); ctx.lineTo(5, -4); ctx.moveTo(0, 4); ctx.lineTo(0, -6); ctx.stroke(); ctx.restore(); }
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, rgba(f.col, 0.18 * al)); g.addColorStop(1, rgba(f.col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
        ctx.restore(); break;
      }
      case 'aura': { const b = f.b; if (!b || b.dead) break; ctx.globalCompositeOperation = 'lighter'; for (let j = 0; j < 3; j++) { const p = b.parts[(age + j * 5) % b.parts.length]; if (!p || !partActive(b, p)) continue; const q = typeof vPos === 'function' ? vPos(b, p) : partPos(b, p); const [x, y] = W2S(q.x + rnd(-p.r, p.r), q.y + rnd(-p.r, p.r) * 0.5, q.z + rnd(-0.5, 0.5)); const R = 10 + Math.random() * 14; const g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(${f.col},0.55)`); g.addColorStop(1, `rgba(${f.col},0)`); ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2); } if (age % 3 === 0) { const q = { x: b.x + rnd(-2, 2), y: b.y + rnd(-1.5, 1.5) }; fxAdd({ k: 'mote', type: f.T.mote === 'snow' ? 'spark' : f.T.mote, x: q.x, y: q.y, z: 0.2, vx: 0, vy: 0, col: f.T.motes2[age % f.T.motes2.length], life: 40 }); } break; }
      case 'follow': {
        if (age % 3 !== 0 || f.last === age) break; f.last = age; let sh; try { sh = f.fn(); } catch (e) { f.dead = true; break; } if (!sh) break; const T = f.T;
        if (sh.t === 'c') { const n = 2; for (let j = 0; j < n; j++) { const a2 = rnd(0, TAU), d = rnd(0.3, 1) * sh.r; const px = sh.x + Math.cos(a2) * d, py = sh.y + Math.sin(a2) * d; if (T.fire) fxAdd({ k: 'flame', x: px, y: py, s: rnd(0.4, 0.7), life: 26 }); else if (T.elec) fxAdd({ k: 'bolt', x0: sh.x, y0: sh.y, z0: 0.8, x1: px, y1: py, z1: 0.1, col: T.c1, life: 8 }); else if (T.water) fxAdd({ k: 'drop', x: px, y: py, z: 0.3, vx: Math.cos(a2) * 3, vy: Math.sin(a2) * 3, vz: 6, col: T.c2, life: 28 }); else fxAdd({ k: 'spike', style: T.spike, x: px, y: py, h: rnd(0.5, 1.0), w: rnd(0.15, 0.25), lean: rnd(-0.3, 0.3), life: 30, T }); } fxAdd({ k: 'mist', x: sh.x, y: sh.y, r: sh.r * 0.8, col: T.mist, life: 36 }); fxMotes(T, sh.x, sh.y, sh.r, 2); }
        else if (sh.t === 'rect') { const c = Math.cos(sh.dir), s2 = Math.sin(sh.dir); for (let j = 0; j < 3; j++) { const d = rnd(0, sh.len), off = rnd(-0.5, 0.5) * sh.w; const px = sh.x + c * d - s2 * off, py = sh.y + s2 * d + c * off; if (T.fire) fxAdd({ k: 'flame', x: px, y: py, s: rnd(0.5, 0.8), life: 28 }); else if (T.elec) fxAdd({ k: 'bolt', x0: px, y0: py, z0: 1.2, x1: px + rnd(-1, 1), y1: py + rnd(-1, 1), z1: 0, col: T.c1, life: 8 }); else fxAdd({ k: 'mote', type: T.mote, x: px, y: py, z: rnd(0.3, 1.2), vx: c * 2, vy: s2 * 2, col: T.motes2[j % T.motes2.length], life: 40 }); } fxAdd({ k: 'mist', x: sh.x + c * sh.len * 0.5, y: sh.y + s2 * sh.len * 0.5, r: sh.w, col: T.mist, life: 30 }); }
        else if (sh.t === 'cone') { for (let j = 0; j < 3; j++) { const a2 = sh.dir + rnd(-sh.ang / 2, sh.ang / 2), d = rnd(0.3, 1) * sh.len; const px = sh.x + Math.cos(a2) * d, py = sh.y + Math.sin(a2) * d; if (T.fire) fxAdd({ k: 'flame', x: px, y: py, s: rnd(0.5, 0.8), life: 28 }); else fxAdd({ k: 'mote', type: T.mote, x: px, y: py, z: rnd(0.3, 1.0), vx: Math.cos(a2) * 3, vy: Math.sin(a2) * 3, col: T.motes2[j % T.motes2.length], life: 36 }); } }
        break;
      }
      case 'screen': { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(VW / 2, VH / 2, 0, VW / 2, VH / 2, Math.max(VW, VH) * 0.75); g.addColorStop(0, `rgba(${f.col},${f.a * a})`); g.addColorStop(1, `rgba(${f.col},${f.a * a * 0.4})`); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); break; }
    }
  }
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  if (BFX.length > 40 && W.time % 30 === 0) { for (let i = BFX.length - 1; i >= 0; i--) if (BFX[i].dead) BFX.splice(i, 1); }
}
const _drawFxB0 = drawFx;
drawFx = function () { _drawFxB0(); try { drawBossFx(); } catch (e) { console.error(e); BFX.length = 0; } };
