// =====================================================================
//  COMBAT: thế giới, người chơi, vũ khí, hitbox, đạn, vùng, chướng ngại, quái thường, FX
// =====================================================================
const DEBUG = { dmgMul: 1, hitbox: false, god: false };
const W = { time: 0, decals: [], hitboxes: [], projs: [], pprojs: [], zones: [], obstacles: [], mobs: [], pickups: [], fx: [], texts: [], boss: null };
let P = null;
let hitStop = 0;

// ---------------- FX ----------------
function floatText(x, y, str, col = '#fff', size = 15, z = 1.6) { W.texts.push({ x, y, z, str, col, size, t: 0, life: 50 }); }
function burst(x, y, col, n = 8, spd = 4, z = 0.5, life = 30) {
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = rand(0.3, 1) * spd; W.fx.push({ k: 'p', x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(1, 4), col, t: 0, life: life * rand(0.6, 1.2), r: rand(0.06, 0.14) }); }
}
function ringFx(x, y, r, col, life = 24, w = 4) { W.fx.push({ k: 'ring', x, y, r, col, t: 0, life, w }); }
function slashFx(shape, col) { W.fx.push({ k: 'shape', shape, col, t: 0, life: 10 }); }
function shake(a) { cam.shake = Math.max(cam.shake, a); }
function updateFx() {
  for (const f of W.fx) {
    f.t++;
    if (f.k === 'p') { f.x += f.vx / 60; f.y += f.vy / 60; f.z = Math.max(0, f.z + f.vz / 60); f.vz -= 0.25; f.vx *= 0.96; f.vy *= 0.96; }
  }
  W.fx = W.fx.filter((f) => f.t < f.life);
  for (const t of W.texts) { t.t++; t.z += 0.02; }
  W.texts = W.texts.filter((t) => t.t < t.life);
}

// ---------------- người chơi ----------------
const HP_BY_ARMOR = [100, 130, 165, 205, 250, 300];
function buildStats(save, talents = [], meal = null, ovr = null) {
  const g = gearStats(save, ovr), w = WEAPONS[g.wk];
  const s = {
    weapon: g.wk, wtier: g.vtier, wnode: g.wn, anode: g.an, weaponName: g.wname, armorName: g.aname, askills: g.skills, ahe: g.ahe, alv: g.alv, resHe: g.ahe, resVal: g.res,
    type: w.type, atkBase: g.atk, atkMul: 1, elem: g.he, elemVal: g.elemVal,
    armor: g.vtier, def: g.def, maxHp: 100 + g.def * 2.2, stamRegen: 1, dashCost: 25, crit: 0.05,
    partMul: 1, chargeMul: 1, flinchMul: 1, potions: 3, dmgTaken: 1, perfect: false, leech: false,
    immune: g.immune, noKnockT1: g.noKnockT1, vision: g.vision, talents: talents.slice(), meal,
  };
  for (const f of g.extra) f(s);
  if (meal != null) MEALS[meal].apply(s);
  for (const id of talents) { const t = TALENTS.find((q) => q.id === id); if (t) t.apply(s); }
  s.atk = s.atkBase * s.atkMul;
  return s;
}
function makePlayer(stats) {
  return {
    x: 0, y: 0, r: 0.4, vx: 0, vy: 0, face: -Math.PI / 2, hp: stats.maxHp, stam: 100, st: stats, potions: stats.potions,
    state: 'free', atk: null, atkT: 0, charge: 0, combo: 0, comboT: 0, fireT: 0, firing: 0, skillCd: 0,
    dashT: -1, dashDir: 0, iframe: false, stun: 0, drinkT: 0, inv: 0, kb: null,
    status: { poison: 0, reverse: 0, frost: 0, burn: 0, para: 0, blind: 0 },
    hitCount: 0, energy: 30, perfectBuff: false, slow: 1, ice: false, push: { x: 0, y: 0 }, hurtFlash: 0, dead: false, t: 0,
  };
}
function playerAtkSlow(p) { return 1 + 0.08 * Math.floor(p.status.frost / 25); }

