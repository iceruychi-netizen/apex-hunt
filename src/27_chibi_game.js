// =====================================================================
//  CHIBI 2.5D TRONG GAME — thay thợ săn 3D: sprite pixel nhìn trái/phải,
//  vũ khí cầm tay xoay theo hướng ngắm (vung vòng quanh người), hiệu ứng
//  pixel riêng cho từng vũ khí, icon lò rèn/HUD bằng sprite pixel.
// =====================================================================
const CHG = { MPP: 0.064, can: new WeakMap(), tint: new WeakMap(), pal: new Map(), glowC: new WeakMap() };
function chPUd() { return Math.max(1, Math.round(cam.S * CHG.MPP * DPR)); }
function chCan(G) {
  let c = CHG.can.get(G); if (c) return c;
  c = document.createElement('canvas'); c.width = G.w; c.height = G.h;
  const g = c.getContext('2d'), id = g.createImageData(G.w, G.h); new Uint32Array(id.data.buffer).set(G.d); g.putImageData(id, 0, 0);
  CHG.can.set(G, c); return c;
}
// bóng màu đặc của một sprite (nháy trúng đòn, bóng lướt, vũ khí rực sáng)
function chTint(c, col) {
  let m = CHG.tint.get(c); if (!m) { m = {}; CHG.tint.set(c, m); }
  if (m[col]) return m[col];
  const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const g = t.getContext('2d');
  g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, t.width, t.height);
  return (m[col] = t);
}
// quầng sáng mềm cho các điểm phát sáng của vũ khí (vẽ sẵn ở độ phân giải ×4)
function chGlowCan(s) {
  let c = CHG.glowC.get(s); if (c !== undefined) return c;
  if (!s.glow.length) { CHG.glowC.set(s, null); return null; }
  const Q = 4, pad = 3; c = document.createElement('canvas'); c.width = (s.G.w + pad * 2) * Q; c.height = (s.G.h + pad * 2) * Q; const g = c.getContext('2d');
  const col = s.G.d; void col;
  for (const [x, y] of s.glow) {
    const v = s.G.d[y * s.G.w + x], r = v & 255, gg = (v >> 8) & 255, b = (v >> 16) & 255;
    const cx = (x + pad + 0.5) * Q, cy = (y + pad + 0.5) * Q, R = 2.6 * Q;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R); gr.addColorStop(0, `rgba(${r},${gg},${b},0.55)`); gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
    g.fillStyle = gr; g.fillRect(cx - R, cy - R, R * 2, R * 2);
  }
  c._pad = pad; CHG.glowC.set(s, c); return c;
}
function chPalC(anode, smith) { const k = anode + (smith ? '*' : ''); let P = CHG.pal.get(k); if (!P) { P = chPal(anode, smith); CHG.pal.set(k, P); } return P; }
function chFrame(anode, smith, kind, f, expr) {
  const key = 'F|' + anode + '|' + (smith ? 1 : 0) + '|' + kind + '|' + f + '|' + (expr || '');
  let fr = CHB.cache.get(key); if (fr) return fr;
  const pose = chPose(kind, f); if (expr) pose.expr = expr;
  const G = chCompose(chPalC(anode, smith), pose, {});
  fr = { can: chCan(G), pose }; CHB.cache.set(key, fr); return fr;
}
function chHandCol(st, smith) { if (smith) return '#dc9870'; const A = chArmor(st.anode); return A.lvl >= 4 && A.C.plate ? A.C.plate : '#f6c3a2'; }
function chLvlOf(p) { return p.state === 'charge' ? (p.charge >= 90 ? 3 : p.charge >= 60 ? 2 : p.charge >= 30 ? 1 : 0) : 0; }
const chLerpA = (a, b, t) => a + (b - a) * t;

// ---------- trạng thái → khung thân ----------
function chBodyState(p, T0) {
  const spd = Math.hypot(p.vx, p.vy), a = p.atk;
  const S = { kind: 'idle', f: Math.floor(T0 / 13) % 4, expr: '', jumpZ: 0, flip: false };
  if (p.stun > 0 || (p.status && p.status.para > 0 && (T0 >> 3) % 2)) { S.kind = 'hurt'; S.f = 0; }
  else if (p.dashT >= 0) { S.kind = 'dash'; S.f = (T0 >> 2) % 2; }
  else if (p.state === 'charge') { S.kind = 'charge'; S.f = (T0 >> 2) % 2; }
  else if (p.state === 'atk' && a) {
    S.kind = 'atk'; S.f = (T0 >> 2) % 2;
    if (a.fx === 'hmE' && a.hits.length) { const su = a.hits[0].at; if (p.atkT < su) { const k = p.atkT / su; S.kind = k < 0.25 ? 'charge' : 'jump'; S.jumpZ = k < 0.25 ? 0 : Math.sin(((k - 0.25) / 0.75) * Math.PI * 0.92) * 1.2; } }
    else if (a.fx === 'gsE' && a.hits.length && p.atkT < a.hits[0].at * 0.6) S.kind = 'charge';
    if (a.spin) S.flip = Math.floor(p.atkT / 5) % 2 === 1;
  } else if (spd > 0.6) { S.kind = 'run'; S.f = Math.floor((p._walk / TAU) * 6) % 6; }
  if ((S.kind === 'idle' || S.kind === 'run') && ((T0 + (p._blk || 0)) % 230) < 7) S.expr = 'blink';
  if (p.drinkT > 0 && S.kind !== 'hurt') S.expr = 'happy';
  return S;
}

// ---------- tư thế vũ khí (toạ độ điểm-sprite, nhìn phải, gốc = chân) ----------
// trả về danh sách {spr, hand:[x,y], ang, behind, glow, glowA, smear}
function chWeaponPose(p, kind, T0, aim, pose, smith) {
  const st = p.st, w = st.weapon, a = p.atk, out = [];
  const ub = [pose.up[0], pose.up[1] + pose.crouch];
  const H = (x, y) => [x + ub[0], y + ub[1]];
  const hc = chHandCol(st, smith), node = st.wnode || 'g1';
  if (w === 'gs' || w === 'hm') {
    const HM = w === 'hm';
    // đại kiếm vác chéo sau lưng; búa: đứng yên thì chống đầu búa xuống đất phía trước, chạy thì vác vai
    const restA = HM ? (kind === 'run' ? -2.85 : 0.42) : -2.45, chA = HM ? -2.5 : -2.0, lv = chLvlOf(p);
    let ang = restA + Math.sin(T0 * 0.05) * (HM && kind !== 'run' ? 0.01 : 0.03), hand = HM ? (kind !== 'run' ? H(5, -7) : H(4, -9)) : H(3, -8), glow = null, glowA = 0, smear = false;
    if (kind === 'run') ang += Math.sin(p._walk * 2) * 0.07;
    if (p.state === 'charge') {
      ang = chA - Math.min(1, p.charge / 30) * 0.15 + (lv >= 2 ? (Math.random() - 0.5) * 0.045 * lv : 0); hand = HM ? H(1, -11) : H(3, -10);
      if (lv) { glow = CHARGE_COL[lv]; glowA = 0.35 + 0.25 * Math.sin(T0 * 0.4) + lv * 0.08; }
    } else if (p.state === 'atk' && a && a.hits.length) {
      const su = a.hits[0].at, t = p.atkT, big = a.fx === 'gsE' || a.fx === 'hmE';
      const startA = big ? (HM ? -2.6 : -2.4) : chA, endA = aim + (w === 'gs' ? (big ? 1.5 : 1.2) : 1.4);
      if (t <= su) {
        const k = t / su;
        if (big && k < 0.6) { const e = k / 0.6; ang = chLerpA(HM ? -0.6 : restA, startA, 1 - (1 - e) * (1 - e)); hand = H(HM ? 1 : 3, -11); }
        else { const kk = big ? (k - 0.6) / 0.4 : k, e = kk * kk * kk; ang = startA + (endA - startA) * e; hand = H(3 + 3 * e, -10 + 4 * e); smear = kk > 0.15; }
      } else {
        const k2 = Math.min(1, (t - su) / Math.max(1, a.total - su));
        ang = endA + 0.14 * Math.min(1, k2 * 4); hand = H(6, -6);
        if (k2 > 0.72) { const e = (k2 - 0.72) / 0.28; const tgt = HM ? 0.42 : restA + TAU * (ang > restA + Math.PI ? 1 : 0); ang = chLerpA(ang, tgt, e * e); hand = HM ? H(6 - e, -6 - e) : H(6 - 2 * e, -6 - 3 * e); }
      }
      if (a.lvl >= 2 && t <= su + 8) { glow = CHARGE_COL[a.lvl]; glowA = 0.6; }
      if (big && t <= su + 8) { glow = a.fx === 'gsE' ? '#ff8a4a' : '#ffe08a'; glowA = 0.55 + 0.25 * Math.sin(T0 * 0.6); }
    } else if (smith && w === 'hm') {
      const ph = HUBW.smithT % 96; if (ph >= 62 && ph < 84) { ang = 1.3; hand = H(6, -6); }
    }
    const spr = chWeapon(w, node, hc);
    out.push({ spr, hand, ang, behind: Math.sin(ang) < -0.42, glow, glowA, smear });
  } else if (w === 'db') {
    const spr = chWeapon('db', node, hc);
    let aF = aim + 0.4, aB = aim + 1.0, hF = H(5, -7), hB = H(-3, -7), bB = true, smF = false, smB = false;
    if (kind === 'run') { aF += Math.sin(p._walk * 2) * 0.12; aB -= Math.sin(p._walk * 2) * 0.12; }
    if (p.state === 'atk' && a) {
      if (a.spin) { const r = p.atkT * 0.62; aF = r; aB = r + Math.PI; hF = H(4, -8); hB = H(-3, -8); bB = Math.sin(aB) < 0; smF = smB = true; }
      else {
        const k = Math.min(1, p.atkT / a.total), e = 1 - (1 - k) * (1 - k) * (1 - k), s = a.side || 1;
        if (s > 0) { aF = aim - 1.45 + 2.9 * e; hF = H(5 + e, -8 + 2 * e); smF = k < 0.65; }
        else { aB = aim + 1.45 - 2.9 * e; hB = H(3 + e, -8 + e); bB = false; smB = k < 0.65; }
      }
    }
    out.push({ spr, hand: hB, ang: aB, behind: bB, smear: smB, alt: true });
    out.push({ spr, hand: hF, ang: aF, behind: Math.sin(aF) < -0.6, smear: smF });
  } else {
    const spr = chWeapon('bw', node, hc);
    let ang = aim, rec = p.firing > 8 ? (p.firing - 8) * 0.6 : 0, glow = null, glowA = 0;
    if (kind === 'run') ang += Math.sin(p._walk * 2) * 0.03;
    if (p.state === 'atk' && a && a.onAt) { const t = p.atkT; if (t < 12) { glow = '#9fffe0'; glowA = 0.15 + (t / 12) * 0.35 + 0.08 * Math.sin(T0 * 0.8); if (!p._bwT || p._bwT !== W.time) { p._bwT = W.time; const an = rand(0, TAU), mx = p.x + Math.cos(p.face) * 1.0, my = p.y + Math.sin(p.face) * 1.0; pxPart(mx + Math.cos(an) * 0.9, my + Math.sin(an) * 0.6, 0.9, -Math.cos(an) * 3.5, -Math.sin(an) * 2.5, 0, '#9fffe0', 14, 1, 'ember', true); } } else rec = Math.max(0, 3.2 - (t - 12) * 0.35); }
    const hand = H(5 - Math.cos(ang) * rec, -8 - Math.sin(ang) * rec);
    out.push({ spr, hand, ang, behind: Math.sin(ang) < -0.62, glow, glowA, smear: false });
  }
  return out;
}

