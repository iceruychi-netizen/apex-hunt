// =====================================================================
//  5 ĐẠI BOSS (GDD mục 7–11). Mỗi đòn là một generator chạy theo frame.
// =====================================================================
const pp = (b, id) => partPos(b, part(b, id));
function rawHit(b, shape, pct, life, o = {}) { const h = Object.assign({ shape, pct, life, owner: b, enraged: b ? b.enraged : false, fx: b ? b.x : 0, fy: b ? b.y : 0, tier: 2, knock: pct >= 15 ? 2.2 : 1.0 }, o); W.hitboxes.push(h); return h; }
function later(owner, f, fn) { W.timers.push({ owner, f, fn }); }
// ---- chiêu bay chung cho rồng có cánh: cất cánh → lượn trên đầu người chơi thả đòn → bổ xuống ----
function* skyRain(b, c) {
  const wings = (part(b, 'wingL').broken ? 1 : 0) + (part(b, 'wingR').broken ? 1 : 0);
  const H = wings ? 3.2 : 5.2;
  b.mem.fly = 'take'; b.dir = angTo(b.x, b.y, P.x, P.y);
  yield* tele(b, circ(b.x, b.y, 5), 28, 2);
  // cú đập cánh cất mình: gió hất văng quanh chân
  rawHit(b, circ(b.x, b.y, 5), 6, 4, { knock: 2.8, tier: 1 }); ringFx(b.x, b.y, 6, c.dust, 22, 4); burst(b.x, b.y, c.dust, 26, 9, 0.3, 30); shake(6);
  for (let i = 0; i < 42; i++) { const k = (i + 1) / 42; b.z = H * (1 - Math.pow(1 - k, 2)); b.air = true; if (i === 14) b.mem.fly = 'hover'; yield; }
  b.mem.fly = 'hover';
  const volleys = c.volleys + (b.phase >= 3 ? 1 : 0);
  for (let v = 0; v < volleys; v++) {
    for (let i = 0; i < 26; i++) { const tx = P.x - Math.cos(b.dir) * 5, ty = P.y - Math.sin(b.dir) * 5; b.x = lerp(b.x, clamp(tx, -W.aw / 2 + 3, W.aw / 2 - 3), 0.05); b.y = lerp(b.y, clamp(ty, -W.ah / 2 + 3, W.ah / 2 - 3), 0.05); b.dir = angTo(b.x, b.y, P.x, P.y); b.z = H + Math.sin(b.t * 0.17) * 0.35; yield; }
    b.mem.fly = 'cast';
    const f = teleF(b, 42, 2);
    const pts = [{ x: P.x, y: P.y }]; for (let i = 0; i < c.per - 1; i++) pts.push(rndNear(P.x, P.y, c.spread));
    pts.forEach((q, i) => {
      decal(b, circ(q.x, q.y, c.r), f, 2);
      later(b, f - 24, () => W.fx.push({ k: 'drop', x: q.x, y: q.y, z0: b.z + 2, t: 0, life: 24, col: c.col, r: c.dropR || 0.4 }));
      later(b, f, () => { rawHit(b, circ(q.x, q.y, c.r), c.pct, 5, { status: c.status, frost: c.frost, knock: 1.2 }); burst(q.x, q.y, c.col, 12, 6, 0.4, 26); ringFx(q.x, q.y, c.r, c.col, 18, 3); if (c.onLand) c.onLand(b, q); });
    });
    for (let i = 0; i < f; i++) { b.z = H + Math.sin(b.t * 0.17) * 0.35; if (i % 3 === 0) { const h0 = pp(b, c.mouth); W.fx.push({ k: 'p', x: h0.x, y: h0.y, z: h0.z, vx: rand(-2, 2), vy: rand(-2, 2), vz: -1, col: c.col, t: 0, life: 22, r: 0.25 }); } yield; }
    b.mem.fly = 'hover';
    yield* wait(c.gap || 12);
  }
  // bổ xuống cạnh người chơi
  b.mem.fly = 'land';
  const L = rndNear(P.x, P.y, 3), fl = teleF(b, 46, 2);
  decal(b, circ(L.x, L.y, 6), fl, 2);
  const sx = b.x, sy = b.y, sz = b.z;
  for (let i = 0; i < fl; i++) { const k = (i + 1) / fl; b.x = lerp(sx, L.x, k); b.y = lerp(sy, L.y, k); b.z = sz * (1 - k * k); b.dir = angTo(b.x, b.y, P.x, P.y); yield; }
  b.z = 0; b.air = false; b.airWingDmg = 0;
  rawHit(b, circ(L.x, L.y, 6), c.landPct || 20, 6, { knock: 3 });
  shake(14); ringFx(L.x, L.y, 7, c.col, 26, 6); burst(L.x, L.y, c.dust, 32, 10, 0.4, 36);
  b.mem.fly = null;
  yield* rec(b, 60);
}
const canFly = (b) => !(part(b, 'wingL').broken && part(b, 'wingR').broken);
const HZ = (c, b, s) => [c, b, s];
const EL = (f, i, t, w) => [f, i, t, w];
function arenaSolids() { return W.obstacles.filter((o) => !o.dead && o.solid); }

