// =====================================================================
//  QUÁI NHỎ: 4 loại mỗi map (loại thứ 4 chỉ xuất hiện ở màn 11–19)
//  Mỗi loại có AI riêng và hình vẽ tay cel-shaded riêng.
// =====================================================================
const ROSTER = [
  [{ name: 'Bọ Giáp Rừng', ai: 'tank', hp: 80, spd: 2.0, dmg: 12, r: 0.75, col: '#4a6a2a', front: true },
   { name: 'Thằn Lằn Nhảy', ai: 'leaper', hp: 45, spd: 3.6, dmg: 11, r: 0.5, col: '#6a9a3a' },
   { name: 'Cây Ăn Thịt', ai: 'turret', hp: 55, spd: 0, dmg: 9, r: 0.7, col: '#3a6a2a', status: 'poison', projCol: '#b86bff' },
   { name: 'Ong Độc Biến Dị', ai: 'diver', hp: 40, spd: 5, dmg: 12, r: 0.45, col: '#ffd23a', status: 'poison', fly: true }],
  [{ name: 'Bọ Cạp Cát', ai: 'stinger', hp: 55, spd: 3.0, dmg: 13, r: 0.6, col: '#d4aa5a' },
   { name: 'Rắn Đuôi Chuông', ai: 'zigzag', hp: 40, spd: 4.2, dmg: 11, r: 0.45, col: '#a8804a' },
   { name: 'Kền Kền Sa Mạc', ai: 'diver', hp: 45, spd: 5, dmg: 12, r: 0.55, col: '#6a5040', fly: true },
   { name: 'Quái Vỏ Cứng', ai: 'tank', hp: 120, spd: 1.8, dmg: 15, r: 0.85, col: '#a8483a', shell: true }],
  [{ name: 'Sói Tuyết', ai: 'pack', hp: 45, spd: 4.8, dmg: 10, r: 0.5, col: '#e8eef5' },
   { name: 'Tinh Linh Băng', ai: 'turret', hp: 40, spd: 1.2, dmg: 9, r: 0.5, col: '#9fdcff', status: 'frost', projCol: '#bfe8ff', fly: true },
   { name: 'Gấu Băng Con', ai: 'roller', hp: 90, spd: 2.2, dmg: 14, r: 0.7, col: '#f2ece0' },
   { name: 'Quái Khe Nứt', ai: 'pulser', hp: 70, spd: 1.6, dmg: 12, r: 0.65, col: '#5a7a9a', status: 'frost' }],
  [{ name: 'Bọ Dung Nham', ai: 'exploder', hp: 50, spd: 1.8, dmg: 10, r: 0.6, col: '#2a1e1a' },
   { name: 'Dơi Lửa', ai: 'bat', hp: 35, spd: 4, dmg: 9, r: 0.45, col: '#4a2a2a', status: 'burn', projCol: '#ff8a2e', fly: true },
   { name: 'Quỷ Đá Nhỏ', ai: 'bruiser', hp: 80, spd: 2.6, dmg: 14, r: 0.65, col: '#5a4a44' },
   { name: 'Quái Miệng Núi Lửa', ai: 'bruiser', hp: 90, spd: 3.4, dmg: 15, r: 0.7, col: '#8a2a1a', status: 'burn', fast: true }],
  [{ name: 'Sứa Điện', ai: 'pulser', hp: 40, spd: 1.2, dmg: 10, r: 0.55, col: '#b8a0ff', status: 'para', fly: true },
   { name: 'Cá Mập Đèn Lồng', ai: 'dasher', hp: 50, spd: 3.2, dmg: 14, r: 0.55, col: '#2a4a5a' },
   { name: 'Cua Khổng Lồ', ai: 'crab', hp: 100, spd: 2.2, dmg: 13, r: 0.75, col: '#c0503a', front: true },
   { name: 'Quái Vực Thẳm', ai: 'dasher', hp: 60, spd: 3.6, dmg: 16, r: 0.55, col: '#0e161c', stealth: true }],
];
ROSTER.forEach((list, i) => list.forEach((d, k) => { d.kind = `${i}_${k}`; d.map = i; d.idx = k; }));
MAPS.forEach((m, i) => { m.mobs = ROSTER[i].map((d, k) => ({ name: d.name + (k === 3 ? ' (màn 11–19)' : ''), type: d.ai, col: d.col })); });

