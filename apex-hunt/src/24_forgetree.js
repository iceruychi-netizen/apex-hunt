// =====================================================================
//  CÂY RÈN DẠNG NHÁNH CÂY (Lò Rèn)
//  Rễ + thân = Sơ Khai → Tinh Luyện; tại ngã ba tách 5 cành hệ, mỗi cành 3 bậc.
//  Cành đã rèn có mạch nhựa phát sáng màu hệ và tán lá tươi; cành chưa có thì khô, tối.
// =====================================================================
const TREE = { W: 1000, H: 900, base: [500, 900], fork: [500, 585], g1: [500, 805], g2: [500, 650], T: [0.38, 0.7, 1] };
const TREE_ENDS = { moc: [95, 215], tho: [295, 130], bang: [500, 92], hoa: [705, 130], thuy: [905, 215] };
function bz(P, t) { const u = 1 - t; return [0, 1].map((k) => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]); }
function bzD(P, t) { const u = 1 - t; return [0, 1].map((k) => 3 * u * u * (P[1][k] - P[0][k]) + 6 * u * t * (P[2][k] - P[1][k]) + 3 * t * t * (P[3][k] - P[2][k])); }
function branchCurve(he) {
  const [ex, ey] = TREE_ENDS[he], [fx, fy] = TREE.fork, dx = ex - fx;
  return [[fx + dx * 0.04, fy], [fx + dx * 0.66, fy - 18], [ex - dx * 0.06, ey + 250], [ex, ey]];
}
// đa giác thuôn dọc một đường cong
function taperPath(P, w0, w1, t0 = 0, t1 = 1, n = 26) {
  const L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + (t1 - t0) * (i / n), p = bz(P, t), d = bzD(P, t), l = Math.hypot(d[0], d[1]) || 1, nx = -d[1] / l, ny = d[0] / l;
    const w = (w0 + (w1 - w0) * (i / n)) / 2; L.push([p[0] + nx * w, p[1] + ny * w]); R.push([p[0] - nx * w, p[1] - ny * w]);
  }
  const pts = [...L, ...R.reverse()];
  return 'M' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' L') + ' Z';
}
function curveD(P, t0 = 0, t1 = 1, n = 20) { let s = ''; for (let i = 0; i <= n; i++) { const p = bz(P, t0 + (t1 - t0) * (i / n)); s += (i ? ' L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1); } return s; }
function treeHTML(kind) {
  const isA = kind === 'armor';
  const own = isA ? SAVE.gear.a : SAVE.gear.w[kind];
  const eq = isA ? SAVE.equip.an : SAVE.equip.weapon === kind ? SAVE.equip.wn[kind] : null;
  const info = (id) => (isA ? aNodeInfo(id) : wNodeInfo(kind, id));
  const R = seeded(kind.length * 977 + 13);
  let svg = `<defs>
    <linearGradient id="bark" x1="0" x2="1"><stop offset="0" stop-color="#24160a"/><stop offset=".35" stop-color="#5e4024"/><stop offset=".6" stop-color="#4a3018"/><stop offset="1" stop-color="#1c1006"/></linearGradient>
    <radialGradient id="tglow" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="#3a2a14" stop-opacity=".9"/><stop offset="1" stop-color="#0e0906" stop-opacity="0"/></radialGradient>
    <filter id="glw" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
    <filter id="glw2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter></defs>
    <rect width="1000" height="900" fill="url(#tglow)"/>`;
  // sao / đom đóm
  for (let i = 0; i < 40; i++) svg += `<circle cx="${(R() * 1000).toFixed(0)}" cy="${(R() * 560).toFixed(0)}" r="${(0.8 + R() * 1.6).toFixed(1)}" fill="#ffe8b0" opacity="${(0.15 + R() * 0.35).toFixed(2)}"/>`;
  // gò đất + rễ
  svg += `<ellipse cx="500" cy="912" rx="470" ry="70" fill="#1a110a"/><ellipse cx="500" cy="900" rx="300" ry="34" fill="#22170c"/>`;
  for (const [ex, ey, w] of [[180, 905, 30], [320, 895, 34], [640, 898, 34], [830, 908, 28], [250, 880, 18], [760, 884, 18]]) {
    const P = [[500 + (ex - 500) * 0.05, 860], [500 + (ex - 500) * 0.3, 880], [ex - (ex - 500) * 0.2, ey - 6], [ex, ey]];
    svg += `<path d="${taperPath(P, w, 3)}" fill="url(#bark)" stroke="#0e0804" stroke-width="2.5"/>`;
  }
  // thân
  const trunk = [[500, 905], [488, 800], [514, 690], [500, 585]];
  svg += `<path d="${taperPath(trunk, 104, 50)}" fill="url(#bark)" stroke="#0e0804" stroke-width="3"/>`;
  for (let i = 0; i < 7; i++) { const off = (i - 3) * 9; svg += `<path d="${curveD([[500 + off * 1.3, 880], [490 + off, 790], [512 + off * 0.8, 690], [500 + off * 0.5, 610]], 0.04, 0.95)}" stroke="#1a0e06" stroke-width="${1.5 + R() * 1.5}" fill="none" opacity=".55"/>`; }
  // mạch nhựa thân (Sơ Khai luôn có, Tinh Luyện nếu đã rèn)
  const hasG2 = own.includes('g2');
  const vein = (d, col, on) => on ? `<path d="${d}" stroke="${col}" stroke-width="9" fill="none" opacity=".55" filter="url(#glw)" stroke-linecap="round"/><path d="${d}" stroke="${col}" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#fff8e0" stroke-width="1.1" fill="none" opacity=".8" stroke-linecap="round"/>` : `<path d="${d}" stroke="#0e0804" stroke-width="2.5" fill="none" opacity=".7" stroke-dasharray="6 7"/>`;
  svg += vein(curveD(trunk, 0, 0.27), '#e8c070', true) + vein(curveD(trunk, 0.27, 1), '#e8c070', hasG2);
  // cành
  const nodesPos = [];
  for (const he of HE_KEYS) {
    const P = branchCurve(he), col = HE[he].col, ownN = [1, 2, 3].map((lv) => own.includes(he + lv)), alive = ownN[0];
    svg += `<path d="${taperPath(P, 38, 9, 0, 1.0)}" fill="url(#bark)" stroke="#0e0804" stroke-width="2.5" ${alive ? '' : 'opacity=".78"'}/>`;
    // cành con trang trí
    for (const [t, sd, L] of [[0.3, 1, 60], [0.55, -1, 70], [0.84, 1, 46]]) {
      const p = bz(P, t), d = bzD(P, t), l = Math.hypot(d[0], d[1]), nx = (-d[1] / l) * sd, ny = (d[0] / l) * sd;
      const tip = [p[0] + nx * L + (d[0] / l) * L * 0.6, p[1] + ny * L * 0.5 + (d[1] / l) * L * 0.6 - 20];
      svg += `<path d="${taperPath([p, [p[0] + nx * L * 0.3, p[1] + ny * L * 0.3 - 6], [tip[0] - nx * 10, tip[1] + 8], tip], 10, 2)}" fill="url(#bark)" stroke="#0e0804" stroke-width="1.5"/>`;
      // lá ở đầu cành con
      for (let k = 0; k < 6; k++) svg += leafSVG(he, tip[0] + (R() - 0.5) * 34, tip[1] + (R() - 0.5) * 26, R() * 6.28, 0.8 + R() * 0.5, alive, R);
    }
    // mạch nhựa từng đoạn
    const ts = [0, ...TREE.T];
    for (let s = 0; s < 3; s++) svg += vein(curveD(P, ts[s], ts[s + 1]), col, ownN[s]);
    // tán lá quanh các nút
    for (let s = 0; s < 3; s++) { const p = bz(P, TREE.T[s]); const n = s === 2 ? 14 : 8; for (let k = 0; k < n; k++) { const a = R() * 6.28, r = 38 + R() * (s === 2 ? 46 : 26); svg += leafSVG(he, p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r * 0.75 - (s === 2 ? 14 : 0), a + 1.57, 0.9 + R() * 0.7, ownN[s] || (s === 0 && alive), R); } }
    // quầng sáng nút đã có
    for (let s = 0; s < 3; s++) if (ownN[s]) { const p = bz(P, TREE.T[s]); svg += `<circle cx="${p[0]}" cy="${p[1]}" r="46" fill="${col}" opacity=".35" filter="url(#glw2)"/>`; }
    // tên cành
    const [ex, ey] = TREE_ENDS[he];
    svg += `<text x="${ex}" y="${ey - 58}" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="25" fill="${col}" stroke="#0a0604" stroke-width="5" paint-order="stroke">${HE[he].ic} ${HE[he].name}</text>`;
    svg += `<text x="${ex}" y="${ey - 38}" text-anchor="middle" font-size="15" fill="#c8b494" stroke="#0a0604" stroke-width="4" paint-order="stroke">${isA ? 'kháng ' + HE[he].name : 'khắc ' + HE[KHAC[he]].name}</text>`;
    TREE.T.forEach((t, s) => nodesPos.push([he + (s + 1), bz(P, t)]));
  }
  nodesPos.push(['g1', TREE.g1], ['g2', TREE.g2]);
  const nodes = nodesPos.map(([id, [x, y]]) => {
    const f = info(id), have = own.includes(id), req = nodeReq(id), open = !req || own.includes(req), can = !have && open && canCraft(f.rec);
    const col = f.he ? HE[f.he].col : '#e0b050';
    const stat = isA ? `DEF ${f.def}` : `ATK ${Math.round(f.atk)}`;
    const cls = have ? 'own' : can ? 'can' : open ? 'open' : 'lock';
    const tag = eq === id ? 'Đang dùng' : have ? '' : can ? 'Rèn được' : '';
    return `<button class="bnode ${cls} ${eq === id ? 'eq' : ''} ${HUB.fsel === id ? 'sel' : ''} ${f.he ? '' : 'root'}" style="left:${(x / 10).toFixed(2)}%;top:${(y / 9).toFixed(2)}%;--hc:${col}" onclick="HUB.fsel='${id}';showLobby()" title="${esc(f.name)}">
      <i>${f.he ? HE[f.he].ic : '⚒️'}</i><span class="lv">${f.he ? ROMAN[f.lv - 1] : f.lv ? 'II' : 'I'}</span>
      <span class="bl"><b>${f.name}</b><small>${stat}${tag ? ' · <em>' + tag + '</em>' : ''}</small></span></button>`;
  }).join('');
  return `<div class="btree"><svg viewBox="0 0 1000 900" preserveAspectRatio="xMidYMid meet">${svg}</svg>${nodes}</div>`;
}
function leafSVG(he, x, y, a, s, on, R) {
  const col = HE[he].col, base = on ? col : '#4a4034', op = on ? (0.75 + R() * 0.25).toFixed(2) : '0.42', dark = darkHex(on ? col : '#4a4034', 0.45);
  const tr = `transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(a * 57.3).toFixed(0)}) scale(${s.toFixed(2)})"`;
  if (he === 'bang') return `<path ${tr} d="M0,-13 L6,0 L0,13 L-6,0 Z" fill="${on ? '#dff6ff' : base}" stroke="${dark}" stroke-width="1.5" opacity="${op}"/>`;
  if (he === 'hoa') return `<path ${tr} d="M0,-14 C8,-6 7,6 0,12 C-7,6 -8,-6 0,-14 Z" fill="${base}" stroke="${dark}" stroke-width="1.5" opacity="${op}"/>${on ? `<circle ${tr} cx="0" cy="2" r="3" fill="#ffe08a" opacity=".9"/>` : ''}`;
  if (he === 'tho') return `<path ${tr} d="M-9,-6 L7,-9 L10,5 L-3,10 L-11,3 Z" fill="${base}" stroke="${dark}" stroke-width="1.5" opacity="${op}"/>`;
  if (he === 'thuy') return `<path ${tr} d="M0,-13 C9,-3 7,9 0,11 C-7,9 -9,-3 0,-13 Z" fill="${base}" stroke="${dark}" stroke-width="1.5" opacity="${op}"/><path ${tr} d="M-2,-5 C2,-3 2,2 -1,4" stroke="#e8ffff" stroke-width="1.2" fill="none" opacity="${on ? 0.7 : 0}"/>`;
  return `<path ${tr} d="M0,-15 C9,-8 8,8 0,13 C-8,8 -9,-8 0,-15 Z" fill="${base}" stroke="${dark}" stroke-width="1.5" opacity="${op}"/><path ${tr} d="M0,-12 L0,10" stroke="${dark}" stroke-width="1.2" opacity="${op}"/>`;
}
hubForge = function () {
  const tabs = [...Object.entries(WEAPONS).map(([k, w]) => [k, w.name]), ['armor', 'Giáp']];
  const k = HUB.ftab, isA = k === 'armor';
  const id = HUB.fsel || (isA ? SAVE.equip.an : SAVE.equip.wn[k]);
  const f = isA ? aNodeInfo(id) : wNodeInfo(k, id);
  return `<div class="forge2">
    <div class="ftabs">${tabs.map(([t, n]) => `<button class="${k === t ? 'on' : ''}" onclick="HUB.ftab='${t}';HUB.fsel=null;showLobby()">${n}${t !== 'armor' && SAVE.equip.weapon === t ? ' ★' : ''}</button>`).join('')}</div>
    <div class="fmain">
      <div class="ftw">${treeHTML(k)}
        <div class="flegend"><span><i class="lg own"></i>Đã rèn</span><span><i class="lg can"></i>Đủ nguyên liệu</span><span><i class="lg open"></i>Mở, thiếu nguyên liệu</span><span><i class="lg lock"></i>Cần rèn nút trước</span><span>★ Đang dùng</span></div></div>
      <div class="fright">
        ${isA ? '' : `<div class="wprev" style="--hc:${f.he ? HE[f.he].col : '#c8b89a'}">${weaponCanvasHTML(k, f.vtier)}</div>`}
        ${detailHTML(k)}
        <div class="wheelbox">${khacWheel()}<div class="wtxt"><b>Vòng khắc hệ</b>Mũi tên = khắc chế.<br>Vũ khí đúng hệ khắc: <b>×1,4</b><br>Đánh vào hệ khắc mình: <b>×0,7</b><br>Giáp hệ X giảm sát thương<br>của boss/quái hệ X.</div></div>
      </div>
    </div></div>`;
};
(function () {
  const css = `
.forge2 .ftabs{margin-bottom:12px}
.fmain{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:16px;align-items:start}
.btree{position:relative;width:100%;aspect-ratio:1000/900;width:min(100%,calc(70vh * 1000 / 900));margin:0 auto;background:radial-gradient(ellipse at 50% 100%,#2a1c10,#0e0906 75%);border:1px solid #3a2a1c;border-radius:14px;overflow:hidden;container-type:inline-size}
.btree svg{position:absolute;inset:0;width:100%;height:100%}
.bnode{position:absolute;transform:translate(-50%,-50%);width:clamp(42px,6.4cqw,64px);height:clamp(42px,6.4cqw,64px);min-height:0;border-radius:50%;padding:0;display:flex;align-items:center;justify-content:center;
  background:radial-gradient(circle at 38% 32%,color-mix(in srgb,var(--hc) 42%,#2a1e14),#120c08 75%);border:3px solid color-mix(in srgb,var(--hc) 55%,#3a2c1e);box-shadow:0 4px 10px #000a;transition:transform .12s}
.bnode:hover{transform:translate(-50%,-50%) scale(1.08)}
.bnode i{font-style:normal;font-size:clamp(17px,2.5cqw,26px);filter:drop-shadow(0 2px 2px #000)}
.bnode .lv{position:absolute;bottom:-6px;right:-8px;background:#120c08;border:1.5px solid var(--hc);border-radius:9px;font-size:10px;line-height:1;padding:3px 5px;font-weight:800;color:var(--hc);font-family:"Barlow Condensed",sans-serif}
.bnode .bl{position:absolute;top:calc(100% + 5px);left:50%;transform:translateX(-50%);white-space:nowrap;text-align:center;line-height:1.15;pointer-events:none;display:flex;flex-direction:column;align-items:center;text-shadow:0 1px 2px #000,0 0 4px #000}
.bnode .bl b{font-size:clamp(10.5px,1.35cqw,13px);color:#f6e6c4;background:rgba(10,7,4,.72);padding:1px 6px;border-radius:5px}
.bnode .bl small{font-size:clamp(9.5px,1.12cqw,11px);color:#c8b494;margin-top:1px}.bnode .bl em{font-style:normal;color:var(--hc);font-weight:700}
.bnode.root .bl{top:50%;left:calc(100% + 10px);transform:translateY(-50%);align-items:flex-start}
.bnode.own{border-color:var(--hc);box-shadow:0 0 20px -2px var(--hc),0 4px 10px #000a}
.bnode.can{border-color:#9fffa0;animation:bpulse 1.4s ease-in-out infinite}
@keyframes bpulse{50%{box-shadow:0 0 22px 2px #7ad04a}}
.bnode.open{filter:saturate(.6) brightness(.85)}
.bnode.lock{filter:grayscale(1) brightness(.5)}
.bnode.eq::after{content:'★';position:absolute;top:-13px;left:50%;transform:translateX(-50%);color:#ffd76a;font-size:18px;text-shadow:0 0 6px #000}
.bnode.sel{outline:3px solid #ffe8b0;outline-offset:4px}
.flegend{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:var(--mute);margin-top:8px}.flegend span{display:flex;align-items:center;gap:5px}
.lg{width:12px;height:12px;border-radius:50%;display:inline-block;border:2px solid #e0b050}.lg.own{background:#e0b050;box-shadow:0 0 6px #e0b050}.lg.can{border-color:#9fffa0}.lg.open{opacity:.7}.lg.lock{filter:grayscale(1);opacity:.4}
.fright{display:flex;flex-direction:column;gap:12px}
.wprev canvas{width:100%;height:auto;aspect-ratio:220/120;display:block;border-radius:10px;border:1px solid color-mix(in srgb,var(--hc) 50%,#3a2c1e);background:radial-gradient(ellipse at 50% 60%,color-mix(in srgb,var(--hc) 22%,#2a1c12),#0e0906)}
.fright .wheelbox{display:flex;gap:10px;align-items:center;background:#1a120b;border:1px solid #3a2a1c;border-radius:10px;padding:8px}
.fright .wtxt{font-size:12px;color:var(--mute);line-height:1.5}.fright .wtxt b{color:var(--ink)}
@media (max-width:1000px){.fmain{grid-template-columns:1fr}}
`;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
})();
