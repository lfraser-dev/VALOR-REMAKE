(() => {
  'use strict';

  // ================================================================ canvas
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const lightC = document.createElement('canvas');
  const lctx = lightC.getContext('2d');
  const LIGHT_SCALE = 0.5;
  let W = 0, H = 0, DPR = 1, ZOOM = 1;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ZOOM = V.clamp(Math.min(W / 1050, H / 700), 0.5, 1.7);
    lightC.width = Math.ceil(W * LIGHT_SCALE);
    lightC.height = Math.ceil(H * LIGHT_SCALE);
  }
  window.addEventListener('resize', resize);
  resize();

  // ================================================================ constants
  const PS = V.PS, GAP = V.GAP, STEP = V.STEP, ARENA = V.ARENA;
  const CENTER = 4;
  const FINAL_WAVE = 15;
  const SHRINE_EVERY = 5;
  const WARN_T = 1.7, SINK_T = 0.7, RISE_T = 1.0;
  const THROW_LOCK = 0.3;

  const nbrOf = (i) => ({ n: i >= 3, s: i < 6, w: i % 3 > 0, e: i % 3 < 2 });
  const TEX_NORMAL = [];
  const UNDER_TEX = [];
  for (let i = 0; i < 9; i++) {
    TEX_NORMAL.push(V.makeIslandTex(i, 'normal', nbrOf(i)));
    UNDER_TEX.push(V.makeUnderTex(i));
  }
  const TEX_SHRINE = V.makeIslandTex(4, 'shrine', nbrOf(4));
  const BRIDGE_TEX = V.makeBridgeTex(V.GAP + 16);
  const BW = V.BW;
  // bridges between orthogonal neighbours
  const BRIDGES = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const i = r * 3 + c;
      const x = c * STEP, y = r * STEP;
      if (c < 2) BRIDGES.push({ a: i, b: i + 1, horiz: true, x: x + PS - 8, y: y + PS / 2 - BW / 2, w: GAP + 16, h: BW, active: true });
      if (r < 2) BRIDGES.push({ a: i, b: i + 3, horiz: false, x: x + PS / 2 - BW / 2, y: y + PS - 8, w: BW, h: GAP + 16, active: true });
    }
  }
  const BACKDROP = V.makeBackdrop();

  // ================================================================ input
  const keys = new Set();
  const mouse = { x: W / 2, y: H / 2, left: false };

  window.addEventListener('keydown', (e) => {
    V.initAudio();
    const k = e.key.toLowerCase();
    if (k === 'tab' || k === ' ' || k.startsWith('arrow')) e.preventDefault();
    if (!keys.has(k)) onKeyPress(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => {
    keys.clear();
    mouse.left = false;
    if (G.state === 'play') G.state = 'pause';
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  canvas.addEventListener('mousedown', (e) => {
    V.initAudio();
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    if (e.button === 0) { mouse.left = true; onClick(); }
    if (e.button === 2 && G.state === 'play') throwWeapon();
  });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) mouse.left = false; });

  function mouseWorld() {
    return { x: (mouse.x - W / 2) / ZOOM + G.cam.x, y: (mouse.y - H / 2) / ZOOM + G.cam.y };
  }

  function onKeyPress(k) {
    if (k === 'q') {
      LOWFX = !LOWFX;
      V.store.set('lowfx', LOWFX);
      return;
    }
    if (k === 'm') {
      V.audio.muted = !V.audio.muted;
      V.store.set('muted', V.audio.muted);
      return;
    }
    if (G.state === 'title' || ((G.state === 'over' || G.state === 'win') && G.endT > 1)) {
      if (k === 'enter' || k === ' ') newRun();
      return;
    }
    if (k === 'tab' || k === 'escape' || k === 'p') {
      if (G.state === 'play') G.state = 'pause';
      else if (G.state === 'pause') G.state = 'play';
      return;
    }
    if (G.state === 'play' && k === ' ') tryDash();
  }

  function onClick() {
    if (G.state === 'title') { newRun(); mouse.left = false; }
    else if ((G.state === 'over' || G.state === 'win') && G.endT > 1) { newRun(); mouse.left = false; }
    else if (G.state === 'pause') { G.state = 'play'; mouse.left = false; }
  }

  // ================================================================ world state
  let G;
  let LOWFX = V.store.get('lowfx', false);
  let best = V.store.get('best2', { wave: 0, kills: 0, wins: 0 });

  function makeCracks(i) {
    const lines = [];
    let s = i * 31 + 5;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    for (let k = 0; k < 7; k++) {
      let a = (k / 7) * Math.PI * 2 + rnd() * 0.5;
      let x = PS / 2, y = PS / 2;
      const pts = [[x, y]];
      for (let j = 0; j < 6; j++) {
        a += (rnd() - 0.5) * 0.9;
        const d = 20 + rnd() * 30;
        x = V.clamp(x + Math.cos(a) * d, 4, PS - 4);
        y = V.clamp(y + Math.sin(a) * d, 4, PS - 4);
        pts.push([x, y]);
      }
      lines.push(pts);
    }
    return lines;
  }

  function makePlats() {
    const ps = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const i = r * 3 + c;
        ps.push({
          i, c, r, x: c * STEP, y: r * STEP, state: 'solid', t: 0, kind: 'normal', cargo: null,
          tex: TEX_NORMAL[i], under: UNDER_TEX[i], cracks: makeCracks(i), riseFx: 0, nextKind: null,
          waterfall: [1, 3, 5, 6, 8].includes(i) ? 70 + ((i * 53) % 200) : 0,
        });
      }
    }
    return ps;
  }

  function makeWorld(state) {
    return {
      state, t: 0, endT: 0, hitstop: 0, hurtFlash: 0, winT: -1,
      plats: makePlats(),
      enemies: [], projs: [], eprojs: [], hitboxes: [], particles: [], texts: [], pickups: [], decals: [],
      cam: { x: ARENA / 2, y: ARENA / 2, shake: 0 },
      relics: [], kills: 0, weaponsUsed: 0, throws: 0, damage: 0, falls: 0,
      banner: null, shrine: null, boss: null,
      wave: { n: 0, state: 'pre', t: 2.5, quota: 0, spawned: 0, eventT: 0, eliteDue: false, triggered: false },
      titleT: 3,
    };
  }

  function newRun() {
    G = makeWorld('play');
    G.player = {
      x: ARENA / 2, y: ARENA / 2, r: 15, hp: 100, maxHp: 100, angle: 0,
      dashCd: 0, dashT: 0, dx: 1, dy: 0, inv: 0, flash: 0, atkCd: 0,
      weapon: V.BASE_WEAPON, weaponT: 0, walk: 0, swing: 0, swingDir: 1, falling: 0,
      revive: false, vx: 0, vy: 0,
      mods: {
        dmg: 1, atkSpd: 1, speed: 1, weaponTime: 10, throwMult: 1, dashCd: 1.0, crit: 0.06, size: 1,
        extraProj: 0, lifeOnKill: 0, thorns: 0, armor: 0, explodeChance: 0, swapShield: 0, throwSplit: 0,
        luck: 0, featherfall: false,
      },
    };
    // a couple of starter weapons
    for (const pi of [1, 7]) {
      const p = G.plats[pi];
      G.pickups.push({ kind: 'weapon', w: rollWeapon(1), x: p.x + PS / 2 + V.rand(-60, 60), y: p.y + PS / 2 + V.rand(-60, 60), t: 0, plat: pi });
    }
    showBanner('THE SKY ISLES', 'Weapons rise with the islands. Grab them.');
  }

  function showBanner(title, sub, dur = 3) {
    G.banner = { title, sub, t: dur, max: dur };
  }

  // ================================================================ platforms
  const solidState = (p) => p.state === 'solid' || p.state === 'warn';

  function onSolid(x, y) {
    for (const p of G.plats) {
      if (!solidState(p)) continue;
      if (x >= p.x - 2 && x <= p.x + PS + 2 && y >= p.y - 2 && y <= p.y + PS + 2) return true;
    }
    for (const b of BRIDGES) {
      if (!bridgeUp(b)) continue;
      const inset = 10;
      if (b.horiz) {
        if (x >= b.x && x <= b.x + b.w && y >= b.y + inset && y <= b.y + b.h - inset) return true;
      } else if (x >= b.x + inset && x <= b.x + b.w - inset && y >= b.y && y <= b.y + b.h) return true;
    }
    return false;
  }

  function bridgeUp(b) {
    return solidState(G.plats[b.a]) && solidState(G.plats[b.b]);
  }

  function islandOf(x, y) {
    for (const p of G.plats) if (x >= p.x - 2 && x <= p.x + PS + 2 && y >= p.y - 2 && y <= p.y + PS + 2) return p;
    return null;
  }

  // Where should a ground enemy walk to reach (tx, ty)? Routes across bridges.
  function navTarget(e, tx, ty) {
    const a = islandOf(e.x, e.y);
    let b = islandOf(tx, ty);
    if (!b) {
      let bd = Infinity;
      for (const p of G.plats) {
        if (!solidState(p)) continue;
        const d = V.dist2(p.x + PS / 2, p.y + PS / 2, tx, ty);
        if (d < bd) { bd = d; b = p; }
      }
    }
    if (!a || !b || a === b) return { x: tx, y: ty };
    const prev = new Array(9).fill(-1);
    prev[a.i] = a.i;
    const q = [a.i];
    while (q.length) {
      const i = q.shift();
      if (i === b.i) break;
      const r = (i / 3) | 0, c = i % 3;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr > 2 || nc < 0 || nc > 2) continue;
        const j = nr * 3 + nc;
        if (prev[j] !== -1 || !solidState(G.plats[i]) || !solidState(G.plats[j])) continue;
        prev[j] = i;
        q.push(j);
      }
    }
    if (prev[b.i] === -1) return { x: tx, y: ty };
    let n = b.i;
    while (prev[n] !== a.i) n = prev[n];
    const np = G.plats[n];
    const ax = a.x + PS / 2, ay = a.y + PS / 2, nx = np.x + PS / 2, ny = np.y + PS / 2;
    const ex = ax + (nx - ax) * ((PS / 2 - 10) / STEP), ey = ay + (ny - ay) * ((PS / 2 - 10) / STEP);
    if (Math.hypot(e.x - ex, e.y - ey) < 30) return { x: nx, y: ny };
    return { x: ex, y: ey };
  }

  function platAt(x, y) {
    const c = Math.floor((x + GAP / 2) / STEP), r = Math.floor((y + GAP / 2) / STEP);
    if (c < 0 || c > 2 || r < 0 || r > 2) return null;
    return G.plats[r * 3 + c];
  }

  function downCount() {
    let n = 0;
    for (const p of G.plats) if (p.state !== 'solid') n++;
    return n;
  }

  function platXform(p) {
    if (p.state === 'sink') {
      const k = 1 - p.t / SINK_T;
      return { dx: 0, dy: k * k * 320, s: 1 - 0.3 * k, a: 1 - k };
    }
    if (p.state === 'rise') {
      const k = V.clamp(p.t / RISE_T, 0, 1);
      const e = k * k;
      return { dx: 0, dy: e * 320, s: 1 - 0.3 * k, a: 1 - k * 0.95 };
    }
    if (p.state === 'warn') {
      const k = 1 - p.t / WARN_T;
      const amp = 0.5 + k * k * 4;
      return { dx: V.rand(-amp, amp), dy: V.rand(-amp, amp) * 0.5, s: 1, a: 1 };
    }
    if (p.state === 'gone') return { dx: 0, dy: 320, s: 0.7, a: 0 };
    return { dx: 0, dy: 0, s: 1, a: 1 };
  }

  // Position of something standing on platform p, following the platform's motion
  function bindXf(p, x, y) {
    const o = platXform(p);
    const cx = p.x + PS / 2, cy = p.y + PS / 2;
    return { x: cx + (x - cx) * o.s + o.dx, y: cy + (y - cy) * o.s + o.dy, s: o.s, a: o.a };
  }

  function triggerSink(p, cargo, goneT) {
    if (p.state !== 'solid') return false;
    p.state = 'warn';
    p.t = WARN_T;
    p.cargo = cargo || {};
    p.goneT = goneT != null ? goneT : V.rand(2.0, 3.2);
    V.sfx.rumble();
    return true;
  }

  function updatePlatforms(dt) {
    for (const p of G.plats) {
      p.t -= dt;
      p.riseFx = Math.max(0, p.riseFx - dt * 1.2);
      if (p.state === 'warn') {
        if (Math.random() < dt * 30) {
          const edge = Math.random() < 0.5;
          const x = edge ? p.x + Math.random() * PS : p.x + (Math.random() < 0.5 ? 0 : PS);
          const y = edge ? p.y + (Math.random() < 0.5 ? 0 : PS) : p.y + Math.random() * PS;
          particle(x, y, { vx: V.rand(-20, 20), vy: V.rand(20, 80), life: 0.8, color: '#5a5068', size: V.rand(2, 4), kind: 'dot', grav: 300 });
        }
        if (p.t <= 0) {
          p.state = 'sink';
          p.t = SINK_T;
          V.sfx.collapse();
          G.cam.shake = Math.max(G.cam.shake, 7);
          for (let i = 0; i < 40; i++) {
            particle(p.x + Math.random() * PS, p.y + Math.random() * PS, { vx: V.rand(-60, 60), vy: V.rand(-60, 20), life: V.rand(0.6, 1.2), color: '#2a2434', size: V.rand(8, 22), kind: 'smoke' });
          }
        }
      } else if (p.state === 'sink') {
        if (p.t <= 0) {
          p.state = 'gone';
          p.t = p.goneT;
          G.pickups = G.pickups.filter((k) => k.plat !== p.i);
          G.decals = G.decals.filter((d) => d.plat !== p.i);
        }
      } else if (p.state === 'gone') {
        if (p.t <= 0) {
          p.state = 'rise';
          p.t = RISE_T;
          if (p.nextKind) {
            p.kind = p.nextKind;
            p.tex = p.kind === 'shrine' ? TEX_SHRINE : TEX_NORMAL[p.i];
            p.nextKind = null;
          }
          spawnCargo(p);
          V.sfx.rise();
        }
      } else if (p.state === 'rise') {
        if (p.t <= 0) {
          p.state = 'solid';
          p.riseFx = 1;
          for (const e of G.enemies) if (e.rising === p) { e.rising = null; e.spawnT = 0.35; }
          for (let i = 0; i < 30; i++) {
            const a = Math.random() * Math.PI * 2;
            particle(p.x + PS / 2 + Math.cos(a) * PS * 0.45, p.y + PS / 2 + Math.sin(a) * PS * 0.45, { vx: Math.cos(a) * 80, vy: Math.sin(a) * 80 - 40, life: 0.8, color: '#9fd3ff', size: 3, kind: 'ember' });
          }
          if (G.player && G.player.falling <= 0 && platAt(G.player.x, G.player.y) === p) {
            // shouldn't happen, but never trap the player
          }
        }
      }
    }
  }

  function spawnCargo(p) {
    const c = p.cargo || {};
    const cx = p.x + PS / 2, cy = p.y + PS / 2;
    const types = c.enemies || [];
    const n = types.length;
    for (let i = 0; i < n; i++) {
      const a = (i / Math.max(1, n)) * Math.PI * 2 + Math.random() * 0.5;
      const d = n === 1 ? 0 : V.rand(60, 120);
      const e = spawnEnemy(types[i], cx + Math.cos(a) * d, cy + Math.sin(a) * d, { elite: c.elite && i === 0 });
      e.rising = p;
    }
    for (let i = 0; i < (c.weapons || 0); i++) {
      G.pickups.push({ kind: 'weapon', w: rollWeapon(), x: cx + V.rand(-120, 120), y: cy + V.rand(-110, 120), t: 0, plat: p.i });
    }
    if (c.heart) G.pickups.push({ kind: 'heart', amt: 20, x: cx + V.rand(-80, 80), y: cy + V.rand(-80, 80), t: 0, plat: p.i });
    if (c.shrine) makeShrine(p);
    if (c.boss) {
      const b = spawnBoss(cx, cy);
      b.rising = p;
    }
    p.cargo = null;
  }

  function choosePlatform(excludeCenter) {
    const P = G.player;
    const here = P ? platAt(P.x, P.y) : null;
    const cands = G.plats.filter((p) => p.state === 'solid' && p.kind === 'normal' && !(excludeCenter && p.i === CENTER) && !(G.shrine && G.shrine.p === p));
    if (!cands.length) return null;
    return V.weightedPick(cands, (p) => (p === here ? 0.35 : 1));
  }

  // ================================================================ weapons
  function rollWeapon(forceTier) {
    const n = Math.max(1, G.wave.n);
    const luck = G.player ? G.player.mods.luck : 0;
    let pool = V.WEAPONS;
    if (forceTier) pool = pool.filter((w) => w.tier === forceTier);
    const held = G.player ? G.player.weapon.id : '';
    const onGround = new Set(G.pickups.filter((k) => k.kind === 'weapon').map((k) => k.w.id));
    const filtered = pool.filter((w) => w.id !== held && !onGround.has(w.id));
    return V.weightedPick(filtered.length ? filtered : pool, (w) => {
      if (w.tier === 1) return Math.max(0.5, 3 - n * 0.2 - luck);
      if (w.tier === 2) return 1.2 + n * 0.15 + luck;
      return 0.25 + n * 0.12 + luck * 1.5;
    });
  }

  function equip(w) {
    const P = G.player;
    if (!P.weapon.base) shatterFx(P.x, P.y, P.weapon.color);
    P.weapon = w;
    P.weaponT = P.mods.weaponTime;
    P.atkCd = Math.min(P.atkCd, 0.1);
    G.weaponsUsed++;
    V.sfx.pickup();
    addText(P.x, P.y - 44, w.name, V.TIER_COLORS[w.tier], 18, 1.3, true);
    if (P.mods.swapShield > 0) P.inv = Math.max(P.inv, P.mods.swapShield);
    ring(P.x, P.y, w.color, 70);
    for (let i = 0; i < 18; i++) particle(P.x, P.y, { speed: 220, life: 0.5, color: w.color, size: 3, kind: 'ember' });
  }

  function breakWeapon() {
    const P = G.player;
    shatterFx(P.x, P.y, P.weapon.color);
    addText(P.x, P.y - 40, 'Shattered!', '#a8b0c0', 15, 1);
    P.weapon = V.BASE_WEAPON;
    P.weaponT = 0;
  }

  function shatterFx(x, y, color) {
    V.sfx.shatter();
    for (let i = 0; i < 16; i++) particle(x, y, { speed: 260, life: V.rand(0.4, 0.8), color: i % 2 ? color : '#e8ecf2', size: V.rand(3, 6), kind: 'shard', grav: 400 });
  }

  function attack(w) {
    const P = G.player, m = P.mods;
    const a = P.angle, s = m.size;
    const dmg = w.dmg * m.dmg;
    P.swing = 1;
    P.swingDir *= -1;
    switch (w.type) {
      case 'swing': {
        G.hitboxes.push({ kind: 'arc', follow: true, a, arc: w.arc, range: w.range * s, life: 0.16, max: 0.16, dmg, knock: w.knock || 200, hit: new Set(), color: w.color, dir: P.swingDir });
        if (w.wave) spawnProj({ x: P.x, y: P.y, a, speed: 640, r: 20 * s, dmg: dmg * 0.6, pierce: 99, life: 0.55, color: w.color, kind: 'wave', knock: 120 });
        V.sfx.swing();
        break;
      }
      case 'thrust': {
        const n = w.count || 1;
        for (let i = 0; i < n; i++) {
          const aa = a + (i - (n - 1) / 2) * (w.spread || 0);
          G.hitboxes.push({ kind: 'line', follow: true, a: aa, len: w.range * s, width: (w.width || 20) * s, life: 0.14, max: 0.14, dmg, knock: w.knock || 220, hit: new Set(), color: w.color });
        }
        V.sfx.swing();
        break;
      }
      case 'shoot': {
        const n = (w.count || 1) + m.extraProj;
        const spread = w.spread || 0.12;
        for (let i = 0; i < n; i++) {
          const aa = a + (i - (n - 1) / 2) * spread + (w.jitter ? V.rand(-w.jitter, w.jitter) : 0);
          spawnProj({
            x: P.x + Math.cos(aa) * 20, y: P.y + Math.sin(aa) * 20, a: aa, speed: w.speed, r: (w.size || 5) * s, dmg,
            pierce: w.pierce || 0, life: w.life || 1, color: w.color, kind: w.proj || 'bolt',
            explode: w.explode ? w.explode * s : 0, slow: w.slow || 0, homing: w.homing || 0, knock: w.knock || 90,
          });
        }
        for (let i = 0; i < 4; i++) particle(P.x + Math.cos(a) * 26, P.y + Math.sin(a) * 26, { vx: Math.cos(a + V.rand(-0.5, 0.5)) * 160, vy: Math.sin(a + V.rand(-0.5, 0.5)) * 160, life: 0.2, color: w.color, size: 2, kind: 'spark' });
        V.sfx.shoot();
        break;
      }
      case 'boomerang': {
        const n = 1 + m.extraProj;
        for (let i = 0; i < n; i++) {
          const aa = a + (i - (n - 1) / 2) * 0.3;
          spawnProj({ x: P.x, y: P.y, a: aa, speed: w.speed, r: w.size * s, dmg, pierce: 999, life: 4, color: w.color, kind: 'boomer', knock: 160, boomer: { out: true, dist: 0, range: w.range * s }, w });
        }
        V.sfx.throw();
        break;
      }
      case 'slam': {
        const mw = mouseWorld();
        const d = Math.min(Math.hypot(mw.x - P.x, mw.y - P.y), w.reach * s);
        G.hitboxes.push({ kind: 'circle', x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d, radius: w.radius * s, delay: w.delay || 0.1, life: (w.delay || 0.1) + 0.3, max: (w.delay || 0.1) + 0.3, dmg, knock: 320, done: false, color: w.color });
        V.sfx.swing();
        break;
      }
      case 'lob': {
        const mw = mouseWorld();
        const d = Math.min(Math.hypot(mw.x - P.x, mw.y - P.y), w.reach * s);
        const n = 1 + m.extraProj;
        for (let i = 0; i < n; i++) {
          const aa = a + (i - (n - 1) / 2) * 0.35;
          G.projs.push({ lob: true, sx: P.x, sy: P.y, tx: P.x + Math.cos(aa) * d, ty: P.y + Math.sin(aa) * d, x: P.x, y: P.y, t: 0, flight: w.flight, r: 8, dmg, radius: w.radius * s, color: w.color, kind: 'bomb', life: 5, hit: new Set(), pierce: 0, vx: 0, vy: 0, spin: 0, trail: [], w });
        }
        V.sfx.throw();
        break;
      }
    }
  }

  function spawnProj(o) {
    G.projs.push({
      x: o.x, y: o.y, vx: Math.cos(o.a) * o.speed, vy: Math.sin(o.a) * o.speed, speed: o.speed, r: o.r, dmg: o.dmg,
      pierce: o.pierce, life: o.life, maxLife: o.life, color: o.color, kind: o.kind, explode: o.explode || 0,
      slow: o.slow || 0, homing: o.homing || 0, knock: o.knock || 90, hit: new Set(), boomer: o.boomer || null,
      thrown: !!o.thrown, w: o.w || null, spin: 0, trail: [],
    });
  }

  function throwWeapon() {
    const P = G.player, m = P.mods, w = P.weapon;
    if (P.falling > 0) return;
    if (w.base) {
      addText(P.x, P.y - 36, 'Nothing to throw', '#a8b0c0', 13, 0.7);
      return;
    }
    if (P.weaponT > m.weaponTime - THROW_LOCK) return;
    const n = m.throwSplit ? 3 : 1;
    const dmg = w.throwDmg * m.throwMult * m.dmg;
    for (let i = 0; i < n; i++) {
      const aa = P.angle + (i - (n - 1) / 2) * 0.28;
      spawnProj({ x: P.x, y: P.y, a: aa, speed: 800, r: 22 * m.size, dmg, pierce: 8, life: 0.85, color: w.color, kind: 'thrown', knock: 400, thrown: true, w });
    }
    G.throws++;
    V.sfx.throw();
    G.cam.shake = Math.max(G.cam.shake, 5);
    P.weapon = V.BASE_WEAPON;
    P.weaponT = 0;
  }

  function tryDash() {
    const P = G.player;
    if (P.dashCd > 0 || P.dashT > 0 || P.falling > 0) return;
    let { mx, my } = moveInput();
    if (!mx && !my) { mx = Math.cos(P.angle); my = Math.sin(P.angle); }
    P.dx = mx;
    P.dy = my;
    P.dashT = 0.17;
    P.inv = Math.max(P.inv, 0.28);
    P.dashCd = P.mods.dashCd;
    V.sfx.dash();
    ring(P.x, P.y, '#9fd3ff', 30);
  }

  function moveInput() {
    let mx = 0, my = 0;
    if (keys.has('w') || keys.has('arrowup')) my -= 1;
    if (keys.has('s') || keys.has('arrowdown')) my += 1;
    if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
    if (keys.has('d') || keys.has('arrowright')) mx += 1;
    const l = Math.hypot(mx, my);
    if (l > 0) { mx /= l; my /= l; }
    return { mx, my };
  }

  // ================================================================ enemies
  function spawnEnemy(type, x, y, opts = {}) {
    const def = V.ENEMIES[type];
    const n = Math.max(1, G.wave.n);
    const sc = 1 + (n - 1) * 0.17;
    const elite = !!opts.elite;
    const hp = def.hp * sc * (elite ? 6 : 1);
    const e = {
      type, x, y, r: def.r * (elite ? 1.4 : 1), hp, maxHp: hp,
      speed: def.speed * V.rand(0.9, 1.1) * (elite ? 0.92 : 1), dmg: def.dmg * (1 + (n - 1) * 0.06) * (elite ? 1.4 : 1),
      ai: def.ai, color: def.color, eye: def.eye, flying: !!def.flying, heavy: !!def.heavy || elite, elite,
      kx: 0, ky: 0, flash: 0, slowT: 0, blockT: 0, phase: Math.random() * 10, state: 'walk', stateT: 0,
      cd: V.rand(0.6, 1.6), castCd: V.rand(1.5, 2.5), blinkCd: 0, face: 0, vx: 0, vy: 0,
      spawnT: 0, rising: null, falling: 0, orbitA: Math.random() * Math.PI * 2, orbitDir: Math.random() < 0.5 ? -1 : 1, fuse: null,
    };
    G.enemies.push(e);
    return e;
  }

  function spawnBoss(x, y) {
    const b = V.BOSS;
    const hp = b.hp * (1 + G.relics.length * 0.06);
    const e = {
      type: 'boss', boss: true, x, y, r: b.r, hp, maxHp: hp, speed: b.speed, dmg: b.dmg, ai: 'boss', color: b.color,
      flying: true, heavy: true, kx: 0, ky: 0, flash: 0, slowT: 0, blockT: 0, phase: 0, state: 'walk', stateT: 0,
      atkT: 2.5, pattern: 0, timers: [], face: 0, vx: 0, vy: 0, spawnT: 0, rising: null, falling: 0,
    };
    G.enemies.push(e);
    G.boss = e;
    return e;
  }

  function pickType() {
    const n = G.wave.n;
    const avail = Object.keys(V.ENEMIES).filter((k) => V.ENEMIES[k].wave <= n);
    return V.weightedPick(avail, (k) => V.ENEMIES[k].weight);
  }

  function aliveCount() {
    let n = 0;
    for (const e of G.enemies) if (!e.dead && !e.boss) n++;
    return n;
  }

  // ================================================================ waves
  function startWave(n) {
    const w = G.wave;
    w.n = n;
    if (n >= FINAL_WAVE) { startBoss(); return; }
    w.state = 'fight';
    w.quota = 4 + Math.round(n * 2.6);
    w.spawned = 0;
    w.eventT = 0.4;
    w.eliteDue = n >= 3;
    const unlocked = Object.keys(V.ENEMIES).find((k) => V.ENEMIES[k].wave === n);
    showBanner('WAVE ' + n, unlocked ? 'New foe: ' + V.ENEMIES[unlocked].name : 'Hold the proving grounds', 2.6);
  }

  function updateWave(dt) {
    const w = G.wave;
    switch (w.state) {
      case 'pre':
        w.t -= dt;
        if (w.t <= 0) startWave(w.n + 1);
        break;
      case 'fight': {
        w.eventT -= dt;
        const maxDown = w.n <= 2 ? 1 : 2;
        const remaining = w.quota - w.spawned;
        if (w.eventT <= 0 && downCount() < maxDown && (remaining > 0 || aliveCount() > 0)) {
          const p = choosePlatform(false);
          if (p) {
            const n = Math.min(remaining, V.randi(2, 3 + Math.floor(w.n / 3)));
            const cargo = { enemies: [], weapons: 1 };
            for (let i = 0; i < n; i++) cargo.enemies.push(pickType());
            if (w.eliteDue && n > 0 && Math.random() < 0.5) { cargo.elite = true; w.eliteDue = false; }
            if (remaining <= 0) cargo.weapons = Math.random() < 0.8 ? 1 : 0;
            if (Math.random() < 0.12) cargo.heart = true;
            triggerSink(p, cargo);
            w.spawned += n;
            w.eventT = Math.max(2.0, V.rand(3.8, 5.6) - w.n * 0.14);
          }
        }
        const pending = G.plats.some((p) => p.cargo && p.cargo.enemies && p.cargo.enemies.length);
        const rising = G.enemies.some((e) => e.rising && !e.dead);
        if (w.spawned >= w.quota && aliveCount() === 0 && !pending && !rising) waveCleared();
        break;
      }
      case 'clear':
        w.t -= dt;
        if (w.t <= 0) {
          if (w.n % SHRINE_EVERY === 0 && w.n < FINAL_WAVE) startShrine();
          else startWave(w.n + 1);
        }
        break;
      case 'shrine':
        if (!w.triggered) {
          const p = G.plats[CENTER];
          if (p.state === 'solid') {
            p.nextKind = 'shrine';
            triggerSink(p, { shrine: true }, 1.0);
            w.triggered = true;
            showBanner('A SHRINE RISES', 'The centre island sinks. Claim one of three offerings.', 3.2);
          }
        }
        break;
      case 'boss': {
        if (!w.triggered) {
          const p = G.plats[CENTER];
          if (p.state === 'solid') {
            triggerSink(p, { boss: true, weapons: 1 }, 1.4);
            w.triggered = true;
            showBanner('THE GROUND TREMBLES', 'Something ancient stirs beneath the centre island', 3);
            V.sfx.warn();
          }
        }
        w.eventT -= dt;
        if (w.eventT <= 0 && downCount() < 2 && G.boss) {
          const p = choosePlatform(true);
          if (p) triggerSink(p, { weapons: 1, heart: Math.random() < 0.25 });
          w.eventT = 6;
        }
        break;
      }
    }
  }

  function waveCleared() {
    const w = G.wave;
    w.state = 'clear';
    w.t = 2.6;
    showBanner('WAVE ' + w.n + ' CLEARED', w.n % SHRINE_EVERY === 0 ? 'The shrine awakens...' : 'Catch your breath', 2.4);
    V.sfx.relic();
    const P = G.player;
    for (let i = 0; i < 6; i++) {
      const x = P.x + V.rand(-60, 60), y = P.y + V.rand(-60, 60);
      if (onSolid(x, y)) {
        const p = platAt(x, y);
        G.pickups.push({ kind: 'heart', amt: 20, x, y, t: 0, plat: p ? p.i : -1 });
        break;
      }
    }
  }

  function startShrine() {
    const w = G.wave;
    w.state = 'shrine';
    w.triggered = false;
  }

  function startBoss() {
    const w = G.wave;
    w.state = 'boss';
    w.triggered = false;
    w.eventT = 8;
  }

  function makeShrine(p) {
    const cx = p.x + PS / 2, cy = p.y + PS / 2;
    const owned = new Set(G.relics.map((r) => r.id));
    const pool = V.shuffle(V.RELICS.filter((r) => !(r.unique && owned.has(r.id))));
    const offers = [
      { relic: pool[0], x: cx - 118, y: cy + 58 },
      { relic: pool[1], x: cx, y: cy + 96 },
      { relic: pool[2], x: cx + 118, y: cy + 58 },
    ];
    G.shrine = { p, cx, cy, statue: { x: cx, y: cy - 58, r: 38 }, offers, claimed: false, fade: 0, t: 0 };
  }

  function updateShrine(dt) {
    const s = G.shrine;
    if (!s) return;
    s.t += dt;
    if (s.p.state !== 'solid') return;
    const P = G.player;
    if (!s.claimed) {
      for (const o of s.offers) {
        if (P.falling <= 0 && V.dist2(P.x, P.y, o.x, o.y) < (P.r + 22) ** 2) {
          claimRelic(o);
          break;
        }
      }
    } else {
      s.fade -= dt;
      if (s.fade <= 0) {
        for (let i = 0; i < 60; i++) particle(s.statue.x + V.rand(-40, 40), s.statue.y + V.rand(-120, 20), { speed: 120, life: V.rand(0.6, 1.4), color: i % 3 ? '#b8b0c8' : '#ffd95a', size: V.rand(3, 7), kind: i % 3 ? 'shard' : 'ember', grav: 200 });
        s.p.kind = 'normal';
        s.p.tex = TEX_NORMAL[s.p.i];
        G.shrine = null;
        G.wave.state = 'pre';
        G.wave.t = 2.2;
        V.sfx.statue();
      }
    }
  }

  function claimRelic(o) {
    const s = G.shrine, P = G.player;
    o.relic.apply(P, G);
    G.relics.push(o.relic);
    s.claimed = true;
    s.chosen = o;
    s.fade = 1.8;
    showBanner(o.relic.name.toUpperCase(), o.relic.desc, 2.6);
    V.sfx.relic();
    ring(o.x, o.y, o.relic.color, 120);
    for (let i = 0; i < 40; i++) particle(o.x, o.y - 30, { speed: 260, life: V.rand(0.5, 1), color: i % 2 ? o.relic.color : '#ffd95a', size: 3, kind: 'ember' });
    for (const other of s.offers) {
      if (other === o) continue;
      for (let i = 0; i < 14; i++) particle(other.x, other.y - 30, { speed: 120, life: 0.7, color: '#6a6078', size: 4, kind: 'smoke' });
    }
  }

  // ================================================================ damage
  function damageEnemy(e, base, sx, sy, knock, opts = {}) {
    if (e.dead || e.falling > 0 || e.rising) return;
    const m = G.player.mods;
    let d = base;
    if (e.type === 'sentinel' && !opts.unblockable) {
      const a = Math.atan2(sy - e.y, sx - e.x);
      if (Math.abs(V.angleDiff(e.face, a)) < 1.05) {
        d *= 0.15;
        knock *= 0.2;
        e.blockT = 0.3;
        V.sfx.block();
        for (let i = 0; i < 5; i++) particle(e.x + Math.cos(a) * e.r, e.y + Math.sin(a) * e.r, { vx: Math.cos(a + V.rand(-0.8, 0.8)) * 260, vy: Math.sin(a + V.rand(-0.8, 0.8)) * 260, life: 0.25, color: '#7cf2ff', size: 2, kind: 'spark' });
        if (V.throttle('blocktxt', 400)) addText(e.x, e.y - e.r - 14, 'BLOCKED', '#7cf2ff', 12, 0.6);
      }
    }
    const crit = Math.random() < m.crit;
    if (crit) d *= 2;
    e.hp -= d;
    G.damage += d;
    e.flash = 0.08;
    if (opts.slow) e.slowT = Math.max(e.slowT, opts.slow);
    if (knock) {
      const a = Math.atan2(e.y - sy, e.x - sx);
      const k = knock * (e.boss ? 0.04 : e.heavy ? 0.35 : 1);
      e.kx += Math.cos(a) * k;
      e.ky += Math.sin(a) * k;
    }
    const a = Math.atan2(e.y - sy, e.x - sx);
    for (let i = 0; i < 4; i++) {
      const aa = a + V.rand(-0.7, 0.7);
      const sp = V.rand(160, 380);
      particle(e.x, e.y, { vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp, life: V.rand(0.15, 0.3), color: crit ? '#ffe066' : '#ffffff', size: 2, kind: 'spark' });
    }
    for (let i = 0; i < 2; i++) particle(e.x, e.y, { speed: 120, life: 0.4, color: e.color, size: 3, kind: 'dot' });
    addText(e.x + V.rand(-8, 8), e.y - e.r - 8, Math.round(d) + (crit ? '!' : ''), crit ? '#ffe066' : '#ffffff', crit ? 20 : 14, 0.65);
    if (d >= 45 || crit) G.hitstop = Math.max(G.hitstop, 0.035);
    V.sfx.hit();
    if (e.hp <= 0) killEnemy(e);
  }

  function killEnemy(e) {
    e.dead = true;
    const P = G.player, m = P.mods;
    G.kills++;
    for (let i = 0; i < (e.boss ? 90 : e.elite ? 36 : 14); i++) particle(e.x, e.y, { speed: e.boss ? 480 : 260, life: V.rand(0.35, 0.8), color: i % 3 === 0 ? '#ffffff' : e.color, size: V.rand(2, 5), kind: i % 2 ? 'dot' : 'ember' });
    for (let i = 0; i < 5; i++) particle(e.x, e.y, { speed: 50, life: V.rand(0.6, 1), color: '#1a1424', size: V.rand(10, 18), kind: 'smoke' });
    ring(e.x, e.y, e.color, e.r * 3);
    const p = platAt(e.x, e.y);
    if (p && !e.flying) {
      G.decals.push({ x: e.x, y: e.y, r: e.r * V.rand(0.9, 1.4), color: e.color, plat: p.i, rot: Math.random() * 6 });
      if (G.decals.length > 120) G.decals.shift();
    }
    V.sfx.kill();
    if (m.lifeOnKill) heal(m.lifeOnKill, true);
    if (m.explodeChance && Math.random() < m.explodeChance && !e.boss) explosion(e.x, e.y, 80, 30 * m.dmg, true);
    const dropPlat = platAt(e.x, e.y);
    const canDrop = dropPlat && solidState(dropPlat) && onSolid(e.x, e.y);
    if (e.elite) {
      G.hitstop = Math.max(G.hitstop, 0.08);
      if (canDrop) {
        G.pickups.push({ kind: 'weapon', w: rollWeapon(3), x: e.x, y: e.y, t: 0, plat: dropPlat.i });
        G.pickups.push({ kind: 'heart', amt: 30, x: e.x + 30, y: e.y, t: 0, plat: dropPlat.i });
      }
    } else if (canDrop && Math.random() < 0.05) {
      G.pickups.push({ kind: 'heart', amt: 15, x: e.x, y: e.y, t: 0, plat: dropPlat.i });
    }
    if (e.boss) {
      G.cam.shake = 30;
      G.hitstop = 0.25;
      for (const o of G.enemies) if (!o.dead && o !== e) { o.dead = true; for (let i = 0; i < 10; i++) particle(o.x, o.y, { speed: 200, life: 0.5, color: o.color, size: 3 }); }
      G.eprojs.length = 0;
      G.winT = 2.2;
      showBanner('THE KING HAS FALLEN', 'Your valor is proven', 3);
    }
  }

  function explosion(x, y, radius, dmg, friendly) {
    G.hitboxes.push({ kind: 'circle', x, y, radius, delay: 0, life: 0.35, max: 0.35, dmg, knock: 280, done: false, color: '#ff9a3d', friendly });
  }

  function hurtPlayer(d, sx, sy, force) {
    const P = G.player;
    if (!force && (P.inv > 0 || P.falling > 0)) return false;
    if (G.state !== 'play' || G.winT > 0) return false;
    d *= 1 - P.mods.armor;
    P.hp -= d;
    P.inv = Math.max(P.inv, 0.6);
    P.flash = 0.25;
    G.hurtFlash = 0.4;
    G.cam.shake = Math.max(G.cam.shake, 10);
    G.hitstop = Math.max(G.hitstop, 0.05);
    addText(P.x, P.y - 30, '-' + Math.round(d), '#ff5a5a', 18, 0.8);
    V.sfx.hurt();
    for (let i = 0; i < 10; i++) particle(P.x, P.y, { speed: 220, life: 0.4, color: '#ff4d5e', size: 3 });
    if (sx != null) {
      const a = Math.atan2(P.y - sy, P.x - sx);
      P.vx += Math.cos(a) * 260;
      P.vy += Math.sin(a) * 260;
    }
    if (P.hp <= 0) {
      if (P.revive) {
        P.revive = false;
        P.hp = P.maxHp * 0.5;
        P.inv = 2.5;
        G.eprojs.length = 0;
        explosion(P.x, P.y, 240, 150 * P.mods.dmg, true);
        for (let i = 0; i < 60; i++) particle(P.x, P.y, { speed: 420, life: 0.9, color: i % 2 ? '#ff6a2b' : '#ffd95a', size: 4, kind: 'ember' });
        showBanner('REBORN', 'The Phoenix Feather burns away', 2.4);
      } else {
        P.hp = 0;
        endRun(false);
      }
    }
    return true;
  }

  function heal(n, quiet) {
    const P = G.player;
    const before = P.hp;
    P.hp = Math.min(P.maxHp, P.hp + n);
    if (!quiet && P.hp > before) {
      addText(P.x, P.y - 34, '+' + Math.round(P.hp - before), '#7cff9a', 16, 0.8);
      V.sfx.heal();
    }
  }

  function endRun(won) {
    if (G.state === 'over' || G.state === 'win') return;
    G.state = won ? 'win' : 'over';
    G.endT = 0;
    mouse.left = false;
    if (won) V.sfx.win(); else V.sfx.lose();
    best = {
      wave: Math.max(best.wave, G.wave.n),
      kills: Math.max(best.kills, G.kills),
      wins: best.wins + (won ? 1 : 0),
    };
    V.store.set('best2', best);
  }

  // ================================================================ effects
  function particle(x, y, o) {
    if (G.particles.length > 900) return;
    let vx = o.vx, vy = o.vy;
    if (vx == null) {
      const a = Math.random() * Math.PI * 2;
      const sp = (o.speed || 100) * V.rand(0.3, 1);
      vx = Math.cos(a) * sp;
      vy = Math.sin(a) * sp;
    }
    G.particles.push({ x, y, vx, vy, life: o.life || 0.5, max: o.life || 0.5, color: o.color || '#fff', size: o.size || 3, kind: o.kind || 'dot', grav: o.grav || 0, rot: Math.random() * 6, vr: V.rand(-12, 12) });
  }
  function ring(x, y, color, radius) {
    G.particles.push({ x, y, vx: 0, vy: 0, life: 0.4, max: 0.4, color, size: radius, kind: 'ring', grav: 0 });
  }
  function addText(x, y, txt, color, size, life, fancy) {
    if (G.texts.length > 120) G.texts.shift();
    G.texts.push({ x, y, txt: String(txt), color, size, life, max: life, fancy: !!fancy });
  }

  // ================================================================ update
  function update(dt) {
    if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
    if (G.state === 'title') { updateTitle(dt); return; }
    if (G.state === 'over' || G.state === 'win') { G.endT += dt; updateParticles(dt); return; }
    if (G.state !== 'play') return;
    if (G.hitstop > 0) { G.hitstop -= dt; return; }

    G.t += dt;
    G.hurtFlash = Math.max(0, G.hurtFlash - dt);
    updatePlatforms(dt);
    updatePlayer(dt);
    updateWave(dt);
    updateShrine(dt);
    updateHitboxes(dt);
    updateProjs(dt);
    updateEnemies(dt);
    updateEProjs(dt);
    updatePickups(dt);
    updateParticles(dt);
    G.enemies = G.enemies.filter((e) => !e.dead);

    if (G.winT > 0) {
      G.winT -= dt;
      if (G.winT <= 0) endRun(true);
    }

    const P = G.player;
    const mw = mouseWorld();
    const tx = V.clamp(P.x + (mw.x - P.x) * 0.18, -120, ARENA + 120);
    const ty = V.clamp(P.y + (mw.y - P.y) * 0.18, -120, ARENA + 160);
    G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 7);
    G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 7);
    G.cam.shake = Math.max(0, G.cam.shake - dt * 45);
  }

  function updateTitle(dt) {
    G.t += dt;
    updatePlatforms(dt);
    updateParticles(dt);
    G.titleT -= dt;
    if (G.titleT <= 0 && downCount() < 2) {
      const cands = G.plats.filter((p) => p.state === 'solid' && p.i !== CENTER);
      if (cands.length) triggerSink(V.pick(cands), {}, V.rand(1, 2));
      G.titleT = V.rand(2, 3.5);
    }
    G.cam.x = ARENA / 2 + Math.sin(G.t * 0.2) * 60;
    G.cam.y = ARENA / 2 + Math.cos(G.t * 0.15) * 40;
  }

  function updatePlayer(dt) {
    const P = G.player, m = P.mods;
    if (P.falling > 0) {
      P.falling -= dt;
      if (P.falling <= 0) respawnPlayer();
      return;
    }
    const mw = mouseWorld();
    P.angle = Math.atan2(mw.y - P.y, mw.x - P.x);
    P.dashCd -= dt;
    P.inv -= dt;
    P.flash -= dt;
    P.swing = Math.max(0, P.swing - dt * 6);

    if (P.dashT > 0) {
      P.dashT -= dt;
      P.x += P.dx * 980 * dt;
      P.y += P.dy * 980 * dt;
      G.particles.push({ x: P.x, y: P.y, vx: 0, vy: 0, life: 0.22, max: 0.22, color: '#9fd3ff', size: P.r, kind: 'ghost', grav: 0 });
    } else {
      const { mx, my } = moveInput();
      const sp = 240 * m.speed;
      P.x += mx * sp * dt;
      P.y += my * sp * dt;
      if (mx || my) P.walk += dt * 12;
    }
    P.x += P.vx * dt;
    P.y += P.vy * dt;
    const damp = Math.max(0, 1 - 10 * dt);
    P.vx *= damp;
    P.vy *= damp;

    // shrine statue is solid
    if (G.shrine && G.shrine.p.state === 'solid') {
      const s = G.shrine.statue;
      const d = Math.hypot(P.x - s.x, P.y - s.y);
      const min = P.r + s.r;
      if (d < min && d > 0.01) {
        P.x = s.x + ((P.x - s.x) / d) * min;
        P.y = s.y + ((P.y - s.y) / d) * min;
      }
    }

    // falling into the void
    if (P.dashT <= 0 && !onSolid(P.x, P.y)) {
      P.falling = 0.75;
      P.fallX = P.x;
      P.fallY = P.y;
      G.falls++;
      V.sfx.fall();
      return;
    }

    if (!P.weapon.base && P.weapon.tier >= 2 && Math.random() < (P.weapon.tier >= 3 ? 0.5 : 0.2)) {
      const d = V.rand(10, P.weapon.len * 0.9);
      particle(P.x + Math.cos(P.angle) * d, P.y + Math.sin(P.angle) * d, { vx: V.rand(-20, 20), vy: V.rand(-60, -20), life: 0.6, color: P.weapon.color, size: 2, kind: 'ember' });
    }
    if (!P.weapon.base) {
      P.weaponT -= dt;
      if (P.weaponT <= 0) breakWeapon();
    }

    P.atkCd -= dt;
    if (mouse.left && P.atkCd <= 0) {
      attack(P.weapon);
      P.atkCd = P.weapon.cd / m.atkSpd;
    }
  }

  function respawnPlayer() {
    const P = G.player;
    let bestP = null, bd = Infinity;
    for (const p of G.plats) {
      if (p.state !== 'solid') continue;
      const d = V.dist2(p.x + PS / 2, p.y + PS / 2, P.fallX, P.fallY);
      if (d < bd) { bd = d; bestP = p; }
    }
    if (!bestP) bestP = G.plats[CENTER];
    P.x = bestP.x + PS / 2;
    P.y = bestP.y + PS / 2;
    if (G.shrine && G.shrine.p === bestP) P.y += 140;
    P.vx = P.vy = 0;
    P.falling = 0;
    G.cam.shake = 8;
    ring(P.x, P.y, '#9fd3ff', 80);
    for (let i = 0; i < 20; i++) particle(P.x, P.y, { speed: 200, life: 0.5, color: '#9fd3ff', size: 3, kind: 'ember' });
    if (!P.mods.featherfall) {
      P.inv = 0;
      hurtPlayer(14, null, null, true);
    }
    P.inv = Math.max(P.inv, 1.3);
  }

  function hitArc(hb, x, y, r) {
    const d = Math.hypot(x - hb.x, y - hb.y);
    if (d > hb.range + r) return false;
    if (hb.arc >= Math.PI * 2 - 0.01 || d < r + 12) return true;
    const ang = Math.atan2(y - hb.y, x - hb.x);
    const pad = Math.asin(Math.min(1, r / Math.max(d, 1)));
    return Math.abs(V.angleDiff(hb.a, ang)) <= hb.arc / 2 + pad;
  }

  function hitLine(hb, x, y, r) {
    const dx = Math.cos(hb.a) * hb.len, dy = Math.sin(hb.a) * hb.len;
    const L2 = dx * dx + dy * dy;
    const t = V.clamp(((x - hb.x) * dx + (y - hb.y) * dy) / L2, 0, 1);
    return Math.hypot(x - (hb.x + dx * t), y - (hb.y + dy * t)) <= hb.width / 2 + r;
  }

  function updateHitboxes(dt) {
    const P = G.player;
    for (const hb of G.hitboxes) {
      hb.life -= dt;
      if (hb.follow) { hb.x = P.x; hb.y = P.y; }
      if (hb.kind === 'circle') {
        hb.delay -= dt;
        if (hb.delay <= 0 && !hb.done) {
          hb.done = true;
          for (const e of G.enemies) {
            if (!e.dead && V.dist2(e.x, e.y, hb.x, hb.y) <= (hb.radius + e.r) ** 2) damageEnemy(e, hb.dmg, hb.x, hb.y, hb.knock, { unblockable: true });
          }
          for (let i = 0; i < 26; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = V.rand(100, hb.radius * 5);
            particle(hb.x, hb.y, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: V.rand(0.25, 0.5), color: i % 3 ? hb.color : '#fff3c0', size: V.rand(2, 4), kind: i % 2 ? 'spark' : 'ember' });
          }
          for (let i = 0; i < 6; i++) particle(hb.x, hb.y, { speed: 80, life: 0.8, color: '#221a2a', size: V.rand(12, 24), kind: 'smoke' });
          ring(hb.x, hb.y, hb.color, hb.radius * 1.2);
          G.cam.shake = Math.max(G.cam.shake, 7);
          V.sfx.boom();
        }
      } else {
        const test = hb.kind === 'arc' ? hitArc : hitLine;
        for (const e of G.enemies) {
          if (e.dead || hb.hit.has(e)) continue;
          if (test(hb, e.x, e.y, e.r)) {
            hb.hit.add(e);
            damageEnemy(e, hb.dmg, hb.x, hb.y, hb.knock);
          }
        }
      }
    }
    G.hitboxes = G.hitboxes.filter((h) => h.life > 0);
  }

  function nearestEnemy(x, y, maxD) {
    let bestE = null, bd = maxD * maxD;
    for (const e of G.enemies) {
      if (e.dead || e.rising || e.falling > 0) continue;
      const d = V.dist2(x, y, e.x, e.y);
      if (d < bd) { bd = d; bestE = e; }
    }
    return bestE;
  }

  function updateProjs(dt) {
    const P = G.player;
    for (const p of G.projs) {
      p.life -= dt;
      p.spin += dt * 18;
      p.trail.push(p.x, p.y);
      if (p.trail.length > 16) p.trail.splice(0, 2);

      if (p.lob) {
        p.t += dt;
        const k = Math.min(1, p.t / p.flight);
        p.x = V.lerp(p.sx, p.tx, k);
        p.y = V.lerp(p.sy, p.ty, k);
        p.h = Math.sin(k * Math.PI) * 70;
        if (k >= 1) { explosion(p.x, p.y, p.radius, p.dmg, false); p.life = 0; }
        continue;
      }
      if (p.homing) {
        const t = nearestEnemy(p.x, p.y, 380);
        if (t) {
          const cur = Math.atan2(p.vy, p.vx);
          const want = Math.atan2(t.y - p.y, t.x - p.x);
          const na = cur + V.clamp(V.angleDiff(cur, want), -p.homing * dt, p.homing * dt);
          p.vx = Math.cos(na) * p.speed;
          p.vy = Math.sin(na) * p.speed;
        }
      }
      if (p.boomer) {
        const b = p.boomer;
        if (b.out) {
          b.dist += p.speed * dt;
          if (b.dist >= b.range) { b.out = false; p.hit.clear(); }
        } else {
          const a = Math.atan2(P.y - p.y, P.x - p.x);
          p.vx = Math.cos(a) * p.speed * 1.15;
          p.vy = Math.sin(a) * p.speed * 1.15;
          if (V.dist2(p.x, p.y, P.x, P.y) < (P.r + p.r) ** 2) p.life = 0;
        }
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'fire' && Math.random() < 0.7) particle(p.x, p.y, { speed: 30, life: 0.3, color: Math.random() < 0.5 ? '#ff9a3d' : '#ffe066', size: 3, kind: 'ember' });
      if (p.kind === 'thrown' && Math.random() < 0.6) particle(p.x, p.y, { speed: 40, life: 0.35, color: p.color, size: 3, kind: 'ember' });

      for (const e of G.enemies) {
        if (p.life <= 0) break;
        if (e.dead || e.rising || e.falling > 0 || p.hit.has(e)) continue;
        if (V.dist2(p.x, p.y, e.x, e.y) <= (p.r + e.r) ** 2) {
          p.hit.add(e);
          damageEnemy(e, p.dmg, p.x - p.vx * 0.05, p.y - p.vy * 0.05, p.knock, { slow: p.slow, unblockable: p.thrown });
          if (p.explode) explosion(p.x, p.y, p.explode, p.dmg * 0.7, false);
          if (p.thrown) G.cam.shake = Math.max(G.cam.shake, 4);
          p.pierce--;
          if (p.pierce < 0) p.life = 0;
        }
      }
      if (p.x < -300 || p.y < -300 || p.x > ARENA + 300 || p.y > ARENA + 300) p.life = 0;
    }
    G.projs = G.projs.filter((p) => p.life > 0);
  }

  function enemyShoot(e, a, speed, dmg, r, color, kind) {
    G.eprojs.push({ x: e.x, y: e.y - (e.flying ? 10 : 0), vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: r || 6, dmg, life: 5, color: color || '#ff4dd8', kind: kind || 'orb', trail: [] });
  }

  function stepGround(e, vx, vy, dt) {
    const nx = e.x + vx * dt, ny = e.y + vy * dt;
    if (onSolid(nx, ny)) { e.x = nx; e.y = ny; return; }
    if (onSolid(nx, e.y)) { e.x = nx; return; }
    if (onSolid(e.x, ny)) e.y = ny;
  }

  function blink(e) {
    const P = G.player;
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = V.rand(240, 340);
      const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d;
      if (onSolid(x, y)) {
        for (let k = 0; k < 16; k++) particle(e.x, e.y, { speed: 160, life: 0.4, color: '#ff4dd8', size: 3, kind: 'ember' });
        e.x = x;
        e.y = y;
        for (let k = 0; k < 16; k++) particle(e.x, e.y, { speed: 160, life: 0.4, color: '#ff4dd8', size: 3, kind: 'ember' });
        ring(e.x, e.y, '#ff4dd8', 40);
        return;
      }
    }
  }

  function updateEnemies(dt) {
    const P = G.player, m = P.mods;
    const list = G.enemies;
    for (const e of list) {
      if (e.dead || e.rising) continue;
      if (e.falling > 0) {
        e.falling -= dt;
        if (e.falling <= 0) {
          e.dead = true;
          G.kills++;
          V.sfx.kill();
        }
        continue;
      }
      e.flash -= dt;
      e.slowT -= dt;
      e.blockT -= dt;
      if (e.spawnT > 0) { e.spawnT -= dt; continue; }

      const dx = P.x - e.x, dy = P.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const toP = Math.atan2(dy, dx);
      const spd = e.speed * (e.slowT > 0 ? 0.5 : 1);
      const idle = P.falling > 0;
      let vx = 0, vy = 0, ignoreEdges = false;
      if (e.ai !== 'guard') e.face = toP;
      let nvx = dx / dist, nvy = dy / dist;
      if (!e.flying) {
        const t = navTarget(e, P.x, P.y);
        const d = Math.hypot(t.x - e.x, t.y - e.y) || 1;
        nvx = (t.x - e.x) / d;
        nvy = (t.y - e.y) / d;
      }

      switch (e.ai) {
        case 'lunger': {
          e.cd -= dt;
          if (e.state === 'walk') {
            if (!idle) { vx = nvx * spd; vy = nvy * spd; }
            if (!idle && dist < 150 && e.cd <= 0) { e.state = 'wind'; e.stateT = 0.4; }
          } else if (e.state === 'wind') {
            e.stateT -= dt;
            e.lungeA = toP;
            if (e.stateT <= 0) { e.state = 'lunge'; e.stateT = 0.24; }
          } else {
            e.stateT -= dt;
            vx = Math.cos(e.lungeA) * 480;
            vy = Math.sin(e.lungeA) * 480;
            if (e.stateT <= 0) { e.state = 'walk'; e.cd = V.rand(1.2, 1.9); }
          }
          break;
        }
        case 'swooper': {
          e.cd -= dt;
          if (e.state === 'walk') {
            e.orbitA += dt * 1.5 * e.orbitDir;
            const tx = P.x + Math.cos(e.orbitA) * 175, ty = P.y + Math.sin(e.orbitA) * 175;
            const d = Math.hypot(tx - e.x, ty - e.y) || 1;
            vx = ((tx - e.x) / d) * spd;
            vy = ((ty - e.y) / d) * spd;
            if (!idle && e.cd <= 0) { e.state = 'wind'; e.stateT = 0.45; }
          } else if (e.state === 'wind') {
            e.stateT -= dt;
            e.diveA = toP;
            if (e.stateT <= 0) { e.state = 'dive'; e.stateT = 0.55; }
          } else {
            e.stateT -= dt;
            vx = Math.cos(e.diveA) * 440;
            vy = Math.sin(e.diveA) * 440;
            if (Math.random() < 0.5) particle(e.x, e.y - 10, { speed: 30, life: 0.3, color: '#ff7ad9', size: 3, kind: 'ember' });
            if (e.stateT <= 0) { e.state = 'walk'; e.cd = V.rand(2, 3.2); e.orbitA = Math.atan2(e.y - P.y, e.x - P.x); }
          }
          break;
        }
        case 'caster': {
          e.blinkCd -= dt;
          e.castCd -= dt;
          if (e.state === 'cast') {
            e.stateT -= dt;
            if (e.stateT <= 0) {
              const n = e.elite ? 5 : 3;
              for (let i = 0; i < n; i++) enemyShoot(e, toP + (i - (n - 1) / 2) * 0.22, 215, e.dmg, 7, '#ff4dd8', 'hex');
              V.sfx.shoot();
              e.state = 'walk';
              e.castCd = V.rand(2.4, 3.3);
            }
          } else {
            if (dist > 330) { vx = nvx * spd; vy = nvy * spd; }
            else if (dist < 230) { vx = -(dx / dist) * spd; vy = -(dy / dist) * spd; }
            else {
              const a = toP + Math.PI / 2 * (Math.sin(e.phase + G.t * 0.5) > 0 ? 1 : -1);
              vx = Math.cos(a) * spd * 0.5;
              vy = Math.sin(a) * spd * 0.5;
            }
            if (!idle && dist < 130 && e.blinkCd <= 0) { blink(e); e.blinkCd = 4; }
            if (!idle && e.castCd <= 0 && dist < 640) { e.state = 'cast'; e.stateT = 0.65; }
          }
          break;
        }
        case 'bomber': {
          if (e.fuse == null) {
            if (!idle) { vx = nvx * spd; vy = nvy * spd; }
            if (!idle && dist < 55 + e.r) e.fuse = 0.7;
          } else {
            e.fuse -= dt;
            if (e.fuse <= 0) {
              e.dead = true;
              G.kills++;
              const R = e.elite ? 130 : 82;
              G.hitboxes.push({ kind: 'circle', x: e.x, y: e.y, radius: R, delay: 0, life: 0.35, max: 0.35, dmg: 0, knock: 0, done: true, color: '#ff6a2b' });
              for (let i = 0; i < 34; i++) particle(e.x, e.y, { speed: 360, life: V.rand(0.3, 0.6), color: i % 2 ? '#ff6a2b' : '#ffe066', size: 3, kind: i % 2 ? 'spark' : 'ember' });
              for (let i = 0; i < 6; i++) particle(e.x, e.y, { speed: 70, life: 0.9, color: '#221a2a', size: V.rand(14, 26), kind: 'smoke' });
              ring(e.x, e.y, '#ff6a2b', R);
              if (dist < R + P.r) hurtPlayer(e.dmg, e.x, e.y);
              for (const o of list) if (o !== e && !o.dead && V.dist2(o.x, o.y, e.x, e.y) < R * R) damageEnemy(o, 35, e.x, e.y, 300, { unblockable: true });
              V.sfx.boom();
              G.cam.shake = Math.max(G.cam.shake, 9);
            }
          }
          break;
        }
        case 'guard': {
          e.face += V.clamp(V.angleDiff(e.face, toP), -1.7 * dt, 1.7 * dt);
          if (!idle) { vx = nvx * spd; vy = nvy * spd; }
          break;
        }
        case 'charger': {
          e.cd -= dt;
          if (e.state === 'walk') {
            if (!idle) { vx = nvx * spd; vy = nvy * spd; }
            if (!idle && dist < 360 && e.cd <= 0) { e.state = 'wind'; e.stateT = 0.85; }
          } else if (e.state === 'wind') {
            e.stateT -= dt;
            e.chargeA = toP;
            if (e.stateT <= 0) { e.state = 'charge'; e.stateT = 0.6; V.sfx.dash(); }
          } else {
            e.stateT -= dt;
            ignoreEdges = true;
            vx = Math.cos(e.chargeA) * 580;
            vy = Math.sin(e.chargeA) * 580;
            if (Math.random() < 0.6) particle(e.x, e.y + e.r * 0.6, { speed: 60, life: 0.5, color: '#3a2a2a', size: V.rand(8, 14), kind: 'smoke' });
            if (e.stateT <= 0) { e.state = 'walk'; e.cd = V.rand(1.8, 2.6); }
          }
          break;
        }
        case 'boss':
          ({ vx, vy } = bossAI(e, dt, dx, dy, dist, toP, spd));
          break;
      }
      e.vx = vx;
      e.vy = vy;

      if (e.flying) {
        e.x = V.clamp(e.x + vx * dt, -80, ARENA + 80);
        e.y = V.clamp(e.y + vy * dt, -80, ARENA + 80);
      } else if (ignoreEdges) {
        e.x += vx * dt;
        e.y += vy * dt;
      } else {
        stepGround(e, vx, vy, dt);
      }
      e.x += e.kx * dt;
      e.y += e.ky * dt;
      const damp = Math.max(0, 1 - 9 * dt);
      e.kx *= damp;
      e.ky *= damp;

      if (!e.flying && !onSolid(e.x, e.y)) {
        e.falling = 0.6;
        if (V.throttle('felltxt', 300)) addText(e.x, e.y - 20, 'Over the edge!', '#c58cff', 13, 0.9);
        continue;
      }
      if (!idle && dist < e.r + P.r && e.fuse == null) {
        if (hurtPlayer(e.dmg, e.x, e.y) && m.thorns) damageEnemy(e, m.thorns * m.dmg, P.x, P.y, 260, { unblockable: true });
      }
    }

    // separation
    const cell = 50;
    const grid = new Map();
    for (const e of list) {
      if (e.dead || e.rising || e.falling > 0) continue;
      const k = ((e.x / cell) | 0) + ',' + ((e.y / cell) | 0);
      let c = grid.get(k);
      if (!c) { c = []; grid.set(k, c); }
      c.push(e);
    }
    for (const e of list) {
      if (e.dead || e.boss || e.rising || e.falling > 0) continue;
      const cx = (e.x / cell) | 0, cy = (e.y / cell) | 0;
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const c = grid.get((cx + ox) + ',' + (cy + oy));
          if (!c) continue;
          for (const o of c) {
            if (o === e || o.flying !== e.flying) continue;
            const ddx = e.x - o.x, ddy = e.y - o.y;
            const d = Math.hypot(ddx, ddy);
            const min = e.r + o.r;
            if (d < min && d > 0.001) {
              const push = ((min - d) / min) * 2.5 * (o.heavy && !e.heavy ? 1 : 0.5);
              const nx = e.x + (ddx / d) * push, ny = e.y + (ddy / d) * push;
              if (e.flying || onSolid(nx, ny)) { e.x = nx; e.y = ny; }
            }
          }
        }
      }
    }
  }

  function bossAI(e, dt, dx, dy, dist, toP, spd) {
    const p2 = e.hp < e.maxHp * 0.5;
    let vx = 0, vy = 0;
    for (const t of e.timers) { t.t -= dt; if (t.t <= 0) { t.fn(); t.done = true; } }
    e.timers = e.timers.filter((t) => !t.done);
    if (!e.p2announced && p2) {
      e.p2announced = true;
      showBanner('THE KING RAGES', 'His crown burns red', 2.2);
      V.sfx.warn();
    }

    if (e.state === 'walk') {
      const want = dist > 230 ? 1 : -0.4;
      vx = (dx / dist) * spd * want * (p2 ? 1.3 : 1);
      vy = (dy / dist) * spd * want * (p2 ? 1.3 : 1);
      e.atkT -= dt;
      if (e.atkT <= 0 && G.player.falling <= 0) {
        const pattern = e.pattern % 5;
        e.pattern++;
        e.atkT = p2 ? 1.8 : 2.6;
        if (pattern === 0) {
          const rings = p2 ? 3 : 2;
          for (let r = 0; r < rings; r++) {
            e.timers.push({ t: r * 0.32, fn: () => {
              for (let i = 0; i < 20; i++) enemyShoot(e, (i / 20) * Math.PI * 2 + r * 0.16, 200, e.dmg * 0.8, 7, '#7cf2ff', 'orb');
              V.sfx.shoot();
            } });
          }
        } else if (pattern === 1) {
          for (let b = 0; b < (p2 ? 4 : 3); b++) {
            e.timers.push({ t: b * 0.24, fn: () => {
              const a = Math.atan2(G.player.y - e.y, G.player.x - e.x);
              for (let i = -2; i <= 2; i++) enemyShoot(e, a + i * 0.15, 320, e.dmg * 0.8, 6, '#ff4d6d', 'orb');
              V.sfx.shoot();
            } });
          }
        } else if (pattern === 2) {
          e.state = 'wind';
          e.stateT = 0.8;
        } else if (pattern === 3) {
          // summon: raise minions on other platforms
          let raised = 0;
          for (let tries = 0; tries < 6 && raised < (p2 ? 2 : 1); tries++) {
            if (downCount() >= 3) break;
            const p = choosePlatform(true);
            if (!p) break;
            const n = p2 ? 4 : 3;
            const cargo = { enemies: [], weapons: 1 };
            for (let i = 0; i < n; i++) cargo.enemies.push(V.pick(['husk', 'hexer', 'beetle', 'wisp', 'sentinel']));
            if (triggerSink(p, cargo, 1.4)) raised++;
          }
          for (let i = 0; i < 30; i++) particle(e.x, e.y, { speed: 260, life: 0.6, color: '#c58cff', size: 3, kind: 'ember' });
        } else {
          // quake: drop the stone under the player
          const here = platAt(G.player.x, G.player.y);
          if (here && here.state === 'solid' && here.kind === 'normal' && downCount() < 3) triggerSink(here, { weapons: 1 }, 2.4);
          for (let i = 0; i < 12; i++) enemyShoot(e, (i / 12) * Math.PI * 2, 240, e.dmg * 0.7, 6, '#ffb547', 'orb');
          G.cam.shake = 12;
        }
      }
    } else if (e.state === 'wind') {
      e.stateT -= dt;
      e.chargeA = toP;
      if (e.stateT <= 0) { e.state = 'charge'; e.stateT = 0.7; V.sfx.dash(); }
    } else if (e.state === 'charge') {
      e.stateT -= dt;
      vx = Math.cos(e.chargeA) * 640;
      vy = Math.sin(e.chargeA) * 640;
      if (Math.random() < 0.8) particle(e.x, e.y, { speed: 80, life: 0.5, color: '#f2c24e', size: 4, kind: 'ember' });
      if (e.stateT <= 0) {
        e.state = 'walk';
        if (p2) for (let i = 0; i < 14; i++) enemyShoot(e, (i / 14) * Math.PI * 2, 230, e.dmg * 0.7, 6, '#ffb547', 'orb');
      }
    }
    return { vx, vy };
  }

  function updateEProjs(dt) {
    const P = G.player;
    for (const p of G.eprojs) {
      p.life -= dt;
      p.trail.push(p.x, p.y);
      if (p.trail.length > 12) p.trail.splice(0, 2);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (P.falling <= 0 && V.dist2(p.x, p.y, P.x, P.y) < (p.r + P.r - 3) ** 2 && P.inv <= 0) {
        hurtPlayer(p.dmg, p.x, p.y);
        p.life = 0;
        for (let i = 0; i < 8; i++) particle(p.x, p.y, { speed: 160, life: 0.3, color: p.color, size: 2, kind: 'spark' });
      }
      if (p.x < -400 || p.y < -400 || p.x > ARENA + 400 || p.y > ARENA + 400) p.life = 0;
    }
    G.eprojs = G.eprojs.filter((p) => p.life > 0);
  }

  function updatePickups(dt) {
    const P = G.player;
    for (const k of G.pickups) {
      k.t += dt;
      const p = G.plats[k.plat];
      if (p && !solidState(p)) continue;
      if (P.falling > 0) continue;
      const d = Math.hypot(P.x - k.x, P.y - k.y);
      if (k.kind === 'weapon') {
        if (d < P.r + 20) { equip(k.w); k.taken = true; }
      } else if (k.kind === 'heart') {
        if (d < 80) {
          k.x += ((P.x - k.x) / d) * 300 * dt;
          k.y += ((P.y - k.y) / d) * 300 * dt;
        }
        if (d < P.r + 12) { heal(k.amt); k.taken = true; }
      }
    }
    G.pickups = G.pickups.filter((k) => !k.taken);
  }

  function updateParticles(dt) {
    for (const p of G.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.grav * dt;
      const f = p.kind === 'smoke' ? 0.96 : 0.9;
      p.vx *= f;
      p.vy *= p.grav ? 1 : f;
      p.rot += p.vr * dt;
    }
    G.particles = G.particles.filter((p) => p.life > 0);
    for (const t of G.texts) { t.life -= dt; t.y -= 38 * dt; }
    G.texts = G.texts.filter((t) => t.life > 0);
  }

  // ================================================================ render
  let lights = [];
  function addLight(x, y, r, a, color, ca) {
    lights.push({ x, y, r, a, color, ca: ca || 0 });
  }

  function draw(time) {
    lights = [];
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const zoom = G.state === 'title' ? ZOOM * 0.62 : ZOOM;
    V.drawBackdrop(ctx, W, H, G.cam, time, zoom, BACKDROP);

    const sh = G.cam.shake;
    const sx = sh ? V.rand(-sh, sh) * 0.6 : 0;
    const sy = sh ? V.rand(-sh, sh) * 0.6 : 0;
    const ox = W / 2 - G.cam.x * zoom + sx, oy = H / 2 - G.cam.y * zoom + sy;
    ctx.setTransform(DPR * zoom, 0, 0, DPR * zoom, DPR * ox, DPR * oy);

    drawPlatforms(time);
    drawBridges(time);
    drawDecals();
    if (G.state !== 'title') {
      drawTelegraphs(time);
      drawEntities(time);
      drawSlashes();
      drawProjs(time);
      drawEProjs();
    } else {
      drawBraziers(time);
    }
    drawParticles();
    drawTexts();

    // lighting
    drawLighting(zoom, ox, oy);

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    V.drawForeClouds(ctx, W, H, G.cam, time, zoom, BACKDROP);
    drawVignette();
    if (G.state === 'title') { drawTitle(time); return; }
    drawHUD(time);
    if (G.banner && G.state === 'play') drawBanner();
    if (G.state === 'pause') drawPause();
    if (G.state === 'over' || G.state === 'win') drawEnd(time);
  }

  function drawPlatforms(time) {
    for (const p of G.plats) if (p.state === 'sink' || p.state === 'rise') drawPlat(p, time);
    for (const p of G.plats) if (solidState(p)) drawPlat(p, time);
  }

  function drawPlat(p, time) {
    const o = platXform(p);
    ctx.save();
    ctx.globalAlpha = o.a;
    ctx.translate(p.x + PS / 2 + o.dx, p.y + PS / 2 + o.dy);
    ctx.scale(o.s, o.s);
    ctx.translate(-PS / 2, -PS / 2);
    if (p.state === 'sink' || p.state === 'rise') ctx.filter = `brightness(${0.4 + o.a * 0.6})`;
    ctx.drawImage(p.under, 0, PS - V.UNDER_TOP);
    if (p.waterfall) drawWaterfall(p.waterfall, time);
    ctx.drawImage(p.tex, 0, 0);
    ctx.filter = 'none';
    if (p.state === 'warn') {
      const k = 1 - p.t / WARN_T;
      const pulse = 0.5 + Math.sin(time * 18) * 0.5;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255,${120 - k * 80},40,${0.35 + k * 0.6})`;
      ctx.lineWidth = 1.5 + k * 3;
      ctx.shadowColor = '#ff5a2b';
      ctx.shadowBlur = 10;
      for (const pts of p.cracks) {
        const nseg = Math.max(1, Math.ceil(pts.length * Math.min(1, k * 1.6 + 0.2)));
        ctx.beginPath();
        for (let i = 0; i < nseg; i++) (i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1]));
        ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = `rgba(255,80,40,${0.45 + pulse * 0.45})`;
      ctx.lineWidth = 4;
      V.roundRect(ctx, 3, 3, PS - 6, PS - 6, V.CORNER);
      ctx.stroke();
    }
    if (p.state === 'rise') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(124,242,255,0.6)';
      ctx.lineWidth = 6;
      V.roundRect(ctx, 0, 0, PS, PS, V.CORNER);
      ctx.stroke();
      ctx.restore();
    }
    if (p.riseFx > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(160,220,255,${p.riseFx * 0.7})`;
      ctx.lineWidth = 3;
      const g = (1 - p.riseFx) * 30;
      V.roundRect(ctx, -g, -g, PS + g * 2, PS + g * 2, V.CORNER + g);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    if (o.a > 0.3 && p.state !== 'gone') {
      const c = bindXf(p, p.x + PS / 2, p.y + PS / 2);
      if (p.state === 'rise') addLight(c.x, c.y, 360 * c.s, 0.5 * o.a, '#7cf2ff', 0.25);
      if (p.state === 'warn') addLight(c.x, c.y, 260, 0.3, '#ff5a2b', 0.18 * (1 - p.t / WARN_T));
      if (p.kind === 'shrine') addLight(c.x, c.y, 420 * c.s, 0.6 * o.a, '#ffd95a', 0.06);
    }
  }

  function drawWaterfall(wx, time) {
    const top = PS - 6, h = 300, w = 26;
    const g = ctx.createLinearGradient(0, top, 0, top + h);
    g.addColorStop(0, 'rgba(170,220,255,0.95)');
    g.addColorStop(0.7, 'rgba(170,220,255,0.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(wx - w / 2, top);
    ctx.lineTo(wx + w / 2, top);
    ctx.lineTo(wx + w / 2 + 10, top + h);
    ctx.lineTo(wx - w / 2 - 10, top + h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const lx = wx - w / 2 + 4 + i * 4.5;
      const off = (time * 220 + i * 37) % 60;
      for (let y = top + off; y < top + h * 0.8; y += 60) {
        ctx.globalAlpha = 0.6 * (1 - (y - top) / h);
        ctx.beginPath();
        ctx.moveTo(lx, y);
        ctx.lineTo(lx + (y - top) * 0.03, y + 18);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    // little pool at the lip
    ctx.fillStyle = 'rgba(120,190,240,0.85)';
    ctx.beginPath();
    ctx.ellipse(wx, PS - 22, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBridges(time) {
    for (const b of BRIDGES) {
      const up = bridgeUp(b);
      if (b.active && !up) {
        // collapse: planks tumble down
        for (let i = 0; i < 14; i++) {
          const t = Math.random();
          const px = b.horiz ? b.x + t * b.w : b.x + V.rand(10, b.w - 10);
          const py = b.horiz ? b.y + V.rand(10, b.h - 10) : b.y + t * b.h;
          particle(px, py, { vx: V.rand(-40, 40), vy: V.rand(-40, 20), life: V.rand(0.6, 1), color: '#8a5a32', size: V.rand(5, 9), kind: 'shard', grav: 600 });
        }
      }
      if (!b.active && up) {
        for (let i = 0; i < 8; i++) particle(b.x + b.w / 2, b.y + b.h / 2, { speed: 100, life: 0.5, color: '#d8c49a', size: 3, kind: 'dot' });
      }
      b.active = up;
      if (!up) continue;
      const pa = G.plats[b.a], pb = G.plats[b.b];
      const shake = pa.state === 'warn' || pb.state === 'warn' ? 2 : 0;
      const sx = shake ? V.rand(-shake, shake) : 0, sy = shake ? V.rand(-shake, shake) : 0;
      ctx.save();
      ctx.translate(b.x + b.w / 2 + sx, b.y + b.h / 2 + sy);
      if (!b.horiz) ctx.rotate(Math.PI / 2);
      const len = b.horiz ? b.w : b.h;
      ctx.drawImage(BRIDGE_TEX, -len / 2, -BRIDGE_TEX.height / 2);
      ctx.restore();
      // posts at the four ends
      const posts = b.horiz
        ? [[b.x + 4, b.y + 4], [b.x + 4, b.y + b.h - 4], [b.x + b.w - 4, b.y + 4], [b.x + b.w - 4, b.y + b.h - 4]]
        : [[b.x + 4, b.y + 4], [b.x + b.w - 4, b.y + 4], [b.x + 4, b.y + b.h - 4], [b.x + b.w - 4, b.y + b.h - 4]];
      for (const [px, py] of posts) V.drawBridgePost(ctx, px + sx, py + sy);
    }
  }

  function drawDecals() {
    for (const d of G.decals) {
      const p = G.plats[d.plat];
      if (!p || p.state === 'gone') continue;
      const b = bindXf(p, d.x, d.y);
      ctx.save();
      ctx.globalAlpha = 0.28 * b.a;
      ctx.translate(b.x, b.y);
      ctx.rotate(d.rot);
      ctx.scale(b.s, b.s * 0.65);
      ctx.fillStyle = V.shade(d.color, -0.5);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rr = d.r * (i % 2 ? 0.6 : 1);
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawTelegraphs(time) {
    for (const e of G.enemies) {
      if (e.dead || e.rising || e.falling > 0) continue;
      if ((e.ai === 'charger' || e.boss) && e.state === 'wind') {
        const len = e.boss ? 520 : 470;
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.chargeA);
        const g = ctx.createLinearGradient(0, 0, len, 0);
        g.addColorStop(0, 'rgba(255,50,40,0.45)');
        g.addColorStop(1, 'rgba(255,50,40,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, -e.r, len, e.r * 2);
        ctx.strokeStyle = `rgba(255,90,60,${0.5 + Math.sin(time * 30) * 0.3})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 10]);
        ctx.strokeRect(0, -e.r, len, e.r * 2);
        ctx.restore();
      }
      if (e.ai === 'lunger' && e.state === 'wind') {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(e.lungeA || 0);
        ctx.fillStyle = 'rgba(255,60,40,0.25)';
        ctx.beginPath();
        ctx.moveTo(0, -e.r * 0.8);
        ctx.lineTo(120, -e.r * 0.4);
        ctx.lineTo(120, e.r * 0.4);
        ctx.lineTo(0, e.r * 0.8);
        ctx.fill();
        ctx.restore();
      }
      if (e.ai === 'bomber' && e.fuse != null) {
        const R = e.elite ? 130 : 82;
        ctx.strokeStyle = `rgba(255,106,43,${0.5 + Math.sin(time * 30) * 0.4})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, R, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `rgba(255,106,43,${0.12 * (1 - e.fuse / 0.7)})`;
        ctx.fill();
      }
    }
    for (const hb of G.hitboxes) {
      if (hb.kind === 'circle' && !hb.done) {
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hb.x, hb.y, hb.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (hb.kind === 'circle' && hb.done) {
        const k = 1 - hb.life / hb.max;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(hb.x, hb.y, 0, hb.x, hb.y, hb.radius * (0.7 + k * 0.5));
        g.addColorStop(0, V.rgba('#fff3c0', 0.8 * (1 - k)));
        g.addColorStop(0.5, V.rgba(hb.color, 0.5 * (1 - k)));
        g.addColorStop(1, V.rgba(hb.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(hb.x, hb.y, hb.radius * (0.7 + k * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        addLight(hb.x, hb.y, hb.radius * 3, 0.8 * (1 - k), hb.color, 0.3 * (1 - k));
      }
    }
    for (const p of G.projs) {
      if (!p.lob) continue;
      ctx.strokeStyle = 'rgba(255,120,60,0.55)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.tx, p.ty, p.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawEntities(time) {
    const list = [];
    for (const k of G.pickups) list.push({ y: k.y, f: () => drawPickup(k, time) });
    for (const e of G.enemies) if (!e.dead) list.push({ y: e.y + (e.flying ? 30 : 0), f: () => drawEnemyAt(e, time) });
    const P = G.player;
    list.push({ y: P.y, f: () => drawPlayer(time) });
    if (G.shrine) {
      const s = G.shrine;
      list.push({ y: s.statue.y + 20, f: () => drawStatue(s, time) });
      for (const o of s.offers) list.push({ y: o.y, f: () => drawOffer(s, o, time) });
    }
    for (const p of G.plats) {
      if (p.state === 'gone' || p.i === CENTER) continue;
      const [bx, by] = brazierPos(p);
      list.push({ y: by, f: () => drawBrazier(p, bx, by, time) });
    }
    list.sort((a, b) => a.y - b.y);
    // shadows first
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (const e of G.enemies) {
      if (e.dead || e.falling > 0) continue;
      let x = e.x, y = e.y, s = 1;
      if (e.rising) { const b = bindXf(e.rising, x, y); x = b.x; y = b.y; s = b.s; }
      ctx.beginPath();
      ctx.ellipse(x, y + e.r * 0.85 * s, e.r * 0.9 * s * (e.flying ? 0.7 : 1), e.r * 0.32 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (P.falling <= 0) {
      ctx.beginPath();
      ctx.ellipse(P.x, P.y + P.r * 0.95, P.r, P.r * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const it of list) it.f();
  }

  function drawBraziers(time) {
    for (const p of G.plats) {
      if (p.state === 'gone' || p.i === CENTER) continue;
      const [bx, by] = brazierPos(p);
      drawBrazier(p, bx, by, time);
    }
  }

  function brazierPos(p) {
    const dx = p.c - 1, dy = p.r - 1;
    const corner = dx !== 0 && dy !== 0;
    const d = corner ? 72 : 128;
    return [p.x + PS / 2 + dx * d, p.y + PS / 2 + dy * d];
  }

  function drawBrazier(p, x, y, time) {
    const b = bindXf(p, x, y);
    if (b.a <= 0.02) return;
    ctx.save();
    ctx.globalAlpha = b.a;
    ctx.translate(b.x, b.y);
    ctx.scale(b.s, b.s);
    // pedestal
    ctx.fillStyle = '#1c1624';
    ctx.beginPath();
    ctx.ellipse(0, 8, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = V.metalGrad(ctx, -6, 0, 6, 0, '#4a4256');
    ctx.fillRect(-4, -6, 8, 14);
    ctx.fillStyle = V.goldGrad(ctx, -12, -14, 12, -4);
    ctx.beginPath();
    ctx.moveTo(-12, -12);
    ctx.lineTo(12, -12);
    ctx.lineTo(7, -4);
    ctx.lineTo(-7, -4);
    ctx.closePath();
    ctx.fill();
    // flame
    const f = Math.sin(time * 13 + x) * 0.15 + Math.sin(time * 7.3 + y) * 0.1;
    ctx.globalCompositeOperation = 'lighter';
    V.glow(ctx, 0, -20, 28, '#ff8a2b', 0.5);
    const layers = [['#ff4d1a', 1], ['#ffa83d', 0.7], ['#fff2b0', 0.4]];
    for (const [c, s] of layers) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(-9 * s, -12);
      ctx.quadraticCurveTo(-10 * s, -26 * s, (f * 10) * s, -38 * s * (1 + f));
      ctx.quadraticCurveTo(10 * s, -26 * s, 9 * s, -12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    if (b.a > 0.4) addLight(b.x, b.y - 20 * b.s, 210 * b.s * (1 + f * 0.15), 0.75 * b.a, '#ff8a2b', 0.16);
  }

  function drawEnemyAt(e, time) {
    let x = e.x, y = e.y, s = 1, a = 1;
    if (e.rising) { const b = bindXf(e.rising, x, y); x = b.x; y = b.y; s = b.s; a = b.a; }
    if (e.falling > 0) {
      const k = 1 - e.falling / 0.6;
      y += k * k * 240;
      s = 1 - k * 0.6;
      a = 1 - k;
    }
    if (e.spawnT > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      V.glow(ctx, x, y, e.r * 3, '#9fd3ff', e.spawnT * 1.5);
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y);
    ctx.scale(s, s);
    V.drawEnemy(ctx, e, time);
    ctx.restore();
    if (!e.boss && (e.elite || e.heavy || e.hp < e.maxHp) && e.hp < e.maxHp && !e.rising) {
      const w = Math.max(26, e.r * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(x - w / 2 - 1, y - e.r - 15, w + 2, 6);
      ctx.fillStyle = e.elite ? '#ffb547' : '#ff4d5e';
      ctx.fillRect(x - w / 2, y - e.r - 14, w * V.clamp(e.hp / e.maxHp, 0, 1), 4);
    }
    if (e.type === 'wisp') addLight(x, y - 10, 110, 0.5 * a, e.color, 0.2);
    if (e.type === 'hexer' && e.state === 'cast') addLight(x, y, 140, 0.6, '#ff4dd8', 0.3);
    if (e.type === 'beetle') addLight(x, y, e.fuse != null ? 140 : 70, 0.5, '#ff6a2b', 0.2);
    if (e.boss) addLight(x, y - 20, 320, 0.8, e.hp < e.maxHp * 0.5 ? '#ff3b3b' : '#7f6cff', 0.25);
    if (e.elite) addLight(x, y, 140, 0.5, '#ffb547', 0.2);
  }

  function drawPlayer(time) {
    const P = G.player, w = P.weapon;
    let x = P.x, y = P.y, s = 1, alpha = 1;
    if (P.falling > 0) {
      const k = 1 - P.falling / 0.75;
      x = P.fallX;
      y = P.fallY + k * k * 260;
      s = 1 - k * 0.7;
      alpha = 1 - k;
    }
    if (P.inv > 0 && P.falling <= 0 && P.dashT <= 0 && P.flash <= 0 && Math.floor(time * 20) % 2 === 0) alpha *= 0.55;
    const bob = Math.sin(P.walk) * 1.5;
    const facingLeft = Math.cos(P.angle) < 0;
    const fx = facingLeft ? -1 : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y + bob);
    ctx.scale(s, s);

    const behind = Math.sin(P.angle) < -0.2;
    const drawW = () => {
      let wa = P.angle;
      if (w.type === 'swing' && P.swing > 0) {
        const arc = Math.min(w.arc, Math.PI * 1.3);
        wa = P.angle + P.swingDir * (arc / 2) * (P.swing * 2 - 1);
      }
      ctx.save();
      ctx.rotate(wa);
      let reach = 8;
      if (w.type === 'thrust' && P.swing > 0) reach += P.swing * 26;
      ctx.translate(reach, 3);
      if (w.tier >= 2) { ctx.shadowColor = w.color; ctx.shadowBlur = 10; }
      V.drawWeapon(ctx, w, w.len * Math.min(P.mods.size, 1.6));
      ctx.restore();
    };
    if (behind) drawW();

    // cape
    const capeSway = Math.sin(P.walk * 0.5) * 3;
    const cg = ctx.createLinearGradient(0, -6, 0, 20);
    cg.addColorStop(0, '#a3162e');
    cg.addColorStop(1, '#4a0a18');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.quadraticCurveTo(-fx * 18 + capeSway, 10, -fx * 6, 20);
    ctx.lineTo(fx * 4, 18);
    ctx.quadraticCurveTo(fx * 14, 8, 10, -5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = V.goldGrad(ctx, 0, 10, 0, 20);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-fx * 6, 20);
    ctx.lineTo(fx * 4, 18);
    ctx.stroke();
    // body armour
    const bg = ctx.createRadialGradient(-4, -2, 1, 0, 3, P.r + 2);
    bg.addColorStop(0, P.flash > 0 ? '#fff' : '#e8eef8');
    bg.addColorStop(0.45, P.flash > 0 ? '#fff' : '#8fa4c8');
    bg.addColorStop(1, P.flash > 0 ? '#fff' : '#2a3450');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(0, 4, P.r * 0.9, P.r, 0, 0, Math.PI * 2);
    ctx.fill();
    // gold belt + chest emblem
    ctx.fillStyle = V.goldGrad(ctx, 0, 6, 0, 10);
    ctx.fillRect(-P.r * 0.85, 7, P.r * 1.7, 3);
    V.gem(ctx, 0, 0, 2.6, '#5fb7ff');
    // head
    const hg = ctx.createRadialGradient(-2, -12, 1, 0, -9, 9);
    hg.addColorStop(0, P.flash > 0 ? '#fff' : '#ffe2c4');
    hg.addColorStop(1, P.flash > 0 ? '#fff' : '#c8906a');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(0, -10, 8.5, 0, Math.PI * 2);
    ctx.fill();
    // hair
    ctx.fillStyle = '#4a2a18';
    ctx.beginPath();
    ctx.arc(0, -12, 8.6, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();
    // crown
    ctx.fillStyle = V.goldGrad(ctx, 0, -24, 0, -15);
    ctx.beginPath();
    ctx.moveTo(-7.5, -15);
    ctx.lineTo(-8, -22);
    ctx.lineTo(-4, -18);
    ctx.lineTo(0, -24);
    ctx.lineTo(4, -18);
    ctx.lineTo(8, -22);
    ctx.lineTo(7.5, -15);
    ctx.closePath();
    ctx.fill();
    V.gem(ctx, 0, -17.5, 1.6, '#ff4d5e');
    // eyes
    if (!behind) {
      ctx.fillStyle = '#1a1020';
      const ex = Math.cos(P.angle) * 2.5;
      ctx.fillRect(-3.8 + ex, -10.5, 2, 2.8);
      ctx.fillRect(1.8 + ex, -10.5, 2, 2.8);
    }
    if (!behind) drawW();
    ctx.restore();
    ctx.globalAlpha = 1;

    if (P.falling <= 0) {
      addLight(P.x, P.y, 380, 1, '#ffe2b0', 0.1);
      if (!w.base) addLight(P.x, P.y, 120, 0.4, w.color, 0.18);
      if (P.inv > 0.6) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(160,220,255,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(P.x, P.y, P.r + 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawPickup(k, time) {
    const p = G.plats[k.plat];
    let x = k.x, y = k.y, s = 1, a = 1;
    if (p) {
      if (p.state === 'gone') return;
      const b = bindXf(p, x, y);
      x = b.x; y = b.y; s = b.s; a = b.a;
    }
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y);
    ctx.scale(s, s);
    if (k.kind === 'weapon') {
      const w = k.w;
      const tc = V.TIER_COLORS[w.tier];
      const glowC = w.tier >= 2 ? tc : w.color;
      // light beam
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bh = w.tier === 3 ? 220 : w.tier === 2 ? 160 : 110;
      const bgr = ctx.createLinearGradient(0, -bh, 0, 0);
      bgr.addColorStop(0, V.rgba(glowC, 0));
      bgr.addColorStop(1, V.rgba(glowC, 0.2));
      ctx.fillStyle = bgr;
      ctx.fillRect(-14, -bh, 28, bh);
      ctx.fillRect(-5, -bh, 10, bh);
      ctx.restore();
      // carved pedestal with a rune ring
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(4, 6, 30, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = V.metalGrad(ctx, -28, 0, 28, 0, '#8a8274');
      ctx.beginPath();
      ctx.ellipse(0, 3, 27, 11, 0, 0, Math.PI);
      ctx.lineTo(-27, -1);
      ctx.ellipse(0, -1, 27, 11, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fill();
      const pg = ctx.createRadialGradient(-6, -4, 2, 0, -1, 27);
      pg.addColorStop(0, '#d8d0c0');
      pg.addColorStop(1, '#8a8070');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(0, -1, 27, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = V.goldGrad(ctx, -27, -12, 27, 10);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.save();
      ctx.translate(0, -1);
      ctx.scale(1, 0.42);
      ctx.rotate(time * 0.8);
      ctx.strokeStyle = V.rgba(glowC, 0.85);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.fillStyle = V.rgba(glowC, 0.9);
        ctx.fillRect(14, -1.5, 6, 3);
      }
      ctx.restore();
      // floating weapon
      const fy = -26 + Math.sin(time * 2.5 + k.x) * 5;
      ctx.save();
      ctx.translate(0, fy);
      ctx.rotate(-Math.PI / 4 + Math.sin(time * 1.5 + k.y) * 0.1);
      const L = w.len * 1.3;
      ctx.translate(-L / 2, 0);
      ctx.shadowColor = V.rgba(glowC, 0.8);
      ctx.shadowBlur = 7;
      V.drawWeapon(ctx, w, L);
      ctx.restore();
      // orbiting sparkles for rare / legendary
      const ns = w.tier >= 3 ? 5 : w.tier === 2 ? 3 : 1;
      for (let i = 0; i < ns; i++) {
        const a = time * 1.6 + (i / ns) * Math.PI * 2 + k.x;
        const tw = 0.5 + 0.5 * Math.sin(time * 6 + i * 2.1);
        V.twinkle(ctx, Math.cos(a) * 30, fy + Math.sin(a) * 14, 1.5 + tw * 2.2, glowC);
      }
      // label when near
      const P = G.player;
      if (P && Math.hypot(P.x - k.x, P.y - k.y) < 190) {
        ctx.font = `700 13px ${V.FONT}`;
        const tw = ctx.measureText(w.name).width;
        ctx.fillStyle = 'rgba(10,6,16,0.8)';
        V.roundRect(ctx, -tw / 2 - 8, -88, tw + 16, 20, 5);
        ctx.fill();
        ctx.strokeStyle = V.rgba(tc, 0.7);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = tc;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(w.name, 0, -78);
      }
      if (a > 0.5) addLight(x, y - 20, 130, 0.55, glowC, 0.25);
    } else {
      const fy = -10 + Math.sin(time * 4 + k.x) * 3;
      ctx.save();
      ctx.translate(0, fy);
      ctx.globalCompositeOperation = 'lighter';
      V.glow(ctx, 0, 0, 22, '#ff4d6d', 0.5);
      ctx.restore();
      ctx.translate(0, fy);
      const g = ctx.createRadialGradient(-3, -4, 1, 0, 0, 12);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.4, '#ff7a8f');
      g.addColorStop(1, '#a0102a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 9);
      ctx.bezierCurveTo(-13, 0, -8, -11, 0, -4);
      ctx.bezierCurveTo(8, -11, 13, 0, 0, 9);
      ctx.fill();
      ctx.strokeStyle = V.goldGrad(ctx, 0, -10, 0, 10);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      if (a > 0.5) addLight(x, y, 80, 0.4, '#ff4d6d', 0.2);
    }
    ctx.restore();
  }

  function drawStatue(s, time) {
    const p = s.p;
    if (p.state === 'gone') return;
    const b = bindXf(p, s.statue.x, s.statue.y);
    const fade = s.claimed ? V.clamp(s.fade / 1.8, 0, 1) : 1;
    ctx.save();
    ctx.globalAlpha = b.a * (0.3 + fade * 0.7);
    ctx.translate(b.x, b.y);
    ctx.scale(b.s, b.s);
    if (s.claimed) ctx.translate(V.rand(-1, 1) * (1 - fade) * 3, 0);
    // halo glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    V.glow(ctx, 0, -96, 90, '#ffd95a', 0.35 * fade + 0.1);
    ctx.restore();
    // plinth
    ctx.fillStyle = V.metalGrad(ctx, 0, 0, 0, 28, '#8a8298');
    V.roundRect(ctx, -46, 0, 92, 26, 4);
    ctx.fill();
    ctx.fillStyle = V.goldGrad(ctx, -46, 0, 46, 6);
    ctx.fillRect(-48, -2, 96, 6);
    ctx.fillRect(-48, 22, 96, 4);
    // wings
    const stone = (y0, y1) => {
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, '#e8e2f0');
      g.addColorStop(1, '#6a6278');
      return g;
    };
    for (const d of [-1, 1]) {
      ctx.fillStyle = stone(-150, -20);
      ctx.beginPath();
      ctx.moveTo(d * 10, -90);
      ctx.quadraticCurveTo(d * 70, -150, d * 84, -110);
      for (let i = 0; i < 5; i++) {
        ctx.quadraticCurveTo(d * (80 - i * 10), -100 + i * 14, d * (72 - i * 12), -86 + i * 14);
      }
      ctx.quadraticCurveTo(d * 30, -40, d * 10, -50);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(60,50,80,0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // robe
    ctx.fillStyle = stone(-110, 0);
    ctx.beginPath();
    ctx.moveTo(-14, -92);
    ctx.lineTo(14, -92);
    ctx.quadraticCurveTo(26, -40, 32, 0);
    ctx.lineTo(-32, 0);
    ctx.quadraticCurveTo(-26, -40, -14, -92);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,50,80,0.35)';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 4, -80);
      ctx.quadraticCurveTo(i * 9, -40, i * 12, 0);
      ctx.stroke();
    }
    // head + halo
    ctx.fillStyle = stone(-120, -95);
    ctx.beginPath();
    ctx.arc(0, -104, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = V.goldGrad(ctx, -20, -130, 20, -110);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -122, 18, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    V.glow(ctx, -4, -105, 6, '#ffd95a', 0.9 * fade);
    V.glow(ctx, 4, -105, 6, '#ffd95a', 0.9 * fade);
    ctx.restore();
    // great sword held point-down
    ctx.save();
    ctx.translate(0, -60);
    ctx.rotate(Math.PI / 2);
    V.drawWeapon(ctx, { shape: 'greatsword', color: '#ffd95a', metal: '#d8d0e8', len: 60, tier: 3 }, 80);
    ctx.restore();
    ctx.restore();
    addLight(b.x, b.y - 80, 300, 0.7 * b.a, '#ffd95a', 0.08 * fade);
  }

  function drawOffer(s, o, time) {
    const p = s.p;
    if (p.state === 'gone') return;
    const b = bindXf(p, o.x, o.y);
    const chosen = s.chosen === o;
    if (s.claimed && !chosen) return;
    const fade = s.claimed ? V.clamp(s.fade / 1.8, 0, 1) : 1;
    ctx.save();
    ctx.globalAlpha = b.a * fade;
    ctx.translate(b.x, b.y);
    ctx.scale(b.s, b.s);
    // pedestal
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = V.metalGrad(ctx, -14, 0, 14, 0, '#9a92a8');
    ctx.fillRect(-12, -30, 24, 34);
    ctx.fillStyle = V.goldGrad(ctx, -18, -36, 18, -28);
    ctx.fillRect(-17, -36, 34, 7);
    ctx.fillRect(-15, 0, 30, 5);
    // floating medallion + beam
    const fy = -70 + Math.sin(time * 2.2 + o.x) * 5;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, fy, 0, -30);
    g.addColorStop(0, V.rgba(o.relic.color, 0.0));
    g.addColorStop(1, V.rgba(o.relic.color, 0.35));
    ctx.fillStyle = g;
    ctx.fillRect(-10, fy, 20, -30 - fy);
    ctx.restore();
    V.medallion(ctx, 0, fy, 20, o.relic.icon, o.relic.color);
    ctx.restore();
    if (!s.claimed && b.a > 0.8) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 13px ${V.FONT}`;
      ctx.fillStyle = '#ffd95a';
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText(o.relic.name, b.x, b.y + 22);
      ctx.fillText(o.relic.name, b.x, b.y + 22);
      const P = G.player;
      let nearest = null, nd = 150;
      for (const q of s.offers) { const d = Math.hypot(P.x - q.x, P.y - q.y); if (d < nd) { nd = d; nearest = q; } }
      if (nearest === o) {
        ctx.font = '12px system-ui, sans-serif';
        ctx.fillStyle = '#ece6f8';
        ctx.strokeText(o.relic.desc, b.x, b.y + 40);
        ctx.fillText(o.relic.desc, b.x, b.y + 40);
        if (o.relic.unique) {
          ctx.font = `700 10px ${V.FONT}`;
          ctx.fillStyle = '#ffb547';
          ctx.fillText('UNIQUE', b.x, b.y + 56);
        }
      }
      ctx.restore();
    }
    addLight(b.x, b.y - 60, 140, 0.6 * b.a * fade, o.relic.color, 0.25);
  }

  function drawSlashes() {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const hb of G.hitboxes) {
      const k = 1 - hb.life / hb.max;
      const fade = 1 - k;
      if (hb.kind === 'arc') {
        const R = hb.range;
        const full = hb.arc >= Math.PI * 2 - 0.01;
        const prog = Math.min(1, k * 1.8);
        const start = full ? hb.a : hb.a - (hb.arc / 2) * hb.dir;
        const end = start + hb.arc * prog * hb.dir;
        const a0 = Math.min(start, end), a1 = Math.max(start, end);
        const g = ctx.createRadialGradient(hb.x, hb.y, R * 0.35, hb.x, hb.y, R);
        g.addColorStop(0, V.rgba(hb.color, 0));
        g.addColorStop(0.7, V.rgba(hb.color, 0.35 * fade));
        g.addColorStop(0.95, V.rgba('#ffffff', 0.85 * fade));
        g.addColorStop(1, V.rgba('#ffffff', 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(hb.x, hb.y, R, a0, a1);
        ctx.arc(hb.x, hb.y, R * 0.45, a1, a0, true);
        ctx.closePath();
        ctx.fill();
        addLight(hb.x + Math.cos(hb.a) * R * 0.6, hb.y + Math.sin(hb.a) * R * 0.6, R * 1.4, 0.4 * fade, hb.color, 0.15 * fade);
      } else if (hb.kind === 'line') {
        ctx.save();
        ctx.translate(hb.x, hb.y);
        ctx.rotate(hb.a);
        const g = ctx.createLinearGradient(0, 0, hb.len, 0);
        g.addColorStop(0, V.rgba(hb.color, 0));
        g.addColorStop(0.7, V.rgba(hb.color, 0.5 * fade));
        g.addColorStop(1, V.rgba('#ffffff', 0.9 * fade));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(14, -hb.width / 2);
        ctx.lineTo(hb.len - 12, -hb.width / 5);
        ctx.lineTo(hb.len + 12, 0);
        ctx.lineTo(hb.len - 12, hb.width / 5);
        ctx.lineTo(14, hb.width / 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawTrail(p, color, width) {
    const t = p.trail;
    if (t.length < 4) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const n = t.length / 2;
    for (let i = 1; i < n; i++) {
      const k = i / n;
      ctx.strokeStyle = V.rgba(color, 0.5 * k);
      ctx.lineWidth = width * k;
      ctx.beginPath();
      ctx.moveTo(t[(i - 1) * 2], t[(i - 1) * 2 + 1]);
      ctx.lineTo(t[i * 2], t[i * 2 + 1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawProjs(time) {
    let lightBudget = 30;
    for (const p of G.projs) {
      if (lightBudget-- > 0) addLight(p.x, p.y, p.kind === 'thrown' ? 160 : 70, 0.45, p.color, 0.2);
      if (p.lob) {
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 9, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.translate(p.x, p.y - (p.h || 0));
        ctx.rotate(p.spin);
        ctx.translate(-16, 0);
        V.drawWeapon(ctx, p.w, 30);
        ctx.restore();
        continue;
      }
      if (p.kind !== 'thrown' && p.kind !== 'boomer') drawTrail(p, p.color, p.r * 1.6);
      ctx.save();
      ctx.translate(p.x, p.y);
      const a = Math.atan2(p.vy, p.vx);
      switch (p.kind) {
        case 'thrown': {
          drawTrail({ trail: p.trail.map((v, i) => (i % 2 ? v - p.y : v - p.x)) }, p.color, p.r);
          ctx.rotate(p.spin);
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 20;
          const L = p.w.len * 1.3;
          ctx.translate(-L * 0.45, 0);
          V.drawWeapon(ctx, p.w, L);
          break;
        }
        case 'boomer':
          ctx.rotate(p.spin);
          ctx.translate(-p.r, 0);
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          V.drawWeapon(ctx, p.w, p.r * 2.2);
          break;
        case 'arrow':
        case 'bolt': {
          ctx.rotate(a);
          ctx.strokeStyle = p.kind === 'arrow' ? '#d8c49a' : '#9b7b55';
          ctx.lineWidth = p.kind === 'arrow' ? 2 : 3;
          ctx.beginPath();
          ctx.moveTo(-16, 0);
          ctx.lineTo(8, 0);
          ctx.stroke();
          ctx.fillStyle = V.metalGrad(ctx, 0, -4, 0, 4, '#e6e6e6');
          ctx.beginPath();
          ctx.moveTo(14, 0);
          ctx.lineTo(5, -4);
          ctx.lineTo(5, 4);
          ctx.fill();
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(-16, 0);
          ctx.lineTo(-20, -4);
          ctx.lineTo(-12, 0);
          ctx.lineTo(-20, 4);
          ctx.fill();
          break;
        }
        case 'knife':
          ctx.rotate(a);
          ctx.fillStyle = V.metalGrad(ctx, 0, -3, 0, 3, '#e6ebf2');
          ctx.beginPath();
          ctx.moveTo(12, 0);
          ctx.lineTo(-4, -3);
          ctx.lineTo(-4, 3);
          ctx.fill();
          ctx.fillStyle = '#3a2418';
          ctx.fillRect(-11, -2, 7, 4);
          break;
        case 'star':
          ctx.rotate(p.spin);
          ctx.fillStyle = V.metalGrad(ctx, -8, -8, 8, 8, '#cfd6e6');
          V.drawStar(ctx, 4, p.r * 1.7, p.r * 0.5);
          ctx.fill();
          break;
        case 'rock': {
          const g = ctx.createRadialGradient(-2, -2, 1, 0, 0, p.r);
          g.addColorStop(0, '#d8d0c0');
          g.addColorStop(1, '#5a5048');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, p.r, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'wave':
          ctx.rotate(a);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.min(1, p.life / p.maxLife + 0.2);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 6;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.arc(-p.r, 0, p.r * 1.6, -1, 1);
          ctx.stroke();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2;
          ctx.stroke();
          break;
        default: {
          ctx.globalCompositeOperation = 'lighter';
          V.glow(ctx, 0, 0, p.r * 3, p.color, 0.6);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.5, p.color);
          g.addColorStop(1, V.rgba(p.color, 0.3));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  function drawEProjs() {
    for (const p of G.eprojs) {
      drawTrail(p, p.color, p.r * 1.4);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      V.glow(ctx, p.x, p.y, p.r * 3, p.color, 0.55);
      ctx.restore();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.5, 0, Math.PI * 2);
      ctx.fill();
      if (p.kind === 'hex') {
        ctx.strokeStyle = '#2a0a24';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + 1, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    let budget = 25;
    for (const p of G.eprojs) if (budget-- > 0) addLight(p.x, p.y, 70, 0.4, p.color, 0.2);
  }

  function drawParticles() {
    for (const p of G.particles) {
      const k = p.life / p.max;
      switch (p.kind) {
        case 'spark': {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = V.rgba(p.color, k);
          ctx.lineWidth = p.size;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
          ctx.stroke();
          ctx.restore();
          break;
        }
        case 'ember': {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          V.glow(ctx, p.x, p.y, p.size * 3, p.color, 0.6 * k);
          ctx.fillStyle = V.rgba(p.color, k);
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
          ctx.restore();
          break;
        }
        case 'smoke': {
          ctx.globalAlpha = k * 0.5;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1.6 - k * 0.6), 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          break;
        }
        case 'shard': {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = k;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(-p.size, -p.size * 0.4);
          ctx.lineTo(p.size, 0);
          ctx.lineTo(-p.size * 0.6, p.size * 0.5);
          ctx.fill();
          ctx.restore();
          break;
        }
        case 'ring': {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = V.rgba(p.color, k * 0.8);
          ctx.lineWidth = 3 * k + 1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - k * 0.7), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          break;
        }
        case 'ghost': {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          V.glow(ctx, p.x, p.y, p.size * 1.3, p.color, 0.3 * k);
          ctx.restore();
          break;
        }
        default: {
          ctx.globalAlpha = k;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
          ctx.globalAlpha = 1;
        }
      }
    }
  }

  function drawTexts() {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of G.texts) {
      const k = t.life / t.max;
      const pop = 1 + Math.max(0, (k - 0.8) * 2.5);
      ctx.globalAlpha = Math.min(1, k * 2.5);
      ctx.font = `${t.fancy ? '700 ' : 'bold '}${Math.round(t.size * pop)}px ${t.fancy ? V.FONT : 'system-ui, sans-serif'}`;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(10,5,10,0.9)';
      ctx.strokeText(t.txt, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.txt, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawLighting(zoom, ox, oy) {
    const S = LIGHT_SCALE;
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, lightC.width, lightC.height);
    lctx.fillStyle = 'rgba(40,24,70,0.32)';
    lctx.fillRect(0, 0, lightC.width, lightC.height);
    lctx.globalCompositeOperation = 'destination-out';
    for (const L of lights) {
      const x = (L.x * zoom + ox) * S, y = (L.y * zoom + oy) * S, r = L.r * zoom * S;
      if (x < -r || y < -r || x > lightC.width + r || y > lightC.height + r) continue;
      const g = lctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(0,0,0,${L.a})`);
      g.addColorStop(0.5, `rgba(0,0,0,${L.a * 0.55})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(x, y, r, 0, Math.PI * 2);
      lctx.fill();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(lightC, 0, 0, canvas.width, canvas.height);
    if (LOWFX) return;
    // coloured bloom
    ctx.setTransform(DPR * zoom, 0, 0, DPR * zoom, DPR * ox, DPR * oy);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const L of lights) {
      if (!L.ca) continue;
      V.glow(ctx, L.x, L.y, L.r * 0.6, L.color, L.ca);
    }
    ctx.restore();
  }

  function drawVignette() {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const P = G.player;
    if (!P) return;
    const low = P.hp / P.maxHp < 0.3 ? 0.22 + Math.sin(performance.now() / 200) * 0.06 : 0;
    const a = Math.max(G.hurtFlash, low);
    if (a > 0) {
      const g2 = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
      g2.addColorStop(0, 'rgba(180,0,20,0)');
      g2.addColorStop(1, `rgba(180,0,20,${a})`);
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // ================================================================ HUD
  function drawHUD(time) {
    const P = G.player, w = P.weapon, m = P.mods;

    // --- health
    V.frame(ctx, 16, 16, 300, 58);
    V.medallion(ctx, 46, 45, 21, '👑', null);
    const bx = 76, by = 30, bw = 224, bh = 20;
    ctx.fillStyle = '#2a0a12';
    V.roundRect(ctx, bx, by, bw, bh, 4);
    ctx.fill();
    const hk = V.clamp(P.hp / P.maxHp, 0, 1);
    const hg = ctx.createLinearGradient(0, by, 0, by + bh);
    hg.addColorStop(0, '#ff7a8a');
    hg.addColorStop(0.5, '#e0213f');
    hg.addColorStop(1, '#7a0a1e');
    ctx.fillStyle = hg;
    if (hk > 0) {
      V.roundRect(ctx, bx, by, bw * hk, bh, 4);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(bx + 2, by + 2, Math.max(0, bw * hk - 4), 4);
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1;
    for (let v = 25; v < P.maxHp; v += 25) {
      const x = bx + (bw * v) / P.maxHp;
      ctx.beginPath();
      ctx.moveTo(x, by + 3);
      ctx.lineTo(x, by + bh - 3);
      ctx.stroke();
    }
    ctx.strokeStyle = V.goldGrad(ctx, 0, by, 0, by + bh);
    ctx.lineWidth = 1.5;
    V.roundRect(ctx, bx, by, bw, bh, 4);
    ctx.stroke();
    ctx.font = `700 12px ${V.FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText(`${Math.ceil(P.hp)} / ${P.maxHp}`, bx + bw / 2, by + bh / 2 + 1);
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,240,200,0.6)';
    ctx.fillText(P.revive ? '🔥 Phoenix ready' : `${G.relics.length} relic${G.relics.length === 1 ? '' : 's'}`, bx, by + bh + 12);

    // relic medallions
    const counts = new Map();
    for (const r of G.relics) {
      if (!counts.has(r.id)) counts.set(r.id, { r, n: 0 });
      counts.get(r.id).n++;
    }
    let rx = 34;
    for (const { r, n } of counts.values()) {
      V.medallion(ctx, rx, 96, 15, r.icon, null);
      if (n > 1) {
        ctx.font = `700 11px ${V.FONT}`;
        ctx.fillStyle = '#ffd95a';
        ctx.textAlign = 'center';
        ctx.fillText('×' + n, rx + 12, 110);
      }
      rx += 36;
    }

    // --- wave / boss
    const wv = G.wave;
    if (G.boss && !G.boss.dead && !G.boss.rising) {
      const bwid = Math.min(560, W - 360);
      V.frame(ctx, W / 2 - bwid / 2 - 14, 12, bwid + 28, 58);
      V.goldText(ctx, V.BOSS.name.toUpperCase(), W / 2, 30, 16);
      ctx.fillStyle = '#1a0a10';
      ctx.fillRect(W / 2 - bwid / 2, 44, bwid, 14);
      const k = V.clamp(G.boss.hp / G.boss.maxHp, 0, 1);
      const g = ctx.createLinearGradient(0, 44, 0, 58);
      const p2 = k < 0.5;
      g.addColorStop(0, p2 ? '#ff7a6a' : '#c8b0ff');
      g.addColorStop(1, p2 ? '#8a0a10' : '#4a2a8a');
      ctx.fillStyle = g;
      ctx.fillRect(W / 2 - bwid / 2, 44, bwid * k, 14);
      ctx.strokeStyle = V.goldGrad(ctx, 0, 44, 0, 58);
      ctx.strokeRect(W / 2 - bwid / 2, 44, bwid, 14);
    } else if (wv.n > 0) {
      const title = wv.state === 'shrine' ? 'SHRINE' : 'WAVE ' + wv.n;
      V.goldText(ctx, title, W / 2, 34, 30, { glow: 'rgba(255,200,80,0.5)' });
      V.divider(ctx, W / 2, 58, 220);
      let sub = '';
      if (wv.state === 'fight') {
        const left = wv.quota - wv.spawned + aliveCount();
        sub = `${left} foe${left === 1 ? '' : 's'} remain`;
      } else if (wv.state === 'clear') sub = 'Cleared';
      else if (wv.state === 'shrine') sub = G.shrine && !G.shrine.claimed ? 'Walk onto an offering to claim it' : 'The islands stir...';
      else if (wv.state === 'boss') sub = 'Final wave';
      ctx.font = 'italic 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(236,230,248,0.8)';
      ctx.fillText(sub, W / 2, 76);
      ctx.font = `700 10px ${V.FONT}`;
      ctx.fillStyle = 'rgba(255,217,90,0.55)';
      ctx.fillText(`${Math.min(wv.n, FINAL_WAVE)} / ${FINAL_WAVE}`, W / 2, 94);
    } else {
      V.goldText(ctx, 'PREPARE', W / 2, 34, 28);
    }

    // --- minimap
    const mmS = 26, mmG = 4, mmPad = 10;
    const mmW = mmS * 3 + mmG * 2 + mmPad * 2;
    const mx0 = W - mmW - 16, my0 = 16;
    V.frame(ctx, mx0, my0, mmW, mmW);
    for (const p of G.plats) {
      const x = mx0 + mmPad + p.c * (mmS + mmG), y = my0 + mmPad + p.r * (mmS + mmG);
      let col = '#4a4258';
      if (p.kind === 'shrine') col = '#c9a227';
      if (p.state === 'warn') col = Math.sin(time * 18) > 0 ? '#ff5a3d' : '#7a2a1a';
      if (p.state === 'sink' || p.state === 'gone') col = '#0a0610';
      if (p.state === 'rise') col = '#3a8ab0';
      ctx.fillStyle = col;
      V.roundRect(ctx, x, y, mmS, mmS, 3);
      ctx.fill();
      if (p.state === 'gone' || p.state === 'sink') {
        ctx.strokeStyle = 'rgba(160,140,200,0.3)';
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    const toMM = (x, y) => [mx0 + mmPad + (x / ARENA) * (mmS * 3 + mmG * 2), my0 + mmPad + (y / ARENA) * (mmS * 3 + mmG * 2)];
    for (const k of G.pickups) {
      if (k.kind !== 'weapon') continue;
      const [x, y] = toMM(k.x, k.y);
      ctx.fillStyle = V.TIER_COLORS[k.w.tier];
      ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
    }
    ctx.fillStyle = '#ff4d5e';
    for (const e of G.enemies) {
      if (e.dead || e.rising) continue;
      const [x, y] = toMM(e.x, e.y);
      ctx.fillRect(x - 1.5, y - 1.5, e.boss ? 6 : 3, e.boss ? 6 : 3);
    }
    const [px, py] = toMM(P.x, P.y);
    ctx.fillStyle = '#9fd3ff';
    ctx.beginPath();
    ctx.arc(px, py, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `700 13px ${V.FONT}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ece6f8';
    ctx.fillText(`☠ ${G.kills}`, W - 18, my0 + mmW + 16);
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(236,230,248,0.45)';
    ctx.fillText(V.audio.muted ? 'M · sound off' : 'M · sound on', W - 18, my0 + mmW + 32);
    ctx.fillText(LOWFX ? 'Q · low effects' : 'Q · full effects', W - 18, my0 + mmW + 46);

    // --- weapon panel
    const pw = 400, ph = 96;
    const px0 = W / 2 - pw / 2, py0 = H - ph - 16;
    V.frame(ctx, px0, py0, pw, ph);
    const tc = V.TIER_COLORS[w.tier];
    ctx.save();
    const ix = px0 + 14, iy = py0 + 12, isz = 72;
    const ig = ctx.createRadialGradient(ix + isz / 2, iy + isz / 2, 4, ix + isz / 2, iy + isz / 2, isz * 0.7);
    ig.addColorStop(0, V.rgba(w.color, 0.35));
    ig.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = ig;
    V.roundRect(ctx, ix, iy, isz, isz, 8);
    ctx.fill();
    ctx.strokeStyle = tc;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.translate(ix + isz / 2, iy + isz / 2);
    ctx.rotate(-Math.PI / 4);
    const iconL = 62;
    ctx.translate(-iconL / 2, 0);
    ctx.shadowColor = V.rgba(w.color, 0.6);
    ctx.shadowBlur = 5;
    V.drawWeapon(ctx, w, iconL);
    ctx.restore();

    const tx = px0 + 100;
    ctx.textAlign = 'left';
    ctx.font = `700 18px ${V.FONT}`;
    ctx.fillStyle = tc;
    ctx.fillText(w.name, tx, py0 + 24);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(236,230,248,0.6)';
    if (w.base) {
      ctx.fillText('Heirloom · walk over weapons on the islands to wield them', tx, py0 + 44);
    } else {
      ctx.fillText(`${V.TIER_NAMES[w.tier]} · Right-click to throw for ${Math.round(w.throwDmg * m.throwMult * m.dmg)}`, tx, py0 + 44);
      const tbx = tx, tby = py0 + 58, tbw = pw - 116, tbh = 12;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      V.roundRect(ctx, tbx, tby, tbw, tbh, 4);
      ctx.fill();
      const tk = V.clamp(P.weaponT / m.weaponTime, 0, 1);
      const low = P.weaponT < 3;
      const tg = ctx.createLinearGradient(0, tby, 0, tby + tbh);
      if (low && Math.floor(time * 8) % 2) {
        tg.addColorStop(0, '#ffb0a0');
        tg.addColorStop(1, '#b0201a');
      } else {
        tg.addColorStop(0, '#fff2b0');
        tg.addColorStop(1, '#b07a1c');
      }
      ctx.fillStyle = tg;
      V.roundRect(ctx, tbx, tby, Math.max(4, tbw * tk), tbh, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(242,194,78,0.6)';
      ctx.lineWidth = 1;
      V.roundRect(ctx, tbx, tby, tbw, tbh, 4);
      ctx.stroke();
      ctx.font = `700 12px ${V.FONT}`;
      ctx.textAlign = 'right';
      ctx.fillStyle = low ? '#ff9a8a' : '#fff2c0';
      ctx.fillText(P.weaponT.toFixed(1) + 's', px0 + pw - 16, py0 + 84);
      ctx.textAlign = 'left';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(236,230,248,0.45)';
      ctx.fillText('until it shatters', tx, py0 + 84);
    }

    // --- dash orb
    const dk = 1 - V.clamp(P.dashCd / m.dashCd, 0, 1);
    const dx = px0 + pw + 38, dy = py0 + ph / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(14,10,22,0.9)';
    ctx.beginPath();
    ctx.arc(dx, dy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = V.goldGrad(ctx, dx - 24, dy - 24, dx + 24, dy + 24);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = dk >= 1 ? '#9fd3ff' : 'rgba(159,211,255,0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(dx, dy, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * dk);
    ctx.stroke();
    ctx.font = `700 9px ${V.FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText('DASH', dx, dy + 1);
    ctx.restore();

    if (G.t < 14) {
      ctx.textAlign = 'center';
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillStyle = `rgba(236,230,248,${Math.min(1, (14 - G.t) / 3) * 0.85})`;
      ctx.fillText('WASD move  ·  Hold left-click attack  ·  Right-click throw weapon  ·  Space dash  ·  Tab pause', W / 2, py0 - 16);
    }
  }

  function drawBanner() {
    const b = G.banner;
    const a = Math.max(0, Math.min(1, b.t / 0.5, (b.max - b.t) / 0.3));
    ctx.save();
    ctx.globalAlpha = a;
    const y = H * 0.27;
    const g = ctx.createLinearGradient(0, y - 50, 0, y + 60);
    g.addColorStop(0, 'rgba(10,5,20,0)');
    g.addColorStop(0.5, 'rgba(10,5,20,0.55)');
    g.addColorStop(1, 'rgba(10,5,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y - 50, W, 110);
    const size = Math.min(46, W / 18);
    V.goldText(ctx, b.title, W / 2, y, size, { weight: 900, glow: 'rgba(255,190,60,0.6)' });
    V.divider(ctx, W / 2, y + size * 0.75, Math.min(420, W * 0.5));
    ctx.font = 'italic 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.strokeText(b.sub, W / 2, y + size * 0.75 + 24);
    ctx.fillStyle = '#ece6f8';
    ctx.fillText(b.sub, W / 2, y + size * 0.75 + 24);
    ctx.restore();
  }

  function dim(a) {
    ctx.fillStyle = `rgba(5,2,10,${a})`;
    ctx.fillRect(0, 0, W, H);
  }

  function drawPause() {
    dim(0.68);
    const fw = Math.min(560, W - 40), fh = 360;
    const fx = W / 2 - fw / 2, fy = H / 2 - fh / 2;
    V.frame(ctx, fx, fy, fw, fh, { r: 14 });
    V.goldText(ctx, 'PAUSED', W / 2, fy + 46, 40, { weight: 900 });
    V.divider(ctx, W / 2, fy + 78, fw - 120);
    ctx.font = '15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ece6f8';
    const lines = [
      'WASD / Arrows: move   ·   Space: dash',
      'Hold Left Mouse: attack   ·   Right Mouse: throw weapon',
      'Walk over weapons on the islands to wield them (10s each)',
      'Cracking islands sink, so get off them. They rise with new foes and weapons',
      'Every 5 waves the centre island becomes a relic shrine',
      'Knock enemies off the islands! Cross gaps on bridges, or dash over them',
    ];
    lines.forEach((l, i) => ctx.fillText(l, W / 2, fy + 110 + i * 28));
    if (G.relics.length) {
      let x = W / 2 - ((G.relics.length - 1) * 38) / 2;
      for (const r of G.relics) { V.medallion(ctx, x, fy + 290, 15, r.icon, null); x += 38; }
    }
    ctx.font = `700 13px ${V.FONT}`;
    ctx.fillStyle = 'rgba(255,217,90,0.7)';
    ctx.fillText('Tab or click to resume', W / 2, fy + fh - 22);
  }

  function drawEnd(time) {
    const k = Math.min(1, G.endT / 0.8);
    dim(0.72 * k);
    ctx.save();
    ctx.globalAlpha = k;
    const won = G.state === 'win';
    const fw = Math.min(600, W - 40), fh = 400;
    const fx = W / 2 - fw / 2, fy = H / 2 - fh / 2;
    V.frame(ctx, fx, fy, fw, fh, { r: 14 });
    V.goldText(ctx, won ? 'VALOR PROVEN' : 'YOU HAVE FALLEN', W / 2, fy + 52, Math.min(44, W / 16), {
      weight: 900, glow: won ? 'rgba(255,200,80,0.7)' : 'rgba(255,60,60,0.6)',
      color: won ? undefined : '#ff6a6a',
    });
    ctx.font = 'italic 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d8d0e8';
    ctx.fillText(won ? 'The Hollow King is no more. The ancestral blade is yours.' : 'The sky claims another heir... rise and try again.', W / 2, fy + 92);
    V.divider(ctx, W / 2, fy + 116, fw - 140);
    const stats = [
      ['Wave reached', `${Math.min(G.wave.n, FINAL_WAVE)} / ${FINAL_WAVE}`],
      ['Foes slain', G.kills],
      ['Weapons wielded', G.weaponsUsed],
      ['Weapons thrown', G.throws],
      ['Falls from the islands', G.falls],
      ['Damage dealt', Math.round(G.damage).toLocaleString()],
    ];
    stats.forEach(([a, b], i) => {
      const y = fy + 146 + i * 26;
      ctx.textAlign = 'left';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(236,230,248,0.7)';
      ctx.fillText(a, fx + 90, y);
      ctx.textAlign = 'right';
      ctx.font = `700 15px ${V.FONT}`;
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(String(b), fx + fw - 90, y);
    });
    if (G.relics.length) {
      let x = W / 2 - ((G.relics.length - 1) * 36) / 2;
      for (const r of G.relics) { V.medallion(ctx, x, fy + 316, 14, r.icon, null); x += 36; }
    }
    ctx.textAlign = 'center';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(236,230,248,0.5)';
    ctx.fillText(`Best: wave ${best.wave} · ${best.kills} kills · ${best.wins} win${best.wins === 1 ? '' : 's'}`, W / 2, fy + 346);
    if (G.endT > 1) {
      ctx.font = `700 15px ${V.FONT}`;
      ctx.fillStyle = `rgba(255,217,90,${0.6 + Math.sin(time * 4) * 0.4})`;
      ctx.fillText('Click or press Enter to rise again', W / 2, fy + fh - 22);
    }
    ctx.restore();
  }

  const titleWeapons = V.shuffle(V.WEAPONS.filter((w) => w.tier >= 2).slice()).slice(0, 5);
  function drawTitle(time) {
    dim(0.35);
    const cy = H * 0.34;
    // fanned legendary weapons behind the title
    ctx.save();
    ctx.translate(W / 2, cy + 20);
    titleWeapons.forEach((w, i) => {
      ctx.save();
      const a = -Math.PI / 2 + (i - (titleWeapons.length - 1) / 2) * 0.36 + Math.sin(time * 0.8 + i) * 0.02;
      ctx.rotate(a);
      ctx.globalAlpha = 0.85;
      ctx.shadowColor = w.color;
      ctx.shadowBlur = 20;
      V.drawWeapon(ctx, w, Math.min(190, H * 0.24));
      ctx.restore();
    });
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    V.glow(ctx, W / 2, cy, Math.min(W, H) * 0.45, '#ffb547', 0.18);
    ctx.restore();

    const size = Math.min(120, W / 7);
    V.goldText(ctx, 'VALOR', W / 2, cy, size, { weight: 900, glow: 'rgba(255,190,60,0.8)' });
    V.divider(ctx, W / 2, cy + size * 0.6, Math.min(460, W * 0.6));
    ctx.font = `700 ${Math.min(24, W / 30)}px ${V.FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e8e2d0';
    ctx.fillText('R E M A K E', W / 2, cy + size * 0.6 + 30);
    ctx.font = 'italic 17px Georgia, serif';
    ctx.fillStyle = '#d8d0e8';
    ctx.fillText('Islands fall. Weapons rise. Every blade lasts but ten seconds.', W / 2, cy + size * 0.6 + 68);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(236,230,248,0.65)';
    ctx.fillText('WASD move  ·  Hold left-click attack  ·  Right-click throw  ·  Space dash  ·  Tab pause  ·  M mute', W / 2, cy + size * 0.6 + 100);
    ctx.font = `700 22px ${V.FONT}`;
    ctx.fillStyle = `rgba(255,217,90,${0.6 + Math.sin(time * 3) * 0.4})`;
    ctx.fillText('Click to begin', W / 2, cy + size * 0.6 + 150);
    if (best.wave > 0) {
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(236,230,248,0.5)';
      ctx.fillText(`Best: wave ${best.wave} · ${best.kills} kills · ${best.wins} win${best.wins === 1 ? '' : 's'}`, W / 2, cy + size * 0.6 + 182);
    }
  }

  // ================================================================ loop
  G = makeWorld('title');
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000);
    last = now;
    update(dt);
    draw(now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // hooks for automated testing
  window.VALOR = {
    get G() { return G; },
    newRun,
    step(dt, n) { for (let i = 0; i < n; i++) update(dt); },
    mouse, keys, throwWeapon, tryDash, onSolid, navTarget,
  };
})();
