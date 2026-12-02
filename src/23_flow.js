// =====================================================================
//  LUỒNG GAME MỚI
//  Màn hình chính → Trại Săn (đi lại được: thợ rèn, bếp, kho, bù nhìn, Cổng Săn)
//  1 chuyến = 20 màn: khu ngẫu nhiên A (màn 1–10, Mini-Boss của A ở màn 10)
//  → khu ngẫu nhiên B khác A (màn 11–20, Đại Boss của B ở màn 20).
//  Sức mạnh quái/boss theo "Cấp nguy hiểm" chọn ở cổng, không theo khu.
// =====================================================================
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
const RANK_NAMES = ['Tân Binh', 'Thợ Săn', 'Lão Luyện', 'Bậc Thầy', 'Huyền Thoại'];
function diffMap(idx, rank) { const m = Object.create(MAPS[idx]); if (rank != null) { const R = MAPS[rank]; m.stdHP = R.stdHP; m.dps = R.dps; m.stdDEF = R.stdDEF; } return m; }
function mixHex(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }

// ---------------- chuyến săn ----------------
startRun = function (mapIdx, jump, opt = {}) {
  const fixed = typeof mapIdx === 'number';
  const A = fixed ? mapIdx : randi(0, MAPS.length - 1);
  const B = opt.mapB != null ? opt.mapB : fixed ? mapIdx : pick(MAPS.map((_, i) => i).filter((i) => i !== A));
  const rank = opt.rank != null ? opt.rank : fixed ? mapIdx : 0;
  const meal = SAVE.meal;
  if (meal != null) { const M = MEALS[meal]; const k = MAPS[M.map].common; if ((SAVE.mats[k] || 0) >= 2) SAVE.mats[k] -= 2; else SAVE.meal = null; }
  const extra = SAVE.extraPot || 0; SAVE.extraPot = 0;
  RUN = { maps: [A, B], map: A, rank, stage: 1, talents: [], meal: SAVE.meal, mats: {}, picked: {} };
  SAVE.meal = null; persist();
  P = makePlayer(buildStats(SAVE, [], RUN.meal)); P.potions += extra; P.st.potions += extra;
  SCENE = 'game'; PAUSED = false; hideUI(); HUBW.panel = null;
  if (jump === 'mini') RUN.stage = 10; else if (jump === 'apex') RUN.stage = 20; else if (typeof jump === 'number') RUN.stage = clamp(Math.round(jump), 1, 20);
  loadStage(RUN.stage);
};
const _loadStageF = loadStage;
loadStage = function (n) {
  if (RUN && RUN.maps) RUN.map = RUN.maps[n >= 11 ? 1 : 0];
  _loadStageF(n);
  if (!RUN) return;
  W.map = diffMap(RUN.map, RUN.rank);
  if (RUN.maps && (n === 1 || n === 11)) {
    const m = MAPS[RUN.map];
    W.intro = n === 1
      ? { title: m.name, sub: `Khu săn 1/2 · Mini-Boss ${BOSSDEF[m.mini].name} chờ ở màn 10`, t: 0 }
      : { title: 'Khu mới · ' + m.name, sub: `Khu săn 2/2 · Đại Boss ${BOSSDEF[m.apex].name} chờ ở màn 20`, t: 0 };
  }
};
// quái thường và boss mạnh theo cấp nguy hiểm, không theo khu
const _makeMobF = makeMob;
makeMob = function (mapIdx, kindIdx, elite, x, y, depth) {
  const m = _makeMobF(mapIdx, kindIdx, elite, x, y, depth);
  if (RUN && RUN.rank != null) { const k = MAPS[RUN.rank].dps / MAPS[mapIdx].dps; m.hp *= k; m.maxHp *= k; }
  return m;
};
const _makeBossF = makeBoss;
makeBoss = function (key, x, y) {
  const b = _makeBossF(key, x, y), d = b.def;
  if (RUN && RUN.rank != null && d.map != null && d.map !== RUN.rank) {
    const keys = d.apex ? APEX_KEYS : MINI_KEYS, k = BOSSDEF[keys[RUN.rank]].hp / d.hp;
    b.hp *= k; b.maxHp *= k; b.flinchThr *= k; for (const p of b.parts) p.bhp *= k;
  }
  return b;
};
const _roomClearedF = roomCleared;
roomCleared = function () {
  _roomClearedF();
  if (W.portal && RUN && RUN.maps && RUN.stage === 10) W.portal.label = 'Sang khu săn mới ▲';
};
const _drawHUDF = drawHUD;
drawHUD = function () {
  if (W.kind === 'hub') return drawHubHUD();
  _drawHUDF();
  if (RUN && RUN.maps) text(`Khu ${RUN.stage >= 11 ? 2 : 1}/2 · Cấp nguy hiểm ${ROMAN[RUN.rank]} · ${RANK_NAMES[RUN.rank]}`, 16, RUN.talents.length ? 82 : 64, { size: 12, stroke: '#000', color: '#c9b8ff' });
};
showResults = function () {
  const b = W.boss, k = RUN.map, def = b.def;
  const rewards = {};
  const add = (m, n = 1) => { rewards[m] = (rewards[m] || 0) + n; };
  const brkParts = b.parts.filter((p) => p.brk);
  const roll = () => { const r = Math.random(); if (r < 0.6) add(BOSS_COMMON[k]); else if (r < 0.9) add(pick(brkParts).mat); else add(GEMS[k]); };
  for (let i = 0; i < 3; i++) roll();
  for (const p of b.parts) if (p.broken) { add(p.mat); roll(); }
  addMats(SAVE.mats, RUN.mats); addMats(SAVE.mats, rewards);
  SAVE.kills[def.en] = (SAVE.kills[def.en] || 0) + 1;
  const R = RUN.rank != null ? RUN.rank : k; let unlock = '';
  if (R + 1 >= SAVE.unlocked && R + 1 < 5) { SAVE.unlocked = R + 2; unlock = `Đã mở Cấp nguy hiểm ${ROMAN[R + 1]} · ${RANK_NAMES[R + 1]}`; }
  persist();
  PAUSED = true;
  const list = (o) => Object.entries(o).map(([m, n]) => `<span class="mat">${esc(m)} ×${n}</span>`).join('') || '<span class="cs">Không có</span>';
  const route = RUN.maps ? `<div class="cs">${MAPS[RUN.maps[0]].name} (Mini-Boss ${BOSSDEF[MAPS[RUN.maps[0]].mini].name}) → ${MAPS[RUN.maps[1]].name} · Cấp ${ROMAN[R]}</div>` : '';
  showUI(`<div class="modal"><div class="title">ĐÃ HẠ ${def.name.toUpperCase()}</div>${route}
    <div class="cs">Bộ phận đã phá: ${b.parts.filter((p) => p.broken).map((p) => p.name).join(', ') || 'không có'}</div>
    <h3>Phần thưởng săn</h3><div class="mats">${list(rewards)}</div>
    <h3>Nhặt được trong chuyến</h3><div class="mats">${list(RUN.mats)}</div>
    ${unlock ? `<div class="ok" style="margin-top:10px">${unlock}</div>` : ''}
    <div class="row"><button class="pri big" onclick="hideUI();enterHub()">Về trại</button></div></div>`);
};
showDeath = function () {
  const kept = {};
  for (const [m, n] of Object.entries(RUN.mats)) if (MAPS.some((q) => q.common === m)) kept[m] = Math.floor(n / 2);
  addMats(SAVE.mats, kept); persist();
  PAUSED = true;
  showUI(`<div class="modal"><div class="title">THẤT BẠI</div><div class="cs">Ngã ở màn ${RUN.stage}/20 · ${MAPS[RUN.map].name}. Giữ lại 50% nguyên liệu quái thường, mất nguyên liệu Boss của chuyến này.</div>
    <div class="mats">${Object.entries(kept).map(([m, n]) => `<span class="mat">${esc(m)} ×${n}</span>`).join('') || '<span class="cs">Không có</span>'}</div>
    <div class="row"><button class="pri big" onclick="hideUI();enterHub()">Về trại</button><button onclick="retryStage()">Thử lại màn này (thử nghiệm)</button></div></div>`);
};
const _pauseF = pause;
pause = function () {
  if (W.kind === 'hub') return hubMenu();
  _pauseF();
  const b = [...UI.el.querySelectorAll('button')].find((x) => x.textContent.includes('về sảnh')); if (b) b.textContent = 'Bỏ chuyến, về trại';
};
resume = function () { hideUI(); PAUSED = false; HUBW.panel = null; };
const _musicUpdateF = musicUpdate;
musicUpdate = function (force) {
  if (SCENE === 'game' && W.kind === 'hub') { const s = SCENE; SCENE = 'camp'; try { _musicUpdateF(force); } finally { SCENE = s; } return; }
  return _musicUpdateF(force);
};

// ---------------- MÀN HÌNH CHÍNH ----------------
function showTitle() {
  SCENE = 'title'; RUN = null; PAUSED = false; HUBW.panel = null;
  showUI(`<div class="tscr">
    <div class="tbox">
      <div class="tlogo"><span class="t1">APEX</span><span class="t2">HUNT</span></div>
      <div class="tsub">TRẠI SĂN</div>
      <p class="ttag">Săn quái vật khổng lồ. Mỗi chuyến 20 màn qua hai khu săn ngẫu nhiên, Mini-Boss ở màn 10, Đại Boss ở màn 20.</p>
      <button class="pri big tstart" onclick="titleStart()">BẮT ĐẦU</button>
      <div class="thint">hoặc nhấn Enter</div>
      <div class="topts"><button onclick="soundToggle();showTitle()">${SFX.on ? '🔊 Âm thanh: Bật' : '🔇 Âm thanh: Tắt'}</button><button onclick="GL.flat=!GL.flat;store.set('apex_gfx2d',GL.flat);showTitle()">🎨 Đồ họa: ${GL.flat ? '2D (nhẹ)' : '3D'}</button></div>
    </div></div>`, false, 'title');
  musicUpdate(true);
}
function titleStart() {
  try { audioInit(); } catch (e) { }
  if (typeof SFX !== 'undefined' && SFX.portal) try { SFX.portal(); } catch (e) { }
  enterHub();
}
window.addEventListener('keydown', (e) => { if (SCENE === 'title' && (e.code === 'Enter' || e.code === 'NumpadEnter')) titleStart(); });

