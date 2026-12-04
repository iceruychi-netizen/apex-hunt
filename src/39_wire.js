// =====================================================================
//  DÂY TƠ (chuột phải) + ĐỔI VŨ KHÍ (R)
//   · 2 điểm Dây Tơ, mỗi điểm hồi 15 giây (hồi lần lượt).
//   · Bấm chuột phải: ĐU DÂY — phóng 6,5 m, miễn mọi sát thương, gỡ choáng/ngã.
//   · Giữ chuột phải: kỹ năng dây của vũ khí đang cầm (tốn 1 điểm)
//       Đại Kiếm  — Thủ Thế Phản Đòn: đỡ đòn kế tiếp, chém trả cực mạnh + làm boss khựng
//       Song Đao  — Phong Trảm Truy Kích: lao tới điểm yếu, xoáy chém liên tục 3 giây
//       Búa Chiến — Chấn Thiên Kích: nhảy dây nện xuống, chắc chắn làm boss CHOÁNG
//       Nỏ Nặng   — Neo Lôi Bạo: lộn ngược né, phóng lao neo vào điểm yếu; 4 giây đạn
//                   tự dẫn về điểm neo (+30%), hết giờ neo phát nổ
//   · R: đổi sang vũ khí phụ (khác loại), chọn ở Lò Rèn.
//   · Xong màn (dọn sạch / hạ Mini-Boss) và đầu mỗi màn: Dây Tơ hồi đầy ngay.
//   · HUD: thanh đo kiểu bọ tơ ở giữa-dưới màn hình (huy hiệu bọ + cánh đo hồi).
// =====================================================================
const WIRE = { max: 2, cd: 15 * 60, hold: 14, zipD: 6.5, zipT: 18 };
const WIRE_NAMES = { gs: 'Thủ Thế Phản Đòn', db: 'Phong Trảm Truy Kích', hm: 'Chấn Thiên Kích', bw: 'Neo Lôi Bạo' };
const SILK = '#9affd8';
let WSLOT = 0;
// ---------- vũ khí phụ ----------
function weapon2() { const e = SAVE.equip; if (!e.weapon2 || e.weapon2 === e.weapon || !WEAPONS[e.weapon2]) e.weapon2 = e.weapon === 'db' ? 'gs' : 'db'; return e.weapon2; }
const _buildStatsW = buildStats;
buildStats = function (save, talents, meal, ovr) {
  if (WSLOT === 1 && save === SAVE) { const w2 = weapon2(); const s2 = Object.assign({}, save, { equip: Object.assign({}, save.equip, { weapon: w2 }) }); return _buildStatsW(s2, talents, meal, ovr); }
  return _buildStatsW(save, talents, meal, ovr);
};
function swapWeapon(p) {
  if (p.swapCd > 0 || p.sk) return;
  WSLOT ^= 1;
  const ratio = p.hp / p.st.maxHp, st = buildStats(SAVE, RUN ? RUN.talents : [], RUN ? RUN.meal : SAVE.meal);
  st.potions = p.st.potions; p.st = st; p.hp = Math.min(st.maxHp, Math.max(1, ratio * st.maxHp));
  p.state = 'free'; p.atk = null; p.charge = 0; p.firing = 0; p.fireT = 0; p.combo = 0; p.swapCd = 45; p.swapT = 10;
  floatText(p.x, p.y, st.weaponName || WEAPONS[st.weapon].name, '#ffe2a0', 15, 2.4);
  chRingPx(p.x, p.y, 0.3, 1.3, '#ffe2a0', 14, 2, true);
  try { SFX.click && SFX.click(); } catch (e) { }
}
const _startRunW = startRun; startRun = function (...a) { WSLOT = 0; return _startRunW.apply(this, a); };
const _enterHubW = enterHub; enterHub = function (...a) { WSLOT = 0; return _enterHubW.apply(this, a); };
const _openPanelW = openPanel; openPanel = function (id) { if (WSLOT === 1 && P) { WSLOT = 0; const st = buildStats(SAVE, [], SAVE.meal); st.potions = P.st.potions; P.st = st; } return _openPanelW(id); };
// Lò rèn: trang bị vũ khí khác loại → vũ khí chính cũ thành vũ khí phụ; thêm nút "Mang làm vũ khí phụ"
const _equipNodeW = equipNode;
equipNode = function (kind, id, quiet) { const old = SAVE.equip.weapon; const r = _equipNodeW(kind, id, quiet); if (kind !== 'armor' && kind !== old) { SAVE.equip.weapon2 = old; persist(); } return r; };
function setWeapon2(kind) { if (kind === SAVE.equip.weapon) return; SAVE.equip.weapon2 = kind; persist(); showLobby(); }
const _detailHTMLW = detailHTML;
detailHTML = function (k) {
  let h = _detailHTMLW(k);
  if (WEAPONS[k]) {
    const main = SAVE.equip.weapon, sec = weapon2();
    const tag = k === main ? '<div class="w2tag">Vũ khí chính · phụ: ' + WEAPONS[sec].name + ' (phím R)</div>' : k === sec ? '<div class="w2tag on">Đang là vũ khí phụ (phím R)</div>' : `<button class="w2btn" onclick="setWeapon2('${k}')">Mang làm vũ khí phụ (R)</button>`;
    h += tag + `<div class="w2tag">Chuột phải giữ: <b>${WIRE_NAMES[k]}</b></div>`;
  }
  return h;
};
(function () { const st = document.createElement('style'); st.textContent = '.w2tag{margin-top:8px;font-size:13px;color:#c8b89a}.w2tag.on{color:#9affd8}.w2tag b{color:#9affd8}.w2btn{margin-top:8px}'; document.head.appendChild(st); })();