// ---------- vẽ một vũ khí tại tay ----------
function chDrawWpn(sx, sy, PU, fr, d, T0, alpha, g) {
  const X = g || ctx;
  const s = d.spr, c = chCan(s.G);
  const hx = sx + (fr ? d.hand[0] : -d.hand[0]) * PU, hy = sy + d.hand[1] * PU;
  X.save(); X.translate(hx, hy); if (!fr) X.scale(-1, 1); X.rotate(d.ang);
  X.imageSmoothingEnabled = false; if (alpha != null) X.globalAlpha = alpha;
  X.drawImage(c, -s.px * PU, -s.py * PU, s.G.w * PU, s.G.h * PU);
  const gc = chGlowCan(s);
  if (gc) { X.globalCompositeOperation = 'lighter'; X.globalAlpha = (alpha == null ? 1 : alpha) * (0.7 + 0.3 * Math.sin(T0 * 0.12)); X.imageSmoothingEnabled = true; const pd = gc._pad; X.drawImage(gc, (-s.px - pd) * PU, (-s.py - pd) * PU, (s.G.w + pd * 2) * PU, (s.G.h + pd * 2) * PU); X.imageSmoothingEnabled = false; }
  if (d.glow && d.glowA > 0) {
    X.globalCompositeOperation = 'lighter'; X.globalAlpha = Math.min(1, d.glowA);
    const tc = chTint(c, d.glow);
    X.drawImage(tc, -s.px * PU, -s.py * PU, s.G.w * PU, s.G.h * PU);
    X.globalAlpha = Math.min(1, d.glowA) * 0.3; X.imageSmoothingEnabled = true;
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) X.drawImage(tc, (-s.px + ox) * PU, (-s.py + oy) * PU, s.G.w * PU, s.G.h * PU);
  }
  X.restore();
}

