// =====================================================================
//  BOSS RUNTIME: bộ phận, hitzone, phá bộ phận, Flinch/Topple/KO,
//  pha, Cuồng nộ, Kiệt sức, máy trạng thái AI (GDD mục 2, 4)
// =====================================================================
const BOSSDEF = {};

function makeBoss(key, x, y) {
  const d = BOSSDEF[key];
  const b = {
    def: d, key, x, y, dir: d.startDir != null ? d.startDir : Math.PI / 2, z: 0, hp: d.hp, maxHp: d.hp, phase: 1,
    parts: d.parts.map((p) => Object.assign({ hz: [1, 1, 1], el: [1, 1, 1, 1], r: 1, h: 1, off: [0, 0] }, p, { bhp: p.brk ? p.brk * d.hp : 0, broken: false, gone: false, facc: 0, flash: 0 })),
    state: 'idle', stateT: 0, idleT: 90, gen: null, cur: null, cds: {}, last: [], bigCount: 0,
    flinchThr: d.hp * 0.08, ko: 0, koThr: 300, legFl: [], toppleImm: 0,
    enraged: false, enrageT: 0, nextEnrage: Infinity, wantRoar: false, exhaustT: 0, exhaustFirst: false,
    air: false, hidden: false, offscreen: false, burrow: false, neon: false, lean: 0, spin: 0, t1: 0, t: 0,
    airWingDmg: 0, dead: false, deadT: 0, forced: null, cancel: false, headBonusT: 0, mem: {},
  };
  if (d.chain) initTrail(b);
  if (d.init) d.init(b);
  return b;
}
const part = (b, id) => b.parts.find((p) => p.id === id);
function partPos(b, p) {
  if (b.def.chain) {
    const q = trailAt(b, (p.seg || 0) * b.def.chain.sp);
    return { x: q.x, y: q.y, z: b.z + p.h };
  }
  const c = Math.cos(b.dir), s = Math.sin(b.dir);
  let f = p.off[0], sd = p.off[1];
  if (p.lean) f += b.lean * p.lean;
  if (p.tail) sd += Math.sin(b.t * 0.06 + f * 0.4) * 0.25 * Math.abs(f) / 4;
  if (b.spin) { const a = b.spin; const nf = f * Math.cos(a) - sd * Math.sin(a), ns = f * Math.sin(a) + sd * Math.cos(a); f = nf; sd = ns; }
  let z = b.z + p.h;
  if (b.state === 'topple' || b.state === 'ko' || b.state === 'stun') z = b.z + p.h * 0.45;
  return { x: b.x + c * f - s * sd, y: b.y + s * f + c * sd, z };
}
function fwd(b, f, sd = 0) { const c = Math.cos(b.dir), s = Math.sin(b.dir); return { x: b.x + c * f - s * sd, y: b.y + s * f + c * sd }; }
// chuỗi đốt (rết, lươn)
function initTrail(b) { b.trail = []; const n = Math.ceil((b.def.chain.n * b.def.chain.sp) / 0.2) + 6; for (let i = 0; i < n; i++) b.trail.push({ x: b.x - Math.cos(b.dir) * i * 0.2, y: b.y - Math.sin(b.dir) * i * 0.2 }); }
function pushTrail(b) {
  const t = b.trail; let last = t[0];
  let d = dist(last.x, last.y, b.x, b.y);
  if (d > 6) { b.dir = angTo(last.x, last.y, b.x, b.y); initTrail(b); return; }
  while (d >= 0.2) { const a = angTo(last.x, last.y, b.x, b.y); last = { x: last.x + Math.cos(a) * 0.2, y: last.y + Math.sin(a) * 0.2 }; t.unshift(last); d -= 0.2; }
  const max = Math.ceil((b.def.chain.n * b.def.chain.sp) / 0.2) + 8; if (t.length > max) t.length = max;
}
function trailAt(b, d) { if (d <= 0) return { x: b.x, y: b.y }; const i = Math.min(b.trail.length - 1, Math.round(d / 0.2)); return b.trail[i]; }

