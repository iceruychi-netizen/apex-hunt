// =====================================================================
//  TRANG BỊ THEO NHÁNH HỆ — Vòng khắc: Hỏa → Mộc → Thổ → Băng → Thủy → Hỏa
//  Mỗi map/boss mang 1 hệ. Vũ khí hệ X đánh mạnh hơn hệ bị X khắc;
//  giáp hệ X giảm sát thương hệ X. Cây rèn: Gốc I → Gốc II → 5 nhánh × 3 bậc.
// =====================================================================
const HE = {
  moc: { name: 'Mộc', col: '#7ad04a', ic: '🌿', map: 0 },
  tho: { name: 'Thổ', col: '#d8a24a', ic: '⛰️', map: 1 },
  bang: { name: 'Băng', col: '#8fd8ff', ic: '❄️', map: 2 },
  hoa: { name: 'Hỏa', col: '#ff7a2e', ic: '🔥', map: 3 },
  thuy: { name: 'Thủy', col: '#3fa9ff', ic: '💧', map: 4 },
};
const HE_KEYS = ['moc', 'tho', 'bang', 'hoa', 'thuy'];
const KHAC = { hoa: 'moc', moc: 'tho', tho: 'bang', bang: 'thuy', thuy: 'hoa' };
const KHAC_BY = Object.fromEntries(Object.entries(KHAC).map(([a, d]) => [d, a]));
for (const k of HE_KEYS) { EL_COL[k] = HE[k].col; EL_NAMES[k] = HE[k].name; }
function heAff(a, d) { if (!a || !d) return 1; if (KHAC[a] === d) return 1.4; if (KHAC[d] === a) return 0.7; if (a === d) return 0.8; return 1; }
function bossHe(b) { const i = MAPS.findIndex((m) => m.mini === b.key || m.apex === b.key); return HE_KEYS[i] || null; }
const W_NAMES = { hoa: ['Hỏa Luyện', 'Viêm Ngục', 'Diệm Long'], moc: ['Mộc Linh', 'Thảo Mộc', 'Cổ Thụ Vương'], tho: ['Nham Thạch', 'Huyền Sa', 'Địa Mạch'], bang: ['Sương Giá', 'Vĩnh Hàn', 'Băng Hoàng'], thuy: ['Lam Triều', 'Thâm Hải', 'Hải Thần'] };
const A_NAMES = { hoa: ['Giáp Nham', 'Giáp Viêm Ngục', 'Giáp Diệm Long'], moc: ['Giáp Rêu', 'Giáp Thảo Mộc', 'Giáp Cổ Thụ'], tho: ['Giáp Sa Thạch', 'Giáp Đá Đen', 'Giáp Địa Mạch'], bang: ['Giáp Sương', 'Giáp Pha Lê', 'Giáp Băng Hoàng'], thuy: ['Giáp Lam Triều', 'Giáp Thâm Hải', 'Giáp Hải Thần'] };
const A_SKILL = {
  moc: ['Miễn Độc và Đảo phím', 'Hồi 0,3% HP mỗi giây'],
  tho: ['Không bị đẩy lùi bởi đòn T1', 'Nhận sát thương −8%'],
  bang: ['Miễn Tê cóng', 'Hồi thể lực +20%'],
  hoa: ['Miễn Bỏng', 'ATK +6%'],
  thuy: ['Miễn Tê liệt, nhìn trong tối +3 m', '+1 bình thuốc'],
};
function nodeRecipe(he, lv) {
  if (!he) return lv === 1 ? [[MAPS[0].common, 5], [MINI_MATS[0], 1]] : [];
  const i = HE[he].map;
  if (lv === 1) return [[MAPS[i].common, 6], [MINI_MATS[i], 1]];
  if (lv === 2) return [[MAPS[i].common, 8], [BOSS_COMMON[i], 2], [RECIPE_MATS[i][1], 1]];
  return [[RECIPE_MATS[i][0], 2], [RECIPE_MATS[i][1], 2], [BOSS_COMMON[i], 3], [GEMS[i], 1]];
}
// nút cây: g1, g2, <hệ><1..3>
function parseNode(id) { if (id === 'g1') return { he: null, lv: 0 }; if (id === 'g2') return { he: null, lv: 1 }; return { he: id.slice(0, -1), lv: +id.slice(-1) }; }
function nodeReq(id) { const { he, lv } = parseNode(id); if (!he) return lv === 1 ? 'g1' : null; return lv === 1 ? 'g2' : he + (lv - 1); }
function wNodeInfo(k, id) {
  const w = WEAPONS[k], { he, lv } = parseNode(id);
  const atk = !he ? w.atk[lv] : [w.atk[2], w.atk[3] + 3, w.atk[5]][lv - 1];
  return { id, he, lv, atk, elemVal: he ? atk * [0.22, 0.32, 0.45][lv - 1] : 0, name: !he ? (lv ? 'Tinh Luyện' : 'Sơ Khai') : W_NAMES[he][lv - 1], vtier: he ? HE[he].map + 1 : 0, rec: he ? nodeRecipe(he, lv) : nodeRecipe(null, lv) };
}
function aNodeInfo(id) {
  const { he, lv } = parseNode(id);
  const def = !he ? [0, 12][lv] : [28, 48, 72][lv - 1];
  const skills = he ? A_SKILL[he].slice(0, lv >= 3 ? 2 : lv >= 2 ? 1 : 0) : [];
  return { id, he, lv, def, res: he ? [0.2, 0.3, 0.45][lv - 1] : 0, name: !he ? (lv ? 'Giáp Da Thú' : 'Áo Vải') : A_NAMES[he][lv - 1], skills, rec: he ? nodeRecipe(he, lv) : nodeRecipe(null, lv) };
}
// ---------- dữ liệu lưu + chuyển đổi bản cũ ----------
function gearMigrate(S) {
  if (S.gear) return;
  const g = { w: {}, a: ['g1'] }, en = { gs: 'g1', db: 'g1', hm: 'g1', bw: 'g1' };
  for (const k of Object.keys(WEAPONS)) {
    g.w[k] = ['g1'];
    for (const t of (S.owned && S.owned[k]) || []) if (t > 0) { if (!g.w[k].includes('g2')) g.w[k].push('g2'); g.w[k].push(HE_KEYS[t - 1] + '1'); }
    const cur = S.equip && S.equip.tier ? S.equip.tier[k] : 0; if (cur > 0) en[k] = HE_KEYS[cur - 1] + '1';
  }
  for (const t of (S.owned && S.owned.armor) || []) if (t > 0) { if (!g.a.includes('g2')) g.a.push('g2'); g.a.push(HE_KEYS[t - 1] + '1'); }
  S.gear = g; S.equip = S.equip || {}; S.equip.wn = en; S.equip.an = S.equip.armor > 0 ? HE_KEYS[S.equip.armor - 1] + '1' : 'g1';
}
gearMigrate(SAVE);
const _defaultSaveG = defaultSave;
defaultSave = function () { const s = _defaultSaveG(); gearMigrate(s); return s; };
// ---------- chỉ số từ trang bị (gọi trong buildStats) ----------
function gearStats(save, ovr) {
  gearMigrate(save);
  const wk = save.equip.weapon, wn = (ovr && ovr.wn) || save.equip.wn[wk] || 'g1', an = (ovr && ovr.an) || save.equip.an || 'g1';
  const W_ = wNodeInfo(wk, wn), A_ = aNodeInfo(an);
  const g = { wk, wn, an, atk: W_.atk, he: W_.he, elemVal: W_.elemVal, vtier: W_.vtier, wname: W_.name, def: A_.def, aname: A_.name, ahe: A_.he, alv: A_.lv, res: A_.res, immune: [], noKnockT1: false, vision: 0, skills: A_.skills, extra: [] };
  if (A_.he && A_.lv >= 2) ({ moc: () => g.immune.push('poison', 'reverse'), tho: () => (g.noKnockT1 = true), bang: () => g.immune.push('frost'), hoa: () => g.immune.push('burn'), thuy: () => { g.immune.push('para'); g.vision = 3; } })[A_.he]();
  if (A_.he && A_.lv >= 3) g.extra.push({ moc: (s) => (s.regen = (s.regen || 0) + 0.003), tho: (s) => (s.dmgTaken *= 0.92), bang: (s) => (s.stamRegen *= 1.2), hoa: (s) => (s.atkMul *= 1.06), thuy: (s) => (s.potions += 1) }[A_.he]);
  return g;
}
function armorSkillText(st) { return st.askills && st.askills.length ? st.askills.join(' · ') : 'Không có'; }