// ---------- THỢ SĂN ----------
const _drawHunterCh0 = drawHunter;
drawHunter = function (p, opt = {}) {
  const st = p.st; if (!st) return;
  try { chDrawHunter(p, opt); } catch (e) { console.error(e); try { _drawHunter2D(p, opt); } catch (e2) { } }
};
function chDrawHunter(p, opt) {
  const st = p.st, T0 = opt.t != null ? opt.t : W.time, smith = p.look === 'smith', preview = !!opt.preview;
  const PUd = chPUd(), PU = PUd / DPR, anode = smith ? 'g2' : (st.anode || 'g1');
  if (p._blk == null) p._blk = (Math.random() * 230) | 0;
  // hướng nhìn (có trễ để không lật liên tục khi ngắm thẳng lên/xuống)
  const cf = Math.cos(p.face);
  if (p._fr == null) p._fr = cf >= 0;
  if (cf > 0.2) p._fr = true; else if (cf < -0.2) p._fr = false;
  const spd = Math.hypot(p.vx, p.vy);
  if (!preview) p._walk = (p._walk || 0) + (spd / 60) * 2.6; else p._walk = p._walk || 0;
  const S = chBodyState(p, T0);
  let fr = S.flip ? !p._fr : p._fr;
  const aim = Math.atan2(Math.sin(p.face) * K, Math.abs(cf) < 1e-3 ? 1e-3 : Math.abs(cf));
  const [fx0, fy0] = W2S(p.x, p.y, 0);
  const sx = Math.round(fx0 * DPR) / DPR, sy0 = Math.round(fy0 * DPR) / DPR, sy = Math.round((fy0 - S.jumpZ * cam.S) * DPR) / DPR;
  // ---- chết: nằm ngửa, mắt nhắm ----
  if (p.dead) {
    const fr2 = chFrame(anode, smith, 'hurt', 0, 'blink');
    chShadowPx(sx, sy0, PU, 1.5);
    // nằm ngửa: lưng chạm đất, đầu về phía sau lưng
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(sx, sy0); if (!p._fr) ctx.scale(-1, 1); ctx.rotate(-Math.PI / 2);
    ctx.drawImage(fr2.can, -15 * PU, -29 * PU, fr2.can.width * PU, fr2.can.height * PU); ctx.restore();
    return;
  }
  // ---- bụi chân, bóng lướt ----
  if (!preview) {
    const dust = GFX.T ? { forest: '#7a6446', desert: '#d2b478', ice: '#eaf4ff', volcano: '#5a504c', ocean: '#78aab4' }[GFX.T.id] : '#968060';
    if (p.dashT >= 0) {
      if (p.dashT % 2 === 0 && p._gT !== W.time) { p._gT = W.time; (p._ghosts || (p._ghosts = [])).push({ x: p.x, y: p.y, fr, kind: S.kind, f: S.f, t: 0 }); pxPart(p.x - Math.cos(p.dashDir) * 0.3, p.y, 0.05, -Math.cos(p.dashDir) * rand(1, 3), -Math.sin(p.dashDir) * rand(1, 3), rand(0.5, 1.5), dust, 22, 2, 'puff'); }
    } else if (S.kind === 'run' && (S.f === 0 || S.f === 3) && p._lastStep !== S.f && p._dT !== W.time) { p._dT = W.time; p._lastStep = S.f; pxPart(p.x + rand(-0.1, 0.1), p.y + 0.05, 0.02, -p.vx * 0.08, -p.vy * 0.08, 0.8, dust, 18, 2, 'puff'); }
    if (S.kind !== 'run') p._lastStep = -1;
  }
  // bóng đổ
  chShadowPx(sx, sy0, PU, S.jumpZ > 0 ? 1 - Math.min(0.5, S.jumpZ * 0.35) : 1);
  // bóng mờ khi lướt
  if (p._ghosts && p._ghosts.length) {
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'lighter';
    const gstep = preview ? 1 : Math.max(0, Math.min(4, W.time - (p._ghT ?? W.time))); p._ghT = W.time;
    for (const g of p._ghosts) {
      g.t += gstep; const a = 1 - g.t / 12; if (a <= 0) continue;
      const fr2 = chFrame(anode, smith, g.kind, g.f, ''); const [gx, gy] = W2S(g.x, g.y, 0);
      ctx.globalAlpha = 0.42 * a; const tc = chTint(fr2.can, '#5ad8ff');
      ctx.save(); ctx.translate(Math.round(gx * DPR) / DPR, Math.round(gy * DPR) / DPR); if (!g.fr) ctx.scale(-1, 1); ctx.drawImage(tc, -CHB.AX * PU, -CHB.AY * PU, tc.width * PU, tc.height * PU); ctx.restore();
    }
    ctx.restore(); p._ghosts = p._ghosts.filter((g) => g.t < 12);
  }
  const frm = chFrame(anode, smith, S.kind, S.f, S.expr);
  const W_ = chWeaponPose(p, S.kind, T0, aim, frm.pose, smith);
  // vệt vung (smear) lưu theo toạ độ thế giới để bám theo người
  if (!preview) chTrackSmear(p, W_, fr, S.jumpZ);
  let alpha = 1; if (p.inv > 0 && (T0 >> 2) % 2) alpha = 0.45; else if (p.iframe) alpha = 0.8;
  for (const d of W_) if (d.behind) chDrawWpn(sx, sy, PU, fr, d, T0, alpha);
  // thân
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = alpha;
  ctx.translate(sx, sy); if (!fr) ctx.scale(-1, 1);
  const c = frm.can; ctx.drawImage(c, -CHB.AX * PU, -CHB.AY * PU, c.width * PU, c.height * PU);
  if (!preview && p === P) CHG.last = { can: c, sx, sy, fr, PU, t: W.time };
  if (p.hurtFlash > 0) { ctx.globalAlpha = Math.min(1, p.hurtFlash / 8); ctx.drawImage(chTint(c, '#ffffff'), -CHB.AX * PU, -CHB.AY * PU, c.width * PU, c.height * PU); }
  if (p.state === 'charge' && chLvlOf(p) >= 2) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, 0.05 * Math.sin(T0 * 0.5) + chLvlOf(p) * 0.035); ctx.drawImage(chTint(c, CHARGE_COL[chLvlOf(p)]), -CHB.AX * PU, -CHB.AY * PU, c.width * PU, c.height * PU); }
  ctx.restore();
  for (const d of W_) if (!d.behind) chDrawWpn(sx, sy, PU, fr, d, T0, alpha);
  // ---- hào quang giáp bậc III ----
  const AR = chArmor(anode);
  if (!preview && !smith && AR.lvl >= 4 && W.time % 7 === 0 && p._moT !== W.time && (p._moT = W.time)) chElemMote(p.x + rand(-0.35, 0.35), p.y + rand(-0.1, 0.1), rand(0.2, 1.4), AR.he);
  // ---- nạp lực: tàn lửa bốc quanh chân + kim cương cấp nạp ----
  if (p.state === 'charge' && (st.weapon === 'gs' || st.weapon === 'hm')) {
    const lv = chLvlOf(p);
    if (!preview && !smith && p._chT !== W.time) {
      p._chT = W.time;
      if (lv > (p._lastLv || 0)) { chRingPx(p.x, p.y, 0.4, 1.6 + lv * 0.3, CHARGE_COL[lv], 16, 2); shake(1.5 + lv); kick(-Math.PI / 2, 2 + lv); for (let i = 0; i < 6 + lv * 4; i++) { const an = rand(0, TAU); pxPart(p.x + Math.cos(an) * 0.4, p.y + Math.sin(an) * 0.3, 0.1, Math.cos(an) * rand(1, 3), Math.sin(an) * rand(1, 3), rand(2, 5), CHARGE_COL[lv], rand(16, 26), 1, 'ember', true); } }
      p._lastLv = lv;
      if (lv && T0 % Math.max(1, 5 - lv) === 0) { const an = rand(0, TAU); pxPart(p.x + Math.cos(an) * rand(0.3, 0.7), p.y + Math.sin(an) * 0.35, 0.05, 0, 0, rand(2.5, 4.5), CHARGE_COL[lv], rand(18, 30), 1, 'ember', true); }
    }
    if (!smith) {
      const [hx, hy] = [sx, sy - 34 * PU];
      for (let i = 0; i < 3; i++) chDiamondPx(hx + (i - 1) * 7 * PU, hy, PU, lv > i ? CHARGE_COL[i + 1] : null);
    }
  } else p._lastLv = 0;
  if (preview) return;
  if (p.perfectBuff) glowAt(p.x, p.y, 0.8, 1.0, '#9fffe0', 0.4);
  if (p.drinkT > 0) { drawFlask(sx + (fr ? 7 : -7) * PU, sy - 16 * PU, 9, 0.6 + 0.4 * Math.sin(W.time * 0.3)); }
  const S2 = p.status, ic = [];
  if (S2.poison) ic.push(['Độc', '#b86bff']); if (S2.burn) ic.push(['Bỏng', '#ff8a2e']); if (S2.reverse) ic.push(['Đảo ' + Math.ceil(S2.reverse / 60), '#c58bff']);
  if (S2.para) ic.push(['Tê liệt', '#ffe24a']); if (S2.blind) ic.push(['Mất sáng', '#7aa']); if (S2.frost >= 25) ic.push(['Tê cóng ' + Math.floor(S2.frost / 25), '#9fe3ff']);
  void ic;
}
// viền bóng (silhouette) để vẫn thấy nhân vật khi đứng sau thân boss
function chEdgeCan(c) {
  let e = CHG.edge && CHG.edge.get(c); if (e) return e; if (!CHG.edge) CHG.edge = new WeakMap();
  const w = c.width, h = c.height, src = c.getContext('2d').getImageData(0, 0, w, h).data;
  e = document.createElement('canvas'); e.width = w; e.height = h; const g = e.getContext('2d'), id = g.createImageData(w, h), D = id.data;
  const op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (op(x, y) && (!op(x - 1, y) || !op(x + 1, y) || !op(x, y - 1) || !op(x, y + 1))) { const i = (y * w + x) * 4; D[i] = 190; D[i + 1] = 246; D[i + 2] = 255; D[i + 3] = 255; }
  g.putImageData(id, 0, 0); CHG.edge.set(c, e); return e;
}
function chDrawOccluded() {
  const L = CHG.last, b = W.boss; if (!L || L.t !== W.time && L.t !== W.time - 1 || !b || b.dead || b.offscreen || b.hidden || P.dead) return;
  if (dist(P.x, P.y, b.x, b.y) > (b.def.bodyR || 2) * 2.6 + 4 || !(bossSortY(b) > P.y)) return;
  const e = chEdgeCan(L.can);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 0.55 + 0.15 * Math.sin(W.time * 0.15); ctx.translate(L.sx, L.sy); if (!L.fr) ctx.scale(-1, 1);
  ctx.drawImage(e, -CHB.AX * L.PU, -CHB.AY * L.PU, e.width * L.PU, e.height * L.PU); ctx.restore();
}
// bóng đổ pixel: hình elip đặc, nửa trong suốt
function chShadowPx(sx, sy, PU, k) {
  const w = Math.round(7 * k), h = Math.max(1, Math.round(2 * k));
  ctx.save(); ctx.fillStyle = 'rgba(10,6,16,0.36)';
  for (let y = -h; y <= h; y++) { const hw = Math.round(w * Math.sqrt(Math.max(0, 1 - (y * y) / ((h + 0.5) * (h + 0.5))))); ctx.fillRect(sx - hw * PU, sy + (y - 0.5) * PU, hw * 2 * PU, PU); }
  ctx.restore();
}
function chDiamondPx(x, y, PU, col) {
  const pts = [[0, -2], [-1, -1], [0, -1], [1, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]];
  ctx.save(); ctx.fillStyle = '#160d1c';
  for (const [i, j] of [[0, -3], [-1, -2], [1, -2], [-2, -1], [2, -1], [-3, 0], [3, 0], [-2, 1], [2, 1], [-1, 2], [1, 2], [0, 3]]) ctx.fillRect(x + (i - 0.5) * PU, y + (j - 0.5) * PU, PU, PU);
  ctx.fillStyle = col || '#3a3340'; for (const [i, j] of pts) ctx.fillRect(x + (i - 0.5) * PU, y + (j - 0.5) * PU, PU, PU);
  if (col) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x + (-0.5) * PU, y + (-1.5) * PU, PU, PU); }
  ctx.restore();
}