// ---------- dây tơ ----------
function wireFx(x0, y0, x1, y1) { if (typeof pxStreak === 'function') { pxStreak(x0, y0, x1, y1, 1.4, SILK, 3); } }
function wireUse(p) {
  if (!p.wire) p.wire = { n: WIRE.max, t: 0 };
  if (p.wire.n <= 0) { floatText(p.x, p.y, 'Dây Tơ đang hồi', '#9affd8', 13, 2.4); if (p === P) { HUD.wDeny = 18; tone('square', 230, 170, 0.09, 0.05); } return false; }
  p.wire.n--; return true;
}
function wireCancel(p) { p.state = 'free'; p.atk = null; p.charge = 0; p.drinkT = 0; p.dashT = -1; p.stun = 0; p.kb = null; p.firing = 0; }
function aimDir(p) {
  let ix = (key('KeyD') ? 1 : 0) - (key('KeyA') ? 1 : 0), iy = (key('KeyS') ? 1 : 0) - (key('KeyW') ? 1 : 0);
  if (ix || iy) return Math.atan2(iy, ix);
  const [mx, my] = S2W(input.mx, input.my); return angTo(p.x, p.y, mx, my);
}
function clampArena(x, y) { return [clamp(x, -W.aw / 2 + 0.6, W.aw / 2 - 0.6), clamp(y, -W.ah / 2 + 0.6, W.ah / 2 - 0.6)]; }
function startZip(p) {
  if (!wireUse(p)) return;
  wireCancel(p);
  const a = aimDir(p), [tx, ty] = clampArena(p.x + Math.cos(a) * WIRE.zipD, p.y + Math.sin(a) * WIRE.zipD);
  p.sk = { k: 'zip', t: 0, dur: WIRE.zipT, x0: p.x, y0: p.y, x1: tx, y1: ty, ax: tx + Math.cos(a) * 1.5, ay: ty + Math.sin(a) * 1.5 };
  p.wireInv = WIRE.zipT + 10; p.face = a;
  try { SFX.dash && SFX.dash(); } catch (e) { }
}
function bossWeakPart(b, type) {
  let best = null, bh = -1;
  for (const q of b.parts) { if (!partActive(b, q) || q.gone) continue; const h = hzEff(b, q, type) + (q.brk && !q.broken ? 0.15 : 0); if (h > bh) { bh = h; best = q; } }
  return best;
}
function nearMob(p, R) { let m0 = null, d0 = R; for (const m of W.mobs) { if (m.hp <= 0) continue; const d = dist(p.x, p.y, m.x, m.y); if (d < d0) { d0 = d; m0 = m; } } return m0; }
function startWeaponSkill(p) {
  const w = p.st.weapon;
  if (!wireUse(p)) return;
  wireCancel(p);
  const [mx, my] = S2W(input.mx, input.my); p.face = angTo(p.x, p.y, mx, my);
  floatText(p.x, p.y, WIRE_NAMES[w], SILK, 15, 2.6);
  if (w === 'gs') { p.sk = { k: 'guard', t: 0, dur: 42 }; return; }
  if (w === 'db') {
    const b = W.boss; let tgt = null;
    if (b && bossTargetable(b, 0) && dist(p.x, p.y, b.x, b.y) < 16) { const part = bossWeakPart(b, 0); if (part) tgt = { b, part }; }
    if (!tgt) { const m = nearMob(p, 12); if (m) tgt = { m }; }
    const tp = tgtPos(tgt) || { x: p.x + Math.cos(p.face) * 4, y: p.y + Math.sin(p.face) * 4 };
    p.sk = { k: 'leap', t: 0, dur: 10, x0: p.x, y0: p.y, tgt, fx: tp.x, fy: tp.y }; p.wireInv = 14; return;
  }
  if (w === 'hm') {
    const b = W.boss; let tx = p.x + Math.cos(p.face) * 4, ty = p.y + Math.sin(p.face) * 4;
    if (b && bossTargetable(b, 1)) { const head = b.parts.find((q) => q.head && partActive(b, q)); if (head) { const q = partPos(b, head); if (dist(p.x, p.y, q.x, q.y) < 7) { tx = q.x; ty = q.y; } } }
    [tx, ty] = clampArena(tx, ty);
    p.sk = { k: 'slam', t: 0, dur: 40, x0: p.x, y0: p.y, x1: tx, y1: ty }; p.wireInv = 18; return;
  }
  if (w === 'bw') {
    const back = p.face + Math.PI, [tx, ty] = clampArena(p.x + Math.cos(back) * 3.5, p.y + Math.sin(back) * 3.5);
    p.sk = { k: 'flip', t: 0, dur: 24, x0: p.x, y0: p.y, x1: tx, y1: ty }; p.wireInv = 16; return;
  }
}
function tgtPos(t) { if (!t) return null; if (t.b) { if (t.b.dead || !partActive(t.b, t.part)) return null; const q = partPos(t.b, t.part); return { x: q.x, y: q.y }; } if (t.m) return t.m.hp > 0 ? { x: t.m.x, y: t.m.y } : null; return null; }
const ease = (t) => 1 - (1 - t) * (1 - t);
function skStep(p) {
  const s = p.sk; s.t++;
  p.stun = 0; p.kb = null; p.vx = p.vy = 0;
  if (s.k === 'zip') {
    const k = ease(s.t / s.dur); p.x = lerp(s.x0, s.x1, k); p.y = lerp(s.y0, s.y1, k);
    wireFx(s.ax, s.ay, p.x, p.y); if (s.t % 3 === 0) W.fx.push({ k: 'ghost', x: p.x, y: p.y, t: 0, life: 12 });
    if (s.t >= s.dur) p.sk = null; return;
  }
  if (s.k === 'guard') {
    const [mx, my] = S2W(input.mx, input.my); p.face = angTo(p.x, p.y, mx, my);
    if (s.t % 5 === 0) chRingPx(p.x, p.y, 0.6, 1.0, SILK, 8, 2, true);
    if (s.t >= s.dur) { p.sk = null; startAtk(p, { total: 30, cancel: 22, lockAt: 4, moveMul: 0, fx: 'gs', lvl: 1, hits: [{ at: 8, mv: 1.4, shape: () => cone(p.x, p.y, p.face, 110 * DEG, 2.8) }] }); }
    return;
  }
  if (s.k === 'leap') {
    const tp = tgtPos(s.tgt); if (tp) { s.fx = tp.x; s.fy = tp.y; }
    const a = angTo(s.x0, s.y0, s.fx, s.fy), d = Math.max(0, dist(s.x0, s.y0, s.fx, s.fy) - 0.9), k = ease(s.t / s.dur);
    p.x = s.x0 + Math.cos(a) * d * k; p.y = s.y0 + Math.sin(a) * d * k; p.face = a;
    wireFx(s.fx, s.fy, p.x, p.y);
    if (s.t >= s.dur) p.sk = { k: 'spin', t: 0, dur: 180, tgt: s.tgt, fx: s.fx, fy: s.fy, ox: p.x - s.fx, oy: p.y - s.fy };
    return;
  }
  if (s.k === 'spin') {
    const tp = tgtPos(s.tgt); if (tp) { s.fx = tp.x; s.fy = tp.y; }
    if (s.tgt && s.tgt.b && !bossTargetable(s.tgt.b, 0)) s.t = s.dur;
    [p.x, p.y] = clampArena(s.fx + s.ox * 0.8, s.fy + s.oy * 0.8);
    p.face += 0.5;
    if (s.t % 6 === 0) {
      let any = false;
      if (s.tgt && s.tgt.b && bossTargetable(s.tgt.b, 0) && partActive(s.tgt.b, s.tgt.part)) { damageBoss(s.tgt.b, s.tgt.part, 0.34, 0); any = true; }
      for (const m of W.mobs) if (m.hp > 0 && dist(m.x, m.y, p.x, p.y) < 2.2) { damageMob(m, 0.34, 0); any = true; }
      if (any) hitStop = Math.max(hitStop, 1);
      if (typeof pxCres === 'function') { const a0 = p.face; pxCres(p.x, p.y, 0.9, a0, a0 + 2.4, 0.8, 1.6, p.st.elem ? EL_COL[p.st.elem] : '#ffffff', 8, 2); }
    }
    if (keyP('Space')) s.t = s.dur;
    if (s.t >= s.dur) { p.sk = null; p.wireInv = 10; }
    return;
  }
  if (s.k === 'slam') {
    if (s.t <= 16) { const k = ease(s.t / 16); p.x = lerp(s.x0, s.x1, k); p.y = lerp(s.y0, s.y1, k); wireFx(s.x1, s.y1 - 0.5, p.x, p.y); if (s.t % 3 === 0) W.fx.push({ k: 'ghost', x: p.x, y: p.y, t: 0, life: 12 }); }
    if (s.t === 16) {
      const sh = circ(p.x, p.y, 2.6), b = W.boss;
      let hitB = false; if (b && bossTargetable(b, 1)) { const part = bestPartAt(b, sh, 1); if (part) { damageBoss(b, part, 3.2, 1, { big: true }); hitB = true; } }
      for (const m of W.mobs) if (m.hp > 0 && shapeHit(sh, m.x, m.y, m.r)) { damageMob(m, 3.2, 1); m.st = 'rec'; m.tt = 120; m.kb = null; floatText(m.x, m.y, 'CHOÁNG', '#ffd34a', 13, 1.6); }
      for (const o of W.obstacles) if (!o.dead && (o.hp > 0 || o.onHit) && shapeHit(sh, o.x, o.y, o.r)) damageObstacle(o, p.st.atk * 3.2, 1);
      if (hitB && !b.dead && !isDown(b) && !b.air && b.state !== 'roar') {
        if (W.time - (b.mem.hmKoT || -1e9) > 30 * 60) { b.mem.hmKoT = W.time; b.ko = 0; interrupt(b, 'ko', 150); floatText(b.x, b.y, 'CHOÁNG!', '#ffd34a', 24, 4); }
        else { interrupt(b, 'flinch', 45); floatText(b.x, b.y, 'KHỰNG!', '#ffd34a', 18, 3.5); }
      }
      hitStop = Math.max(hitStop, 9); shake(14);
      if (typeof chImpactPx === 'function') chImpactPx(p.x, p.y, 2.6, '#ffd27a', p.st.ahe || 'tho', { ring2: true });
    }
    if (s.t >= s.dur) p.sk = null;
    return;
  }
  if (s.k === 'flip') {
    if (s.t <= 14) { const k = ease(s.t / 14); p.x = lerp(s.x0, s.x1, k); p.y = lerp(s.y0, s.y1, k); if (s.t % 3 === 0) W.fx.push({ k: 'ghost', x: p.x, y: p.y, t: 0, life: 12 }); }
    else { const [mx, my] = S2W(input.mx, input.my); p.face = angTo(p.x, p.y, mx, my); }
    if (s.t === 18) { const a = p.face; P.harp = { x: p.x + Math.cos(a) * 0.5, y: p.y + Math.sin(a) * 0.5, vx: Math.cos(a) * 26, vy: Math.sin(a) * 26, life: 40, sx: p.x, sy: p.y }; shake(4); }
    if (s.t >= s.dur) p.sk = null;
  }
}
// lao neo + điểm neo của Nỏ
function harpStep(p) {
  const h = p.harp;
  if (h) {
    h.x += h.vx / 60; h.y += h.vy / 60; h.life--;
    wireFx(p.x, p.y, h.x, h.y);
    const b = W.boss, sh = circ(h.x, h.y, 0.4);
    if (b && bossTargetable(b, 2)) { const part = bestPartAt(b, sh, 2); if (part) { damageBoss(b, part, 1.2, 2); p.anchor = { b, part, t: 240 }; p.harp = null; floatText(h.x, h.y, 'NEO!', SILK, 18, 2.5); } }
    if (p.harp) for (const m of W.mobs) if (m.hp > 0 && dist(m.x, m.y, h.x, h.y) < m.r + 0.4) { damageMob(m, 1.2, 2); p.anchor = { m, t: 240 }; p.harp = null; break; }
    if (p.harp && (h.life <= 0 || Math.abs(h.x) > W.aw / 2 + 1 || Math.abs(h.y) > W.ah / 2 + 1)) p.harp = null;
  }
  const A = p.anchor; if (!A) return;
  A.t--;
  const pos = A.b ? (A.b.dead ? null : partPos(A.b, A.part)) : A.m && A.m.hp > 0 ? { x: A.m.x, y: A.m.y, z: 0.8 } : null;
  if (!pos) { p.anchor = null; return; }
  A.x = pos.x; A.y = pos.y;
  if (A.t % 8 === 0 && typeof chRingPx === 'function') chRingPx(pos.x, pos.y, 0.3, 0.9, SILK, 10, 2, true);
  if (A.t <= 0) {
    if (A.b && bossTargetable(A.b, 2)) damageBoss(A.b, A.part, 3.5, 2, { big: true });
    for (const m of W.mobs) if (m.hp > 0 && dist(m.x, m.y, pos.x, pos.y) < 2.5) damageMob(m, 4.0, 2);
    if (typeof chImpactPx === 'function') chImpactPx(pos.x, pos.y, 2.4, p.st.elem ? EL_COL[p.st.elem] : '#ffd27a', 'hoa', { ring2: true });
    hitStop = Math.max(hitStop, 7); shake(10); floatText(pos.x, pos.y, 'NỔ NEO!', '#ffd27a', 20, 3);
    p.anchor = null;
  }
}
// đạn nỏ tự dẫn về điểm neo, +30%
const _updatePProjsW = updatePProjs;
updatePProjs = function () {
  const A = P && P.anchor;
  if (A && A.x != null) for (const pr of W.pprojs) {
    if (!pr.anchored) { pr.anchored = true; pr.mv *= 1.3; }
    const sp = Math.hypot(pr.vx, pr.vy), want = Math.atan2(A.y - pr.y, A.x - pr.x), cur = Math.atan2(pr.vy, pr.vx);
    let d = want - cur; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; const na = cur + clamp(d, -0.12, 0.12);
    pr.vx = Math.cos(na) * sp; pr.vy = Math.sin(na) * sp;
  }
  return _updatePProjsW();
};
// ---------- vòng cập nhật ----------
const _updatePlayerW = updatePlayer;
updatePlayer = function (p) {
  if (!p.wire) p.wire = { n: WIRE.max, t: 0 };
  if (p.wire.n < WIRE.max) { p.wire.t++; if (p.wire.t >= WIRE.cd) { p.wire.n++; p.wire.t = 0; if (p === P) { chRingPx(p.x, p.y, 0.2, 0.9, SILK, 12, 2, true); wireChime(); } } } else p.wire.t = 0;
  if (p.wireInv > 0) p.wireInv--;
  if (p.swapCd > 0) p.swapCd--;
  if (p.swapT > 0) p.swapT--;
  if (p === P) harpStep(p);
  if (p.sk) { skStep(p); p.inv = Math.max(0, p.inv - 1); p.hurtFlash = Math.max(0, (p.hurtFlash || 0) - 1); collideCircle(p, true); input.rpressed = false; return; }
  if (p === P && !p.dead) {
    if (keyP('KeyR')) swapWeapon(p);
    if (input.rpressed) { p.rHold = 0; p.rArm = true; }
    if (p.rArm) {
      if (input.rdown) { p.rHold++; if (p.rHold >= WIRE.hold) { p.rArm = false; startWeaponSkill(p); } }
      else { p.rArm = false; startZip(p); }
      if (p.sk) { skStep(p); collideCircle(p, true); return; }
    }
  }
  return _updatePlayerW(p);
};
// ---------- miễn sát thương / phản đòn / xoáy chịu đòn ----------
const _applyHitW = applyHitToPlayer;
applyHitToPlayer = function (pct, o = {}) {
  const p = P; if (!p || p.dead) return;
  if (p.wireInv > 0) return;
  if (p.sk && p.sk.k === 'guard' && !o.tick) {
    p.sk = null; p.wireInv = 24; hitStop = Math.max(hitStop, 10); shake(10);
    floatText(p.x, p.y, 'PHẢN ĐÒN!', '#ffe08a', 22, 2.8); chRingPx(p.x, p.y, 0.4, 2.0, '#ffffff', 14, 3, true);
    startAtk(p, { total: 36, cancel: 30, lockAt: 0, moveMul: 0, big: true, fx: 'gsE', lvl: 3, hits: [{ at: 6, mv: 5.0, shape: () => cone(p.x, p.y, p.face, 150 * DEG, 3.4) }],
      onAt: { 6: () => { const b = W.boss; if (b && !b.dead && !isDown(b) && b.state !== 'roar' && dist(b.x, b.y, p.x, p.y) < 7) interrupt(b, 'flinch', 50); } } });
    return;
  }
  if (p.sk && p.sk.k === 'spin') { const h = p.hp; _applyHitW(pct, Object.assign({}, o, { knock: 0, stun: 0 })); if (p.hp < h) p.hp = h - (h - p.hp) * 0.5; p.kb = null; p.stun = 0; return; }
  return _applyHitW(pct, o);
};
const _hurtRawW = hurtRaw; hurtRaw = function (p, amt, col) { if (p && p.wireInv > 0) return; return _hurtRawW(p, amt, col); };