function applyHitToPlayer(pct, o = {}) {
  const p = P; if (!p || p.dead) return;
  if (p.inv > 0 && !o.tick) return;
  const st = p.st;
  const defdu = Math.max(-50, st.def - W.map.stdDEF);
  let dmg = (W.map.stdHP * pct) / 100 * (100 / (100 + defdu)) * (o.enraged ? 1.15 : 1) * st.dmgTaken * (st.resHe && HE_KEYS[W.map.idx] === st.resHe ? 1 - st.resVal : 1);
  if (DEBUG.god) dmg = 0;
  if (dmg > 0) {
    p.hp -= dmg; p.hurtFlash = 10;
    floatText(p.x, p.y, '-' + Math.round(dmg), '#ff6b6b', pct >= 25 ? 20 : 15, 2);
    shake(Math.min(14, 2 + pct * 0.25));
    if (!o.tick) p.inv = 12;
  }
  if (o.status) addStatus(o.status, o.dur, o.frost);
  if (o.knock && !DEBUG.god && !(o.tier === 1 && st.noKnockT1)) {
    const a = o.knockDir != null ? o.knockDir : angTo(o.fx != null ? o.fx : p.x, o.fy != null ? o.fy : p.y - 1, p.x, p.y);
    const heavy = pct >= 12 || o.stun;
    const kd = heavy ? o.knock : Math.min(o.knock, 0.5);
    p.kb = { x: Math.cos(a) * kd / 0.2, y: Math.sin(a) * kd / 0.2, t: 12 };
    if (heavy) {
      p.stun = Math.max(p.stun, o.stun || 24);
      if (p.state !== 'free') { p.state = 'free'; p.atk = null; p.charge = 0; }
      p.drinkT = 0;
    }
  }
  if (p.hp <= 0) { p.hp = 0; playerDie(); }
}
function addStatus(kind, dur, frost) {
  const p = P; const st = p.st;
  if (st.immune.includes(kind)) return;
  const S = p.status;
  switch (kind) {
    case 'poison': S.poison = Math.max(S.poison, dur || 480); break;
    case 'reverse': S.reverse = Math.max(S.reverse, dur || 180); floatText(p.x, p.y, 'Đảo phím!', '#c58bff', 16, 2.4); break;
    case 'burn': S.burn = Math.max(S.burn, dur || 300); break;
    case 'para': S.para = Math.max(S.para, dur || 45); floatText(p.x, p.y, 'Tê liệt!', '#ffe24a', 16, 2.4); break;
    case 'blind': S.blind = Math.max(S.blind, dur || 360); break;
    case 'frost': S.frost = Math.min(100, S.frost + (frost || 30)); break;
  }
}
function hurtRaw(p, amount, col) { if (DEBUG.god) return; p.hp -= amount; floatText(p.x, p.y, '-' + Math.round(amount), col, 13, 2); if (p.hp <= 0) { p.hp = 0; playerDie(); } }

