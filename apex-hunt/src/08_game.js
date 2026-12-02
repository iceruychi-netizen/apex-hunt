// =====================================================================
//  GAME FLOW: sảnh → 20 màn → kết quả; lưu trữ; giao diện; vòng lặp
// =====================================================================
let SCENE = 'lobby', PAUSED = false, RUN = null;
const SAVE_KEY = 'apex_hunt_proto_v1';
function defaultSave() { return { mats: {}, unlocked: 1, equip: { weapon: 'gs', tier: { gs: 0, db: 0, hm: 0, bw: 0 }, armor: 0 }, owned: { gs: [0], db: [0], hm: [0], bw: [0], armor: [0] }, meal: null, kills: {} }; }
let SAVE = Object.assign(defaultSave(), store.get(SAVE_KEY, {}));
function persist() { store.set(SAVE_KEY, SAVE); }
const UI = { colorblind: false, showHelp: false, el: document.getElementById('ui') };

// ---------------- dựng thế giới ----------------
function resetWorld() {
  Object.assign(W, { decals: [], hitboxes: [], projs: [], pprojs: [], zones: [], obstacles: [], mobs: [], pickups: [], fx: [], texts: [], timers: [], edgeCues: [], broken: [],
    boss: null, cleared: false, portal: null, pending: 0, waves: [], dark: 0, sandstorm: 0, fog: 0, haze: 0, frostStorm: false, iceFloor: false, decoy: null, flash: 0, intro: null, endT: 0, deco: [] });
}
function makeDeco() {
  const m = W.map; const n = Math.round(W.aw * W.ah * 0.08);
  for (let i = 0; i < n; i++) W.deco.push({ x: rand(-W.aw / 2, W.aw / 2), y: rand(-W.ah / 2, W.ah / 2), r: rand(0.2, 0.9), col: Math.random() < 0.5 ? m.ground2 : m.deco });
}
function startRun(mapIdx, jump) {
  const meal = SAVE.meal;
  if (meal != null) { const M = MEALS[meal]; const k = MAPS[M.map].common; if ((SAVE.mats[k] || 0) >= 2) { SAVE.mats[k] -= 2; } else SAVE.meal = null; }
  RUN = { map: mapIdx, stage: 1, talents: [], meal: SAVE.meal, mats: {}, picked: {} };
  SAVE.meal = null; persist();
  const st = buildStats(SAVE, [], RUN.meal);
  P = makePlayer(st);
  SCENE = 'game'; PAUSED = false; hideUI();
  if (jump === 'mini') { RUN.stage = 10; } else if (jump === 'apex') { RUN.stage = 20; } else if (typeof jump === 'number') { RUN.stage = clamp(Math.round(jump), 1, 20); }
  loadStage(RUN.stage);
}
function refreshStats() {
  const hpRatio = P.hp / P.st.maxHp;
  const st = buildStats(SAVE, RUN.talents, RUN.meal);
  const extraPot = st.potions - P.st.potions;
  P.st = st; P.hp = Math.min(st.maxHp, Math.max(1, hpRatio * st.maxHp)); P.potions += Math.max(0, extraPot);
}
function loadStage(n) {
  const m = MAPS[RUN.map]; RUN.stage = n;
  resetWorld(); W.map = m; W.runMats = RUN.mats; W.stage = n;
  const kind = n === 10 ? 'mini' : n === 20 ? 'apex' : 'room'; W.kind = kind;
  const deep = n >= 11;
  if (kind === 'apex') { W.aw = 40; W.ah = 30; cam.viewW = 27; }
  else if (kind === 'mini') { const big = m.mini === 'centipede' || m.mini === 'eel'; W.aw = big ? 30 : 24; W.ah = big ? 22 : 18; cam.viewW = big ? 23 : 20; }
  else { W.aw = deep ? 26 : 24; W.ah = deep ? 20 : 18; cam.viewW = 18.5; }
  makeDeco();
  P.x = 0; P.y = W.ah / 2 - 2; P.vx = P.vy = 0; P.state = 'free'; P.atk = null; P.dashT = -1; P.kb = null; P.stun = 0; P.status.reverse = 0; P.status.para = 0;
  if (m.idx === 4) W.dark = (deep && kind === 'room' ? 4.5 : 7) + P.st.vision;
  if (kind === 'room') setupRoom(m.idx, n, deep);
  else {
    const key = kind === 'mini' ? m.mini : m.apex;
    W.boss = makeBoss(key, 0, -W.ah / 4);
    if (W.boss.def.setup) W.boss.def.setup.call(W.boss.def);
    if (m.idx === 4) for (const [x, y] of kind === 'mini' ? [[-9, -6], [9, 6], [9, -6]] : []) spawnCoral(x, y);
    W.intro = { title: W.boss.def.name, sub: kind === 'apex' ? 'Đại Boss · ' + W.boss.def.en : 'Mini-Boss · ' + W.boss.def.en, t: 0 };
  }
  if (kind === 'room') W.intro = { title: `Màn ${n}`, sub: deep ? 'Vùng sâu: quái tinh nhuệ và môi trường khắc nghiệt hơn' : m.name, t: 0 };
  cam.x = P.x; cam.y = P.y;
}
function freeSpot(minFromPlayer = 7) {
  for (let i = 0; i < 60; i++) {
    const x = rand(-W.aw / 2 + 1.5, W.aw / 2 - 1.5), y = rand(-W.ah / 2 + 1.5, W.ah / 2 - 1.5);
    if (dist(x, y, P.x, P.y) < minFromPlayer) continue;
    if (W.obstacles.some((o) => !o.dead && dist(x, y, o.x, o.y) < o.r + 1.2)) continue;
    return { x, y };
  }
  return { x: 0, y: -W.ah / 2 + 2 };
}
function setupRoom(mi, n, deep) {
  const total = Math.min(10, 3 + Math.floor(n / 2));
  const w1 = n >= 5 ? Math.ceil(total * 0.55) : total;
  W.waves = [w1, total - w1].filter((x) => x > 0);
  W.pending = total;
  const zoneAt = (r, extra) => { const q = freeSpot(4); W.zones.push(Object.assign({ shape: circ(q.x, q.y, r) }, extra)); return q; };
  switch (mi) {
    case 0:
      for (let i = 0; i < 3; i++) zoneAt(rand(1.8, 2.8), { slow: 0.4, col: '#4a3a22', alpha: 0.5, kind: 'mud' });
      if (deep) {
        W.fog = 0.28;
        for (let i = 0; i < 3; i++) { const q = freeSpot(4); addObstacle({ x: q.x, y: q.y, r: 0.6, kind: 'bush', hp: 20, col: '#c06bd0', solid: false, blocksProj: false, onBreak: sporeBush }); }
        for (let i = 0; i < 3; i++) { const q = freeSpot(4); const off = randi(0, 149); W.zones.push({ shape: circ(q.x, q.y, 1.3), pct: 8, tick: 30, status: 'poison', col: '#7a3a8a', alpha: 0.5, armed: false, kind: 'thorn', off, update(z) { const c = (z.t + z.off) % 150; if (c === 100) W.decals.push({ shape: z.shape, t: 0, dur: 30, tier: 2, owner: null }); z.armed = c >= 130; } }); }
      }
      break;
    case 1:
      for (let i = 0; i < 2; i++) { const q = freeSpot(5); const r = 3; W.zones.push(deep ? { shape: circ(q.x, q.y, r), pull: 1.5, cx: q.x, cy: q.y, col: '#7a5a30', alpha: 0.45, kind: 'sink' } : { shape: circ(q.x, q.y, r), slow: 0.5, col: '#7a5a30', alpha: 0.4, kind: 'sink' }); if (deep) W.zones.push({ shape: circ(q.x, q.y, 0.8), pct: 4, tick: 30, col: '#3a2a10', alpha: 0.6 }); }
      if (deep) W.zones.push({ shape: rect(-W.aw, 0, 0, W.aw * 2, W.ah * 2), push: { x: 0, y: 0 }, alpha: 0, kind: 'gust', update(z) { const c = z.t % 600; if (c === 300) { z.ga = rand(0, TAU); floatText(P.x, P.y, 'Bão cát!', '#e0c070', 16, 2.5); } const on = c >= 300; W.haze = on ? Math.min(1, W.haze + 0.03) : Math.max(0, W.haze - 0.03); z.push.x = on ? Math.cos(z.ga) * 1.5 : 0; z.push.y = on ? Math.sin(z.ga) * 1.5 : 0; } });
      break;
    case 2:
      for (let i = 0; i < 3; i++) zoneAt(rand(2.2, 3.2), { ice: true, col: '#ffffff', alpha: 0.5, kind: 'icefloor' });
      for (let i = 0; i < 3; i++) { const q = freeSpot(3); addObstacle({ x: q.x, y: q.y, r: 0.6, kind: 'icecol', hp: 30, col: '#bfe6ff', solid: true, blocksProj: true, onBreak: (o) => { P.stam = Math.min(100, P.stam + 10); } }); }
      if (deep) {
        W.frostStorm = true;
        W.zones.push({ shape: rect(-W.aw, 0, 0, W.aw * 2, W.ah * 2), frostRate: 2.5, alpha: 0, kind: 'blizzard' });
        for (let i = 0; i < 2; i++) zoneAt(2, { warm: 25, col: '#ff9a2e', alpha: 0.25, kind: 'campfire' });
        W.zones.push({ shape: circ(0, 0, 0.1), alpha: 0, kind: 'vent', update(z) { if (z.t % 240 === 120) { const y = rand(-W.ah / 2 + 2, W.ah / 2 - 2); const s = rect(-W.aw / 2, y, 0, W.aw, 1.6); W.decals.push({ shape: s, t: 0, dur: 40, tier: 2, owner: null }); later(null, 40, () => { rawHit(null, s, 10, 20, { status: 'frost', frost: 25, knock: 0.5 }); for (let i = 0; i < 12; i++) burst(-W.aw / 2 + i * W.aw / 12, y, '#e8f8ff', 2, 3, 0.4, 20); }); } } });
      }
      break;
    case 3:
      for (let i = 0; i < 3; i++) zoneAt(rand(1.6, 2.4), { pct: 4, tick: 45, status: 'burn', col: '#ff5a10', alpha: 0.6, kind: 'lava' });
      if (deep) W.zones.push({ shape: circ(0, 0, 0.1), alpha: 0, kind: 'meteor', update(z) { if (z.t % 240 === 60) { const q = rndNear(P.x, P.y, 5); W.decals.push({ shape: circ(q.x, q.y, 1.5), t: 0, dur: 45, tier: 2, owner: null }); later(null, 45, () => { rawHit(null, circ(q.x, q.y, 1.5), 12, 5, { status: 'burn' }); burst(q.x, q.y, '#ff8a2e', 14, 6, 2, 30); fireZone(q.x, q.y, 1.2, 240, 3, null); }); } } });
      break;
    case 4:
      for (let i = 0; i < 3; i++) { const q = freeSpot(3); spawnCoral(q.x, q.y); }
      if (deep) for (const [y, s] of [[-W.ah / 4, 1], [W.ah / 4, -1]]) W.zones.push({ shape: rect(-W.aw / 2, y, 0, W.aw, 3), push: { x: 2 * s, y: 0 }, col: '#2a7090', alpha: 0.18, kind: 'current', sign: s, update(z) { if (z.t % 1200 === 0) { z.sign = -z.sign; z.push.x = 2 * z.sign; } } });
      break;
  }
  spawnWave();
}
function spawnWave() {
  const n = W.waves.shift(); if (!n) return;
  const deep = RUN.stage >= 11;
  for (let i = 0; i < n; i++) {
    const q = freeSpot(7);
    const kindIdx = Math.random() < 0.6 ? 0 : 1;
    const elite = deep && Math.random() < 0.35;
    const m = makeMob(RUN.map, kindIdx, elite, q.x, q.y, deep);
    W.mobs.push(m); W.pending--;
    burst(q.x, q.y, '#ffffff', 8, 3, 0.4, 20);
  }
}
function roomLogic() {
  if (W.intro) W.intro.t++;
  if (W.flash > 0) W.flash--;
  for (const c of W.edgeCues) c.t++; W.edgeCues = W.edgeCues.filter((c) => c.t < c.life);
  if (P.dead) { W.endT++; if (W.endT === 90) showDeath(); return; }
  if (W.kind === 'room' && !W.cleared) {
    if (W.mobs.length === 0) { if (W.waves.length) spawnWave(); else roomCleared(); }
  }
  const b = W.boss;
  if (b && b.dead && !W.cleared) {
    if (b.deadT === 100) {
      W.mobs = [];
      if (W.kind === 'mini') { W.pickups.push({ x: b.x, y: b.y, mat: MINI_MATS[RUN.map], n: 1, t: 0 }); roomCleared(); }
      else { W.cleared = true; showResults(); }
    }
  }
  if (W.portal && !P.dead && dist(P.x, P.y, W.portal.x, W.portal.y) < 1.4) { const p = W.portal; W.portal = null; nextStage(); }
}
function roomCleared() {
  W.cleared = true;
  W.portal = { x: 0, y: -W.ah / 2 + 2, label: RUN.stage === 9 ? 'Mini-Boss ▲' : RUN.stage === 19 ? 'Đại Boss ▲' : 'Màn kế tiếp ▲' };
  floatText(P.x, P.y, 'Đã dọn sạch!', '#9fffb0', 18, 2.6);
  W.hitboxes = []; W.projs = []; W.decals = []; W.zones = W.zones.filter((z) => !z.pct || z.kind === 'lava');
}
function nextStage() {
  const s = RUN.stage;
  if (TALENT_STAGES.has(s) && !RUN.picked[s]) { RUN.picked[s] = true; showTalents(() => loadStage(s + 1)); return; }
  loadStage(s + 1);
}
function playerDie() {
  if (P.dead) return; P.dead = true; P.state = 'free'; shake(14);
  floatText(P.x, P.y, 'Ngã xuống...', '#ff8a8a', 22, 3);
}