// ---------------------------------------------------------------------
// 1. THẢO MỘC LONG — SYLVAROTH
// ---------------------------------------------------------------------
BOSSDEF.sylvaroth = {
  name: 'Thảo Mộc Long', en: 'Sylvaroth', map: 0, apex: true, hp: 6800, col: '#4f7d3a', blood: '#b6ff7a', enrageCol: '#ff5ad6',
  speed: 3.4, turn: 0.045, pref: 5.5, bodyR: 2.4, poisonRes: 0.5, startDir: -Math.PI / 2,
  parts: [
    { id: 'head', name: 'Sừng hoa', off: [6.4, 0], r: 1.25, h: 3.6, lean: 1.2, head: true, brk: 0.15, mat: 'Sừng Hoa Lân Tinh', hz: HZ(1.5, 1.5, 1.2), el: EL(1.3, 0.6, 0.8, 0.2), col: '#6a9a48', glow: '#ff7ae0', alwaysGlow: true },
    { id: 'neck', name: 'Cổ', off: [4.3, 0], r: 1.0, h: 3.0, lean: 0.6, hz: HZ(0.9, 0.9, 0.8), el: EL(1, 0.6, 0.6, 0.2) },
    { id: 'body', name: 'Thân', off: [1.4, 0], r: 2.3, h: 2.4, solid: true, hz: HZ(0.9, 0.9, 0.8), el: EL(1, 0.6, 0.6, 0.2) },
    { id: 'flower', name: 'Đài hoa lưng', off: [0.9, 0], r: 1.0, h: 4.6, hz: HZ(1.0, 1.0, 1.4), el: EL(1.2, 0.6, 0.8, 0.2), col: '#d86fb5', glow: '#7affe0', alwaysGlow: true, noShadow: true },
    { id: 'wingL', name: 'Màng cánh trái', off: [1.4, -3.6], r: 1.6, h: 3.4, vis: 'wing', wing: true, brk: 0.12, mat: 'Màng Lá Cổ Thụ', hz: HZ(1.2, 0.8, 1.3), el: EL(1.5, 0.6, 0.8, 0.2), col: '#6b9b45' },
    { id: 'wingR', name: 'Màng cánh phải', off: [1.4, 3.6], r: 1.6, h: 3.4, vis: 'wing', wing: true, brk: 0.12, mat: 'Màng Lá Cổ Thụ', hz: HZ(1.2, 0.8, 1.3), el: EL(1.5, 0.6, 0.8, 0.2), col: '#6b9b45' },
    { id: 'legL', name: 'Chân trái', off: [0.2, -1.8], r: 0.8, h: 0.7, leg: true, hz: HZ(0.9, 0.9, 0.8), el: EL(1, 0.6, 0.6, 0.2), col: '#3f6530' },
    { id: 'legR', name: 'Chân phải', off: [0.2, 1.8], r: 0.8, h: 0.7, leg: true, hz: HZ(0.9, 0.9, 0.8), el: EL(1, 0.6, 0.6, 0.2), col: '#3f6530' },
    { id: 'tail1', name: 'Đuôi', off: [-2.6, 0], r: 1.1, h: 2.2, tail: true, hz: HZ(0.9, 0.9, 0.8), el: EL(1, 0.6, 0.6, 0.2) },
    { id: 'tail2', name: 'Đuôi', off: [-4.7, 0], r: 0.9, h: 1.6, tail: true, hz: HZ(0.9, 0.9, 0.8), el: EL(1, 0.6, 0.6, 0.2) },
    { id: 'club', name: 'Chùy đuôi', off: [-6.9, 0], r: 1.2, h: 1.3, tail: true, brk: 0.18, sever: true, mat: 'Chùy Gai Hóa Thạch', hz: HZ(0.8, 0.6, 0.6), el: EL(1.0, 0.5, 0.6, 0.2), col: '#7a6a4a' },
  ],
  setup() {
    for (const [x, y] of [[-12, -7], [12, 6]]) {
      addObstacle({ x, y, r: 1.0, kind: 'tree', hp: 200, col: '#5a3d22', solid: true, blocksProj: true, onBreak: (o) => treeFall(o) });
    }
    for (const [x, y] of [[-6, 9], [7, -9], [-15, 3], [15, -3]]) {
      addObstacle({ x, y, r: 0.6, kind: 'bush', hp: 20, col: '#c06bd0', solid: false, blocksProj: false, onBreak: (o) => sporeBush(o) });
    }
  },
  drawExtra(b, sx) {
    const h = pp(b, 'head');
    if (!part(b, 'head').broken) { const [x, y] = W2S(h.x, h.y, h.z + 1.1); ctx.fillStyle = '#ff9be8'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 10, y + 8); ctx.lineTo(x + i * 14, y - 14); ctx.lineTo(x + i * 6, y + 6); ctx.fill(); } }
    if (!part(b, 'club').gone) { const c = pp(b, 'club'); const [x, y] = W2S(c.x, c.y, c.z); ctx.strokeStyle = '#d9c9a0'; ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6 + b.t * 0.02; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 1.7 * cam.S, y + Math.sin(a) * 1.5 * cam.S * K); ctx.stroke(); } }
  },
  moves: [
    { id: 'bite', name: 'Cắn mổ', tier: 1, range: [0, 8.5], arc: 'front', w: 30,
      fn: function* (b) { yield* windT1(b, 24); const n = pp(b, 'neck'); yield* strike(b, cone(n.x, n.y, b.dir, 60 * DEG, 5), 12, 10, { tier: 1 }); yield* rec(b, 30); } },
    { id: 'charge', name: 'Lao húc đập cánh', tier: 2, range: [10, 60], w: 28,
      fn: function* (b) { b.dir = angTo(b.x, b.y, P.x, P.y); const a = b.dir; yield* tele(b, rect(b.x, b.y, a, 19, 4), 34, 2); yield* charge(b, a, 16, 24, 20, 2.6, { front: 2 }); yield* rec(b, 40); } },
    { id: 'spin', name: 'Quét đuôi chùy gai 360°', tier: 2, range: [0, 9.5], w: 22, wf: (b, d, ang) => (ang > 110 * DEG ? 2.2 : 1),
      fn: function* (b) {
        const sev = part(b, 'club').gone, R = sev ? 6 : 9;
        yield* tele(b, circ(b.x, b.y, R), 36, 2);
        hit(b, circ(b.x, b.y, R), 24, 16, { knock: 3 });
        for (let i = 1; i <= 16; i++) { b.spin = (TAU * i) / 16; yield; }
        b.spin = 0;
        if (!sev) for (let k = 0; k < 8; k++) { const a = rand(0, TAU), dd = rand(9.5, 14); const x = b.x + Math.cos(a) * dd, y = b.y + Math.sin(a) * dd; decal(b, circ(x, y, 0.8), 30, 2); later(b, 30, () => { rawHit(b, circ(x, y, 0.8), 10, 4); burst(x, y, '#d9c9a0', 5, 3, 0.3, 16); }); }
        yield* rec(b, 50);
      } },
    { id: 'spore', name: 'Phun sương bào tử', tier: 2, range: [0, 12], arc: 'front', w: 22,
      fn: function* (b) {
        const ang = (part(b, 'head').broken ? 40 : 60) * DEG; const h = pp(b, 'head');
        const s = cone(h.x, h.y, b.dir, ang, 10);
        yield* tele(b, s, 40, 2);
        let n = 0;
        hit(b, s, 6, 60, { tick: 10, max: 6, status: 'poison', knock: 0, onHit: () => { n++; if (n === 2) addStatus('reverse', 180); } });
        for (let i = 0; i < 60; i++) { if (i % 3 === 0) { const a = b.dir + rand(-ang / 2, ang / 2), dd = rand(1, 10); W.fx.push({ k: 'p', x: h.x + Math.cos(a) * dd, y: h.y + Math.sin(a) * dd, z: 0.5, vx: 0, vy: 0, vz: 1, col: '#c98bff', t: 0, life: 30, r: 0.25 }); } yield; }
        W.zones.push({ shape: s, life: 240, status: 'poison', col: '#b86bff', alpha: 0.16, owner: b });
        yield* rec(b, 45);
      } },
    { id: 'roots', name: 'Rễ cây trồi', tier: 2, phase: 2, range: [0, 60], w: 18, cd: 360,
      fn: function* (b) {
        const f = teleF(b, 36, 2);
        for (let k = 0; k < 3; k++) {
          const x = P.x, y = P.y; decal(b, circ(x, y, 2.5), f, 2);
          later(b, f, () => { rawHit(b, circ(x, y, 2.5), 16, 12); burst(x, y, '#7a5a32', 10, 5, 0.2, 24); addObstacle({ x, y, r: 0.7, kind: 'root', life: 360, col: '#6a4a2a', solid: true, blocksProj: true }); });
          yield* wait(30);
        }
        yield* wait(f - 30 + 12); yield* rec(b, 60);
      } },
    { id: 'sky', name: 'Cất cánh — mưa hạt gai độc', tier: 2, range: [0, 60], w: 24, cd: 540, when: canFly,
      fn: function* (b) { yield* skyRain(b, { mouth: 'head', volleys: 3, per: 4, spread: 6, r: 1.8, pct: 14, status: 'poison', col: '#c98bff', dust: '#7fd04a', onLand: (b2, q) => { if (Math.random() < 0.5) W.zones.push({ shape: circ(q.x, q.y, 1.8), life: 240, status: 'poison', col: '#b86bff', alpha: 0.16, owner: b2 }); } }); } },
    { id: 'dive', name: 'Bổ nhào từ tán cây', tier: 3, sig: true, armor: true, range: [0, 99], w: 0,
      fn: function* (b) {
        const wings = (part(b, 'wingL').broken ? 1 : 0) + (part(b, 'wingR').broken ? 1 : 0);
        const times = b.phase >= 3 ? 2 : 1;
        for (let k = 0; k < times; k++) {
          for (let i = 0; i < 40; i++) { b.z += wings >= 2 ? 0.06 : 0.3; b.air = true; yield; }
          b.mem.shadow = { x: b.x, y: b.y }; b.offscreen = wings < 2;
          const follow = wings >= 2 ? 40 : wings === 1 ? 90 : 120;
          for (let i = 0; i < follow; i++) { const s = b.mem.shadow, a = angTo(s.x, s.y, P.x, P.y), dd = dist(s.x, s.y, P.x, P.y), st = Math.min(dd, 4 / 60); s.x += Math.cos(a) * st; s.y += Math.sin(a) * st; if (!b.offscreen) { b.x = s.x; b.y = s.y; } yield; }
          const s = { ...b.mem.shadow };
          yield* tele(b, multi(circ(s.x, s.y, 8), ring(s.x, s.y, 8, 12)), k === 0 ? 60 : 54, 3);
          b.offscreen = false; b.x = s.x; b.y = s.y; b.z = 0; b.air = false; b.mem.shadow = null;
          rawHit(b, circ(s.x, s.y, 8), 60, 6, { tier: 3, knock: 4 });
          rawHit(b, ring(s.x, s.y, 8, 12), 20, 6, { tier: 3, knock: 2.5 });
          shake(18); ringFx(s.x, s.y, 12, '#9cff6a', 30, 6); burst(s.x, s.y, '#7fd04a', 40, 12, 0.5, 40);
          yield* wait(8);
        }
        yield* rec(b, 150);
      } },
  ],
};
function treeFall(o) {
  const a = angTo(P.x, P.y, o.x, o.y);
  const s = rect(o.x, o.y, a, 10, 2.2);
  W.decals.push({ shape: s, t: 0, dur: 40, tier: 2, owner: null });
  floatText(o.x, o.y, 'Cây sắp đổ!', '#ffd34a', 15, 3);
  later(null, 40, () => {
    burst(o.x + Math.cos(a) * 5, o.y + Math.sin(a) * 5, '#6a4a2a', 24, 6, 0.5, 30); shake(8);
    W.fx.push({ k: 'log', x: o.x, y: o.y, a, t: 0, life: 600 });
    const b = W.boss;
    if (b && !b.dead && !b.offscreen && b.parts.some((p) => partActive(b, p) && shapeHit(s, partPos(b, p).x, partPos(b, p).y, p.r))) { floatText(b.x, b.y, 'Cây đổ trúng!', '#ffd34a', 20, 4); topple(b, true); }
  });
}
function sporeBush(o) {
  if (P.st.elem === 'fire' || P.st.elem === 'hoa') {
    ringFx(o.x, o.y, 3, '#ff8a2e', 20, 5); burst(o.x, o.y, '#ff8a2e', 20, 6, 0.4, 24);
    const b = W.boss; if (b && !b.dead && dist(b.x, b.y, o.x, o.y) < 3 + b.def.bodyR) interrupt(b, 'flinch', 45);
  } else {
    W.zones.push({ shape: circ(o.x, o.y, 2.5), life: 240, status: 'poison', col: '#b86bff', alpha: 0.22 });
    burst(o.x, o.y, '#c98bff', 16, 4, 0.5, 30);
  }
}

