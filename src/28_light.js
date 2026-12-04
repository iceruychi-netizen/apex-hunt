// =====================================================================
//  ÁNH SÁNG ĐỘNG + CHỈNH MÀU THEO MAP
//  Mỗi khung: vẽ "bản đồ sáng" độ phân giải 1/2 = màu môi trường (ambient)
//  + bóng mây/tán lá (nhân) + nền tự phát sáng (dung nham, sinh vật phát
//  quang) + nguồn sáng động (lửa, đạn, bộ phận boss, hiệu ứng vũ khí...),
//  rồi NHÂN lên toàn cảnh. Sau đó cộng quầng sáng (bloom) và chỉnh màu.
//  Thứ tự vẽ mới: thế giới (được chiếu sáng) → ánh sáng → các thứ tự phát
//  sáng (đạn, tia lửa, hiệu ứng pixel) → thời tiết → HUD.
// =====================================================================
const LGT = { c: null, g: null, bc: null, bg: null, w: 0, h: 0, sc: 0.4, trans: [], emis: null, emisKey: null, tex: {}, list: [], on: true };
// amb: màu nền ánh sáng (0..255, nhân lên cảnh) · bloom: độ quầng · pl: [bán kính, màu, cường độ] đèn quanh người chơi
// clouds/dapple: bóng mây / đốm nắng tán lá · caus: vân sáng đáy nước · emis: kiểu nền tự sáng · grade: [màu trên, màu dưới, độ mạnh]
const LPROF = {
  forest: { amb: [196, 210, 178], bloom: 0.32, pl: [3, '#fff0c8', 0.16], dapple: 0.62, sun: '#ffe6a0', grade: ['#ffe9b0', '#0e2a1c', 0.2] },
  desert: { amb: [255, 238, 210], bloom: 0.22, pl: [0, '#fff', 0], clouds: 0.42, grade: ['#ffd890', '#5a2a10', 0.2] },
  ice: { amb: [232, 240, 255], bloom: 0.3, pl: [2.5, '#e8f6ff', 0.12], clouds: 0.26, grade: ['#eaf8ff', '#1c3a6a', 0.18] },
  volcano: { amb: [140, 106, 98], bloom: 0.62, pl: [4.4, '#ffb070', 0.26], fill: 0.3, emis: 'hot', grade: ['#ff8a4a', '#140404', 0.2] },
  ocean: { amb: [94, 126, 160], bloom: 0.55, pl: [4.6, '#c8f2ff', 0.26], fill: 0.26, emis: 'bio', caus: 0.3, grade: ['#8fe0ff', '#020c18', 0.2] },
  hub: { amb: [96, 108, 160], bloom: 0.55, pl: [3.2, '#ffd8a0', 0.36], grade: ['#ffcf8a', '#0a0c24', 0.16] },
};
function lightProf() { if (W.kind === 'hub') return LPROF.hub; return LPROF[GFX.T ? GFX.T.id : 'forest'] || LPROF.forest; }
// nguồn sáng tạm (tia chớp, nổ, chém...) — gọi từ hiệu ứng
function addLight(x, y, z, r, col, i = 1, life = 12) { LGT.trans.push({ x, y, z, r, col, i, life, t: 0 }); if (LGT.trans.length > 120) LGT.trans.shift(); }