// ---------------- vòng lặp ----------------
function updateCamera() {
  // boss đang bay: lùi máy quay và nâng khung hình để thấy cả rồng trên trời lẫn bóng dưới đất
  const bz = W.boss && !W.boss.dead && !W.boss.offscreen ? W.boss.z || 0 : 0; cam.airZ = lerp(cam.airZ || 0, bz, 0.1);
  const S0 = Math.min(VW / cam.viewW, VH / (cam.viewW * 0.66 * K)) / (1 + cam.airZ * 0.045);
  cam.S = S0;
  const [mx, my] = S2W(input.mx, input.my);
  let tx = P.x + clamp((mx - P.x) * 0.15, -2.5, 2.5), ty = P.y + clamp((my - P.y) * 0.15, -2, 2);
  const hw = VW / 2 / cam.S, hh = VH / 2 / (cam.S * K);
  const bx = Math.max(0, W.aw / 2 - hw + 3), by = Math.max(0, W.ah / 2 - hh + 4);
  tx = clamp(tx, -bx, bx); ty = clamp(ty, -by - 1, Math.max(-by - 1, by - 2));
  if (cam.airZ > 0.2) { const bb = W.boss; tx = lerp(tx, (tx + bb.x) / 2, Math.min(1, cam.airZ / 4)); ty = lerp(ty, (ty + bb.y) / 2, Math.min(1, cam.airZ / 4)) - cam.airZ * 0.75; }
  cam.x = lerp(cam.x, tx, 0.12); cam.y = lerp(cam.y, ty, 0.12);
  if (cam.shake > 0) { cam.sx = rand(-1, 1) * cam.shake; cam.sy = rand(-1, 1) * cam.shake; cam.shake *= 0.85; if (cam.shake < 0.3) cam.shake = 0; } else { cam.sx = cam.sy = 0; }
  cam.sx += cam.kx; cam.sy += cam.ky; cam.kx *= -0.55; cam.ky *= -0.55; if (Math.abs(cam.kx) < 0.2) cam.kx = 0; if (Math.abs(cam.ky) < 0.2) cam.ky = 0;
}
function tick() {
  if (SCENE === 'game') {
    if (keyP('Escape')) { if (PAUSED) { if (UI.kind === 'pause') resume(); } else if (!P.dead && !UI.modal) pause(); }
    if (keyP('KeyH')) DEBUG.hitbox = !DEBUG.hitbox;
    if (!PAUSED) {
      if (hitStop > 0) { hitStop--; }
      else {
        W.time++;
        updateZones();
        updatePlayer(P);
        for (const m of W.mobs) if (m.hp > 0) updateMob(m);
        W.mobs = W.mobs.filter((m) => m.hp > 0);
        if (W.boss) updateBoss(W.boss);
        for (const t of W.timers) { t.f--; }
        const due = W.timers.filter((t) => t.f <= 0); W.timers = W.timers.filter((t) => t.f > 0); due.forEach((t) => t.fn());
        updateHitboxes(); updateProjs(); updatePProjs(); updateDecals(); updateObstacles(); updatePickups(); updateFx();
        roomLogic();
      }
      updateCamera();
    }
  }
  clearPressed();
}
let lastT = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(100, now - lastT); lastT = now; acc += dt;
  let n = 0; while (acc >= 1000 / 60 && n < 5) { acc -= 1000 / 60; tick(); n++; }
  if (n >= 5) acc = 0;
  try { render2(); } catch (e) { console.error(e); }
}