// =====================================================================
//  LỚP HIỆU ỨNG PIXEL — bộ đệm độ phân giải thấp (1 điểm = 1 điểm sprite),
//  phóng to không làm mịn để hiệu ứng vũ khí cùng chất pixel với nhân vật.
//  Hai bộ đệm: thường (màu đặc) và cộng sáng (lửa, điện, hào quang).
// =====================================================================
const PXF = { L: [], c: null, cA: null, w: 0, h: 0, PUd: 1, k: 1, any: false };
const PXCOL = new Map();
function pxRGB(h) { let v = PXCOL.get(h); if (!v) { v = hexRgb(h); PXCOL.set(h, v); } return v; }
function pxfPrep() {
  const PUd = chPUd(), w = Math.ceil((VW * DPR) / PUd) + 2, h = Math.ceil((VH * DPR) / PUd) + 2;
  if (!PXF.c || w !== PXF.w || h !== PXF.h) {
    const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const id = g.createImageData(w, h); return { c, g, id, u: new Uint32Array(id.data.buffer) }; };
    PXF.w = w; PXF.h = h; PXF.N = mk(); PXF.A = mk(); PXF.c = PXF.N.c;
  }
  PXF.PUd = PUd; PXF.k = DPR / PUd; PXF.N.u.fill(0); PXF.A.u.fill(0); PXF.any = false;
}
function pxfFlush() {
  if (!PXF.any) return;
  PXF.N.g.putImageData(PXF.N.id, 0, 0); PXF.A.g.putImageData(PXF.A.id, 0, 0);
  const s = PXF.PUd / DPR;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(PXF.N.c, 0, 0, PXF.w * s, PXF.h * s);
  ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(PXF.A.c, 0, 0, PXF.w * s, PXF.h * s);
  ctx.restore();
}
function pxW(x, y, z = 0) { const [sx, sy] = W2S(x, y, z); return [sx * PXF.k, sy * PXF.k]; }
function pxN(x, y, c, a = 255) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= PXF.w || y >= PXF.h) return; PXF.N.u[y * PXF.w + x] = ((a << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; PXF.any = true; }
function pxA(x, y, c, m = 1) {
  x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= PXF.w || y >= PXF.h || m <= 0) return;
  const i = y * PXF.w + x, v = PXF.A.u[i];
  const R = Math.min(255, (v & 255) + c[0] * m), G = Math.min(255, ((v >> 8) & 255) + c[1] * m), B = Math.min(255, ((v >> 16) & 255) + c[2] * m);
  PXF.A.u[i] = ((255 << 24) | (B << 16) | (G << 8) | R) >>> 0; PXF.any = true;
}
function pxLine(x0, y0, x1, y1, fn) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy, n = 0, N = Math.max(dx, -dy) || 1;
  for (let i = 0; i < 4000; i++) { fn(x0, y0, n / N); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } n++; }
}
const WHITE = [255, 255, 255];
const darkC = (c, k) => [c[0] * k, c[1] * k, c[2] * k].map((v) => v | 0);
// ---------- sinh hiệu ứng ----------
function pxAdd(o) { PXF.L.push(Object.assign({ t: 0 }, o)); if (PXF.L.length > 900) PXF.L.splice(0, PXF.L.length - 900); }
function pxPart(x, y, z, vx, vy, vz, col, life, sz = 1, sh = 'sq', add = false, g = 0) { pxAdd({ k: 'part', x, y, z, vx, vy, vz, col: pxRGB(col), life, sz, sh, add, g }); }
function pxCres(x, y, z, a0, a1, r0, r1, col, life, rim = 2, o = {}) { pxAdd(Object.assign({ k: 'cres', x, y, z, a0, a1, r0, r1, col: pxRGB(col), life, rim }, o)); }
function chRingPx(x, y, r0, r1, col, life, th = 2, add = false) { pxAdd({ k: 'ring', x, y, r0, r1, col: pxRGB(col), life, th, add }); }
function pxStar(x, y, z, r, col, life, add = false) { pxAdd({ k: 'star', x, y, z, r, col: pxRGB(col), life, add, rot: Math.random() < 0.5 ? 0 : 1 }); }
function pxStreak(x0, y0, x1, y1, z, col, life) { pxAdd({ k: 'line', x0, y0, x1, y1, z, col: pxRGB(col), life }); }
function pxPillar(x, y, w, h, col, life) { pxAdd({ k: 'pillar', x, y, w, h, col: pxRGB(col), life }); }
function pxSpike(x, y, h, w, pal, life, glow) { pxAdd({ k: 'spike', x, y, h, w, pal: pal.map(pxRGB), life, glow: glow ? pxRGB(glow) : null, lean: rand(-0.25, 0.25) }); }
function pxCrack(x, y, r, col, life, glow) {
  const segs = []; for (let i = 0; i < 5; i++) { let a = (i / 6) * TAU + Math.random() * 0.6, px = 0, py = 0; for (let k = 0; k < 3; k++) { const nx = px + Math.cos(a) * r * 0.3, ny = py + Math.sin(a) * r * 0.3; segs.push([px, py, nx, ny]); px = nx; py = ny; a += (Math.random() - 0.5) * 0.9; } }
  pxAdd({ k: 'crack', x, y, segs, col: pxRGB(col || '#1e140c'), glow: glow ? pxRGB(glow) : null, life });
}
// hạt theo hệ: Mộc lá + cánh hoa, Thổ đá + tàn cam, Băng bông tuyết + mảnh băng, Hỏa tàn lửa, Thủy giọt nước + tia điện
const CH_ELEMP = {
  moc: [['leaf', '#6fc04a', false], ['petal', '#ff8ad8', true]],
  tho: [['rock', '#8a6e52', false], ['ember', '#ff9a3a', true]],
  bang: [['snow', '#e8fbff', true], ['shard', '#9fe0ff', true]],
  hoa: [['ember', '#ffb040', true], ['ember', '#ff5a1a', true]],
  thuy: [['drop', '#5ac8ff', false], ['zap', '#e8ff5a', true]],
};
function chElemBurst(x, y, z, he, n, spd = 4) {
  const T = CH_ELEMP[he]; if (!T) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = rand(1, spd); pxPart(x, y, z, Math.cos(a) * s, Math.sin(a) * s, rand(0, 3), '#ffffff', rand(10, 18), 1, 'spark', true); } return; }
  for (let i = 0; i < n; i++) { const [sh, col, add] = T[i % 2], a = rand(0, TAU), s = rand(1, spd); pxPart(x, y, z, Math.cos(a) * s, Math.sin(a) * s, rand(1, 5), col, rand(20, 36), 1, sh, add, sh === 'rock' || sh === 'drop' ? 14 : sh === 'leaf' || sh === 'petal' || sh === 'snow' ? 2 : 0); }
}
function chElemMote(x, y, z, he) { const T = CH_ELEMP[he]; if (!T) return; const [sh, col, add] = T[Math.random() < 0.5 ? 0 : 1]; pxPart(x, y, z, rand(-0.3, 0.3), rand(-0.2, 0.2), sh === 'drop' || sh === 'rock' ? 0.6 : 1.1, col, rand(30, 50), 1, sh === 'rock' ? 'ember' : sh === 'drop' ? 'bubble' : sh, add || sh === 'drop', 0); }
// cú nện xuống đất: vòng sóng, vết nứt, đá văng, bụi, ngôi sao va chạm
function chImpactPx(x, y, r, col, he, o = {}) {
  chRingPx(x, y, r * 0.25, r, col, 18, 3);
  if (o.ring2) chRingPx(x, y, r * 0.2, r * 1.5, '#ffffff', 24, 2);
  pxCrack(x, y, r * 0.85, '#1e140c', 100, o.glow || (he === 'tho' || he === 'hoa' ? CH_ARM[he].glow : null));
  pxStar(x, y, 0.3, 6 + r * 3, '#ffffff', 9);
  const pal = { forest: '#6a5030', desert: '#c29a5e', ice: '#dceefa', volcano: '#4a3a34', ocean: '#3a6a74' }[GFX.T ? GFX.T.id : 'forest'] || '#6a5030';
  for (let i = 0; i < (o.debris || 10); i++) { const a = rand(0, TAU), s = rand(2, 6) * (0.6 + r * 0.3); pxPart(x + Math.cos(a) * 0.3, y + Math.sin(a) * 0.3, 0.1, Math.cos(a) * s, Math.sin(a) * s, rand(3, 8), pal, rand(30, 50), 2, 'rock', false, 22); }
  for (let i = 0; i < 6; i++) { const a = rand(0, TAU); pxPart(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.4, 0.05, Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0.4, '#b8a888', rand(26, 40), 3, 'puff'); }
  if (he) chElemBurst(x, y, 0.3, he, 8 + (o.elemN || 0), 5);
}
// vật liệu gai nhô lên (Trảm Địa Chấn) theo hệ của vũ khí
const CH_SPIKE = { moc: [['#3a2a18', '#6a4c2c', '#8fb85a'], '#ff6ad0'], tho: [['#221c1a', '#3e3634', '#6a5e56'], '#ff8a2a'], bang: [['#4a8ab8', '#9fd8f4', '#f4fdff'], '#9ff0ff'], hoa: [['#140c0a', '#2e1e1c', '#5a3a30'], '#ff6a1a'], thuy: [['#164a58', '#2a8aa0', '#9ff0f0'], '#e8ff5a'], _: [['#3a3430', '#6a625a', '#9a9288'], null] };