// ---------- giao diện Lò rèn ----------
HUB.ftab = HUB.ftab || 'gs'; HUB.fsel = HUB.fsel || null;
function recHTML(rec) { return rec.map(([m, n]) => `<span class="${matCount(m) >= n ? 'ok' : 'no'}">${esc(m)} ${matCount(m)}/${n}</span>`).join(''); }
function canCraft(rec) { return rec.every(([m, n]) => matCount(m) >= n); }
function khacWheel() {
  const R = 62, cx = 80, cy = 74; const pts = HE_KEYS.map((k, i) => { const a = -Math.PI / 2 + (i * TAU) / 5; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R]; });
  const order = ['hoa', 'moc', 'tho', 'bang', 'thuy'];
  const P2 = (k) => pts[HE_KEYS.indexOf(k)];
  const arrows = order.map((a) => { const [x0, y0] = P2(a), [x1, y1] = P2(KHAC[a]); const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy); const sx = x0 + (dx / L) * 17, sy = y0 + (dy / L) * 17, ex = x1 - (dx / L) * 19, ey = y1 - (dy / L) * 19; return `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${HE[a].col}" stroke-width="2.5" marker-end="url(#ah)" opacity=".9"/>`; }).join('');
  const nodes = HE_KEYS.map((k) => { const [x, y] = P2(k); return `<circle cx="${x}" cy="${y}" r="15" fill="#1b130c" stroke="${HE[k].col}" stroke-width="2"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14">${HE[k].ic}</text><text x="${x}" y="${y + 29}" text-anchor="middle" font-size="10.5" fill="${HE[k].col}" font-weight="700">${HE[k].name}</text>`; }).join('');
  return `<svg class="wheel" viewBox="0 0 160 160" width="160" height="160"><defs><marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#e8d6b0"/></marker></defs>${arrows}${nodes}</svg>`;
}
function treeHTML(kind) {
  const isA = kind === 'armor';
  const own = isA ? SAVE.gear.a : SAVE.gear.w[kind];
  const eq = isA ? SAVE.equip.an : SAVE.equip.wn[kind];
  const info = (id) => (isA ? aNodeInfo(id) : wNodeInfo(kind, id));
  const node = (id) => {
    const f = info(id), have = own.includes(id), req = nodeReq(id), open = !req || own.includes(req), can = !have && open && canCraft(f.rec);
    const col = f.he ? HE[f.he].col : '#c8b89a';
    const stat = isA ? `DEF ${f.def}${f.he ? ` · Kháng ${HE[f.he].name} ${Math.round(f.res * 100)}%` : ''}` : `ATK ${Math.round(f.atk)}${f.he ? ` · ${HE[f.he].name} ${Math.round(f.elemVal)}` : ''}`;
    return `<button class="tnode ${have ? 'own' : can ? 'can' : open ? 'open' : 'lock'} ${eq === id ? 'eq' : ''} ${HUB.fsel === id ? 'sel' : ''}" style="--hc:${col}" onclick="HUB.fsel='${id}';showLobby()">
      <i>${f.he ? HE[f.he].ic : '⚒️'}</i><b>${f.name}</b><span>${stat}</span>${eq === id ? '<em>Đang dùng</em>' : have ? '<em>Đã có</em>' : can ? '<em>Rèn được</em>' : ''}</button>`;
  };
  const branches = HE_KEYS.map((h) => `<div class="branch" style="--hc:${HE[h].col}"><div class="bh">${HE[h].ic} Nhánh ${HE[h].name}<small>${isA ? `giảm sát thương ${HE[h].name}` : `khắc ${HE[KHAC[h]].ic} ${HE[KHAC[h]].name}`}</small></div>${[1, 2, 3].map((lv) => node(h + lv)).join('<span class="arr">›</span>')}</div>`).join('');
  return `<div class="tree"><div class="troot">${node('g1')}<span class="arr">›</span>${node('g2')}<div class="tfan">↓ từ bậc 2 tách 5 nhánh hệ — mỗi nhánh 3 bậc</div></div><div class="branches">${branches}</div></div>`;
}
function detailHTML(kind) {
  const isA = kind === 'armor', id = HUB.fsel || (isA ? SAVE.equip.an : SAVE.equip.wn[kind]);
  const own = isA ? SAVE.gear.a : SAVE.gear.w[kind];
  const f = isA ? aNodeInfo(id) : wNodeInfo(kind, id);
  const have = own.includes(id), req = nodeReq(id), open = !req || own.includes(req), can = !have && open && canCraft(f.rec);
  const reqName = req ? (isA ? aNodeInfo(req).name : wNodeInfo(kind, req).name) : '';
  let lines = '';
  if (isA) {
    lines += `<div class="dl"><span>Phòng thủ</span><b>${f.def}</b></div><div class="dl"><span>Máu tối đa</span><b>${Math.round(100 + f.def * 2.2)}</b></div>`;
    if (f.he) lines += `<div class="dl"><span>Kháng hệ</span><b style="color:${HE[f.he].col}">${HE[f.he].ic} ${HE[f.he].name} −${Math.round(f.res * 100)}% sát thương</b></div><div class="dl"><span>Hợp map</span><b>${MAPS[HE[f.he].map].name}</b></div>`;
    lines += `<div class="dl"><span>Kỹ năng</span><b>${f.skills.length ? f.skills.join(' · ') : (f.he ? 'Mở ở bậc II' : 'Không có')}</b></div>`;
    lines += `<div class="dl"><span>Ngoại hình</span><b>${f.lv === 0 && !f.he ? 'Áo vải, mũ da' : !f.he ? 'Giáp da thú, giáp vai 1 lớp' : f.lv === 1 ? 'Tấm giáp ngực + mũ hệ ' + HE[f.he].name : f.lv === 2 ? '+ giáp vai 2 lớp, ốp má, sừng/mào hệ, ốp gối' : '+ vương miện hệ, rune phát sáng, găng giáp, áo choàng hệ'}</b></div>`;
  } else {
    lines += `<div class="dl"><span>Tấn công</span><b>${Math.round(f.atk)}</b></div>`;
    if (f.he) lines += `<div class="dl"><span>Sát thương hệ</span><b style="color:${HE[f.he].col}">${HE[f.he].ic} ${HE[f.he].name} +${Math.round(f.elemVal)}</b></div><div class="dl"><span>Khắc</span><b>${HE[KHAC[f.he]].ic} ${HE[KHAC[f.he]].name} (${MAPS[HE[KHAC[f.he]].map].name}): sát thương ×1,4</b></div><div class="dl"><span>Bị kháng</span><b>${HE[KHAC_BY[f.he]].name} ×0,7 · cùng hệ ${HE[f.he].name} ×0,8</b></div>`;
    lines += `<div class="dl"><span>Ngoại hình</span><b>${!f.he ? (f.lv ? 'Thép tôi, chuôi quấn da' : 'Sắt rèn thô') : ['Lưỡi mang vân ' + HE[f.he].name, 'Lưỡi lớn hơn, chắn tay chạm hệ, rune khắc', 'Hình dạng hoàn chỉnh của hệ, lõi phát sáng'][f.lv - 1]}</b></div>`;
  }
  const using = isA ? SAVE.equip.an === id : SAVE.equip.weapon === kind && SAVE.equip.wn[kind] === id;
  const btn = have ? `<button class="pri" ${using ? 'disabled' : ''} onclick="equipNode('${kind}','${id}')">${using ? 'Đang dùng' : isA ? 'Mặc giáp này' : 'Trang bị ' + WEAPONS[kind].name + ' ' + f.name}</button>`
    : `<button class="pri" ${can ? '' : 'disabled'} onclick="craftNode('${kind}','${id}')">Rèn</button>`;
  return `<div class="fdet" style="--hc:${f.he ? HE[f.he].col : '#c8b89a'}">
    <div class="fdh">${f.he ? HE[f.he].ic : '⚒️'} ${isA ? '' : WEAPONS[kind].name + ' '}${f.name}</div>
    ${lines}
    ${have ? '' : `<div class="rl">${open ? 'Nguyên liệu' : 'Cần rèn trước: ' + reqName}</div><div class="rec">${recHTML(f.rec)}</div>`}
    <div class="gorow">${btn}</div>${!isA && SAVE.equip.weapon !== kind ? `<div style="margin-top:8px;font-size:12px;color:var(--mute);line-height:1.45">Đang mang: ${WEAPONS[SAVE.equip.weapon].name}. Bấm Trang bị để đổi sang ${WEAPONS[kind].name}.</div>` : ''}
  </div>`;
}
hubForge = function () {
  const tabs = [...Object.entries(WEAPONS).map(([k, w]) => [k, w.name]), ['armor', 'Giáp']];
  const k = HUB.ftab;
  return `<h2>Lò rèn <small class="fsub">Cây nâng cấp theo hệ</small></h2>
    <div class="ftabs">${tabs.map(([t, n]) => `<button class="${k === t ? 'on' : ''}" onclick="HUB.ftab='${t}';HUB.fsel=null;showLobby()">${n}${t !== 'armor' && SAVE.equip.weapon === t ? ' ★' : ''}</button>`).join('')}</div>
    <div class="fgrid"><div class="fside">${detailHTML(k)}<div class="wheelbox">${khacWheel()}<div class="wtxt"><b>Vòng khắc hệ</b>Mũi tên = khắc chế.<br>Vũ khí đúng hệ khắc: <b>×1,4</b><br>Đánh vào hệ khắc mình: <b>×0,7</b><br>Giáp hệ X giảm sát thương<br>của boss/quái hệ X.</div></div></div><div>${treeHTML(k)}</div></div>`;
};
function craftNode(kind, id) {
  const isA = kind === 'armor', f = isA ? aNodeInfo(id) : wNodeInfo(kind, id), own = isA ? SAVE.gear.a : SAVE.gear.w[kind];
  const req = nodeReq(id); if (own.includes(id) || (req && !own.includes(req)) || !canCraft(f.rec)) return;
  f.rec.forEach(([m, n]) => { SAVE.mats[m] -= n; });
  own.push(id); equipNode(kind, id, true);
  if (typeof SFX !== 'undefined') SFX.chest();
}
function equipNode(kind, id, quiet) { if (kind === 'armor') SAVE.equip.an = id; else { SAVE.equip.wn[kind] = id; SAVE.equip.weapon = kind; } persist(); showLobby(); }
dbgMats = function () { for (let i = 0; i < 5; i++) for (const m of [...RECIPE_MATS[i], MINI_MATS[i], MAPS[i].common, BOSS_COMMON[i], GEMS[i]]) SAVE.mats[m] = (SAVE.mats[m] || 0) + (m === MAPS[i].common ? 12 : 5); persist(); showLobby(); };
// thông tin hệ ở tab Đi săn
const _hubHuntG = hubHunt;
hubHunt = function () {
  const h = HE_KEYS[HUB.map];
  return _hubHuntG().replace('<p class="hz">', `<p class="hechip"><span style="color:${HE[h].col}">${HE[h].ic} Hệ ${HE[h].name}</span> · Nên mang vũ khí <b style="color:${HE[KHAC_BY[h]].col}">${HE[KHAC_BY[h]].ic} ${HE[KHAC_BY[h]].name}</b> · giáp <b style="color:${HE[h].col}">${HE[h].ic} ${HE[h].name}</b> · tránh vũ khí ${HE[KHAC[h]].name} và ${HE[h].name}</p><p class="hz">`);
};