// ---------------- TRẠI SĂN (đi lại được) ----------------
const HUBW = { panel: null, near: null, rank: null, smith: null, smithT: 0, smoke: [], steam: [], scroll: 0 };
const HUB_MAP = Object.assign(Object.create(MAPS[0]), { name: 'Trại Săn', en: 'Hunter Camp' });
const HUB_ST = [
  { id: 'gate', name: 'Cổng Săn', verb: 'Xuất chinh', x: 0, y: -8.0, reach: 4.4, ty: 7.6, col: '#7affe0' },
  { id: 'forge', name: 'Lò Rèn', verb: 'Rèn vũ khí và giáp', x: -9.0, y: -1.8, reach: 3.8, ty: 3.9, col: '#ffb060' },
  { id: 'kitchen', name: 'Bếp Trại', verb: 'Nấu món · pha thuốc', x: 9.4, y: -2.4, reach: 3.3, ty: 3.6, col: '#ffd27a' },
  { id: 'store', name: 'Kho Đồ', verb: 'Xem nguyên liệu', x: 9.6, y: 4.6, reach: 2.9, ty: 2.0, col: '#e0c070' },
];
const HUB_LANTERNS = [[-5.4, -4.4], [5.4, -4.4], [-5.4, 7.0], [5.4, 7.0]];
function smithStats() {
  const S = JSON.parse(JSON.stringify(SAVE)); gearMigrate(S);
  S.equip.weapon = 'hm'; S.equip.wn = Object.assign({}, S.equip.wn, { hm: 'hoa2' }); S.equip.an = 'tho2';
  return buildStats(S, [], null);
}
function enterHub() {
  hideUI(); SCENE = 'game'; RUN = null; PAUSED = false; HUBW.panel = null;
  resetWorld(); W.kind = 'hub'; W.map = HUB_MAP; W.aw = 30; W.ah = 22; W.stage = 0; W.chest = null; W.runMats = {}; cam.viewW = 24;
  makeDeco();
  P = makePlayer(buildStats(SAVE, [], SAVE.meal)); P.x = 0; P.y = 7.6; P.face = -Math.PI / 2; P.energy = 100;
  const ob = (o) => addObstacle(Object.assign({ hp: 0, solid: true, blocksProj: true }, o));
  // cổng
  ob({ kind: 'hubgate', x: 0, y: -8.0, r: 0.1, solid: false, blocksProj: false });
  for (const x of [-3.4, 3.4]) ob({ kind: 'inv', x, y: -8.0, r: 1.15 });
  for (const x of [-1.9, 0, 1.9]) ob({ kind: 'inv', x, y: -8.6, r: 1.0 });
  // lò rèn
  ob({ kind: 'hubforge', x: -9.6, y: -3.2, r: 1.7 });
  ob({ kind: 'anvil', x: -7.6, y: -1.0, r: 0.55 });
  ob({ kind: 'npc', x: -8.9, y: -0.5, r: 0.45 });
  ob({ kind: 'rack', x: -12.2, y: -0.6, r: 0.7 });
  ob({ kind: 'quench', x: -11.2, y: -1.7, r: 0.45 });
  // bếp
  ob({ kind: 'hubkitchen', x: 9.6, y: -4.2, r: 1.6 });
  ob({ kind: 'cauldron', x: 9.4, y: -2.2, r: 0.8 });
  // kho
  ob({ kind: 'hubchest', x: 9.6, y: 4.6, r: 0.95 });
  ob({ kind: 'crate', x: 11.3, y: 3.9, r: 0.7, s: 1.1 });
  ob({ kind: 'crate', x: 11.1, y: 5.6, r: 0.55, s: 0.85 });
  ob({ kind: 'barrel', x: 8.0, y: 5.5, r: 0.45 });
  // lửa trại + ghế gỗ
  ob({ kind: 'hubfire', x: 0, y: 2.0, r: 0.8, light: 0 });
  ob({ kind: 'log', x: -2.3, y: 2.6, r: 0.5, a: 0.5 });
  ob({ kind: 'log', x: 2.3, y: 2.6, r: 0.5, a: -0.5 });
  ob({ kind: 'log', x: 0, y: 4.4, r: 0.5, a: 0 });
  // bù nhìn tập
  ob({ kind: 'dummy', x: -9.0, y: 5.2, r: 0.5, hp: 1e9, maxHp: 1e9, col: '#c8a85a', blocksProj: true, wob: 0, update: (o) => { if (o.hp < 1e9) { const d = 1e9 - o.hp; floatText(o.x + rand(-0.3, 0.3), o.y, fmt(d), d > 120 ? '#ffb04a' : '#ffe8a0', d > 120 ? 20 : 15, 2.3); o.wob = 14; o.hp = 1e9; } if (o.wob > 0) o.wob--; } });
  // đèn lồng, lều
  for (const [x, y] of HUB_LANTERNS) ob({ kind: 'lantern', x, y, r: 0.22 });
  ob({ kind: 'tent', x: -12.2, y: -8.8, r: 1.8, c: '#6a4e34' });
  ob({ kind: 'tent', x: 12.4, y: -8.6, r: 1.8, c: '#5a4a3e' });
  HUBW.smith = makePlayer(smithStats()); HUBW.smith.x = -8.9; HUBW.smith.y = -0.5; HUBW.smith.face = angTo(-8.9, -0.5, -7.6, -1.0);
  W.intro = { title: 'Trại Săn', sub: 'Chuẩn bị ở thợ rèn và bếp, rồi bước qua Cổng Săn', t: 0 };
  cam.x = P.x; cam.y = P.y;
  musicUpdate(true);
}
showLobby = function () {
  if (SCENE === 'game' && W.kind === 'hub' && HUBW.panel) return HUBW.panel === 'menu' ? hubMenu() : renderPanel();
  enterHub();
};
// máy quay trại: được nâng lên khi lại gần cổng để thấy trọn vòm cổng
const _updateCameraF = updateCamera;
updateCamera = function () {
  if (W.kind !== 'hub') return _updateCameraF();
  cam.airZ = 0; cam.S = Math.min(VW / cam.viewW, VH / (cam.viewW * 0.66 * K));
  const lift = clamp((-P.y - 1) / 5, 0, 1) * 4.8;
  const tx = clamp(P.x, -5.5, 5.5), ty = clamp(P.y - lift, -10.5, 4.5);
  cam.x = lerp(cam.x, tx, 0.1); cam.y = lerp(cam.y, ty, 0.1);
  cam.sx = cam.sy = 0; cam.shake = 0; cam.kx = cam.ky = 0;
};
function hubNear() {
  let best = null, bd = 1e9;
  for (const s of HUB_ST) { const d = dist(P.x, P.y, s.x, s.y) - s.reach; if (d < 0 && d < bd) { bd = d; best = s; } }
  return best;
}
const _updatePlayerF = updatePlayer;
updatePlayer = function (p) {
  if (W.kind === 'hub' && p === P && !PAUSED) {
    HUBW.near = hubNear();
    if (HUBW.near && (keyP('KeyF') || keyP('KeyE') || keyP('Enter'))) { input.pressed.KeyE = false; input.mdown = false; openPanel(HUBW.near.id); }
  }
  return _updatePlayerF(p);
};
const _roomLogicF = roomLogic;
roomLogic = function () {
  if (W.kind !== 'hub') return _roomLogicF();
  if (W.intro) W.intro.t++;
  P.hp = P.st.maxHp; P.energy = Math.max(P.energy || 0, 100); P.dead = false;
  for (const c of W.edgeCues) c.t++;
  // thợ rèn: nâng búa rồi đập xuống đe
  const s = HUBW.smith; if (s) {
    HUBW.smithT++; const ph = HUBW.smithT % 96;
    if (ph < 62) { s.state = 'charge'; s.charge = ph * 0.42; } else s.state = 'free';
    if (ph === 62) { for (let i = 0; i < 16; i++) { const a = rand(0, TAU), v = rand(2, 6); W.fx.push({ k: 'p', x: -7.55, y: -1.0, z: 1.05, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: rand(3, 8), col: pick(['#ffe08a', '#ffb04a', '#fff4c0']), t: 0, life: rand(18, 34), r: 0.04 }); } if (dist(P.x, P.y, -7.6, -1) < 9) try { SFX.thud(0.25); } catch (e) { } }
  }
  if (W.time % 3 === 0) W.fx.push({ k: 'p', x: rand(-0.4, 0.4), y: 2.0 + rand(-0.2, 0.2), z: 0.8, vx: rand(-0.3, 0.3), vy: 0, vz: rand(4, 7), col: pick(['#ffb04a', '#ff8a2e', '#ffe08a']), t: 0, life: rand(30, 60), r: 0.035 });
};