makeMob = function (mapIdx, kindIdx, elite, x, y, depth) {
  const d = ROSTER[mapIdx][kindIdx], M = MAPS[mapIdx];
  const scale = (M.dps / 25) * (depth ? 1.3 : 1) * (elite ? 2.5 : 1);
  return { x, y, z: d.fly ? 1.1 : 0, r: d.r * (elite ? 1.25 : 1), hp: d.hp * scale, maxHp: d.hp * scale, def: d, type: d.ai, elite,
    st: 'move', tt: 0, cd: randi(50, 120), face: angTo(x, y, P.x, P.y), t: randi(0, 200), flash: 0, kb: null, combo: 0, armor: d.shell ? 1 : 0,
    dmg: d.dmg * (elite ? 1.3 : 1), spd: d.spd * (elite ? 1.1 : 1) };
};
spawnWave = function () {
  const n = W.waves.shift(); if (!n) return;
  const deep = RUN.stage >= 11;
  for (let i = 0; i < n; i++) {
    const q = freeSpot(7);
    const k = deep && Math.random() < 0.4 ? 3 : randi(0, 2);
    const m = makeMob(RUN.map, k, deep && Math.random() < 0.35, q.x, q.y, deep);
    if (m.def.ai === 'pack') { W.mobs.push(m); W.pending--; if (i + 1 < n) { const m2 = makeMob(RUN.map, k, false, q.x + 1, q.y, deep); W.mobs.push(m2); W.pending--; i++; } }
    else { W.mobs.push(m); W.pending--; }
    burst(q.x, q.y, '#ffffff', 8, 3, 0.4, 20);
  }
};
function mobHit(m, shape, pct, life, o = {}) { W.hitboxes.push(Object.assign({ shape, pct, life, owner: m, tier: 1, knock: 0.8, fx: m.x, fy: m.y, status: m.def.status }, o)); }
function mobDecal(m, shape, dur, tier = 2) { W.decals.push({ shape, t: 0, dur, tier, owner: m }); }
damageMob = function (m, mv, type) {
  const st = P.st, d = m.def;
  const crit = Math.random() < st.crit;
  let mul = 1, note = '';
  const fromAng = angTo(m.x, m.y, P.x, P.y), facing = Math.abs(angDiff(m.face, fromAng)) < 1.05;
  if (d.front && facing) { mul = type === 2 ? 0.2 : 0.35; note = 'Đỡ!'; }
  if (m.armor > 0) { if (mv >= 1.5 || type === 1) { m.armor = 0; floatText(m.x, m.y, 'VỠ GIÁP!', '#ffb347', 15, 1.8); groundImpact && vfx({ k: 'shock', x: m.x, y: m.y, r: 1.5, col: '#ffb347', life: 16 }); } else { mul = 0.3; note = 'Cứng!'; } }
  if (d.stealth) m.reveal = 90;
  const aff = heAff(st.elem, HE_KEYS[d.map]);
  let dmg = st.atk * mv * (crit ? (st.critMul || 1.25) : 1) * consumePerfect() * DEBUG.dmgMul * mul * (st.berserk && P.hp < st.maxHp * 0.4 ? 1.25 : 1) * aff;
  if (st.elem) dmg += st.elemVal * mv * DEBUG.dmgMul * mul * (st.elemMul || 1) * (aff > 1 ? 1.6 : aff < 1 ? 0.4 : 1);
  m.hp -= dmg; m.flash = 6;
  const a = angTo(P.x, P.y, m.x, m.y); const kbm = d.front || m.armor ? 2 : 6; m.kb = { x: Math.cos(a) * kbm, y: Math.sin(a) * kbm, t: 5 };
  floatText(m.x, m.y, Math.round(dmg) + (crit ? '!' : ''), crit ? '#ffd34a' : mul < 1 ? '#9aa4ad' : '#fff', 14, 1.2 + m.z);
  if (note && W.time % 3 === 0) floatText(m.x, m.y, note, '#cfd8e0', 11, 2.2 + m.z);
  if (typeof hitFx === 'function') hitFx(m.x, m.y, 0.6 + m.z, { hz: mul < 1 ? 0.3 : 1, crit, type, dir: a, col: d.col });
  burst(m.x, m.y, d.col, 4, 3, 0.6 + m.z, 16);
  onPlayerLanded();
  if (typeof SFX !== 'undefined') SFX.hit(mul < 1 ? 0.3 : 1, crit);
  if (m.hp <= 0) mobDie(m);
};
mobDie = function (m) {
  burst(m.x, m.y, m.def.col, 16, 6, 0.6 + m.z, 30);
  W.decals = W.decals.filter((d) => d.owner !== m); W.hitboxes = W.hitboxes.filter((h) => h.owner !== m);
  if (!m.summon && Math.random() < (m.elite ? 1 : 0.2)) W.pickups.push({ x: m.x, y: m.y, mat: W.map.common, n: 1, t: 0 });
  if (m.def.ai === 'exploder') {
    const x = m.x, y = m.y; W.decals.push({ shape: circ(x, y, 2.2), t: 0, dur: 36, tier: 2, owner: null });
    later(null, 36, () => { rawHit(null, circ(x, y, 2.2), 16, 5, { status: 'burn', knock: 2.5 }); burst(x, y, '#ff8a2e', 26, 8, 0.5, 30); if (typeof groundImpact === 'function') groundImpact(x, y, 2, '#ff8a2e', true); if (typeof SFX !== 'undefined') SFX.boom(0.7); });
  }
  if (m.onDie) m.onDie(m);
};

