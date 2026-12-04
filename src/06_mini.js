// =====================================================================
//  5 MINI-BOSS — màn 10 (GDD mục 6). 2 pha, đổi pha ở 50% HP.
// =====================================================================

// 6.1 MỘC GIÁP HẦU
BOSSDEF.ape = {
  name: 'Mộc Giáp Hầu', en: 'Mossback Ape', map: 0, apex: false, hp: 2000, col: '#4a5a3a', blood: '#b6ff7a',
  speed: 3.6, turn: 0.07, pref: 3, bodyR: 1.5, startDir: -Math.PI / 2,
  parts: [
    { id: 'face', name: 'Mặt', off: [1.1, 0], r: 0.75, h: 2.9, lean: 0.8, head: true, hz: HZ(1.5, 1.5, 1.2), el: EL(1.3, 0.8, 1.0, 0.6), col: '#8a6a50' },
    { id: 'body', name: 'Thân', off: [0, 0], r: 1.5, h: 2.0, solid: true, hz: HZ(1.0, 1.0, 1.0), el: EL(1.2, 0.8, 1.0, 0.6) },
    { id: 'back', name: 'Lớp rêu lưng', off: [-0.7, 0], r: 1.2, h: 3.0, brk: 0.15, mat: MINI_MATS[0], hz: HZ(0.6, 0.6, 0.6), hzBroken: HZ(1.0, 1.0, 1.0), el: EL(1.3, 0.8, 1.0, 0.6), col: '#5e8a3a', brokenCol: '#4a3a2a', noShadow: true },
    { id: 'armL', name: 'Tay trái', off: [1.0, -1.7], r: 0.8, h: 1.2, lean: 1.2, hz: HZ(1.5, 1.4, 1.3), el: EL(1.3, 0.8, 1.0, 0.6), col: '#3e4a30' },
    { id: 'armR', name: 'Tay phải', off: [1.0, 1.7], r: 0.8, h: 1.2, lean: 1.2, hz: HZ(1.5, 1.4, 1.3), el: EL(1.3, 0.8, 1.0, 0.6), col: '#3e4a30' },
    { id: 'legL', name: 'Chân', off: [-0.8, -0.9], r: 0.6, h: 0.5, leg: true, hz: HZ(1.0, 1.0, 1.0), el: EL(1.2, 0.8, 1.0, 0.6) },
    { id: 'legR', name: 'Chân', off: [-0.8, 0.9], r: 0.6, h: 0.5, leg: true, hz: HZ(1.0, 1.0, 1.0), el: EL(1.2, 0.8, 1.0, 0.6) },
  ],
  moves: [
    { id: 'slap', name: 'Vả tay', tier: 1, range: [0, 4.5], arc: 'front', w: 30,
      fn: function* (b) { yield* windT1(b, 24); yield* strike(b, cone(b.x, b.y, b.dir, 100 * DEG, 3 + 1.5), 10, 8, { tier: 1 }); yield* rec(b, 26); } },
    { id: 'rock', name: 'Ném đá rêu', tier: 2, range: [6, 16], w: 26,
      fn: function* (b) {
        b.dir = angTo(b.x, b.y, P.x, P.y);
        const t = { x: P.x, y: P.y }; const d = dist(b.x, b.y, t.x, t.y); const travel = Math.round((d / 12) * 60);
        const mud = !part(b, 'back').broken;
        decal(b, circ(t.x, t.y, 1.4), teleF(b, 36, 2) + travel, 2);
        if (mud) decal(b, circ(t.x, t.y, 3), teleF(b, 36, 2) + travel, 1, { faint: true });
        for (let i = 0; i < teleF(b, 36, 2); i++) { b.lean = -0.6 * (i / 36); yield; }
        b.lean = 0.5;
        const a = angTo(b.x, b.y, t.x, t.y);
        W.projs.push({ x: b.x, y: b.y, vx: Math.cos(a) * 12, vy: Math.sin(a) * 12, r: 0.6, pct: 0, life: travel, col: '#6a7a4a', noHit: true, ghost: true, big: true,
          onEnd: () => { rawHit(b, circ(t.x, t.y, 1.4), 15, 5); burst(t.x, t.y, '#6a5a3a', 14, 5, 0.3, 24); if (mud) W.zones.push({ shape: circ(t.x, t.y, 3), life: 360, slow: 0.4, col: '#5a4a2a', alpha: 0.45, kind: 'mud' }); } });
        yield* rec(b, 40);
      } },
    { id: 'pound', name: 'Đập đất liên hoàn', tier: 2, range: [0, 9], arc: 'front', w: 26,
      fn: function* (b) {
        const n = b.phase >= 2 ? 4 : 3; const lens = [5, 7, 9, 9];
        for (let k = 0; k < n; k++) {
          const f = k === 0 ? 40 : 22; const s0 = cone(b.x, b.y, b.dir, 60 * DEG, lens[k]);
          const ff = teleF(b, f, 2);
          const dd = decal(b, s0, ff, 2);
          for (let i = 0; i < ff; i++) { const before = b.dir; turnTo(b, P.x, P.y, (30 * DEG) / ff); dd.shape = cone(b.x, b.y, b.dir, 60 * DEG, lens[k]); b.lean = -0.5 * (i / ff); yield; }
          b.lean = 0.6; shake(6);
          yield* strike(b, cone(b.x, b.y, b.dir, 60 * DEG, lens[k]), 14, 6);
        }
        yield* rec(b, 60);
      } },
    { id: 'swing', name: 'Đu dây lao ngang sân', tier: 2, phase: 2, range: [0, 60], w: 18, cd: 420,
      fn: function* (b) {
        const sx = b.x < 0 ? -W.aw / 2 + 2 : W.aw / 2 - 2; const dir = sx < 0 ? 0 : Math.PI; const y = clamp(P.y, -W.ah / 2 + 2, W.ah / 2 - 2);
        for (let i = 0; i < 20; i++) { b.x = lerp(b.x, sx, 0.2); b.y = lerp(b.y, y, 0.2); b.z = Math.sin((i / 20) * Math.PI) * 2; yield; }
        b.z = 0; b.dir = dir;
        yield* tele(b, rect(sx, y, dir, W.aw - 4, 3), 48, 2);
        yield* charge(b, dir, W.aw - 4, 30, 22, 1.8, { front: 0.5 });
        yield* rec(b, 50);
      } },
  ],
};

