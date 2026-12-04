// =====================================================================
//  KHÍ QUYỂN TỪNG MAP (vẽ sau lớp ánh sáng → tự phát sáng khi cần)
//   Rừng: lá rơi xoay, bụi phấn trong nắng, đom đóm, sương mỏng
//   Sa mạc: cát bay, cơn gió cuốn bụi, lốc cát đi lang thang, chói nắng
//   Băng: tuyết 2 lớp (xa/gần), lấp lánh trên mặt tuyết, gió cuốn
//   Núi lửa: tàn lửa bốc, tro rơi, cột khói, chớp phun trào xa
//   Đại dương: mưa xiên + gợn nước, bong bóng, sinh vật phát quang, sét
//   Trại: đom đóm, tàn lửa trại
//  Hạt sống trong toạ độ thế giới, quấn quanh vùng camera để mật độ đều.
// =====================================================================
const WX = { key: null, P: [], fx: [], flash: 0, flashCol: '255,255,255', next: 0, devils: [], gust: null, R: null };
function wxView() { const hw = VW / (2 * cam.S) + 2, hh = VH / (2 * cam.S * K) + 3; return { x0: cam.x - hw, x1: cam.x + hw, y0: cam.y - hh, y1: cam.y + hh + 2, hw, hh }; }
function wxWrap(p, v) {
  const w = v.x1 - v.x0, h = v.y1 - v.y0;
  if (p.x < v.x0) p.x += w; else if (p.x > v.x1) p.x -= w;
  if (p.y < v.y0) p.y += h; else if (p.y > v.y1) p.y -= h;
}
function wxId() { if (W.kind === 'hub') return 'hub'; return GFX.T ? GFX.T.id : 'forest'; }
function wxInit() {
  const id = wxId(), key = (GFX.key || '') + ':' + id + ':' + W.kind;
  if (WX.key === key) return; WX.key = key;
  WX.P = []; WX.fx = []; WX.devils = []; WX.flash = 0; WX.gust = null; WX.next = W.time + 300;
  const v = wxView(), R = Math.random, deep = GFX.deep;
  const spawn = (n, f) => { for (let i = 0; i < n; i++) { const p = { x: v.x0 + R() * (v.x1 - v.x0), y: v.y0 + R() * (v.y1 - v.y0), ph: R() * TAU, s: R() }; f(p); WX.P.push(p); } };
  if (id === 'forest') {
    spawn(16, (p) => { p.k = 'leaf'; p.z = R() * 6; p.col = ['#6fae3a', '#4f8a2c', '#a8c84a', '#d8a040', '#c86a2a'][Math.floor(R() * 5)]; p.vz = 0.6 + R() * 0.5; });
    spawn(34, (p) => { p.k = 'pollen'; p.z = 0.5 + R() * 4; });
    spawn(14, (p) => { p.k = 'fly'; p.z = 0.4 + R() * 2.4; });
  } else if (id === 'desert') {
    spawn(deep ? 70 : 46, (p) => { p.k = 'sand'; p.z = R() * 1.6; p.v = 7 + R() * 6; });
    spawn(10, (p) => { p.k = 'dust'; p.z = 0.2 + R() * 1.2; });
    for (let i = 0; i < (deep ? 2 : 1); i++) WX.devils.push({ x: (R() - 0.5) * W.aw * 0.8, y: (R() - 0.5) * W.ah * 0.8, a: R() * TAU, t: R() * 1000 });
  } else if (id === 'ice') {
    spawn(deep ? 120 : 80, (p) => { p.k = 'snow'; p.z = R() * 7; p.near = R() < 0.22; p.vz = p.near ? 1.6 + R() : 0.7 + R() * 0.6; });
    spawn(26, (p) => { p.k = 'glint'; p.z = 0; p.t0 = Math.floor(R() * 200); });
  } else if (id === 'volcano') {
    spawn(40, (p) => { p.k = 'ember'; p.z = R() * 5; p.vz = 0.7 + R() * 1.3; });
    spawn(deep ? 70 : 48, (p) => { p.k = 'ash'; p.z = R() * 7; p.vz = 0.35 + R() * 0.4; });
    // cột khói từ các khe/vũng lửa (lấy vài điểm ngẫu nhiên trong sàn)
    for (let i = 0; i < 4; i++) WX.fx.push({ k: 'plume', x: (R() - 0.5) * W.aw * 0.9, y: (R() - 0.5) * W.ah * 0.9, t: R() * 100 });
  } else if (id === 'ocean') {
    spawn(deep ? 120 : 85, (p) => { p.k = 'rain'; p.z = R() * 8; p.vz = 13 + R() * 5; });
    spawn(30, (p) => { p.k = 'plank'; p.z = 0.3 + R() * 2.5; p.col = R() < 0.6 ? '#5ff0ff' : R() < 0.5 ? '#8a7aff' : '#5affb0'; });
    spawn(16, (p) => { p.k = 'bubble'; p.z = R() * 4; p.vz = 0.5 + R() * 0.6; });
  } else if (id === 'hub') {
    spawn(22, (p) => { p.k = 'fly'; p.z = 0.4 + R() * 2.6; });
    spawn(6, (p) => { p.k = 'leaf'; p.z = R() * 6; p.col = ['#6f8a3a', '#a88a3a', '#8a5a2a'][Math.floor(R() * 3)]; p.vz = 0.5 + R() * 0.4; });
  }
}
// tốc độ gió hiện tại (m/s) — có cơn gió mạnh theo chu kỳ
function wxWind(id) {
  const t = W.time;
  let wx = { forest: 0.35, desert: 2.2, ice: 1.1, volcano: 0.4, ocean: 1.6, hub: 0.2 }[id] || 0.3;
  wx *= 0.75 + 0.35 * Math.sin(t * 0.004) + 0.15 * Math.sin(t * 0.013);
  if (WX.gust) wx += WX.gust.s * Math.sin(Math.PI * Math.min(1, WX.gust.t / WX.gust.life));
  return wx;
}
function wxUpdateDraw() {
  if (SCENE !== 'game' || !GFX.T) return;
  wxInit();
  const id = wxId(), v = wxView(), t = W.time, dt = 1 / 60, wind = wxWind(id);
  const steps = WX.lastT == null ? 1 : Math.max(0, Math.min(3, t - WX.lastT)); WX.lastT = t;
  // cơn gió
  if (!WX.gust && (id === 'desert' || id === 'ice') && Math.random() < 0.002 * steps) WX.gust = { t: 0, life: 200 + Math.random() * 160, s: id === 'desert' ? 6 : 4 };
  if (WX.gust) { WX.gust.t += steps; if (WX.gust.t >= WX.gust.life) WX.gust = null; }
  ctx.save();
  // ---------- lớp sau: sương thấp, vệt gió ----------
  if (id === 'forest' || id === 'hub') wxMist(id === 'hub' ? '150,170,220' : '220,240,220', id === 'hub' ? 0.05 : 0.07);
  if (id === 'ice') wxMist('235,245,255', 0.1);
  if (id === 'ocean') wxMist('120,180,210', 0.08);
  if (id === 'volcano') wxMist('60,40,36', 0.12);
  if (id === 'desert' && WX.gust) { const k = Math.sin(Math.PI * WX.gust.t / WX.gust.life); const g = ctx.createLinearGradient(0, 0, VW, 0); g.addColorStop(0, `rgba(226,186,120,0)`); g.addColorStop(0.5, `rgba(226,186,120,${0.16 * k})`); g.addColorStop(1, `rgba(226,186,120,0)`); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); }
  // ---------- lốc cát ----------
  for (const d of WX.devils) {
    d.t += steps; d.a += (Math.random() - 0.5) * 0.06 * steps; d.x += Math.cos(d.a) * 0.9 * dt * steps; d.y += Math.sin(d.a) * 0.6 * dt * steps;
    if (Math.abs(d.x) > W.aw / 2 - 1) d.a = Math.PI - d.a; if (Math.abs(d.y) > W.ah / 2 - 1) d.a = -d.a;
    drawShadow(d.x, d.y, 1.2, 0.18);
    for (let i = 0; i < 26; i++) {
      const h = (i / 26) * 4.2, r = 0.25 + h * 0.32, ang = d.t * 0.18 + i * 0.9;
      const [x, y] = W2S(d.x + Math.cos(ang) * r, d.y + Math.sin(ang) * r * 0.5, h);
      ctx.fillStyle = `rgba(214,176,112,${0.5 * (1 - h / 5)})`; ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
    }
    const [bx, by] = W2S(d.x, d.y, 0.3); const g = ctx.createRadialGradient(bx, by, 0, bx, by, 1.4 * cam.S); g.addColorStop(0, 'rgba(214,176,112,0.22)'); g.addColorStop(1, 'rgba(214,176,112,0)'); ctx.fillStyle = g; ctx.fillRect(bx - 1.4 * cam.S, by - 1.4 * cam.S, 2.8 * cam.S, 2.8 * cam.S);
  }
  // ---------- cột khói núi lửa ----------
  for (const f of WX.fx) if (f.k === 'plume') {
    f.t += steps;
    for (let i = 0; i < 7; i++) {
      const u = ((f.t * 0.004 + i / 7) % 1), h = u * 6, r = (0.4 + u * 1.6) * cam.S;
      const [x, y] = W2S(f.x + Math.sin(u * 5 + f.t * 0.01) * 0.4 + wind * u * 1.5, f.y, h);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(40,30,28,${0.22 * Math.sin(Math.PI * u)})`); g.addColorStop(1, 'rgba(40,30,28,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  // ---------- hạt ----------
  for (const p of WX.P) {
    for (let s = 0; s < steps; s++) wxStep(p, id, wind, dt, t);
    wxWrap(p, v);
    wxDraw(p, id, t);
  }
  // gợn nước do mưa (thế giới), tia sét
  if (id === 'ocean') {
    if (Math.random() < 0.35 * steps) WX.fx.push({ k: 'rip', x: v.x0 + Math.random() * (v.x1 - v.x0), y: v.y0 + Math.random() * (v.y1 - v.y0), t: 0 });
    for (const f of WX.fx) if (f.k === 'rip') { f.t += steps; const k = f.t / 26, [x, y] = W2S(f.x, f.y, 0); ctx.strokeStyle = `rgba(190,235,255,${0.35 * (1 - k)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y, 2 + k * 0.5 * cam.S, (2 + k * 0.5 * cam.S) * K, 0, 0, TAU); ctx.stroke(); }
    WX.fx = WX.fx.filter((f) => f.k !== 'rip' || f.t < 26);
  }
  // chớp: sét đại dương / phun trào núi lửa xa
  if ((id === 'ocean' || id === 'volcano') && t >= WX.next) {
    WX.next = t + (id === 'ocean' ? 420 : 560) + Math.random() * 600;
    WX.flash = id === 'ocean' ? 1 : 0.7; WX.flashCol = id === 'ocean' ? '200,225,255' : '255,120,40'; WX.flashT = 0;
    if (id === 'ocean') { addLight(cam.x + (Math.random() - 0.5) * 10, cam.y - 6, 4, 22, '#cfe4ff', 1.2, 22); shake(2); }
    else { addLight(cam.x + (Math.random() - 0.5) * 14, cam.y - 9, 3, 20, '#ff6a1a', 1.1, 60); shake(3); }
    try { if (typeof SFX !== 'undefined' && SFX.boom) SFX.boom(); } catch (e) { }
  }
  if (WX.flash > 0) {
    WX.flashT = (WX.flashT || 0) + steps;
    const dbl = id === 'ocean' && WX.flashT > 8 && WX.flashT < 14 ? 0.6 : 0;
    const a = (WX.flash * Math.max(0, 1 - WX.flashT / 30) + dbl * 0.5) * (id === 'ocean' ? 0.28 : 0.2);
    if (id === 'volcano') { const g = ctx.createLinearGradient(0, 0, 0, VH * 0.7); g.addColorStop(0, `rgba(${WX.flashCol},${a * 1.6})`); g.addColorStop(1, `rgba(${WX.flashCol},0)`); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); ctx.globalCompositeOperation = 'source-over'; }
    else { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(${WX.flashCol},${a})`; ctx.fillRect(0, 0, VW, VH); ctx.globalCompositeOperation = 'source-over'; }
    if (WX.flashT > 34) WX.flash = 0;
  }
  // chói nắng sa mạc / băng
  if (id === 'desert' || id === 'ice') {
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(VW * 0.12, -VH * 0.08, 0, VW * 0.12, -VH * 0.08, VH * 0.9); const c = id === 'desert' ? '255,226,160' : '220,240,255';
    g.addColorStop(0, `rgba(${c},0.22)`); g.addColorStop(0.5, `rgba(${c},0.06)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}
// dải sương mỏng trôi ở mép trên (xa) và mép dưới (gần)
function wxMist(rgb, a) {
  const t = W.time;
  for (let i = 0; i < 3; i++) {
    const y = VH * (0.08 + i * 0.05), x = ((t * (0.15 + i * 0.07) + i * 400) % (VW + 600)) - 300, w = 520 + i * 120, h = 60 + i * 20;
    const g = ctx.createRadialGradient(x, y, 0, x, y, w * 0.5); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.save(); ctx.translate(x, y); ctx.scale(1, h / w); ctx.translate(-x, -y); ctx.fillStyle = g; ctx.fillRect(x - w / 2, y - w / 2, w, w); ctx.restore();
  }
  const gb = ctx.createLinearGradient(0, VH * 0.82, 0, VH); gb.addColorStop(0, `rgba(${rgb},0)`); gb.addColorStop(1, `rgba(${rgb},${a * 1.3})`); ctx.fillStyle = gb; ctx.fillRect(0, VH * 0.82, VW, VH * 0.18);
}
function wxStep(p, id, wind, dt, t) {
  switch (p.k) {
    case 'leaf': p.z -= p.vz * dt; p.x += (wind + Math.sin(t * 0.03 + p.ph) * 0.8) * dt; p.y += Math.cos(t * 0.02 + p.ph) * 0.2 * dt; if (p.z < 0) { p.land = (p.land || 0) + 1; if (p.land > 120) { p.z = 6 + Math.random() * 2; p.land = 0; } p.z = Math.max(0, p.z); } break;
    case 'pollen': case 'plank': p.x += (wind * 0.25 + Math.sin(t * 0.01 + p.ph) * 0.15) * dt; p.y += Math.cos(t * 0.008 + p.ph) * 0.1 * dt; p.z += Math.sin(t * 0.02 + p.ph) * 0.15 * dt; break;
    case 'fly': p.x += Math.sin(t * 0.017 + p.ph * 3) * 0.7 * dt; p.y += Math.cos(t * 0.013 + p.ph * 2) * 0.5 * dt; p.z = Math.max(0.3, p.z + Math.sin(t * 0.03 + p.ph) * 0.3 * dt); break;
    case 'sand': p.x += (p.v + wind * 2) * dt; p.y += Math.sin(t * 0.05 + p.ph) * 0.3 * dt; break;
    case 'dust': p.x += wind * 0.6 * dt; break;
    case 'snow': p.z -= p.vz * dt; p.x += (wind * (p.near ? 1.6 : 1) + Math.sin(t * 0.02 + p.ph) * 0.4) * dt; if (p.z < 0) { p.z = 7; } break;
    case 'ember': p.z += p.vz * dt; p.x += (wind * 0.4 + Math.sin(t * 0.04 + p.ph) * 0.5) * dt; if (p.z > 6) p.z = 0; break;
    case 'ash': p.z -= p.vz * dt; p.x += (wind + Math.sin(t * 0.015 + p.ph) * 0.3) * dt; if (p.z < 0) p.z = 7; break;
    case 'rain': p.z -= p.vz * dt; p.x += wind * 1.6 * dt; if (p.z < 0) { if (Math.random() < 0.3) WX.fx.push({ k: 'rip', x: p.x, y: p.y, t: 0 }); p.z = 8; } break;
    case 'bubble': p.z += p.vz * dt; p.x += Math.sin(t * 0.06 + p.ph) * 0.2 * dt; if (p.z > 5) p.z = 0; break;
  }
}
function wxDraw(p, id, t) {
  const [x, y] = W2S(p.x, p.y, p.z); if (x < -30 || x > VW + 30 || y < -30 || y > VH + 30) return;
  const S = cam.S;
  switch (p.k) {
    case 'leaf': {
      const a = t * 0.08 + p.ph * 6, sx = Math.cos(a), s = S * 0.12;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.05 + p.ph) * 1.2); ctx.scale(Math.max(0.15, Math.abs(sx)), 1);
      ctx.fillStyle = p.col; ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.5, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(20,30,10,0.6)'; ctx.lineWidth = 1; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.stroke(); ctx.restore();
      if (p.z > 0.05) { const [sx2, sy2] = W2S(p.x, p.y, 0); ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.ellipse(sx2, sy2, s * 0.7, s * 0.25, 0, 0, TAU); ctx.fill(); }
      break;
    }
    case 'pollen': { const a = 0.25 + 0.25 * Math.sin(t * 0.05 + p.ph * 5); ctx.fillStyle = `rgba(255,246,200,${a})`; ctx.fillRect(x, y, 2, 2); break; }
    case 'fly': {
      const a = Math.max(0, Math.sin(t * 0.05 + p.ph * 3)); if (a < 0.05) break;
      ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, 9); g.addColorStop(0, `rgba(210,255,120,${0.8 * a})`); g.addColorStop(1, 'rgba(210,255,120,0)'); ctx.fillStyle = g; ctx.fillRect(x - 9, y - 9, 18, 18);
      ctx.fillStyle = `rgba(250,255,200,${a})`; ctx.fillRect(x - 1, y - 1, 2, 2); ctx.globalCompositeOperation = 'source-over'; break;
    }
    case 'sand': { const L = 10 + p.s * 14; ctx.strokeStyle = `rgba(240,214,160,${0.28 + p.s * 0.25})`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - L, y + 1); ctx.stroke(); break; }
    case 'dust': { const r = S * (0.5 + p.s * 0.7); const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(220,190,140,0.12)'); g.addColorStop(1, 'rgba(220,190,140,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); break; }
    case 'snow': {
      if (p.near) { const r = 2.6 + p.s * 1.6; ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(x, y, r * 1.8, 0, TAU); ctx.fill(); }
      else { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(x - 1, y - 1, 2 + (p.s > 0.6 ? 1 : 0), 2 + (p.s > 0.6 ? 1 : 0)); }
      break;
    }
    case 'glint': {
      const ph = (t + p.t0) % 200; if (ph > 26) { if (ph === 199) { p.x += (Math.random() - 0.5) * 6; p.y += (Math.random() - 0.5) * 4; } break; }
      const k = Math.sin((ph / 26) * Math.PI), L = 2 + k * 7; ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,255,255,${0.9 * k})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x - L, y); ctx.lineTo(x + L, y); ctx.moveTo(x, y - L); ctx.lineTo(x, y + L); ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; break;
    }
    case 'ember': { const a = 0.55 + 0.45 * Math.sin(t * 0.2 + p.ph * 7); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,${130 + (p.s * 90) | 0},40,${a})`; ctx.fillRect(x - 1.5, y - 1.5, 3, 3); ctx.fillStyle = `rgba(255,120,30,${a * 0.25})`; ctx.fillRect(x - 4, y - 4, 8, 8); ctx.globalCompositeOperation = 'source-over'; break; }
    case 'ash': { ctx.fillStyle = `rgba(${p.s < 0.5 ? '70,64,62' : '150,140,134'},0.6)`; ctx.fillRect(x - 1, y - 1, 2 + (p.s > 0.8 ? 1 : 0), 2); break; }
    case 'rain': { const [x2, y2] = W2S(p.x - 0.12, p.y, p.z + 0.9); ctx.strokeStyle = 'rgba(180,220,255,0.38)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke(); break; }
    case 'plank': { const a = 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.04 + p.ph * 4)); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, 6); g.addColorStop(0, rgba(p.col, 0.7 * a)); g.addColorStop(1, rgba(p.col, 0)); ctx.fillStyle = g; ctx.fillRect(x - 6, y - 6, 12, 12); ctx.globalCompositeOperation = 'source-over'; break; }
    case 'bubble': { ctx.strokeStyle = 'rgba(170,240,240,0.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 2 + p.s * 2, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(x - 1, y - 2, 1.5, 1.5); break; }
  }
}
drawAtmos = function () { try { wxUpdateDraw(); } catch (e) { console.error(e); } };
const _resetWorldWx = resetWorld;
resetWorld = function (...a) { WX.key = null; LGT.trans.length = 0; return _resetWorldWx(...a); };