function updatePlayer(p) {
  if (p.dead) return;
  const st = p.st, S = p.status;
  p.t++;
  if (S.poison > 0) { S.poison--; if (S.poison % 60 === 0) hurtRaw(p, st.maxHp * 0.02, '#b86bff'); }
  if (S.burn > 0) { S.burn--; if (S.burn % 60 === 0) hurtRaw(p, st.maxHp * 0.03, '#ff8a2e'); }
  if (S.reverse > 0) S.reverse--;
  if (S.blind > 0) S.blind--;
  if (S.para > 0) { S.para--; if (keyP('Space') || keyP('KeyW') || keyP('KeyA') || keyP('KeyS') || keyP('KeyD') || input.mpressed) S.para = Math.max(0, S.para - 3); }
  if (S.frost > 0 && !W.frostStorm) S.frost = Math.max(0, S.frost - 0.06);
  p.inv = Math.max(0, p.inv - 1); p.stun = Math.max(0, p.stun - 1); p.hurtFlash = Math.max(0, p.hurtFlash - 1);
  p.skillCd = Math.max(0, p.skillCd - 1); p.firing = Math.max(0, p.firing - 1);
  if (p.comboT > 0) p.comboT--; else p.combo = 0;

  // aim
  if (!(p.state === 'atk' && p.atk && p.atkT > (p.atk.lockAt || 4))) { const [mx, my] = S2W(input.mx, input.my); p.face = angTo(p.x, p.y, mx, my); }
  // input
  let ix = (key('KeyD') || key('ArrowRight') ? 1 : 0) - (key('KeyA') || key('ArrowLeft') ? 1 : 0);
  let iy = (key('KeyS') || key('ArrowDown') ? 1 : 0) - (key('KeyW') || key('ArrowUp') ? 1 : 0);
  const il = Math.hypot(ix, iy); if (il > 0) { ix /= il; iy /= il; }
  if (S.reverse > 0) { ix = -ix; iy = -iy; }
  const locked = p.stun > 0 || S.para > 0;

  // dash
  const dashKey = keyP('Space') || keyP('ShiftLeft') || keyP('ShiftRight') || input.rpressed;
  const canDashState = p.state === 'free' || p.state === 'charge' || (p.state === 'atk' && p.atk && p.atkT >= (p.atk.cancel || 999));
  if (dashKey && !locked && p.dashT < 0 && p.drinkT <= 0 && canDashState) {
    if (p.stam >= st.dashCost) {
      p.stam -= st.dashCost; p.dashT = 0; p.dashDir = il > 0 ? Math.atan2(iy, ix) : p.face;
      p.state = 'free'; p.atk = null; p.charge = 0;
    } else floatText(p.x, p.y, 'Hết thể lực', '#ffd34a', 13, 2.2);
  }
  p.iframe = false;
  let mvx = 0, mvy = 0;
  if (p.dashT >= 0) {
    p.dashT++;
    p.iframe = p.dashT >= 2 && p.dashT <= 13;
    const sp = 4 / (18 / 60);
    mvx = Math.cos(p.dashDir) * sp; mvy = Math.sin(p.dashDir) * sp;
    if (p.dashT % 3 === 0) W.fx.push({ k: 'ghost', x: p.x, y: p.y, t: 0, life: 12 });
    if (p.dashT >= 18) p.dashT = -1;
    p.vx = mvx; p.vy = mvy;
  } else {
    let sp = 5.5 * p.slow;
    if (p.state === 'charge') sp *= 0.45;
    else if (p.state === 'atk') sp *= p.atk && p.atk.moveMul != null ? p.atk.moveMul : 0.25;
    if (p.firing) sp *= 0.8;
    if (p.drinkT > 0) sp *= 0.4;
    if (locked) sp = 0;
    const tvx = ix * sp, tvy = iy * sp;
    if (p.ice) { p.vx = lerp(p.vx, tvx, 0.035); p.vy = lerp(p.vy, tvy, 0.035); }
    else { p.vx = tvx; p.vy = tvy; }
  }
  if (p.kb) { p.vx = p.kb.x; p.vy = p.kb.y; p.kb.t--; if (p.kb.t <= 0) p.kb = null; }
  p.x += (p.vx + p.push.x) / 60; p.y += (p.vy + p.push.y) / 60;

  // stamina
  const regenBlock = p.dashT >= 0 || p.state === 'charge';
  if (!regenBlock) p.stam = Math.min(100, p.stam + (30 / 60) * st.stamRegen * (1 - 0.1 * Math.floor(S.frost / 25)));

  // potion
  if (keyP('KeyQ') && !locked && p.drinkT <= 0 && p.potions > 0 && p.state === 'free' && p.dashT < 0) { p.potions--; p.drinkT = 40; }
  if (p.drinkT > 0) { p.drinkT--; p.hp = Math.min(st.maxHp, p.hp + (st.maxHp * 0.4) / 40); if (p.drinkT === 0) floatText(p.x, p.y, '+HP', '#7dff8a', 15, 2); }

  if (!locked && p.drinkT <= 0 && p.dashT < 0) weaponUpdate(p);
  else if (p.state === 'charge' && (locked || p.drinkT > 0)) { p.state = 'free'; p.charge = 0; }
  if (p.state === 'atk') atkStep(p);

  collideCircle(p, true);
}