// 6.2 SA ĐỊA TRÙNG — thân đốt
BOSSDEF.centipede = {
  name: 'Sa Địa Trùng', en: 'Sand Centipede', map: 1, apex: false, hp: 3400, col: '#b08a40', blood: '#e0c070',
  speed: 5.0, turn: 0.05, pref: 5, bodyR: 1.0, chain: { n: 12, sp: 1.25 }, startDir: -Math.PI / 2,
  parts: (() => {
    const a = [
      { id: 'head', name: 'Đầu', seg: 0, r: 0.95, h: 0.9, head: true, hz: HZ(0.6, 0.6, 0.6), el: EL(1, 1.3, 1, 0.8), col: '#7a5a2a' },
      { id: 'jaw', name: 'Càng hàm', seg: 0, r: 0.6, h: 0.6, brk: 0.15, mat: MINI_MATS[1], hz: HZ(1.0, 1.0, 1.0), el: EL(1, 1.3, 1, 0.8), col: '#d9b27a', noShadow: true },
    ];
    for (let i = 1; i < 12; i++) a.push({ id: 's' + i, name: i % 2 === 0 ? 'Khớp thân' : 'Giáp thân', seg: i, r: i === 11 ? 0.6 : 0.85 - i * 0.015, h: 0.7, hz: i % 2 === 0 ? HZ(1.4, 1.4, 1.4) : HZ(0.8, 0.8, 0.8), el: EL(1, 1.3, 1, 0.8), col: i % 2 === 0 ? '#c9a25b' : '#9a7a38' });
    return a;
  })(),
  drawBurrow(b) {
    const [x, y] = W2S(b.x, b.y);
    ctx.fillStyle = '#7a5a2a'; ctx.beginPath(); ctx.moveTo(x, y - 28); ctx.lineTo(x - 12 * Math.cos(b.dir), y + 4); ctx.lineTo(x + 12 * Math.cos(b.dir), y + 4); ctx.closePath(); ctx.fill();
    if (b.t % 3 === 0) burst(b.x, b.y, '#d9b27a', 2, 3, 0.2, 18);
  },
  drawExtra(b) { if (!part(b, 'jaw').broken) { const h = pp(b, 'head'); for (const s of [-0.6, 0.6]) { const tip = { x: h.x + Math.cos(b.dir + s) * 1.4, y: h.y + Math.sin(b.dir + s) * 1.4 }; const [x0, y0] = W2S(h.x, h.y, h.z), [x1, y1] = W2S(tip.x, tip.y, h.z); ctx.strokeStyle = '#f0d9a0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); } } },
  moves: [
    { id: 'bite', name: 'Cắn hàm lưỡi hái', tier: 1, range: [0, 5], arc: 'front', w: 28,
      fn: function* (b) { yield* windT1(b, 26, 0.08); const ang = (part(b, 'jaw').broken ? 60 : 90) * DEG; yield* strike(b, cone(b.x, b.y, b.dir, ang, 4), 12, 8, { tier: 1 }); yield* rec(b, 30); } },
    { id: 'burrow', name: 'Độn thổ lao thẳng', tier: 2, range: [0, 60], w: 28, cd: 240,
      fn: function* (b) {
        const times = b.phase >= 2 ? 2 : 1;
        for (let k = 0; k < times; k++) {
          for (let i = 0; i < 40; i++) { moveBoss(b, b.dir, 3 / 60); if (i === 39) b.burrow = true; yield; }
          for (let i = 0; i < 90; i++) { turnTo(b, P.x, P.y, 0.08); moveBoss(b, b.dir, 6 / 60); if (!onScreen(b.x, b.y, 0) && i % 20 === 0) W.edgeCues.push({ x: b.x, y: b.y, t: 0, life: 22 }); if (dist(b.x, b.y, P.x, P.y) < 3) break; yield; }
          b.dir = angTo(b.x, b.y, P.x, P.y); const a = b.dir;
          if (!onScreen(b.x, b.y, 0)) W.edgeCues.push({ x: b.x, y: b.y, t: 0, life: 60 });
          yield* tele(b, rect(b.x, b.y, a, 14, 2), 36, 2);
          b.burrow = false; initTrail(b);
          yield* charge(b, a, 14, 20, 22, 1.4, { front: 0.5 });
          yield* rec(b, 70);
        }
      } },
    { id: 'spray', name: 'Phun cát quét ngang', tier: 2, range: [0, 12], arc: 'front', w: 22,
      fn: function* (b) {
        const sign = Math.random() < 0.5 ? 1 : -1; const start = b.dir - (sign * 60 * DEG);
        yield* tele(b, cone(b.x, b.y, b.dir, 120 * DEG, 12), 44, 2, { arrow: { from: start, to: start + sign * 120 * DEG, x: b.x, y: b.y, r: 6 } });
        let ang = start;
        hit(b, () => rect(b.x, b.y, ang, 12, 1.6), 8, 50, { tick: 10, max: 3, knock: 0.6 });
        for (let i = 0; i < 50; i++) { ang = start + (sign * 120 * DEG * i) / 50; if (i % 2 === 0) burst(b.x + Math.cos(ang) * rand(2, 12), b.y + Math.sin(ang) * rand(2, 12), '#e0c070', 1, 2, 0.4, 14); yield; }
        yield* rec(b, 50);
      } },
    { id: 'vortex', name: 'Cuộn tròn vòng xoáy cát lún', tier: 2, phase: 2, range: [0, 14], w: 20, cd: 480,
      fn: function* (b) {
        b.coil = true;
        yield* tele(b, circ(b.x, b.y, 9), 50, 2);
        const z = { shape: circ(b.x, b.y, 9), pull: 2.5, cx: b.x, cy: b.y, life: 180, col: '#c9a25b', alpha: 0.25, owner: b };
        W.zones.push(z);
        hit(b, circ(b.x, b.y, 2), 25, 180, { tick: 60, max: 3, knock: 1.5 });
        for (let i = 0; i < 6; i++) { const q = rndNear(b.x, b.y, 9); later(b, i * 25, () => { decal(b, circ(q.x, q.y, 1.2), 30, 2); later(b, 30, () => { rawHit(b, circ(q.x, q.y, 1.2), 10, 4); burst(q.x, q.y, '#9a7a38', 8, 4, 0.5, 18); }); }); }
        for (let i = 0; i < 180; i++) { b.dir += 0.06; yield; }
        b.coil = false; yield* rec(b, 80);
      } },
  ],
};

// 6.3 BĂNG NHA LANG VƯƠNG
BOSSDEF.wolf = {
  name: 'Băng Nha Lang Vương', en: 'Frostfang Alpha', map: 2, apex: false, hp: 4400, col: '#e6eef6', blood: '#bfe6ff',
  speed: 5.5, turn: 0.08, pref: 3, bodyR: 1.2, startDir: -Math.PI / 2,
  parts: [
    { id: 'head', name: 'Đầu', off: [2.4, 0], r: 0.8, h: 2.2, lean: 1, head: true, hz: HZ(1.4, 1.4, 1.3), el: EL(1.4, 0.3, 1.0, 0.8), col: '#f4f8fc' },
    { id: 'body', name: 'Thân', off: [0.2, 0], r: 1.2, h: 1.75, solid: true, hz: HZ(1.0, 1.0, 1.0), el: EL(1.3, 0.3, 1.0, 0.8) },
    { id: 'crystal', name: 'Tinh thể lưng', off: [0.2, 0], r: 0.9, h: 3.0, brk: 0.15, mat: MINI_MATS[2], hz: HZ(0.5, 0.5, 0.5), el: EL(1.0, 0.1, 0.8, 0.5), col: '#7fc7f0', glow: '#9fe3ff', glowWhen: (b) => !part(b, 'crystal').broken, noShadow: true },
    { id: 'legFL', name: 'Chân trước', off: [1.2, -0.8], r: 0.5, h: 0.5, leg: true, hz: HZ(1.0, 1.0, 1.0), el: EL(1.3, 0.3, 1.0, 0.8), col: '#cfe0ee' },
    { id: 'legFR', name: 'Chân trước', off: [1.2, 0.8], r: 0.5, h: 0.5, leg: true, hz: HZ(1.0, 1.0, 1.0), el: EL(1.3, 0.3, 1.0, 0.8), col: '#cfe0ee' },
    { id: 'legBL', name: 'Chân sau', off: [-1.1, -0.8], r: 0.55, h: 0.6, leg: true, hz: HZ(1.4, 1.4, 1.3), el: EL(1.3, 0.3, 1.0, 0.8) },
    { id: 'legBR', name: 'Chân sau', off: [-1.1, 0.8], r: 0.55, h: 0.6, leg: true, hz: HZ(1.4, 1.4, 1.3), el: EL(1.3, 0.3, 1.0, 0.8) },
    { id: 'tail', name: 'Đuôi', off: [-2.3, 0], r: 0.55, h: 1.7, tail: true, hz: HZ(1.0, 1.0, 1.0), el: EL(1.3, 0.3, 1.0, 0.8) },
  ],
  moves: [
    { id: 'claw', name: 'Cào ngang', tier: 1, range: [0, 5], arc: 'front', w: 28,
      fn: function* (b) { yield* windT1(b, 22); const o = fwd(b, 1); yield* strike(b, cone(o.x, o.y, b.dir, 120 * DEG, 3.5), 10, 8, { tier: 1 }); yield* rec(b, 26); } },
    { id: 'pounce', name: 'Nhảy lùi rồi vồ cắn', tier: 2, range: [0, 14], w: 28,
      fn: function* (b) {
        const n = b.phase >= 2 ? 3 : 2;
        for (let i = 0; i < 20; i++) { moveBoss(b, b.dir + Math.PI, 3 / 20); b.z = Math.sin((i / 20) * Math.PI) * 0.8; yield; }
        b.z = 0;
        for (let k = 0; k < n; k++) {
          const a = angTo(b.x, b.y, P.x, P.y); b.dir = a;
          const o = { x: b.x, y: b.y };
          yield* tele(b, rect(o.x, o.y, a, 8, 2), k === 0 ? 30 : 18, 2);
          yield* charge(b, a, 7, 10, 16, 1.3, { front: 1.5 });
          W.zones.push({ shape: rect(o.x, o.y, a, 8, 1.5), life: 480, ice: true, col: '#e8f8ff', alpha: 0.45, kind: 'icefloor' });
        }
        yield* rec(b, 45);
      } },
    { id: 'howl', name: 'Hú triệu hồi', tier: 0, range: [0, 60], w: 18, cd: 1800, fragile: true,
      when: () => W.mobs.filter((m) => m.hp > 0 && m.summon).length < 3,
      fn: function* (b) {
        b.mem.fragileOn = true; floatText(b.x, b.y, 'Aúuuu!', '#bfe6ff', 18, 3);
        for (let i = 0; i < 60; i++) { b.lean = -0.4; if (i % 12 === 0) ringFx(b.x, b.y, 3, '#bfe6ff', 12, 3); yield; }
        b.mem.fragileOn = false; b.lean = 0;
        const alive = W.mobs.filter((m) => m.hp > 0 && m.summon).length;
        for (let i = 0; i < 3 - alive; i++) { const q = rndNear(b.x, b.y, 4); const m = makeMob(2, 0, false, q.x, q.y, false); m.hp = m.maxHp = b.phase >= 2 ? 240 : 120; m.summon = true; m.armored = b.phase >= 2; m.r = 0.45; W.mobs.push(m); burst(q.x, q.y, '#ffffff', 12, 4, 0.5, 24); }
        yield* rec(b, 20);
      } },
    { id: 'rain', name: 'Vẩy lưng mưa gai băng', tier: 2, range: [0, 14], w: 22,
      fn: function* (b) {
        const n = part(b, 'crystal').broken ? 8 : 16;
        yield* tele(b, ring(b.x, b.y, 2, 14), 40, 2);
        for (let wv = 0; wv < 2; wv++) {
          for (let i = 0; i < n; i++) { const a = (i * TAU) / n + (wv ? Math.PI / n : 0); W.projs.push({ x: b.x + Math.cos(a) * 2, y: b.y + Math.sin(a) * 2, vx: Math.cos(a) * 10, vy: Math.sin(a) * 10, r: 0.3, pct: 9, life: 72, col: '#bfe6ff', status: 'frost', frost: 15, owner: b }); }
          yield* wait(20);
        }
        yield* rec(b, 50);
      } },
  ],
};

// 6.4 DUNG NHAM CỰ QUY
BOSSDEF.turtle = {
  name: 'Dung Nham Cự Quy', en: 'Magma Tortoise', map: 3, apex: false, hp: 5600, col: '#4a3a34', blood: '#ff9a4a',
  speed: 2.4, turn: 0.04, pref: 4, bodyR: 3.0, startDir: -Math.PI / 2,
  parts: [
    { id: 'head', name: 'Đầu', off: [3.6, 0], r: 0.8, h: 1.0, lean: 1, head: true, hz: HZ(1.5, 1.5, 1.3), el: EL(0, 1.0, 0.8, 1.4), col: '#6a4a3a', hideWhenFlip: true },
    { id: 'shell', name: 'Mai', off: [0, 0], r: 3.0, h: 1.4, solid: true, hz: HZ(0.3, 0.3, 0.3), el: EL(0, 0.5, 0.4, 0.8), col: '#3a2c28' },
    { id: 'crater', name: 'Miệng núi lửa', off: [-0.3, 0], r: 1.1, h: 2.6, brk: 0.15, mat: MINI_MATS[3], hz: HZ(0.3, 0.3, 0.3), hzBroken: HZ(0.6, 0.6, 0.6), el: EL(0, 1.0, 0.8, 1.2), col: '#5a2a1a', glow: '#ff6a1a', glowWhen: (b) => !part(b, 'crater').broken, noShadow: true },
    { id: 'belly', name: 'Bụng', off: [0, 0], r: 2.2, h: 1.6, flipOnly: true, hz: HZ(1.5, 1.5, 1.5), el: EL(0, 1.0, 0.8, 1.5), col: '#c8a070' },
    { id: 'legFL', name: 'Chân', off: [2.0, -2.4], r: 0.8, h: 0.5, leg: true, hz: HZ(1.5, 1.5, 1.3), el: EL(0, 1.0, 0.8, 1.4), col: '#6a3a2a', hideWhenFlip: true },
    { id: 'legFR', name: 'Chân', off: [2.0, 2.4], r: 0.8, h: 0.5, leg: true, hz: HZ(1.5, 1.5, 1.3), el: EL(0, 1.0, 0.8, 1.4), col: '#6a3a2a', hideWhenFlip: true },
    { id: 'legBL', name: 'Chân', off: [-2.0, -2.4], r: 0.8, h: 0.5, leg: true, hz: HZ(1.5, 1.5, 1.3), el: EL(0, 1.0, 0.8, 1.4), col: '#6a3a2a', hideWhenFlip: true },
    { id: 'legBR', name: 'Chân', off: [-2.0, 2.4], r: 0.8, h: 0.5, leg: true, hz: HZ(1.5, 1.5, 1.3), el: EL(0, 1.0, 0.8, 1.4), col: '#6a3a2a', hideWhenFlip: true },
  ],
  onReset(b) { b.flipped = false; b.mem.roll = false; },
  moves: [
    { id: 'butt', name: 'Húc đầu', tier: 1, range: [0, 6.5], arc: 'front', w: 30,
      fn: function* (b) { yield* windT1(b, 26); const h = pp(b, 'head'); yield* strike(b, cone(h.x, h.y, b.dir, 70 * DEG, 3), 12, 8, { tier: 1 }); yield* rec(b, 30); } },
    { id: 'lava', name: 'Phun cầu dung nham', tier: 2, range: [0, 40], w: 26,
      fn: function* (b) {
        const n = part(b, 'crater').broken ? 3 : b.phase >= 2 ? 7 : 5;
        for (let i = 0; i < 40; i++) { b.lean = -0.3; if (i % 8 === 0) burst(b.x, b.y, '#ff8a2e', 3, 2, 3, 20); yield; }
        b.lean = 0;
        const pts = [{ x: P.x, y: P.y }]; for (let i = 1; i < n; i++) pts.push(rndNear(P.x, P.y, 7));
        pts.forEach((q) => { decal(b, circ(q.x, q.y, 2), 50, 2); later(b, 50, () => { rawHit(b, circ(q.x, q.y, 2), 20, 5, { status: 'burn' }); fireZone(q.x, q.y, 2, 300, 4, null); burst(q.x, q.y, '#ff8a2e', 12, 5, 2, 24); }); });
        yield* wait(50); yield* rec(b, 40);
      } },
    { id: 'roll', name: 'Thu chi xoay nảy tường', tier: 2, range: [0, 40], w: 22, cd: 360,
      fn: function* (b) {
        const bounces = b.phase >= 2 ? 4 : 3; b.mem.roll = true;
        let a = angTo(b.x, b.y, P.x, P.y); b.dir = a;
        yield* tele(b, rect(b.x, b.y, a, 12, 4), 45, 2);
        const h = hit(b, () => circ(b.x, b.y, 2.8), 22, 9999, { knock: 3 });
        let n = 0;
        while (n <= bounces) {
          const wall = moveBoss(b, a, 8 / 60); b.spin += 0.3;
          if (wall) {
            n++; if (n > bounces) break;
            a = angTo(b.x, b.y, P.x, P.y) + rand(-0.3, 0.3);
            const dd = decal(b, rect(b.x, b.y, a, 10, 4), 20, 2);
            for (let i = 0; i < 20; i++) { b.spin += 0.3; yield; }
          }
          yield;
        }
        if (h) h.life = 0;
        b.spin = 0; b.mem.roll = false; b.flipped = true; floatText(b.x, b.y, 'Lật ngửa!', '#ffd34a', 18, 3);
        for (let i = 0; i < 120; i++) yield;
        b.flipped = false; yield* rec(b, 20);
      } },
    { id: 'steam', name: 'Xả hơi lưu huỳnh', tier: 1, range: [0, 4.5], w: 22, cd: 240,
      fn: function* (b) { yield* windT1(b, 24, 0); yield* strike(b, circ(b.x, b.y, 4 + 0.5), 8, 30, { tier: 1, status: 'burn', knock: 5 }); ringFx(b.x, b.y, 4.5, '#e0c040', 20, 5); yield* rec(b, 30); } },
  ],
};

// 6.5 LÔI ĐIỆN HẢI XÀ — thân đốt
BOSSDEF.eel = {
  name: 'Lôi Điện Hải Xà', en: 'Thunder Eel', map: 4, apex: false, hp: 6900, col: '#123a4a', blood: '#ffe24a',
  speed: 6.0, turn: 0.06, pref: 6, bodyR: 1.0, chain: { n: 14, sp: 1.3 }, startDir: -Math.PI / 2,
  parts: (() => {
    const a = [{ id: 'head', name: 'Đầu', seg: 0, r: 0.9, h: 0.9, head: true, hz: HZ(1.4, 1.4, 1.3), el: EL(1, 1.3, 0.3, 0.6), col: '#1a5068' }];
    for (let i = 1; i < 14; i++) {
      if (i === 5) a.push({ id: 'organ', name: 'Cơ quan phát điện', seg: 5, r: 0.85, h: 0.8, brk: 0.15, mat: MINI_MATS[4], hz: HZ(1.2, 1.2, 1.2), el: EL(1, 1.3, 0.3, 0.6), col: '#2a6a50', glow: '#ffe24a', glowWhen: (b) => !part(b, 'organ').broken });
      else a.push({ id: 's' + i, name: i === 13 ? 'Đuôi' : 'Thân', seg: i, r: i >= 12 ? 0.55 : 0.8 - i * 0.012, h: 0.7, hz: i >= 12 ? HZ(0.7, 0.7, 0.7) : HZ(1.0, 1.0, 1.0), el: EL(1, 1.3, 0.3, 0.6), col: i % 3 === 0 ? '#1d6278' : '#123a4a', glow: i % 3 === 0 ? '#ffe24a' : null, glowWhen: () => true });
    }
    return a;
  })(),
  moves: [
    { id: 'bite', name: 'Cắn lao ngắn', tier: 1, range: [0, 6], arc: 'front', w: 28,
      fn: function* (b) { yield* windT1(b, 24, 0.08); const a = b.dir; yield* charge(b, a, 3, 10, 12, 1.0, { front: 1, tier: 1 }); yield* rec(b, 30); } },
    { id: 'zigzag', name: 'Uốn lượn lao nhanh', tier: 2, range: [4, 60], w: 26,
      fn: function* (b) {
        const pts = []; let cx = b.x, cy = b.y;
        const a0 = angTo(b.x, b.y, P.x, P.y), L = Math.min(dist(b.x, b.y, P.x, P.y) + 4, 18);
        for (let i = 1; i <= 3; i++) { const t = (L * i) / 3, off = (i === 3 ? 0 : i % 2 ? 3 : -3); const x = b.x + Math.cos(a0) * t - Math.sin(a0) * off, y = b.y + Math.sin(a0) * t + Math.cos(a0) * off; pts.push({ x: clamp(x, -W.aw / 2 + 1.5, W.aw / 2 - 1.5), y: clamp(y, -W.ah / 2 + 1.5, W.ah / 2 - 1.5) }); }
        const segs = []; let px = b.x, py = b.y; for (const q of pts) { segs.push(rect(px, py, angTo(px, py, q.x, q.y), dist(px, py, q.x, q.y), 2.5)); px = q.x; py = q.y; }
        yield* tele(b, multi(...segs), 36, 2);
        const h = hit(b, () => circ(b.x, b.y, 1.4), 18, 60, { knock: 2 });
        let elec = 0;
        for (const s of segs) {
          const steps = 20;
          for (let i = 0; i < steps; i++) { b.dir = s.dir; moveBoss(b, s.dir, s.len / steps); yield; }
          W.zones.push({ shape: s, life: 240, pct: 6, tick: 30, col: '#ffe24a', alpha: 0.25, kind: 'elec', owner: null, onTick() { const now = W.time; P.elec = (P.elec || []).filter((t) => now - t < 100); P.elec.push(now); if (P.elec.length >= 3) { P.elec = []; addStatus('para', 45); } } });
        }
        yield* rec(b, 40);
      } },
    { id: 'orbs', name: '3 cầu sấm đuổi', tier: 2, range: [0, 40], w: 22, cd: 300,
      fn: function* (b) {
        const n = part(b, 'organ').broken ? 2 : b.phase >= 2 ? 4 : 3;
        for (let i = 0; i < 30; i++) { b.coil = true; yield; } b.coil = false;
        for (let i = 0; i < n; i++) {
          const a = b.dir + (i - (n - 1) / 2) * 0.6;
          W.projs.push({ x: b.x, y: b.y, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, r: 0.5, pct: 0, life: 9999, col: '#ffe24a', noHit: true, glow: true, age: 0, fuse: -1, orb: true,
            update(pr) {
              pr.age++;
              if (pr.fuse < 0) {
                const a2 = angTo(pr.x, pr.y, P.x, P.y), cur = Math.atan2(pr.vy, pr.vx), na = cur + clamp(angDiff(cur, a2), -0.05, 0.05);
                pr.vx = Math.cos(na) * 4; pr.vy = Math.sin(na) * 4; pr.x += pr.vx / 60; pr.y += pr.vy / 60;
                if (dist(pr.x, pr.y, P.x, P.y) < 1 || pr.age >= 240) { pr.fuse = 30; W.decals.push({ shape: circ(pr.x, pr.y, 2.5), t: 0, dur: 30, tier: 2, owner: null }); }
              } else { pr.fuse--; if (pr.fuse === 0) { rawHit(null, circ(pr.x, pr.y, 2.5), 15, 5, { knock: 2 }); ringFx(pr.x, pr.y, 2.5, '#ffe24a', 16, 5); pr.life = 0; } }
            } });
        }
        yield* rec(b, 30);
      } },
    { id: 'rings', name: 'Cuộn mình phóng vòng điện', tier: 3, range: [0, 14], w: 18, cd: 540, armor: true,
      fn: function* (b) {
        const n = part(b, 'organ').broken ? 2 : 3; const spd = (b.phase >= 2 ? 10 : 8) / 60;
        b.coil = true;
        yield* tele(b, ring(b.x, b.y, 0.5, 14), 60, 3);
        const cx = b.x, cy = b.y;
        for (let k = 0; k < n; k++) {
          const t0 = W.time, life = Math.ceil(14 / spd);
          rawHit(b, () => { const r = (W.time - t0) * spd; return ring(cx, cy, Math.max(0, r - 0.5), r + 0.5); }, 30, life, { tier: 3, status: 'para', knock: 1 });
          W.fx.push({ k: 'eRing', x: cx, y: cy, spd, t: 0, life });
          yield* wait(40);
        }
        yield* wait(Math.ceil(14 / spd) - 40);
        b.coil = false; yield* rec(b, 90);
      } },
  ],
};