// ---------------- giao diện (DOM) ----------------
function hideUI() { UI.el.innerHTML = ''; UI.el.style.display = 'none'; UI.modal = false; }
function showUI(html, modal = true, kind = '') { UI.el.innerHTML = html; UI.el.style.display = 'flex'; UI.modal = modal; UI.kind = kind; }
function matCount(k) { return SAVE.mats[k] || 0; }
function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function showLobbyOld() {
  SCENE = 'lobby'; RUN = null; PAUSED = false;
  const eq = SAVE.equip;
  const maps = MAPS.map((m, i) => {
    const open = i < SAVE.unlocked;
    const mini = BOSSDEF[m.mini], apex = BOSSDEF[m.apex];
    return `<div class="card ${open ? '' : 'locked'}">
      <div class="ct">${i + 1}. ${m.name}</div>
      <div class="cs">Mini-Boss: ${mini.name} · Đại Boss: ${apex.name}</div>
      ${open ? `<div class="row"><button class="pri" onclick="startRun(${i})">Đi săn 20 màn</button><button onclick="startRun(${i},'mini')">Vào Mini-Boss</button><button onclick="startRun(${i},'apex')">Vào Đại Boss</button></div>` : '<div class="cs">🔒 Hạ Đại Boss map trước để mở</div>'}
    </div>`;
  }).join('');
  const wsel = Object.entries(WEAPONS).map(([k, w]) => `<option value="${k}" ${eq.weapon === k ? 'selected' : ''}>${w.name} (${DMG_TYPES[w.type]})</option>`).join('');
  const tsel = SAVE.owned[eq.weapon].map((t) => `<option value="${t}" ${eq.tier[eq.weapon] === t ? 'selected' : ''}>Bậc ${t} · ${TIER_NAMES[t]} · ATK ${WEAPONS[eq.weapon].atk[t]}${TIER_ELEM[t] ? ' · ' + EL_NAMES[TIER_ELEM[t]] : ''}</option>`).join('');
  const asel = SAVE.owned.armor.map((t) => `<option value="${t}" ${eq.armor === t ? 'selected' : ''}>${ARMORS[t].name} · DEF ${ARMORS[t].def} · ${ARMORS[t].skill}</option>`).join('');
  const forge = [];
  for (const k of [...Object.keys(WEAPONS), 'armor']) {
    const own = SAVE.owned[k]; const next = Math.max(...own) + 1; if (next > 5) continue;
    const rec = recipeFor(next); const ok = rec.every(([m, n]) => matCount(m) >= n);
    const nm = k === 'armor' ? ARMORS[next].name : `${WEAPONS[k].name} ${TIER_NAMES[next]}`;
    forge.push(`<div class="frow"><div><b>${nm}</b> <span class="cs">(bậc ${next})</span><div class="cs">${rec.map(([m, n]) => `<span class="${matCount(m) >= n ? 'ok' : 'no'}">${m} ${matCount(m)}/${n}</span>`).join(' · ')}</div></div><button ${ok ? '' : 'disabled'} onclick="craft('${k}',${next})">Rèn</button></div>`);
  }
  const meals = MEALS.map((m, i) => { const have = matCount(MAPS[m.map].common); return `<label class="meal ${have >= 2 ? '' : 'dim'}"><input type="radio" name="meal" ${SAVE.meal === i ? 'checked' : ''} ${have >= 2 ? '' : 'disabled'} onchange="pickMeal(${i})"> <b>${m.name}</b> — ${m.desc} <span class="cs">(2 ${MAPS[m.map].common}, có ${have})</span></label>`; }).join('');
  const mats = Object.entries(SAVE.mats).filter(([, v]) => v > 0).map(([k, v]) => `<span class="mat">${esc(k)} ×${v}</span>`).join('') || '<span class="cs">Chưa có nguyên liệu. Đi săn để kiếm!</span>';
  showUI(`<div class="lobby">
    <div class="hdr"><div><div class="title">SẢNH THỢ SĂN</div><div class="cs">Prototype GDD · Top-down Action Roguelike × Monster Hunter</div></div>
      <div class="dbg">
        <label><input type="checkbox" ${DEBUG.dmgMul > 1 ? 'checked' : ''} onchange="DEBUG.dmgMul=this.checked?3:1"> Sát thương ×3</label>
        <label><input type="checkbox" ${DEBUG.god ? 'checked' : ''} onchange="DEBUG.god=this.checked"> Bất tử</label>
        <label><input type="checkbox" ${DEBUG.hitbox ? 'checked' : ''} onchange="DEBUG.hitbox=this.checked"> Hitbox (H)</label>
        <label><input type="checkbox" ${UI.colorblind ? 'checked' : ''} onchange="UI.colorblind=this.checked"> Hoa văn mù màu</label>
        <button onclick="dbgUnlock()">Mở mọi map</button><button onclick="dbgMats()">+5 mỗi nguyên liệu</button><button onclick="dbgReset()">Xóa dữ liệu</button>
      </div></div>
    <div class="cols">
      <div class="col"><h3>Đi săn</h3>${maps}</div>
      <div class="col"><h3>Trang bị</h3>
        <div class="fld">Vũ khí <select onchange="setWeapon(this.value)">${wsel}</select></div>
        <div class="fld">Bậc <select onchange="setTier(+this.value)">${tsel}</select></div>
        <div class="cs">${WEAPONS[eq.weapon].desc}</div>
        <div class="fld">Giáp <select onchange="setArmor(+this.value)">${asel}</select></div>
        <h3>Lò rèn</h3>${forge.join('') || '<div class="cs">Đã rèn tối đa.</div>'}
      </div>
      <div class="col"><h3>Bếp (1 món cho chuyến tới)</h3>${meals}
        <label class="meal"><input type="radio" name="meal" ${SAVE.meal == null ? 'checked' : ''} onchange="pickMeal(null)"> Không ăn</label>
        <h3>Kho nguyên liệu</h3><div class="mats">${mats}</div>
        <h3>Điều khiển</h3><div class="cs">WASD di chuyển · Chuột ngắm · Bấm/giữ chuột trái đánh & nạp · Space / Shift / chuột phải lướt (bất tử f2–13) · E kỹ năng vũ khí · Q uống thuốc · H hiện hitbox · Esc tạm dừng</div>
      </div>
    </div></div>`, false);
}
function setWeapon(k) { SAVE.equip.weapon = k; SAVE.equip.tier[k] = Math.max(...SAVE.owned[k]); persist(); showLobby(); }
function setTier(t) { SAVE.equip.tier[SAVE.equip.weapon] = t; persist(); showLobby(); }
function setArmor(t) { SAVE.equip.armor = t; persist(); showLobby(); }
function pickMeal(i) { SAVE.meal = i; persist(); }
function craft(k, tier) {
  const rec = recipeFor(tier); if (!rec.every(([m, n]) => matCount(m) >= n)) return;
  rec.forEach(([m, n]) => { SAVE.mats[m] -= n; });
  SAVE.owned[k].push(tier);
  if (k === 'armor') SAVE.equip.armor = tier; else { SAVE.equip.weapon = k; SAVE.equip.tier[k] = tier; }
  persist(); showLobby();
}
function dbgUnlock() { SAVE.unlocked = 5; persist(); showLobby(); }
function dbgMats() { for (let i = 0; i < 5; i++) { for (const m of [...RECIPE_MATS[i], MINI_MATS[i], MAPS[i].common]) SAVE.mats[m] = (SAVE.mats[m] || 0) + 5 + (m === MAPS[i].common ? 5 : 0); } persist(); showLobby(); }
function dbgReset() { if (!confirmReset()) return; SAVE = defaultSave(); persist(); showLobby(); }
let resetArmed = 0; function confirmReset() { const now = Date.now(); if (now - resetArmed < 3000) return true; resetArmed = now; const b = [...document.querySelectorAll('.dbg button')].find((x) => x.textContent.includes('Xóa')); if (b) b.textContent = 'Bấm lần nữa để xóa'; return false; }