// ---------------- vũ khí ----------------
function weaponUpdate(p) {
  const st = p.st, w = st.weapon, slow = playerAtkSlow(p);
  const cr = (lvl) => ({ face: p.face });
  if ((w === 'gs' || w === 'hm') && keyP('KeyE') && p.state === 'free') {
    if (p.energy >= 50) {
      p.energy -= 50;
      if (w === 'gs') startAtk(p, { total: Math.round(54 * slow), cancel: Math.round(48 * slow), lockAt: 4, moveMul: 0, big: true, fx: 'gsE', lvl: 3, hits: [{ at: Math.round(24 * slow), mv: 4.0, shape: () => rect(p.x, p.y, p.face, 6.5, 1.9) }] });
      else startAtk(p, { total: Math.round(56 * slow), cancel: Math.round(50 * slow), lockAt: 4, moveMul: 0.2, big: true, fx: 'hmE', lvl: 3, hits: [{ at: Math.round(26 * slow), mv: 3.5, shape: () => circ(p.x + Math.cos(p.face) * 1.2, p.y + Math.sin(p.face) * 1.2, 3.5) }] });
    } else floatText(p.x, p.y, 'Thiếu năng lượng', '#7fd8ff', 13, 2.4);
  }
  if (w === 'gs' || w === 'hm') {
    if (p.state === 'free' && input.mpressed) { p.state = 'charge'; p.charge = 0; }
    else if (p.state === 'charge') {
      if (input.mdown) { p.charge += st.chargeMul; if ([30, 60, 90].some((v) => p.charge >= v && p.charge - st.chargeMul < v)) { ringFx(p.x, p.y, 0.9, '#ffe08a', 14, 3); } }
      else {
        const c = p.charge;
        const lvl = c < 12 ? 0 : c >= 90 ? 3 : c >= 60 ? 2 : c >= 30 ? 1 : 0;
        const isTap = c < 12;
        if (w === 'gs') {
          const mv = [1.0, 1.6, 2.4, 3.4][lvl];
          const su = Math.round((isTap ? 10 : 8) * slow);
          startAtk(p, { total: Math.round((isTap ? 30 : 36) * slow), cancel: Math.round(22 * slow), lockAt: su, hits: [{ at: su, mv, shape: () => cone(p.x, p.y, p.face, 110 * DEG, 2.6 + lvl * 0.15) }], big: lvl >= 2, fx: 'gs', lvl });
        } else {
          const mv = [1.1, 1.5, 2.2, 3.0][lvl];
          const su = Math.round((isTap ? 12 : 9) * slow);
          const shapeFn = lvl === 3 ? () => circ(p.x + Math.cos(p.face) * 1.0, p.y + Math.sin(p.face) * 1.0, 2.5) : () => cone(p.x, p.y, p.face, 100 * DEG, 2.4);
          startAtk(p, { total: Math.round((isTap ? 32 : 38) * slow), cancel: Math.round(24 * slow), lockAt: su, hits: [{ at: su, mv, shape: shapeFn }], big: lvl >= 2, fx: 'hm', lvl });
        }
        p.charge = 0;
      }
    }
  } else if (w === 'db') {
    const want = input.mpressed || (input.mdown && p.state === 'free');
    if (want && (p.state === 'free' || (p.state === 'atk' && p.atk && p.atk.combo && p.atkT >= 8))) {
      const su = Math.round(5 * slow);
      startAtk(p, { total: Math.round(12 * slow), cancel: Math.round(6 * slow), lockAt: su, combo: true, moveMul: 0.5, fx: 'db', side: p.combo % 2 ? 1 : -1, hits: [{ at: su, mv: 0.45, shape: () => cone(p.x, p.y, p.face, 90 * DEG, 2.1) }] });
      p.combo = (p.combo + 1) % 4; p.comboT = 30;
    }
    if (keyP('KeyE') && (p.state === 'free' || p.state === 'atk') && p.energy < 40) floatText(p.x, p.y, 'Thiếu năng lượng', '#7fd8ff', 13, 2.4);
    if (keyP('KeyE') && (p.state === 'free' || p.state === 'atk') && p.energy >= 40) {
      p.energy -= 40;
      const hits = [4, 10, 16, 22, 28, 34].map((at) => ({ at: Math.round(at * slow), mv: 0.35, shape: () => circ(p.x, p.y, 2.2) }));
      startAtk(p, { total: Math.round(40 * slow), cancel: Math.round(36 * slow), lockAt: 0, moveMul: 0.6, hits, spin: true, fx: 'dbE' });
    }
  } else if (w === 'bw') {
    if (input.mdown && p.state === 'free') {
      p.fireT--;
      if (p.fireT <= 0) {
        p.fireT = Math.round(10 * slow); p.firing = 12;
        firePlayerProj(p, 0.5, false);
      }
    } else p.fireT = Math.min(p.fireT, 0);
    if (keyP('KeyE') && p.state === 'free' && (p.skillCd > 0 || p.energy < 35)) floatText(p.x, p.y, p.skillCd > 0 ? 'Đang hồi chiêu' : 'Thiếu năng lượng', '#7fd8ff', 13, 2.4);
    if (keyP('KeyE') && p.skillCd <= 0 && p.energy >= 35 && (p.state === 'free')) {
      p.skillCd = 120; p.energy -= 35;
      startAtk(p, { total: 24, cancel: 18, lockAt: 0, moveMul: 0, hits: [], onAt: { 12: () => firePlayerProj(p, 2.0, true) } });
    }
  }
}
function startAtk(p, a) { p.state = 'atk'; p.atk = a; p.atkT = 0; }
function atkStep(p) {
  const a = p.atk; if (!a) { p.state = 'free'; return; }
  p.atkT++;
  for (const h of a.hits) if (h.at === p.atkT) { const s = h.shape(); playerStrike(s, h.mv, p.st.type, { big: a.big }); if (typeof onWeaponStrike === 'function') onWeaponStrike(p, a, s); else slashFx(s, a.big ? '#ffe7a0' : '#ffffff'); }
  if (a.onAt && a.onAt[p.atkT]) a.onAt[p.atkT]();
  if (p.atkT >= a.total) { p.state = 'free'; p.atk = null; }
}
function firePlayerProj(p, mv, pierce) {
  const sp = 22 * (W.map.idx === 4 ? 0.85 : 1);
  const a = p.face + (pierce ? 0 : rand(-0.035, 0.035));
  if (typeof onFireFx === 'function') onFireFx(p, a, pierce);
  W.pprojs.push({ x: p.x + Math.cos(a) * 0.5, y: p.y + Math.sin(a) * 0.5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: pierce ? 0.35 : 0.22, mv, pierce, life: Math.round((16 / sp) * 60), hitBoss: false, hitMobs: new Set(), hitObs: new Set() });
}
function updatePProjs() {
  for (const pr of W.pprojs) {
    pr.x += pr.vx / 60; pr.y += pr.vy / 60; pr.life--;
    for (const o of W.obstacles) {
      if (o.dead || !(o.blocksProj || o.onHit) || pr.hitObs.has(o)) continue;
      if (dist(o.x, o.y, pr.x, pr.y) < o.r + pr.r) {
        pr.hitObs.add(o); damageObstacle(o, P.st.atk * pr.mv, P.st.type);
        if (!pr.pierce && o.blocksProj) { pr.life = 0; break; }
      }
    }
    if (pr.life <= 0) continue;
    for (const m of W.mobs) {
      if (m.hp <= 0 || pr.hitMobs.has(m)) continue;
      if (dist(m.x, m.y, pr.x, pr.y) < m.r + pr.r) { pr.hitMobs.add(m); damageMob(m, pr.mv, 2); if (!pr.pierce) { pr.life = 0; break; } }
    }
    if (pr.life <= 0) continue;
    const b = W.boss;
    if (b && !pr.hitBoss && bossTargetable(b, 2)) {
      const part = bestPartAt(b, circ(pr.x, pr.y, pr.r), 2, pr.z);
      if (part) { pr.hitBoss = true; damageBoss(b, part, pr.mv, 2); if (!pr.pierce) pr.life = 0; }
    }
    if (Math.abs(pr.x) > W.aw / 2 + 2 || Math.abs(pr.y) > W.ah / 2 + 2) pr.life = 0;
  }
  W.pprojs = W.pprojs.filter((p) => p.life > 0);
}