// ---------- vẽ từng loại ----------
const PXDRAW = {
  part(f, steps = 1) {
    const dt = 1 / 60;
    for (let i = 0; i < Math.min(steps, 6); i++) {
      f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; if (f.g) f.vz -= f.g * dt; else { f.vx *= 0.94; f.vy *= 0.94; f.vz *= 0.97; }
      if (f.z < 0) { f.z = 0; f.vz *= -0.35; f.vx *= 0.6; f.vy *= 0.6; }
    }
    const k = f.t / f.life, a = 1 - k; const [X, Y] = pxW(f.x, f.y, f.z);
    const c = f.add ? f.col : f.col, put = f.add ? (x, y, cc, m = 1) => pxA(x, y, cc, m * (0.35 + 0.65 * a)) : (x, y, cc) => pxN(x, y, cc);
    switch (f.sh) {
      case 'sq': { const s = Math.max(1, Math.round(f.sz * (a > 0.3 ? 1 : a / 0.3))); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) put(X + i, Y + j, c); break; }
      case 'ember': { put(X, Y, c); if (f.sz >= 2 && a > 0.4) { put(X + 1, Y, c, 0.5); put(X - 1, Y, c, 0.5); put(X, Y + 1, c, 0.5); put(X, Y - 1, c, 0.5); } if (a > 0.6 && f.add) put(X, Y, WHITE, 0.5); break; }
      case 'spark': { const L = Math.max(1, Math.round(3 * a + 1)), n = Math.hypot(f.vx, f.vy * K) || 1, ux = f.vx / n, uy = (f.vy * K - f.vz) / n; for (let i = 0; i < L; i++) put(X - ux * i, Y - uy * i, i === 0 ? WHITE : c, 1 - i / L); break; }
      case 'puff': { if ((f.t + (X | 0)) % 2 && k > 0.5) break; const r = f.sz * (0.6 + k); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j * 2 <= r * r && ((i + j + f.t) & 1 || k < 0.35)) pxN(X + i, Y + j * 0.7, c); break; }
      case 'leaf': { const o = (f.t >> 3) % 2; put(X, Y, c); put(X + (o ? 1 : -1), Y - 1, darkC(c, 1.25)); break; }
      case 'petal': { if ((f.t >> 2) % 3) put(X, Y, c); else put(X, Y, WHITE, 0.7); break; }
      case 'snow': { put(X, Y, c); if (a > 0.35) { put(X + 1, Y, c, 0.6); put(X - 1, Y, c, 0.6); put(X, Y + 1, c, 0.6); put(X, Y - 1, c, 0.6); } break; }
      case 'shard': { const n = Math.hypot(f.vx, f.vy) || 1; put(X, Y, WHITE); put(X - (f.vx / n) * 1.4, Y - (f.vy / n) * 1.4, c); put(X - (f.vx / n) * 2.4, Y - (f.vy / n) * 2.4, c, 0.6); break; }
      case 'drop': { put(X, Y, c); put(X, Y - 1, darkC(c, 1.0)); break; }
      case 'bubble': { if (a > 0.2) { put(X, Y - 1, c); put(X - 1, Y, c); put(X + 1, Y, c); put(X, Y + 1, c); } break; }
      case 'zap': { let x = X, y = Y; for (let i = 0; i < 4; i++) { put(x, y, i ? c : WHITE); x += rand(-1.5, 1.5); y += 1; } break; }
      case 'rock': { pxN(X, Y, c); pxN(X + 1, Y, darkC(c, 1.18)); pxN(X, Y + 1, darkC(c, 0.7)); if (f.sz > 1) pxN(X + 1, Y + 1, darkC(c, 0.55)); break; }
    }
  },
  cres(f) {
    // vệt chém lưỡi liềm trên mặt đất: quét nhanh trong 3 khung rồi mỏng dần
    const k = f.t / f.life, S = cam.S * PXF.k, [cx, cy] = pxW(f.x, f.y, f.z);
    const sweep = Math.min(1, (f.t + 1) / (f.sweepT || 3)), A0 = f.a0, A1 = f.a0 + (f.a1 - f.a0) * sweep;
    const lo = Math.min(A0, A1), hi = Math.max(A0, A1);
    const R1 = f.r1 * (1 + k * 0.06), Rpx = R1 * S + 2;
    const thin = f.thin ? 0.45 : 1, edge = f.rim / S;
    for (let y = Math.floor(cy - Rpx * K) - 1; y <= cy + Rpx * K + 1; y++) for (let x = Math.floor(cx - Rpx) - 1; x <= cx + Rpx + 1; x++) {
      const dx = (x - cx) / S, dy = (y - cy) / (S * K), d = Math.hypot(dx, dy); if (d > R1 || d < f.r0 * 0.5) continue;
      let th = Math.atan2(dy, dx); while (th < lo) th += TAU; while (th - TAU >= lo) th -= TAU; if (th > hi) continue;
      const u = (th - f.a0) / (f.a1 - f.a0 || 1), uu = f.a1 >= f.a0 ? u : u;
      const prof = Math.pow(Math.sin(Math.max(0, Math.min(1, uu)) * Math.PI), 0.55) * (1 - k) * thin;
      const ri = R1 - (R1 - f.r0) * 0.42 * prof; if (d < ri) continue;
      if (d > R1 - edge) pxN(x, y, WHITE);
      else if (d > R1 - edge * 2.6) pxN(x, y, f.col);
      else if (k < 0.2 ? ((x + y) & 1) === 0 : ((x + 2 * y) % 4) === 0) pxN(x, y, darkC(f.col, 0.78));
      if (f.glowA) pxA(x, y, f.col, 0.18);
    }
  },
  ring(f) {
    const k = f.t / f.life, e = 1 - (1 - k) * (1 - k), r = f.r0 + (f.r1 - f.r0) * e, S = cam.S * PXF.k, [cx, cy] = pxW(f.x, f.y, 0);
    const rx = r * S, ry = rx * K, th = Math.max(1, f.th * (1 - k * 0.7));
    const n = Math.max(24, Math.round(rx * 4.5));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      if (k > 0.65 && i % 2) continue;
      for (let t = 0; t < th; t++) { const xx = cx + Math.cos(a) * (rx - t), yy = cy + Math.sin(a) * (ry - t * K); if (f.add) pxA(xx, yy, f.col, 0.9 * (1 - k)); else pxN(xx, yy, t === 0 ? WHITE : f.col); }
      void x; void y;
    }
  },
  star(f) {
    const k = f.t / f.life, [X, Y] = pxW(f.x, f.y, f.z), L = f.r * (1 - k * 0.8), put = f.add ? (x, y, c) => pxA(x, y, c, 1 - k) : (x, y, c) => pxN(x, y, c);
    const dirs = f.rot ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]], dirs2 = f.rot ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (const [dx, dy] of dirs) for (let i = 0; i <= L; i++) put(X + dx * i, Y + dy * i, i < L * 0.5 ? WHITE : f.col);
    for (const [dx, dy] of dirs2) for (let i = 0; i <= L * 0.45; i++) put(X + dx * i, Y + dy * i, f.col);
    if (k < 0.5) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) put(X + i, Y + j, WHITE);
  },
  line(f) {
    const k = f.t / f.life, [x0, y0] = pxW(f.x0, f.y0, f.z), [x1, y1] = pxW(f.x1, f.y1, f.z);
    const s = k; pxLine(x0 + (x1 - x0) * s, y0 + (y1 - y0) * s, x1, y1, (x, y, u) => pxN(x, y, u > 0.7 ? WHITE : f.col));
  },
  pillar(f) {
    const k = f.t / f.life, [X, Y] = pxW(f.x, f.y, 0), w = Math.max(1, f.w * (1 - k)), h = f.h * (k < 0.15 ? k / 0.15 : 1);
    for (let y = 0; y < h; y++) { const fade = 1 - y / h; for (let x = -w; x <= w; x++) { const c = Math.abs(x) < w * 0.4 ? WHITE : f.col; pxA(X + x, Y - y, c, (0.35 + 0.65 * fade) * (1 - k * 0.6)); } }
  },
  crack(f) {
    const k = f.t / f.life, S = cam.S * PXF.k, [cx, cy] = pxW(f.x, f.y, 0);
    for (const s of f.segs) {
      const x0 = cx + s[0] * S, y0 = cy + s[1] * S * K, x1 = cx + s[2] * S, y1 = cy + s[3] * S * K;
      pxLine(x0, y0, x1, y1, (x, y) => { if (k > 0.55 && (x + y) & 1) return; pxN(x, y, f.col, k > 0.8 ? 110 : 190); if (f.glow && k < 0.5) pxA(x, y, f.glow, 1 - k * 2); });
    }
  },
  spike(f) {
    const k = f.t / f.life, grow = k < 0.18 ? k / 0.18 : k > 0.72 ? Math.max(0, 1 - (k - 0.72) / 0.28) : 1;
    if (grow <= 0) return;
    const S = cam.S * PXF.k, [X, Y] = pxW(f.x, f.y, 0), H = f.h * S * grow, Wd = f.w * S;
    for (let j = 0; j < H; j++) {
      const v = j / H, hw = Wd * (1 - v) * 0.5, sh = f.lean * j;
      for (let i = -Math.ceil(hw); i <= Math.ceil(hw); i++) { if (Math.abs(i) > hw) continue; const c = Math.abs(i) >= hw - 1 ? f.pal[0] : i < 0 ? f.pal[2] : f.pal[1]; pxN(X + i + sh, Y - j, c); }
      if (f.glow && j % 3 === 1) pxA(X + sh, Y - j, f.glow, 0.8 * grow);
    }
  },
};