function showTalents(after) {
  PAUSED = true;
  const opts = shuffle(TALENTS.filter((t) => !RUN.talents.includes(t.id) || t.id === 'potion')).slice(0, 3);
  window._talentPick = (id) => { RUN.talents.push(id); refreshStats(); if (id === 'potion') P.potions += 0; hideUI(); PAUSED = false; after(); };
  showUI(`<div class="modal"><div class="title">Chọn Talent</div><div class="cs">Hiệu lực đến hết chuyến đi săn này</div>
    <div class="row">${opts.map((t) => `<button class="tal" onclick="_talentPick('${t.id}')"><b>${t.name}</b><br><span>${t.desc}</span></button>`).join('')}</div></div>`);
}
function addMats(dst, src) { for (const [k, v] of Object.entries(src)) dst[k] = (dst[k] || 0) + v; }
function showResults() {
  const b = W.boss, k = RUN.map, def = b.def;
  const rewards = {};
  const add = (m, n = 1) => { rewards[m] = (rewards[m] || 0) + n; };
  const brkParts = b.parts.filter((p) => p.brk);
  const roll = () => { const r = Math.random(); if (r < 0.6) add(BOSS_COMMON[k]); else if (r < 0.9) add(pick(brkParts).mat); else add(GEMS[k]); };
  for (let i = 0; i < 3; i++) roll();
  for (const p of b.parts) if (p.broken) { add(p.mat); roll(); }
  addMats(SAVE.mats, RUN.mats); addMats(SAVE.mats, rewards);
  const firstKill = !SAVE.kills[def.en]; SAVE.kills[def.en] = (SAVE.kills[def.en] || 0) + 1;
  if (k + 1 >= SAVE.unlocked && k + 1 < 5) SAVE.unlocked = k + 2;
  persist();
  PAUSED = true;
  const list = (o) => Object.entries(o).map(([m, n]) => `<span class="mat">${esc(m)} ×${n}</span>`).join('') || '<span class="cs">Không có</span>';
  showUI(`<div class="modal"><div class="title">ĐÃ HẠ ${def.name.toUpperCase()}</div>
    <div class="cs">Bộ phận đã phá: ${b.parts.filter((p) => p.broken).map((p) => p.name).join(', ') || 'không có'}</div>
    <h3>Phần thưởng săn</h3><div class="mats">${list(rewards)}</div>
    <h3>Nhặt được trong chuyến</h3><div class="mats">${list(RUN.mats)}</div>
    ${k + 1 < 5 && firstKill ? `<div class="ok">Đã mở khóa map ${k + 2}: ${MAPS[k + 1].name}</div>` : ''}
    <div class="row"><button class="pri" onclick="hideUI();showLobby()">Về sảnh</button></div></div>`);
}
function showDeath() {
  const kept = {};
  for (const [m, n] of Object.entries(RUN.mats)) if (MAPS.some((q) => q.common === m)) kept[m] = Math.floor(n / 2);
  addMats(SAVE.mats, kept); persist();
  PAUSED = true;
  showUI(`<div class="modal"><div class="title">THẤT BẠI</div><div class="cs">Ngã ở màn ${RUN.stage}/20. Giữ lại 50% nguyên liệu quái thường, mất nguyên liệu Boss của chuyến này.</div>
    <div class="mats">${Object.entries(kept).map(([m, n]) => `<span class="mat">${esc(m)} ×${n}</span>`).join('') || '<span class="cs">Không có</span>'}</div>
    <div class="row"><button class="pri" onclick="retryStage()">Thử lại màn này (debug)</button><button onclick="hideUI();showLobby()">Về sảnh</button></div></div>`);
}
function retryStage() { P = makePlayer(buildStats(SAVE, RUN.talents, RUN.meal)); hideUI(); PAUSED = false; loadStage(RUN.stage); }
function pause() {
  PAUSED = true;
  showUI(`<div class="modal"><div class="title">TẠM DỪNG</div>
    <div class="row"><button class="pri" onclick="resume()">Tiếp tục</button><button onclick="abandon()">Bỏ chuyến, về sảnh</button></div>
    <div class="dbg" style="margin-top:12px"><label><input type="checkbox" ${DEBUG.dmgMul > 1 ? 'checked' : ''} onchange="DEBUG.dmgMul=this.checked?3:1"> Sát thương ×3</label><label><input type="checkbox" ${DEBUG.god ? 'checked' : ''} onchange="DEBUG.god=this.checked"> Bất tử</label><label><input type="checkbox" ${DEBUG.hitbox ? 'checked' : ''} onchange="DEBUG.hitbox=this.checked"> Hitbox</label><label><input type="checkbox" ${UI.colorblind ? 'checked' : ''} onchange="UI.colorblind=this.checked"> Hoa văn mù màu</label></div></div>`, true, 'pause');
}
function resume() { hideUI(); PAUSED = false; }
function abandon() { hideUI(); showDeath(); }

// ---------------- khởi động ----------------