// đòn đánh cận chiến của người chơi
function playerStrike(shape, mv, type, opt = {}) {
  let any = false;
  const b = W.boss;
  if (b && bossTargetable(b, type)) {
    const part = bestPartAt(b, shape, type);
    if (part) { damageBoss(b, part, mv, type, opt); any = true; }
  }
  for (const m of W.mobs) if (m.hp > 0 && shapeHit(shape, m.x, m.y, m.r)) { damageMob(m, mv, type); any = true; }
  for (const o of W.obstacles) if (!o.dead && (o.hp > 0 || o.onHit) && shapeHit(shape, o.x, o.y, o.r)) { damageObstacle(o, P.st.atk * mv, type); any = true; }
  if (any) hitStop = Math.max(hitStop, opt.big ? 6 : 3);
  return any;
}
function onPlayerLanded() {
  const p = P; p.energy = Math.min(100, (p.energy || 0) + 5);
  if (p.st.leech) { p.hitCount++; if (p.hitCount % 6 === 0) { p.hp = Math.min(p.st.maxHp, p.hp + p.st.maxHp * 0.01); } }
}
function consumePerfect() { if (P.perfectBuff) { P.perfectBuff = false; return 1.5; } return 1; }

// ---------------- quái thường ----------------
function makeMob(mapIdx, kindIdx, elite, x, y, depth) {
  const M = MAPS[mapIdx], def = M.mobs[kindIdx];
  const scale = (M.dps / 25) * (depth ? 1.3 : 1) * (elite ? 2.5 : 1);
  const base = def.type === 'melee' ? 50 : 35;
  return {
    x, y, r: (def.type === 'melee' ? 0.55 : 0.5) * (elite ? 1.3 : 1), hp: base * scale, maxHp: base * scale, def, type: def.type, elite,
    st: 'move', tt: 0, cd: randi(60, 140), face: 0, t: randi(0, 100), flash: 0, kb: null, combo: 0,
    dmg: (def.type === 'melee' ? 10 : 9) * (elite ? 1.3 : 1), spd: (def.type === 'melee' ? 3.2 : 2.6) * (elite ? 1.1 : 1),
  };
}
function damageMob(m, mv, type) {
  const st = P.st;
  const crit = Math.random() < st.crit;
  let d = st.atk * mv * (crit ? 1.25 : 1) * consumePerfect() * DEBUG.dmgMul;
  if (st.elem) d += st.elemVal * mv * DEBUG.dmgMul;
  m.hp -= d; m.flash = 6;
  const a = angTo(P.x, P.y, m.x, m.y); m.kb = { x: Math.cos(a) * 6, y: Math.sin(a) * 6, t: 5 };
  floatText(m.x, m.y, Math.round(d) + (crit ? '!' : ''), crit ? '#ffd34a' : '#fff', 14, 1.2);
  if (typeof hitFx === 'function') hitFx(m.x, m.y, 0.6, { hz: 1, crit, type, dir: a, col: m.def.col });
  burst(m.x, m.y, m.def.col, 4, 3, 0.6, 16);
  onPlayerLanded();
  if (m.hp <= 0) mobDie(m);
}
function mobDie(m) {
  burst(m.x, m.y, m.def.col, 16, 6, 0.6, 30);
  if (!m.summon && Math.random() < (m.elite ? 1 : 0.2)) W.pickups.push({ x: m.x, y: m.y, mat: W.map.common, n: 1, t: 0 });
  if (m.onDie) m.onDie(m);
}
// tách quái khỏi nhau và khỏi người chơi theo bán kính hiển thị (không chồng hình)
function mobSeparate(m) {
  const vr = (q) => q.r * (q.elite ? 1.25 : 1) * 1.1;
  for (const o of W.mobs) if (o !== m && o.hp > 0) { const dd = dist(m.x, m.y, o.x, o.y), rr = vr(m) + vr(o); if (dd < rr) { const k = (rr - Math.max(dd, 0.001)) / 2, ux = dd > 0.001 ? (m.x - o.x) / dd : Math.cos(m.t + 1), uy = dd > 0.001 ? (m.y - o.y) / dd : Math.sin(m.t + 1); m.x += ux * k; m.y += uy * k; o.x -= ux * k * 0.5; o.y -= uy * k * 0.5; } }
  if (!P.dead) { const dd = dist(m.x, m.y, P.x, P.y), rr = vr(m) + (P.r || 0.5) * 0.95; if (dd < rr && dd > 0.001 && !(m.def && m.def.fly)) { const k = rr - dd; m.x += ((m.x - P.x) / dd) * k; m.y += ((m.y - P.y) / dd) * k; } }
}
function updateMob(m) {
  const p = P; m.t++; m.flash = Math.max(0, m.flash - 1);
  const d = dist(m.x, m.y, p.x, p.y), a = angTo(m.x, m.y, p.x, p.y);
  let vx = 0, vy = 0;
  if (m.kb) { vx = m.kb.x; vy = m.kb.y; m.kb.t--; if (m.kb.t <= 0) m.kb = null; }
  else if (m.type === 'melee') {
    switch (m.st) {
      case 'move': m.face = a; vx = Math.cos(a) * m.spd; vy = Math.sin(a) * m.spd; if (d < 1.8) { m.st = 'wind'; m.tt = m.combo ? 14 : 22; } break;
      case 'wind': m.tt--; m.face = lerp(m.face, a, 0.08); if (m.tt <= 0) {
        m.st = 'hit'; m.tt = 10;
        W.hitboxes.push({ shape: cone(m.x, m.y, m.face, 90 * DEG, 1.9), pct: m.dmg, life: 6, owner: m, tier: 1, knock: 0.8, fx: m.x, fy: m.y, status: m.def.status });
        m.kb = { x: Math.cos(m.face) * 7, y: Math.sin(m.face) * 7, t: 6 };
      } break;
      case 'hit': m.tt--; if (m.tt <= 0) { m.combo++; if (m.elite && m.combo < 3) { m.st = 'wind'; m.tt = 14; } else { m.st = 'rec'; m.tt = 30; m.combo = 0; } } break;
      case 'rec': m.tt--; if (m.tt <= 0) m.st = 'move'; break;
    }
  } else {
    m.cd--;
    if (m.st === 'wind') {
      m.tt--; m.face = a;
      if (m.tt <= 0) {
        m.st = 'move'; m.cd = randi(110, 150);
        const n = m.elite ? 3 : 1;
        for (let i = 0; i < n; i++) {
          const aa = a + (i - (n - 1) / 2) * 15 * DEG;
          W.projs.push({ x: m.x, y: m.y, vx: Math.cos(aa) * 9, vy: Math.sin(aa) * 9, r: 0.3, pct: m.dmg, life: 120, col: m.def.projCol || '#fff', status: m.def.status, owner: m });
        }
      }
    } else {
      const want = d < 6 ? -1 : d > 9 ? 1 : 0;
      const sa = a + Math.PI / 2 * (m.t % 240 < 120 ? 1 : -1);
      vx = Math.cos(a) * m.spd * want + (want === 0 ? Math.cos(sa) * m.spd * 0.5 : 0);
      vy = Math.sin(a) * m.spd * want + (want === 0 ? Math.sin(sa) * m.spd * 0.5 : 0);
      if (m.cd <= 0 && d < 14) { m.st = 'wind'; m.tt = 30; }
    }
  }
  const zs = zoneSlowAt(m.x, m.y);
  m.x += (vx * zs) / 60; m.y += (vy * zs) / 60;
  mobSeparate(m);
  collideCircle(m, false);
}