updateMob = function (m) {
  const p = P, d = m.def; m.t++; const cornered = Math.abs(m.x) > W.aw / 2 - 2.2 || Math.abs(m.y) > W.ah / 2 - 2.2; m.flash = Math.max(0, m.flash - 1); if (m.reveal) m.reveal--;
  const dd = dist(m.x, m.y, p.x, p.y), a = angTo(m.x, m.y, p.x, p.y);
  let vx = 0, vy = 0;
  const turn = (rate) => { m.face = angNorm(m.face + clamp(angDiff(m.face, a), -rate, rate)); };
  const go = (ang, sp) => { vx = Math.cos(ang) * sp; vy = Math.sin(ang) * sp; };
  if (m.kb) { vx = m.kb.x; vy = m.kb.y; m.kb.t--; if (m.kb.t <= 0) m.kb = null; }
  else switch (d.ai) {
    case 'tank': case 'bruiser': case 'crab': {
      const wind = d.ai === 'bruiser' ? (d.fast ? 18 : 28) : d.ai === 'crab' ? 22 : 26, reach = d.ai === 'bruiser' ? 2.2 : 1.9;
      if (m.st === 'move') { turn(0.08); if (d.ai === 'crab') { const side = m.face + (Math.sin(m.t * 0.03) > 0 ? 1.4 : -1.4); go(dd > 2 ? a * 0.5 + side * 0.5 : side, m.spd); } else go(m.face, dd > reach * 0.8 ? m.spd : 0); if (dd < reach + 0.3) { m.st = 'wind'; m.tt = wind; } }
      else if (m.st === 'wind') { m.tt--; turn(0.04); if (m.tt <= 0) { m.st = 'rec'; m.tt = d.ai === 'bruiser' ? 34 : 30; const big = d.ai === 'bruiser'; mobHit(m, cone(m.x, m.y, m.face, (big ? 70 : 100) * DEG, reach + 0.3), m.dmg, 6, { knock: big ? 3 : 0.8, tier: 1, status: d.status }); m.kb = { x: Math.cos(m.face) * 5, y: Math.sin(m.face) * 5, t: 5 }; if (big && typeof SFX !== 'undefined') SFX.thud(0.5); } }
      else if (m.st === 'rec') { m.tt--; if (m.tt <= 0) m.st = 'move'; }
      break;
    }
    case 'leaper': {
      if (m.st === 'move') { turn(0.1); const want = dd > 5.5 ? 1 : dd < 3.5 ? -0.6 : 0; go(m.face, m.spd * want); m.cd--; if (m.cd <= 0 && dd < 8) { m.st = 'crouch'; m.tt = 24; m.tx = p.x; m.ty = p.y; mobDecal(m, circ(p.x, p.y, 1.1), 24 + 30); } }
      else if (m.st === 'crouch') { m.tt--; if (m.tt <= 0) { m.st = 'leap'; m.tt = 30; m.sx = m.x; m.sy = m.y; } }
      else if (m.st === 'leap') { m.tt--; const k = 1 - m.tt / 30; m.x = lerp(m.sx, m.tx, k); m.y = lerp(m.sy, m.ty, k); m.z = Math.sin(k * Math.PI) * 2.2; if (m.tt <= 0) { m.z = 0; mobHit(m, circ(m.x, m.y, 1.1), m.dmg, 5, { knock: 1.5, tier: 2 }); burst(m.x, m.y, '#8a7a5a', 8, 3, 0.2, 18); m.st = 'rec'; m.tt = 34; m.cd = randi(80, 140); } }
      else { m.tt--; if (m.tt <= 0) m.st = 'move'; }
      break;
    }
    case 'turret': case 'bat': {
      m.face = a;
      if (d.ai === 'bat' || d.fly) { const orb = a + Math.PI / 2 * (m.t % 300 < 150 ? 1 : -1); const want = dd < 4 ? -1 : dd > 8 ? 1 : 0; go(want ? a * 1 : orb, d.ai === 'bat' ? m.spd : m.spd * (want ? 1 : 0.6)); if (want < 0) go(cornered ? orb : a + Math.PI, m.spd * 0.55); m.z = (d.ai === 'bat' ? 1.6 : 1.0) + Math.sin(m.t * 0.1) * 0.25; }
      if (m.st === 'wind') { m.tt--; if (m.tt <= 0) { m.st = 'move'; m.cd = randi(100, 140); const n = m.elite ? 3 : 1; for (let i = 0; i < n; i++) { const aa = a + (i - (n - 1) / 2) * 0.26; W.projs.push({ x: m.x, y: m.y, vx: Math.cos(aa) * 8, vy: Math.sin(aa) * 8, r: 0.32, pct: m.dmg, life: 130, col: d.projCol || '#fff', status: d.status, owner: m }); } if (typeof SFX !== 'undefined') SFX.spit(); } }
      else { m.cd--; if (m.cd <= 0 && dd < 13) { m.st = 'wind'; m.tt = 30; } }
      break;
    }
    case 'diver': case 'dasher': {
      const fly = d.ai === 'diver'; if (fly) m.z = m.st === 'dash' ? 0.5 : 1.3 + Math.sin(m.t * 0.12) * 0.2;
      const keep = fly ? 5 : 5.5, len = fly ? 8 : 11, sp = fly ? 16 : 18;
      if (m.st === 'move') { const orb = a + Math.PI / 2; const want = dd < keep - 1 ? -1 : dd > keep + 1 ? 1 : 0; go(want > 0 ? a : want < 0 && !cornered ? a + Math.PI : orb, want < 0 ? m.spd * 0.55 : want ? m.spd : m.spd * 0.6); m.face = a; m.cd--; if (m.cd <= 0 && dd < keep + 4) { m.st = 'wind'; m.tt = 28; m.face = a; mobDecal(m, rect(m.x, m.y, a, len, 1.3), 28); if (d.stealth) m.reveal = 70; } }
      else if (m.st === 'wind') { m.tt--; if (m.tt <= 0) { m.st = 'dash'; m.tt = Math.round((len / sp) * 60); mobHit(m, () => circ(m.x, m.y, m.r + 0.4), m.dmg, m.tt, { knock: 1.6, tier: 2, status: d.status }); if (typeof SFX !== 'undefined') SFX.whoosh(0.4); } }
      else if (m.st === 'dash') { m.tt--; go(m.face, sp); if (m.tt <= 0) { m.st = 'rec'; m.tt = 32; m.cd = randi(90, 150); } }
      else { m.tt--; if (m.tt <= 0) m.st = 'move'; }
      break;
    }
    case 'stinger': {
      if (m.st === 'move') { turn(0.08); go(m.face, dd > 2.6 ? m.spd : 0); if (dd < 3) { m.st = 'back'; m.tt = 15; } }
      else if (m.st === 'back') { m.tt--; go(m.face + Math.PI, 2); if (m.tt <= 0) { m.st = 'wind'; m.tt = 22; mobDecal(m, rect(m.x, m.y, m.face, 3.8, 1), 22); } }
      else if (m.st === 'wind') { m.tt--; if (m.tt <= 0) { mobHit(m, rect(m.x, m.y, m.face, 3.8, 1), m.dmg, 6, { knock: 1, tier: 2, status: 'poison' }); m.kb = { x: Math.cos(m.face) * 9, y: Math.sin(m.face) * 9, t: 6 }; m.st = 'rec'; m.tt = 36; } }
      else { m.tt--; if (m.tt <= 0) m.st = 'move'; }
      break;
    }
    case 'zigzag': case 'pack': {
      const reach = 1.6;
      if (m.st === 'move') {
        if (d.ai === 'zigzag') { m.face = a; go(a + Math.sin(m.t * 0.12) * 0.9, m.spd); }
        else { const slot = (W.mobs.indexOf(m) % 4) * (TAU / 4) + m.t * 0.01; const tx = p.x + Math.cos(slot) * 3, ty = p.y + Math.sin(slot) * 3; m.face = angTo(m.x, m.y, tx, ty); go(m.face, dist(m.x, m.y, tx, ty) > 0.5 ? m.spd : 0); m.cd--; if (m.cd <= 0) { m.st = 'dart'; m.tt = 24; } }
        if (d.ai === 'zigzag' && dd < reach + 0.4) { m.st = 'wind'; m.tt = 16; }
      } else if (m.st === 'dart') { m.face = a; go(a, m.spd * 1.5); m.tt--; if (dd < reach + 0.3 || m.tt <= 0) { m.st = 'wind'; m.tt = 16; } }
      else if (m.st === 'wind') { m.tt--; m.face = a; if (m.tt <= 0) { mobHit(m, cone(m.x, m.y, m.face, 80 * DEG, reach + 0.4), m.dmg, 5, { tier: 1, knock: 0.6 }); m.kb = { x: Math.cos(m.face) * 6, y: Math.sin(m.face) * 6, t: 5 }; m.st = 'rec'; m.tt = 26; m.cd = randi(60, 120); } }
      else { m.tt--; if (m.tt <= 0) m.st = 'move'; }
      break;
    }
    case 'roller': {
      if (m.st === 'move') { turn(0.06); go(m.face, dd > 5 ? m.spd : 0); m.cd--; if (m.cd <= 0 && dd < 11) { m.st = 'wind'; m.tt = 36; m.face = a; mobDecal(m, rect(m.x, m.y, a, 10, 1.6), 36); } }
      else if (m.st === 'wind') { m.tt--; if (m.tt <= 0) { m.st = 'roll'; m.tt = 66; m.rx = m.x; m.ry = m.y; mobHit(m, () => circ(m.x, m.y, m.r + 0.3), m.dmg, 66, { knock: 2.5, tier: 2 }); } }
      else if (m.st === 'roll') { m.tt--; go(m.face, 9); const hitWall = Math.abs(m.x) > W.aw / 2 - m.r - 0.1 || Math.abs(m.y) > W.ah / 2 - m.r - 0.1; if (m.tt <= 0 || dist(m.x, m.y, m.rx, m.ry) > 10 || hitWall) { W.hitboxes = W.hitboxes.filter((h) => h.owner !== m); m.st = 'rec'; m.tt = 45; m.cd = randi(100, 160); if (hitWall) { floatText(m.x, m.y, 'Choáng', '#cfe', 12, 1.6); } } }
      else { m.tt--; if (m.tt <= 0) m.st = 'move'; }
      break;
    }
    case 'pulser': {
      if (d.fly) m.z = 0.8 + Math.sin(m.t * 0.06) * 0.25;
      if (m.st === 'move') { m.face = a; go(a, dd > 2 ? m.spd : 0); m.cd--; if (m.cd <= 0 && dd < 6) { m.st = 'wind'; m.tt = 40; mobDecal(m, circ(m.x, m.y, 2.4), 40); } }
      else if (m.st === 'wind') { m.tt--; if (m.tt <= 0) { mobHit(m, circ(m.x, m.y, 2.4), m.dmg, 5, { tier: 2, status: d.status, knock: 1, frost: 30 }); vfx && vfx({ k: 'shock', x: m.x, y: m.y, r: 2.4, col: d.status === 'para' ? '#ffe24a' : '#9fe3ff', life: 16 }); m.st = 'rec'; m.tt = 30; m.cd = randi(120, 170); if (typeof SFX !== 'undefined') SFX.zap(); } }
      else { m.tt--; if (m.tt <= 0) m.st = 'move'; }
      break;
    }
    case 'exploder': {
      turn(0.06); go(m.face, dd > 1.2 ? m.spd : 0);
      if (dd < 1.6) { if (m.st !== 'wind') { m.st = 'wind'; m.tt = 26; } m.tt--; if (m.tt <= 0) { mobHit(m, cone(m.x, m.y, m.face, 90 * DEG, 1.8), m.dmg, 5, { tier: 1, status: 'burn' }); m.st = 'move'; m.tt = 0; m.kb = { x: -Math.cos(m.face) * 4, y: -Math.sin(m.face) * 4, t: 8 }; } }
      break;
    }
  }
  const zs = d.fly ? 1 : zoneSlowAt(m.x, m.y);
  m.x += (vx * zs) / 60; m.y += (vy * zs) / 60;
  mobSeparate(m);
  if (m.st !== 'leap') collideCircle(m, false);
};