// vệt vung theo vũ khí: lưu mẫu góc mỗi khung, vẽ cung giữa hai mẫu liền nhau
function chTrackSmear(p, W_, fr, jumpZ) {
  const q = p._sm || (p._sm = []), prev = p._smPrev || [];
  W_.forEach((d, i) => {
    const pv = prev[i];
    if (d.smear && pv && Math.abs(d.ang - pv.ang) > 0.04) {
      const L = d.spr.len + 1, col = d.glow || (p.st.elem ? EL_COL[p.st.elem] : '#dff4ff');
      q.push({ x: p.x, y: p.y, z: jumpZ, h0: pv.hand, h1: d.hand, a0: pv.ang, a1: d.ang, r0: L * 0.42, r1: L + 0.5, fr, col: pxRGB(col), t: 0, life: d.spr.kind === 'db' ? 5 : 7 });
    }
  });
  p._smPrev = W_.map((d) => ({ ang: d.ang, hand: d.hand }));
  if (q.length > 40) q.splice(0, q.length - 40);
}
function chDrawSmears(p, steps = 1) {
  const q = p && p._sm; if (!q || !q.length) return;
  for (const s of q) {
    const k = s.t / s.life; s.t += steps;
    const [fx, fy] = pxW(s.x, s.y, s.z), hx = (s.h0[0] + s.h1[0]) / 2, hy = (s.h0[1] + s.h1[1]) / 2;
    const cx = fx + (s.fr ? hx : -hx), cy = fy + hy;
    const lo = Math.min(s.a0, s.a1), hi = Math.max(s.a0, s.a1), R = s.r1, ri = s.r0 + (s.r1 - s.r0) * (0.25 + 0.6 * k);
    for (let y = Math.floor(cy - R) - 1; y <= cy + R + 1; y++) for (let x = Math.floor(cx - R) - 1; x <= cx + R + 1; x++) {
      const dx = (x - cx) * (s.fr ? 1 : -1), dy = y - cy, d = Math.hypot(dx, dy); if (d > R || d < ri) continue;
      let th = Math.atan2(dy, dx); while (th < lo) th += TAU; while (th - TAU >= lo) th -= TAU; if (th > hi + 0.02) continue;
      if (d > R - 1.3) pxN(x, y, WHITE);
      else if (d > R - 3) pxN(x, y, s.col);
      else if (k < 0.5 && ((x + y) & 1) === 0) pxN(x, y, darkC(s.col, 0.8));
      pxA(x, y, s.col, 0.12 * (1 - k));
    }
  }
  p._sm = q.filter((s) => s.t < s.life);
}
// đạn nỏ: vệt sáng phía sau + xoắn ốc cho đạn xuyên
function chDrawBoltTrails() {
  if (!W.pprojs || !W.pprojs.length || !P || !P.st) return;
  const ec = P.st.elem ? pxRGB(EL_COL[P.st.elem]) : pxRGB('#ffe8a8');
  for (const pr of W.pprojs) {
    const [x0, y0] = pxW(pr.x, pr.y, 0.9), back = pr.pierce ? 0.09 : 0.05, [x1, y1] = pxW(pr.x - pr.vx * back, pr.y - pr.vy * back, 0.9);
    const col = pr.pierce ? pxRGB('#9fffe0') : ec;
    pxLine(x0, y0, x1, y1, (x, y, u) => { pxA(x, y, u < 0.25 ? WHITE : col, (1 - u) * 0.9); if (pr.pierce) { pxA(x, y + 1, col, (1 - u) * 0.5); pxA(x, y - 1, col, (1 - u) * 0.5); } });
    if (pr.pierce) {
      const n = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / n, ny = (x1 - x0) / n;
      for (let i = 0; i < 14; i++) { const u = i / 14, s = Math.sin(W.time * 0.5 + i * 0.9) * 3.2; pxA(x0 + (x1 - x0) * u + nx * s, y0 + (y1 - y0) * u + ny * s, WHITE, 0.8 * (1 - u)); }
    }
  }
}
// gắn vào vòng vẽ: lớp 1 (trên cùng nhân vật/boss)
const _updateDrawVfxCh = updateDrawVfx;
updateDrawVfx = function (layer) {
  _updateDrawVfxCh(layer);
  if (layer !== 1) return;
  try {
    pxfPrep();
    const now = W.time, steps = PXF.lastT == null ? 1 : Math.max(0, Math.min(600, now - PXF.lastT)); PXF.lastT = now; PXF.steps = steps;
    for (const f of PXF.L) { if (f.t + steps >= f.life) { f.t = f.life; continue; } const fn = PXDRAW[f.k]; if (fn) fn(f, steps); f.t += steps; }
    chDrawOccluded();
    PXF.L = PXF.L.filter((f) => f.t < f.life);
    if (SCENE === 'game' && P) { chDrawSmears(P, steps); chDrawBoltTrails(); }
    pxfFlush();
  } catch (e) { console.error(e); PXF.L.length = 0; }
};
// màn mới: xoá hiệu ứng cũ
const _resetWorldCh = resetWorld;
resetWorld = function (...a) { PXF.L.length = 0; PXF.lastT = null; if (typeof P !== 'undefined' && P) { P._sm = []; P._ghosts = []; } return _resetWorldCh(...a); };