// ---------------- hitbox, đạn, decal, vùng ----------------
function updateHitboxes() {
  const p = P;
  for (const h of W.hitboxes) {
    h.life--;
    const s = typeof h.shape === 'function' ? h.shape() : h.shape; h.cur = s;
    if (p.dead || (h.done && !h.tick)) continue;
    if (!shapeHit(s, p.x, p.y, p.r)) continue;
    if (p.iframe) { perfectDodge(h); continue; }
    if (h.tick) {
      if (W.time - (h.last || -999) >= h.tick && (h.hits || 0) < (h.max || 99)) { h.hits = (h.hits || 0) + 1; h.last = W.time; applyHitToPlayer(h.pct, { ...h, tick: true }); if (h.onHit) h.onHit(h); }
    } else if (p.inv <= 0) { h.done = true; applyHitToPlayer(h.pct, h); if (h.onHit) h.onHit(h); }
  }
  W.hitboxes = W.hitboxes.filter((h) => h.life > 0);
}
function perfectDodge(src) {
  if (!P.st.perfect || src.pdDone) return;
  src.pdDone = true; P.perfectBuff = true; P.energy = Math.min(100, (P.energy || 0) + 20);
  floatText(P.x, P.y, 'Né hoàn hảo!', '#9fffe0', 16, 2.4); ringFx(P.x, P.y, 1.2, '#9fffe0', 18, 3);
}
function updateProjs() {
  const p = P;
  for (const pr of W.projs) {
    if (pr.update) pr.update(pr);
    else {
      if (pr.homing) { const a = angTo(pr.x, pr.y, p.x, p.y), cur = Math.atan2(pr.vy, pr.vx); const na = cur + clamp(angDiff(cur, a), -pr.homing, pr.homing); const sp = Math.hypot(pr.vx, pr.vy); pr.vx = Math.cos(na) * sp; pr.vy = Math.sin(na) * sp; }
      pr.x += pr.vx / 60; pr.y += pr.vy / 60;
    }
    pr.life--;
    if (!pr.noHit && !p.dead && dist(pr.x, pr.y, p.x, p.y) < pr.r + p.r) {
      if (p.iframe) perfectDodge(pr);
      else if (p.inv <= 0) { applyHitToPlayer(pr.pct, pr); pr.life = 0; }
    }
    if (pr.life > 0 && !pr.ghost) for (const o of W.obstacles) if (!o.dead && o.blocksProj && dist(o.x, o.y, pr.x, pr.y) < o.r + pr.r) { pr.life = 0; break; }
    if (Math.abs(pr.x) > W.aw / 2 + 3 || Math.abs(pr.y) > W.ah / 2 + 3) pr.life = 0;
    if (pr.life <= 0 && pr.onEnd) pr.onEnd(pr);
  }
  W.projs = W.projs.filter((pr) => pr.life > 0);
}
function updateDecals() { for (const d of W.decals) d.t++; W.decals = W.decals.filter((d) => d.t <= d.dur + (d.hold || 0)); }