// ---------------- vẽ ----------------
function gPath(fill, lw = 2) { ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = darkHex(fill, 0.72); ctx.lineWidth = lw; ctx.stroke(); }
function gEll(x, y, rx, ry, fill, rot = 0, lw) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot, 0, TAU); gPath(fill, lw); }
function gCel(x, y, rx, ry, fill, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fillStyle = darkHex(fill, 0.32); ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x - rx * 0.14, y - ry * 0.18, rx * 0.88, ry * 0.84, rot, 0, TAU); ctx.fill(); ctx.fillStyle = shade(fill, 0.3); ctx.beginPath(); ctx.ellipse(x - rx * 0.38, y - ry * 0.42, rx * 0.3, ry * 0.18, rot - 0.3, 0, TAU); ctx.fill(); ctx.restore(); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.strokeStyle = darkHex(fill, 0.72); ctx.lineWidth = 2; ctx.stroke(); }
function gPoly(pts, fill, lw) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) ctx.lineTo(q[0], q[1]); ctx.closePath(); gPath(fill, lw); }
function eyes(x, y, sep, r, col = '#1a1208', glow) { for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * sep, y, r, 0, TAU); ctx.fillStyle = col; ctx.fill(); if (glow) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(glow, 0.5); ctx.beginPath(); ctx.arc(x + s * sep, y, r * 2.4, 0, TAU); ctx.fill(); ctx.restore(); } } }
drawMob = function (m) {
  const d = m.def, u = cam.S * (m.elite ? 1.25 : 1);
  const z = m.z || 0;
  drawShadow(m.x, m.y, m.r * (1.1 - Math.min(0.4, z * 0.12)), 0.32);
  const [sx, sy] = W2S(m.x, m.y, z);
  const fl = m.flash ? 0.5 : 0, winding = m.st === 'wind' || m.st === 'crouch' || m.st === 'back';
  const sc = winding ? 1 + 0.06 * Math.sin(m.t * 0.8) : 1;
  ctx.save();
  if (d.stealth && !m.reveal && m.st === 'move' && dist(m.x, m.y, P.x, P.y) > 4) ctx.globalAlpha = 0.18;
  // khung toạ độ mặt đất xoay theo hướng nhìn (cho sinh vật nằm/bò)
  const ground = (fn) => { ctx.save(); ctx.translate(sx, sy); ctx.scale(sc, sc * K); ctx.rotate(m.face); fn(); ctx.restore(); };
  const upright = (fn) => { ctx.save(); ctx.translate(sx, sy); ctx.scale(sc * (Math.cos(m.face) < 0 ? -1 : 1), sc); fn(); ctx.restore(); };
  const legs = (n, len, spread, col, ph) => { ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, u * 0.06); ctx.lineCap = 'round'; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const f = (i - (n - 1) / 2) * spread; const w = Math.sin(m.t * 0.4 + i + (s > 0 ? 2 : 0)) * 0.08 * u * ph; ctx.beginPath(); ctx.moveTo(f * u, s * 0.2 * u); ctx.lineTo(f * u + w, s * len * u); ctx.stroke(); } };
  const kind = d.kind;
  switch (kind) {
    case '0_0': ground(() => { legs(3, 0.75, 0.35, '#1e2a12', 1); gCel(-0.1 * u, 0, 0.62 * u, 0.55 * u, '#3a5a22'); gEll(-0.15 * u, 0, 0.5 * u, 0.44 * u, '#4f7a2e'); ctx.strokeStyle = '#1e2a12'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-0.6 * u, 0); ctx.lineTo(0.3 * u, 0); ctx.stroke(); ctx.beginPath(); ctx.arc(0.32 * u, 0, 0.42 * u, -1.1, 1.1); ctx.lineWidth = 0.16 * u; ctx.strokeStyle = '#2a3a18'; ctx.stroke(); eyes(0.52 * u, 0, 0.13 * u, 0.05 * u, '#ffe24a'); }); break;
    case '0_1': ground(() => { const crouch = m.st === 'crouch'; ctx.strokeStyle = '#3e6a22'; ctx.lineWidth = 0.12 * u; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-0.35 * u, 0); ctx.quadraticCurveTo(-0.9 * u, Math.sin(m.t * 0.2) * 0.3 * u, -1.3 * u, Math.sin(m.t * 0.2 + 1) * 0.2 * u); ctx.stroke(); legs(2, crouch ? 0.35 : 0.5, 0.5, '#2e5a1a', 1.5); gCel(0, 0, 0.45 * u, 0.24 * u, '#6a9a3a'); gEll(0.42 * u, 0, 0.2 * u, 0.16 * u, '#7fb04a'); ctx.strokeStyle = '#2e5a1a'; ctx.lineWidth = 2; for (const f of [-0.25, 0, 0.2]) { ctx.beginPath(); ctx.moveTo(f * u, -0.18 * u); ctx.lineTo(f * u, 0.18 * u); ctx.stroke(); } eyes(0.48 * u, 0, 0.09 * u, 0.04 * u, '#ff4a2a'); }); break;
    case '0_2': upright(() => { const sw = m.st === 'wind' ? 1 + (1 - m.tt / 30) * 0.4 : 1; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 0.45 * u, -0.05 * u, 0.4 * u, 0.13 * u, s * 0.4, 0, TAU); gPath('#3e7a2c'); } ctx.strokeStyle = '#2a4a1a'; ctx.lineWidth = 0.1 * u; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(0.1 * u, -0.5 * u, 0, -0.8 * u); ctx.stroke(); gCel(0, -1.0 * u, 0.42 * u * sw, 0.38 * u * sw, '#8a3a8a'); ctx.fillStyle = '#f0c0ff'; for (const [a, r] of [[0.5, 0.2], [2, 0.25], [3.8, 0.18]]) { ctx.beginPath(); ctx.arc(Math.cos(a) * r * u, -1.0 * u + Math.sin(a) * r * u, 0.05 * u, 0, TAU); ctx.fill(); } const open = m.st === 'wind' ? 0.5 : 0.25; ctx.beginPath(); ctx.moveTo(0.1 * u, -1.0 * u); ctx.lineTo(0.55 * u, (-1.0 - open) * u); ctx.lineTo(0.5 * u, -1.0 * u); ctx.lineTo(0.55 * u, (-1.0 + open) * u); ctx.closePath(); gPath('#c24a6a'); ctx.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(0.25 * u + i * 0.09 * u, (-1.0 - open * 0.6) * u); ctx.lineTo(0.29 * u + i * 0.09 * u, (-1.0 - open * 0.3) * u); ctx.lineTo(0.33 * u + i * 0.09 * u, (-1.0 - open * 0.6) * u); ctx.fill(); } }); break;
    case '0_3': upright(() => { const fl2 = Math.sin(m.t * 1.6) * 0.3; ctx.save(); ctx.globalAlpha *= 0.6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(-0.05 * u, -0.25 * u, 0.35 * u, 0.15 * u, s * (0.6 + fl2), 0, TAU); gPath('#e8f4ff', 1.2); } ctx.restore(); gCel(-0.35 * u, 0, 0.36 * u, 0.24 * u, '#ffd23a'); ctx.save(); ctx.beginPath(); ctx.ellipse(-0.35 * u, 0, 0.36 * u, 0.24 * u, 0, 0, TAU); ctx.clip(); ctx.fillStyle = '#1a1208'; for (const f of [-0.5, -0.32, -0.16]) ctx.fillRect(f * u, -0.3 * u, 0.08 * u, 0.6 * u); ctx.restore(); ctx.beginPath(); ctx.moveTo(-0.7 * u, 0); ctx.lineTo(-0.95 * u, 0.06 * u); ctx.lineTo(-0.7 * u, 0.08 * u); gPath('#b86bff'); gCel(0.05 * u, -0.02 * u, 0.18 * u, 0.16 * u, '#3a2a10'); gCel(0.28 * u, -0.02 * u, 0.15 * u, 0.13 * u, '#ffd23a'); eyes(0.33 * u, -0.06 * u, 0.06 * u, 0.04 * u, '#c00'); }); break;
    case '1_0': ground(() => { ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 0.13 * u; ctx.lineCap = 'round'; const sting = m.st === 'wind' ? 0.3 : 0; ctx.beginPath(); ctx.moveTo(-0.4 * u, 0); ctx.quadraticCurveTo(-1.0 * u, 0, -0.75 * u + sting * u, -0.2 * u); ctx.stroke(); gEll(-0.62 * u + sting * u, -0.22 * u, 0.1 * u, 0.1 * u, '#b86bff'); legs(4, 0.5, 0.2, '#7a5a2a', 1); gCel(0, 0, 0.42 * u, 0.3 * u, '#d4aa5a'); for (const s of [-1, 1]) { ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 0.08 * u; ctx.beginPath(); ctx.moveTo(0.3 * u, s * 0.2 * u); ctx.lineTo(0.6 * u, s * 0.3 * u); ctx.stroke(); gEll(0.72 * u, s * 0.3 * u, 0.14 * u, 0.1 * u, '#e0b86a'); } eyes(0.32 * u, 0, 0.07 * u, 0.035 * u); }); break;
    case '1_1': ground(() => { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([(-t * 1.6 + 0.2) * u, Math.sin(m.t * 0.25 - t * 6) * 0.22 * u * t]); } ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#3a2a14'; ctx.lineWidth = 0.32 * u; ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); ctx.strokeStyle = '#a8804a'; ctx.lineWidth = 0.24 * u; ctx.stroke(); ctx.strokeStyle = '#5a3a1a'; ctx.setLineDash([4, 6]); ctx.lineWidth = 0.08 * u; ctx.stroke(); ctx.setLineDash([]); const tail = pts[10]; for (let k = 0; k < 3; k++) gEll(tail[0] - k * 0.08 * u, tail[1], 0.07 * u, 0.1 * u, '#e8d0a0'); gPoly([[0.55 * u, 0], [0.15 * u, -0.22 * u], [0.1 * u, 0.22 * u]], '#8a6038'); eyes(0.3 * u, 0, 0.08 * u, 0.035 * u, '#ffe24a'); }); break;
    case '1_2': upright(() => { const fl2 = Math.sin(m.t * 0.3) * 0.15; for (const s of [-1, 1]) gPoly([[0, -0.1 * u], [s * 1.0 * u, (-0.4 + fl2) * u], [s * 1.1 * u, (-0.1 + fl2) * u], [s * 0.7 * u, 0.05 * u], [s * 0.85 * u, 0.15 * u + fl2 * u], [s * 0.3 * u, 0.1 * u]], '#4a3a2e'); gCel(0, 0, 0.32 * u, 0.26 * u, '#6a5040'); ctx.strokeStyle = '#c8a090'; ctx.lineWidth = 0.1 * u; ctx.beginPath(); ctx.moveTo(0.1 * u, -0.15 * u); ctx.quadraticCurveTo(0.3 * u, -0.45 * u, 0.4 * u, -0.4 * u); ctx.stroke(); gEll(0.45 * u, -0.42 * u, 0.12 * u, 0.1 * u, '#d8a890'); gPoly([[0.55 * u, -0.42 * u], [0.7 * u, -0.36 * u], [0.58 * u, -0.32 * u]], '#e8c050'); eyes(0.47 * u, -0.45 * u, 0, 0.03 * u); }); break;
    case '1_3': upright(() => { const ar = m.armor > 0; gPoly([[-0.7 * u, 0.1 * u], [-0.55 * u, -0.55 * u], [-0.1 * u, -0.8 * u], [0.45 * u, -0.6 * u], [0.7 * u, 0.0], [0.4 * u, 0.25 * u], [-0.4 * u, 0.25 * u]], ar ? '#a8483a' : '#6a2a20'); if (ar) { ctx.strokeStyle = '#5a1a10'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-0.5 * u, -0.4 * u); ctx.lineTo(0.3 * u, -0.5 * u); ctx.moveTo(-0.6 * u, -0.05 * u); ctx.lineTo(0.55 * u, -0.1 * u); ctx.moveTo(-0.1 * u, -0.8 * u); ctx.lineTo(0, 0.2 * u); ctx.stroke(); ctx.fillStyle = 'rgba(255,200,160,0.3)'; ctx.fillRect(-0.45 * u, -0.6 * u, 0.5 * u, 0.06 * u); } else gCel(0, -0.25 * u, 0.4 * u, 0.3 * u, '#d87a6a'); eyes(0.5 * u, -0.05 * u, 0.08 * u, 0.04 * u, '#ffcf3a'); }); break;
    case '2_0': upright(() => { ctx.strokeStyle = '#8aa8c8'; ctx.lineWidth = 0.1 * u; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-0.45 * u, -0.25 * u); ctx.quadraticCurveTo(-0.8 * u, -0.5 * u, -0.85 * u, -0.25 * u); ctx.stroke(); const run = Math.sin(m.t * 0.5) * 0.08 * u; for (const f of [-0.3, 0.3]) { ctx.lineWidth = 0.09 * u; ctx.strokeStyle = '#c8d8e8'; ctx.beginPath(); ctx.moveTo(f * u, -0.1 * u); ctx.lineTo(f * u + run, 0.05 * u); ctx.stroke(); } gCel(0, -0.25 * u, 0.5 * u, 0.24 * u, '#e8eef5'); gCel(0.42 * u, -0.4 * u, 0.22 * u, 0.2 * u, '#f4f8fc'); gPoly([[0.55 * u, -0.38 * u], [0.78 * u, -0.32 * u], [0.55 * u, -0.28 * u]], '#9ab8d8'); for (const s of [0.32, 0.48]) gPoly([[s * u, -0.55 * u], [(s + 0.04) * u, -0.75 * u], [(s + 0.1) * u, -0.55 * u]], '#e8eef5'); eyes(0.47 * u, -0.43 * u, 0, 0.035 * u, '#2a6ab0'); }); break;
    case '2_1': upright(() => { const r = m.t * 0.05; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(150,220,255,0.25)'; ctx.beginPath(); ctx.arc(0, -0.2 * u, 0.6 * u, 0, TAU); ctx.fill(); ctx.restore(); gPoly([[0, -0.75 * u], [0.25 * u, -0.25 * u], [0, 0.2 * u], [-0.25 * u, -0.25 * u]], '#9fdcff'); gPoly([[0, -0.75 * u], [0.25 * u, -0.25 * u], [0, 0.2 * u]], '#5aa8d8'); for (let i = 0; i < 4; i++) { const a = r + (i * TAU) / 4, x = Math.cos(a) * 0.55 * u, y = -0.25 * u + Math.sin(a) * 0.2 * u; gPoly([[x, y - 0.12 * u], [x + 0.07 * u, y], [x, y + 0.12 * u], [x - 0.07 * u, y]], '#d8f4ff'); } eyes(0, -0.3 * u, 0.07 * u, 0.03 * u, '#1a4a7a'); }); break;
    case '2_2': upright(() => { if (m.st === 'roll') { gCel(0, -0.4 * u, 0.48 * u, 0.48 * u, '#f2ece0'); ctx.strokeStyle = '#b8ac98'; ctx.lineWidth = 3; const r0 = m.t * 0.4; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(0, -0.4 * u, 0.32 * u, r0 + k * 2, r0 + k * 2 + 1); ctx.stroke(); } return; } for (const f of [-0.25, 0.25]) gEll(f * u, -0.05 * u, 0.13 * u, 0.1 * u, '#d8d0c0'); gCel(0, -0.38 * u, 0.48 * u, 0.4 * u, '#f2ece0'); gCel(0.3 * u, -0.72 * u, 0.26 * u, 0.24 * u, '#f8f4ec'); for (const s of [0.12, 0.45]) gEll(s * u, -0.93 * u, 0.08 * u, 0.08 * u, '#f2ece0'); gEll(0.5 * u, -0.66 * u, 0.1 * u, 0.08 * u, '#d8ccb8'); eyes(0.36 * u, -0.76 * u, 0.07 * u, 0.03 * u); }); break;
    case '2_3': upright(() => { gPoly([[-0.6 * u, 0.1 * u], [-0.5 * u, -0.6 * u], [0, -0.9 * u], [0.5 * u, -0.55 * u], [0.6 * u, 0.1 * u]], '#4a6a8a'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(120,230,255,${0.6 + 0.3 * Math.sin(m.t * 0.2)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-0.3 * u, -0.6 * u); ctx.lineTo(-0.05 * u, -0.3 * u); ctx.lineTo(-0.2 * u, 0); ctx.moveTo(0.2 * u, -0.75 * u); ctx.lineTo(0.3 * u, -0.35 * u); ctx.stroke(); ctx.restore(); for (const s of [-1, 1]) gEll(s * 0.62 * u, -0.2 * u, 0.18 * u, 0.3 * u, '#3a5a7a'); eyes(0.12 * u, -0.6 * u, 0.12 * u, 0.05 * u, '#9ff6ff', '#7ae0ff'); }); break;
    case '3_0': ground(() => { legs(3, 0.6, 0.3, '#120a08', 1); gCel(0, 0, 0.6 * u, 0.48 * u, '#2a1e1a'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,110,30,${0.6 + 0.4 * Math.sin(m.t * 0.15)})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-0.5 * u, 0); ctx.lineTo(0.4 * u, 0); ctx.moveTo(-0.2 * u, -0.35 * u); ctx.lineTo(0, 0); ctx.lineTo(-0.2 * u, 0.35 * u); ctx.stroke(); ctx.restore(); gEll(0.52 * u, 0, 0.18 * u, 0.2 * u, '#3a2a24'); eyes(0.6 * u, 0, 0.08 * u, 0.04 * u, '#ff8a2e', '#ff5a10'); }); break;
    case '3_1': upright(() => { const fl2 = Math.sin(m.t * 0.5) * 0.3; for (const s of [-1, 1]) gPoly([[0, -0.15 * u], [s * 0.4 * u, (-0.55 + fl2) * u], [s * 0.9 * u, (-0.35 + fl2) * u], [s * 0.75 * u, (-0.15 + fl2 * 0.5) * u], [s * 0.6 * u, 0.0], [s * 0.45 * u, -0.08 * u], [s * 0.3 * u, 0.05 * u]], '#3a1a1a'); gCel(0, -0.12 * u, 0.24 * u, 0.26 * u, '#4a2a2a'); for (const s of [-1, 1]) gPoly([[s * 0.1 * u, -0.32 * u], [s * 0.2 * u, -0.52 * u], [s * 0.22 * u, -0.3 * u]], '#4a2a2a'); eyes(0, -0.16 * u, 0.08 * u, 0.045 * u, '#ff3a1a', '#ff3a1a'); }); break;
    case '3_2': case '3_3': upright(() => { const hot = kind === '3_3'; const punch = m.st === 'wind' ? -0.15 : m.st === 'rec' && m.tt > 26 ? 0.35 : 0; gEll(-0.2 * u, -0.05 * u, 0.15 * u, 0.1 * u, '#3a2e2a'); gEll(0.2 * u, -0.05 * u, 0.15 * u, 0.1 * u, '#3a2e2a'); gPoly([[-0.45 * u, -0.15 * u], [-0.5 * u, -0.7 * u], [0, -0.85 * u], [0.45 * u, -0.7 * u], [0.45 * u, -0.15 * u]], hot ? '#7a2a1a' : '#5a4a44'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = hot ? 'rgba(255,140,40,0.9)' : 'rgba(255,110,30,0.5)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-0.2 * u, -0.7 * u); ctx.lineTo(0, -0.4 * u); ctx.lineTo(-0.1 * u, -0.2 * u); ctx.stroke(); ctx.restore(); gCel(-0.55 * u, -0.35 * u, 0.24 * u, 0.22 * u, '#4a3e3a'); gCel((0.6 + punch) * u, -0.38 * u, 0.28 * u, 0.25 * u, hot ? '#8a3a20' : '#4a3e3a'); gEll(0.05 * u, -0.95 * u, 0.2 * u, 0.17 * u, hot ? '#6a2a1a' : '#5a4a44'); eyes(0.1 * u, -0.97 * u, 0.07 * u, 0.035 * u, '#ffcf3a', hot ? '#ff6a1a' : null); }); break;
    case '4_0': upright(() => { ctx.save(); ctx.globalAlpha *= 0.85; ctx.strokeStyle = '#d8c8ff'; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.12 * u; ctx.beginPath(); ctx.moveTo(x, -0.3 * u); ctx.quadraticCurveTo(x + Math.sin(m.t * 0.1 + i) * 0.15 * u, 0.1 * u, x + Math.sin(m.t * 0.1 + i + 1) * 0.1 * u, 0.4 * u); ctx.stroke(); } ctx.beginPath(); ctx.ellipse(0, -0.35 * u, 0.42 * u, 0.32 * u, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = 'rgba(184,160,255,0.55)'; ctx.fill(); ctx.strokeStyle = '#f0e8ff'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); if (m.st === 'wind' && m.t % 4 < 2) { ctx.strokeStyle = '#ffe24a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-0.5 * u, -0.3 * u); ctx.lineTo(-0.3 * u, -0.1 * u); ctx.lineTo(-0.45 * u, 0.05 * u); ctx.stroke(); } glowAt(m.x, m.y, z + 0.4, 0.9, '#b8a0ff', 0.25); }); break;
    case '4_1': case '4_3': ground(() => { const dark = kind === '4_3'; const col = dark ? '#0e161c' : '#2a4a5a'; gPoly([[-0.9 * u, 0], [-0.6 * u, -0.25 * u], [-1.1 * u, -0.35 * u], [-1.0 * u, 0], [-1.1 * u, 0.35 * u], [-0.6 * u, 0.25 * u]], darkHex(col, 0.2)); gCel(0, 0, 0.7 * u, 0.26 * u, col); for (const s of [-1, 1]) gPoly([[0, s * 0.2 * u], [-0.25 * u, s * 0.55 * u], [-0.35 * u, s * 0.2 * u]], darkHex(col, 0.15)); gPoly([[-0.05 * u, -0.05 * u], [-0.3 * u, -0.45 * u], [-0.4 * u, -0.05 * u]], darkHex(col, 0.25)); ctx.fillStyle = '#f0f0e8'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo((0.45 + i * 0.05) * u, -0.08 * u); ctx.lineTo((0.47 + i * 0.05) * u, 0); ctx.lineTo((0.49 + i * 0.05) * u, -0.08 * u); ctx.fill(); } if (!dark) { ctx.strokeStyle = '#2a4a5a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0.4 * u, 0); ctx.quadraticCurveTo(0.6 * u, -0.4 * u, 0.85 * u, -0.25 * u); ctx.stroke(); gEll(0.88 * u, -0.25 * u, 0.1 * u, 0.1 * u, '#e8ffb0'); } eyes(0.4 * u, 0, 0.12 * u, 0.04 * u, dark ? '#7affe0' : '#1a1208', dark ? '#7affe0' : null); if (dark) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(80,230,210,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-0.5 * u, 0.12 * u); ctx.lineTo(0.3 * u, 0.12 * u); ctx.moveTo(-0.5 * u, -0.12 * u); ctx.lineTo(0.3 * u, -0.12 * u); ctx.stroke(); ctx.restore(); } }); if (kind === '4_1') glowAt(m.x + Math.cos(m.face) * 0.9, m.y + Math.sin(m.face) * 0.9, 0.4, 0.6, '#e8ffb0', 0.6); break;
    case '4_2': ground(() => { legs(4, 0.75, 0.22, '#7a2a1a', 1); gCel(0, 0, 0.5 * u, 0.62 * u, '#c0503a'); for (const s of [-1, 1]) { ctx.strokeStyle = '#7a2a1a'; ctx.lineWidth = 0.1 * u; ctx.beginPath(); ctx.moveTo(0.3 * u, s * 0.35 * u); ctx.lineTo(0.65 * u, s * 0.5 * u); ctx.stroke(); const open = m.st === 'wind' ? 0.3 : 0.1; gEll(0.85 * u, s * 0.5 * u, 0.26 * u, 0.18 * u, '#d86a4a', s * open); gPoly([[0.95 * u, s * 0.42 * u], [1.2 * u, s * (0.42 - open) * u], [1.05 * u, s * 0.5 * u]], '#e88a6a'); } ctx.strokeStyle = '#7a2a1a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 0.35 * u, -0.8, 0.8); ctx.stroke(); eyes(0.45 * u, 0, 0.12 * u, 0.05 * u); }); break;
    default: drawBlob(m.x, m.y, 0.5, m.r, d.col, { flash: fl });
  }
  if (fl) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(sx, sy - m.r * u * 0.6, m.r * u * 1.1, m.r * u, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.restore();
  if (m.elite) { const [ex, ey] = W2S(m.x, m.y); ctx.strokeStyle = '#ffd34a'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.ellipse(ex, ey, m.r * cam.S * 1.2, m.r * cam.S * K * 1.2, W.time * 0.02, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  if (m.armored) { text('◆', sx, sy - m.r * u * 1.6, { size: 12, color: '#bfe6ff', align: 'center' }); }
  if (winding) text('!', sx, sy - m.r * u * 2 - 12, { size: 20, color: '#ffe08a', align: 'center', bold: true, stroke: '#000' });
  if (m.hp < m.maxHp) { const by = sy - m.r * u * 2 - 4; ctx.fillStyle = '#000a'; roundRect(sx - 18, by, 36, 5, 2); ctx.fill(); ctx.fillStyle = m.elite ? '#ffd34a' : '#ff6b6b'; roundRect(sx - 18, by, (36 * Math.max(0, m.hp)) / m.maxHp, 5, 2); ctx.fill(); }
};
