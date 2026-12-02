// =====================================================================
//  HOẠT ẢNH BOSS — lớp tư thế thuần hình ảnh (không đổi hurtbox/gameplay)
//  Mỗi đòn được đọc thành 3 nhịp rõ ràng:
//    GỒNG (anticipation)  → tư thế ngược hướng đòn, tăng dần theo báo đòn,
//                           cuối nhịp gồng có rung nhẹ + mắt sáng rực
//    RA ĐÒN (strike)      → bật nhanh bằng lò xo ít giảm chấn (có quá đà)
//    THU ĐÒN (recover)    → trở về chậm, đuôi/đầu còn lắc theo quán tính
//  Kênh tư thế: crouch, rear, lunge, twist, headF, headU, jaw, armL/armR,
//  wing, tail, roll, inflate, shake, eye. Mô hình đọc qua vPos() và b.anim.
// =====================================================================
const ANIM_CH = ['crouch', 'rear', 'lunge', 'twist', 'headF', 'headU', 'look', 'jaw', 'armL', 'armR', 'wing', 'tail', 'roll', 'inflate', 'shake', 'eye'];
const ARCH = {
  bite: 'bite', snap: 'bite', butt: 'butt', claw: 'claw', slap: 'claw', tail: 'tail', sweep: 'tail', spin: 'spin', stomp: 'slam', pound: 'slam', roots: 'slam',
  charge: 'dash', drill: 'dash', shoulder: 'dash', rampage: 'dash', zigzag: 'dash', swing: 'dash', pounce: 'pounce', dive: 'dash', stealth: 'dash', burrow: 'dash',
  breath: 'breath', spray: 'breath', spore: 'breath', ink: 'breath', beam: 'breath', lava: 'breath', steam: 'breath',
  rocks: 'throw', rock: 'throw', spears: 'throw', rain: 'throw', orbs: 'throw', stab: 'stab',
  howl: 'roar', storm: 'roar', orb: 'roar', rings: 'roar', vortex: 'roar', rage: 'roar', roll: 'roll',
};
function animInit(b) {
  const A = { x: {}, v: {}, phase: 'idle', k: 0, strikeT: 99, hits: 0, side: 1, seen: new Set(), lastX: b.x, lastY: b.y, spd: 0, hist: {}, arch: null };
  for (const c of ANIM_CH) { A.x[c] = 0; A.v[c] = 0; }
  return (b.anim = A);
}
// tư thế mục tiêu theo kiểu đòn + nhịp
function animTarget(b, A) {
  const T = {}; for (const c of ANIM_CH) T[c] = 0;
  const t = b.t, mov = b.mem.moving ? 1 : 0;
  // nền: thở, nhịp bước, nhìn theo người chơi
  T.inflate = Math.sin(t * 0.05) * 0.035;
  T.crouch = mov ? 0.04 + Math.abs(Math.sin((b.mem.walk || 0) * 2.2)) * 0.06 : 0;
  T.tail = Math.sin(t * 0.045) * 0.25;
  const la = angDiff(b.dir, angTo(b.x, b.y, P.x, P.y)); T.look = clamp(la, -1, 1) * 0.6;
  T.headU = Math.sin(t * 0.05 + 1) * 0.05;
  T.wing = b.air ? 0.4 : 0;
  const s = b.state;
  if (s === 'roar') { const k = 1 - b.stateT / 90; T.rear = 0.6; T.headU = 0.9; T.headF = -0.2; T.jaw = 1; T.wing = 1; T.armL = T.armR = 0.6; T.shake = k > 0.1 ? 1 : 0.2; T.eye = 1; T.inflate = 0.15; return T; }
  if (s === 'flinch' || s === 'stumble') { T.headF = -0.6; T.headU = 0.35; T.rear = 0.25; T.twist = 0.3 * A.side; T.shake = 0.6; T.jaw = 0.5; T.tail = 0.6 * A.side; return T; }
  if (isDown(b)) { T.roll = b.state === 'topple' ? 1.15 : 0.6; T.crouch = 0.6; T.headU = -0.5; T.jaw = 0.4; T.shake = 0.15; T.wing = -0.3; T.tail = Math.sin(t * 0.2) * 0.6; T.armL = 0.3 + Math.sin(t * 0.25) * 0.3; T.armR = 0.3 + Math.cos(t * 0.22) * 0.3; return T; }
  if (b.dead) { T.roll = 1.4; T.crouch = 1; T.headU = -0.8; T.jaw = 0.6; T.wing = -0.4; return T; }
  if (b.exhaustT > 0 && s !== 'attack') { T.headU = -0.45 + Math.sin(t * 0.08) * 0.08; T.crouch = 0.3; T.inflate = Math.sin(t * 0.09) * 0.09; T.jaw = 0.45; T.wing = -0.2; }
  // bay: cất cánh (khuỵu gồng), lượn (thân ngửa nhẹ, đuôi lái), thả đòn (cúi đầu há miệng), đáp (ngửa thân, chân duỗi)
  if (b.mem.fly) { const f = b.mem.fly; T.wing = 1; T.crouch = f === 'take' && !b.air ? 0.55 : 0; T.rear = f === 'land' ? 0.45 : f === 'take' && b.air ? 0.35 : 0.12; T.headU = f === 'cast' ? -0.75 : f === 'land' ? 0.35 : 0.15 + Math.sin(t * 0.17) * 0.1; T.headF = f === 'cast' ? 0.55 : 0; T.jaw = f === 'cast' ? 1 : f === 'take' ? 0.5 : 0.15; T.tail = Math.sin(t * 0.12) * 0.55; T.eye = f === 'cast' ? 1 : 0.5; T.inflate = f === 'cast' ? 0.08 : T.inflate; return T; }
  if (s !== 'attack' || !b.cur) return T;
  const arch = A.arch = ARCH[b.cur.id] || 'bite';
  const k = A.k, sd = A.side, st = A.phase;
  const W_ = st === 'wind', S_ = st === 'strike', D_ = st === 'dash';
  if (W_) { T.eye = 0.4 + k * 0.6; if (k > 0.72) T.shake = 0.35 * (b.cur.tier >= 2 ? 1 : 0.6); }
  if (S_) T.eye = 0.8;
  switch (arch) {
    case 'bite':
      if (W_) { T.headF = -0.75 * k; T.headU = 0.55 * k; T.crouch = 0.25 * k; T.lunge = -0.35 * k; T.jaw = k > 0.5 ? (k - 0.5) * 2 : 0; T.twist = 0.1 * sd * k; }
      else if (S_) { T.headF = 1.05; T.headU = -0.35; T.lunge = 0.85; T.jaw = A.strikeT < 4 ? 1 : 0; T.crouch = 0.1; T.tail = -0.5 * sd; }
      else { T.headF = 0.2; T.headU = 0.05; }
      break;
    case 'butt':
      if (W_) { T.headF = -0.65 * k; T.headU = -0.35 * k; T.crouch = 0.4 * k; T.lunge = -0.45 * k; T.twist = -0.35 * sd * k; }
      else if (S_) { T.headF = 0.9; T.headU = 0.25; T.lunge = 1.0; T.twist = 0.45 * sd; T.crouch = 0.05; }
      break;
    case 'claw':
      if (W_) { T[sd > 0 ? 'armR' : 'armL'] = 1.1 * k; T.twist = -0.4 * sd * k; T.rear = 0.25 * k; T.lunge = -0.25 * k; T.headU = 0.2 * k; T.jaw = 0.3 * k; }
      else if (S_) { T[sd > 0 ? 'armR' : 'armL'] = -0.7; T.twist = 0.5 * sd; T.lunge = 0.7; T.rear = -0.1; T.jaw = 0.6; }
      break;
    case 'tail':
      if (W_) { T.twist = 0.65 * sd * k; T.tail = -1.1 * sd * k; T.crouch = 0.25 * k; T.headU = 0.15 * k; }
      else if (S_) { T.twist = -0.55 * sd; T.tail = 1.6 * sd; T.crouch = 0.15; T.headF = -0.2; }
      else T.tail = 0.3 * sd;
      break;
    case 'spin': T.crouch = 0.3; T.tail = 1.1; T.wing = 0.5; T.headU = -0.1; T.headF = -0.2; if (W_) { T.twist = 0.5 * k; T.crouch = 0.45 * k; } break;
    case 'slam':
      if (W_) { T.rear = 0.95 * k; T.armL = T.armR = 1.1 * k; T.wing = 0.7 * k; T.headU = 0.45 * k; T.jaw = 0.5 * k; T.inflate = 0.12 * k; }
      else if (S_) { T.rear = -0.4; T.armL = T.armR = -0.55; T.crouch = 0.55; T.headU = -0.3; T.shake = A.strikeT < 8 ? 0.8 : 0; T.wing = -0.2; T.inflate = -0.08; }
      break;
    case 'dash': case 'pounce':
      if (W_) { T.crouch = (arch === 'pounce' ? 0.75 : 0.55) * k; T.headU = -0.4 * k; T.headF = 0.15 * k; T.lunge = -0.5 * k; T.wing = -0.3 * k; T.rear = -0.15 * k; T.tail = 0.5 * Math.sin(t * 0.4) * k; }
      if (D_) { T.crouch = 0.12; T.headF = 0.55; T.headU = -0.25; T.lunge = 0.55; T.wing = b.air ? 0.8 : 0.55; T.rear = -0.15; T.jaw = 0.7; T.tail = Math.sin(t * 0.35) * 0.4; }
      else if (S_) { T.lunge = 0.7; T.headF = 0.5; T.jaw = 0.8; }
      else if (!W_) { T.rear = 0.25; T.crouch = 0.15; }
      break;
    case 'breath':
      if (W_) { T.headU = 0.75 * k; T.headF = -0.55 * k; T.rear = 0.4 * k; T.inflate = 0.28 * k; T.jaw = 0.45 * k; T.wing = 0.3 * k; }
      else if (S_ || (A.activeHit && !W_)) { T.headF = 0.6; T.headU = -0.2; T.jaw = 1; T.inflate = -0.12; T.shake = 0.25; T.rear = 0.1; T.lunge = 0.2; }
      break;
    case 'throw':
      if (W_) { T.rear = 0.55 * k; T.armL = T.armR = 1.0 * k; T.wing = 0.9 * k; T.headU = 0.35 * k; T.twist = -0.3 * sd * k; T.inflate = 0.1 * k; }
      else if (S_) { T.rear = -0.25; T.armL = T.armR = 0.1; T.lunge = 0.45; T.twist = 0.3 * sd; T.wing = 0.5; T.jaw = 0.7; }
      break;
    case 'stab':
      if (W_) { T.crouch = 0.35 * k; T.tail = 0.3 * Math.sin(t * 0.5) * k; T.rear = -0.35 * k; T.lunge = -0.3 * k; T.headU = 0.2 * k; }
      else if (S_) { T.lunge = 0.9; T.rear = 0.25; T.crouch = 0.1; }
      break;
    case 'roar': T.rear = 0.5 * Math.max(k, 0.5); T.headU = 0.8; T.jaw = 1; T.wing = 0.9; T.armL = T.armR = 0.5; T.shake = 0.5; T.eye = 1; T.inflate = 0.12; break;
    case 'roll': T.crouch = 0.6; T.headF = -0.8; T.headU = -0.4; break;
  }
  return T;
}
function animTick(b) {
  if (!b) return;
  const A = b.anim || animInit(b);
  // ---- nhận nhịp đòn ----
  let k = -1;
  for (const d of W.decals) if (d.owner === b && d.t < d.dur) k = Math.max(k, d.t / Math.max(1, d.dur));
  if (b.t1) k = Math.max(k, clamp(-b.lean / 0.8, 0, 1));
  let fresh = false, active = false;
  for (const h of W.hitboxes) if (h.owner === b) { active = true; if (!A.seen.has(h)) { A.seen.add(h); fresh = true; } }
  if (A.seen.size > 64) A.seen = new Set(W.hitboxes.filter((h) => h.owner === b));
  if (fresh) { A.strikeT = 0; A.hits++; }
  else A.strikeT++;
  A.activeHit = active;
  const sp = dist(A.lastX, A.lastY, b.x, b.y); A.lastX = b.x; A.lastY = b.y; A.spd = A.spd * 0.7 + sp * 0.3;
  const prev = A.phase;
  if (b.state !== 'attack') A.phase = 'idle';
  else if (A.strikeT < 10) A.phase = 'strike';
  else if (k >= 0) A.phase = 'wind';
  else if (A.spd > 0.085) A.phase = 'dash';
  else if (A.strikeT < 14) A.phase = 'strike';
  else A.phase = 'recover';
  if (prev === 'strike' && A.phase !== 'strike') A.side = -A.side;
  if (b.state === 'attack' && b.cur !== A.curMove) { A.curMove = b.cur; A.side = Math.random() < 0.5 ? 1 : -1; }
  A.k = Math.max(0, k);
  const T = animTarget(b, A);
  // ---- lò xo: gồng chậm, ra đòn bật nhanh có quá đà, thu đòn êm ----
  const kk = A.phase === 'strike' ? 0.3 : A.phase === 'dash' ? 0.18 : A.phase === 'wind' ? 0.1 : 0.07;
  const cc = A.phase === 'strike' ? 0.38 : 0.42;
  for (const c of ANIM_CH) {
    let stiff = kk, damp = cc;
    if (c === 'shake' || c === 'eye' || c === 'jaw') { stiff = 0.35; damp = 0.6; }
    if (c === 'tail') { stiff *= 0.7; damp = 0.25; }
    A.v[c] += (T[c] - A.x[c]) * stiff - A.v[c] * damp;
    A.x[c] += A.v[c];
  }
  // ---- lưu vệt chuyển động của các bộ phận ra đòn ----
  for (const p of b.parts) {
    if (!(p.head || /^(arm|claw|tail|club|blade|jaw|lure|tent)/.test(p.id) || p.id === 'head' || p.id === 'face')) continue;
    if (!partActive(b, p)) continue;
    const q = vPos(b, p); const h = A.hist[p.id] || (A.hist[p.id] = []);
    h.unshift([q.x, q.y, q.z]); if (h.length > 7) h.length = 7;
  }
}
// vị trí hiển thị = vị trí hurtbox + độ lệch tư thế (khung cục bộ của boss)
function vPos(b, p) {
  const q = partPos(b, p); const A = b.anim; if (!A) return q;
  const X = A.x, out = { x: q.x, y: q.y, z: q.z };
  const sh = X.shake ? Math.sin(b.t * 2.3 + (p.off ? p.off[0] : p.seg || 0)) * X.shake * 0.12 : 0;
  if (b.def.chain) {
    const i = p.seg || 0, w = Math.max(0, 1 - i / 4), c = Math.cos(b.dir), s = Math.sin(b.dir);
    const fF = X.headF * w * 0.9 + X.lunge * w * 0.5, z = (X.rear * 1.5 + X.headU * (i === 0 ? 0.8 : 0.4) + Math.max(0, X.crouch) * -0.2) * w;
    out.x += c * fF - s * (sh + X.look * w * 0.6); out.y += s * fF + c * (sh + X.look * w * 0.6); out.z = Math.max(0.15, out.z + z);
    if (X.roll) out.z = Math.max(0.15, out.z - Math.abs(X.roll) * 0.25);
    return out;
  }
  const a = b.dir + (b.spin || 0), c = Math.cos(a), s = Math.sin(a);
  let f = p.off[0], sd = p.off[1]; const f0 = f, sd0 = sd;
  const R = b.def.bodyR || 2, fr = clamp(f / R, -1.6, 1.6), Ms = clamp(R / 2, 0.85, 1.4);
  const id = p.id, isLeg = /^leg/.test(id), isHead = p.head || /^(head|face|crest|jaw|lure)$/.test(id), isNeck = id === 'neck', isTail = p.tail || /^(tail|club|blade)/.test(id);
  const isArm = /^(arm|claw)/.test(id), isWing = /^wing/.test(id);
  let dz = 0;
  // vặn thân (đầu theo một hướng, đuôi quất ngược)
  const tw = X.twist * (fr > 0 ? fr * 0.55 : fr * 0.75) * (isLeg ? 0.25 : 1);
  if (tw) { const nf = f * Math.cos(tw) - sd * Math.sin(tw), ns = f * Math.sin(tw) + sd * Math.cos(tw); f = nf; sd = ns; }
  // trườn tới/lùi
  if (!isLeg) f += X.lunge * (0.55 + 0.45 * Math.max(0, fr)) * 1.2 * Ms;
  // chồm (rear): đầu nâng, đuôi hạ; khuỵu (crouch): thân hạ, chân giữ trên đất
  if (!isLeg) { dz += X.rear * f0 * 0.42; dz -= X.crouch * Math.min(1.2, p.h) * 0.5; }
  if (isHead || isNeck) { const m = (isNeck ? 0.5 : 1) * Ms; f += X.headF * m * 1.3; dz += X.headU * m * 1.4; sd += X.look * m; }
  if (isArm) { const r = id.endsWith('L') ? X.armL : X.armR, sg = id.endsWith('L') ? -1 : 1; if (r > 0) { dz += r * 1.9 * Ms; f -= r * 0.55 * Ms; sd += sg * r * 0.4; } else { f += -r * 1.7 * Ms; dz += r * 0.5; sd -= sg * r * 0.3; } }
  if (isWing) { dz += X.wing * 1.3; sd += Math.sign(sd0 || 1) * X.wing * 0.7; f -= X.wing * 0.3; }
  if (isTail) { const w = Math.min(1.8, Math.abs(f0) / R); sd += X.tail * w * 1.8 * Ms; dz += X.rear * -0.2 * w; }
  if (isLeg && f0 > 0 && X.rear > 0) { dz += X.rear * 1.4 * Ms; f += X.rear * 0.3; }
  sd += sh;
  // lăn ngã: xoay quanh trục dọc thân
  let zr = q.z - b.z + dz;
  if (X.roll) { const ro = X.roll, ns = sd * Math.cos(ro) - zr * Math.sin(ro), nz = sd * Math.sin(ro) + zr * Math.cos(ro); sd = ns; zr = Math.max(isLeg ? 0.1 : 0.2, nz + Math.abs(Math.sin(ro)) * 0.8); }
  // chuyển về toạ độ thế giới (lấy chênh so với vị trí gốc để giữ dao động đuôi/lean có sẵn)
  const df = f - f0, ds = sd - sd0;
  out.x += c * df - s * ds; out.y += s * df + c * ds; out.z = Math.max(0.05, b.z + zr);
  return out;
}
// vệt chuyển động (smear) cho bộ phận vung nhanh — đọc rõ hướng đòn
function drawBossSmears(b) {
  const A = b.anim; if (!A || A.phase !== 'strike' && A.phase !== 'dash') return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const ids = Object.keys(A.hist), arch = A.arch, sdR = A.side > 0;
  const pickIds = (re) => ids.filter((i) => re.test(i));
  let use;
  if (arch === 'claw') use = pickIds(sdR ? /^(armR|clawR)$/ : /^(armL|clawL)$/);
  else if (arch === 'slam' || arch === 'throw') use = pickIds(/^(arm|claw)/);
  else if (arch === 'tail' || arch === 'spin' || arch === 'stab') { const t = pickIds(/^(club|blade)$/); use = t.length ? t : pickIds(/^tail/).slice(-1); }
  else use = pickIds(/^(head|face)$/).slice(0, 1);
  if (!use.length) use = pickIds(/^(head|face)$/).slice(0, 1);
  for (const id of use) {
    const h = A.hist[id]; if (h.length < 3) continue;
    const v = dist(h[0][0], h[0][1], h[2][0], h[2][1]) + Math.abs(h[0][2] - h[2][2]); if (v < 0.35) continue;
    const p = part(b, id); const r = (p ? p.r : 1) * cam.S;
    for (let i = 0; i < h.length - 1; i++) {
      const [x0, y0] = W2S(h[i][0], h[i][1], h[i][2]), [x1, y1] = W2S(h[i + 1][0], h[i + 1][1], h[i + 1][2]);
      const a = (1 - i / (h.length - 1)) * Math.min(1, v / 1.2);
      ctx.strokeStyle = `rgba(255,248,230,${0.22 * a})`; ctx.lineWidth = r * 0.7 * a; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${0.55 * a})`; ctx.lineWidth = Math.max(1.5, r * 0.16 * a); ctx.stroke();
    }
  }
  ctx.restore();
}
const _updateBossA = updateBoss;
updateBoss = function (b) { _updateBossA(b); try { animTick(b); } catch (e) { console.error(e); } };