// ---------- kết cấu dựng sẵn ----------
function lgtCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
// bóng mây: các đốm tối mềm, lặp liền mép
function lgtClouds(n, rmin, rmax, dark, seed) {
  const S = 256, c = lgtCanvas(S, S), g = c.getContext('2d'), R = seeded(seed);
  g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) {
    const x = R() * S, y = R() * S, r = rmin + R() * (rmax - rmin);
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); gr.addColorStop(0, `rgba(${dark[0]},${dark[1]},${dark[2]},0.85)`); gr.addColorStop(0.55, `rgba(${dark[0]},${dark[1]},${dark[2]},0.45)`); gr.addColorStop(1, `rgba(${dark[0]},${dark[1]},${dark[2]},0)`);
      g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
  return c;
}
// vân sáng đáy nước: biên ô Voronoi (F2 − F1 nhỏ) lặp liền mép
function lgtCaustics(seed) {
  const S = 128, c = lgtCanvas(S, S), g = c.getContext('2d'), R = seeded(seed), id = g.createImageData(S, S), D = id.data;
  const pts = []; for (let i = 0; i < 22; i++) pts.push([R() * S, R() * S]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let f1 = 1e9, f2 = 1e9;
    for (const [px, py] of pts) for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const dx = x - px - ox, dy = y - py - oy, d = dx * dx + dy * dy; if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
    const e = Math.sqrt(f2) - Math.sqrt(f1), v = Math.max(0, 1 - e / 5.5), k = v * v, i = (y * S + x) * 4;
    D[i] = 120 * k; D[i + 1] = 230 * k; D[i + 2] = 255 * k; D[i + 3] = 255;
  }
  g.putImageData(id, 0, 0); return c;
}
// nền tự phát sáng: lấy các điểm ảnh nóng/sáng của nền map, làm mờ
function lgtEmissive(kind) {
  const src = GFX.ground; if (!src) return null;
  const f = 6, w = Math.max(8, Math.round(src.width / f)), h = Math.max(8, Math.round(src.height / f));
  const c = lgtCanvas(w, h), g = c.getContext('2d'); g.drawImage(src, 0, 0, w, h);
  const id = g.getImageData(0, 0, w, h), D = id.data;
  for (let i = 0; i < D.length; i += 4) {
    const r = D[i], gg = D[i + 1], b = D[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), lum = mx / 255, sat = mx ? (mx - mn) / mx : 0;
    let wt = 0;
    if (kind === 'hot') wt = r > gg && gg >= b ? Math.max(0, Math.min(1, (lum - 0.5) / 0.35)) * sat * 1.7 : 0;
    else if (kind === 'bio') wt = (b > r || r > 200 && b > 150) ? Math.max(0, Math.min(1, (lum - 0.45) / 0.4)) * sat * 1.4 : 0;
    D[i] = Math.min(255, r * wt * 1.2); D[i + 1] = Math.min(255, gg * wt); D[i + 2] = Math.min(255, b * wt * (kind === 'hot' ? 0.6 : 1.1)); D[i + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  const c2 = lgtCanvas(w, h), g2 = c2.getContext('2d');
  try { g2.filter = 'blur(2px)'; } catch (e) { }
  g2.drawImage(c, 0, 0); g2.filter = 'none'; g2.globalCompositeOperation = 'lighter'; g2.globalAlpha = 0.6; g2.drawImage(c, 0, 0);
  return c2;
}
function lgtTex() {
  if (!LGT.tex.cloud) { LGT.tex.cloud = lgtClouds(9, 40, 90, [120, 126, 150], 11); LGT.tex.dapple = lgtClouds(26, 10, 26, [70, 90, 70], 23); LGT.tex.caus = lgtCaustics(5); }
  return LGT.tex;
}

// ---------- thu thập nguồn sáng ----------
function lgtCollect(prof) {
  const L = LGT.list; L.length = 0;
  const add = (x, y, z, r, col, i, bloom = 1) => { if (r > 0 && i > 0) L.push({ x, y, z, r, col, i, bloom }); };
  const t = W.time;
  // người chơi + vũ khí
  if (P && !P.dead) {
    const dk = W.dark > 0;
    if (dk) add(P.x, P.y, 0.4, (P.status.blind > 0 ? 3 : W.dark) * 1.25, '#dff4ff', 1.05, 0);
    else if (prof.pl[0]) add(P.x, P.y, 0.6, prof.pl[0], prof.pl[1], prof.pl[2], 0);
    if (P.st && P.st.elem) add(P.x + Math.cos(P.face) * 0.5, P.y + Math.sin(P.face) * 0.5, 0.9, 1.6, EL_COL[P.st.elem], 0.22, 0.6);
    if (P.state === 'charge') { const lv = chLvlOf(P); if (lv) add(P.x, P.y, 1, 1.8 + lv * 0.8, CHARGE_COL[lv], 0.25 + lv * 0.14, 1); }
    if (P.st && P.st.anode && chArmor(P.st.anode).lvl >= 4) add(P.x, P.y, 0.8, 1.6, CH_ARM[chArmor(P.st.anode).he].glow, 0.16, 0.5);
  }
  // trại: lửa trại, lò rèn, bếp, đèn lồng, cổng
  if (W.kind === 'hub') {
    const fl = 0.85 + 0.15 * Math.sin(t * 0.21) + 0.06 * Math.sin(t * 0.53);
    add(0, 2, 0.8, 7.5 * fl, '#ff9a4a', 1.0); add(0, 2, 0.6, 3.2, '#ffe0a0', 0.6);
    add(-9.2, -2.4, 1.2, 5.2 * fl, '#ff8a3a', 0.85); add(9.4, -2.4, 1, 3.6, '#ffb060', 0.6);
    for (const [x, y] of HUB_LANTERNS) add(x, y, 2.6, 3.8, '#ffd27a', 0.6);
    add(0, -7.6, 2, 7, gateCol(), 0.7); add(9.6, 4.6, 0.8, 2.2, '#ffd890', 0.25);
  }
  // vật cản phát sáng (đèn, san hô...)
  for (const o of W.obstacles) if (!o.dead && o.light) add(o.x, o.y, 0.8, o.light * 0.9, o.col || '#ffd27a', 0.55);
  // vùng nguy hiểm
  for (const z of W.zones) {
    const s = z.shape; if (!s) continue;
    let col = null, i = 0.5;
    if (z.kind === 'lava' || z.fire || z.status === 'burn' || z.kind === 'campfire') { col = '#ff6a1a'; i = z.baked ? 0.42 : 0.75; }
    else if (z.kind === 'elec') { col = '#ffe24a'; i = 0.55 + 0.25 * Math.sin(t * 0.7); }
    else if (z.status === 'poison') { col = '#b86bff'; i = 0.32; }
    if (!col) continue;
    if (s.t === 'c') add(s.x, s.y, 0.2, s.r * 1.6 + 0.8, col, i, z.baked ? 0.2 : 1);
    else if (s.t === 'rect') { const n = Math.min(8, Math.max(2, Math.round(s.len / 3))); for (let k = 0; k < n; k++) { const u = (k + 0.5) / n; add(s.x + Math.cos(s.dir) * s.len * u, s.y + Math.sin(s.dir) * s.len * u, 0.2, s.w + 1.5, col, i * 0.8); } }
  }
  // đạn
  for (const pr of W.projs) { const big = pr.big || pr.orb; add(pr.x, pr.y, pr.z || 0.8, big ? 3.2 : 1.3 + (pr.r || 0.2) * 2, pr.orb ? '#ffe24a' : pr.col || '#ffb060', big ? 0.75 : 0.5); }
  for (const pr of W.pprojs) add(pr.x, pr.y, 0.9, pr.pierce ? 2.4 : 1.1, pr.pierce ? '#9fffe0' : P.st.elem ? EL_COL[P.st.elem] : '#ffe8a8', pr.pierce ? 0.7 : 0.35);
  // quái phát sáng
  if (prof.fill) for (const m of W.mobs) if (m.hp > 0) add(m.x, m.y, 0.6, (m.r || 0.5) * 2 + 1.2, '#f0e6ff', prof.fill * 0.6, 0);
  for (const m of W.mobs) if (m.hp > 0 && (m.type === 'turret' || m.type === 'pulser' || m.type === 'bat' || m.def.ai === 'dasher' || m.def.glow)) add(m.x, m.y, 0.8, 1.6, m.def.glow || m.def.col || '#9fe3ff', 0.42);
  // boss: bộ phận đang phát sáng, cuồng nộ
  const b = W.boss;
  if (b && !b.dead && !b.hidden && !b.offscreen) {
    for (const p of b.parts) if (p.glow && partActive(b, p) && (b.neon || p.alwaysGlow || (p.glowWhen && p.glowWhen(b)))) { const q = partPos(b, p); add(q.x, q.y, q.z, p.r * 1.8 + 1.6, p.glow, b.neon ? 0.85 : 0.6); }
    if (b.enraged) add(b.x, b.y, 1, (b.def.bodyR || 2) * 2.2, b.def.enrageCol || '#ff4a3a', 0.22 + 0.06 * Math.sin(t * 0.2), 0.4);
    if (prof.fill) add(b.x, b.y, 1.5, (b.def.bodyR || 2) * 3 + 2, '#f0e6ff', prof.fill, 0);
  }
  if (W.portal) add(W.portal.x, W.portal.y, 1, 3.4, '#50ffdc', 0.65);
  if (W.decoy) add(W.decoy.x, W.decoy.y, 2.5, 2.5, '#7affe0', 0.8);
  for (const k of W.pickups || []) add(k.x, k.y, 0.5, 0.9, '#ffe9a0', 0.25, 0.4);
  if (W.chest && !W.chest.open) add(W.chest.x, W.chest.y, 0.6, 1.6, '#ffd27a', 0.3, 0.5);
  // vật trang trí phát sáng (than hồng, san hô)
  for (const d of GFX.side || []) {
    if (d.k === 'ember') add(d.x, d.y, 0.1, d.r * 1.6 + 0.6, '#ff6a1a', 0.45 + 0.15 * Math.sin(t * 0.1 + d.ph * 9));
    else if ((d.k === 'coralS' || d.k === 'coralbig') && GFX.T && GFX.T.id === 'ocean') add(d.x, d.y, 0.8, d.k === 'coralbig' ? 3 : 1.8, ['#e86aa0', '#ff9a5a', '#a86aff', '#5ad8c8'][Math.floor(d.ph * 4)], 0.45);
  }
  // nguồn sáng tạm
  for (const l of LGT.trans) { const k = l.t / l.life; add(l.x, l.y, l.z, l.r * (1 + k * 0.3), l.col, l.i * (1 - k) * (1 - k)); }
  return L;
}

// ---------- lượt chiếu sáng ----------
function lgtEnsure() {
  const w = Math.ceil(VW * LGT.sc), h = Math.ceil(VH * LGT.sc);
  if (!LGT.c || LGT.w !== w || LGT.h !== h) {
    LGT.c = lgtCanvas(w, h); LGT.g = LGT.c.getContext('2d'); LGT.bc = lgtCanvas(w, h); LGT.bg = LGT.bc.getContext('2d'); LGT.w = w; LGT.h = h;
  }
}
// vẽ kết cấu lặp phủ màn hình theo toạ độ mặt đất (có nén trục dọc K)
function lgtTile(g, tex, worldSize, ox, oy, alpha, op) {
  const sc = LGT.sc, S = cam.S * sc, tw = worldSize * S, th = worldSize * S * K;
  if (tw < 8) return;
  const [x0, y0] = W2S(ox, oy); let sx = (x0 * sc) % tw; if (sx > 0) sx -= tw; let sy = (y0 * sc) % th; if (sy > 0) sy -= th;
  g.save(); g.globalCompositeOperation = op; g.globalAlpha = alpha;
  for (let y = sy; y < LGT.h; y += th) for (let x = sx; x < LGT.w; x += tw) g.drawImage(tex, x, y, tw + 1, th + 1);
  g.restore();
}
function lightPass() {
  if (!LGT.on) return;
  lgtEnsure();
  const prof = lightProf(), g = LGT.g, bg = LGT.bg, sc = LGT.sc, t = W.time, T = lgtTex();
  // tuổi nguồn sáng tạm theo nhịp game
  const steps = LGT.lastT == null ? 1 : Math.max(0, Math.min(600, t - LGT.lastT)); LGT.lastT = t;
  for (const l of LGT.trans) l.t += steps; LGT.trans = LGT.trans.filter((l) => l.t < l.life);
  // 1) nền ánh sáng
  let amb = prof.amb;
  if (W.dark > 0) amb = [10, 16, 26];
  if (W.kind !== 'hub' && W.sandstorm) amb = [amb[0] * 0.92, amb[1] * 0.86, amb[2] * 0.74];
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = `rgb(${amb[0] | 0},${amb[1] | 0},${amb[2] | 0})`; g.fillRect(0, 0, LGT.w, LGT.h);
  bg.globalCompositeOperation = 'source-over'; bg.clearRect(0, 0, LGT.w, LGT.h);
  // 2) bóng mây trôi / đốm nắng tán lá
  if (prof.clouds && W.dark <= 0) lgtTile(g, T.cloud, 26, t * 0.012, t * 0.004, prof.clouds, 'multiply');
  if (prof.dapple && W.dark <= 0) { lgtTile(g, T.dapple, 9, Math.sin(t * 0.004) * 0.6, t * 0.0015, prof.dapple, 'multiply'); }
  // 3) nền tự phát sáng
  if (prof.emis && W.kind !== 'hub') {
    const key = GFX.key + ':' + prof.emis; if (LGT.emisKey !== key) { LGT.emisKey = key; LGT.emis = lgtEmissive(prof.emis); }
    if (LGT.emis) {
      const m = MARG, [ex, ey] = W2S(-W.aw / 2 - m, -W.ah / 2 - m), ew = (W.aw + 2 * m) * cam.S * sc, eh = (W.ah + 2 * m) * cam.S * K * sc;
      const fl = prof.emis === 'hot' ? 0.85 + 0.12 * Math.sin(t * 0.05) + 0.05 * Math.sin(t * 0.17) : 0.75 + 0.2 * Math.sin(t * 0.03);
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, fl); g.drawImage(LGT.emis, ex * sc, ey * sc, ew, eh); g.drawImage(LGT.emis, ex * sc, ey * sc, ew, eh); g.restore();
      bg.save(); bg.globalCompositeOperation = 'lighter'; bg.globalAlpha = (W.zones.some((z) => z.baked && z.kind === 'lava') ? 0.28 : 0.5) * fl; bg.drawImage(LGT.emis, ex * sc, ey * sc, ew, eh); bg.restore();
    }
  }
  // 4) vân sáng đáy nước
  if (prof.caus && W.dark <= 0) { lgtTile(g, T.caus, 7, t * 0.006, t * 0.003, prof.caus, 'lighter'); lgtTile(g, T.caus, 11, -t * 0.004, t * 0.005, prof.caus * 0.7, 'lighter'); }
  // 5) nguồn sáng động
  const L = lgtCollect(prof);
  g.globalCompositeOperation = 'lighter'; bg.globalCompositeOperation = 'lighter';
  for (const l of L) {
    const [sx, sy] = W2S(l.x, l.y, (l.z || 0) * 0.5); const R = l.r * cam.S * sc; if (R < 1) continue;
    const x = sx * sc, y = sy * sc; if (x < -R || y < -R || x > LGT.w + R || y > LGT.h + R) continue;
    const [r, gg, b] = hexRgb(l.col), i = Math.min(1.6, l.i);
    const gr = g.createRadialGradient(x, y, 0, x, y, R); const i1 = Math.min(1, i); gr.addColorStop(0, `rgba(${r},${gg},${b},${i1})`); gr.addColorStop(0.3, `rgba(${r},${gg},${b},${i1 * 0.62})`); gr.addColorStop(0.62, `rgba(${r},${gg},${b},${i1 * 0.22})`); gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, R, R * 0.8, 0, 0, TAU); g.fill();
    if (i > 1) { g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, R * 0.6, R * 0.48, 0, 0, TAU); g.fill(); }
    if (l.bloom > 0) { const R2 = R * 0.55, gb = bg.createRadialGradient(x, y, 0, x, y, R2); gb.addColorStop(0, `rgba(${r},${gg},${b},${Math.min(1, i * l.bloom)})`); gb.addColorStop(1, `rgba(${r},${gg},${b},0)`); bg.fillStyle = gb; bg.fillRect(x - R2, y - R2, R2 * 2, R2 * 2); }
  }
  // 6) nhân lên cảnh + cộng quầng sáng
  ctx.save(); ctx.imageSmoothingEnabled = true;
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(LGT.c, 0, 0, VW, VH);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = prof.bloom * (W.dark > 0 ? 0.8 : 1); ctx.drawImage(LGT.bc, 0, 0, VW, VH);
  ctx.restore();
}
// chỉnh màu theo map: chuyển sắc trên→dưới (soft-light) — vẽ sau ánh sáng, trước HUD
function colorGrade() {
  const prof = lightProf(), [ct, cb, a] = prof.grade || []; if (!ct || !a) return;
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = a;
  const gr = ctx.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, ct); gr.addColorStop(1, cb); ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH);
  ctx.restore();
}