// ---------------------------------------------------------------------
// 2. HUYỀN THIẾT GIÁC LONG — KARKADONN
// ---------------------------------------------------------------------
function rayLen(x, y, a, max) {
  for (let d = 0; d <= max; d += 0.5) {
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    if (Math.abs(px) > W.aw / 2 - 0.5 || Math.abs(py) > W.ah / 2 - 0.5) return d;
    for (const o of W.obstacles) if (!o.dead && o.kind === 'pillar' && dist(px, py, o.x, o.y) < o.r) return d;
  }
  return max;
}
BOSSDEF.karkadonn = {
  name: 'Huyền Thiết Giác Long', en: 'Karkadonn', map: 1, apex: true, hp: 9000, col: '#3a3634', blood: '#e0b070', enrageCol: '#ffb347',
  speed: 3.2, turn: 0.035, pref: 6, bodyR: 2.6, startDir: -Math.PI / 2,
  parts: [
    { id: 'horn', name: 'Sừng mũi khoan', off: [6.0, 0], r: 0.9, h: 2.0, lean: 1, brk: 0.18, mat: 'Sừng Khoan Huyền Thiết', hz: HZ(0.6, 1.2, 0.5), el: EL(0.2, 0.8, 0.6, 1.3), col: '#8c8a86' },
    { id: 'head', name: 'Đầu', off: [4.6, 0], r: 1.3, h: 1.7, lean: 0.6, head: true, hz: HZ(1.4, 1.5, 1.2), el: EL(0.3, 1.0, 0.8, 1.5), col: '#4a4440' },
    { id: 'body', name: 'Lưng giáp đá', off: [0.6, 0], r: 2.7, h: 2.2, hz: HZ(0.3, 0.5, 0.3), el: EL(0, 0.4, 0.3, 0.6) },
    { id: 'belly', name: 'Bụng', off: [0.6, 0], r: 0.9, h: 0.6, hz: HZ(1.3, 1.0, 1.3), el: EL(0.3, 1.0, 0.8, 1.2), col: '#6b5a48', noShadow: true },
    { id: 'legFL', name: 'Giáp chân trước trái', off: [2.6, -2.0], r: 0.9, h: 0.8, leg: true, brk: 0.14, mat: 'Giáp Đá Đen Nứt', hz: HZ(0.4, 0.9, 0.3), hzBroken: HZ(1.4, 1.4, 1.2), el: EL(0.1, 0.6, 0.5, 1.0), col: '#262321', brokenCol: '#8a5a48' },
    { id: 'legFR', name: 'Giáp chân trước phải', off: [2.6, 2.0], r: 0.9, h: 0.8, leg: true, brk: 0.14, mat: 'Giáp Đá Đen Nứt', hz: HZ(0.4, 0.9, 0.3), hzBroken: HZ(1.4, 1.4, 1.2), el: EL(0.1, 0.6, 0.5, 1.0), col: '#262321', brokenCol: '#8a5a48' },
    { id: 'legBL', name: 'Chân sau', off: [-1.6, -2.0], r: 0.85, h: 0.8, leg: true, hz: HZ(0.9, 0.9, 0.8), el: EL(0.2, 0.8, 0.6, 1.0) },
    { id: 'legBR', name: 'Chân sau', off: [-1.6, 2.0], r: 0.85, h: 0.8, leg: true, hz: HZ(0.9, 0.9, 0.8), el: EL(0.2, 0.8, 0.6, 1.0) },
    { id: 'tail', name: 'Đuôi', off: [-3.8, 0], r: 1.0, h: 1.2, tail: true, hz: HZ(1.0, 0.8, 0.9), el: EL(0.2, 0.8, 0.6, 1.0) },
  ],
  setup() {
    this.spawnPillars([[-11, -7], [11, -7], [-11, 7], [11, 7]]);
    for (const [x, y] of [[-16, -11], [16, 11]]) W.zones.push({ shape: circ(x, y, 3.5), slow: 0.5, col: '#7a5a30', alpha: 0.35, kind: 'sink' });
  },
  spawnPillars(list) { for (const [x, y] of list) addObstacle({ x, y, r: 1.4, kind: 'pillar', col: '#9a8466', solid: true, blocksProj: true }); },
  update(b) {
    const alive = W.obstacles.filter((o) => o.kind === 'pillar' && !o.dead).length;
    if (alive === 0 && !b.mem.pillarAt) b.mem.pillarAt = W.time + 3600;
    if (b.mem.pillarAt && W.time >= b.mem.pillarAt) { b.mem.pillarAt = 0; const pts = shuffle([[-11, -7], [11, -7], [-11, 7], [11, 7], [0, -9], [0, 9]]).slice(0, 2); this.spawnPillars(pts); pts.forEach(([x, y]) => { burst(x, y, '#9a8466', 20, 5, 0.3, 30); floatText(x, y, 'Cột đá trồi lên', '#e0c89a', 14, 3); }); }
    if (!b.enraged && b.mem.storm) { b.mem.storm = false; W.sandstorm = 0; W.zones = W.zones.filter((z) => !z.whirl); }
  },
  drawExtra(b) {
    const h = pp(b, 'horn'); const [x, y] = W2S(h.x, h.y, h.z);
    if (!part(b, 'horn').broken) {
      const tip = fwd(b, 7.4 + b.lean); const [tx, ty] = W2S(tip.x, tip.y, h.z);
      ctx.fillStyle = b.mem.drill ? (b.t % 4 < 2 ? '#e8e2d8' : '#a9a294') : '#bdb6aa';
      const pa = Math.atan2(ty - y, tx - x) + Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x + Math.cos(pa) * 12, y + Math.sin(pa) * 12); ctx.lineTo(x - Math.cos(pa) * 12, y - Math.sin(pa) * 12); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#000a'; ctx.stroke();
      if (b.mem.drill && b.t % 3 === 0) burst(tip.x, tip.y, '#ffd08a', 2, 3, h.z, 10);
    }
  },
  onReset(b) { b.mem.drill = false; },
  moves: [
    { id: 'butt', name: 'Húc ngang đầu', tier: 1, range: [0, 7.5], arc: 'front', w: 26,
      fn: function* (b) { yield* windT1(b, 26); const h = pp(b, 'head'); yield* strike(b, cone(h.x, h.y, b.dir, 90 * DEG, 5), 12, 10, { tier: 1 }); yield* rec(b, 30); } },
    { id: 'tail', name: 'Quật đuôi', tier: 1, range: [0, 8], arc: 'back', w: 30,
      fn: function* (b) { yield* windT1(b, 22, 0); const t = fwd(b, -2); yield* strike(b, cone(t.x, t.y, b.dir + Math.PI, 120 * DEG, 6), 10, 10, { tier: 1 }); yield* rec(b, 28); } },
    { id: 'drill', name: 'Lao khoan sừng xoay', tier: 2, range: [5, 60], w: 34,
      fn: function* (b) {
        const times = b.phase >= 2 ? 2 : 1;
        for (let k = 0; k < times; k++) {
          const f = teleF(b, k === 0 ? 45 : 30, 2); b.mem.drill = true;
          decal(b, () => rect(b.x, b.y, b.dir, Math.min(23, rayLen(b.x, b.y, b.dir, 23)), 3), f, 2);
          for (let i = 0; i < f; i++) { turnTo(b, P.x, P.y, 0.035); yield; }
          const a = b.dir; let hitPillar = null;
          const res = yield* charge(b, a, 20, 86, 26, 2.6, { front: 3, stopAtWall: true, onStep: () => { const h = pp(b, 'horn'); for (const o of W.obstacles) if (!o.dead && o.kind === 'pillar' && dist(h.x, h.y, o.x, o.y) < o.r + 1.0) { hitPillar = o; return 'stop'; } } });
          b.mem.drill = false;
          if (hitPillar) {
            shake(16); burst(hitPillar.x, hitPillar.y, '#9a8466', 30, 8, 1, 40);
            if (!part(b, 'horn').broken) { hitPillar.dead = true; stunBoss(b, 240, 'HÚC CỘT — CHOÁNG!'); }
            else stunBoss(b, 360, 'HÚC CỘT — CHOÁNG!');
            return;
          }
          if (res === 'wall') { shake(8); yield* rec(b, 60); }
        }
        yield* rec(b, 60);
      } },
    { id: 'stomp', name: 'Nện chân trước 3 làn sóng', tier: 2, range: [0, 15], arc: 'front', w: 24,
      fn: function* (b) {
        const broken = part(b, 'legFL').broken || part(b, 'legFR').broken;
        const dirs = broken ? [b.dir - 15 * DEG, b.dir + 15 * DEG] : [b.dir, b.dir - 30 * DEG, b.dir + 30 * DEG];
        const o = fwd(b, 2.5);
        const rays = dirs.map((a) => rect(o.x, o.y, a, 16, 2.5));
        const belly = circ(b.x, b.y, 3);
        const f = teleF(b, 40, 2);
        rays.forEach((r, i) => decal(b, r, f + i * 20, 2));
        decal(b, belly, f, 2);
        yield* wait(f);
        b.lean = 0.4; shake(10);
        for (let i = 0; i < rays.length; i++) { rawHit(b, rays[i], 18, 8); if (i === 0) rawHit(b, belly, 18, 8); ringFx(o.x, o.y, 3, '#c9a25b', 16, 4); yield* wait(20); }
        yield* rec(b, 55);
      } },
    { id: 'rocks', name: 'Hất cát bắn đá', tier: 2, phase: 2, range: [0, 40], w: 20, cd: 300,
      fn: function* (b) {
        for (let i = 0; i < 36; i++) { b.lean = -Math.sin((i / 36) * Math.PI) * 0.6; yield; }
        const pts = [{ x: P.x, y: P.y }]; for (let i = 0; i < 4; i++) pts.push(rndNear(P.x, P.y, 7));
        const f = teleF(b, 45, 2);
        pts.forEach((q) => { decal(b, circ(q.x, q.y, 2), f, 2); later(b, f, () => { rawHit(b, circ(q.x, q.y, 2), 16, 6); burst(q.x, q.y, '#9a8466', 10, 5, 0.3, 20); addObstacle({ x: q.x, y: q.y, r: 0.6, kind: 'rock', life: 480, col: '#8a7456', solid: true, blocksProj: true }); }); });
        yield* wait(f + 6); yield* rec(b, 40);
      } },
    { id: 'storm', name: 'Cắm sừng gầm — bão cát', tier: 3, sig: true, armor: true, range: [0, 99], w: 0,
      fn: function* (b) {
        yield* tele(b, circ(b.x, b.y, 7), 72, 3);
        rawHit(b, circ(b.x, b.y, 7), 30, 20, { tier: 3, knock: 4 });
        shake(16); ringFx(b.x, b.y, 7, '#e0c070', 30, 6);
        W.sandstorm = 1; b.mem.storm = true;
        const n = b.phase >= 3 ? 5 : 3;
        for (let i = 0; i < n; i++) {
          const q = rndNear(0, 0, 14);
          W.zones.push({ whirl: true, x: q.x, y: q.y, a: rand(0, TAU), shape: circ(q.x, q.y, 2), pct: 12, tick: 60, col: '#e0c070', alpha: 0.3, owner: null, enraged: true,
            update(z) { z.a += rand(-0.15, 0.15); z.x += Math.cos(z.a) * 0.05; z.y += Math.sin(z.a) * 0.05; if (Math.abs(z.x) > W.aw / 2 - 3) z.a = Math.PI - z.a; if (Math.abs(z.y) > W.ah / 2 - 3) z.a = -z.a; z.x = clamp(z.x, -W.aw / 2 + 2, W.aw / 2 - 2); z.y = clamp(z.y, -W.ah / 2 + 2, W.ah / 2 - 2); z.shape = circ(z.x, z.y, 2); },
            onTick() { P.stun = Math.max(P.stun, 60); floatText(P.x, P.y, 'Bị hất tung!', '#e0c070', 14, 2.4); } });
        }
        b.headBonusT = 120;
        for (let i = 0; i < 120; i++) { b.lean = 0.5; yield; }
        b.lean = 0;
      } },
  ],
};

