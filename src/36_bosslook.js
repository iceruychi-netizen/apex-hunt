// =====================================================================
//  DIỆN MẠO BOSS: viền ngược sáng màu riêng, độ tương phản, bóng loáng,
//  nhịp phát sáng — truyền vào shader mỗi lần vẽ boss.
// =====================================================================
const BOSS_LOOK = {
  sylvaroth: { rim2: [0.2, 0.32, 0.1], punch: 0.3, gloss: 0.08, pulse: 1.0 },
  karkadonn: { rim2: [0.52, 0.34, 0.12], punch: 0.3, gloss: 0.5, pulse: 0.8 },
  glaciavern: { rim2: [0.26, 0.5, 0.72], punch: 0.26, gloss: 0.55, pulse: 0.9 },
  ignis: { rim2: [0.5, 0.17, 0.04], punch: 0.3, gloss: 0.42, pulse: 1.3 },
  thalassor: { rim2: [0.08, 0.5, 0.52], punch: 0.3, gloss: 0.45, pulse: 1.3 },
  ape: { rim2: [0.3, 0.42, 0.16], punch: 0.32, gloss: 0.12, pulse: 0.8 },
  centipede: { rim2: [0.56, 0.36, 0.12], punch: 0.3, gloss: 0.6, pulse: 0.8 },
  wolf: { rim2: [0.3, 0.55, 0.78], punch: 0.26, gloss: 0.32, pulse: 1.0 },
  turtle: { rim2: [0.72, 0.28, 0.06], punch: 0.32, gloss: 0.28, pulse: 1.1 },
  eel: { rim2: [0.36, 0.62, 0.22], punch: 0.26, gloss: 0.5, pulse: 1.4 },
};
const MOB_RIM = { forest: [0.16, 0.24, 0.1], desert: [0.3, 0.2, 0.08], ice: [0.16, 0.3, 0.42], volcano: [0.42, 0.16, 0.04], ocean: [0.05, 0.3, 0.3] };
function bossLook(b) {
  const L = BOSS_LOOK[b.key]; if (!L) return null;
  if (!b.enraged) return L;
  const r = L.rim2;
  return Object.assign({}, L, { rim2: [r[0] * 0.5 + 0.45, r[1] * 0.5 + 0.06, r[2] * 0.5], pulse: L.pulse * 1.6, punch: L.punch + 0.06 });
}
// ---------- hào quang hạt quanh boss: bào tử, cát, bông tuyết, tàn lửa, bọt phát quang ----------
const BOSS_AURA = {
  sylvaroth: [['leaf', '#7ad04a', false], ['petal', '#ff9ae0', true], ['sq', '#9affb0', true]],
  ape: [['leaf', '#6fb04a', false], ['sq', '#c8ff8a', true]],
  karkadonn: [['rock', '#b08a58', false], ['sq', '#ecd09a', false]],
  centipede: [['sq', '#e8c890', false], ['rock', '#a8844e', false]],
  glaciavern: [['snow', '#eefbff', true], ['shard', '#9fe0ff', true]],
  wolf: [['snow', '#eefbff', true], ['shard', '#bfeaff', true]],
  ignis: [['ember', '#ffb040', true], ['ember', '#ff5a1a', true]],
  turtle: [['ember', '#ff9a3a', true], ['sq', '#ffd070', true]],
  thalassor: [['sq', '#7affe0', true], ['drop', '#5ac8ff', true]],
  eel: [['zap', '#e8ff5a', true], ['sq', '#c8ff9a', true]],
};
function bossAura(b) {
  const A = BOSS_AURA[b.key]; if (!A || b.dead || b.hidden || b.offscreen || b.burrow || typeof pxPart !== 'function') return;
  const rate = b.enraged ? 1 : 2; if (W.time % rate) return;
  const ps = b.parts.filter((p) => partActive(b, p) && p.vis !== 'none'); if (!ps.length) return;
  const p = ps[(Math.random() * ps.length) | 0], q = vPos(b, p), a = Math.random() * TAU, d = Math.random() * p.r * 0.9;
  const [sh, col, add] = A[(Math.random() * A.length) | 0];
  const heavy = sh === 'rock' || sh === 'drop';
  pxPart(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d * 0.7, q.z + (Math.random() - 0.3) * p.r, rand(-0.35, 0.35), rand(-0.25, 0.25), heavy ? rand(0.3, 0.8) : rand(0.7, 1.5), col, rand(36, 70), 1, sh, add, heavy ? 6 : sh === 'leaf' || sh === 'petal' ? 1.2 : 0);
}
const _drawBossStatusA = drawBossStatus;
drawBossStatus = function (b) { _drawBossStatusA(b); try { bossAura(b); } catch (e) { } };