// ---------- hiệu ứng có sẵn tự sinh ánh sáng ----------
const _vfxL0 = vfx;
vfx = function (o) {
  if (o && SCENE === 'game') {
    if (o.k === 'flash') addLight(o.x, o.y, o.z || 0.5, (o.r || 0.6) * 4, o.col || '#ffffff', 0.7, 10);
    else if (o.k === 'shock') addLight(o.x, o.y, 0.2, (o.r || 2) * 1.2, o.col || '#ffe08a', 0.8, 18);
    else if (o.k === 'muzzle') addLight(o.x, o.y, 0.8, 2, o.col || '#ffd27a', 0.6, 6);
  }
  return _vfxL0(o);
};
const _pxPillarL = pxPillar; pxPillar = function (x, y, w, h, col, life) { addLight(x, y, 1, 3.4 + w * 0.25, col, 1.1, life + 6); return _pxPillarL(x, y, w, h, col, life); };
const _pxStarL = pxStar; pxStar = function (x, y, z, r, col, life, add) { if (r >= 5) addLight(x, y, z, 0.6 + r * 0.16, col, 0.55, life + 4); return _pxStarL(x, y, z, r, col, life, add); };
const _chRingPxL = chRingPx; chRingPx = function (x, y, r0, r1, col, life, th, add) { if (r1 >= 2) addLight(x, y, 0.2, r1 * 0.9, col, 0.45, life); return _chRingPxL(x, y, r0, r1, col, life, th, add); };
const _pxCresL = pxCres; pxCres = function (x, y, z, a0, a1, r0, r1, col, life, rim, o) { const am = (a0 + a1) / 2, d = (r0 + r1) / 2; addLight(x + Math.cos(am) * d, y + Math.sin(am) * d, z, r1 * 0.9, col, 0.4, Math.min(life, 12)); return _pxCresL(x, y, z, a0, a1, r0, r1, col, life, rim, o); };
const _burstL = burst; burst = function (x, y, col, n, ...rest) { if ((n ?? 8) >= 8 && SCENE === 'game' && typeof col === 'string' && col[0] === '#') addLight(x, y, 0.5, 1.5 + (n ?? 8) * 0.06, col, 0.45, 14); return _burstL(x, y, col, n, ...rest); };

