import sys, json, os, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
SHOTS = ROOT / 'shots'
from playwright.sync_api import sync_playwright

BOT = r"""
(args) => {
  const [mapIdx, jump, ticks, weapon] = args;
  DEBUG.god = true; DEBUG.chest = true; DEBUG.dmgMul = args[4] || 3;
  SAVE.unlocked = 5; SAVE.equip.weapon = weapon;
  startRun(mapIdx, jump);
  const log = { moves: {}, states: {}, broken: [], errors: [] };
  let t = 0;
  for (let i = 0; i < ticks; i++) {
    if (SCENE !== 'game') break;
    if (PAUSED) { if (UI.el.querySelector('.tal')) { UI.el.querySelector('.tal').click(); } else break; }
    const b = W.boss;
    // bot: tiến tới mục tiêu, đánh, lướt ngẫu nhiên
    let tx = 0, ty = 0;
    const alive = W.mobs.filter(m => m.hp > 0);
    if (b && !b.dead) { const hp = b.parts.find(p => p.head) || b.parts[0]; const q = partPos(b, hp); tx = q.x; ty = q.y; }
    else if (alive.length) { tx = alive[0].x; ty = alive[0].y; }
    else if (W.chest && !W.chest.open) { tx = W.chest.x; ty = W.chest.y + 1.2; input.pressed.KeyF = true; }
    else if (W.portal) { tx = W.portal.x; ty = W.portal.y; }
    const d = Math.hypot(tx - P.x, ty - P.y);
    const want = weapon === 'bw' ? 7 : 1.8;
    input.keys = {}; if (!(W.chest && !W.chest.open)) delete input.pressed.KeyF;
    if (d > want) { if (tx > P.x + 0.3) input.keys.KeyD = true; if (tx < P.x - 0.3) input.keys.KeyA = true; if (ty > P.y + 0.3) input.keys.KeyS = true; if (ty < P.y - 0.3) input.keys.KeyW = true; }
    const [sx, sy] = W2S(tx, ty); input.mx = sx; input.my = sy;
    if (weapon === 'gs' || weapon === 'hm') { const ph = i % 70; input.mdown = ph < 50; if (ph === 0) input.mpressed = true; if (ph === 50) input.mreleased = true; }
    else { input.mdown = true; if (i % 12 === 0) input.mpressed = true; }
    if (i % 97 === 0) input.pressed.Space = true;
    if (i % 300 === 0) input.pressed.KeyE = true;
    if (i % 900 === 450) input.pressed.KeyQ = true;
    tick();
    if (b) { if (b.cur) log.moves[b.cur.id] = (log.moves[b.cur.id] || 0) + 1; log.states[b.state] = (log.states[b.state] || 0) + 1; }
  }
  const b = W.boss;
  return { stage: RUN ? RUN.stage : null, scene: SCENE, paused: PAUSED, bossHp: b ? Math.round(b.hp) : null, bossMax: b ? b.maxHp : null, phase: b ? b.phase : null, enraged: b ? b.enraged : null,
    broken: b ? b.parts.filter(p => p.broken).map(p => p.id) : [], moves: Object.keys(log.moves), states: log.states, ui: UI.el.innerText.slice(0, 200), time: W.time, boons: RUN ? RUN.boons : null, mobs: [...new Set(W.mobs.map(m=>m.def.name))], hp: Math.round(P.hp) };
}
"""

def run(cases, shots):
    errs = []
    with sync_playwright() as p:
        br = p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = br.new_page(viewport={'width': 1366, 'height': 768})
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        pg.goto((ROOT / 'index.html').as_uri())
        pg.wait_for_timeout(500)
        if shots: pg.screenshot(path=str(SHOTS / 'lobby.png'))
        for c in cases:
            try:
                r = pg.evaluate(BOT, c['args'])
                print(c['name'], json.dumps(r, ensure_ascii=False))
            except Exception as e:
                print(c['name'], 'EXC', str(e)[:2000])
            if shots:
                pg.wait_for_timeout(200)
                pg.screenshot(path=str(SHOTS / f"{c['name']}.png"))
            pg.evaluate("() => { hideUI(); showLobby(); }")
        br.close()
    print('ERRORS', errs[:20])

if __name__ == '__main__':
    import os
    os.makedirs(SHOTS, exist_ok=True)
    which = sys.argv[1] if len(sys.argv) > 1 else 'all'
    cases = []
    weapons = ['gs', 'db', 'hm', 'bw']
    if which in ('all', 'bosses'):
        for m in range(5):
            cases.append({'name': f'apex{m}', 'args': [m, 'apex', 6000, weapons[m % 4], 3]})
            cases.append({'name': f'mini{m}', 'args': [m, 'mini', 3000, weapons[(m + 1) % 4], 3]})
    if which in ('all', 'rooms'):
        for m in range(5):
            cases.append({'name': f'run{m}', 'args': [m, None, 9000, weapons[m % 4], 6]})
            cases.append({'name': f'deep{m}', 'args': [m, 11, 6000, weapons[(m+2) % 4], 4]})
    if which.startswith('one:'):
        _, m, j, t, w = which.split(':')
        cases.append({'name': f'one_{m}_{j}', 'args': [int(m), None if j == 'none' else j, int(t), w, 3]})
    run(cases, shots=True)