// vùng: slow / ice / pull / push / dmg / fire / heal...
function zoneSlowAt(x, y) { let s = 1; for (const z of W.zones) if (z.slow && shapeHit(z.shape, x, y, 0)) s *= 1 - z.slow; return s; }
function updateZones() {
  const p = P;
  p.slow = 1; p.ice = W.iceFloor || false; p.push.x = 0; p.push.y = 0;
  for (const z of W.zones) {
    z.t = (z.t || 0) + 1;
    if (z.update) z.update(z);
    if (z.life != null) z.life--;
    if (p.dead || !shapeHit(z.shape, p.x, p.y, 0)) continue;
    if (z.slow) p.slow *= 1 - z.slow;
    if (z.ice) p.ice = true;
    if (z.pull) { const a = angTo(p.x, p.y, z.cx, z.cy), d = dist(p.x, p.y, z.cx, z.cy); if (d > 0.3) { p.push.x += Math.cos(a) * z.pull; p.push.y += Math.sin(a) * z.pull; } }
    if (z.push) { p.push.x += z.push.x; p.push.y += z.push.y; }
    if (z.warm) p.status.frost = Math.max(0, p.status.frost - z.warm / 60);
    if (z.frostRate) addStatus('frost', 0, z.frostRate / 60);
    if (z.pct && (z.armed == null || z.armed)) {
      if (W.time - (z.last || -999) >= (z.tick || 30)) { z.last = W.time; applyHitToPlayer(z.pct, { status: z.status, tick: true, enraged: z.enraged }); if (z.onTick) z.onTick(z); }
    } else if (z.status && !z.pct) { if (W.time % 30 === 0) addStatus(z.status, z.dur); }
  }
  W.zones = W.zones.filter((z) => z.life == null || z.life > 0);
}