// ---------------------------------------------------------------------
// 3. VĨNH HÀN BĂNG DỰC LONG — GLACIAVERN
// ---------------------------------------------------------------------
function shelterRects() {
  return W.obstacles.filter((o) => !o.dead && o.shelter).map((o) => { const a = angTo(0, 0, o.x, o.y); return rect(o.x - Math.cos(a) * o.r * 0.2, o.y - Math.sin(a) * o.r * 0.2, a, 40, o.r * 1.7); });
}
BOSSDEF.glaciavern = {
  name: 'Vĩnh Hàn Băng Dực Long', en: 'Glaciavern', map: 2, apex: true, hp: 11500, col: '#a9d4ec', blood: '#dff6ff', enrageCol: '#5ab8ff',
  speed: 3.8, turn: 0.05, pref: 6, bodyR: 2.2, startDir: -Math.PI / 2,
  parts: [
    { id: 'crest', name: 'Mào băng', off: [6.2, 0], r: 1.1, h: 3.4, lean: 1.2, head: true, brk: 0.15, mat: 'Mào Băng Vĩnh Cửu', hz: HZ(1.4, 1.4, 1.2), el: EL(1.5, 0, 0.8, 0.4), col: '#cfeeff', glow: '#7fd8ff', glowWhen: (b) => !part(b, 'crest').broken },
    { id: 'neck', name: 'Cổ', off: [4.2, 0], r: 0.9, h: 2.9, lean: 0.6, hz: HZ(0.9, 0.9, 0.7), el: EL(1, 0, 0.6, 0.3) },
    { id: 'body', name: 'Thân', off: [1.3, 0], r: 2.1, h: 2.3, solid: true, hz: HZ(0.9, 0.9, 0.7), el: EL(1, 0, 0.6, 0.3) },
    { id: 'wingL', name: 'Cánh pha lê trái', off: [1.2, -3.8], r: 1.7, h: 3.3, vis: 'wing', wing: true, brk: 0.13, mat: 'Màng Cánh Pha Lê', hz: HZ(1.0, 1.0, 1.4), el: EL(1.3, 0, 0.8, 0.4), col: '#bfe6ff', alpha: 0.55 },
    { id: 'wingR', name: 'Cánh pha lê phải', off: [1.2, 3.8], r: 1.7, h: 3.3, vis: 'wing', wing: true, brk: 0.13, mat: 'Màng Cánh Pha Lê', hz: HZ(1.0, 1.0, 1.4), el: EL(1.3, 0, 0.8, 0.4), col: '#bfe6ff', alpha: 0.55 },
    { id: 'legL', name: 'Chân', off: [0.2, -1.6], r: 0.75, h: 0.7, leg: true, hz: HZ(0.9, 0.9, 0.7), el: EL(1, 0, 0.6, 0.3) },
    { id: 'legR', name: 'Chân', off: [0.2, 1.6], r: 0.75, h: 0.7, leg: true, hz: HZ(0.9, 0.9, 0.7), el: EL(1, 0, 0.6, 0.3) },
    { id: 'tail1', name: 'Đuôi', off: [-2.4, 0], r: 0.9, h: 2.0, tail: true, hz: HZ(0.9, 0.9, 0.7), el: EL(1, 0, 0.6, 0.3) },
    { id: 'blade', name: 'Kiếm đuôi 3 nhánh', off: [-4.6, 0], r: 1.0, h: 1.4, tail: true, brk: 0.16, sever: true, mat: 'Kiếm Đuôi Băng Tinh', hz: HZ(1.2, 0.5, 0.6), el: EL(1.2, 0, 0.6, 0.3), col: '#e8f8ff' },
  ],
  setup() {
    for (const [x, y] of [[-10, -5], [10, -5], [0, 9]]) addObstacle({ x, y, r: 1.8, kind: 'iceblock', col: '#d9f2ff', solid: true, blocksProj: true, shelter: true, home: [x, y] });
    for (const [x, y] of [[-16, 10], [16, 10], [-16, -11], [16, -11]]) addObstacle({ x, y, r: 0.6, kind: 'icecol', hp: 30, col: '#bfe6ff', solid: true, blocksProj: true, onBreak: (o) => { P.stam = Math.min(100, P.stam + 10); floatText(o.x, o.y, '+10 thể lực', '#ffe24a', 13, 2); } });
  },
  update(b) {
    if (b.phase >= 3 && !b.mem.p3) { b.mem.p3 = true; const blk = W.obstacles.find((o) => o.kind === 'iceblock' && !o.dead); if (blk) { blk.dead = true; blk.noRespawn = true; burst(blk.x, blk.y, '#d9f2ff', 30, 8, 1, 40); floatText(blk.x, blk.y, 'Tảng băng vỡ vĩnh viễn', '#bfe6ff', 15, 3); } }
  },
  drawExtra(b) {
    if (b.offscreen) return;
    if (!part(b, 'blade').gone) { const t = pp(b, 'blade'); for (const s of [-0.5, 0, 0.5]) { const tip = { x: t.x - Math.cos(b.dir + s) * 2.4, y: t.y - Math.sin(b.dir + s) * 2.4 }; const [x0, y0] = W2S(t.x, t.y, t.z), [x1, y1] = W2S(tip.x, tip.y, t.z); ctx.strokeStyle = '#f2fbff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); } }
    if (b.mem.orb) { const [x, y] = W2S(0, 0, 9); const r = b.mem.orb * cam.S * 3; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#9fdcff'); g.addColorStop(1, 'rgba(120,200,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  },
  onReset(b) { b.mem.orb = 0; },
  moves: [
    { id: 'bite', name: 'Cắn', tier: 1, range: [0, 8.5], arc: 'front', w: 28,
      fn: function* (b) { yield* windT1(b, 24); const n = pp(b, 'neck'); yield* strike(b, cone(n.x, n.y, b.dir, 60 * DEG, 5), 12, 10, { tier: 1 }); yield* rec(b, 30); } },
    { id: 'sweep', name: 'Quét kiếm đuôi', tier: 2, range: [0, 8], arc: 'back', w: 30,
      fn: function* (b) {
        const R = part(b, 'blade').gone ? 4.5 : 7; const t = fwd(b, -1.5);
        yield* tele(b, cone(t.x, t.y, b.dir + Math.PI, 180 * DEG, R), 32, 2);
        hit(b, cone(t.x, t.y, b.dir + Math.PI, 180 * DEG, R), 20, 14);
        for (let i = 0; i < 14; i++) { b.spin = Math.sin((i / 14) * Math.PI) * 0.8; yield; }
        b.spin = 0; yield* rec(b, 40);
      } },
    { id: 'breath', name: 'Bay lượn phun băng quét ngang', tier: 2, range: [0, 60], w: 24, cd: 240,
      fn: function* (b) {
        const grounded = part(b, 'wingL').broken && part(b, 'wingR').broken;
        if (!grounded) for (let i = 0; i < 30; i++) { b.z += 0.13; b.air = true; yield; }
        const y = clamp(P.y, -W.ah / 2 + 2.5, W.ah / 2 - 2.5);
        const sx = b.x < 0 ? -15 : 15, dir = sx < 0 ? 0 : Math.PI;
        const strip = rect(sx, y, dir, 30, 3);
        const f = teleF(b, 40, 2); decal(b, strip, f, 2);
        for (let i = 0; i < f; i++) { b.x = lerp(b.x, sx, 0.1); b.y = lerp(b.y, y - 3.5, 0.1); b.dir = dir; yield; }
        let u = 0;
        hit(b, () => rect(sx + Math.cos(dir) * Math.max(0, u - 3), y, dir, 4.5, 3), 22, 70, { status: 'frost', frost: 30, knock: 1.5 });
        for (let i = 0; i < 70; i++) { u = (30 * i) / 70; b.x = sx + Math.cos(dir) * u; b.y = y - 3.5; if (i % 2 === 0) burst(sx + Math.cos(dir) * u, y + rand(-1.4, 1.4), '#dff6ff', 2, 2, 0.3, 24); yield; }
        W.zones.push({ shape: strip, life: 720, ice: true, col: '#e8f8ff', alpha: 0.4, kind: 'icefloor' });
        for (const x of [-8, 0, 8]) addObstacle({ x, y, r: 0.9, kind: 'icewall', hp: 150, life: 1200, col: '#cfefff', solid: true, blocksProj: true, shelter: true });
        if (!grounded) for (let i = 0; i < 30; i++) { b.z = Math.max(0, b.z - 0.13); yield; }
        b.z = 0; b.air = false; b.airWingDmg = 0;
        yield* rec(b, 45);
      } },
    { id: 'spears', name: 'Phóng loạt giáo băng', tier: 2, range: [0, 60], w: 22, cd: 300,
      fn: function* (b) {
        const waves = part(b, 'crest').broken ? 2 : 3; const f = teleF(b, 40, 2);
        for (let i = 0; i < 20; i++) { b.lean = -0.3; yield; }
        for (let k = 0; k < waves; k++) {
          const pts = [{ x: P.x, y: P.y }]; for (let i = 0; i < 3; i++) pts.push(rndNear(P.x, P.y, 6));
          pts.forEach((q) => { decal(b, circ(q.x, q.y, 1.5), f, 2); later(b, f, () => { rawHit(b, circ(q.x, q.y, 1.5), 14, 5); burst(q.x, q.y, '#dff6ff', 8, 4, 1, 20); if (dist(q.x, q.y, P.x, P.y) > 1.2 && W.obstacles.filter((o) => o.kind === 'spear' && !o.dead).length < 6) addObstacle({ x: q.x, y: q.y, r: 0.4, kind: 'spear', hp: 30, life: 360, col: '#e8f8ff', solid: true, blocksProj: true }); }); });
          yield* wait(15);
        }
        yield* wait(f - 15 + 6); b.lean = 0; yield* rec(b, 50);
      } },
    { id: 'sky', name: 'Bay vút — mưa giáo băng', tier: 2, range: [0, 60], w: 24, cd: 540, when: canFly,
      fn: function* (b) { yield* skyRain(b, { mouth: 'crest', volleys: 3, per: 5, spread: 6.5, r: 1.6, pct: 14, status: 'frost', frost: 25, col: '#dff6ff', dust: '#e8f8ff', dropR: 0.5 }); } },
    { id: 'stab', name: 'Đâm đuôi xuyên', tier: 2, phase: 2, range: [0, 11], arc: 'front', w: 20, when: (b) => !part(b, 'blade').gone,
      fn: function* (b) { b.dir = angTo(b.x, b.y, P.x, P.y); const o = fwd(b, 1); yield* tele(b, rect(o.x, o.y, b.dir, 10, 1.5), 30, 2); yield* strike(b, rect(o.x, o.y, b.dir, 10, 1.5), 22, 8); yield* rec(b, 45); } },
    { id: 'orb', name: 'Cầu băng khổng lồ', tier: 3, sig: true, armor: true, range: [0, 99], w: 0,
      fn: function* (b) {
        const grounded = part(b, 'wingL').broken && part(b, 'wingR').broken;
        if (!grounded) { for (let i = 0; i < 40; i++) { b.z += 0.3; b.air = true; yield; } b.mem.shadow = { x: 0, y: 0 }; b.offscreen = true; }
        const total = 150 + (grounded ? 30 : 0);
        const lock = teleF(b, 120, 3);
        for (let i = 0; i < total - lock; i++) { b.mem.orb = (i / total) * 1.0; yield; }
        decal(b, rect(-W.aw / 2, 0, 0, W.aw, W.ah), lock, 3, { safe: shelterRects });
        for (let i = 0; i < lock; i++) { b.mem.orb = (total - lock + i) / total; yield; }
        const safe = shelterRects();
        const sheltered = safe.some((s) => shapeHit(s, P.x, P.y, 0));
        rawHit(b, { t: 'fn', test: (x, y) => !shelterRects().some((s) => shapeHit(s, x, y, 0)) }, 95, 20, { tier: 3, knock: 3 });
        shake(22); ringFx(0, 0, 25, '#bfe6ff', 40, 8); burst(0, 0, '#ffffff', 60, 16, 2, 50);
        if (sheltered) {
          for (const o of W.obstacles) if (!o.dead && o.shelter) { const a = angTo(0, 0, o.x, o.y); if (shapeHit(rect(o.x, o.y, a, 40, o.r * 1.7), P.x, P.y, 0)) { o.dead = true; burst(o.x, o.y, '#d9f2ff', 30, 8, 1, 40); if (o.kind === 'iceblock' && !o.noRespawn) { const h = o.home; later(null, 1800, () => { if (!b.dead) { addObstacle({ x: h[0], y: h[1], r: 1.8, kind: 'iceblock', col: '#d9f2ff', solid: true, blocksProj: true, shelter: true, home: h }); floatText(h[0], h[1], 'Tảng băng mọc lại', '#bfe6ff', 14, 3); } }); } } }
        }
        W.obstacles.filter((o) => o.kind === 'icewall').forEach((o) => { o.dead = true; });
        b.mem.orb = 0; b.offscreen = false; b.mem.shadow = null; b.x = 0; b.y = 0; b.z = 0; b.air = false;
        yield* rec(b, 150);
      } },
  ],
};

// ---------------------------------------------------------------------
// 4. VIÊM NGỤC MA LONG — IGNIS REX
// ---------------------------------------------------------------------
function beamLen(x, y, a, max, pass) {
  for (let d = 0; d <= max; d += 0.4) {
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    for (const o of W.obstacles) if (!o.dead && o.blocksBeam && dist(px, py, o.x, o.y) < o.r) {
      if (pass != null && o.lastPass !== pass) { o.lastPass = pass; o.beams = (o.beams || 0) + 1; o.flash = 8; if (o.beams >= 2) { o.dead = true; burst(o.x, o.y, '#5a4a44', 20, 6, 1, 30); floatText(o.x, o.y, 'Đá bazan vỡ', '#ccc', 14, 2.4); } }
      return d;
    }
  }
  return max;
}
BOSSDEF.ignis = {
  name: 'Viêm Ngục Ma Long', en: 'Ignis Rex', map: 3, apex: true, hp: 15000, col: '#5a2a22', blood: '#ff9a4a', enrageCol: '#ffb020',
  speed: 4.6, turn: 0.06, pref: 4.5, bodyR: 2.0, startDir: -Math.PI / 2,
  parts: [
    { id: 'head', name: 'Đầu', off: [4.4, 0], r: 1.2, h: 4.5, lean: 1.2, head: true, hz: HZ(1.3, 1.3, 1.1), el: EL(0, 1.0, 0.8, 1.3), col: '#6a3026' },
    { id: 'jaw', name: 'Hàm dưới', off: [5.3, 0], r: 0.8, h: 3.9, lean: 1.4, head: true, brk: 0.15, mat: 'Hàm Nham Thạch', hz: HZ(1.4, 1.5, 1.2), el: EL(0, 1.0, 0.8, 1.4), col: '#7a3a2a', glow: '#ff8a2e', glowWhen: (b) => b.mouthGlow },
    { id: 'body', name: 'Thân', off: [1.2, 0], r: 1.9, h: 2.5, solid: true, hz: HZ(1.0, 1.0, 0.9), el: EL(0, 0.9, 0.7, 1.1) },
    { id: 'fins', name: 'Vây lưng tản nhiệt', off: [0.6, 0], r: 1.0, h: 4.0, brk: 0.14, glowBonus: true, mat: 'Vây Tản Nhiệt Rực Cam', hz: HZ(1.0, 0.8, 1.4), el: EL(0, 1.0, 0.8, 1.5), col: '#8a3a1a', glow: '#ff9a2e', glowWhen: (b) => b.finGlow || b.enraged, noShadow: true },
    { id: 'clawL', name: 'Vuốt trái', off: [2.8, -1.2], r: 0.6, h: 2.6, lean: 0.8, brk: 0.12, mat: 'Vuốt Sắt Nung', hz: HZ(1.1, 0.9, 1.0), el: EL(0, 0.9, 0.7, 1.2), col: '#c4401a' },
    { id: 'clawR', name: 'Vuốt phải', off: [2.8, 1.2], r: 0.6, h: 2.6, lean: 0.8, brk: 0.12, mat: 'Vuốt Sắt Nung', hz: HZ(1.1, 0.9, 1.0), el: EL(0, 0.9, 0.7, 1.2), col: '#c4401a' },
    { id: 'legL', name: 'Chân sau', off: [-0.2, -1.3], r: 0.9, h: 0.9, leg: true, hz: HZ(0.8, 1.0, 0.8), el: EL(0, 0.8, 0.6, 1.0) },
    { id: 'legR', name: 'Chân sau', off: [-0.2, 1.3], r: 0.9, h: 0.9, leg: true, hz: HZ(0.8, 1.0, 0.8), el: EL(0, 0.8, 0.6, 1.0) },
    { id: 'tail1', name: 'Đuôi', off: [-2.4, 0], r: 1.1, h: 2.0, tail: true, hz: HZ(0.8, 1.0, 0.8), el: EL(0, 0.8, 0.6, 1.0) },
    { id: 'tail2', name: 'Đuôi', off: [-4.6, 0], r: 0.8, h: 1.6, tail: true, hz: HZ(0.8, 1.0, 0.8), el: EL(0, 0.8, 0.6, 1.0) },
  ],
  setup() {
    for (const [x, y] of [[-9, -6], [9, -6], [-9, 6], [9, 6]]) addObstacle({ x, y, r: 1.2, kind: 'vent', col: '#e0c040', solid: false, blocksProj: false, bossPass: true, armT: 0, cd: 0,
      onHit(o) { if (o.armT <= 0 && o.cd <= 0) { o.armT = 60; floatText(o.x, o.y, 'Mạch phun sắp nổ!', '#ffe24a', 14, 2); } },
      update(o) {
        if (o.cd > 0) o.cd--;
        if (o.armT > 0) { o.armT--; if (o.armT === 0) {
          o.cd = 300; ringFx(o.x, o.y, 2.2, '#ffe24a', 24, 6); burst(o.x, o.y, '#ffe24a', 30, 6, 0.5, 40); shake(8);
          const b = W.boss; if (b && !b.dead && !b.offscreen && b.parts.some((p) => partActive(b, p) && dist(partPos(b, p).x, partPos(b, p).y, o.x, o.y) < 2.2 + p.r * 0.5)) { floatText(b.x, b.y, 'Mạch phun trúng!', '#ffe24a', 20, 4); topple(b, true); }
          if (dist(P.x, P.y, o.x, o.y) < 2.2) applyHitToPlayer(15, { status: 'burn', knock: 2, fx: o.x, fy: o.y });
        } }
      } });
    for (const [x, y] of [[-5, 0], [5, 2], [0, -8]]) addObstacle({ x, y, r: 1.3, kind: 'basalt', col: '#3a3634', solid: true, blocksProj: true, blocksBeam: true });
    for (const y of [-W.ah / 2, W.ah / 2 - 2.5]) W.zones.push({ shape: rect(-W.aw / 2, y + 1.25, 0, W.aw, 2.5), pct: 3, tick: 60, status: 'burn', col: '#ff5a10', alpha: 0.55, kind: 'lava' });
  },
  update(b) {
    if (b.enraged && !b.dead) {
      const lp = b.mem.lastTrail || { x: b.x, y: b.y };
      if (dist(lp.x, lp.y, b.x, b.y) > 0.6) { fireZone(lp.x, lp.y, 0.75, 360, 4, null); b.mem.lastTrail = { x: b.x, y: b.y }; }
      else if (!b.mem.lastTrail) b.mem.lastTrail = { x: b.x, y: b.y };
    } else b.mem.lastTrail = null;
    if (b.phase >= 3 && !b.dead && W.time % 480 === 0) for (let i = 0; i < 3; i++) { const q = rndNear(P.x, P.y, 8); W.decals.push({ shape: circ(q.x, q.y, 2), t: 0, dur: 45, tier: 2, owner: null }); later(null, 45, () => { rawHit(null, circ(q.x, q.y, 2), 15, 5, { status: 'burn' }); burst(q.x, q.y, '#ff8a2e', 14, 6, 2, 30); }); }
  },
  drawExtra(b) {
    if (b.mem.beam) { const m = b.mem.beam; const h = pp(b, 'head'); const [x0, y0] = W2S(h.x, h.y, 1.5); const [x1, y1] = W2S(h.x + Math.cos(m.a) * m.len, h.y + Math.sin(m.a) * m.len, 0.5); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,140,40,0.55)'; ctx.lineWidth = 2 * cam.S * 0.9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.strokeStyle = 'rgba(255,240,200,0.9)'; ctx.lineWidth = 0.5 * cam.S; ctx.stroke(); ctx.restore(); }
    if (b.enraged) for (const p of b.parts) if (p.id === 'body' || p.id === 'tail1') { const q = partPos(b, p); glowAt(q.x, q.y, q.z, p.r * 1.2, '#ff5a10', 0.35 + 0.15 * Math.sin(b.t * 0.3)); }
  },
  onReset(b) { b.mem.beam = null; },
  moves: [
    { id: 'claw', name: 'Cào chéo 2 nhịp', tier: 1, range: [0, 6.5], arc: 'front', w: 30,
      fn: function* (b) {
        const n = part(b, 'clawL').broken || part(b, 'clawR').broken ? 1 : 2;
        for (let k = 0; k < n; k++) { yield* windT1(b, k === 0 ? 22 : 18, 0.79 / 18); const o = fwd(b, 2); yield* strike(b, cone(o.x, o.y, b.dir, 100 * DEG, 4.5), 11, 8, { tier: 1 }); }
        yield* rec(b, 32);
      } },
    { id: 'tail', name: 'Quật đuôi nửa vòng', tier: 1, range: [0, 9], arc: 'back', w: 28,
      fn: function* (b) { yield* windT1(b, 26, 0); const t = fwd(b, -1); hit(b, cone(t.x, t.y, b.dir + Math.PI, 180 * DEG, 8), 12, 12, { tier: 1 }); for (let i = 0; i < 12; i++) { b.spin = Math.sin((i / 12) * Math.PI) * 0.9; yield; } b.spin = 0; yield* rec(b, 30); } },
    { id: 'shoulder', name: 'Húc vai lao tới', tier: 2, range: [8, 60], w: 26,
      fn: function* (b) { b.dir = angTo(b.x, b.y, P.x, P.y); yield* tele(b, rect(b.x, b.y, b.dir, 14, 3), 32, 2); yield* charge(b, b.dir, 12, 20, 20, 2.2, { front: 1.5 }); yield* rec(b, 40); } },
    { id: 'bite', name: 'Cắn nổ nhiệt', tier: 2, range: [0, 7.5], arc: 'front', w: 24,
      fn: function* (b) {
        const jawB = part(b, 'jaw').broken; const h = pp(b, 'head'); const R = jawB ? 4 : 6;
        const f = teleF(b, 38, 2);
        decal(b, cone(h.x, h.y, b.dir, 50 * DEG, 5), f, 2); decal(b, circ(h.x + Math.cos(b.dir) * 1.5, h.y + Math.sin(b.dir) * 1.5, R), f + 20, 2);
        b.mouthGlow = true;
        for (let i = 0; i < f; i++) { if (i % 4 === 0) burst(h.x, h.y, '#ff8a2e', 1, 1, 3, 20); yield; }
        yield* strike(b, cone(h.x, h.y, b.dir, 50 * DEG, 5), 18, 8);
        yield* wait(12);
        const c = { x: h.x + Math.cos(b.dir) * 1.5, y: h.y + Math.sin(b.dir) * 1.5 };
        rawHit(b, circ(c.x, c.y, R), 22, 6, { status: 'burn', knock: 3 }); b.mouthGlow = false;
        ringFx(c.x, c.y, R, '#ff8a2e', 20, 6); burst(c.x, c.y, '#ffb347', 30, 8, 1, 30); shake(10);
        if (!jawB) for (let i = 0; i < 4; i++) { const q = rndNear(c.x, c.y, 8); decal(b, circ(q.x, q.y, 1.5), 40, 2); later(b, 40, () => { rawHit(b, circ(q.x, q.y, 1.5), 12, 5, { status: 'burn' }); fireZone(q.x, q.y, 1.5, 300, 4, null); }); }
        yield* rec(b, 55);
      } },
    { id: 'beam', name: 'Tia nhiệt quét', tier: 2, range: [0, 20], w: 22, cd: 240,
      fn: function* (b) {
        const finsB = part(b, 'fins').broken; const sweep = (finsB ? 120 : 180) * DEG; const wind = 48 + (finsB ? 12 : 0);
        b.dir = angTo(b.x, b.y, P.x, P.y);
        let sign = Math.random() < 0.5 ? 1 : -1; let start = b.dir - (sign * sweep) / 2;
        const h = pp(b, 'head');
        b.finGlow = true;
        yield* tele(b, cone(h.x, h.y, b.dir, sweep, 18), wind, 2, { arrow: { from: start, to: start + sign * sweep, x: h.x, y: h.y, r: 9 } });
        const passes = b.phase >= 2 ? 2 : 1;
        for (let k = 0; k < passes; k++) {
          let ang = start; const pass = W.time + k;
          hit(b, () => { const q = pp(b, 'head'); return rect(q.x, q.y, ang, beamLen(q.x, q.y, ang, 18, pass), 2); }, 20, 60, { tick: 30, max: 2, knock: 1.5, status: 'burn' });
          for (let i = 0; i < 60; i++) { ang = start + (sign * sweep * i) / 60; const q = pp(b, 'head'); b.mem.beam = { a: ang, len: beamLen(q.x, q.y, ang, 18, pass) }; yield; }
          start = ang; sign = -sign;
        }
        b.mem.beam = null; b.finGlow = false; yield* rec(b, 60);
      } },
    { id: 'rampage', name: 'Chạy vệt lửa, dậm nổ', tier: 3, sig: true, armor: true, range: [0, 99], w: 0,
      fn: function* (b) {
        for (let k = 0; k < 3; k++) {
          const a = angTo(b.x, b.y, P.x, P.y); const len = Math.min(dist(b.x, b.y, P.x, P.y) + 3, 18);
          yield* tele(b, rect(b.x, b.y, a, len, 3), 30, 2); b.dir = a;
          yield* charge(b, a, len, Math.max(10, Math.round((len / 12) * 60)), 18, 2.0, { front: 1.2 });
        }
        const pools = W.zones.filter((z) => z.fire).map((z) => z.shape);
        const shapes = multi(...pools, circ(b.x, b.y, 5));
        yield* tele(b, shapes, 72, 3, { white: true });
        rawHit(b, shapes, 45, 20, { tier: 3, knock: 3, status: 'burn' });
        for (const s of pools) burst(s.x, s.y, '#ffb347', 4, 6, 0.3, 26);
        W.zones = W.zones.filter((z) => !z.fire); shake(20);
        b.mem.lastTrail = null;
        yield* rec(b, 150);
      } },
  ],
};

// ---------------------------------------------------------------------
// 5. THÂM HẢI CỰ QUÁI — THALASSOR
// ---------------------------------------------------------------------
BOSSDEF.thalassor = {
  name: 'Thâm Hải Cự Quái', en: 'Thalassor', map: 4, apex: true, hp: 18500, col: '#141c26', blood: '#3fe0c8', enrageCol: '#3fe0c8',
  speed: 4.2, turn: 0.05, pref: 6, bodyR: 2.4, startDir: -Math.PI / 2,
  parts: [
    { id: 'lure', name: 'Đèn dụ mồi', off: [6.4, 0], r: 0.6, h: 3.6, lean: 1.2, brk: 0.14, mat: 'Đèn Dụ Thâm Uyên', hz: HZ(1.5, 1.4, 1.5), el: EL(0.6, 0.8, 1.5, 0), col: '#e8fff6', glow: '#7affe0', alwaysGlow: true, noShadow: true },
    { id: 'head', name: 'Đầu', off: [5.0, 0], r: 1.4, h: 1.8, lean: 1, head: true, hz: HZ(1.3, 1.4, 1.1), el: EL(0.5, 0.8, 1.4, 0), col: '#1c2834', neonCol: '#2fc8b4' },
    { id: 'tentL', name: 'Xúc tu trái', off: [3.0, -2.2], r: 0.9, h: 1.2, tail: true, brk: 0.12, sever: true, mat: 'Xúc Tu Vực Thẳm', hz: HZ(1.3, 0.7, 0.9), el: EL(0.6, 0.8, 1.3, 0), col: '#2a3a4a', neonCol: '#3fe0c8' },
    { id: 'tentR', name: 'Xúc tu phải', off: [3.0, 2.2], r: 0.9, h: 1.2, tail: true, brk: 0.12, sever: true, mat: 'Xúc Tu Vực Thẳm', hz: HZ(1.3, 0.7, 0.9), el: EL(0.6, 0.8, 1.3, 0), col: '#2a3a4a', neonCol: '#3fe0c8' },
    { id: 'body', name: 'Thân', off: [1.4, 0], r: 2.3, h: 1.8, solid: true, hz: HZ(0.8, 0.8, 0.8), el: EL(0.4, 0.7, 1.0, 0), neonCol: '#1fa898' },
    { id: 'fin', name: 'Vây lưng phát sáng', off: [0.8, 0], r: 0.9, h: 3.2, brk: 0.13, mat: 'Vây Ngọc Bích Phát Quang', hz: HZ(1.0, 0.9, 1.3), el: EL(0.5, 0.8, 1.3, 0), col: '#1f6e78', glow: '#3fe0c8', glowWhen: (b) => !part(b, 'fin').broken, noShadow: true },
    { id: 'tail1', name: 'Thân sau', off: [-2.2, 0], r: 1.6, h: 1.5, tail: true, hz: HZ(0.8, 0.8, 0.8), el: EL(0.4, 0.7, 1.0, 0), neonCol: '#1fa898' },
    { id: 'tail2', name: 'Đuôi', off: [-4.8, 0], r: 1.1, h: 1.2, tail: true, hz: HZ(0.8, 0.8, 0.8), el: EL(0.4, 0.7, 1.0, 0), neonCol: '#1fa898' },
  ],
  setup() {
    const pts = [[-13, -8], [13, -8], [-13, 8], [13, 8], [0, 0]];
    pts.forEach(([x, y]) => spawnCoral(x, y));
    for (const [y, s] of [[-7, 1], [7, -1]]) {
      W.zones.push({ shape: rect(-W.aw / 2, y, 0, W.aw, 4), push: { x: 2 * s, y: 0 }, col: '#2a7090', alpha: 0.18, kind: 'current', sign: s, update(z) { if (z.t % 1200 === 0) { z.sign = -z.sign; z.push.x = 2 * z.sign; } } });
    }
  },
  drawExtra(b) {
    if (b.hidden) return;
    const h = pp(b, 'head');
    for (const s of [-0.5, 0.5]) { const e = { x: h.x + Math.cos(b.dir + s) * 0.9, y: h.y + Math.sin(b.dir + s) * 0.9 }; glowAt(e.x, e.y, h.z + 0.4, 0.5, '#7affe0', 0.9); }
    for (const id of ['tentL', 'tentR']) { const p = part(b, id); if (p.gone) continue; const q = partPos(b, p); ctx.strokeStyle = b.neon ? '#3fe0c8' : '#2a3a4a'; ctx.lineWidth = 5; for (const o of [-0.3, 0.3]) { const [x0, y0] = W2S(q.x, q.y, q.z); const tip = { x: q.x - Math.cos(b.dir + o) * 3 + Math.sin(b.t * 0.08) * 0.5, y: q.y - Math.sin(b.dir + o) * 3 }; const [x1, y1] = W2S(tip.x, tip.y, 0.8); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + 10, (y0 + y1) / 2, x1, y1); ctx.stroke(); } }
  },
  moves: [
    { id: 'snap', name: 'Đớp cắn', tier: 1, range: [0, 8.5], arc: 'front', w: 28,
      fn: function* (b) { yield* windT1(b, 24); const h = pp(b, 'head'); yield* strike(b, cone(h.x, h.y, b.dir, 70 * DEG, 6), 13, 10, { tier: 1 }); yield* rec(b, 34); } },
    { id: 'tail', name: 'Quật đuôi', tier: 1, range: [0, 10], arc: 'back', w: 28,
      fn: function* (b) { yield* windT1(b, 28, 0); const t = fwd(b, -2); hit(b, cone(t.x, t.y, b.dir + Math.PI, 160 * DEG, 9), 12, 12, { tier: 1 }); for (let i = 0; i < 12; i++) { b.spin = Math.sin((i / 12) * Math.PI) * 0.8; yield; } b.spin = 0; yield* rec(b, 30); } },
    { id: 'stealth', name: 'Ẩn mình, lao đớp từ rìa', tier: 2, range: [0, 60], w: 26, cd: 300,
      fn: function* (b) {
        const lureB = part(b, 'lure').broken;
        for (let i = 0; i < 60; i++) { b.mem.fade = i / 60; yield; }
        b.hidden = true; b.mem.fade = 0;
        if (!lureB) W.decoy = { x: rand(-6, 6), y: rand(-4, 4), t: 0 };
        const hideT = randi(90, 150);
        for (let i = 0; i < hideT; i++) { const a = angTo(P.x, P.y, b.x, b.y) + 0.01; b.x = lerp(b.x, P.x + Math.cos(a) * 9, 0.02); b.y = lerp(b.y, P.y + Math.sin(a) * 9, 0.02); yield; }
        W.decoy = null;
        const a = rand(0, TAU);
        let sx = P.x - Math.cos(a) * 30, sy = P.y - Math.sin(a) * 30;
        const tx = (W.aw / 2 - 1) / Math.max(0.001, Math.abs(sx - P.x)), ty = (W.ah / 2 - 1) / Math.max(0.001, Math.abs(sy - P.y));
        sx = clamp(sx, -W.aw / 2 + 1, W.aw / 2 - 1); sy = clamp(sy, -W.ah / 2 + 1, W.ah / 2 - 1);
        b.x = sx; b.y = sy; b.dir = angTo(sx, sy, P.x, P.y);
        W.edgeCues.push({ x: sx, y: sy, t: 0, life: 70, label: '~ nước rút ~' });
        yield* wait(8);
        const d = b.dir;
        yield* tele(b, rect(sx, sy, d, 40, 5), 45 + (lureB ? 15 : 0), 2);
        b.hidden = false;
        yield* charge(b, d, 30, 24, 28, 2.5, { front: 2.5 });
        yield* rec(b, 70);
      } },
    { id: 'vortex', name: 'Cột nước xoáy và tia nước', tier: 2, range: [0, 30], w: 22, cd: 300,
      fn: function* (b) {
        const pairs = (part(b, 'tentL').gone ? 0 : 1) + (part(b, 'tentR').gone ? 0 : 1); const n = pairs === 2 ? 4 : 2;
        const vs = []; for (let i = 0; i < n; i++) { const a = (i * TAU) / n + rand(0, 0.5); vs.push({ x: clamp(P.x + Math.cos(a) * 6, -W.aw / 2 + 2, W.aw / 2 - 2), y: clamp(P.y + Math.sin(a) * 6, -W.ah / 2 + 2, W.ah / 2 - 2) }); }
        vs.forEach((v) => decal(b, circ(v.x, v.y, 1.5), 40, 2));
        yield* wait(40);
        vs.forEach((v) => W.zones.push({ shape: circ(v.x, v.y, 6), pull: 2, cx: v.x, cy: v.y, life: 120 + n * 15 + 40, col: '#3a90c0', alpha: 0.2, owner: b, kind: 'vortex' }));
        for (let i = 0; i < 120; i++) yield;
        for (let i = 0; i < n; i++) {
          const h = pp(b, 'head'); const a = angTo(h.x, h.y, P.x, P.y); const s = rect(h.x, h.y, a, 25, 1.5);
          decal(b, s, 36, 2); later(b, 36, () => { rawHit(b, s, 20, 6, { knock: 2 }); burst(h.x + Math.cos(a) * 12, h.y + Math.sin(a) * 12, '#9fe3ff', 10, 6, 0.6, 20); });
          yield* wait(15);
        }
        yield* wait(36); W.zones = W.zones.filter((z) => z.kind !== 'vortex'); yield* rec(b, 60);
      } },
    { id: 'ink', name: 'Phun mực đen', tier: 2, phase: 2, range: [0, 12], arc: 'front', w: 20, cd: 300,
      fn: function* (b) { const h = pp(b, 'head'); const s = cone(h.x, h.y, b.dir, 50 * DEG, 12); yield* tele(b, s, 34, 2); hit(b, s, 8, 30, { knock: 0, status: 'blind', dur: 120 }); yield* wait(30); W.zones.push({ shape: s, life: 480, slow: 0.2, status: 'blind', dur: 60, col: '#05080c', alpha: 0.6, owner: null }); yield* rec(b, 40); } },
    { id: 'rage', name: 'Sóng siêu âm, lao húc, quật xúc tu', tier: 3, sig: true, armor: true, range: [0, 99], w: 0,
      fn: function* (b) {
        yield* tele(b, ring(b.x, b.y, 0.5, 3), 60, 3);
        let rr = 0; const cx = b.x, cy = b.y;
        rawHit(b, () => ring(cx, cy, Math.max(0, rr - 1), rr + 1), 10, 60, { tier: 3, knock: 0, status: 'blind', dur: part(b, 'fin').broken ? 180 : 360 });
        b.neon = true; shake(12);
        for (let i = 0; i < 60; i++) { rr = i * 0.6; if (i % 6 === 0) ringFx(cx, cy, rr + 1, '#3fe0c8', 10, 3); yield; }
        for (let k = 0; k < 3; k++) {
          const a = angTo(b.x, b.y, P.x, P.y); b.dir = a; const len = Math.min(40, rayLen(b.x, b.y, a, 40) + 1);
          yield* tele(b, rect(b.x, b.y, a, len, 6), k === 0 ? 54 : 40, k === 0 ? 3 : 2);
          yield* charge(b, a, len, Math.max(12, Math.round((len / 40) * 30)), 30, 3, { front: 2, stopAtWall: true });
        }
        if (!(part(b, 'tentL').gone && part(b, 'tentR').gone)) {
          for (let k = 0; k < 4; k++) { const s = ring(b.x, b.y, 4, 10); yield* tele(b, s, k === 0 ? 40 : 20, 2); hit(b, s, 15, 6, { knock: 2 }); ringFx(b.x, b.y, 10, '#3fe0c8', 14, 5); yield* wait(6); }
        }
        b.neon = false; yield* rec(b, 150);
      } },
  ],
};
function spawnCoral(x, y) {
  addObstacle({ x, y, r: 0.8, kind: 'coral', hp: 100, col: '#ff6ad5', solid: true, blocksProj: true, light: 5,
    onBreak(o) {
      ringFx(o.x, o.y, 10, '#ffffff', 30, 6); W.flash = 30; burst(o.x, o.y, '#ff9ae0', 24, 8, 0.5, 30);
      const b = W.boss;
      if (b && b.hidden && !b.dead && dist(b.x, b.y, o.x, o.y) < 10) { W.decoy = null; floatText(b.x, b.y, 'LỘ HÌNH!', '#7affe0', 22, 4); topple(b, true); }
      later(null, 2400, () => spawnCoral(x, y));
    } });
}
