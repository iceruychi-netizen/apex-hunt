// =====================================================================
//  RƯƠNG + BÙA LỢI (chọn 1 trong 3, có độ hiếm) + móc âm thanh vào gameplay
// =====================================================================
const RARITY = { c: { name: 'Thường', col: '#c8d0c0', w: 60 }, r: { name: 'Hiếm', col: '#5ab0ff', w: 30 }, e: { name: 'Sử Thi', col: '#c77dff', w: 10 } };
const BOONS = [
  { id: 'elem', r: 'c', icon: '✦', name: 'Ấn Nguyên Tố', desc: '+40% sát thương nguyên tố (vũ khí không nguyên tố: +8% ATK)', apply: (s) => { if (s.elem) s.elemMul = (s.elemMul || 1) * 1.4; else s.atk *= 1.08; } },
  { id: 'energy', r: 'c', icon: '⚡', name: 'Mạch Năng Lượng', desc: '+60% Năng lượng nhận từ đòn trúng và né hoàn hảo', apply: (s) => { s.energyMul = 1.6; } },
  { id: 'regen', r: 'c', icon: '❤', name: 'Rêu Hồi Sinh', desc: 'Hồi 0.4% HP tối đa mỗi giây', apply: (s) => { s.regen = (s.regen || 0) + 0.004; }, stack: true },
  { id: 'vital', r: 'c', icon: '⬢', name: 'Da Thú Dày', desc: '+12% HP tối đa', apply: (s) => { s.maxHp *= 1.12; }, stack: true },
  { id: 'stam', r: 'c', icon: '➶', name: 'Gân Sói', desc: '+30% hồi Thể lực, lướt tốn ít hơn 4', apply: (s) => { s.stamRegen *= 1.3; s.dashCost -= 4; } },
  { id: 'crit', r: 'r', icon: '✸', name: 'Lưỡi Sắc', desc: '+10% tỉ lệ Bạo kích, Bạo kích gây 160% sát thương', apply: (s) => { s.crit += 0.1; s.critMul = 1.6; } },
  { id: 'berserk', r: 'r', icon: '☠', name: 'Máu Cuồng', desc: 'Dưới 40% HP: +25% sát thương', apply: (s) => { s.berserk = true; } },
  { id: 'prime', r: 'r', icon: '◉', name: 'Lò Tụ Lực', desc: 'Mỗi màn bắt đầu với 80 Năng lượng', apply: (s) => { s.prime = true; } },
  { id: 'shock', r: 'r', icon: '◎', name: 'Sóng Phản Kích', desc: 'Né hoàn hảo bắn sóng chấn động (MV 1.5, bán kính 2.5)', apply: (s) => { s.perfect = true; s.pdShock = true; } },
  { id: 'flask', r: 'r', icon: '⚗', name: 'Bình Dự Phòng', desc: '+1 bình thuốc ngay lập tức', apply: (s) => {}, now: () => { P.potions++; }, stack: true },
  { id: 'second', r: 'e', icon: '✚', name: 'Hơi Thở Thứ Hai', desc: 'Lần gục đầu tiên: hồi sinh với 30% HP (1 lần/chuyến)', apply: (s) => { s.second = true; } },
  { id: 'apex', r: 'e', icon: '♛', name: 'Huyết Thợ Săn', desc: '+15% ATK, +15% sát thương phá bộ phận', apply: (s) => { s.atk *= 1.15; s.partMul *= 1.15; } },
];
const _buildStatsB = buildStats;
buildStats = function (save, talents, meal) {
  const s = _buildStatsB(save, talents, meal);
  if (RUN && RUN.boons && SCENE === 'game') for (const id of RUN.boons) { const b = BOONS.find((q) => q.id === id); if (b) b.apply(s); }
  return s;
};
function rollBoons(n = 3) {
  const have = (RUN.boons || []);
  const pool = BOONS.filter((b) => b.stack || !have.includes(b.id));
  const out = [];
  while (out.length < n && pool.length) {
    const tot = pool.reduce((a, b) => a + RARITY[b.r].w, 0); let r = Math.random() * tot;
    const i = pool.findIndex((b) => (r -= RARITY[b.r].w) <= 0);
    out.push(pool.splice(Math.max(0, i), 1)[0]);
  }
  return out;
}
function showBoons(after, title = 'Bùa Lợi') {
  PAUSED = true; RUN.boons = RUN.boons || [];
  const opts = rollBoons(3);
  window._boonPick = (id) => { const b = BOONS.find((q) => q.id === id); RUN.boons.push(id); refreshStats(); if (b.now) b.now(); SFX.pickup(); hideUI(); PAUSED = false; floatText(P.x, P.y, b.name, RARITY[b.r].col, 16, 2.6); if (after) after(); };
  showUI(`<div class="modal boonm"><div class="title">${title}</div><div class="cs">Chọn 1 trong 3 — hiệu lực đến hết chuyến đi săn</div>
    <div class="row">${opts.map((b) => `<button class="tal boon r-${b.r}" style="--rc:${RARITY[b.r].col}" onclick="_boonPick('${b.id}')"><i>${b.icon}</i><em>${RARITY[b.r].name}</em><b>${b.name}</b><span>${b.desc}</span></button>`).join('')}</div>
    ${RUN.boons.length ? `<div class="cs" style="margin-top:12px">Đang có: ${RUN.boons.map((id) => BOONS.find((q) => q.id === id).name).join(' · ')}</div>` : ''}</div>`);
}