// ---------- thứ tự vẽ mới ----------
const ATM = { empty: null };
function drawFrontOnly() { const S = cam.S, m = MARG; const [sx, sy] = W2S(-W.aw / 2 - m, W.ah / 2 + 1.3, FRONT_H); ctx.drawImage(GFX.front, sx, sy, (W.aw + 2 * m) * S, (FRONT_H + 1.5) * S); }
// hạt bay cũ (đom đóm, tuyết, tàn lửa...) — vẽ sau lớp sáng để tự phát sáng
function drawMotesOld() { if (!ATM.empty) ATM.empty = lgtCanvas(1, 1); const f = GFX.front; GFX.front = ATM.empty; try { drawEnvFront(); } finally { GFX.front = f; } }
function drawAtmos() { drawMotesOld(); }
render2 = function () {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (SCENE !== 'game') { drawCampScene(); return; }
  drawEnvBack();
  drawZonesV();
  updateDrawVfx(0);
  const dark = W.dark > 0;
  if (!dark && !W.sandstorm) drawDecals();
  drawPickups();
  drawPortalV();
  const list = [];
  for (const d of GFX.side) list.push({ y: d.y, d: () => drawSideItem(d) });
  for (const o of W.obstacles) if (!o.dead) list.push({ y: o.y, d: () => { if (!drawObstacleV(o)) drawObstacle(o); } });
  for (const m of W.mobs) if (m.hp > 0) list.push({ y: m.y, d: () => drawMob(m) });
  const b = W.boss;
  if (b && b.offscreen && b.mem.shadow) drawShadow(b.mem.shadow.x, b.mem.shadow.y, b.def.bodyR * 2.2, 0.5);
  list.push({ y: P.y, d: () => drawHunter(P) });
  if (b && !(dark && b.neon)) list.push({ y: bossSortY(b), d: () => drawBossAny(b) });
  list.sort((a, c) => a.y - c.y); list.forEach((e) => e.d());
  if (W.decoy) { W.decoy.t++; W.decoy.x += Math.sin(W.decoy.t * 0.02) * 0.03; W.decoy.y += Math.cos(W.decoy.t * 0.017) * 0.02; glowAt(W.decoy.x, W.decoy.y, 2.5, 1.2, '#7affe0', 0.9); drawBlob(W.decoy.x, W.decoy.y, 2.5, 0.35, '#e8fff6'); }
  drawFrontOnly();
  if (!GL.flat) { try { lightPass(); } catch (e) { console.error(e); LGT.on = false; } }
  drawProjs(); drawFx();
  updateDrawVfx(1);
  drawAtmos();
  if (W.fog) overlayHoles(`rgba(200,230,200,${W.fog})`, [{ x: P.x, y: P.y, r: 9 }]);
  if (W.haze > 0) overlayHoles(`rgba(210,170,100,${0.75 * W.haze})`, [{ x: P.x, y: P.y, r: 8 }]);
  if (W.sandstorm) overlayHoles('rgba(200,160,90,0.86)', [{ x: P.x, y: P.y, r: 10 }, ...(b && !b.dead ? [{ x: b.x, y: b.y, r: 3, a: 0.6 }] : [])]);
  if (dark || W.sandstorm) drawDecals();
  if (dark && b && b.neon) drawBossAny(b);
  if (dark && b && !b.dead && !b.hidden && !b.offscreen && !b.neon) { const hp = b.parts.find((q) => q.head); if (hp) { const q = partPos(b, hp); for (const s of [-0.5, 0.5]) glowAt(q.x + Math.cos(b.dir + s) * 0.9, q.y + Math.sin(b.dir + s) * 0.9, q.z + 0.4, 0.45, '#7affe0', 0.9); } }
  if (dark && b && b.hidden && part(b, 'lure') && part(b, 'lure').broken) glowAt(b.x, b.y, 1, 0.5, '#7affe0', 0.35);
  if (dark) drawHunterGlowOutline();
  drawLightRays();
  drawTexts();
  colorGrade();
  if (W.decals.some((d) => d.tier === 3)) { const g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.35, VW / 2, VH / 2, Math.max(VW, VH) * 0.7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(80,0,0,0.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); }
  { const g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.45, VW / 2, VH / 2, Math.max(VW, VH) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(${W.kind === 'hub' ? '4,6,20' : GFX.T.vign},0.42)`); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); }
  if (W.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${W.flash / 60})`; ctx.fillRect(0, 0, VW, VH); }
  drawHUD();
};
// trại: bóng tối giờ do lớp sáng lo — chỉ vẽ dây đèn treo
drawLightRays = function () {
  if (W.kind !== 'hub') { if (GFX.T && GFX.T.id === 'volcano') return; return _drawLightRaysF(); }
  const L = HUB_LANTERNS, pairs = [[0, 1], [2, 3], [0, 2], [1, 3]];
  for (const [i, j] of pairs) {
    const [ax, ay] = SP(L[i][0], L[i][1], 3.05), [bx, by] = SP(L[j][0], L[j][1], 3.05), mx = (ax + bx) / 2, my = (ay + by) / 2 + 0.9 * cam.S;
    ctx.strokeStyle = 'rgba(30,22,14,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 1; k < 12; k++) { const s = k / 12, u = 1 - s; const x = u * u * ax + 2 * u * s * mx + s * s * bx, y = u * u * ay + 2 * u * s * my + s * s * by; const c = ['#ffd27a', '#ff9a6a', '#9affd8', '#ffe8a0'][k % 4]; const a = 0.6 + 0.4 * Math.sin(W.time * 0.06 + k + i); softGlow(x, y + 3, 9, c, 0.45 * a); ctx.fillStyle = rgba(c, 0.95); ctx.beginPath(); ctx.arc(x, y + 3, 2.4, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
};

// ---------- ánh sáng cho mô hình 3D theo map ----------
const GLX_MAP = {
  forest: { key: [1.03, 1.0, 0.9], bounce: [0.08, 0.15, 0.05], rim: [0.12, 0.2, 0.1], spec: 0.07 },
  desert: { key: [1.06, 0.99, 0.88], bounce: [0.22, 0.15, 0.06], rim: [0.2, 0.15, 0.08], spec: 0.08 },
  ice: { key: [0.97, 1.0, 1.08], bounce: [0.14, 0.18, 0.26], rim: [0.2, 0.28, 0.38], spec: 0.1 },
  volcano: { key: [1.04, 0.86, 0.76], bounce: [0.5, 0.17, 0.04], rim: [0.38, 0.14, 0.04], spec: 0.08 },
  ocean: { key: [0.86, 0.98, 1.1], bounce: [0.04, 0.16, 0.2], rim: [0.08, 0.34, 0.4], spec: 0.1 },
  hub: { key: [1.04, 0.9, 0.76], bounce: [0.22, 0.11, 0.04], rim: [0.14, 0.16, 0.34], spec: 0.07 },
};
function glxUpdate() {
  const id = W.kind === 'hub' ? 'hub' : GFX.T ? GFX.T.id : 'forest', M = GLX_MAP[id] || GLX_MAP.forest;
  if (GL.flat) { Object.assign(GLX, GLX0); return; }
  GLX.key = M.key; GLX.bounce = M.bounce; GLX.rim = M.rim; GLX.spec = M.spec;
  if (W.dark > 0) { GLX.rim = [M.rim[0] * 1.6, M.rim[1] * 1.6, M.rim[2] * 1.6]; }
}
const _render2GLX = render2;
render2 = function () { if (SCENE === 'game' && GFX.T) glxUpdate(); return _render2GLX(); };