// ---------- nhận sát thương ----------
function bossTargetable(b, type) { return b && !b.dead && !b.hidden && !b.offscreen && !b.burrow && !(b.air && type !== 2); }
function isDown(b) { return b.state === 'topple' || b.state === 'ko' || b.state === 'stun'; }
function hzEff(b, p, type) {
  let h = (p.broken && p.hzBroken ? p.hzBroken : p.hz)[type];
  if (isDown(b)) h += 0.2;
  if (b.exhaustT > 0 && p.head) h += 0.15;
  if (b.headBonusT > 0 && p.head) h += 0.2;
  if (p.glowBonus && b.finGlow) h += 0.3;
  if (p.flipOnly && b.flipped) h += 0;
  return h;
}
function partActive(b, p) { if (p.gone) return false; if (p.flipOnly && !b.flipped) return false; if (p.hideWhenFlip && b.flipped) return false; return true; }
function bestPartAt(b, shape, type) {
  let best = null, bh = -1;
  for (const p of b.parts) {
    if (!partActive(b, p)) continue;
    const q = partPos(b, p);
    if (shapeHit(shape, q.x, q.y, p.r)) { const h = hzEff(b, p, type); if (h > bh) { bh = h; best = p; } }
  }
  return best;
}
function damageBoss(b, p, mv, type, opt = {}) {
  const st = P.st;
  const hz = hzEff(b, p, type);
  const crit = Math.random() < st.crit;
  const pm = consumePerfect();
  const aff = heAff(st.elem, bossHe(b));
  const raw = st.atk * mv * hz * (crit ? (st.critMul || 1.25) : 1) * pm * DEBUG.dmgMul * (st.berserk && P.hp < st.maxHp * 0.4 ? 1.25 : 1) * aff;
  let el = 0;
  if (st.elem) el = st.elemVal * mv * pm * DEBUG.dmgMul * (st.elemMul || 1) * (aff > 1 ? 1.6 : aff < 1 ? 0.4 : 1);
  if (aff !== 1 && W.time - (b.mem._affT || -99) > 50) { b.mem._affT = W.time; const q0 = partPos(b, p); floatText(q0.x, q0.y, aff > 1 ? 'KHẮC HỆ!' : 'Bị kháng', aff > 1 ? EL_COL[st.elem] : '#9aa4ad', aff > 1 ? 16 : 12, q0.z + 1.6); }
  const tot = raw + el;
  b.hp -= tot; p.flash = 6;
  const q = partPos(b, p);
  const col = hz >= 1.35 ? '#ffd34a' : hz <= 0.55 ? '#9aa4ad' : '#ffffff';
  floatText(q.x, q.y, Math.round(tot) + (crit ? '!' : ''), col, crit ? 19 : hz >= 1.35 ? 17 : 14, q.z + 0.6);
  if (st.elem && el > 0) burst(q.x, q.y, EL_COL[st.elem], 3, 3, q.z, 14);
  burst(q.x, q.y, hz <= 0.4 ? '#ffe7a0' : b.def.blood || '#d8f0a0', hz <= 0.4 ? 6 : 4, 4, q.z, 16);
  if (typeof hitFx === 'function') hitFx(q.x, q.y, q.z, { hz, crit, type, dir: angTo(P.x, P.y, q.x, q.y), col: b.def.blood || '#d8f0a0', boss: true });
  if (hz <= 0.4 && type !== 2) { floatText(q.x, q.y, 'Bật!', '#ccc', 12, q.z + 1.2); }
  if (p.brk && !p.broken) {
    let pd = tot * st.partMul; if (p.sever && type !== 0) pd *= 0.3;
    p.bhp -= pd;
    if (p.bhp <= 0) breakPart(b, p);
  }
  if (b.air && p.wing) { b.airWingDmg += tot; if (b.airWingDmg >= b.maxHp * 0.06) { floatText(b.x, b.y, 'RƠI XUỐNG!', '#ffd34a', 22, 4); topple(b, true); } }
  if (!b.dead && !isDown(b) && b.state !== 'roar' && b.state !== 'flinch') {
    p.facc += tot * st.flinchMul;
    if (p.facc >= b.flinchThr) { p.facc = 0; b.flinchThr *= 1.25; doFlinch(b, p); }
  }
  if (type === 1 && p.head && !isDown(b)) {
    b.ko += mv * 40 * st.flinchMul;
    if (b.ko >= b.koThr) { b.ko = 0; b.koThr *= 1.5; floatText(b.x, b.y, 'KO!', '#ffd34a', 24, 4); interrupt(b, 'ko', 240); }
  }
  if (b.state === 'attack' && b.cur && b.cur.fragile && b.mem.fragileOn) { b.mem.fragileOn = false; floatText(b.x, b.y, 'Hủy đòn!', '#ffd34a', 18, 3); interrupt(b, 'flinch', 45); }
  onPlayerLanded();
  if (b.hp <= 0) bossDie(b); else checkPhase(b);
}
function breakPart(b, p) {
  p.broken = true; W.broken.push(p.mat ? p : null);
  const q = partPos(b, p);
  floatText(q.x, q.y, (p.sever ? 'CẮT ĐỨT ' : 'PHÁ ') + p.name.toUpperCase() + '!', '#ffb347', 20, q.z + 2);
  burst(q.x, q.y, '#ffd34a', 26, 8, q.z, 40); ringFx(q.x, q.y, 2.5, '#ffd34a', 28, 5); shake(10);
  if (p.sever) {
    p.gone = true; (p.severAlso || []).forEach((id) => { const o = part(b, id); if (o) o.gone = true; });
    W.pickups.push({ x: q.x, y: q.y, mat: p.mat, n: 1, t: 0, delay: 120, sever: true });
  }
  if (b.def.onBreak) b.def.onBreak(b, p);
  topple(b, true);
}
function doFlinch(b, p) {
  if (p.leg) {
    b.legFl.push(W.time); b.legFl = b.legFl.filter((t) => W.time - t < 600);
    if (b.legFl.length >= 3) { b.legFl = []; topple(b); return; }
  }
  if (b.state === 'attack' && b.cur && b.cur.armor) return; // đòn có giáp siêu cứng (T3)
  interrupt(b, 'flinch', 45);
}
function topple(b, force) {
  if (b.dead) return;
  if (!force && b.toppleImm > 0) { interrupt(b, 'flinch', 45); return; }
  floatText(b.x, b.y, 'NGÃ!', '#ffd34a', 22, 4);
  interrupt(b, 'topple', 180); b.toppleImm = 420;
}
function stunBoss(b, frames, label) { floatText(b.x, b.y, label || 'CHOÁNG!', '#ffd34a', 22, 4); interrupt(b, 'stun', frames); b.toppleImm = frames + 240; }
function resetMove(b) {
  b.gen = null; b.cur = null; b.cancel = false;
  W.decals = W.decals.filter((d) => d.owner !== b);
  W.hitboxes = W.hitboxes.filter((h) => h.owner !== b);
  W.timers = W.timers.filter((t) => t.owner !== b);
  if (b.def.en === 'Thalassor') W.decoy = null;
  b.mem.fly = null; b.lean = 0; b.spin = 0; b.t1 = 0; b.finGlow = false; b.mouthGlow = false; b.coil = false;
  if (b.def.onReset) b.def.onReset(b);
}
function interrupt(b, state, frames) {
  resetMove(b);
  if (b.air || b.z > 0) { b.air = false; b.z = 0; }
  if (b.offscreen) { b.offscreen = false; if (b.mem.shadow) { b.x = b.mem.shadow.x; b.y = b.mem.shadow.y; } }
  b.hidden = false; b.burrow = false; b.flipped = false; b.neon = false;
  if (b.def.chain) initTrail(b);
  b.state = state; b.stateT = frames; b.airWingDmg = 0;
}
function checkPhase(b) {
  const r = b.hp / b.maxHp;
  if (b.def.apex) {
    if (b.phase === 1 && r <= 0.6) { b.phase = 2; b.wantRoar = true; }
    if (b.phase === 2 && r <= 0.25) { b.phase = 3; floatText(b.x, b.y, 'PHA 3', '#ff6b6b', 22, 5); if (b.enraged) b.enrageT = Infinity; else b.wantRoar = true; }
  } else if (b.phase === 1 && r <= 0.5) { b.phase = 2; floatText(b.x, b.y, 'PHA 2', '#ff9a2e', 22, 4); ringFx(b.x, b.y, 4, '#ff9a2e', 30, 5); }
}
function startRoar(b) {
  resetMove(b); b.state = 'roar'; b.stateT = 90;
  floatText(b.x, b.y, 'CUỒNG NỘ!', '#ff4a3a', 26, 5); shake(12);
  const d = dist(b.x, b.y, P.x, P.y);
  if (d < 6 + b.def.bodyR) { const a = angTo(b.x, b.y, P.x, P.y); P.kb = { x: Math.cos(a) * 15, y: Math.sin(a) * 15, t: 12 }; P.stun = Math.max(P.stun, 30); }
}
function endEnrage(b) {
  b.enraged = false; b.nextEnrage = W.time + 5400;
  b.exhaustT = 360; b.exhaustFirst = true;
  floatText(b.x, b.y, 'Kiệt sức...', '#9fd0ff', 20, 4);
}
function bossDie(b) {
  resetMove(b); b.dead = true; b.state = 'dead'; b.hp = 0; b.deadT = 0; b.air = false; b.z = 0; b.hidden = false; b.offscreen = false; b.burrow = false;
  floatText(b.x, b.y, 'ĐÃ HẠ ' + b.def.name.toUpperCase(), '#ffd34a', 26, 5); shake(16);
  burst(b.x, b.y, '#ffd34a', 40, 10, 2, 60);
  W.projs = []; W.hitboxes = []; W.decals = []; W.timers = W.timers.filter((t) => t.owner === null && false);
  W.sandstorm = 0; W.decoy = null; W.zones = W.zones.filter((z) => !z.whirl && !z.pull && !z.pct || z.kind === 'lava');
}