// ---------------- rương ----------------
const _roomCleared0 = roomCleared;
roomCleared = function () {
  _roomCleared0();
  SFX.clear();
  if (W.kind === 'room' && !TALENT_STAGES.has(RUN.stage) && (Math.random() < 0.4 || DEBUG.chest)) {
    const y = 0, x = W.portal ? (Math.abs(P.x) < 2 ? 3 : 0) : 0;
    W.obstacles = W.obstacles.filter((o) => dist(o.x, o.y, x, y) > 1.6 || o.kind === 'chest');
    W.chest = { x, y, r: 0.7, kind: 'chest', solid: true, blocksProj: false, open: 0, t: 0, rare: RUN.stage >= 11 || Math.random() < 0.15 };
    W.obstacles.push(W.chest);
    burst(x, y, '#ffd34a', 20, 5, 0.6, 30);
    floatText(x, y, 'Rương xuất hiện!', '#ffd34a', 16, 2.2);
  }
};
function openChest() {
  const c = W.chest; if (!c || c.open) return;
  c.open = 1; SFX.chest(); shake(4);
  burst(c.x, c.y, '#ffe08a', 30, 7, 1, 40); if (typeof vfx === 'function') vfx({ k: 'shock', x: c.x, y: c.y, r: 2, col: '#ffe08a', life: 18 });
  later(null, 22, () => showBoons(null, c.rare ? 'Rương Quý — Bùa Lợi' : 'Rương — Bùa Lợi'));
}
const _drawObstacleV0 = drawObstacleV;
drawObstacleV = function (o) {
  if (o.kind !== 'chest') return _drawObstacleV0(o);
  o.t++;
  const u = cam.S, [sx, sy] = W2S(o.x, o.y, 0);
  drawShadow(o.x, o.y, 0.85, 0.4);
  const w = 0.95 * u, h = 0.55 * u, lift = o.open ? Math.min(1, o.open++ / 12) : 0;
  const wood = o.rare ? '#5a3a7a' : '#7a4a22', band = o.rare ? '#e8c35a' : '#c8a050';
  if (!o.open) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(sx, sy - h, 2, sx, sy - h, u * 1.3); g.addColorStop(0, rgba(o.rare ? '#c77dff' : '#ffd34a', 0.25 + 0.1 * Math.sin(o.t * 0.1))); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(sx - u * 1.3, sy - h - u * 1.3, u * 2.6, u * 2.6); ctx.restore(); }
  // thân
  ctx.beginPath(); ctx.rect(sx - w / 2, sy - h, w, h); gPath(wood, 2.5);
  ctx.fillStyle = darkHex(wood, 0.3); ctx.fillRect(sx - w / 2 + 2, sy - h * 0.35, w - 4, h * 0.35 - 2);
  for (const f of [-0.32, 0.32]) { ctx.fillStyle = band; ctx.fillRect(sx + f * w - 4, sy - h, 8, h); ctx.strokeStyle = darkHex(band, 0.6); ctx.lineWidth = 1.5; ctx.strokeRect(sx + f * w - 4, sy - h, 8, h); }
  // nắp
  ctx.save(); ctx.translate(sx, sy - h); ctx.rotate(-lift * 0.9); ctx.translate(0, -lift * 4);
  ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2, -h * 0.35); ctx.quadraticCurveTo(0, -h * 0.95, w / 2, -h * 0.35); ctx.lineTo(w / 2, 0); ctx.closePath(); gPath(shade(wood, 0.12), 2.5);
  for (const f of [-0.32, 0.32]) { ctx.fillStyle = band; ctx.fillRect(f * w - 4, -h * 0.72, 8, h * 0.72); }
  if (!o.open) { ctx.beginPath(); ctx.rect(-6, -5, 12, 11); gPath(band, 1.5); ctx.fillStyle = '#1a1208'; ctx.fillRect(-1.5, -1, 3, 4); }
  ctx.restore();
  if (o.open) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba('#ffe08a', Math.max(0, 0.6 - o.open * 0.01)); ctx.beginPath(); ctx.moveTo(sx - w * 0.4, sy - h); ctx.lineTo(sx - w * 0.8, sy - h - u * 1.6); ctx.lineTo(sx + w * 0.8, sy - h - u * 1.6); ctx.lineTo(sx + w * 0.4, sy - h); ctx.fill(); ctx.restore(); }
  else if (dist(P.x, P.y, o.x, o.y) < 1.9) { const bob = Math.sin(o.t * 0.15) * 3; roundRect(sx - 52, sy - h - u * 1.1 + bob, 104, 24, 6); ctx.fillStyle = 'rgba(14,10,6,0.85)'; ctx.fill(); ctx.strokeStyle = band; ctx.lineWidth = 1.5; ctx.stroke(); text('[F] Mở rương', sx, sy - h - u * 1.1 + 17 + bob, { size: 13, bold: true, color: '#ffe8b0', align: 'center' }); }
  return true;
};