// ---------------- vẽ trại ----------------
const SP = (x, y, z = 0) => W2S(x, y, z);
function poly(pts, fill, stroke, lw = 2) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
// khối hộp giả 3D: mặt trước (y lớn) + mặt trên
function box3(x, y, w, d, z0, z1, col, o = {}) {
  const x0 = x - w / 2, x1 = x + w / 2, yf = y + d / 2, yb = y - d / 2, line = o.line || darkHex(col, 0.72);
  const front = [SP(x0, yf, z0), SP(x1, yf, z0), SP(x1, yf, z1), SP(x0, yf, z1)], top = [SP(x0, yf, z1), SP(x1, yf, z1), SP(x1, yb, z1), SP(x0, yb, z1)];
  poly(front, o.front || shade(col, -0.22), line, o.lw || 2);
  poly(top, o.top || shade(col, 0.1), line, o.lw || 2);
  return { front, top };
}
function flame(x, y, s, ph) {
  for (let i = 0; i < 3; i++) { const f = 0.75 + 0.25 * Math.sin(W.time * 0.35 + i * 2 + ph); const h = (1 - i * 0.26) * s * f * 2.2, w = (0.42 - i * 0.1) * s; ctx.fillStyle = ['#ff5a1a', '#ff9a2e', '#ffe08a'][i]; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x - w * 0.8, y - h * 0.6, x + Math.sin(W.time * 0.21 + i + ph) * w * 0.4, y - h); ctx.quadraticCurveTo(x + w * 0.8, y - h * 0.6, x + w, y); ctx.closePath(); ctx.fill(); }
}
function softGlow(sx, sy, R, col, a) { const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, R); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.fillRect(sx - R, sy - R, R * 2, R * 2); }
function gateCol() { const cs = HE_KEYS.map((k) => HE[k].col); const ph = (W.time * 0.004) % 5, i = Math.floor(ph), f = ph - i; return mixHex(cs[i], cs[(i + 1) % 5], f * f * (3 - 2 * f)); }