// ---------------- chướng ngại & môi trường ----------------
function addObstacle(o) { const ob = Object.assign({ hp: 0, maxHp: 0, solid: true, blocksProj: true, blocksBeam: false, dead: false, t: 0 }, o); if (ob.hp && !ob.maxHp) ob.maxHp = ob.hp; W.obstacles.push(ob); return ob; }
function damageObstacle(o, amt, type) {
  if (o.dead || o.invuln) return;
  if (o.onHit) o.onHit(o, type);
  if (!o.hp) return;
  o.hp -= amt; o.flash = 6;
  burst(o.x, o.y, o.col || '#aaa', 4, 3, 0.8, 14);
  if (o.hp <= 0) { o.dead = true; if (o.onBreak) o.onBreak(o); }
}
function updateObstacles() {
  for (const o of W.obstacles) { o.t++; if (o.flash) o.flash--; if (o.life != null) { o.life--; if (o.life <= 0) o.dead = true; } if (o.update) o.update(o); }
  W.obstacles = W.obstacles.filter((o) => !o.dead || o.keepDead);
}
// đẩy thực thể ra khỏi chướng ngại cứng, thân boss và mép sân
function collideCircle(e, isPlayer) {
  for (const o of W.obstacles) {
    if (o.dead || !o.solid) continue;
    const d = dist(e.x, e.y, o.x, o.y), rr = e.r + o.r;
    if (d < rr && d > 0.0001) { e.x = o.x + ((e.x - o.x) / d) * rr; e.y = o.y + ((e.y - o.y) / d) * rr; }
  }
  const b = W.boss;
  // thân boss là vật cản thật cho cả người chơi lẫn quái: thân/đầu/cổ/mai đều chiếm chỗ → không ai đứng lọt vào trong mô hình
  if (b && !b.dead && !b.offscreen && !b.hidden && !b.burrow && b.z < 1) {
    for (const pt of b.parts) {
      if (pt.gone || !partActive(b, pt)) continue;
      const core = pt.solid || /^(body|shell|belly|back)$/.test(pt.id), soft = pt.head || /^(neck|face|head|crest|jaw)$/.test(pt.id);
      if (!core && !soft) continue;
      const q = typeof vPos === 'function' ? vPos(b, pt) : partPos(b, pt); if (q.z - b.z > (pt.h || 1) + 2.5) continue;
      const d = dist(e.x, e.y, q.x, q.y), rr = e.r + pt.r * (core ? 0.95 : 0.9) * (isPlayer ? 1 : 1.05);
      if (d < rr && d > 0.0001) { e.x = q.x + ((e.x - q.x) / d) * rr; e.y = q.y + ((e.y - q.y) / d) * rr; }
    }
  }
  e.x = clamp(e.x, -W.aw / 2 + e.r, W.aw / 2 - e.r);
  e.y = clamp(e.y, -W.ah / 2 + e.r, W.ah / 2 - e.r);
}
function updatePickups() {
  for (const k of W.pickups) {
    k.t++;
    const d = dist(k.x, k.y, P.x, P.y);
    if (W.cleared && d < 30) { const a = angTo(k.x, k.y, P.x, P.y); k.x += Math.cos(a) * 0.25; k.y += Math.sin(a) * 0.25; }
    if (d < 1.2 && k.t > (k.delay || 0)) { k.got = true; W.runMats[k.mat] = (W.runMats[k.mat] || 0) + k.n; floatText(P.x, P.y, `+${k.n} ${k.mat}`, '#9fe3ff', 13, 2.4); }
  }
  W.pickups = W.pickups.filter((k) => !k.got);
}