// ---------------- hồi sinh / sóng né / năng lượng / hồi máu ----------------
const _playerDie0 = playerDie;
playerDie = function () {
  if (!P.dead && P.st.second && RUN && !RUN.secondUsed) {
    RUN.secondUsed = true; P.hp = P.st.maxHp * 0.3; P.inv = 120; P.stun = 0;
    floatText(P.x, P.y, 'HƠI THỞ THỨ HAI!', '#c77dff', 22, 3); burst(P.x, P.y, '#c77dff', 40, 8, 1, 40);
    if (typeof vfx === 'function') vfx({ k: 'shock', x: P.x, y: P.y, r: 4, col: '#c77dff', life: 24 });
    rawHit && (W.mobs.forEach((m) => { if (dist(m.x, m.y, P.x, P.y) < 4) { const a = angTo(P.x, P.y, m.x, m.y); m.kb = { x: Math.cos(a) * 12, y: Math.sin(a) * 12, t: 10 }; } }));
    SFX.potion(); return;
  }
  _playerDie0(); SFX.thud(1);
};
const _perfectDodge0 = perfectDodge;
perfectDodge = function (src) {
  const had = src.pdDone, e0 = P.energy;
  _perfectDodge0(src);
  if (had || !P.st.perfect) return;
  if (P.st.energyMul) P.energy = Math.min(100, e0 + 20 * P.st.energyMul);
  SFX.whoosh(0.5); SFX.charge(3);
  if (P.st.pdShock) { playerStrike(circ(P.x, P.y, 2.5), 1.5, P.st.type); if (typeof vfx === 'function') vfx({ k: 'shock', x: P.x, y: P.y, r: 2.5, col: '#9fffe0', life: 16 }); }
};
const _onPlayerLanded0 = onPlayerLanded;
onPlayerLanded = function () { const e0 = P.energy || 0; _onPlayerLanded0(); if (P.st.energyMul) P.energy = Math.min(100, e0 + 5 * P.st.energyMul); };
const _loadStage0 = loadStage;
loadStage = function (n) { _loadStage0(n); W.chest = null; if (P.st.prime) P.energy = Math.max(P.energy || 0, 80); musicUpdate(); if (W.boss) later(null, 30, () => SFX.roar()); };