// =====================================================================
//  HIỆU ỨNG RIÊNG TỪNG VŨ KHÍ (nhuộm theo hệ của vũ khí)
//   Đại kiếm: lưỡi liềm lớn + tia tốc độ; nạp cấp 2–3 nện đất, cột sáng.
//   Trảm Địa Chấn: khe nứt chạy thẳng, gai vật liệu hệ trồi lên lần lượt.
//   Song đao: vệt mảnh chéo nhau + sao lấp lánh; Lốc Xoáy: vòng chém quanh người.
//   Búa: sao va chạm, sóng vòng, đá văng; cấp 3 + Địa Chấn: cột sáng, vòng gai.
//   Nỏ: chớp nòng pixel, đạn có vệt sáng; Đạn Xuyên: xoắn ốc + vòng nổ.
// =====================================================================
onWeaponStrike = function (p, a, shape) {
  const lvl = a.lvl || 0, he = p.st.elem, ec = he ? EL_COL[he] : null, f = p.face;
  const col = lvl >= 1 ? CHARGE_COL[lvl] : ec || '#e8f6ff';
  const at = (d) => [p.x + Math.cos(f) * d, p.y + Math.sin(f) * d];
  const sparks = (x, y, z, n, c, spread = 0.7, sp = 6) => { for (let i = 0; i < n; i++) { const an = f + rand(-spread, spread), s = rand(sp * 0.5, sp); pxPart(x, y, z, Math.cos(an) * s, Math.sin(an) * s, rand(0, 4), i % 2 ? '#ffffff' : c, rand(9, 16), 1, 'spark', true); } };
  switch (a.fx) {
    case 'gs': {
      pxCres(p.x, p.y, 0.8, f - 1.05, f + 1.1, 0.6, 2.8 + lvl * 0.2, col, 13 + lvl * 3, lvl >= 2 ? 3 : 2, { glowA: lvl >= 2 });
      if (lvl >= 3) pxCres(p.x, p.y, 0.8, f - 0.85, f + 0.95, 0.5, 2.25, '#ffffff', 10, 2);
      shake([2, 3, 5, 8][lvl]); kick(f, [3, 4, 7, 10][lvl]);
      const [tx, ty] = at(2.1); sparks(tx, ty, 0.6, 5 + lvl * 3, col);
      if (lvl >= 1) for (let i = -1; i <= 1; i++) { const an = f + i * 0.38, r1 = 3 + lvl * 0.45; pxStreak(p.x + Math.cos(an) * 0.9, p.y + Math.sin(an) * 0.9, p.x + Math.cos(an) * r1, p.y + Math.sin(an) * r1, 0.75, col, 8 + lvl); }
      if (lvl >= 2) chImpactPx(tx, ty, 1.2 + lvl * 0.35, CHARGE_COL[lvl], he, { ring2: lvl >= 3, debris: 8 + lvl * 4, elemN: lvl * 4 });
      else if (he) chElemBurst(tx, ty, 0.6, he, 6, 4);
      if (lvl >= 3) { pxPillar(tx, ty, 5, 70, CHARGE_COL[3], 22); W.flash = Math.max(W.flash || 0, 10); }
      break;
    }
    case 'gsE': {
      pxCres(p.x, p.y, 0.8, f - 0.32, f + 0.32, 0.4, 6.6, '#ffb070', 20, 3, { thin: true, sweepT: 2 });
      shake(12); kick(f, 14);
      const [s0x, s0y] = at(1.2); chImpactPx(s0x, s0y, 1.6, '#ffb347', he, { debris: 14 });
      const SP = CH_SPIKE[he] || CH_SPIKE._, nx = -Math.sin(f), ny = Math.cos(f);
      for (let d = 1.5, i = 0; d <= 6.6; d += 0.55, i++) {
        const j = (i % 2 ? 1 : -1) * rand(0.1, 0.45), x = p.x + Math.cos(f) * d + nx * j, y = p.y + Math.sin(f) * d + ny * j;
        later(null, 1 + i * 2, () => {
          pxSpike(x, y, rand(0.9, 1.5) * (1 + i * 0.03), rand(0.45, 0.7), SP[0], 46, SP[1]);
          if (i % 2 === 0) pxCrack(x, y, 0.9, '#1e140c', 120, SP[1] || '#ffb347');
          for (let k = 0; k < 4; k++) { const an = rand(0, TAU), s = rand(1.5, 4); pxPart(x, y, 0.2, Math.cos(an) * s, Math.sin(an) * s, rand(3, 6), SP[0][1], rand(24, 40), 2, 'rock', false, 20); }
          if (he) chElemBurst(x, y, 0.4, he, 3, 3);
          if (i % 3 === 0) shake(4);
        });
      }
      const [ex, ey] = at(6.6); later(null, 23, () => { pxPillar(ex, ey, 4, 60, SP[1] || '#ffb347', 20); chRingPx(ex, ey, 0.3, 2.2, SP[1] || '#ffb347', 20, 2); });
      break;
    }
    case 'hm': {
      pxCres(p.x, p.y, 0.8, f - 0.95, f + 0.35, 0.6, 2.3, col, 11, 2);
      shake([3, 4, 6, 9][lvl]); kick(Math.PI / 2, [3, 4, 6, 10][lvl]);
      const c = shape.t === 'c' ? shape : { x: p.x + Math.cos(f) * 2, y: p.y + Math.sin(f) * 2 };
      chImpactPx(c.x, c.y, 1.2 + lvl * 0.55, CHARGE_COL[lvl], he, { ring2: lvl >= 2, debris: 8 + lvl * 5, elemN: lvl * 3 });
      if (lvl >= 3) { pxPillar(c.x, c.y, 6, 80, '#ffe08a', 24); chRingPx(c.x, c.y, 0.5, 3.6, '#ffe08a', 28, 3); W.flash = Math.max(W.flash || 0, 12); }
      break;
    }
    case 'hmE': {
      shake(14); kick(Math.PI / 2, 14);
      chImpactPx(shape.x, shape.y, 3.2, '#ffd27a', he, { ring2: true, debris: 26, elemN: 14 });
      chRingPx(shape.x, shape.y, 0.5, 5.5, '#ffe08a', 30, 3);
      later(null, 5, () => chRingPx(shape.x, shape.y, 0.4, 4.2, '#ffffff', 22, 2));
      pxPillar(shape.x, shape.y, 8, 110, '#ffd27a', 26); W.flash = Math.max(W.flash || 0, 14);
      const SP = CH_SPIKE[he] || CH_SPIKE._;
      for (let i = 0; i < 10; i++) { const an = (i / 10) * TAU; later(null, 2 + (i % 3), () => pxSpike(shape.x + Math.cos(an) * 2.3, shape.y + Math.sin(an) * 2.3, rand(0.7, 1.2), 0.5, SP[0], 36, SP[1])); }
      break;
    }
    case 'db': {
      const s = a.side || 1, big = p.combo === 0, c2 = ec || '#dff4ff';
      pxCres(p.x, p.y, 0.8, f - 0.95 * s, f + 0.95 * s, 0.9, 2.1 + (big ? 0.35 : 0), c2, big ? 11 : 8, 1, { thin: true, sweepT: 2 });
      if (big) pxCres(p.x, p.y, 0.8, f + 0.9 * s, f - 0.9 * s, 0.9, 2.3, '#ffffff', 9, 1, { thin: true, sweepT: 2 });
      const [tx, ty] = at(1.6);
      pxStar(tx + rand(-0.3, 0.3), ty + rand(-0.3, 0.3), 0.8, big ? 7 : 4, c2, 7);
      if (big) pxStar(tx + rand(-0.4, 0.4), ty + rand(-0.4, 0.4), 1.0, 4, '#ffffff', 8);
      sparks(tx, ty, 0.8, big ? 6 : 3, c2, 0.9, 5);
      if (he) chElemBurst(tx, ty, 0.7, he, big ? 6 : 3, 3);
      shake(big ? 2.5 : 1.2); kick(f, big ? 4 : 2);
      break;
    }
    case 'dbE': {
      const r = rand(1.6, 2.2), b0 = p.atkT * 0.62 + f, c2 = ec || '#bff4ff';
      pxCres(p.x, p.y, 0.8, b0, b0 + 2.8, 0.8, r, c2, 9, 1, { thin: true, sweepT: 2 });
      chRingPx(p.x, p.y, 0.6, 2.3, c2, 12, 1);
      for (let i = 0; i < 6; i++) { const an = rand(0, TAU), rr = rand(1.2, 2.2), x = p.x + Math.cos(an) * rr, y = p.y + Math.sin(an) * rr; pxPart(x, y, rand(0.3, 1.2), -Math.sin(an) * 7, Math.cos(an) * 7, 0, i % 2 ? '#ffffff' : c2, rand(8, 12), 1, 'spark', true); }
      if (he) chElemBurst(p.x, p.y, 0.6, he, 4, 4);
      shake(1.6);
      break;
    }
    default: slashFx(shape, '#ffffff');
  }
};
onFireFx = function (p, a, pierce) {
  const mx = p.x + Math.cos(a) * 1.0, my = p.y + Math.sin(a) * 1.0, ec = p.st.elem ? EL_COL[p.st.elem] : '#ffd27a', c = pierce ? '#9fffe0' : ec;
  pxStar(mx, my, 0.85, pierce ? 9 : 4, c, pierce ? 10 : 5, true);
  for (let i = 0; i < (pierce ? 12 : 3); i++) { const an = a + rand(-0.55, 0.55), s = rand(3, 8); pxPart(mx, my, 0.85, Math.cos(an) * s, Math.sin(an) * s, rand(-1, 2), c, rand(8, 14), 1, 'spark', true); }
  kick(a + Math.PI, pierce ? 9 : 1.5);
  if (pierce) { shake(5); chRingPx(mx, my, 0.2, 1.5, '#9fffe0', 14, 2, true); for (let i = 0; i < 8; i++) { const an = (i / 8) * TAU; pxPart(mx, my, 0.85, Math.cos(an) * 4, Math.sin(an) * 4, 0, '#e8fff8', 12, 1, 'ember', true); } }
  else if (p.st.elem && Math.random() < 0.5) chElemBurst(mx, my, 0.85, p.st.elem, 2, 2);
};
// trúng đòn: sao va chạm pixel + tia lửa + giọt máu màu quái + hạt hệ
hitFx = function (x, y, z, o) {
  const weak = o.hz >= 1.35, hard = o.hz <= 0.55;
  const col = hard ? '#ffe7a0' : weak ? '#ffb347' : '#ffffff';
  pxStar(x, y, z + 0.2, weak ? 7 : hard ? 4 : 5, o.crit ? '#fff2a0' : col, weak ? 9 : 7);
  const n = weak ? 8 : hard ? 6 : 5;
  for (let i = 0; i < n; i++) { const an = o.dir + (Math.random() - 0.5) * 1.6, s = rand(3, 7); pxPart(x, y, z + 0.2, Math.cos(an) * s, Math.sin(an) * s, rand(0, 3), hard ? '#e8e0c8' : col, rand(8, 14), 1, 'spark', true); }
  if (!hard && o.col) for (let i = 0; i < 3; i++) { const an = o.dir + rand(-0.8, 0.8), s = rand(1, 3); pxPart(x, y, z + 0.1, Math.cos(an) * s, Math.sin(an) * s, rand(1, 3), o.col, rand(20, 30), 1, 'sq', false, 16); }
  const he = P && P.st ? P.st.elem : null; if (he && Math.random() < 0.6) chElemBurst(x, y, z + 0.2, he, 3, 3);
  if (weak) hitStop = Math.max(hitStop, 5);
  if (o.crit) { hitStop = Math.max(hitStop, 4); kick(o.dir, 5); }
  if (o.boss && (weak || o.crit)) kick(o.dir, 3);
};
// mũi tên nỏ pixel
function chBolt(pierce, he) {
  const key = 'B|' + (pierce ? 1 : 0) + '|' + (he || ''); let r = CHB.cache.get(key); if (r) return r;
  const G = PG(20, 7), L = PG(20, 7), pk = chPk, cy = 3;
  const fl = he ? chRamp(EL_COL[he]).map(pk) : [pk('#a0283a'), pk('#d8404a'), pk('#ff7a7a'), 0, 0];
  const shaft = pierce ? [pk('#2a8a80'), pk('#5fe0c8')] : [pk('#7a5434'), pk('#b08a5a')];
  const head = pierce ? [pk('#9fffe0'), pk('#ffffff')] : [pk('#a8b4c0'), pk('#eef4f8')];
  const n = pierce ? 15 : 10;
  for (let x = 2; x < n - 2; x++) { pgSet(L, x, cy, shaft[1]); if (pierce) pgSet(L, x, cy + 1, shaft[0]); }
  pgSet(L, 0, cy - 1, fl[2]); pgSet(L, 1, cy - 1, fl[1]); pgSet(L, 0, cy + 1, fl[1]); pgSet(L, 1, cy + 1, fl[0]); pgSet(L, 1, cy, shaft[0]); pgSet(L, 0, cy, shaft[0]);
  if (pierce) { pgSet(L, 2, cy - 2, fl[2]); pgSet(L, 2, cy + 2, fl[0]); }
  const hx = n - 2; pgSet(L, hx, cy - 1, head[0]); pgSet(L, hx, cy, head[1]); pgSet(L, hx, cy + 1, head[0]); pgSet(L, hx + 1, cy, head[1]);
  if (pierce) { pgSet(L, hx - 1, cy - 2, head[0]); pgSet(L, hx - 1, cy + 2, head[0]); pgSet(L, hx + 2, cy, head[1]); pgSet(L, hx, cy + 2, head[0]); }
  pgCommit(G, L);
  r = { G, px: n / 2, py: cy + 0.5 }; CHB.cache.set(key, r); return r;
}
const _drawProjsCh = drawProjs;
drawProjs = function () {
  const pp = W.pprojs || []; W.pprojs = []; try { _drawProjsCh(); } finally { W.pprojs = pp; }
  if (!pp.length) return;
  const PU = chPUd() / DPR, he = P && P.st ? P.st.elem : null;
  for (const pr of pp) {
    const spr = chBolt(pr.pierce, he), c = chCan(spr.G), [x, y] = W2S(pr.x, pr.y, 0.9), ang = Math.atan2(pr.vy * K, pr.vx);
    drawShadow(pr.x, pr.y, 0.25, 0.2);
    ctx.save(); ctx.translate(Math.round(x * DPR) / DPR, Math.round(y * DPR) / DPR); ctx.rotate(ang); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(c, -spr.px * PU, -spr.py * PU, spr.G.w * PU, spr.G.h * PU);
    if (pr.pierce) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 + 0.3 * Math.sin(W.time * 0.6); ctx.drawImage(chTint(c, '#9fffe0'), -spr.px * PU, -spr.py * PU, spr.G.w * PU, spr.G.h * PU); }
    ctx.restore();
  }
};
// bỏ các đường vẽ của thợ săn 3D: vệt chém 2D dùng lại bình thường, boss + người vẽ riêng
vfx = _vfx0;
canComboDraw = function () { return false; };