// ---------- hồi đầy Dây Tơ khi xong màn ----------
function wireChime() { tone('triangle', 1175, 1175, 0.07, 0.06); tone('triangle', 1568, 1568, 0.13, 0.06, 0.07); }
function wireRefill(p, show) {
  if (!p) return; if (!p.wire) p.wire = { n: WIRE.max, t: 0 };
  const was = p.wire.n; p.wire.n = WIRE.max; p.wire.t = 0;
  if (show && p === P && was < WIRE.max) { HUD.wFull = 120; chRingPx(p.x, p.y, 0.3, 1.4, SILK, 16, 2, true); wireChime(); }
}
const _roomClearedWire = roomCleared;
roomCleared = function () { _roomClearedWire(); wireRefill(P, true); };
const _loadStageWire = loadStage;
loadStage = function (n) {
  const r = _loadStageWire(n);
  if (P) { wireRefill(P, false); P.sk = null; P.anchor = null; P.harp = null; P.rArm = false; P.wireInv = 0; }
  return r;
};

// ---------- HUD ----------
//  Thanh Dây Tơ kiểu bọ tơ ở giữa-dưới màn hình: mỗi điểm là một huy hiệu bọ kèm một
//  cánh đo. Sẵn sàng = bọ sáng, khung vàng, cánh đầy; đang hồi = bọ tối, cánh đầy dần.
//  Ô vũ khí phụ (R) đứng bên trái thanh kỹ năng; cả 5 ô được dời vào giữa.
HUD.actDx = 34;
Object.assign(HUD, { wf: [0, 0, 0], wUse: [0, 0, 0], wDisp: [1, 1, 1], wDeny: 0, wFull: 0, wP: null, wN: 0 });
// bọ tơ 13×12 nhìn từ trên: a râu, h đầu, E mắt, t ngực, w cánh mỏng, g bụng phát sáng, c lõi
const WBUG = ['..a.......a..', '...a.....a...', '....a...a....', '.....hhh.....', '....hEhEh....', '.ww..ttt..ww.', 'wwwwwtttwwwww', '.wwwwgggwwww.', '..wwggcggww..', '....ggcgg....', '.....ggg.....', '......g......'];
const WBUG_LIT = { a: '#c8fff2', h: '#1d6f5e', E: '#ffffff', t: '#2fb592', w: 'rgba(225,255,248,0.8)', g: '#8cf5d6', c: '#ffffff' };
const WBUG_DIM = { a: '#4d6b63', h: '#22302c', E: '#5f716b', t: '#2d403a', w: 'rgba(110,140,132,0.36)', g: '#33504a', c: '#46665e' };
function hexMix(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)})`; }
// sprite pixel theo bảng màu; các ký tự trong `soft` (cánh) vẽ trước và không có viền,
// phần thân được viền tối 1 ô (4 hướng) cho rõ hình trên nền sáng
function pxSpr(g, rows, x0, y0, u, pal, oc, soft = '') {
  const H = rows.length, Wd = rows[0].length, body = (i, j) => j >= 0 && j < H && i >= 0 && i < Wd && rows[j][i] !== '.' && !soft.includes(rows[j][i]);
  for (let j = 0; j < H; j++) for (let i = 0; i < Wd; i++) { const k = rows[j][i]; if (k !== '.' && soft.includes(k)) { g.fillStyle = pal[k]; g.fillRect(x0 + i * u, y0 + j * u, u, u); } }
  if (oc) { g.fillStyle = oc; for (let j = -1; j <= H; j++) for (let i = -1; i <= Wd; i++) if (!body(i, j) && (body(i - 1, j) || body(i + 1, j) || body(i, j - 1) || body(i, j + 1))) g.fillRect(x0 + i * u, y0 + j * u, u, u); }
  for (let j = 0; j < H; j++) for (let i = 0; i < Wd; i++) if (body(i, j)) { g.fillStyle = pal[rows[j][i]]; g.fillRect(x0 + i * u, y0 + j * u, u, u); }
}
// bát giác pixel: N ô mỗi cạnh, cắt góc c ô
function pxOct(g, cx, cy, N, c, u, col) {
  const x0 = Math.round(cx - (N * u) / 2), y0 = Math.round(cy - (N * u) / 2); g.fillStyle = col;
  for (let j = 0; j < N; j++) { const cut = Math.max(0, c - Math.min(j, N - 1 - j)); g.fillRect(x0 + cut * u, y0 + j * u, (N - 2 * cut) * u, u); }
}
// cánh đo: hình bình hành pixel R hàng, nghiêng chếch lên phía ngoài, mũi vát nhọn.
// xi = mép trong (giấu dưới huy hiệu), dir = ±1, f = độ đầy tính từ mép trong
function wWing(g, xi, yt, dir, L, R, u, f, full, t, flash) {
  const span = (r, e) => { const sk = (R - 1 - r) * u, tap = r <= 0 || r >= R - 1 ? 2 * u : r === 1 || r === R - 2 ? u : 0, len = L - tap + 2 * e; return [dir > 0 ? xi + sk - e : xi - sk - len + e, len]; };
  g.fillStyle = '#0b0604';
  for (let r = -1; r <= R; r++) { const [x, w] = span(r, u); g.fillRect(x, yt + r * u, w, u); }
  for (let r = 0; r < R; r++) { const [x, w] = span(r, 0); g.fillStyle = r === 0 ? '#08100e' : r === R - 1 ? '#18302b' : '#122421'; g.fillRect(x, yt + r * u, w, u); }
  if (f > 0) {
    const cols = full ? ['#e4fff8', '#8ff6d8', '#5fe6c0', '#2fae8e'] : ['#63d8b8', '#36ac8e', '#2b9c80', '#1d6e5a'];
    for (let r = 0; r < R; r++) {
      const [x, w] = span(r, 0), fl = Math.round((w * f) / u) * u; if (fl <= 0) continue;
      g.fillStyle = r === 0 ? cols[0] : r === R - 1 ? cols[3] : r === 1 ? cols[1] : cols[2];
      g.fillRect(dir > 0 ? x : x + w - fl, yt + r * u, fl, u);
      if (!full) { g.fillStyle = '#f0fffa'; g.fillRect(dir > 0 ? x + fl - u : x + w - fl, yt + r * u, u, u); }
    }
    if (full) { // vệt sáng lướt từ trong ra mũi cánh
      const ph = t % 160; if (ph < 40) { const pos = (ph / 40) * (L + 12) - 6; g.fillStyle = 'rgba(255,255,255,0.6)';
        for (let r = 0; r < R; r++) { const [x, w] = span(r, 0), a = dir > 0 ? x + pos : x + w - pos - 3 * u, x1 = Math.max(x, a), x2 = Math.min(x + w, a + 3 * u); if (x2 > x1) g.fillRect(x1, yt + r * u, x2 - x1, u); } }
    }
  }
  if (flash > 0) { g.fillStyle = `rgba(255,255,255,${flash})`; for (let r = 0; r < R; r++) { const [x, w] = span(r, 0); g.fillRect(x, yt + r * u, w, u); } }
}
function wBadge(g, cx, cy, u, o) {
  const lit = o.lit;
  if (lit) { const gr = g.createRadialGradient(cx, cy, 4, cx, cy, 34); gr.addColorStop(0, 'rgba(154,255,216,0.34)'); gr.addColorStop(1, 'rgba(154,255,216,0)'); g.fillStyle = gr; g.fillRect(cx - 34, cy - 34, 68, 68); }
  pxOct(g, cx, cy, 18, 5, u, '#0b0604');
  pxOct(g, cx, cy, 16, 4, u, lit ? '#ffe6a0' : '#7a5c34');
  g.save(); g.beginPath(); g.moveTo(cx + 20, cy - 20); g.lineTo(cx + 20, cy + 20); g.lineTo(cx - 20, cy + 20); g.closePath(); g.clip();
  pxOct(g, cx, cy, 16, 4, u, lit ? '#c08428' : '#46321c'); g.restore();
  pxOct(g, cx, cy, 14, 3, u, lit ? '#0a1d19' : '#110c09');
  if (lit) { const gr = g.createRadialGradient(cx, cy + 5, 1, cx, cy + 5, 13); gr.addColorStop(0, 'rgba(154,255,216,0.55)'); gr.addColorStop(1, 'rgba(154,255,216,0)'); g.fillStyle = gr; g.fillRect(cx - 14, cy - 14, 28, 28); }
  let pal = lit ? WBUG_LIT : WBUG_DIM;
  if (!lit && o.prog > 0) { const k = Math.pow(o.prog, 1.6) * 0.75; pal = Object.assign({}, WBUG_DIM, { g: hexMix(WBUG_DIM.g, WBUG_LIT.g, k), c: hexMix(WBUG_DIM.c, WBUG_LIT.c, k), a: hexMix(WBUG_DIM.a, WBUG_LIT.a, k * 0.6) }); }
  pxSpr(g, WBUG, Math.round(cx - 13), Math.round(cy - 12), u, pal, lit ? '#06100e' : '#080605', 'w');
  g.save(); g.globalCompositeOperation = 'lighter';
  if (o.hold > 0) pxOct(g, cx, cy, 14, 3, u, `rgba(154,255,216,${0.55 * o.hold})`);
  if (o.use > 0) pxOct(g, cx, cy, 16, 4, u, `rgba(255,255,255,${o.use})`);
  g.restore();
  if (o.flash > 0) {
    pxOct(g, cx, cy, 16, 4, u, `rgba(255,255,255,${0.85 * o.flash})`);
    const r = 19 + (1 - o.flash) * 22, s = o.flash > 0.5 ? 2 * u : u; g.fillStyle = `rgba(220,255,245,${o.flash})`;
    for (let k = 0; k < 8; k++) { const a = k * (Math.PI / 4) + 0.39; g.fillRect(Math.round(cx + Math.cos(a) * r - s / 2), Math.round(cy + Math.sin(a) * r - s / 2), s, s); }
  }
  if (o.deny > 0) pxOct(g, cx, cy, 16, 4, u, `rgba(255,70,50,${0.6 * o.deny})`);
}
function hudWire(g, p, y0) {
  const w = p.wire, M = WIRE.max, u = 2;
  if (HUD.wP !== p) { HUD.wP = p; HUD.wN = w.n; for (let i = 0; i < M; i++) { HUD.wDisp[i] = i < w.n ? 1 : 0; HUD.wf[i] = HUD.wUse[i] = 0; } HUD.wDeny = HUD.wFull = 0; }
  if (w.n > HUD.wN) for (let i = HUD.wN; i < w.n; i++) HUD.wf[i] = 26;
  if (w.n < HUD.wN) for (let i = w.n; i < HUD.wN; i++) HUD.wUse[i] = 12;
  HUD.wN = w.n;
  const shake = HUD.wDeny > 0 ? Math.round(Math.sin(HUD.wDeny * 1.9) * 3) : 0;
  const cx = Math.round(VW / 2) + shake, cy = y0 - 42, L = 70, R = 5;
  // nhân vật đứng sau thanh đo thì làm mờ thanh
  const [sx, sy] = W2S(p.x, p.y), behind = Math.abs(sx - VW / 2) < 120 && sy > cy - 50 && sy < cy + 46;
  g.save(); g.imageSmoothingEnabled = false; g.globalAlpha = behind ? 0.42 : 1;
  const hold = p.rArm && w.n > 0 ? Math.min(1, p.rHold / WIRE.hold) : 0;
  for (let i = 0; i < M; i++) {
    const tgt = i < w.n ? 1 : i === w.n ? w.t / WIRE.cd : 0;
    HUD.wDisp[i] = tgt < HUD.wDisp[i] ? Math.max(tgt, HUD.wDisp[i] - 0.12) : tgt;
  }
  const side = (i) => (M === 2 ? (i === 0 ? -1 : 1) : i - (M - 1) / 2), bxOf = (i) => cx + side(i) * 19;
  for (let i = 0; i < M; i++) {
    const d = side(i) < 0 ? -1 : 1, v = HUD.wDisp[i], vis = v > 0 ? 0.2 + 0.8 * v : 0;
    wWing(g, bxOf(i) + d * 6, cy - (R * u) / 2, d, L, R, u, vis, i < w.n && v >= 1, W.time + i * 30, HUD.wf[i] > 0 ? (HUD.wf[i] / 26) * 0.75 : 0);
  }
  for (let i = 0; i < M; i++) {
    const lit = i < w.n;
    wBadge(g, bxOf(i), cy, u, { lit, prog: i === w.n ? w.t / WIRE.cd : 0, hold: i === w.n - 1 ? hold : 0, use: HUD.wUse[i] / 12, flash: HUD.wf[i] / 26, deny: HUD.wDeny / 18 });
  }
  if (HUD.wFull > 0) { const a = Math.min(1, HUD.wFull / 24); g.globalAlpha = a * (behind ? 0.42 : 1); pxText(g, 'DÂY TƠ HỒI ĐẦY', cx, Math.round(cy - 26 - (120 - HUD.wFull) * 0.08), 18, SILK, { align: 'center', sw: 3 }); }
  g.restore();
  for (let i = 0; i < M; i++) { if (HUD.wf[i] > 0) HUD.wf[i]--; if (HUD.wUse[i] > 0) HUD.wUse[i]--; }
  if (HUD.wDeny > 0) HUD.wDeny--; if (HUD.wFull > 0) HUD.wFull--;
}
const _hudActionsW = hudActions;
hudActions = function () {
  _hudActionsW();
  const g = ctx, p = P; if (!p) return; if (!p.wire) p.wire = { n: WIRE.max, t: 0 };
  const s = 58, gap = 10, tw = 4 * s + 3 * gap, x0 = Math.round(VW / 2 - tw / 2 + HUD.actDx), y0 = VH - s - 26;
  // vũ khí phụ (R)
  { const x = x0 - s - gap, other = WSLOT === 0 ? weapon2() : SAVE.equip.weapon, node = SAVE.equip.wn[other] || 'g1';
    pxNine(g, 'slot', x, y0, s, s, 2); g.save(); g.beginPath(); g.rect(x + 8, y0 + 8, s - 16, s - 16); g.clip(); g.globalAlpha = p.swapCd > 0 ? 0.45 : 0.9; hudWeaponSprite(g, other, node, x + s / 2, y0 + s / 2 - 4, s - 18); g.restore();
    pxKey(g, 'R', x + s / 2, y0 + s - 8, { align: 'center', size: 16, h: 16 }); pxText(g, 'ĐỔI', x + s / 2, y0 - 6, 14, '#d8c8a8', { align: 'center', sw: 3 }); }
  hudWire(g, p, y0);
};