function drawHubGate(o) {
  const gy = o.y, S = cam.S, t = W.time, gc = gateCol();
  drawShadow(0.4, gy + 0.6, 5.5, 0.45);
  // bậc thềm
  box3(0, gy + 0.9, 7.0, 1.0, 0, 0.36, '#6a665c');
  box3(0, gy + 1.75, 8.0, 0.8, 0, 0.18, '#5c584f');
  // chân cột
  for (const x of [-3.4, 3.4]) box3(x, gy, 2.0, 2.0, 0, 0.7, '#4a463f');
  // cổng sáng
  const [cx, cyb] = SP(0, gy + 0.3, 0.36), [, cyt] = SP(0, gy + 0.3, 5.6), hw = 2.62 * S, rr = 1.3 * S;
  const open = () => { ctx.beginPath(); ctx.moveTo(cx - hw, cyb); ctx.lineTo(cx - hw, cyt + rr); ctx.quadraticCurveTo(cx - hw, cyt, cx - hw + rr, cyt); ctx.lineTo(cx + hw - rr, cyt); ctx.quadraticCurveTo(cx + hw, cyt, cx + hw, cyt + rr); ctx.lineTo(cx + hw, cyb); ctx.closePath(); };
  const mcy = (cyb + cyt) / 2, H = cyb - cyt;
  ctx.save(); open(); ctx.clip();
  let g = ctx.createRadialGradient(cx, mcy, 0, cx, mcy, H * 0.7); g.addColorStop(0, rgba(gc, 0.95)); g.addColorStop(0.35, rgba(darkHex(gc, 0.45), 0.9)); g.addColorStop(1, '#03070c'); ctx.fillStyle = g; ctx.fillRect(cx - hw, cyt, hw * 2, H);
  ctx.globalCompositeOperation = 'lighter';
  for (let arm = 0; arm < 4; arm++) {
    ctx.beginPath();
    for (let s = 0; s <= 1.0001; s += 0.04) { const a = s * 5.2 + t * 0.035 + (arm * TAU) / 4, r = (1 - s) * H * 0.62; const x = cx + Math.cos(a) * r * 0.78, y = mcy + Math.sin(a) * r * 0.62; s ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.strokeStyle = rgba(gc, 0.35); ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.strokeStyle = rgba(gc, 0.7); ctx.lineWidth = 2;
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - t * 0.01; runeGlyph(cx + Math.cos(a) * hw * 0.72, mcy + Math.sin(a) * H * 0.36, 7, i + 3); }
  for (let i = 0; i < 7; i++) { const x = cx + ((i * 0.31 + t * 0.002) % 1 - 0.5) * hw * 1.9; const gg = ctx.createLinearGradient(0, cyt, 0, cyb); gg.addColorStop(0, rgba(gc, 0)); gg.addColorStop(0.5, rgba(gc, 0.16)); gg.addColorStop(1, rgba(gc, 0)); ctx.fillStyle = gg; ctx.fillRect(x - 3, cyt, 6, H); }
  softGlow(cx, mcy, H * 0.35, '#ffffff', 0.25 + 0.1 * Math.sin(t * 0.06));
  ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; open(); ctx.strokeStyle = rgba(gc, 0.8); ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
  // cột đá chạm khắc
  for (const x of [-3.4, 3.4]) {
    const bx = box3(x, gy, 1.5, 1.5, 0.7, 5.6, '#5e5a52');
    const [fx0, fy0] = bx.front[0], [fx1] = bx.front[1], [, fyT] = bx.front[3];
    ctx.strokeStyle = 'rgba(20,16,12,0.55)'; ctx.lineWidth = 2; for (let k = 1; k < 6; k++) { const yy = fy0 + (fyT - fy0) * (k / 6); ctx.beginPath(); ctx.moveTo(fx0, yy); ctx.lineTo(fx1, yy); ctx.stroke(); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(gc, 0.55 + 0.25 * Math.sin(t * 0.05 + x)); ctx.lineWidth = 2.2;
    for (let k = 0; k < 4; k++) runeGlyph((fx0 + fx1) / 2, fy0 + (fyT - fy0) * (0.2 + k * 0.19), 8, k + (x > 0 ? 5 : 1)); ctx.restore();
    ctx.fillStyle = 'rgba(70,110,50,0.6)'; ctx.beginPath(); ctx.ellipse(fx0 + 6, fy0 - 8, 10, 22, 0.2, 0, TAU); ctx.fill();
    box3(x, gy, 1.9, 1.9, 5.6, 6.0, '#4e4a43');
  }
  // dầm ngang + trán cổng + sọ rồng
  box3(0, gy, 9.4, 1.8, 6.0, 7.0, '#5a564e');
  const [lx0, ly] = SP(-4.7, gy + 0.9, 7.0), [lx1] = SP(4.7, gy + 0.9, 7.0), [, apy] = SP(0, gy + 0.9, 8.3);
  poly([[lx0 + 10, ly], [lx1 - 10, ly], [cx + 1.6 * S, apy + 0.3 * S], [cx - 1.6 * S, apy + 0.3 * S]], '#4a463f', '#1e1a16', 2.5);
  const [, ly1] = SP(0, gy + 0.9, 6.0); ctx.strokeStyle = 'rgba(20,16,12,0.5)'; ctx.lineWidth = 2; for (let k = -3; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(cx + k * 1.3 * S, ly); ctx.lineTo(cx + k * 1.3 * S, ly1); ctx.stroke(); }
  // sọ
  const [sx, sy] = SP(0, gy + 0.95, 7.55), U = S;
  ctx.lineCap = 'round';
  for (const sd of [-1, 1]) { ctx.strokeStyle = '#2a2218'; ctx.lineWidth = 0.42 * U; ctx.beginPath(); ctx.moveTo(sx + sd * 0.5 * U, sy - 0.2 * U); ctx.bezierCurveTo(sx + sd * 1.6 * U, sy - 0.5 * U, sx + sd * 2.3 * U, sy - 1.2 * U, sx + sd * 2.0 * U, sy - 2.1 * U); ctx.stroke(); ctx.strokeStyle = '#d8ccae'; ctx.lineWidth = 0.28 * U; ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(sx - 0.75 * U, sy - 0.35 * U); ctx.quadraticCurveTo(sx, sy - 1.05 * U, sx + 0.75 * U, sy - 0.35 * U); ctx.lineTo(sx + 0.45 * U, sy + 0.55 * U); ctx.lineTo(sx, sy + 0.8 * U); ctx.lineTo(sx - 0.45 * U, sy + 0.55 * U); ctx.closePath(); ctx.fillStyle = '#e2d6b8'; ctx.fill(); ctx.strokeStyle = '#3a2e20'; ctx.lineWidth = 2.5; ctx.stroke();
  for (const sd of [-1, 1]) { ctx.fillStyle = '#120c08'; ctx.beginPath(); ctx.ellipse(sx + sd * 0.3 * U, sy - 0.15 * U, 0.17 * U, 0.12 * U, sd * 0.4, 0, TAU); ctx.fill(); softGlow(sx + sd * 0.3 * U, sy - 0.15 * U, 0.35 * U, gc, 0.8); }
  // cờ đuôi nheo 5 hệ
  HE_KEYS.forEach((k, i) => {
    const x = -2.2 + i * 1.1, [px, py] = SP(x, gy + 0.92, 6.0), sw = Math.sin(t * 0.04 + i) * 0.08 * U, L = 1.15 * U, w = 0.36 * U;
    poly([[px - w, py], [px + w, py], [px + w + sw, py + L * 0.8], [px + sw, py + L], [px - w + sw, py + L * 0.8]], darkHex(HE[k].col, 0.35), '#140e08', 2);
    ctx.fillStyle = rgba(HE[k].col, 0.9); ctx.beginPath(); ctx.arc(px + sw * 0.5, py + L * 0.42, w * 0.42, 0, TAU); ctx.fill();
  });
  // đuốc
  for (const x of [-3.4, 3.4]) { const [tx, ty] = SP(x, gy + 0.85, 4.2); ctx.fillStyle = '#2a1e14'; ctx.fillRect(tx - 4, ty, 8, 0.6 * S); flame(tx, ty, 0.32 * S, x); ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(tx, ty - 0.3 * S, 1.6 * S, '#ff9a2e', 0.35); ctx.restore(); }
  if (t % 3 === 0) W.fx.push({ k: 'p', x: rand(-2.3, 2.3), y: gy + 0.6, z: rand(0.4, 1.2), vx: 0, vy: rand(0, 0.5), vz: rand(3, 5.5), col: gc, t: 0, life: 46, r: 0.05 });
}
function drawHubForge(o) {
  const { x, y } = o, S = cam.S, t = W.time, fl = 0.8 + 0.2 * Math.sin(t * 0.3) * Math.sin(t * 0.13);
  drawShadow(x + 0.5, y + 0.4, 2.6, 0.5);
  const base = box3(x, y, 3.4, 2.2, 0, 2.0, '#544c44');
  const [bx0, by0] = base.front[0], [bx1] = base.front[1], [, byT] = base.front[3];
  ctx.strokeStyle = 'rgba(20,14,10,0.55)'; ctx.lineWidth = 1.6;
  for (let k = 1; k < 5; k++) { const yy = by0 + (byT - by0) * (k / 5); ctx.beginPath(); ctx.moveTo(bx0, yy); ctx.lineTo(bx1, yy); ctx.stroke(); for (let j = 0; j < 6; j++) { const xx = bx0 + (bx1 - bx0) * ((j + (k % 2) * 0.5) / 6); ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx, yy + (byT - by0) / 5); ctx.stroke(); } }
  // miệng lò
  const [mx, my] = SP(x + 0.2, y + 1.1, 0.25), mw = 0.75 * S, mh = 1.05 * S;
  ctx.beginPath(); ctx.moveTo(mx - mw, my); ctx.lineTo(mx - mw, my - mh * 0.55); ctx.quadraticCurveTo(mx, my - mh * 1.25, mx + mw, my - mh * 0.55); ctx.lineTo(mx + mw, my); ctx.closePath();
  const gm = ctx.createLinearGradient(0, my - mh, 0, my); gm.addColorStop(0, '#2a0a04'); gm.addColorStop(0.6, `rgba(255,${120 + 40 * fl | 0},30,1)`); gm.addColorStop(1, '#ffe08a'); ctx.fillStyle = gm; ctx.fill(); ctx.strokeStyle = '#1a0e08'; ctx.lineWidth = 3; ctx.stroke();
  ctx.save(); ctx.clip(); flame(mx - mw * 0.35, my, 0.3 * S, 1); flame(mx + mw * 0.3, my, 0.26 * S, 2.4); ctx.restore();
  box3(x, y, 3.6, 2.4, 2.0, 2.3, '#3a342e');
  box3(x - 0.9, y - 0.4, 1.2, 1.1, 2.3, 5.2, '#4c453e');
  box3(x - 0.9, y - 0.4, 1.5, 1.4, 5.2, 5.5, '#2e2a26');
  // ống bễ
  const [bwx, bwy] = SP(x + 1.75, y + 0.6, 0.9); ctx.fillStyle = '#5a3a22'; ctx.beginPath(); ctx.ellipse(bwx, bwy, 0.32 * S, 0.5 * S * (0.9 + 0.1 * Math.sin(t * 0.08)), 0.2, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1a0e08'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(mx, my - mh * 0.4, 2.6 * S * fl, '#ff8a2e', 0.4); ctx.restore();
  // khói ống khói
  const [cx, cy] = SP(x - 0.9, y - 0.4, 5.6);
  if (t % 7 === 0) HUBW.smoke.push({ x: cx, y: cy, vx: rand(0.1, 0.5), r: 0.25 * S, t: 0, life: 150 });
  for (const s of HUBW.smoke) { s.t++; s.x += s.vx; s.y -= 0.55; s.r += 0.12; const a = 0.32 * (1 - s.t / s.life); ctx.fillStyle = `rgba(60,58,62,${a})`; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); }
  HUBW.smoke = HUBW.smoke.filter((s) => s.t < s.life);
}
function drawAnvil(o) {
  const { x, y } = o, S = cam.S;
  drawShadow(x + 0.2, y + 0.15, 0.9, 0.45);
  drawCylinder(x, y, 0.42, 0.55, '#5a3d22');
  box3(x, y, 0.42, 0.34, 0.55, 0.8, '#3c3c44');
  const top = box3(x - 0.05, y, 1.0, 0.44, 0.8, 1.0, '#50505a');
  const [hx, hy] = top.front[1], [, hyT] = top.front[2]; poly([[hx, hy], [hx + 0.45 * S, (hy + hyT) / 2 - 2], [hx, hyT]], '#45454e', '#1c1c22', 2);
  const hot = 0.6 + 0.4 * Math.sin(W.time * 0.05); const [ax, ay] = SP(x - 0.1, y - 0.05, 1.02);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,${140 + 80 * hot | 0},60,${0.9})`; ctx.lineWidth = 0.09 * S; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ax - 0.35 * S, ay + 2); ctx.lineTo(ax + 0.3 * S, ay - 2); ctx.stroke(); softGlow(ax, ay, 0.6 * S, '#ff9a2e', 0.4 * hot); ctx.restore();
}
function drawRack(o) {
  const { x, y } = o, S = cam.S;
  drawShadow(x, y + 0.2, 1.2, 0.4);
  for (const dx of [-0.8, 0.8]) drawCylinder(x + dx, y, 0.08, 2.0, '#5a3d22');
  const [ax, ay] = SP(x - 0.9, y + 0.05, 1.75), [bx] = SP(x + 0.9, y + 0.05, 1.75); ctx.strokeStyle = '#3a2614'; ctx.lineWidth = 0.14 * S; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, ay); ctx.stroke();
  const W_ = [['gs', -0.55], ['hm', -0.18], ['db', 0.2], ['bw', 0.56]];
  for (const [k, dx] of W_) {
    const [px, py] = SP(x + dx, y + 0.25, 0.05), [qx, qy] = SP(x + dx + 0.12, y + 0.1, 1.95);
    ctx.strokeStyle = '#2a1a0c'; ctx.lineWidth = 0.08 * S; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(qx, qy); ctx.stroke();
    if (k === 'gs') poly([[qx - 0.12 * S, qy + 0.2 * S], [qx + 0.12 * S, qy + 0.2 * S], [qx + 0.06 * S, qy - 0.7 * S], [qx, qy - 0.9 * S], [qx - 0.06 * S, qy - 0.7 * S]], '#b8c0c8', '#2a2e34', 1.5);
    if (k === 'hm') box3(x + dx + 0.12, y + 0.1, 0.5, 0.3, 1.85, 2.3, '#6a6670');
    if (k === 'db') poly([[qx - 0.05 * S, qy], [qx + 0.05 * S, qy], [qx + 0.02 * S, qy - 0.55 * S]], '#d0d6dc', '#2a2e34', 1.5);
    if (k === 'bw') { ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 0.08 * S; ctx.beginPath(); ctx.moveTo(qx - 0.35 * S, qy + 0.05 * S); ctx.quadraticCurveTo(qx, qy - 0.25 * S, qx + 0.35 * S, qy + 0.05 * S); ctx.stroke(); }
  }
}
function drawHubKitchen(o) {
  const { x, y } = o, S = cam.S, t = W.time;
  drawShadow(x, y + 0.6, 2.6, 0.4);
  // kệ hũ phía sau
  box3(x, y - 0.4, 3.2, 0.6, 0, 1.3, '#5a3d22');
  for (let i = 0; i < 6; i++) { const jx = x - 1.3 + i * 0.52; drawCylinder(jx, y - 0.4, 0.14, 0.32 + (i % 3) * 0.08, ['#8a5a3a', '#4a6a8a', '#8a7a4a', '#6a8a5a'][i % 4]); }
  // cột + mái bạt
  const posts = [[-1.9, -0.8, 3.1], [1.9, -0.8, 3.1], [-1.9, 1.1, 2.5], [1.9, 1.1, 2.5]];
  for (const [dx, dy, h] of posts) drawCylinder(x + dx, y + dy, 0.1, h, '#4a3420');
  const r0 = [SP(x - 2.2, y - 0.9, 3.1), SP(x + 2.2, y - 0.9, 3.1), SP(x + 2.2, y + 1.3, 2.4), SP(x - 2.2, y + 1.3, 2.4)];
  poly(r0, '#c8b490', '#3a2a1a', 2.5);
  ctx.save(); poly(r0, null, null); ctx.clip(); for (let i = 0; i < 9; i += 2) { const a = i / 9, b = (i + 1) / 9; const L = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; poly([L(r0[0], r0[1], a), L(r0[0], r0[1], b), L(r0[3], r0[2], b), L(r0[3], r0[2], a)], '#a8402e'); } ctx.restore();
  // mép bạt lượn sóng
  const [ex0, ey0] = r0[3], [ex1] = r0[2]; ctx.fillStyle = '#a8402e'; ctx.beginPath(); ctx.moveTo(ex0, ey0); for (let i = 0; i <= 8; i++) { const xx = ex0 + (ex1 - ex0) * (i / 8); ctx.quadraticCurveTo(xx - (ex1 - ex0) / 16, ey0 + 12, xx, ey0); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#3a1a10'; ctx.lineWidth = 1.5; ctx.stroke();
  // đồ treo
  for (let i = 0; i < 5; i++) { const xx = ex0 + (ex1 - ex0) * ((i + 0.6) / 5.4), sw = Math.sin(t * 0.03 + i) * 3; ctx.strokeStyle = '#2a1a0c'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(xx, ey0 + 4); ctx.lineTo(xx + sw, ey0 + 18); ctx.stroke(); ctx.fillStyle = i % 2 ? '#8a3a28' : '#5a7a3a'; ctx.beginPath(); ctx.ellipse(xx + sw, ey0 + 26, i % 2 ? 6 : 8, i % 2 ? 11 : 7, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1a0e08'; ctx.stroke(); }
}
function drawCauldron(o) {
  const { x, y } = o, S = cam.S, t = W.time;
  drawShadow(x, y + 0.2, 1.1, 0.45);
  drawCampfire(x, y + 0.05, 0.62);
  const [px, py] = SP(x, y, 0.85), R = 0.64 * S;
  ctx.strokeStyle = '#2a2a2e'; ctx.lineWidth = 0.07 * S; for (const a of [-2.4, -0.7, 1.57]) { const [lx, ly] = SP(x + Math.cos(a) * 0.85, y + Math.sin(a) * 0.6, 0); const [tx, ty] = SP(x, y, 2.0); ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(tx, ty); ctx.stroke(); }
  const g = ctx.createRadialGradient(px - R * 0.3, py - R * 0.3, R * 0.1, px, py, R); g.addColorStop(0, '#5a5a62'); g.addColorStop(1, '#16161a'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py, R, R * 0.85, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#0a0a0c'; ctx.lineWidth = 2.5; ctx.stroke();
  const [rx, ry] = SP(x, y, 1.3); ctx.fillStyle = '#2a2a30'; ctx.beginPath(); ctx.ellipse(rx, ry, R * 0.95, R * 0.95 * K, 0, 0, TAU); ctx.fill(); ctx.stroke();
  const mc = SAVE.meal != null ? ['#7ab04a', '#c0602a', '#9ad0e8', '#e0802a', '#4ad0c0'][SAVE.meal] : '#b07a3a';
  ctx.fillStyle = mc; ctx.beginPath(); ctx.ellipse(rx, ry + 1, R * 0.8, R * 0.8 * K, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < 5; i++) { const k = ((t * 0.02 + i * 0.37) % 1); ctx.fillStyle = `rgba(255,255,230,${0.6 * (1 - k)})`; ctx.beginPath(); ctx.arc(rx + Math.cos(i * 2.3) * R * 0.5, ry + Math.sin(i * 1.7) * R * 0.25, 2 + k * 4, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 0.08 * S; ctx.beginPath(); ctx.moveTo(rx + R * 0.3, ry); ctx.lineTo(rx + R * 1.2, ry - R * 1.1); ctx.stroke();
  if (t % 6 === 0) HUBW.steam.push({ x: rx + rand(-R * 0.5, R * 0.5), y: ry, r: 6, t: 0, life: 90, vx: rand(-0.2, 0.2) });
  for (const s of HUBW.steam) { s.t++; s.y -= 0.7; s.x += s.vx + Math.sin(s.t * 0.06) * 0.3; s.r += 0.18; const a = 0.28 * (1 - s.t / s.life); ctx.fillStyle = `rgba(235,235,230,${a})`; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); }
  HUBW.steam = HUBW.steam.filter((s) => s.t < s.life);
}
function drawHubChest(o) {
  const { x, y } = o, S = cam.S, t = W.time;
  drawShadow(x + 0.2, y + 0.3, 1.4, 0.45);
  const b = box3(x, y, 1.9, 1.1, 0, 0.8, '#6a4424', { front: '#5a3a1e', top: '#7a5230' });
  // nắp cong
  const [lx0, ly0] = SP(x - 0.95, y + 0.55, 0.8), [lx1] = SP(x + 0.95, y + 0.55, 0.8), [, lyT] = SP(x, y + 0.2, 1.25);
  ctx.beginPath(); ctx.moveTo(lx0, ly0); ctx.bezierCurveTo(lx0, lyT - 4, lx1, lyT - 4, lx1, ly0); ctx.closePath(); ctx.fillStyle = '#7a5230'; ctx.fill(); ctx.strokeStyle = '#2a160a'; ctx.lineWidth = 2; ctx.stroke();
  const [, f0] = b.front[0], [, fT] = b.front[3];
  for (const dx of [-0.62, 0.62]) { const [bx] = SP(x + dx, y + 0.55, 0); ctx.fillStyle = '#3a3a40'; ctx.fillRect(bx - 4, lyT + 2, 8, f0 - lyT - 2); }
  const [kx, ky] = SP(x, y + 0.56, 0.62); ctx.fillStyle = '#e0b050'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(kx - 7, ky - 8, 14, 16, 3) : ctx.rect(kx - 7, ky - 8, 14, 16); ctx.fill(); ctx.strokeStyle = '#5a3a10'; ctx.stroke(); ctx.fillStyle = '#2a1a08'; ctx.fillRect(kx - 1.5, ky - 3, 3, 7);
  const any = Object.values(SAVE.mats).some((v) => v > 0);
  if (any) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,220,120,${0.5 + 0.3 * Math.sin(t * 0.07)})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(lx0 + 6, ly0 - 1); ctx.lineTo(lx1 - 6, ly0 - 1); ctx.stroke(); ctx.restore(); }
  void fT;
}
function drawCrate(o) {
  const s = o.s || 1, w = 1.2 * s; drawShadow(o.x + 0.15, o.y + 0.2, w * 0.8, 0.4);
  const b = box3(o.x, o.y, w, w * 0.85, 0, w * 0.85, '#8a6a42');
  const [a, c] = [b.front[0], b.front[2]]; ctx.strokeStyle = '#3a2614'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.moveTo(b.front[1][0], b.front[1][1]); ctx.lineTo(b.front[3][0], b.front[3][1]); ctx.stroke();
  if (s > 1) { const [gx, gy] = SP(o.x, o.y - 0.1, w * 0.85 + 0.35); const c2 = gateCol(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(gx, gy, 0.7 * cam.S, c2, 0.5); ctx.restore(); poly([[gx, gy - 12], [gx + 8, gy], [gx, gy + 10], [gx - 8, gy]], c2, '#10202a', 2); }
}
function drawBarrel(o) { drawShadow(o.x + 0.1, o.y + 0.15, 0.6, 0.4); drawCylinder(o.x, o.y, 0.42, 0.95, '#7a5434'); for (const z of [0.2, 0.75]) { const [bx, by] = SP(o.x, o.y, z); ctx.strokeStyle = '#2e2e34'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(bx, by, 0.42 * cam.S, 0.42 * cam.S * K, 0, 0, Math.PI); ctx.stroke(); } }
function drawQuench(o) { drawShadow(o.x, o.y + 0.1, 0.6, 0.4); drawCylinder(o.x, o.y, 0.45, 0.7, '#6a4a2e'); const [bx, by] = SP(o.x, o.y, 0.7); ctx.fillStyle = '#2a4a5a'; ctx.beginPath(); ctx.ellipse(bx, by, 0.36 * cam.S, 0.36 * cam.S * K, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(180,220,240,0.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(bx - 3, by - 1, 0.18 * cam.S, 0.08 * cam.S, 0, 0, TAU); ctx.stroke(); }
function drawHubFire(o) {
  const S = cam.S;
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; drawBlob(o.x + Math.cos(a) * 0.85, o.y + Math.sin(a) * 0.6, 0.12, 0.2, '#6a6660'); }
  drawCampfire(o.x, o.y, 1.25);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const [fx, fy] = SP(o.x, o.y, 0.6); softGlow(fx, fy, 2.4 * S, '#ff9a2e', 0.3 + 0.05 * Math.sin(W.time * 0.2)); ctx.restore();
}
function drawLog(o) {
  const S = cam.S, L = 0.95, a = o.a || 0;
  const [ax, ay] = SP(o.x - Math.cos(a) * L, o.y - Math.sin(a) * L, 0.28), [bx, by] = SP(o.x + Math.cos(a) * L, o.y + Math.sin(a) * L, 0.28);
  drawShadow(o.x, o.y + 0.15, 1.1, 0.35);
  ctx.lineCap = 'round'; ctx.strokeStyle = '#1e140a'; ctx.lineWidth = 0.62 * S; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 0.52 * S; ctx.stroke(); ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 0.14 * S; ctx.beginPath(); ctx.moveTo(ax, ay - 0.14 * S); ctx.lineTo(bx, by - 0.14 * S); ctx.stroke();
  ctx.fillStyle = '#c8a070'; ctx.beginPath(); ctx.ellipse(bx, by, 0.2 * S, 0.25 * S, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 1.5; ctx.stroke();
}
function drawDummy(o) {
  const S = cam.S, wob = o.wob ? Math.sin(o.wob * 0.9) * o.wob * 0.012 : 0, ox = o.x + wob, fl = o.wob > 9 ? 0.5 : 0;
  drawShadow(o.x + 0.2, o.y + 0.15, 0.8, 0.4);
  drawCylinder(o.x, o.y, 0.1, 1.2, '#5a3d22');
  const [ax, ay] = SP(ox - 0.75, o.y, 1.55), [bx, by] = SP(ox + 0.75, o.y, 1.5); ctx.strokeStyle = '#4a3018'; ctx.lineWidth = 0.13 * S; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  drawBlob(ox, o.y, 1.25, 0.45, '#c8a85a', { flash: fl });
  const [tx, ty] = SP(ox, o.y + 0.3, 1.25); for (const [r, c] of [[0.3, '#e8e0d0'], [0.21, '#c03a2a'], [0.12, '#e8e0d0'], [0.05, '#c03a2a']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(tx, ty, r * S, r * S * 0.9, 0, 0, TAU); ctx.fill(); }
  drawBlob(ox, o.y, 1.95, 0.27, '#d8b86a', { flash: fl });
  const [hx, hy] = SP(ox, o.y, 2.05); ctx.strokeStyle = '#a08040'; ctx.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(hx + i * 4, hy - 0.2 * S); ctx.lineTo(hx + i * 6, hy - 0.38 * S); ctx.stroke(); }
}
function drawLantern(o) {
  const S = cam.S; drawShadow(o.x, o.y + 0.1, 0.35, 0.35);
  drawCylinder(o.x, o.y, 0.07, 3.1, '#3a2a1a');
  const [lx, ly] = SP(o.x, o.y + 0.02, 2.75), f = 0.85 + 0.15 * Math.sin(W.time * 0.11 + o.x);
  ctx.fillStyle = '#2a1e12'; ctx.fillRect(lx - 7, ly - 14, 14, 3); ctx.fillStyle = `rgba(255,${190 * f | 0},90,0.95)`; ctx.fillRect(lx - 6, ly - 11, 12, 14); ctx.strokeStyle = '#2a1e12'; ctx.lineWidth = 2; ctx.strokeRect(lx - 6, ly - 11, 12, 14);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; softGlow(lx, ly - 4, 1.4 * S, '#ffb050', 0.4 * f); ctx.restore();
}
function drawTent(o) {
  const S = cam.S, { x, y } = o, c = o.c, L = 1.6, Wd = 1.6, H = 2.5;
  drawShadow(x + 0.4, y + 0.4, 2.4, 0.45);
  const fA = SP(x - Wd, y + L, 0), fB = SP(x + Wd, y + L, 0), fT = SP(x, y + L, H), bT = SP(x, y - L, H), bA = SP(x - Wd, y - L, 0), bB = SP(x + Wd, y - L, 0);
  poly([bA, fA, fT, bT], shade(c, 0.05), darkHex(c, 0.7), 2.5);
  poly([fB, bB, bT, fT], shade(c, -0.15), darkHex(c, 0.7), 2.5);
  poly([fA, fB, fT], shade(c, -0.05), darkHex(c, 0.7), 2.5);
  const dA = SP(x - 0.6, y + L, 0), dB = SP(x + 0.6, y + L, 0), dT = SP(x, y + L, 1.6);
  poly([dA, dB, dT], '#1a0e06'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; poly([dA, dB, dT], `rgba(255,170,80,${0.25 + 0.05 * Math.sin(W.time * 0.1 + x)})`); ctx.restore();
  ctx.strokeStyle = darkHex(c, 0.6); ctx.lineWidth = 1.5; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(fT[0], fT[1]); ctx.lineTo(fT[0] + sd * 1.4 * S, fA[1] + 0.3 * S * K); ctx.stroke(); }
}
function drawSmith(o) {
  const s = HUBW.smith; if (!s) return;
  drawShadow(s.x, s.y, 0.6, 0.4);
  try { drawHunter(s, { preview: true, t: HUBW.smithT }); } catch (e) { }
}
const _drawObstacleVF = drawObstacleV;
drawObstacleV = function (o) {
  if (W.kind === 'hub') switch (o.kind) {
    case 'inv': return true;
    case 'hubgate': drawHubGate(o); return true;
    case 'hubforge': drawHubForge(o); return true;
    case 'anvil': drawAnvil(o); return true;
    case 'npc': drawSmith(o); return true;
    case 'rack': drawRack(o); return true;
    case 'quench': drawQuench(o); return true;
    case 'hubkitchen': drawHubKitchen(o); return true;
    case 'cauldron': drawCauldron(o); return true;
    case 'hubchest': drawHubChest(o); return true;
    case 'crate': drawCrate(o); return true;
    case 'barrel': drawBarrel(o); return true;
    case 'hubfire': drawHubFire(o); return true;
    case 'log': drawLog(o); return true;
    case 'dummy': drawDummy(o); return true;
    case 'lantern': drawLantern(o); return true;
    case 'tent': drawTent(o); return true;
  }
  return _drawObstacleVF(o);
};
// nền trại: sân lát đá quanh lửa trại, đường lát tới cổng, sàn lò rèn, sàn gỗ bếp/kho
const _buildGroundF = buildGround;
buildGround = function (R, T, deep) {
  const c = _buildGroundF(R, T, deep);
  if (W.kind !== 'hub') return c;
  const g = c.getContext('2d'), m = MARG, ppm = PPM, X = (x) => (x + W.aw / 2 + m) * ppm, Y = (y) => (y + W.ah / 2 + m) * ppm;
  const stone = (x, y, r, col) => { const n = 6 + ((R() * 3) | 0), pts = []; for (let k = 0; k < n; k++) { const a = (k / n) * TAU + R() * 0.3, d = r * (0.8 + R() * 0.25); pts.push([x + Math.cos(a) * d, y + Math.sin(a) * d]); } g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = 'rgba(20,16,12,0.55)'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = 'rgba(255,250,230,0.08)'; g.beginPath(); g.ellipse(x - r * 0.2, y - r * 0.25, r * 0.45, r * 0.22, -0.3, 0, TAU); g.fill(); };
  const cols = ['#6e6a60', '#615d55', '#7a756a', '#68645b', '#57534c'];
  // đất nện
  for (const [x, y, rx, ry] of [[0, 1.5, 8, 6.5], [0, -6, 4.5, 4], [-9, -1.5, 4.5, 3.8], [9.4, -1.5, 4, 3.4], [9.6, 4.8, 3.2, 2.4], [-9, 5.2, 2.6, 2.0]]) { const gr = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), rx * ppm); gr.addColorStop(0, 'rgba(70,56,38,0.85)'); gr.addColorStop(0.75, 'rgba(70,56,38,0.55)'); gr.addColorStop(1, 'rgba(70,56,38,0)'); g.fillStyle = gr; g.save(); g.translate(X(x), Y(y)); g.scale(1, ry / rx); g.translate(-X(x), -Y(y)); g.beginPath(); g.arc(X(x), Y(y), rx * ppm, 0, TAU); g.fill(); g.restore(); }
  // sân tròn lát đá
  g.fillStyle = '#2e2a24'; g.beginPath(); g.arc(X(0), Y(2), 6.0 * ppm, 0, TAU); g.fill();
  for (let r = 1.5; r < 6.0; r += 0.85) { const n = Math.floor((TAU * r) / 0.95); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r; stone(X(Math.cos(a) * r), Y(2 + Math.sin(a) * r), 0.42 * ppm, cols[(R() * cols.length) | 0]); } }
  g.strokeStyle = '#4a463e'; g.lineWidth = 0.35 * ppm; g.beginPath(); g.arc(X(0), Y(2), 6.05 * ppm, 0, TAU); g.stroke();
  // đường lát tới cổng + sân cổng
  g.fillStyle = '#2e2a24'; g.fillRect(X(-1.7), Y(-7.2), 3.4 * ppm, 5.4 * ppm); g.fillRect(X(-5.2), Y(-10.2), 10.4 * ppm, 3.4 * ppm);
  for (let y = -7.0; y < -3.6; y += 0.8) for (let x = -1.3; x <= 1.31; x += 0.86) stone(X(x + (R() - 0.5) * 0.15), Y(y + (R() - 0.5) * 0.15), 0.4 * ppm, cols[(R() * cols.length) | 0]);
  for (let y = -10.0; y < -7.0; y += 0.8) for (let x = -4.8; x <= 4.81; x += 0.86) stone(X(x + (R() - 0.5) * 0.15), Y(y), 0.4 * ppm, cols[(R() * cols.length) | 0]);
  // vòng rune trước cổng
  g.strokeStyle = 'rgba(122,255,224,0.25)'; g.lineWidth = 3; g.beginPath(); g.ellipse(X(0), Y(-6.4), 2.6 * ppm, 1.2 * ppm, 0, 0, TAU); g.stroke();
  // sàn đá lò rèn (ám khói)
  for (let y = -2.6; y < 0.8; y += 0.8) for (let x = -12.6; x < -6.4; x += 0.86) stone(X(x), Y(y + (R() - 0.5) * 0.1), 0.4 * ppm, ['#4a4640', '#3e3a35', '#55504a'][(R() * 3) | 0]);
  for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(10,8,6,0.25)'; g.beginPath(); g.ellipse(X(-9 + (R() - 0.5) * 5), Y(-1 + (R() - 0.5) * 3), (0.4 + R()) * ppm, (0.3 + R() * 0.5) * ppm, R() * 3, 0, TAU); g.fill(); }
  // sàn gỗ bếp + kho
  const planks = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y += 0.42) { g.fillStyle = ['#6a4a2e', '#5e4228', '#735234'][(R() * 3) | 0]; g.fillRect(X(x0), Y(y), w * ppm, 0.4 * ppm); g.strokeStyle = 'rgba(20,12,6,0.6)'; g.lineWidth = 1.5; g.strokeRect(X(x0), Y(y), w * ppm, 0.4 * ppm); for (let k = 0; k < 3; k++) { const xx = X(x0 + R() * w); g.beginPath(); g.moveTo(xx, Y(y)); g.lineTo(xx, Y(y + 0.4)); g.stroke(); } } };
  planks(7.2, -3.4, 4.6, 3.0); planks(7.6, 3.6, 4.6, 2.6);
  // lối mòn nối các trạm
  g.lineCap = 'round'; g.strokeStyle = 'rgba(80,64,44,0.55)'; g.lineWidth = 1.4 * ppm;
  for (const [a, b] of [[[-5.6, 1.4], [-7.6, 0.2]], [[5.6, 1.0], [7.4, -0.6]], [[5.0, 4.2], [8.0, 4.6]], [[-5.0, 4.4], [-8.2, 5.0]]]) { g.beginPath(); g.moveTo(X(a[0]), Y(a[1])); g.quadraticCurveTo(X((a[0] + b[0]) / 2), Y((a[1] + b[1]) / 2 + 0.6), X(b[0]), Y(b[1])); g.stroke(); }
  return c;
};
// đêm ở trại: tối dịu, sáng quanh các nguồn lửa và đèn
const _drawLightRaysF = drawLightRays;
drawLightRays = function () {
  if (W.kind !== 'hub') return _drawLightRaysF();
  const f = 0.92 + 0.08 * Math.sin(W.time * 0.2);
  const holes = [{ x: P.x, y: P.y, r: 3.4, a: 0.6 }, { x: 0, y: 2, r: 8 * f, a: 1 }, { x: -8.6, y: -1.0, r: 5.5 * f }, { x: 9.4, y: -2.0, r: 4.2 }, { x: 0, y: -7.2, r: 7.5, a: 0.95 }, { x: -9.0, y: 5.2, r: 3, a: 0.6 }, { x: 9.6, y: 4.6, r: 3, a: 0.6 }];
  for (const [x, y] of HUB_LANTERNS) holes.push({ x, y, r: 3.6, a: 0.85 });
  overlayHoles('rgba(8,12,34,0.5)', holes);
  // dây đèn treo giữa các cột
  const L = HUB_LANTERNS, pairs = [[0, 1], [2, 3], [0, 2], [1, 3]];
  for (const [i, j] of pairs) {
    const [ax, ay] = SP(L[i][0], L[i][1], 3.05), [bx, by] = SP(L[j][0], L[j][1], 3.05), mx = (ax + bx) / 2, my = (ay + by) / 2 + 0.9 * cam.S;
    ctx.strokeStyle = 'rgba(30,22,14,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 1; k < 12; k++) { const s = k / 12, u = 1 - s; const x = u * u * ax + 2 * u * s * mx + s * s * bx, y = u * u * ay + 2 * u * s * my + s * s * by; const c = ['#ffd27a', '#ff9a6a', '#9affd8', '#ffe8a0'][k % 4]; const a = 0.6 + 0.4 * Math.sin(W.time * 0.06 + k + i); softGlow(x, y + 3, 9, c, 0.45 * a); ctx.fillStyle = rgba(c, 0.95); ctx.beginPath(); ctx.arc(x, y + 3, 2.4, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
};
// ---------------- HUD trại ----------------
function drawHubHUD() {
  const t = W.time;
  for (const s of HUB_ST) {
    const [x0, y0] = SP(s.x, s.y, s.ty), near = HUBW.near === s && !PAUSED;
    text(s.name, x0, Math.max(22, y0), { size: 14, bold: true, align: 'center', color: s.col, stroke: '#0a0604', sw: 4 });
    if (!near) continue;
    const [x, y] = SP(P.x, P.y, 2.7);
    const bob = Math.sin(t * 0.12) * 3, w = 220, h = 46, bx = x - w / 2, by = y - h - 6 + bob;
    ctx.fillStyle = 'rgba(14,10,6,0.9)'; roundRect(bx, by, w, h, 9); ctx.fill(); ctx.strokeStyle = s.col; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = s.col; roundRect(bx + 9, by + 10, 26, 26, 6); ctx.fill(); text('F', bx + 22, by + 29, { size: 16, bold: true, align: 'center', color: '#140c06' });
    text(s.name, bx + 44, by + 20, { size: 15, bold: true, color: '#fff2d8' }); text(s.verb, bx + 44, by + 37, { size: 12, color: '#c8b494' });
  }
  // tiêu đề
  text('TRẠI SĂN', 18, 38, { size: 28, bold: true, color: '#ffe0a0', stroke: '#0a0604', sw: 5 });
  text('Đi tới thợ rèn, bếp, kho hoặc Cổng Săn rồi bấm F', 18, 60, { size: 13, color: '#d8c8a8', stroke: '#0a0604', sw: 3 });
  // thẻ trang bị
  const st = P.st, x0 = 16, y0 = VH - 104, w0 = 330;
  ctx.fillStyle = 'rgba(14,10,6,0.86)'; roundRect(x0, y0, w0, 88, 10); ctx.fill(); ctx.strokeStyle = '#5a4230'; ctx.lineWidth = 2; ctx.stroke();
  const he = st.elem && HE[st.elem] ? HE[st.elem] : null;
  text(`${WEAPONS[st.weapon].name} ${st.weaponName || ''}`, x0 + 14, y0 + 24, { size: 16, bold: true, color: he ? he.col : '#f0dcb0' });
  text(`${st.armorName || ''}${SAVE.meal != null ? ' · Món: ' + MEALS[SAVE.meal].name : ''}`, x0 + 14, y0 + 43, { size: 12, color: '#b8a68c' });
  [['Tấn công', Math.round(st.atk)], ['Phòng thủ', st.def], ['Máu', Math.round(st.maxHp)], ['Thuốc', st.potions + (SAVE.extraPot || 0)]].forEach(([k, v], i) => { const xx = x0 + 14 + i * 78; text(k, xx, y0 + 64, { size: 11, color: '#8a7a62' }); text(String(v), xx, y0 + 81, { size: 15, bold: true, color: '#f1e6d2' }); });
  text('WASD di chuyển · F tương tác · Chuột đánh thử bù nhìn · E kỹ năng · Esc menu', VW - 16, VH - 16, { size: 12, align: 'right', color: 'rgba(255,240,220,0.8)', stroke: '#000' });
  if (W.intro && W.intro.t < 170) { const a = Math.min(1, (170 - W.intro.t) / 30, W.intro.t / 15); ctx.globalAlpha = a; text(W.intro.title, VW / 2, VH * 0.26, { size: 40, align: 'center', bold: true, color: '#ffe8a0', stroke: '#000', sw: 6 }); text(W.intro.sub, VW / 2, VH * 0.26 + 30, { size: 15, align: 'center', color: '#f0e0c0', stroke: '#000', sw: 4 }); ctx.globalAlpha = 1; }
  if (DEBUG.dmgMul > 1 || DEBUG.god) text(`DEBUG${DEBUG.dmgMul > 1 ? ' · Sát thương ×' + DEBUG.dmgMul : ''}${DEBUG.god ? ' · Bất tử' : ''}`, VW - 16, VH - 34, { size: 12, align: 'right', color: '#ff9a9a', stroke: '#000' });
}

// ---------------- bảng trạm ----------------
const PANEL_INFO = {
  gate: ['🌀', 'Cổng Săn', '20 màn · 2 khu săn ngẫu nhiên'],
  forge: ['🔨', 'Lò Rèn', 'Lão thợ rèn · cây nâng cấp theo hệ'],
  kitchen: ['🍲', 'Bếp Trại', 'Món ăn trước chuyến · túi thuốc'],
  store: ['📦', 'Kho Đồ', 'Nguyên liệu đã săn được'],
};
function openPanel(id) { PAUSED = true; HUBW.panel = id; renderPanel(true); try { SFX.pickup(); } catch (e) { } }
function hubRefreshPlayer() {
  if (W.kind !== 'hub' || !P) return;
  const st = buildStats(SAVE, [], SAVE.meal), old = P.st;
  if (old && (old.weapon !== st.weapon || old.wnode !== st.wnode || old.armorName !== st.armorName)) { P.state = 'free'; P.atk = null; P.charge = 0; P._trail = []; P._vp = null; }
  P.st = st; P.hp = st.maxHp; P.potions = st.potions;
  if (typeof warmWeaponIcon === 'function') warmWeaponIcon();
}
function renderPanel(fresh) {
  hubRefreshPlayer();
  const id = HUBW.panel, [ic, title, sub] = PANEL_INFO[id];
  const old = UI.el.querySelector('.hpb'), sc = !fresh && old ? old.scrollTop : 0;
  const body = id === 'gate' ? gateHTML() : id === 'forge' ? hubForge() : id === 'kitchen' ? hubKitchen() : hubStore();
  showUI(`<div class="hpanel hp-${id}"><div class="hph"><div class="hpt"><span class="hpi">${ic}</span><b>${title}</b><small>${sub}</small></div><button class="hx" onclick="resume()">Đóng · Esc</button></div><div class="hpb">${body}</div></div>`, true, 'pause');
  const nb = UI.el.querySelector('.hpb'); if (nb) nb.scrollTop = sc;
  paintHubCanvases();
}
function hubMenu() {
  PAUSED = true; HUBW.panel = 'menu';
  showUI(`<div class="modal hmenu"><div class="title">TRẠI SĂN</div>
    <div class="row"><button class="pri" onclick="resume()">Tiếp tục</button><button onclick="hideUI();showTitle()">Về màn hình chính</button></div>
    <div class="row"><button onclick="soundToggle();audioInit&&audioInit();hubMenu()">${SFX.on ? '🔊 Âm thanh: Bật' : '🔇 Âm thanh: Tắt'}</button><button onclick="GL.flat=!GL.flat;store.set('apex_gfx2d',GL.flat);hubMenu()">🎨 Đồ họa: ${GL.flat ? '2D (nhẹ)' : '3D'}</button></div>
    <div class="dbg" style="margin-top:12px"><b>Thử nghiệm</b>
      <label><input type="checkbox" ${DEBUG.dmgMul > 1 ? 'checked' : ''} onchange="DEBUG.dmgMul=this.checked?3:1"> Sát thương ×3</label>
      <label><input type="checkbox" ${DEBUG.god ? 'checked' : ''} onchange="DEBUG.god=this.checked"> Bất tử</label>
      <label><input type="checkbox" ${DEBUG.hitbox ? 'checked' : ''} onchange="DEBUG.hitbox=this.checked"> Hitbox</label>
      <label><input type="checkbox" ${UI.colorblind ? 'checked' : ''} onchange="UI.colorblind=this.checked"> Hoa văn mù màu</label>
      <button onclick="dbgUnlock()">Mở mọi cấp nguy hiểm</button><button onclick="dbgMats()">+nguyên liệu</button><button onclick="dbgReset()">Xóa dữ liệu</button></div></div>`, true, 'pause');
}
dbgUnlock = function () { SAVE.unlocked = 5; persist(); showLobby(); };
// ---------------- Cổng Săn ----------------
function gateHTML() {
  const max = Math.max(1, SAVE.unlocked), R = clamp(HUBW.rank != null ? HUBW.rank : max - 1, 0, max - 1); HUBW.rank = R;
  const st = buildStats(SAVE, [], SAVE.meal);
  const ranks = ROMAN.map((r, i) => { const lock = i >= max; return `<button class="rk ${i === R ? 'on' : ''} ${lock ? 'lock' : ''}" ${lock ? 'disabled' : ''} onclick="HUBW.rank=${i};renderPanel()"><span class="rn">${r}</span><b>${RANK_NAMES[i]}</b><small>${lock ? 'Hạ Đại Boss ở cấp ' + ROMAN[i - 1] + ' để mở' : `Quái mạnh ×${(MAPS[i].dps / 25).toFixed(1)} · máu boss như ${BOSSDEF[APEX_KEYS[i]].name}`}</small></button>`; }).join('');
  const maps = MAPS.map((m, i) => `<div class="gm"><canvas data-map="${i}" width="160" height="76"></canvas><b>${m.name}</b><small>Mini: ${BOSSDEF[m.mini].name}<br>Đại Boss: ${BOSSDEF[m.apex].name}</small><span class="hechip2" style="color:${HE[HE_KEYS[i]].col}">${HE[HE_KEYS[i]].ic} Hệ ${HE[HE_KEYS[i]].name}</span></div>`).join('');
  const he = st.elem && HE[st.elem] ? HE[st.elem] : null;
  const opts = (sel) => MAPS.map((m, i) => `<option value="${i}" ${sel === i ? 'selected' : ''}>${i + 1}. ${m.name}</option>`).join('');
  return `<div class="gate2">
    <div class="groute">
      <div class="gst"><i>?</i><b>Khu săn 1</b><small>ngẫu nhiên</small></div><span class="gar">›</span>
      <div class="gst"><i>1–9</i><b>Dọn quái</b><small>talent màn 3 · 6 · 9</small></div><span class="gar">›</span>
      <div class="gst mini"><i>10</i><b>Mini-Boss</b><small>của khu 1</small></div><span class="gar">›</span>
      <div class="gst"><i>?</i><b>Khu săn 2</b><small>ngẫu nhiên, khác khu 1</small></div><span class="gar">›</span>
      <div class="gst"><i>11–19</i><b>Vùng sâu</b><small>quái tinh nhuệ</small></div><span class="gar">›</span>
      <div class="gst apex"><i>20</i><b>Đại Boss</b><small>của khu 2</small></div>
    </div>
    <div class="gcols">
      <div><h3 class="gh">Cấp nguy hiểm</h3><div class="ranks">${ranks}</div></div>
      <div class="gload"><h3 class="gh">Mang theo</h3>
        <div class="gl"><span>Vũ khí</span><b style="color:${he ? he.col : 'inherit'}">${WEAPONS[st.weapon].name} ${st.weaponName || ''}${he ? ' · ' + he.ic + ' ' + he.name : ''}</b></div>
        <div class="gl"><span>Giáp</span><b>${st.armorName || ''}</b></div>
        <div class="gl"><span>Món ăn</span><b>${SAVE.meal != null ? MEALS[SAVE.meal].name + ' · ' + MEALS[SAVE.meal].desc : 'Chưa nấu (ghé Bếp Trại)'}</b></div>
        <div class="gl"><span>Thuốc</span><b>${st.potions + (SAVE.extraPot || 0)} bình</b></div>
        <p class="hz" style="margin-top:8px">Khu săn được bốc ngẫu nhiên khi bước qua cổng, nên hệ của boss không biết trước. Mang vũ khí hệ bạn tự tin nhất.</p>
        <button class="pri big ggo" onclick="gateGo()">BƯỚC QUA CỔNG</button>
      </div>
    </div>
    <h3 class="gh">Các khu săn có thể gặp</h3><div class="gmaps">${maps}</div>
    <details class="gdbg"><summary>Thử nghiệm: chọn khu và màn</summary>
      <div class="gdrow"><label>Khu 1 <select id="dbgA">${opts(0)}</select></label><label>Khu 2 <select id="dbgB">${opts(1)}</select></label><label>Màn <input id="dbgS" type="number" min="1" max="20" value="1"></label>
      <button onclick="startRun(+dbgA.value, +dbgS.value, {mapB:+dbgB.value, rank:HUBW.rank})">Vào</button><button onclick="startRun(+dbgA.value,'mini',{mapB:+dbgB.value, rank:HUBW.rank})">Mini-Boss khu 1</button><button onclick="startRun(+dbgB.value,'apex',{mapB:+dbgB.value, rank:HUBW.rank})">Đại Boss khu 2</button></div></details>
  </div>`;
}
function gateGo() {
  const R = HUBW.rank || 0;
  const fade = document.createElement('div'); fade.className = 'gfade'; document.body.appendChild(fade);
  try { SFX.portal(); } catch (e) { }
  setTimeout(() => { startRun(null, undefined, { rank: R }); }, 380);
  setTimeout(() => fade.remove(), 1100);
}

// ---------------- CSS ----------------
(function () {
  const css = `
#ui:has(.tscr){background:none;align-items:stretch;justify-content:flex-start}
.tscr{position:fixed;inset:0;display:flex;align-items:center;padding-left:clamp(24px,8vw,140px);background:linear-gradient(90deg,rgba(4,8,14,.78),rgba(4,8,14,.35) 45%,rgba(4,8,14,0) 70%)}
.tbox{max-width:520px}
.tlogo{font-family:"Barlow Condensed",sans-serif;font-weight:800;line-height:.82;letter-spacing:2px;display:flex;flex-direction:column}
.tlogo .t1{font-size:clamp(70px,11vw,150px);color:var(--brass);text-shadow:0 4px 0 #3a2208,0 0 40px rgba(224,176,80,.35)}
.tlogo .t2{font-size:clamp(70px,11vw,150px);color:#f1e6d2;text-shadow:0 4px 0 #1a120a}
.tsub{font-family:"Barlow Condensed",sans-serif;font-weight:700;letter-spacing:.5em;color:#c8b494;margin:10px 0 18px;font-size:18px}
.ttag{color:#d8c8a8;font-size:15px;line-height:1.6;margin:0 0 26px}
.tstart{font-size:26px!important;padding:16px 54px!important;letter-spacing:3px!important;box-shadow:0 0 0 2px #5a3a10,0 0 30px rgba(224,176,80,.35);animation:tpulse 2.2s ease-in-out infinite}
@keyframes tpulse{50%{box-shadow:0 0 0 2px #5a3a10,0 0 50px rgba(224,176,80,.6)}}
.thint{color:#8a7a62;font-size:12px;margin-top:10px;letter-spacing:1px}
.topts{display:flex;gap:8px;margin-top:34px}.topts button{background:rgba(20,14,9,.7);border-color:#4a3624;font-size:12.5px;min-height:34px}
.hpanel{width:min(1260px,96vw);max-height:94vh;display:flex;flex-direction:column;background:linear-gradient(180deg,#2a1d14,#170f0a);border:2px solid #5a4230;border-radius:16px;box-shadow:0 30px 80px #000c;overflow:hidden}
.hph{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px;background:linear-gradient(180deg,#3a281b,#24180f);border-bottom:2px solid #0a0604}
.hpt{display:flex;align-items:baseline;gap:10px}.hpt b{font-family:"Barlow Condensed",sans-serif;font-weight:800;font-size:28px;color:var(--brass)}.hpt small{color:var(--mute);font-size:13px}.hpi{font-size:24px;align-self:center}
.hx{min-height:34px;padding:6px 12px;background:#1a120b;border-color:#4a3624}
.hpb{overflow:auto;padding:16px 20px 20px}
.hmenu .row{display:flex;gap:8px;justify-content:center;margin-top:12px}.hmenu .dbg{display:flex;flex-wrap:wrap;gap:8px 14px;justify-content:center;font-size:13px;color:var(--mute)}.hmenu .dbg b{width:100%;color:var(--ink)}
.groute{display:flex;align-items:stretch;gap:4px;margin-bottom:16px;flex-wrap:wrap}
.gst{flex:1;min-width:110px;background:#1b130c;border:1px solid #3a2a1c;border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:1px}
.gst i{font-style:normal;font-family:"Barlow Condensed",sans-serif;font-weight:800;font-size:22px;color:#7affe0}.gst b{font-size:13.5px}.gst small{font-size:11px;color:var(--mute)}
.gst.mini{border-color:#a07a30;background:#2a1e0e}.gst.mini i{color:#ffc860}.gst.apex{border-color:#c05a3a;background:#2e140e}.gst.apex i{color:#ff7a5a}
.gar{align-self:center;color:#6a5640;font-size:22px}
.gcols{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:16px;margin-bottom:16px}
.gh{font-size:19px;color:var(--brass);margin:0 0 8px}
.ranks{display:grid;gap:6px}
.rk{display:grid;grid-template-columns:46px 1fr;grid-template-rows:auto auto;column-gap:10px;text-align:left;background:#1b130c;border:2px solid #3a2a1c;padding:8px 10px;min-height:0}
.rk .rn{grid-row:1/3;font-family:"Barlow Condensed",sans-serif;font-weight:800;font-size:26px;color:#c9b8ff;align-self:center;text-align:center}.rk b{font-size:15px}.rk small{font-size:11.5px;color:var(--mute)}
.rk.on{border-color:#c9b8ff;background:#231a2e;box-shadow:0 0 14px -4px #c9b8ff}.rk.lock{opacity:.45}
.gload{background:#1b130c;border:1px solid #3a2a1c;border-radius:12px;padding:12px 14px;display:flex;flex-direction:column}
.gl{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px dashed #3a2a1c;font-size:13px}.gl span{color:var(--mute)}.gl b{text-align:right}
.ggo{margin-top:auto;font-size:22px!important;padding:14px!important;letter-spacing:2px;background:linear-gradient(#7affe0,#2aa88a)!important;border-color:#b0fff0!important;color:#04201a!important;box-shadow:0 0 24px -4px #7affe0}
.gmaps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin-bottom:12px}
.gm{background:#1b130c;border:1px solid #3a2a1c;border-radius:10px;overflow:hidden;display:flex;flex-direction:column;gap:2px;padding-bottom:8px}.gm canvas{width:100%;height:auto;aspect-ratio:160/76;display:block;margin-bottom:4px}
.gm b{font-size:13px;padding:0 8px}.gm small{font-size:11px;color:var(--mute);padding:0 8px;line-height:1.4}.hechip2{font-size:11.5px;font-weight:700;padding:0 8px}
.gdbg{font-size:12.5px;color:var(--mute)}.gdbg summary{cursor:pointer}.gdrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}.gdrow input{width:60px;background:#14100c;color:var(--ink);border:1px solid var(--line);border-radius:6px;padding:7px}.gdrow select{flex:none}
.gfade{position:fixed;inset:0;z-index:50;pointer-events:none;background:radial-gradient(circle at 50% 45%,#bffff0,#2aa88a 30%,#020806 70%);animation:gfade 1.1s ease forwards}
@keyframes gfade{0%{opacity:0}35%{opacity:1}100%{opacity:0}}
@media (max-width:900px){.gcols{grid-template-columns:1fr}.gmaps{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
})();