// ---------------- móc âm thanh ----------------
const _onWeaponStrike0 = onWeaponStrike;
onWeaponStrike = function (p, a, s) { _onWeaponStrike0(p, a, s); if (a.fx === 'gsE' || a.fx === 'hmE') { SFX.boom(1.3); SFX.swing(3); } else if (a.fx === 'dbE') SFX.swing(0); else SFX.swing(a.lvl || 0); };
const _onFireFx0 = onFireFx;
onFireFx = function (p, a, pierce) { _onFireFx0(p, a, pierce); SFX.fire(pierce); };
const _groundImpact0 = groundImpact;
groundImpact = function (x, y, r, col, rubble) { _groundImpact0(x, y, r, col, rubble); if (r >= 2) SFX.boom(Math.min(1.4, r / 3)); else SFX.thud(0.4 + r * 0.15); };
const _applyHit0 = applyHitToPlayer;
applyHitToPlayer = function (pct, o) { const h0 = P.hp; _applyHit0(pct, o); if (P.hp < h0) SFX.hurt(pct); };
const _damageBoss0 = damageBoss;
damageBoss = function (b, p, mv, type, opt) { const hz = hzEff(b, p, type); _damageBoss0(b, p, mv, type, opt); SFX.hit(hz >= 0.45 ? (hz >= 0.6 ? 1.4 : 1) : 0.3, false); };
const _breakPart0 = breakPart;
breakPart = function (b, p) { _breakPart0(b, p); SFX.breakP(); };
const _startRoar0 = startRoar;
startRoar = function (b) { _startRoar0(b); SFX.roar(); };
const _updatePickups0 = updatePickups;
updatePickups = function () { const n = W.pickups.length; _updatePickups0(); if (W.pickups.length < n) SFX.pickup(); };
const _nextStage0 = nextStage;
nextStage = function () { SFX.portal(); _nextStage0(); };

const _tick0 = tick;
const AUD = { dash: -1, charge: 0, drink: 0, decals: new Set() };
tick = function () {
  if (keyP('KeyM')) { soundToggle(); if (SCENE === 'game') floatText(P.x, P.y, SFX.on ? 'Âm thanh: BẬT' : 'Âm thanh: TẮT', '#fff', 14, 2.6); }
  if (SCENE === 'game' && !PAUSED && W.chest && !W.chest.open && !P.dead && dist(P.x, P.y, W.chest.x, W.chest.y) < 1.9 && keyP('KeyF')) openChest();
  _tick0();
  if (SCENE !== 'game' || !P) return;
  if (!PAUSED && P.st.regen && !P.dead && W.time % 60 === 0) P.hp = Math.min(P.st.maxHp, P.hp + P.st.maxHp * P.st.regen);
  if (P.dashT >= 0 && AUD.dash < 0) SFX.dash(); AUD.dash = P.dashT;
  if (P.state === 'charge') { for (const [v, l] of [[30, 1], [60, 2], [90, 3]]) if (P.charge >= v && AUD.charge < v) SFX.charge(l); } AUD.charge = P.state === 'charge' ? P.charge : 0;
  if (P.drinkT > 0 && AUD.drink <= 0) SFX.potion(); AUD.drink = P.drinkT;
  for (const d of W.decals) if (!AUD.decals.has(d)) { AUD.decals.add(d); if (d.tier === 3) SFX.alarm(); else if (d.tier === 2 && d.owner && d.owner === W.boss) SFX.tick(); }
  if (AUD.decals.size > 200) AUD.decals = new Set(W.decals);
  if (W.time % 30 === 0) musicUpdate();
};
const _showLobby0 = showLobby;
showLobby = function (...a) {
  _showLobby0(...a);
  if (typeof musicUpdate === 'function') musicUpdate();
  const nav = UI.el.querySelector('.nav'); if (!nav || nav.querySelector('.snd')) return;
  const b = document.createElement('button'); b.className = 'snd';
  const lab = () => (b.innerHTML = `<span>${SFX.on ? '🔊' : '🔇'}</span> Âm thanh: <b>${SFX.on ? 'Bật' : 'Tắt'}</b> <small>(M)</small>`);
  lab(); b.onclick = (e) => { e.stopPropagation(); soundToggle(); audioInit(); lab(); };
  nav.appendChild(b);
  const g = document.createElement('button'); g.className = 'snd'; g.style.marginTop = '6px';
  const lg = () => (g.innerHTML = `<span>🎨</span> Đồ họa: <b>${GL.flat ? '2D (nhẹ)' : '3D'}</b>`);
  lg(); g.onclick = (e) => { e.stopPropagation(); GL.flat = !GL.flat; store.set('apex_gfx2d', GL.flat); lg(); };
  nav.appendChild(g);
};
