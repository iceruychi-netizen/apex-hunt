// =====================================================================
//  SẢNH CHỜ / TRẠI SĂN (Base Camp Hub)
// =====================================================================
const HUB = { tab: 'hunt', map: 0, stage: 1 };
const MAP_INFO = [
  { hazard: 'Bùn lầy làm chậm · Hoa phun bào tử độc · Màn 11–19: sương mù, bẫy gai độc', el: 'Độc' },
  { hazard: 'Hố cát lún · Bão cát giảm tầm nhìn và đẩy lùi · Màn 11–19: hẻm đá đỏ, cát lún hút vào tâm', el: 'Bão cát' },
  { hazard: 'Mặt băng trơn có quán tính · Cột băng phá được · Màn 11–19: bão tuyết tích Tê Cóng, khí lạnh phun', el: 'Tê cóng' },
  { hazard: 'Sông dung nham · Vũng lửa gây Bỏng · Màn 11–19: thiên thạch lửa rơi', el: 'Bỏng' },
  { hazard: 'Tầm nhìn hẹp, chỉ thấy nguồn phát quang · Màn 11–19: gần như tối hoàn toàn, hải lưu đẩy', el: 'Tê liệt' },
];
const MEAL_RES = ['poison', null, 'frost', 'burn', 'para'];
const RES_NAME = { poison: 'Độc', frost: 'Tê cóng', burn: 'Bỏng', para: 'Tê liệt' };
function weaponCanvasHTML(k, t, cls = 'wcv') { return `<canvas class="${cls}" data-w="${k}" data-t="${t}" width="220" height="120"></canvas>`; }
function paintHubCanvases() {
  for (const c of UI.el.querySelectorAll('canvas[data-w]')) drawWeaponIcon(c.getContext('2d'), c.dataset.w, +c.dataset.t, c.width, c.height, null);
  for (const c of UI.el.querySelectorAll('canvas[data-map]')) drawThumb(c.getContext('2d'), c.width, c.height, +c.dataset.map);
}
function showLobby() {
  SCENE = 'lobby'; RUN = null; PAUSED = false;
  const tabs = [['hunt', 'Đi săn'], ['forge', 'Lò rèn'], ['kitchen', 'Bếp trại'], ['store', 'Kho đồ']];
  const body = HUB.tab === 'hunt' ? hubHunt() : HUB.tab === 'forge' ? hubForge() : HUB.tab === 'kitchen' ? hubKitchen() : hubStore();
  const st = buildStats(SAVE, [], SAVE.meal);
  showUI(`<div class="hub">
    <aside class="nav">
      <div class="logo"><span>APEX</span> HUNT<small>Trại Săn</small></div>
      ${tabs.map(([k, n]) => `<button class="tab ${HUB.tab === k ? 'on' : ''}" onclick="HUB.tab='${k}';showLobby()">${n}</button>`).join('')}
      <div class="dbg2">
        <div class="dh">Thử nghiệm</div>
        <label><input type="checkbox" ${DEBUG.dmgMul > 1 ? 'checked' : ''} onchange="DEBUG.dmgMul=this.checked?3:1"> Sát thương ×3</label>
        <label><input type="checkbox" ${DEBUG.god ? 'checked' : ''} onchange="DEBUG.god=this.checked"> Bất tử</label>
        <label><input type="checkbox" ${DEBUG.hitbox ? 'checked' : ''} onchange="DEBUG.hitbox=this.checked"> Hitbox (H)</label>
        <label><input type="checkbox" ${UI.colorblind ? 'checked' : ''} onchange="UI.colorblind=this.checked"> Hoa văn mù màu</label>
        <button onclick="dbgUnlock()">Mở mọi map</button><button onclick="dbgMats()">+5 nguyên liệu</button><button onclick="dbgReset()">Xóa dữ liệu</button>
      </div>
    </aside>
    <main class="panel">${body}</main>
    <section class="hero">
      <div class="herocard">
        <div class="hn">Thợ săn</div>
        <div class="hrow"><b>${WEAPONS[st.weapon].name} ${st.weaponName}</b><span>${DMG_TYPES[WEAPONS[st.weapon].type]}${st.elem ? ' · ' + EL_NAMES[st.elem] : ''}</span></div>
        <div class="stats">
          <div><span>Tấn công</span><b>${Math.round(st.atk)}</b></div><div><span>Phòng thủ</span><b>${st.def}</b></div>
          <div><span>Máu</span><b>${Math.round(st.maxHp)}</b></div><div><span>Bình thuốc</span><b>${st.potions + (SAVE.extraPot || 0)}</b></div>
        </div>
        <div class="hs">${st.armorName}${st.ahe ? ' · Kháng ' + EL_NAMES[st.ahe] + ' ' + Math.round(st.resVal * 100) + '%' : ''}: ${armorSkillText(st)}${SAVE.meal != null ? ` · Món: ${MEALS[SAVE.meal].name}` : ''}</div>
      </div>
    </section>
  </div>`, false);
  paintHubCanvases();
}
function hubHunt() {
  const sel = HUB.map, m = MAPS[sel], open = sel < SAVE.unlocked, mini = BOSSDEF[m.mini], apex = BOSSDEF[m.apex];
  const cards = MAPS.map((q, i) => `<button class="mcard ${i === sel ? 'on' : ''} ${i < SAVE.unlocked ? '' : 'lock'}" onclick="HUB.map=${i};showLobby()"><canvas data-map="${i}" width="200" height="96"></canvas><span class="mt">${i + 1}. ${q.name}</span>${i < SAVE.unlocked ? '' : '<span class="lk">Đã khóa</span>'}</button>`).join('');
  const parts = (d) => d.parts.filter((p) => p.brk).map((p) => `<li><b>${p.name}</b><span>${p.mat}</span></li>`).join('');
  const stageBtns = Array.from({ length: 20 }, (_, i) => i + 1).map((n) => `<button class="sb ${n === 10 ? 'mini' : n === 20 ? 'apex' : n >= 11 ? 'deep' : ''} ${HUB.stage === n ? 'on' : ''}" onclick="HUB.stage=${n};showLobby()">${n}</button>`).join('');
  return `<h2>Chọn khu săn</h2><div class="mgrid">${cards}</div>
    <div class="mdetail">
      <div class="md1">
        <h3>${m.name} <small>${m.en}</small></h3>
        <p class="hz">${MAP_INFO[sel].hazard}</p>
        <div class="mons">
          <div class="mon"><div class="ml">Quái thường</div>${m.mobs.map((q) => `<div class="mn">${q.name}</div>`).join('')}<div class="ms">Rơi: ${m.common}</div></div>
          <div class="mon"><div class="ml">Mini-Boss · Màn 10</div><div class="mn">${mini.name}</div><ul>${parts(mini)}</ul></div>
          <div class="mon big"><div class="ml">Đại Boss · Màn 20</div><div class="mn">${apex.name} <small>${apex.en}</small></div><ul>${parts(apex)}</ul></div>
        </div>
      </div>
      ${open ? `<div class="go">
        <div class="ml">Chọn màn bắt đầu</div><div class="stg">${stageBtns}</div>
        <div class="gorow">
          <button class="pri big" onclick="startRun(${sel},${HUB.stage === 1 ? 'undefined' : HUB.stage})">Xuất phát · Màn ${HUB.stage}</button>
          <button onclick="startRun(${sel},'mini')">Nhảy nhanh: Mini-Boss</button>
          <button onclick="startRun(${sel},'apex')">Nhảy nhanh: Đại Boss</button>
        </div>
      </div>` : `<div class="go"><div class="lockmsg">Hạ Đại Boss của khu trước để mở khu này, hoặc bấm “Mở mọi map” ở mục Thử nghiệm.</div></div>`}
    </div>`;
}
function hubForge() {
  const eq = SAVE.equip;
  const SK = { gs: 'E · Trảm Địa Chấn (50 năng lượng): chém bổ tạo khe nứt 6,5 m', db: 'E · Lốc Xoáy (40 năng lượng): 6 nhát quanh người', hm: 'E · Địa Chấn Bạo Kích (50 năng lượng): nhảy đập vùng 3,5 m, gây KO mạnh', bw: 'E · Đạn Xuyên Nguyên Tố (35 năng lượng, hồi 2 s)' };
  const cards = Object.entries(WEAPONS).map(([k, w]) => {
    const own = SAVE.owned[k], cur = eq.tier[k] || 0, next = Math.max(...own) + 1;
    const rec = next <= 5 ? recipeFor(next) : null, ok = rec && rec.every(([m, n]) => matCount(m) >= n);
    return `<div class="wcard ${eq.weapon === k ? 'on' : ''}">
      ${weaponCanvasHTML(k, cur)}
      <div class="wn">${w.name} <span class="tag">${DMG_TYPES[w.type]}</span></div>
      <div class="wd">${w.desc}</div><div class="wd sk">${SK[k]}</div>
      <div class="wrow"><select onchange="SAVE.equip.tier['${k}']=+this.value;persist();showLobby()">${own.map((t) => `<option value="${t}" ${cur === t ? 'selected' : ''}>Bậc ${t} · ${TIER_NAMES[t]} · ATK ${w.atk[t]}${TIER_ELEM[t] ? ' · ' + EL_NAMES[TIER_ELEM[t]] : ''}</option>`).join('')}</select>
      <button class="${eq.weapon === k ? 'pri' : ''}" onclick="SAVE.equip.weapon='${k}';persist();showLobby()">${eq.weapon === k ? 'Đang dùng' : 'Trang bị'}</button></div>
      ${rec ? `<div class="rec"><div class="rl">Rèn bậc ${next} · ${TIER_NAMES[next]}</div>${rec.map(([m, n]) => `<span class="${matCount(m) >= n ? 'ok' : 'no'}">${m} ${matCount(m)}/${n}</span>`).join('')}<button ${ok ? '' : 'disabled'} onclick="craft('${k}',${next})">Rèn</button></div>` : '<div class="rec"><div class="rl">Đã rèn tối đa</div></div>'}
    </div>`;
  }).join('');
  const aOwn = SAVE.owned.armor, aNext = Math.max(...aOwn) + 1, aRec = aNext <= 5 ? recipeFor(aNext) : null, aOk = aRec && aRec.every(([m, n]) => matCount(m) >= n);
  return `<h2>Lò rèn</h2><div class="wgrid">${cards}</div>
    <div class="armor"><div class="wn">Giáp</div>
      <select onchange="setArmor(+this.value)">${aOwn.map((t) => `<option value="${t}" ${eq.armor === t ? 'selected' : ''}>${ARMORS[t].name} · DEF ${ARMORS[t].def} · ${ARMORS[t].skill}</option>`).join('')}</select>
      ${aRec ? `<div class="rec"><div class="rl">Rèn ${ARMORS[aNext].name}</div>${aRec.map(([m, n]) => `<span class="${matCount(m) >= n ? 'ok' : 'no'}">${m} ${matCount(m)}/${n}</span>`).join('')}<button ${aOk ? '' : 'disabled'} onclick="craft('armor',${aNext})">Rèn</button></div>` : ''}
    </div>`;
}
function hubKitchen() {
  const meals = MEALS.map((m, i) => { const have = matCount(MAPS[m.map].common), r = MEAL_RES[i]; return `<button class="meal2 ${SAVE.meal === i ? 'on' : ''} ${have >= 2 ? '' : 'dim'}" ${have >= 2 ? '' : 'disabled'} onclick="pickMeal(${SAVE.meal === i ? 'null' : i});showLobby()"><span class="mi m${i}"></span><b>${m.name}</b><span>${m.desc}${r ? ` · Kháng ${RES_NAME[r]} (thời gian hiệu ứng −50%)` : ''}</span><small>2 ${MAPS[m.map].common} · có ${have}</small></button>`; }).join('');
  const extra = SAVE.extraPot || 0;
  return `<h2>Bếp trại & chuẩn bị</h2><p class="hz">Chọn 1 món trước chuyến săn. Món ăn chỉ được tiêu hao khi bắt đầu chuyến.</p><div class="kgrid">${meals}</div>
    <h2 style="margin-top:22px">Túi thuốc</h2>
    <div class="pot"><div><b>Bình hồi phục</b><span>Mặc định 3 bình mỗi chuyến, mỗi bình hồi 40% HP. Pha thêm tối đa 2 bình, mỗi bình tốn 3 nguyên liệu quái thường bất kỳ.</span></div>
      <div class="potn">+${extra}</div><button onclick="brewPotion()" ${extra >= 2 || totalCommon() < 3 ? 'disabled' : ''}>Pha thêm</button></div>`;
}
function hubStore() {
  const groups = MAPS.map((m, i) => { const names = [m.common, MINI_MATS[i], BOSS_COMMON[i], ...RECIPE_MATS[i], GEMS[i]]; const extra = BOSSDEF[m.apex].parts.filter((p) => p.mat && !names.includes(p.mat)).map((p) => p.mat); const all = [...new Set([...names, ...extra])]; return `<div class="sg"><canvas data-map="${i}" width="120" height="58"></canvas><div><div class="wn">${m.name}</div><div class="mats">${all.map((n) => `<span class="mat ${matCount(n) ? '' : 'zero'}">${esc(n)} ×${matCount(n)}</span>`).join('')}</div></div></div>`; }).join('');
  return `<h2>Kho đồ</h2>${groups}`;
}
function totalCommon() { return MAPS.reduce((s, m) => s + matCount(m.common), 0); }
function brewPotion() {
  if ((SAVE.extraPot || 0) >= 2) return;
  let need = 3; for (const m of MAPS) { const k = m.common; const take = Math.min(need, matCount(k)); SAVE.mats[k] = matCount(k) - take; need -= take; if (!need) break; }
  if (need > 0) return;
  SAVE.extraPot = (SAVE.extraPot || 0) + 1; persist(); showLobby();
}
// kháng nguyên tố từ món ăn + thuốc pha thêm (móc vào buildStats/startRun)
const _buildStats0 = buildStats;
buildStats = function (save, talents, meal) {
  const s = _buildStats0(save, talents, meal);
  s.resist = []; if (meal != null && MEAL_RES[meal]) s.resist.push(MEAL_RES[meal]);
  return s;
};
const _startRun0 = startRun;
startRun = function (mapIdx, jump) {
  const extra = SAVE.extraPot || 0; SAVE.extraPot = 0;
  _startRun0(mapIdx, jump);
  if (P) { P.potions += extra; P.st.potions += extra; }
};
const _addStatus0 = addStatus;
addStatus = function (kind, dur, frost) {
  if (P && P.st.resist && P.st.resist.includes(kind)) { if (kind === 'frost') return _addStatus0(kind, dur, (frost || 30) * 0.5); return _addStatus0(kind, Math.round((dur || { poison: 480, reverse: 180, burn: 300, para: 45, blind: 360 }[kind] || 60) * 0.5), frost); }
  return _addStatus0(kind, dur, frost);
};
