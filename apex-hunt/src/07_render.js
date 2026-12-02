// =====================================================================
//  RENDER: mặt đất, vùng, decal báo đòn, thực thể, bóng tối, HUD
// =====================================================================
function drawGround() {
  const m = W.map;
  ctx.fillStyle = m.wall; ctx.fillRect(0, 0, VW, VH);
  const [x0, y0] = W2S(-W.aw / 2, -W.ah / 2), [x1, y1] = W2S(W.aw / 2, W.ah / 2);
  ctx.fillStyle = m.ground; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (const d of W.deco) { const [sx, sy] = W2S(d.x, d.y); if (sx < -40 || sx > VW + 40 || sy < -40 || sy > VH + 40) continue; ctx.fillStyle = d.col; ctx.beginPath(); ctx.ellipse(sx, sy, d.r * cam.S, d.r * cam.S * K, 0, 0, TAU); ctx.fill(); }
  // tường
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 6; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
  ctx.fillStyle = shade(m.wall, 0.15); ctx.fillRect(x0 - 4, y0 - 26, x1 - x0 + 8, 22);
}
function zoneStyle(z) {
  return z.col || '#ffffff';
}
function drawZones() {
  for (const z of W.zones) {
    if (z.hidden) continue;
    const col = zoneStyle(z);
    let a = z.alpha != null ? z.alpha : 0.25;
    if (z.life != null && z.life < 40) a *= z.life / 40;
    if (z.kind === 'lava') a *= 0.85 + 0.15 * Math.sin(W.time * 0.08);
    if (z.kind === 'elec') a *= 0.6 + 0.4 * Math.random();
    if (z.armed === false) a *= 0.35;
    ctx.beginPath(); shapePath(z.shape, 1); ctx.fillStyle = rgba(col, a); ctx.fill();
    if (z.fire) { ctx.strokeStyle = rgba('#ffcc55', 0.5); ctx.lineWidth = 1.5; ctx.stroke(); }
    if (z.kind === 'current') { const s = z.shape; for (let i = 0; i < 8; i++) { const x = -W.aw / 2 + ((i * 5 + (W.time * 0.04 * z.sign)) % W.aw + W.aw) % W.aw; const [sx, sy] = W2S(x, s.y); text(z.sign > 0 ? '›››' : '‹‹‹', sx, sy + 5, { size: 18, color: 'rgba(150,220,255,0.35)', align: 'center' }); } }
    if (z.pull && z.shape.t === 'c') { const [sx, sy] = W2S(z.cx, z.cy); ctx.strokeStyle = rgba(col, 0.5); ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const r = ((W.time * 0.03 + i / 3) % 1) * z.shape.r; ctx.beginPath(); ctx.ellipse(sx, sy, r * cam.S, r * cam.S * K, 0, 0, TAU); ctx.stroke(); } }
    if (z.whirl) { const [sx, sy] = W2S(z.x, z.y); ctx.strokeStyle = 'rgba(240,210,140,0.8)'; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(sx, sy - i * 14, (1.6 - i * 0.3) * cam.S, (1.6 - i * 0.3) * cam.S * K, W.time * 0.1, 0, 5); ctx.stroke(); } }
  }
}
function decalColors(d) {
  const lava = W.map.idx === 3;
  if (d.white) return { edge: '#ffffff', fill: '255,255,255' };
  if (d.tier === 3) return lava ? { edge: '#6ac0ff', fill: '255,255,255' } : { edge: '#ff3b30', fill: '255,59,48' };
  if (d.tier === 1) return { edge: '#ffe08a', fill: '255,224,138' };
  return lava ? { edge: '#6ac0ff', fill: '255,255,255' } : { edge: '#ff9a2e', fill: '255,154,46' };
}
function drawDecals() {
  for (const d of W.decals) {
    const s = typeof d.shape === 'function' ? d.shape() : d.shape;
    const p = clamp(d.t / d.dur, 0, 1);
    const c = decalColors(d);
    let fl = 1;
    if (W.map.idx === 3 || d.white) fl = 0.7 + 0.3 * Math.sin(W.time * TAU * 4 / 60);
    if (d.faint) fl *= 0.5;
    ctx.save();
    ctx.beginPath(); shapePath(s, 1); ctx.fillStyle = `rgba(${c.fill},${0.12 * fl})`; ctx.fill();
    if (d.tier === 3 || UI.colorblind) { ctx.fillStyle = d.tier === 3 ? STRIPE_T3 : STRIPE_T2; ctx.fill(); }
    if (W.map.idx === 2) { ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(20,30,40,0.6)'; ctx.stroke(); }
    ctx.lineWidth = W.map.idx === 2 ? 3 : 2; ctx.strokeStyle = c.edge; ctx.globalAlpha = fl; ctx.stroke(); ctx.globalAlpha = 1;
    ctx.beginPath(); shapePath(s, Math.max(0.02, p)); ctx.fillStyle = `rgba(${c.fill},${(d.tier === 3 ? 0.38 : 0.32) * fl})`; ctx.fill();
    if (d.safe) { for (const r of d.safe()) { ctx.beginPath(); shapePath(r, 1); ctx.fillStyle = 'rgba(140,220,255,0.55)'; ctx.fill(); ctx.strokeStyle = '#d8f4ff'; ctx.lineWidth = 2; ctx.stroke(); } }
    if (d.arrow) { const ar = d.arrow; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); const n = 16; for (let i = 0; i <= n; i++) { const a = ar.from + ((ar.to - ar.from) * i) / n; const [x, y] = W2S(ar.x + Math.cos(a) * ar.r, ar.y + Math.sin(a) * ar.r); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); const [ex, ey] = W2S(ar.x + Math.cos(ar.to) * ar.r, ar.y + Math.sin(ar.to) * ar.r); text('▶', ex, ey + 6, { size: 18, color: '#fff', align: 'center' }); }
    ctx.restore();
  }
}
function drawCylinder(x, y, r, h, col) {
  const [bx, by] = W2S(x, y, 0), [tx, ty] = W2S(x, y, h); const R = r * cam.S, Ry = R * K;
  const line = darkHex(col, 0.72), dark = darkHex(col, 0.35);
  ctx.beginPath(); ctx.moveTo(bx - R, ty); ctx.lineTo(bx - R, by); ctx.ellipse(bx, by, R, Ry, 0, Math.PI, 0, true); ctx.lineTo(bx + R, ty); ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = dark; ctx.fillRect(bx + R * 0.35, ty - Ry, R, by - ty + Ry * 2); ctx.fillStyle = shade(col, 0.22); ctx.fillRect(bx - R * 0.78, ty, R * 0.2, by - ty); ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = line; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(tx, ty, R, Ry, 0, 0, TAU); ctx.fillStyle = shade(col, 0.25); ctx.fill(); ctx.strokeStyle = line; ctx.stroke();
}
function drawObstacle(o) {
  const fl = o.flash ? 0.4 : 0;
  switch (o.kind) {
    case 'tree': drawShadow(o.x + 0.6, o.y + 0.4, 2.2, 0.3); drawCylinder(o.x, o.y, 0.6, 2.4, '#5a3d22'); drawBlob(o.x, o.y, 3.2, 2.0, '#3f7a34', { flash: fl, squash: 0.75 }); break;
    case 'bush': drawBlob(o.x, o.y, 0.5, 0.6, '#9a5ab0', { flash: fl }); glowAt(o.x, o.y, 0.8, 0.5, '#e0a0ff', 0.4); break;
    case 'pillar': drawShadow(o.x, o.y, 1.6); drawCylinder(o.x, o.y, o.r, 4, o.col); break;
    case 'rock': case 'root': drawShadow(o.x, o.y, o.r); drawBlob(o.x, o.y, 0.4, o.r, o.col, { flash: fl }); break;
    case 'iceblock': case 'icewall': case 'icecol': case 'spear': {
      const h = o.kind === 'iceblock' ? 3 : o.kind === 'icewall' ? 2 : 1.6;
      drawShadow(o.x, o.y, o.r); const [bx, by] = W2S(o.x, o.y, 0), [tx, ty] = W2S(o.x, o.y, h); const R = o.r * cam.S;
      ctx.beginPath(); ctx.moveTo(bx - R, by); ctx.lineTo(bx - R * 0.7, ty + R * 0.3); ctx.lineTo(tx, ty - R * 0.2); ctx.lineTo(bx + R * 0.7, ty + R * 0.2); ctx.lineTo(bx + R, by); ctx.closePath();
      const g = ctx.createLinearGradient(bx - R, ty, bx + R, by); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, o.col); g.addColorStop(1, '#6aa8d0'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(40,80,120,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
      if (fl) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill(); }
      break;
    }
    case 'vent': {
      const armed = o.armT > 0; const [sx, sy] = W2S(o.x, o.y);
      ctx.fillStyle = armed ? (W.time % 8 < 4 ? '#fff6a0' : '#ffb020') : o.cd > 0 ? '#5a4a20' : '#b08a20';
      ctx.beginPath(); ctx.ellipse(sx, sy, o.r * cam.S, o.r * cam.S * K, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 3; ctx.stroke();
      if (o.cd <= 0 && W.time % 30 === 0) burst(o.x, o.y, '#e0d060', 2, 1, 0.3, 30);
      if (armed) glowAt(o.x, o.y, 0.3, 2.2, '#ffe24a', 0.4);
      break;
    }
    case 'basalt': drawShadow(o.x, o.y, o.r); drawCylinder(o.x, o.y, o.r, 1.8, o.flash ? '#8a5a40' : o.col); if (o.beams) text('✶'.repeat(o.beams), W2S(o.x, o.y, 2.2)[0], W2S(o.x, o.y, 2.2)[1], { size: 12, color: '#ffb060', align: 'center' }); break;
    case 'coral': { drawShadow(o.x, o.y, o.r); const [sx, sy] = W2S(o.x, o.y, 0); ctx.strokeStyle = o.flash ? '#fff' : '#ff6ad5'; ctx.lineWidth = 4; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + i * 8, sy - 20, sx + i * 12, sy - 34 - Math.abs(i) * -4); ctx.stroke(); } glowAt(o.x, o.y, 0.8, 1.5, '#ff9ae0', 0.5); break; }
    default: drawBlob(o.x, o.y, 0.4, o.r, o.col || '#888888', { flash: fl });
  }
  if (o.hp && o.maxHp && o.hp < o.maxHp && o.kind !== 'icewall') { const [sx, sy] = W2S(o.x, o.y, 2.4); ctx.fillStyle = '#000a'; ctx.fillRect(sx - 18, sy, 36, 4); ctx.fillStyle = '#ffd34a'; ctx.fillRect(sx - 18, sy, (36 * o.hp) / o.maxHp, 4); }
}
function drawPlayer(p) {
  if (p.dead) { const [sx, sy] = W2S(p.x, p.y); text('✝', sx, sy, { size: 28, color: '#ddd', align: 'center' }); return; }
  drawShadow(p.x, p.y, 0.45, 0.35);
  const blink = p.iframe ? 0.45 : 1;
  ctx.save(); ctx.globalAlpha = blink;
  const bodyCol = p.hurtFlash ? '#ff8080' : '#3d6fb6';
  drawBlob(p.x, p.y, 0.6, 0.42, bodyCol, { squash: 1.1 });
  drawBlob(p.x, p.y, 1.35, 0.3, '#f0d0a8');
  // vũ khí
  const w = p.st.weapon; const len = w === 'gs' ? 1.6 : w === 'hm' ? 1.3 : w === 'db' ? 0.9 : 1.1;
  let a = p.face; if (p.state === 'atk' && p.atk && p.atk.spin) a += p.atkT * 0.5;
  const [hx, hy] = W2S(p.x + Math.cos(a) * 0.3, p.y + Math.sin(a) * 0.3, 0.9); const [tx, ty] = W2S(p.x + Math.cos(a) * (0.3 + len), p.y + Math.sin(a) * (0.3 + len), 0.9);
  ctx.strokeStyle = p.st.elem ? EL_COL[p.st.elem] : '#d8dde4'; ctx.lineWidth = w === 'gs' ? 7 : w === 'hm' ? 5 : 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
  if (w === 'hm') { ctx.fillStyle = '#9aa0a8'; ctx.fillRect(tx - 8, ty - 8, 16, 16); }
  if (w === 'db') { const [t2x, t2y] = W2S(p.x + Math.cos(a + 0.8) * 1.0, p.y + Math.sin(a + 0.8) * 1.0, 0.9); ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(t2x, t2y); ctx.stroke(); }
  ctx.restore();
  if (p.state === 'charge') { const lvl = p.charge >= 90 ? 3 : p.charge >= 60 ? 2 : p.charge >= 30 ? 1 : 0; glowAt(p.x, p.y, 0.8, 0.6 + lvl * 0.35, ['#ffffff', '#ffe08a', '#ffb347', '#ff5a3a'][lvl], 0.5); }
  if (p.perfectBuff) glowAt(p.x, p.y, 0.8, 1.0, '#9fffe0', 0.4);
  if (p.drinkT > 0) { const [sx, sy] = W2S(p.x, p.y, 2.2); text('🧪', sx, sy, { size: 16, align: 'center' }); }
  // icon trạng thái
  const S = p.status; const ic = [];
  if (S.poison) ic.push(['Độc', '#b86bff']); if (S.burn) ic.push(['Bỏng', '#ff8a2e']); if (S.reverse) ic.push(['Đảo ' + Math.ceil(S.reverse / 60), '#c58bff']);
  if (S.para) ic.push(['Tê liệt', '#ffe24a']); if (S.blind) ic.push(['Mất sáng', '#7aa']); if (S.frost >= 25) ic.push(['Tê cóng ' + Math.floor(S.frost / 25), '#9fe3ff']);
  if (ic.length) { const [sx, sy] = W2S(p.x, p.y, 2.6); ic.forEach((t, i) => text(t[0], sx, sy - i * 14, { size: 12, color: t[1], align: 'center', stroke: '#000', sw: 3, bold: true })); }
}
function drawMob(m) {
  drawShadow(m.x, m.y, m.r);
  const col = m.def.col; const fl = m.flash ? 0.5 : m.st === 'wind' ? 0.15 + 0.15 * Math.sin(m.t) : 0;
  if (m.type === 'ranged') { for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5 + m.t * 0.01; drawBlob(m.x + Math.cos(a) * m.r * 0.6, m.y + Math.sin(a) * m.r * 0.6, 0.5, m.r * 0.45, col, {}); } drawBlob(m.x, m.y, 0.6, m.r * 0.5, '#ffe08a', { flash: fl }); }
  else { drawBlob(m.x, m.y, 0.5, m.r, col, { flash: fl }); const [ex, ey] = W2S(m.x + Math.cos(m.face) * m.r * 0.6, m.y + Math.sin(m.face) * m.r * 0.6, 0.7); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(ex, ey, 3, 0, TAU); ctx.fill(); }
  if (m.elite) { const [sx, sy] = W2S(m.x, m.y); ctx.strokeStyle = '#ffd34a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx, sy, m.r * cam.S * 1.15, m.r * cam.S * K * 1.15, 0, 0, TAU); ctx.stroke(); }
  if (m.armored) { const [sx, sy] = W2S(m.x, m.y, 0.9); text('◆', sx, sy, { size: 12, color: '#bfe6ff', align: 'center' }); }
  if (m.st === 'wind') { const [sx, sy] = W2S(m.x, m.y, 1.6); text('!', sx, sy, { size: 18, color: '#ffe08a', align: 'center', bold: true, stroke: '#000' }); }
  if (m.hp < m.maxHp) { const [sx, sy] = W2S(m.x, m.y, 1.3); ctx.fillStyle = '#000a'; ctx.fillRect(sx - 16, sy, 32, 4); ctx.fillStyle = m.elite ? '#ffd34a' : '#ff6b6b'; ctx.fillRect(sx - 16, sy, (32 * Math.max(0, m.hp)) / m.maxHp, 4); }
}
function drawProjs() {
  for (const pr of W.projs) {
    if (pr.big) { drawShadow(pr.x, pr.y, 0.6); drawBlob(pr.x, pr.y, 1.5, 0.6, pr.col); continue; }
    if (pr.orb) { glowAt(pr.x, pr.y, 0.8, 1.1, '#ffe24a', pr.fuse >= 0 ? 0.9 : 0.6); drawBlob(pr.x, pr.y, 0.8, 0.35, '#fff6a0'); continue; }
    drawShadow(pr.x, pr.y, pr.r * 0.8, 0.2); glowAt(pr.x, pr.y, 0.7, pr.r * 2.2, pr.col, 0.6); drawBlob(pr.x, pr.y, 0.7, pr.r, pr.col);
  }
  for (const pr of W.pprojs) {
    const [x0, y0] = W2S(pr.x, pr.y, 0.9), [x1, y1] = W2S(pr.x - pr.vx * 0.03, pr.y - pr.vy * 0.03, 0.9);
    ctx.strokeStyle = pr.pierce ? '#9fffe0' : '#fff2c0'; ctx.lineWidth = pr.pierce ? 5 : 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
}
function drawFx() {
  for (const f of W.fx) {
    const a = 1 - f.t / f.life;
    if (f.k === 'p') { const [sx, sy] = W2S(f.x, f.y, f.z); ctx.fillStyle = f.col; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(sx, sy, Math.max(1, f.r * cam.S), 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    else if (f.k === 'drop') { const k = f.t / f.life, z = f.z0 * (1 - k * k); const [sx, sy] = W2S(f.x, f.y, z), [tx, ty] = W2S(f.x, f.y, z + 1.6); const g = ctx.createLinearGradient(tx, ty, sx, sy); g.addColorStop(0, rgba(f.col, 0)); g.addColorStop(1, rgba(f.col, 0.95)); ctx.strokeStyle = g; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(3, f.r * cam.S * 0.9); ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(sx, sy); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sx, sy, Math.max(2, f.r * cam.S * 0.55), 0, TAU); ctx.fill(); }
    else if (f.k === 'ring') { const [sx, sy] = W2S(f.x, f.y); const r = f.r * (0.4 + 0.6 * (f.t / f.life)); ctx.strokeStyle = rgba(f.col, a); ctx.lineWidth = f.w; ctx.beginPath(); ctx.ellipse(sx, sy, r * cam.S, r * cam.S * K, 0, 0, TAU); ctx.stroke(); }
    else if (f.k === 'shape') { ctx.beginPath(); shapePath(f.shape, 1); ctx.fillStyle = rgba(f.col, 0.25 * a); ctx.fill(); ctx.strokeStyle = rgba(f.col, 0.7 * a); ctx.lineWidth = 2; ctx.stroke(); }
    else if (f.k === 'ghost') { ctx.globalAlpha = 0.35 * a; drawBlob(f.x, f.y, 0.6, 0.42, '#9fd0ff', { squash: 1.1 }); ctx.globalAlpha = 1; }
    else if (f.k === 'log') { const [x0, y0] = W2S(f.x, f.y, 0.4), [x1, y1] = W2S(f.x + Math.cos(f.a) * 9, f.y + Math.sin(f.a) * 9, 0.4); ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 0.9 * cam.S; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
    else if (f.k === 'eRing') { const r = f.t * f.spd; const [sx, sy] = W2S(f.x, f.y); ctx.strokeStyle = `rgba(255,230,80,${0.9})`; ctx.lineWidth = Math.max(2, cam.S * 0.9); ctx.beginPath(); ctx.ellipse(sx, sy, r * cam.S, r * cam.S * K, 0, 0, TAU); ctx.stroke(); }
  }
}
function drawPickups() {
  for (const k of W.pickups) { const [sx, sy] = W2S(k.x, k.y, 0.4 + Math.sin(k.t * 0.1) * 0.15); ctx.fillStyle = k.sever ? '#ffd34a' : '#9fe3ff'; ctx.beginPath(); ctx.moveTo(sx, sy - 8); ctx.lineTo(sx + 6, sy); ctx.lineTo(sx, sy + 8); ctx.lineTo(sx - 6, sy); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#000a'; ctx.stroke(); }
}
function drawPortal() {
  if (!W.portal) return;
  const p = W.portal; glowAt(p.x, p.y, 0.5, 2.5, '#9fe3ff', 0.5 + 0.2 * Math.sin(W.time * 0.1));
  const [sx, sy] = W2S(p.x, p.y); ctx.strokeStyle = '#d8f4ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(sx, sy, 1.4 * cam.S, 1.4 * cam.S * K, 0, 0, TAU); ctx.stroke();
  text(p.label || 'Màn kế tiếp ▲', sx, sy - 1.4 * cam.S * K - 8, { size: 14, color: '#d8f4ff', align: 'center', stroke: '#000', bold: true });
}
function drawTexts() {
  for (const t of W.texts) {
    const [sx, sy] = W2S(t.x, t.y, t.z); ctx.globalAlpha = 1 - Math.max(0, (t.t - t.life * 0.6) / (t.life * 0.4));
    const pop = 1 + 0.7 * Math.max(0, 1 - t.t / 7);
    const crit = typeof t.str === 'string' && /^\d+!$/.test(t.str);
    if (crit) { text('BẠO KÍCH', sx, sy - t.size * 1.25 * pop, { size: 11 * pop, color: '#fff4c0', align: 'center', bold: true, stroke: '#5a1a00', sw: 4 }); text(t.str.slice(0, -1), sx, sy, { size: (t.size + 6) * pop, color: '#ffcf3a', align: 'center', bold: true, stroke: '#4a1400', sw: 6 }); }
    else text(t.str, sx, sy, { size: t.size * pop, color: t.col, align: 'center', bold: true, stroke: 'rgba(0,0,0,0.85)', sw: 4 });
    ctx.globalAlpha = 1;
  }
}
// lớp tối/bão: phủ màu rồi đục lỗ ở các nguồn sáng
let darkCv = null, darkCtx = null;
function overlayHoles(color, holes) {
  if (!darkCv) { darkCv = document.createElement('canvas'); darkCtx = darkCv.getContext('2d'); }
  if (darkCv.width !== VW || darkCv.height !== VH) { darkCv.width = VW; darkCv.height = VH; }
  const g = darkCtx; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, VW, VH); g.fillStyle = color; g.fillRect(0, 0, VW, VH);
  g.globalCompositeOperation = 'destination-out';
  for (const h of holes) { const [sx, sy] = W2S(h.x, h.y, h.z || 0); const R = h.r * cam.S; const gr = g.createRadialGradient(sx, sy, R * 0.3, sx, sy, R); gr.addColorStop(0, `rgba(0,0,0,${h.a || 1})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(sx, sy, R, R * 0.8, 0, 0, TAU); g.fill(); }
  ctx.drawImage(darkCv, 0, 0, VW, VH);
}
function lightHoles() {
  const h = [];
  const pr = P.status.blind > 0 ? 3 : W.dark;
  h.push({ x: P.x, y: P.y, r: pr });
  for (const o of W.obstacles) if (!o.dead && o.light) h.push({ x: o.x, y: o.y, r: o.light, a: 0.85 });
  if (W.decoy) h.push({ x: W.decoy.x, y: W.decoy.y, r: 2.5, a: 0.9 });
  if (W.portal) h.push({ x: W.portal.x, y: W.portal.y, r: 3 });
  for (const pr2 of W.projs) if (pr2.orb || pr2.status === 'para') h.push({ x: pr2.x, y: pr2.y, r: 2, a: 0.7 });
  for (const z of W.zones) if (z.kind === 'elec') h.push({ x: z.shape.x + Math.cos(z.shape.dir) * z.shape.len / 2, y: z.shape.y + Math.sin(z.shape.dir) * z.shape.len / 2, r: 2.5, a: 0.5 });
  const b = W.boss;
  if (b && !b.dead && !b.hidden && !b.offscreen) {
    for (const p of b.parts) if (p.glow && partActive(b, p) && (p.alwaysGlow || (p.glowWhen && p.glowWhen(b)))) { const q = partPos(b, p); h.push({ x: q.x, y: q.y, r: 1.8, a: 0.7 }); }
    if (b.neon) for (const p of b.parts) if (partActive(b, p)) { const q = partPos(b, p); h.push({ x: q.x, y: q.y, r: p.r + 1.2, a: 0.95 }); }
  }
  for (const m of W.mobs) if (m.hp > 0 && (m.type === 'turret' || m.type === 'pulser' || m.type === 'bat' || m.def.ai === 'dasher')) h.push({ x: m.x, y: m.y, r: 1.2, a: 0.6 });
  return h;
}

// ---------------- HUD ----------------
function bar(x, y, w, h, v, col, bg = 'rgba(0,0,0,0.6)') { ctx.fillStyle = bg; roundRect(x, y, w, h, h / 2); ctx.fill(); if (v > 0) { ctx.fillStyle = col; roundRect(x, y, Math.max(h, w * clamp(v, 0, 1)), h, h / 2); ctx.fill(); } }
function drawHUD() {
  const p = P, st = p.st;
  // trái trên
  text(`${W.map.name}`, 16, 26, { size: 16, bold: true, stroke: '#000', color: '#fff' });
  const kindLbl = W.kind === 'mini' ? 'Mini-Boss' : W.kind === 'apex' ? 'Đại Boss' : (RUN.stage >= 11 ? 'Vùng sâu' : 'Dọn quái');
  text(`Màn ${RUN.stage}/20 · ${kindLbl}${W.kind === 'room' && !W.cleared ? ` · còn ${W.mobs.filter((m) => m.hp > 0).length + W.pending} quái` : ''}`, 16, 46, { size: 13, stroke: '#000', color: '#cfe' });
  if (RUN.talents.length) text('Talent: ' + RUN.talents.map((id) => TALENTS.find((t) => t.id === id).name).join(' · '), 16, 64, { size: 12, stroke: '#000', color: '#ffe8a0' });
  drawHunterPanel();
  drawBossBarV();
  // edge cues
  for (const c of W.edgeCues) {
    const [sx, sy] = W2S(c.x, c.y);
    const on = sx > 20 && sx < VW - 20 && sy > 20 && sy < VH - 20;
    const x = clamp(sx, 30, VW - 30), y = clamp(sy, 90, VH - 30);
    const a = Math.atan2(sy - VH / 2, sx - VW / 2);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = W.time % 10 < 5 ? '#ff9a2e' : '#ffe08a'; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -12); ctx.lineTo(-10, 12); ctx.closePath(); ctx.fill(); ctx.restore();
    if (c.label) text(c.label, x, y - 18, { size: 13, color: '#9fe3ff', align: 'center', stroke: '#000', bold: true });
  }
  // gợi ý điều khiển
  if (RUN.stage <= 2 || UI.showHelp) text('WASD di chuyển · Chuột ngắm, bấm/giữ để đánh-nạp · Space/Shift/chuột phải lướt · E kỹ năng · Q thuốc · H hitbox · Esc tạm dừng', VW - 16, VH - 14, { size: 12, align: 'right', color: 'rgba(255,255,255,0.75)', stroke: '#000' });
  if (W.intro && W.intro.t < 150) { const a = Math.min(1, (150 - W.intro.t) / 30); ctx.globalAlpha = a; text(W.intro.title, VW / 2, VH * 0.32, { size: 34, align: 'center', bold: true, color: '#ffe8a0', stroke: '#000', sw: 6 }); text(W.intro.sub, VW / 2, VH * 0.32 + 32, { size: 16, align: 'center', color: '#fff', stroke: '#000', sw: 4 }); ctx.globalAlpha = 1; }
  if (DEBUG.dmgMul > 1 || DEBUG.god) text(`DEBUG${DEBUG.dmgMul > 1 ? ' · Sát thương ×' + DEBUG.dmgMul : ''}${DEBUG.god ? ' · Bất tử' : ''}`, VW - 16, VH - 32, { size: 12, align: 'right', color: '#ff9a9a', stroke: '#000' });
}

function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (SCENE !== 'game') { drawLobbyBg(); return; }
  drawGround();
  drawZones();
  const dark = W.dark > 0;
  if (!dark && !W.sandstorm) drawDecals();
  drawPickups(); drawPortal();
  // thực thể sắp theo y
  const list = [];
  for (const o of W.obstacles) if (!o.dead) list.push({ y: o.y, d: () => drawObstacle(o) });
  for (const m of W.mobs) if (m.hp > 0) list.push({ y: m.y, d: () => drawMob(m) });
  list.push({ y: P.y, d: () => drawPlayer(P) });
  const b = W.boss;
  if (b) { if (b.offscreen && b.mem.shadow) drawShadow(b.mem.shadow.x, b.mem.shadow.y, b.def.bodyR * 2.2, 0.45); if (!(dark && b.neon)) list.push({ y: b.y, d: () => drawBoss(b) }); }
  list.sort((a, c) => a.y - c.y); list.forEach((e) => e.d());
  if (W.decoy) { W.decoy.t++; W.decoy.x += Math.sin(W.decoy.t * 0.02) * 0.03; W.decoy.y += Math.cos(W.decoy.t * 0.017) * 0.02; glowAt(W.decoy.x, W.decoy.y, 2.5, 1.2, '#7affe0', 0.9); drawBlob(W.decoy.x, W.decoy.y, 2.5, 0.35, '#e8fff6'); }
  drawProjs(); drawFx();
  if (DEBUG.hitbox) { drawHurtboxes(b); for (const h of W.hitboxes) { if (!h.cur) continue; ctx.beginPath(); shapePath(h.cur, 1); ctx.strokeStyle = '#ff2a2a'; ctx.lineWidth = 2; ctx.stroke(); } }
  if (W.fog) overlayHoles(`rgba(200,230,200,${W.fog})`, [{ x: P.x, y: P.y, r: 9 }]);
  if (W.haze > 0) overlayHoles(`rgba(210,170,100,${0.75 * W.haze})`, [{ x: P.x, y: P.y, r: 8 }]);
  if (W.sandstorm) overlayHoles('rgba(200,160,90,0.86)', [{ x: P.x, y: P.y, r: 10 }, ...(b && !b.dead ? [{ x: b.x, y: b.y, r: 3, a: 0.6 }] : [])]);
  if (dark) overlayHoles('rgba(2,6,12,0.94)', lightHoles());
  if (dark || W.sandstorm) drawDecals();
  if (dark && b && b.neon) drawBoss(b);
  if (dark && b && !b.dead && !b.hidden && !b.offscreen && !b.neon) { const hp = b.parts.find((q) => q.head); if (hp) { const q = partPos(b, hp); for (const s of [-0.5, 0.5]) glowAt(q.x + Math.cos(b.dir + s) * 0.9, q.y + Math.sin(b.dir + s) * 0.9, q.z + 0.4, 0.45, '#7affe0', 0.9); } }
  if (dark && b && b.hidden && part(b, 'lure') && part(b, 'lure').broken) { glowAt(b.x, b.y, 1, 0.5, '#7affe0', 0.35); }
  drawTexts();
  // T3: tối viền màn hình
  if (W.decals.some((d) => d.tier === 3)) { const g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.35, VW / 2, VH / 2, Math.max(VW, VH) * 0.7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(80,0,0,0.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); }
  if (W.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${W.flash / 60})`; ctx.fillRect(0, 0, VW, VH); }
  drawHUD();
}
let lobbyT = 0;
function drawLobbyBg() {
  lobbyT++;
  const g = ctx.createLinearGradient(0, 0, VW, VH); g.addColorStop(0, '#16212b'); g.addColorStop(1, '#0c1218'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  for (let i = 0; i < 40; i++) { const x = (i * 197 + lobbyT * 0.2 * ((i % 3) + 1)) % VW, y = (i * 113) % VH; ctx.fillStyle = 'rgba(255,200,120,0.08)'; ctx.beginPath(); ctx.arc(x, y, 2 + (i % 4), 0, TAU); ctx.fill(); }
}