// ---------- AI ----------
function turnTo(b, x, y, rate) { b.dir = angNorm(b.dir + clamp(angDiff(b.dir, angTo(b.x, b.y, x, y)), -rate, rate)); }
function moveBoss(b, a, d) {
  b.x += Math.cos(a) * d; b.y += Math.sin(a) * d;
  const m = b.def.bodyR || 2, hw = W.aw / 2 - m, hh = W.ah / 2 - m;
  let hitWall = false;
  if (b.x < -hw) { b.x = -hw; hitWall = true; } if (b.x > hw) { b.x = hw; hitWall = true; }
  if (b.y < -hh) { b.y = -hh; hitWall = true; } if (b.y > hh) { b.y = hh; hitWall = true; }
  return hitWall;
}
function bossSpeedMul(b) { return (b.enraged ? 1.2 : 1) * (b.exhaustT > 0 ? 0.7 : 1); }
function idleMove(b) {
  const d = b.def, p = P;
  const dd = dist(b.x, b.y, p.x, p.y);
  const rate = (d.turn || 0.05) * bossSpeedMul(b);
  if (d.chain) {
    let tx = p.x, ty = p.y;
    if (dd < (d.pref || 4)) { const a = angTo(p.x, p.y, b.x, b.y) + 1.2; tx = p.x + Math.cos(a) * 8; ty = p.y + Math.sin(a) * 8; }
    turnTo(b, tx, ty, rate);
    moveBoss(b, b.dir, (d.speed * bossSpeedMul(b)) / 60);
    const m = (d.bodyR || 2) + 1;
    if (Math.abs(b.x) > W.aw / 2 - m - 0.5 || Math.abs(b.y) > W.ah / 2 - m - 0.5) turnTo(b, 0, 0, rate * 2);
    return;
  }
  turnTo(b, p.x, p.y, rate);
  const facing = Math.abs(angDiff(b.dir, angTo(b.x, b.y, p.x, p.y))) < 0.9;
  if (dd > (d.pref || 6) && facing) moveBoss(b, b.dir, (d.speed * bossSpeedMul(b)) / 60);
  for (const o of W.obstacles) { if (o.dead || !o.solid || o.bossPass) continue; const r = (d.bodyR || 2) + o.r, od = dist(b.x, b.y, o.x, o.y); if (od < r && od > 0.01) { b.x = o.x + ((b.x - o.x) / od) * r; b.y = o.y + ((b.y - o.y) / od) * r; } }
}
function chooseAttack(b) {
  const d = b.def, p = P;
  if (b.forced) { const m = d.moves.find((x) => x.id === b.forced); b.forced = null; if (m) { startMove(b, m); return; } }
  const dd = dist(b.x, b.y, p.x, p.y);
  const ang = Math.abs(angDiff(b.dir, angTo(b.x, b.y, p.x, p.y)));
  const ph = b.phase;
  const cand = d.moves.filter((m) => {
    if (m.sig) return false;
    if ((m.phase || 1) > ph) return false;
    if (dd < m.range[0] || dd > m.range[1]) return false;
    if (m.arc === 'front' && ang > 65 * DEG) return false;
    if (m.arc === 'back' && ang < 105 * DEG) return false;
    if ((b.cds[m.id] || 0) > W.time) return false;
    if (m.when && !m.when(b)) return false;
    if (b.last[0] === m.id && b.last[1] === m.id) return false;
    return true;
  });
  if (!cand.length) { b.idleT = 12; return; }
  let tot = 0; const ws = cand.map((m) => { const w = m.w * (m.wf ? m.wf(b, dd, ang) : 1); tot += w; return w; });
  let r = Math.random() * tot, i = 0; while (r > ws[i] && i < ws.length - 1) { r -= ws[i]; i++; }
  startMove(b, cand[i]);
}
function startMove(b, m) {
  b.state = 'attack'; b.cur = m; b.gen = m.fn(b); b.cds[m.id] = W.time + (m.cd || 0);
  b.last.unshift(m.id); b.last.length = Math.min(b.last.length, 3);
}
function updateBoss(b) {
  b.t++;
  for (const p of b.parts) if (p.flash) p.flash--;
  if (b.toppleImm > 0) b.toppleImm--;
  if (b.headBonusT > 0) b.headBonusT--;
  if (b.dead) { b.deadT++; return; }
  const d = b.def;
  if (d.apex) {
    if (b.enraged && b.enrageT !== Infinity) { b.enrageT--; if (b.enrageT <= 0 && b.state !== 'attack') endEnrage(b); }
    if (b.exhaustT > 0) b.exhaustT--;
    if (b.phase === 2 && !b.enraged && !b.wantRoar && b.exhaustT <= 0 && W.time >= b.nextEnrage) b.wantRoar = true;
  }
  if (d.update) d.update(b);
  switch (b.state) {
    case 'flinch': case 'topple': case 'ko': case 'stun': case 'stumble':
      b.stateT--; if (b.stateT <= 0) { b.state = 'idle'; b.idleT = 20; } break;
    case 'roar':
      b.stateT--; b.lean = Math.sin(b.stateT * 0.5) * 0.2;
      if (b.stateT % 18 === 0) ringFx(b.x, b.y, 6 + d.bodyR, '#ff4a3a', 20, 4);
      if (b.stateT <= 0) { b.lean = 0; b.enraged = true; b.enrageT = b.phase >= 3 ? Infinity : 2400; b.forced = d.moves.find((m) => m.sig).id; b.state = 'idle'; b.idleT = 10; }
      break;
    case 'attack': {
      const r = b.gen.next();
      if (b.cancel) { b.cancel = false; floatText(b.x, b.y, 'Trượt chân!', '#9fd0ff', 18, 4); interrupt(b, 'stumble', 60); }
      else if (r.done) { b.gen = null; b.cur = null; b.state = 'idle'; b.bigCount++; b.idleT = b.bigCount % 3 === 0 ? randi(30, 60) : randi(8, 22); b.lean = 0; }
      break;
    }
    case 'idle':
      if (b.wantRoar) { b.wantRoar = false; startRoar(b); break; }
      idleMove(b); b.idleT--; if (b.idleT <= 0) chooseAttack(b);
      break;
  }
  if (d.chain && !b.offscreen) pushTrail(b);
}