// =====================================================================
//  ICON VŨ KHÍ PIXEL (lò rèn, HUD) + XEM TRƯỚC GIÁP TRÊN NHÂN VẬT
// =====================================================================
function chIconCanvas(kind, node, w, h) {
  const key = 'I|' + kind + '|' + node + '|' + w + 'x' + h; let c = CHB.cache.get(key); if (c) return c;
  const s = chWeapon(kind, node, 0), src = chCan(s.G);
  c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const ang = kind === 'bw' ? -0.3 : -Math.PI / 4;
  const bw = Math.abs(s.G.w * Math.cos(ang)) + Math.abs(s.G.h * Math.sin(ang)), bh = Math.abs(s.G.w * Math.sin(ang)) + Math.abs(s.G.h * Math.cos(ang));
  const sc = Math.max(1, Math.floor(Math.min((w * 0.9) / (kind === 'db' ? bw * 1.25 : bw), (h * 0.9) / bh)));
  const one = (dx, flip) => {
    g.save(); g.translate(w / 2 + dx, h / 2); if (flip) g.scale(-1, 1); g.rotate(ang);
    g.drawImage(src, (-s.G.w / 2) * sc, (-s.G.h / 2) * sc, s.G.w * sc, s.G.h * sc);
    const gc = chGlowCan(s); if (gc) { g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; const pd = gc._pad; g.drawImage(gc, (-s.G.w / 2 - pd) * sc, (-s.G.h / 2 - pd) * sc, (s.G.w + pd * 2) * sc, (s.G.h + pd * 2) * sc); }
    g.restore();
  };
  if (kind === 'db') { one(-w * 0.1, false); one(w * 0.1, true); } else one(0, false);
  CHB.cache.set(key, c); return c;
}
weaponIcon3D = function (kind, node, w, h) { try { return chIconCanvas(kind, node || 'g1', Math.round(w), Math.round(h)); } catch (e) { console.error(e); return null; } };
drawWeaponIcon = function (g, kind, tier, w, h, glow, node) {
  const nd = node || (typeof tier === 'string' ? tier : tier ? HE_KEYS[tier - 1] + '1' : 'g1');
  const ic = weaponIcon3D(kind, nd, w, h);
  g.clearRect(0, 0, w, h); if (ic) { g.imageSmoothingEnabled = false; g.drawImage(ic, 0, 0, w, h); }
};
drawHunterPanel = function () {
  _drawHunterPanelI();
  const st = P.st, ph = 140, x = 14, y = VH - ph - 14, ex = x + 54, ey = y + 62, er = 36;
  ctx.save(); ctx.beginPath(); ctx.arc(ex, ey, er - 7, 0, TAU); ctx.clip();
  const g = ctx.createRadialGradient(ex, ey - 6, 2, ex, ey, er); const hc = st.elem && EL_COL[st.elem] ? EL_COL[st.elem] : '#8a7a62'; g.addColorStop(0, rgba(hc, 0.45)); g.addColorStop(1, '#120c08'); ctx.fillStyle = g; ctx.fillRect(ex - er, ey - er, er * 2, er * 2);
  const S = Math.round((er - 6) * 2 * DPR) / DPR, ic = weaponIcon3D(st.weapon, st.wnode || 'g1', Math.round(S * DPR), Math.round(S * DPR));
  if (ic) { ctx.imageSmoothingEnabled = false; ctx.drawImage(ic, Math.round((ex - S / 2) * DPR) / DPR, Math.round((ey - S / 2) * DPR) / DPR, S, S); }
  if (P.state === 'charge') { const lv = chLvlOf(P); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(CHARGE_COL[lv], 0.25); ctx.fillRect(ex - er, ey - er, er * 2, er * 2); }
  ctx.restore();
};
treeHTML = function (kind) {
  let s = _treeHTMLI(kind);
  if (kind !== 'armor') s = s.replace(/onclick="HUB\.fsel='([a-z0-9]+)';showLobby\(\)" title="([^"]*)">\s*<i>[^<]*<\/i>/g, (m0, id, ti) => `onclick="HUB.fsel='${id}';showLobby()" title="${ti}"><canvas class="bico" data-w="${kind}" data-node="${id}" width="112" height="112"></canvas>`);
  else s = s.replace(/onclick="HUB\.fsel='([a-z0-9]+)';showLobby\(\)" title="([^"]*)">\s*<i>[^<]*<\/i>/g, (m0, id, ti) => `onclick="HUB.fsel='${id}';showLobby()" title="${ti}"><canvas class="bico chprev" data-an="${id}" data-head="1" width="112" height="112"></canvas>`);
  return s;
};
// vẽ nhân vật chibi (đứng nghỉ, vũ khí trên vai) vào một canvas bất kỳ
function chPaintPreview(c, anode, wk, wn, opt = {}) {
  const g = c.getContext('2d'), w = c.width, h = c.height; g.clearRect(0, 0, w, h); g.imageSmoothingEnabled = false;
  const fr = chFrame(anode, false, 'idle', 0, '');
  if (opt.head) {
    // ô nút cây: chỉ phần đầu + vai để thấy rõ mũ giáp
    const sc = Math.max(1, Math.floor(Math.min(w / 28, h / 28)));
    g.drawImage(fr.can, 10, 8, 28, 28, (w - 28 * sc) / 2, (h - 28 * sc) / 2 + sc, 28 * sc, 28 * sc); return;
  }
  const sc = Math.max(1, Math.floor(Math.min(w / 44, h / 40)));
  const sx = Math.round(w / 2), sy = Math.round(h - 4 * sc);
  g.fillStyle = 'rgba(0,0,0,0.35)'; for (let yy = -2; yy <= 2; yy++) { const hw = Math.round(8 * Math.sqrt(1 - (yy * yy) / 7)); g.fillRect(sx - hw * sc, sy + (yy - 0.5) * sc, hw * 2 * sc, sc); }
  const fake = { st: { weapon: wk, wnode: wn, anode, elem: null }, state: 'free', face: 0, charge: 0, _walk: 0, atk: null, firing: 0 };
  const Wp = chWeaponPose(fake, 'idle', 0, 0, fr.pose, false);
  for (const d of Wp) if (d.behind) chDrawWpn(sx, sy, sc, true, d, 0, 1, g);
  g.drawImage(fr.can, sx - CHB.AX * sc, sy - CHB.AY * sc, fr.can.width * sc, fr.can.height * sc);
  for (const d of Wp) if (!d.behind) chDrawWpn(sx, sy, sc, true, d, 0, 1, g);
}
const _paintHubCanvasesCh = paintHubCanvases;
paintHubCanvases = function () {
  _paintHubCanvasesCh();
  for (const c of UI.el.querySelectorAll('canvas[data-an]')) { try { chPaintPreview(c, c.dataset.an, SAVE.equip.weapon, SAVE.equip.wn[SAVE.equip.weapon] || 'g1', { head: !!c.dataset.head }); } catch (e) { console.error(e); } }
};
const _hubForgeCh = hubForge;
hubForge = function () {
  let s = _hubForgeCh();
  if (HUB.ftab === 'armor') { const id = HUB.fsel || SAVE.equip.an; const f = aNodeInfo(id); s = s.replace('<div class="fright">', `<div class="fright"><div class="wprev aprev" style="--hc:${f.he ? HE[f.he].col : '#c8b89a'}"><canvas class="chprev" data-an="${id}" width="352" height="320"></canvas></div>`); }
  return s;
};
(function () {
  const st = document.createElement('style');
  st.textContent = `canvas.bico,canvas.wcv,canvas.chprev{image-rendering:pixelated;image-rendering:crisp-edges}
.wprev.aprev{display:flex;justify-content:center;align-items:flex-end;padding:4px 0 0;border-radius:10px;background:radial-gradient(ellipse at 50% 88%,color-mix(in srgb,var(--hc) 34%,#2a1e14),#0e0906 70%);border:1px solid color-mix(in srgb,var(--hc) 45%,#3a2a1c)}
.wprev.aprev canvas{width:min(100%,220px);height:auto;aspect-ratio:auto;border:0;background:none;border-radius:0}`;
  document.head.appendChild(st);
})();

// mô tả "Ngoại hình" trong lò rèn theo thiết kế 2.5D mới
const CH_HE_MAT = { moc: 'gỗ hoá thạch, răng xương, hoa tím hồng', tho: 'bazan đen, vết nứt dung nham cam', bang: 'pha lê băng xanh, gai tuyết', hoa: 'vảy rồng đen, lưỡi răng cưa dung nham', thuy: 'nanh xương trắng, sống lưng lươn, tia điện' };
const CH_HE_HEAD = { moc: ['nhành lá + hoa', 'gạc cây nở hoa', 'vương miện gạc hoa'], tho: ['vòng đá ngọc cam', 'mũ bazan có sừng', 'mũ sừng khoan rực cam'], bang: ['trâm pha lê', 'vòng lông + gai băng', 'vương miện pha lê'], hoa: ['sừng rồng nhỏ', 'sừng rồng + mào lửa', 'vương miện lửa, sừng lớn'], thuy: ['vây tai', 'mào vây + cần mồi', 'mào vây, cần mồi phát sáng'] };
function chLookText(kind, id) {
  const { he, lv } = chNode(id);
  if (kind === 'armor') {
    if (!he) return lv ? 'Áo da thú, cầu vai da, kính săn trên trán' : 'Áo vải xanh, khăn buộc đầu đỏ bay theo gió';
    return ['Áo nhuộm hệ, giáp ngực + cầu vai, ' + CH_HE_HEAD[he][0], 'Thêm cầu vai hai lớp, ốp gối, áo choàng ngắn, ' + CH_HE_HEAD[he][1], 'Thêm ngọc ngực phát sáng, găng giáp, áo choàng dài viền hệ, ' + CH_HE_HEAD[he][2] + ', hạt hệ bay quanh người'][lv - 1];
  }
  if (!he) return lv ? 'Thép tôi sáng, chắn tay vàng, ngọc đỏ' : 'Sắt rèn thô, chuôi quấn da';
  return ['Chất liệu ' + CH_HE_MAT[he], 'Lưỡi lớn hơn, chắn tay chạm hệ, ngọc phát sáng', 'Hình dạng hoàn chỉnh, các phần phát sáng; đòn đánh tung hạt hệ'][lv - 1];
}
const _detailHTMLCh = detailHTML;
detailHTML = function (kind) {
  const s = _detailHTMLCh(kind), isA = kind === 'armor', id = HUB.fsel || (isA ? SAVE.equip.an : SAVE.equip.wn[kind]);
  return s.replace(/<div class="dl"><span>Ngoại hình<\/span><b>[^<]*<\/b><\/div>/, `<div class="dl"><span>Ngoại hình</span><b>${chLookText(kind, id)}</b></div>`);
};