// ---------- công cụ viết đòn (generator) ----------
function* wait(n) { for (let i = 0; i < n; i++) yield; }
function* rec(b, n) { yield* wait(Math.round((n / (b.enraged ? 1.2 : 1)) * (b.exhaustT > 0 ? 1.25 : 1))); }
function teleF(b, f, tier) { if (!b || !b.enraged) return f; const mn = tier === 1 ? 18 : tier === 2 ? 28 : 54; return Math.max(Math.min(f, mn), Math.round(f * 0.85)); }
function decal(b, shape, f, tier, extra = {}) { const d = Object.assign({ shape, t: 0, dur: f, tier, owner: b }, extra); W.decals.push(d); return d; }
function* tele(b, shape, f, tier, extra) { f = teleF(b, f, tier); decal(b, shape, f, tier, extra); yield* wait(f); }
function* windT1(b, f, track = 0.06) {
  f = teleF(b, f, 1);
  for (let i = 0; i < f; i++) { if (track) turnTo(b, P.x, P.y, track); b.lean = (-0.8 * i) / f; b.t1 = 1; yield; }
  b.lean = 0.6; b.t1 = 0;
}
function hit(b, shape, pct, life, o = {}) {
  if (b.exhaustFirst) { b.exhaustFirst = false; b.cancel = true; return null; }
  const h = Object.assign({ shape, pct, life, owner: b, enraged: b.enraged, fx: b.x, fy: b.y, tier: 2, knock: pct >= 15 ? 2.2 : 1.0 }, o);
  W.hitboxes.push(h); return h;
}
function* strike(b, shape, pct, active, o = {}) { hit(b, shape, pct, active, o); yield* wait(active); b.lean = 0; }
function rndNear(x, y, r) { const a = rand(0, TAU), d = Math.sqrt(Math.random()) * r; return { x: clamp(x + Math.cos(a) * d, -W.aw / 2 + 1, W.aw / 2 - 1), y: clamp(y + Math.sin(a) * d, -W.ah / 2 + 1, W.ah / 2 - 1) }; }
function fireZone(x, y, r, life, pct = 4, owner) { W.zones.push({ shape: circ(x, y, r), life, pct, tick: 30, status: 'burn', fire: true, col: '#ff6a1a', owner }); }
// dịch boss theo hướng trong n frame, kèm hitbox quanh thân
function* charge(b, a, distM, frames, pct, r, o = {}) {
  const step = distM / frames; let hitWall = false;
  const h = hit(b, () => circ(b.x + Math.cos(a) * (o.front || 1.5), b.y + Math.sin(a) * (o.front || 1.5), r), pct, frames, Object.assign({ knockDir: null }, o));
  for (let i = 0; i < frames; i++) {
    hitWall = moveBoss(b, a, step) || hitWall;
    if (o.onStep) { const r2 = o.onStep(i); if (r2 === 'stop') { if (h) h.life = 0; return 'stop'; } }
    if (hitWall && o.stopAtWall) { if (h) h.life = 0; return 'wall'; }
    yield;
  }
  return hitWall ? 'wall' : 'ok';
}

// ---------- vẽ boss ----------
function drawBoss(b) {
  const d = b.def;
  if (b.dead && b.deadT > 90) return;
  if (b.offscreen) return;
  const alpha = b.dead ? Math.max(0, 1 - b.deadT / 90) : 1;
  ctx.save(); ctx.globalAlpha = alpha;
  if (b.burrow) { if (d.drawBurrow) d.drawBurrow(b); ctx.restore(); return; }
  if (b.hidden) { ctx.restore(); return; }
  let sx = 0; if (b.state === 'flinch') sx = Math.sin(b.t * 1.7) * 0.15;
  // bóng
  for (const p of b.parts) { if (!partActive(b, p) || p.vis === 'none' || p.noShadow) continue; const q = partPos(b, p); drawShadow(q.x + sx, q.y, p.r * 0.95, b.z > 1 ? 0.18 : 0.25); }
  // cánh
  for (const p of b.parts) if (p.vis === 'wing' && !p.gone) drawWing(b, p);
  const list = b.parts.filter((p) => partActive(b, p) && p.vis !== 'wing' && p.vis !== 'none').map((p) => ({ p, q: partPos(b, p) }));
  list.sort((a, c) => a.q.y + a.q.z * 0.01 - (c.q.y + c.q.z * 0.01));
  for (const { p, q } of list) {
    let col = p.col || d.col;
    if (p.broken) col = p.brokenCol || darkHex(col, 0.35);
    if (b.neon && p.neonCol) col = p.neonCol;
    let fl = p.flash ? 0.45 : 0;
    if (b.t1 && p.head) fl = Math.max(fl, 0.18 + 0.12 * Math.sin(b.t * 0.6));
    drawBlob(q.x + sx, q.y, q.z, p.r * (p.broken && !p.sever ? 0.85 : 1), col, { flash: fl, squash: p.squash });
    if (p.broken && !p.sever) drawCracks(q.x + sx, q.y, q.z, p.r);
    if (p.glow && (b.neon || p.alwaysGlow || (p.glowWhen && p.glowWhen(b)))) glowAt(q.x + sx, q.y, q.z, p.r * 1.4, p.glow, b.enraged ? 0.75 : 0.55);
  }
  if (d.drawExtra) d.drawExtra(b, sx);
  if (b.enraged && b.t % 6 === 0) burst(b.x + rand(-2, 2), b.y + rand(-1, 1), d.enrageCol || '#ff4a3a', 1, 1, 2.5, 26);
  if (isDown(b) || b.state === 'stumble') {
    const hp = b.parts.find((p) => p.head && partActive(b, p)) || b.parts[0]; const q = partPos(b, hp);
    for (let i = 0; i < 3; i++) { const a = b.t * 0.12 + (i * TAU) / 3; const [x, y] = W2S(q.x + Math.cos(a) * 0.9, q.y + Math.sin(a) * 0.9, q.z + 1.2); text('★', x, y, { size: 16, color: '#ffe24a', align: 'center' }); }
  }
  if (b.exhaustT > 0 && b.t % 20 === 0) floatText(b.x, b.y, '…', '#9fd0ff', 18, 3);
  ctx.restore();
}
function drawCracks(x, y, z, r) {
  const [sx, sy] = W2S(x, y, z); const R = r * cam.S;
  ctx.strokeStyle = 'rgba(20,10,0,0.7)'; ctx.lineWidth = 2; ctx.beginPath();
  ctx.moveTo(sx - R * 0.5, sy - R * 0.3); ctx.lineTo(sx - R * 0.1, sy); ctx.lineTo(sx + R * 0.2, sy - R * 0.4); ctx.moveTo(sx - R * 0.1, sy); ctx.lineTo(sx + R * 0.1, sy + R * 0.45); ctx.stroke();
}
function glowAt(x, y, z, r, col, a = 0.55) {
  const [sx, sy] = W2S(x, y, z); const R = r * cam.S;
  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, R);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, R, 0, TAU); ctx.fill(); ctx.restore();
}
function drawWing(b, p) {
  const side = Math.sign(p.off[1]) || 1, f0 = p.off[0], s0 = Math.abs(p.off[1]);
  const flap = b.air ? 1 + Math.sin(b.t * 0.25) * 0.25 : 0.85;
  const L = (u, v) => { const q = fwd(b, u, v * side); return W2S(q.x, q.y, b.z + (p.h || 2) + (b.air ? Math.sin(b.t * 0.25) * 0.6 : 0)); };
  const pts = [L(f0 + 1.6, 0.9), L(f0 + 0.6, (s0 + 1.4) * flap), L(f0 - 1.2, (s0 + 0.9) * flap), L(f0 - 2.0, s0 * 0.7 * flap), L(f0 - 1.4, 0.9)];
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath();
  const col = p.col || b.def.col;
  ctx.fillStyle = p.broken ? rgba(col.startsWith('#') ? col : '#888888', 0.35) : rgba(col.startsWith('#') ? col : '#888888', p.alpha || 0.8);
  ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  if (p.flash) { ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fill(); }
  if (p.broken) { ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.moveTo((pts[1][0] + pts[2][0]) / 2, (pts[1][1] + pts[2][1]) / 2); ctx.lineTo((pts[0][0] + pts[4][0]) / 2, (pts[0][1] + pts[4][1]) / 2); ctx.stroke(); }
}
function drawHurtboxes(b) {
  if (!b || b.dead || b.offscreen || b.hidden) return;
  for (const p of b.parts) {
    if (!partActive(b, p)) continue;
    const q = partPos(b, p); const [sx, sy] = W2S(q.x, q.y, 0);
    ctx.strokeStyle = p.brk && !p.broken ? '#ffb347' : '#4aff8a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(sx, sy, p.r * cam.S, p.r * cam.S * K, 0, 0, TAU); ctx.stroke();
    text(p.hz.map((v) => v.toFixed(1)).join('/'), sx, sy, { size: 10, align: 'center', color: '#cfffdc', stroke: '#000', sw: 2 });
  }
}
