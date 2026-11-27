(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  let W = 0, H = 0, DPR = 1, ZOOM = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ZOOM = V.clamp(Math.min(W / 1150, H / 720), 0.55, 1.4);
  }
  window.addEventListener('resize', resize);
  resize();

  const WORLD = { w: 3000, h: 3000 };
  const RUN_LENGTH = 300; // seconds until the boss arrives
  const MAX_ENEMIES = 260;
  const THROW_LOCK = 0.35; // can't throw right after a new weapon arrives

  // ---------------------------------------------------------------- input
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
    if (e.button === 2) onRightClick();
  });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) mouse.left = false; });

  function mouseWorld() {
    return {
      x: (mouse.x - W / 2) / ZOOM + G.cam.x,
      y: (mouse.y - H / 2) / ZOOM + G.cam.y,
    };
  }

  function onKeyPress(k) {
    if (k === 'm') {
      V.audio.muted = !V.audio.muted;
      V.store.set('muted', V.audio.muted);
      return;
    }
    if (G.state === 'title' || G.state === 'over' || G.state === 'win') {
      if (k === 'enter' || k === ' ') newRun();
      return;
    }
    if (G.state === 'relic') {
      const n = parseInt(k, 10);
      if (n >= 1 && n <= G.relicChoices.length) chooseRelic(n - 1);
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
    if (G.state === 'title' || G.state === 'over' || G.state === 'win') {
      if (G.state !== 'title' && G.endT < 0.8) return; // avoid accidental instant restarts
      newRun();
      mouse.left = false;
    } else if (G.state === 'pause') {
      G.state = 'play';
      mouse.left = false;
    } else if (G.state === 'relic') {
      for (let i = 0; i < (G.cardRects || []).length; i++) {
        const r = G.cardRects[i];
        if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) {
          chooseRelic(i);
          break;
        }
      }
      mouse.left = false;
    }
  }

  function onRightClick() {
    if (G.state === 'play') throwWeapon();
  }

  // ---------------------------------------------------------------- state
  let G = { state: 'title', t: 0, cam: { x: WORLD.w / 2, y: WORLD.h / 2, shake: 0 }, endT: 0 };
  let best = V.store.get('best', { time: 0, kills: 0, wins: 0 });

  function newRun() {
    G = {
      state: 'play',
      t: 0,
      endT: 0,
      spawnTimer: 1,
      eliteTimer: 40,
      statueTimer: 10,
      bossSpawned: false,
      boss: null,
      enemies: [],
      projs: [],
      eprojs: [],
      hitboxes: [],
      particles: [],
      texts: [],
      pickups: [],
      statues: [],
      decals: [],
      cam: { x: WORLD.w / 2, y: WORLD.h / 2, shake: 0 },
      relics: [],
      relicChoices: null,
      pendingRelics: 0,
      cardRects: [],
      kills: 0,
      weaponsUsed: 0,
      throws: 0,
      damage: 0,
      deco: makeDeco(),
      banner: null,
      nextWeapon: null,
      hurtFlash: 0,
    };
    G.player = {
      x: WORLD.w / 2,
      y: WORLD.h / 2,
      r: 14,
      hp: 100,
      maxHp: 100,
      angle: 0,
      dashCd: 0,
      dashT: 0,
      dx: 1,
      dy: 0,
      inv: 0,
      flash: 0,
      atkCd: 0,
      weapon: null,
      weaponT: 0,
      revive: false,
      walk: 0,
      swing: 0,
      swingDir: 1,
      mods: {
        dmg: 1, atkSpd: 1, speed: 1, weaponTime: 10, throwMult: 1, dashCd: 1.1,
        crit: 0.05, size: 1, extraProj: 0, lifeOnKill: 0, thorns: 0, armor: 0,
        explodeChance: 0, swapShield: 0, throwSplit: 0, pickup: 1, luck: 0,
      },
    };
    G.nextWeapon = rollWeapon(null);
    equipNext(true);
    spawnStatue(380);
    showBanner('SURVIVE', 'Every weapon lasts only 10 seconds');
  }

  function makeDeco() {
    const deco = [];
    for (let i = 0; i < 420; i++) {
      deco.push({
        x: Math.random() * WORLD.w,
        y: Math.random() * WORLD.h,
        kind: V.pick(['grass', 'grass', 'grass', 'stone', 'skull', 'crack']),
        s: V.rand(0.6, 1.3),
        rot: Math.random() * Math.PI * 2,
      });
    }
    return deco;
  }

  function showBanner(title, sub) {
    G.banner = { title, sub, t: 2.8 };
  }

  // ---------------------------------------------------------------- weapons
  function rollWeapon(excludeId) {
    const t = G.t || 0;
    const luck = G.player ? G.player.mods.luck : 0;
    const pool = V.WEAPONS.filter((w) => w.id !== excludeId);
    return V.weightedPick(pool, (w) => {
      if (w.tier === 1) return Math.max(0.6, 3 - t / 120 - luck);
      if (w.tier === 2) return 1.6 + t / 120 + luck;
      return 0.5 + t / 80 + luck * 1.5;
    });
  }

  function equipNext(initial) {
    const P = G.player;
    P.weapon = G.nextWeapon;
    G.nextWeapon = rollWeapon(P.weapon.id);
    P.weaponT = P.mods.weaponTime;
    P.atkCd = Math.min(P.atkCd, 0.12);
    G.weaponsUsed++;
    if (!initial) {
      V.sfx.swap();
      addText(P.x, P.y - 34, P.weapon.name, V.TIER_COLORS[P.weapon.tier], 16, 1.1);
      if (P.mods.swapShield > 0) P.inv = Math.max(P.inv, P.mods.swapShield);
      burst(P.x, P.y, P.weapon.color, 14, 160);
    }
  }

  function attack(w) {
    const P = G.player, m = P.mods;
    const a = P.angle;
    const s = m.size;
    const dmg = w.dmg * m.dmg;
    P.swing = 1;
    P.swingDir *= -1;

    switch (w.type) {
      case 'swing': {
        G.hitboxes.push({
          kind: 'arc', follow: true, a, arc: w.arc, range: w.range * s, life: 0.14, max: 0.14,
          dmg, knock: w.knock || 200, hit: new Set(), color: w.color, dir: P.swingDir, w,
        });
        if (w.wave) {
          spawnProj({
            x: P.x, y: P.y, a, speed: 620, r: 18 * s, dmg: dmg * 0.6, pierce: 99, life: 0.55,
            color: w.color, kind: 'wave', knock: 120,
          });
        }
        V.sfx.swing();
        break;
      }
      case 'thrust': {
        const n = w.count || 1;
        for (let i = 0; i < n; i++) {
          const aa = a + (i - (n - 1) / 2) * (w.spread || 0);
          G.hitboxes.push({
            kind: 'line', follow: true, a: aa, len: w.range * s, width: (w.width || 20) * s,
            life: 0.12, max: 0.12, dmg, knock: w.knock || 220, hit: new Set(), color: w.color, w,
          });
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
            x: P.x + Math.cos(aa) * 18, y: P.y + Math.sin(aa) * 18, a: aa, speed: w.speed,
            r: (w.size || 5) * s, dmg, pierce: w.pierce || 0, life: w.life || 1, color: w.color,
            kind: w.proj || 'bolt', explode: w.explode ? w.explode * s : 0, slow: w.slow || 0,
            homing: w.homing || 0, knock: w.knock || 90,
          });
        }
        V.sfx.shoot();
        break;
      }
      case 'boomerang': {
        const n = 1 + m.extraProj;
        for (let i = 0; i < n; i++) {
          const aa = a + (i - (n - 1) / 2) * 0.3;
          spawnProj({
            x: P.x, y: P.y, a: aa, speed: w.speed, r: w.size * s, dmg, pierce: 999, life: 4,
            color: w.color, kind: 'boomer', knock: 160, boomer: { out: true, dist: 0, range: w.range * s },
            w,
          });
        }
        V.sfx.throw();
        break;
      }
      case 'slam': {
        const mw = mouseWorld();
        const d = Math.min(Math.hypot(mw.x - P.x, mw.y - P.y), w.reach * s);
        G.hitboxes.push({
          kind: 'circle', x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d, radius: w.radius * s,
          delay: w.delay || 0.1, life: (w.delay || 0.1) + 0.25, max: (w.delay || 0.1) + 0.25,
          dmg, knock: 300, done: false, color: w.color,
        });
        V.sfx.swing();
        break;
      }
      case 'lob': {
        const mw = mouseWorld();
        const d = Math.min(Math.hypot(mw.x - P.x, mw.y - P.y), w.reach * s);
        const n = 1 + m.extraProj;
        for (let i = 0; i < n; i++) {
          const aa = a + (i - (n - 1) / 2) * 0.35;
          G.projs.push({
            lob: true, sx: P.x, sy: P.y, tx: P.x + Math.cos(aa) * d, ty: P.y + Math.sin(aa) * d,
            x: P.x, y: P.y, t: 0, flight: w.flight, r: 8, dmg, radius: w.radius * s, color: w.color,
            kind: 'bomb', life: 5, hit: new Set(), pierce: 0, vx: 0, vy: 0,
          });
        }
        V.sfx.throw();
        break;
      }
    }
  }

  function spawnProj(o) {
    G.projs.push({
      x: o.x, y: o.y, vx: Math.cos(o.a) * o.speed, vy: Math.sin(o.a) * o.speed, speed: o.speed,
      r: o.r, dmg: o.dmg, pierce: o.pierce, life: o.life, maxLife: o.life, color: o.color, kind: o.kind,
      explode: o.explode || 0, slow: o.slow || 0, homing: o.homing || 0, knock: o.knock || 90,
      hit: new Set(), boomer: o.boomer || null, thrown: o.thrown || false, w: o.w || null, spin: 0,
    });
  }

  function throwWeapon() {
    const P = G.player, m = P.mods, w = P.weapon;
    if (P.weaponT > m.weaponTime - THROW_LOCK) return;
    const n = m.throwSplit ? 3 : 1;
    const dmg = w.throwDmg * m.throwMult * m.dmg;
    for (let i = 0; i < n; i++) {
      const aa = P.angle + (i - (n - 1) / 2) * 0.28;
      spawnProj({
        x: P.x, y: P.y, a: aa, speed: 760, r: 20 * m.size, dmg, pierce: 7, life: 0.85,
        color: w.color, kind: 'thrown', knock: 380, thrown: true, w,
      });
    }
    G.throws++;
    V.sfx.throw();
    G.cam.shake = Math.max(G.cam.shake, 4);
    equipNext(false);
  }

  function tryDash() {
    const P = G.player;
    if (P.dashCd > 0 || P.dashT > 0) return;
    let { mx, my } = moveInput();
    if (!mx && !my) { mx = Math.cos(P.angle); my = Math.sin(P.angle); }
    P.dx = mx;
    P.dy = my;
    P.dashT = 0.16;
    P.inv = Math.max(P.inv, 0.26);
    P.dashCd = P.mods.dashCd;
    V.sfx.dash();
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

  // ---------------------------------------------------------------- spawning
  function enemyScale() {
    return 1 + G.t / 110;
  }

  function spawnPos(minDist) {
    const P = G.player;
    const viewR = Math.hypot(W, H) / ZOOM / 2 + 40;
    for (let tries = 0; tries < 12; tries++) {
      const a = Math.random() * Math.PI * 2;
      const d = viewR + V.rand(0, 140);
      const x = V.clamp(P.x + Math.cos(a) * d, 40, WORLD.w - 40);
      const y = V.clamp(P.y + Math.sin(a) * d, 40, WORLD.h - 40);
      if (V.dist2(x, y, P.x, P.y) > (minDist || 320) ** 2) return { x, y };
    }
    return { x: V.rand(40, WORLD.w - 40), y: V.rand(40, WORLD.h - 40) };
  }

  function spawnEnemy(type, opts = {}) {
    const def = V.ENEMIES[type];
    const pos = opts.pos || spawnPos();
    const sc = enemyScale();
    const elite = !!opts.elite;
    const hp = def.hp * sc * (elite ? 9 : 1);
    const e = {
      type, x: pos.x, y: pos.y, r: def.r * (elite ? 1.7 : 1), hp, maxHp: hp,
      speed: def.speed * (elite ? 0.9 : 1) * V.rand(0.9, 1.1), dmg: def.dmg * (1 + G.t / 300) * (elite ? 1.5 : 1),
      ai: def.ai, color: def.color, kx: 0, ky: 0, flash: 0, slowT: 0, phase: Math.random() * 10,
      shootT: V.rand(1, 2.5), elite, heavy: def.heavy || elite, pref: def.pref || 0, state: 'walk', stateT: 0,
      aim: 0, fuse: null, cd: V.rand(0.5, 2),
    };
    G.enemies.push(e);
    return e;
  }

  function pickType() {
    const t = G.t;
    // cap ranged enemies so the arena doesn't turn into a bullet storm
    let ranged = 0;
    for (const e of G.enemies) if (e.ai === 'ranged') ranged++;
    const avail = Object.keys(V.ENEMIES).filter((k) => V.ENEMIES[k].unlock <= t && !(V.ENEMIES[k].ai === 'ranged' && ranged >= 12));
    return V.weightedPick(avail, (k) => V.ENEMIES[k].weight);
  }

  function spawnStatue(dist) {
    const P = G.player;
    let x, y;
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = dist || V.rand(350, 750);
      x = V.clamp(P.x + Math.cos(a) * d, 100, WORLD.w - 100);
      y = V.clamp(P.y + Math.sin(a) * d, 100, WORLD.h - 100);
      if (V.dist2(x, y, P.x, P.y) > 250 * 250) break;
    }
    const hp = 50 + G.t * 0.4;
    G.statues.push({ x, y, r: 24, hp, maxHp: hp, flash: 0, hue: V.randi(0, 360) });
  }

  function spawnBoss() {
    G.bossSpawned = true;
    const pos = spawnPos(450);
    const b = V.BOSS;
    const hp = b.hp * (1 + G.relics.length * 0.03);
    const e = {
      type: 'boss', boss: true, x: pos.x, y: pos.y, r: b.r, hp, maxHp: hp, speed: b.speed, dmg: b.dmg,
      ai: 'boss', color: b.color, kx: 0, ky: 0, flash: 0, slowT: 0, phase: 0, heavy: true,
      state: 'walk', stateT: 0, atkT: 2.5, pattern: 0, aim: 0, timers: [],
    };
    G.enemies.push(e);
    G.boss = e;
    showBanner(b.name.toUpperCase(), 'Your ancestor\'s final trial');
    V.sfx.warn();
    G.cam.shake = 14;
  }

  function director(dt) {
    if (G.bossDead) return;
    const t = G.t;
    G.spawnTimer -= dt;
    if (G.bossSpawned) {
      if (G.spawnTimer <= 0) {
        G.spawnTimer = 1.6;
        if (G.enemies.length < 60) spawnEnemy(V.pick(['slime', 'bat', 'skeleton']));
      }
    } else {
      const interval = Math.max(0.2, 1.05 - t * 0.003);
      if (G.spawnTimer <= 0) {
        G.spawnTimer = interval;
        const group = 1 + Math.floor(t / 70) + (Math.random() < 0.15 ? 2 : 0);
        for (let i = 0; i < group && G.enemies.length < MAX_ENEMIES; i++) spawnEnemy(pickType());
      }
      // swarms: a ring of bats every so often
      if (t > 60 && Math.floor((t - dt) / 47) !== Math.floor(t / 47)) {
        const P = G.player;
        for (let i = 0; i < 14 && G.enemies.length < MAX_ENEMIES; i++) {
          const a = (i / 14) * Math.PI * 2;
          const d = Math.hypot(W, H) / ZOOM / 2 + 30;
          spawnEnemy('bat', { pos: { x: V.clamp(P.x + Math.cos(a) * d, 30, WORLD.w - 30), y: V.clamp(P.y + Math.sin(a) * d, 30, WORLD.h - 30) } });
        }
      }
      G.eliteTimer -= dt;
      if (G.eliteTimer <= 0) {
        G.eliteTimer = 42;
        spawnEnemy(pickType(), { elite: true });
        showBanner('AN ELITE APPROACHES', 'Slay it to claim a relic');
        V.sfx.warn();
      }
      if (t >= RUN_LENGTH) spawnBoss();
    }
    G.statueTimer -= dt;
    if (G.statueTimer <= 0) {
      G.statueTimer = 26;
      if (G.statues.length < 3) spawnStatue();
    }
  }

  // ---------------------------------------------------------------- damage
  function damageEnemy(e, base, sx, sy, knock, opts = {}) {
    if (e.dead) return;
    const m = G.player.mods;
    const crit = Math.random() < m.crit;
    const d = base * (crit ? 2 : 1);
    e.hp -= d;
    G.damage += d;
    e.flash = 0.08;
    if (opts.slow) e.slowT = Math.max(e.slowT, opts.slow);
    if (knock) {
      const a = Math.atan2(e.y - sy, e.x - sx);
      const k = knock * (e.boss ? 0.05 : e.heavy ? 0.35 : 1);
      e.kx += Math.cos(a) * k;
      e.ky += Math.sin(a) * k;
    }
    addText(e.x + V.rand(-6, 6), e.y - e.r - 6, Math.round(d) + (crit ? '!' : ''), crit ? '#ffd84a' : '#ffffff', crit ? 17 : 13, 0.6);
    for (let i = 0; i < 3; i++) particle(e.x, e.y, e.color, V.rand(60, 200), 0.3, 2.5);
    V.sfx.hit();
    if (e.hp <= 0) killEnemy(e);
  }

  function killEnemy(e) {
    e.dead = true;
    const P = G.player, m = P.mods;
    G.kills++;
    burst(e.x, e.y, e.color, e.boss ? 80 : e.elite ? 30 : 10, e.boss ? 420 : 220);
    G.decals.push({ x: e.x, y: e.y, r: e.r * V.rand(0.8, 1.3), color: e.color, t: 0 });
    if (G.decals.length > 140) G.decals.shift();
    V.sfx.kill();
    if (m.lifeOnKill) heal(m.lifeOnKill, true);
    if (m.explodeChance && Math.random() < m.explodeChance && !e.boss) {
      explosion(e.x, e.y, 70, 28 * m.dmg, true);
    }
    if (e.elite) {
      G.pickups.push({ x: e.x, y: e.y, kind: 'heart', amt: 30, t: 0 });
      grantRelic();
    } else if (Math.random() < 0.025) {
      G.pickups.push({ x: e.x, y: e.y, kind: 'heart', amt: 15, t: 0 });
    }
    if (e.boss) {
      G.cam.shake = 25;
      for (const o of G.enemies) if (!o.dead && o !== e) { o.dead = true; burst(o.x, o.y, o.color, 8, 200); }
      G.eprojs.length = 0;
      setTimeout(() => endRun(true), 1200);
      G.bossDead = true;
    }
  }

  function explosion(x, y, radius, dmg, friendly) {
    G.hitboxes.push({
      kind: 'circle', x, y, radius, delay: 0, life: 0.3, max: 0.3, dmg, knock: 260, done: false,
      color: '#ff9a3d', friendly,
    });
    V.sfx.boom();
    G.cam.shake = Math.max(G.cam.shake, 6);
  }

  function hurtPlayer(d, sx, sy) {
    const P = G.player;
    if (P.inv > 0 || G.state !== 'play' || G.bossDead) return false;
    d *= 1 - P.mods.armor;
    P.hp -= d;
    P.inv = 0.6;
    P.flash = 0.25;
    G.hurtFlash = 0.35;
    G.cam.shake = Math.max(G.cam.shake, 9);
    addText(P.x, P.y - 26, '-' + Math.round(d), '#ff5a5a', 16, 0.8);
    V.sfx.hurt();
    if (sx != null) {
      const a = Math.atan2(P.y - sy, P.x - sx);
      P.x += Math.cos(a) * 14;
      P.y += Math.sin(a) * 14;
    }
    if (P.hp <= 0) {
      if (P.revive) {
        P.revive = false;
        P.hp = P.maxHp * 0.5;
        P.inv = 2.5;
        G.eprojs.length = 0;
        explosion(P.x, P.y, 220, 120 * P.mods.dmg, true);
        burst(P.x, P.y, '#ffb547', 60, 400);
        showBanner('REBORN', 'The Phoenix Feather burns away');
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
      addText(P.x, P.y - 30, '+' + Math.round(P.hp - before), '#7cff9a', 15, 0.8);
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
      time: Math.max(best.time, G.t),
      kills: Math.max(best.kills, G.kills),
      wins: best.wins + (won ? 1 : 0),
    };
    V.store.set('best', best);
  }

  // ---------------------------------------------------------------- relics
  function grantRelic() {
    G.pendingRelics++;
    if (G.state === 'play') openRelicChoice();
  }

  function openRelicChoice() {
    const owned = new Set(G.relics.map((r) => r.id));
    const pool = V.RELICS.filter((r) => !(r.unique && owned.has(r.id)));
    G.relicChoices = V.shuffle(pool.slice()).slice(0, 3);
    G.state = 'relic';
    G.relicOpenT = 0;
    mouse.left = false;
    V.sfx.relic();
  }

  function chooseRelic(i) {
    if (G.relicOpenT < 0.25) return; // ignore click-through
    const r = G.relicChoices[i];
    if (!r) return;
    r.apply(G.player, G);
    G.relics.push(r);
    G.pendingRelics--;
    addText(G.player.x, G.player.y - 40, r.name, '#ffd95a', 18, 1.4);
    if (G.pendingRelics > 0) openRelicChoice();
    else { G.state = 'play'; G.relicChoices = null; }
  }

  // ---------------------------------------------------------------- effects
  function particle(x, y, color, speed, life, size, kind) {
    if (G.particles.length > 700) return;
    const a = Math.random() * Math.PI * 2;
    const sp = speed * V.rand(0.3, 1);
    G.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life, max: life, color, size, kind: kind || 'dot' });
  }
  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) particle(x, y, color, speed, V.rand(0.3, 0.7), V.rand(2, 4.5));
  }
  function addText(x, y, txt, color, size, life) {
    if (G.texts.length > 120) G.texts.shift();
    G.texts.push({ x, y, txt: String(txt), color, size, life, max: life });
  }

  // ---------------------------------------------------------------- update
  function update(dt) {
    if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
    if (G.state === 'over' || G.state === 'win') {
      G.endT += dt;
      updateParticles(dt);
      return;
    }
    if (G.state === 'relic') { G.relicOpenT += dt; return; }
    if (G.state !== 'play') return;

    G.t += dt;
    G.hurtFlash = Math.max(0, G.hurtFlash - dt);
    updatePlayer(dt);
    director(dt);
    updateHitboxes(dt);
    updateProjs(dt);
    updateEnemies(dt);
    updateEProjs(dt);
    updatePickups(dt);
    updateStatues(dt);
    updateParticles(dt);

    G.enemies = G.enemies.filter((e) => !e.dead);
    G.statues = G.statues.filter((s) => s.hp > 0);

    // camera
    const P = G.player;
    const mw = mouseWorld();
    const tx = P.x + (mw.x - P.x) * 0.15;
    const ty = P.y + (mw.y - P.y) * 0.15;
    G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 8);
    G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 8);
    G.cam.shake = Math.max(0, G.cam.shake - dt * 40);

    if (G.pendingRelics > 0 && G.state === 'play') openRelicChoice();
  }

  function updatePlayer(dt) {
    const P = G.player, m = P.mods;
    const mw = mouseWorld();
    P.angle = Math.atan2(mw.y - P.y, mw.x - P.x);
    P.dashCd -= dt;
    P.inv -= dt;
    P.flash -= dt;
    P.swing = Math.max(0, P.swing - dt * 6);

    if (P.dashT > 0) {
      P.dashT -= dt;
      P.x += P.dx * 950 * dt;
      P.y += P.dy * 950 * dt;
      if (Math.random() < 0.8) G.particles.push({ x: P.x, y: P.y, vx: 0, vy: 0, life: 0.2, max: 0.2, color: '#9fd3ff', size: P.r, kind: 'ghost' });
    } else {
      const { mx, my } = moveInput();
      const sp = 235 * m.speed;
      P.x += mx * sp * dt;
      P.y += my * sp * dt;
      if (mx || my) P.walk += dt * 12;
    }
    P.x = V.clamp(P.x, P.r, WORLD.w - P.r);
    P.y = V.clamp(P.y, P.r, WORLD.h - P.r);

    // statues are solid
    for (const s of G.statues) {
      const d = Math.hypot(P.x - s.x, P.y - s.y);
      const min = P.r + s.r;
      if (d < min && d > 0.01) {
        P.x = s.x + ((P.x - s.x) / d) * min;
        P.y = s.y + ((P.y - s.y) / d) * min;
      }
    }

    P.weaponT -= dt;
    if (P.weaponT <= 0) equipNext(false);

    P.atkCd -= dt;
    if (mouse.left && P.atkCd <= 0) {
      attack(P.weapon);
      P.atkCd = P.weapon.cd / m.atkSpd;
    }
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
    const ex = hb.x + Math.cos(hb.a) * hb.len;
    const ey = hb.y + Math.sin(hb.a) * hb.len;
    const dx = ex - hb.x, dy = ey - hb.y;
    const L2 = dx * dx + dy * dy;
    let t = ((x - hb.x) * dx + (y - hb.y) * dy) / L2;
    t = V.clamp(t, 0, 1);
    const px = hb.x + dx * t, py = hb.y + dy * t;
    return Math.hypot(x - px, y - py) <= hb.width / 2 + r;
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
            if (!e.dead && V.dist2(e.x, e.y, hb.x, hb.y) <= (hb.radius + e.r) ** 2) damageEnemy(e, hb.dmg, hb.x, hb.y, hb.knock);
          }
          for (const s of G.statues) {
            if (V.dist2(s.x, s.y, hb.x, hb.y) <= (hb.radius + s.r) ** 2) damageStatue(s, hb.dmg);
          }
          for (let i = 0; i < 16; i++) particle(hb.x, hb.y, hb.color, hb.radius * 4, 0.35, 3);
          G.cam.shake = Math.max(G.cam.shake, 5);
          if (!hb.friendly) V.sfx.boom();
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
        for (const s of G.statues) {
          if (hb.hit.has(s)) continue;
          if (test(hb, s.x, s.y, s.r)) { hb.hit.add(s); damageStatue(s, hb.dmg); }
        }
      }
    }
    G.hitboxes = G.hitboxes.filter((h) => h.life > 0);
  }

  function nearestEnemy(x, y, maxD) {
    let best = null, bd = maxD * maxD;
    for (const e of G.enemies) {
      if (e.dead) continue;
      const d = V.dist2(x, y, e.x, e.y);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  function updateProjs(dt) {
    const P = G.player;
    for (const p of G.projs) {
      p.life -= dt;
      p.spin += dt * 18;

      if (p.lob) {
        p.t += dt;
        const k = Math.min(1, p.t / p.flight);
        p.x = V.lerp(p.sx, p.tx, k);
        p.y = V.lerp(p.sy, p.ty, k);
        p.h = Math.sin(k * Math.PI) * 60;
        if (k >= 1) {
          explosion(p.x, p.y, p.radius, p.dmg, false);
          p.life = 0;
        }
        continue;
      }

      if (p.homing) {
        const t = nearestEnemy(p.x, p.y, 360);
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
          const step = p.speed * dt;
          b.dist += step;
          if (b.dist >= b.range) { b.out = false; p.hit.clear(); }
        } else {
          const a = Math.atan2(P.y - p.y, P.x - p.x);
          p.vx = Math.cos(a) * p.speed * 1.1;
          p.vy = Math.sin(a) * p.speed * 1.1;
          if (V.dist2(p.x, p.y, P.x, P.y) < (P.r + p.r) ** 2) p.life = 0;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.kind === 'fire' && Math.random() < 0.6) particle(p.x, p.y, '#ff9a3d', 30, 0.25, 3);
      if (p.kind === 'thrown' && Math.random() < 0.5) particle(p.x, p.y, p.color, 40, 0.3, 2.5);

      for (const e of G.enemies) {
        if (p.life <= 0) break;
        if (e.dead || p.hit.has(e)) continue;
        if (V.dist2(p.x, p.y, e.x, e.y) <= (p.r + e.r) ** 2) {
          p.hit.add(e);
          damageEnemy(e, p.dmg, p.x - p.vx * 0.05, p.y - p.vy * 0.05, p.knock, { slow: p.slow });
          if (p.explode) explosion(p.x, p.y, p.explode, p.dmg * 0.7, false);
          if (p.thrown) G.cam.shake = Math.max(G.cam.shake, 3);
          p.pierce--;
          if (p.pierce < 0) p.life = 0;
        }
      }
      for (const s of G.statues) {
        if (p.life <= 0) break;
        if (p.hit.has(s)) continue;
        if (V.dist2(p.x, p.y, s.x, s.y) <= (p.r + s.r) ** 2) {
          p.hit.add(s);
          damageStatue(s, p.dmg);
          p.pierce--;
          if (p.pierce < 0) p.life = 0;
        }
      }
      if (p.x < -50 || p.y < -50 || p.x > WORLD.w + 50 || p.y > WORLD.h + 50) p.life = 0;
      if (p.life <= 0 && p.explode && !p.exploded) {
        p.exploded = true;
      }
    }
    G.projs = G.projs.filter((p) => p.life > 0);
  }

  function enemyShoot(e, a, speed, dmg, r, color) {
    G.eprojs.push({ x: e.x, y: e.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: r || 5, dmg, life: 4, color: color || '#ff5a7a' });
  }

  function updateEnemies(dt) {
    const P = G.player, m = P.mods;
    const list = G.enemies;

    for (const e of list) {
      if (e.dead) continue;
      e.flash -= dt;
      e.slowT -= dt;
      const dx = P.x - e.x, dy = P.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const toP = Math.atan2(dy, dx);
      e.aim = toP;
      const spd = e.speed * (e.slowT > 0 ? 0.5 : 1);
      let vx = 0, vy = 0;

      switch (e.ai) {
        case 'chase':
          vx = (dx / dist) * spd; vy = (dy / dist) * spd;
          break;
        case 'weave': {
          const wv = Math.sin(G.t * 5 + e.phase) * 0.9;
          const a = toP + wv;
          vx = Math.cos(a) * spd; vy = Math.sin(a) * spd;
          break;
        }
        case 'ranged': {
          if (dist > e.pref + 50) { vx = (dx / dist) * spd; vy = (dy / dist) * spd; }
          else if (dist < e.pref - 50) { vx = -(dx / dist) * spd; vy = -(dy / dist) * spd; }
          else { const a = toP + Math.PI / 2; vx = Math.cos(a) * spd * 0.5 * Math.sin(e.phase); vy = Math.sin(a) * spd * 0.5 * Math.sin(e.phase); }
          e.shootT -= dt;
          if (e.shootT <= 0 && dist < 650) {
            e.shootT = e.elite ? 1.2 : V.rand(2, 2.8);
            if (e.elite) for (const off of [-0.2, 0, 0.2]) enemyShoot(e, toP + off, 280, e.dmg, 5, '#f5e9c8');
            else enemyShoot(e, toP, 270, e.dmg, 4, '#f5e9c8');
          }
          break;
        }
        case 'bomber': {
          if (e.fuse == null) {
            vx = (dx / dist) * spd; vy = (dy / dist) * spd;
            if (dist < 60 + e.r) e.fuse = 0.65;
          } else {
            e.fuse -= dt;
            if (e.fuse <= 0) {
              e.dead = true;
              G.kills++;
              const R = e.elite ? 130 : 75;
              burst(e.x, e.y, '#ff8a3d', 30, 320);
              G.hitboxes.push({ kind: 'circle', x: e.x, y: e.y, radius: R, delay: 0, life: 0.3, max: 0.3, dmg: 0, knock: 0, done: true, color: '#ff5a3d' });
              if (dist < R + P.r) hurtPlayer(e.dmg, e.x, e.y);
              for (const o of list) {
                if (o !== e && !o.dead && V.dist2(o.x, o.y, e.x, e.y) < R * R) damageEnemy(o, 30, e.x, e.y, 200);
              }
              V.sfx.boom();
              G.cam.shake = Math.max(G.cam.shake, 7);
            }
          }
          break;
        }
        case 'charger': {
          e.cd -= dt;
          if (e.state === 'walk') {
            vx = (dx / dist) * spd; vy = (dy / dist) * spd;
            if (dist < 300 && e.cd <= 0) { e.state = 'wind'; e.stateT = 0.6; }
          } else if (e.state === 'wind') {
            e.stateT -= dt;
            e.chargeA = toP;
            if (e.stateT <= 0) { e.state = 'charge'; e.stateT = 0.5; }
          } else if (e.state === 'charge') {
            e.stateT -= dt;
            vx = Math.cos(e.chargeA) * 540; vy = Math.sin(e.chargeA) * 540;
            if (Math.random() < 0.5) particle(e.x, e.y, '#c9a27a', 60, 0.3, 3);
            if (e.stateT <= 0) { e.state = 'walk'; e.cd = V.rand(1.8, 2.6); }
          }
          break;
        }
        case 'boss':
          ({ vx, vy } = bossAI(e, dt, dx, dy, dist, toP, spd));
          break;
      }

      // knockback
      e.x += (vx + e.kx) * dt;
      e.y += (vy + e.ky) * dt;
      const damp = Math.max(0, 1 - 9 * dt);
      e.kx *= damp;
      e.ky *= damp;
      e.x = V.clamp(e.x, e.r, WORLD.w - e.r);
      e.y = V.clamp(e.y, e.r, WORLD.h - e.r);

      // contact damage
      if (!e.dead && dist < e.r + P.r) {
        if (hurtPlayer(e.dmg, e.x, e.y) && m.thorns) damageEnemy(e, m.thorns * m.dmg, P.x, P.y, 250);
      }
    }

    // separation (simple spatial hash)
    const cell = 48;
    const grid = new Map();
    for (const e of list) {
      if (e.dead) continue;
      const k = ((e.x / cell) | 0) + ',' + ((e.y / cell) | 0);
      let c = grid.get(k);
      if (!c) { c = []; grid.set(k, c); }
      c.push(e);
    }
    for (const e of list) {
      if (e.dead || e.boss) continue;
      const cx = (e.x / cell) | 0, cy = (e.y / cell) | 0;
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const c = grid.get((cx + ox) + ',' + (cy + oy));
          if (!c) continue;
          for (const o of c) {
            if (o === e) continue;
            const ddx = e.x - o.x, ddy = e.y - o.y;
            const d = Math.hypot(ddx, ddy);
            const min = e.r + o.r;
            if (d < min && d > 0.001) {
              const push = ((min - d) / min) * 2.5;
              const w = o.heavy && !e.heavy ? 1 : 0.5;
              e.x += (ddx / d) * push * w;
              e.y += (ddy / d) * push * w;
            }
          }
        }
      }
    }
  }

  function bossAI(e, dt, dx, dy, dist, toP, spd) {
    const p2 = e.hp < e.maxHp * 0.5;
    let vx = 0, vy = 0;
    // scheduled sub-attacks
    for (const t of e.timers) { t.t -= dt; if (t.t <= 0) { t.fn(); t.done = true; } }
    e.timers = e.timers.filter((t) => !t.done);

    if (e.state === 'walk') {
      vx = (dx / dist) * spd * (p2 ? 1.25 : 1);
      vy = (dy / dist) * spd * (p2 ? 1.25 : 1);
      e.atkT -= dt;
      if (e.atkT <= 0) {
        const pattern = e.pattern % 4;
        e.pattern++;
        e.atkT = p2 ? 1.7 : 2.5;
        if (pattern === 0) {
          const rings = p2 ? 3 : 2;
          for (let r = 0; r < rings; r++) {
            e.timers.push({ t: r * 0.3, fn: () => {
              const n = 18;
              for (let i = 0; i < n; i++) enemyShoot(e, (i / n) * Math.PI * 2 + r * 0.17, 210, e.dmg * 0.8, 7, '#7cf2ff');
              V.sfx.shoot();
            } });
          }
        } else if (pattern === 1) {
          const bursts = p2 ? 4 : 3;
          for (let b = 0; b < bursts; b++) {
            e.timers.push({ t: b * 0.22, fn: () => {
              const a = Math.atan2(G.player.y - e.y, G.player.x - e.x);
              for (let i = -2; i <= 2; i++) enemyShoot(e, a + i * 0.16, 330, e.dmg * 0.8, 6, '#ff5a7a');
              V.sfx.shoot();
            } });
          }
        } else if (pattern === 2) {
          e.state = 'wind';
          e.stateT = 0.75;
        } else {
          const n = p2 ? 8 : 5;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2;
            spawnEnemy(V.pick(['knight', 'skeleton', 'bomber']), { pos: { x: V.clamp(e.x + Math.cos(a) * 90, 30, WORLD.w - 30), y: V.clamp(e.y + Math.sin(a) * 90, 30, WORLD.h - 30) } });
          }
          burst(e.x, e.y, '#c58cff', 30, 260);
        }
      }
    } else if (e.state === 'wind') {
      e.stateT -= dt;
      e.chargeA = toP;
      if (e.stateT <= 0) { e.state = 'charge'; e.stateT = 0.65; V.sfx.dash(); }
    } else if (e.state === 'charge') {
      e.stateT -= dt;
      vx = Math.cos(e.chargeA) * 640;
      vy = Math.sin(e.chargeA) * 640;
      if (Math.random() < 0.7) particle(e.x, e.y, '#c9a227', 80, 0.4, 4);
      if (e.stateT <= 0) {
        e.state = 'walk';
        if (p2) for (let i = 0; i < 12; i++) enemyShoot(e, (i / 12) * Math.PI * 2, 240, e.dmg * 0.7, 6, '#ffb547');
      }
    }
    return { vx, vy };
  }

  function updateEProjs(dt) {
    const P = G.player;
    for (const p of G.eprojs) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (V.dist2(p.x, p.y, P.x, P.y) < (p.r + P.r - 3) ** 2) {
        if (P.inv <= 0) { hurtPlayer(p.dmg, p.x, p.y); p.life = 0; }
      }
      for (const s of G.statues) {
        if (V.dist2(p.x, p.y, s.x, s.y) < (p.r + s.r) ** 2) p.life = 0;
      }
      if (p.x < 0 || p.y < 0 || p.x > WORLD.w || p.y > WORLD.h) p.life = 0;
    }
    G.eprojs = G.eprojs.filter((p) => p.life > 0);
  }

  function updatePickups(dt) {
    const P = G.player;
    const range = 70 * P.mods.pickup;
    for (const k of G.pickups) {
      k.t += dt;
      const d = Math.hypot(P.x - k.x, P.y - k.y);
      if (d < range) {
        k.x += ((P.x - k.x) / d) * 400 * dt;
        k.y += ((P.y - k.y) / d) * 400 * dt;
      }
      if (d < P.r + 10) { heal(k.amt); k.taken = true; }
      if (k.t > 30) k.taken = true;
    }
    G.pickups = G.pickups.filter((k) => !k.taken);
  }

  function damageStatue(s, d) {
    if (s.hp <= 0) return;
    s.hp -= d;
    s.flash = 0.1;
    for (let i = 0; i < 3; i++) particle(s.x, s.y, '#b8b0a0', 160, 0.4, 3);
    if (s.hp <= 0) {
      burst(s.x, s.y, '#d8d0c0', 40, 300);
      burst(s.x, s.y, '#ffd95a', 20, 200);
      V.sfx.statue();
      G.cam.shake = Math.max(G.cam.shake, 8);
      grantRelic();
    }
  }

  function updateStatues(dt) {
    for (const s of G.statues) s.flash -= dt;
  }

  function updateParticles(dt) {
    for (const p of G.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
    }
    G.particles = G.particles.filter((p) => p.life > 0);
    for (const t of G.texts) { t.life -= dt; t.y -= 40 * dt; }
    G.texts = G.texts.filter((t) => t.life > 0);
  }

  // ---------------------------------------------------------------- render
  function draw(time) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = '#0d0b12';
    ctx.fillRect(0, 0, W, H);

    if (G.state === 'title') { drawTitle(time); return; }

    const sh = G.cam.shake;
    const sx = sh ? V.rand(-sh, sh) * 0.6 : 0;
    const sy = sh ? V.rand(-sh, sh) * 0.6 : 0;
    ctx.setTransform(DPR * ZOOM, 0, 0, DPR * ZOOM, DPR * (W / 2 - G.cam.x * ZOOM + sx), DPR * (H / 2 - G.cam.y * ZOOM + sy));

    drawFloor();
    drawDecals();
    drawPickups(time);
    drawStatues(time);
    drawHitboxesUnder();
    drawShadows();
    for (const e of G.enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      V.drawEnemy(ctx, e, time);
      ctx.restore();
      if ((e.elite || e.heavy) && !e.boss && e.hp < e.maxHp) drawBar(e.x - e.r, e.y - e.r - 12, e.r * 2, 4, e.hp / e.maxHp, '#ff5a5a');
    }
    drawPlayer(time);
    drawHitboxesOver();
    drawProjs();
    drawEProjs();
    drawParticles();
    drawTexts();

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawVignette();
    drawStatueArrows();
    drawHUD(time);
    if (G.banner && G.state === 'play') drawBanner();
    if (G.state === 'pause') drawPause();
    if (G.state === 'relic') drawRelicChoice(time);
    if (G.state === 'over' || G.state === 'win') drawEnd();
  }

  function viewRect() {
    const hw = W / 2 / ZOOM + 80, hh = H / 2 / ZOOM + 80;
    return { x0: G.cam.x - hw, y0: G.cam.y - hh, x1: G.cam.x + hw, y1: G.cam.y + hh };
  }

  function drawFloor() {
    const v = viewRect();
    const T = 64;
    const x0 = Math.max(0, Math.floor(v.x0 / T)), y0 = Math.max(0, Math.floor(v.y0 / T));
    const x1 = Math.min(WORLD.w / T, Math.ceil(v.x1 / T)), y1 = Math.min(WORLD.h / T, Math.ceil(v.y1 / T));
    for (let ty = y0; ty < y1; ty++) {
      for (let tx = x0; tx < x1; tx++) {
        const h = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
        const shade = 24 + (h % 7);
        ctx.fillStyle = (tx + ty) % 2 === 0 ? `rgb(${shade + 6},${shade + 2},${shade + 12})` : `rgb(${shade},${shade - 2},${shade + 8})`;
        ctx.fillRect(tx * T, ty * T, T, T);
      }
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let tx = x0; tx <= x1; tx++) { ctx.moveTo(tx * T, y0 * T); ctx.lineTo(tx * T, y1 * T); }
    for (let ty = y0; ty <= y1; ty++) { ctx.moveTo(x0 * T, ty * T); ctx.lineTo(x1 * T, ty * T); }
    ctx.stroke();

    // world border
    ctx.fillStyle = '#07060a';
    const B = 600;
    ctx.fillRect(-B, -B, WORLD.w + B * 2, B);
    ctx.fillRect(-B, WORLD.h, WORLD.w + B * 2, B);
    ctx.fillRect(-B, 0, B, WORLD.h);
    ctx.fillRect(WORLD.w, 0, B, WORLD.h);
    ctx.strokeStyle = '#4a3a5a';
    ctx.lineWidth = 8;
    ctx.strokeRect(-4, -4, WORLD.w + 8, WORLD.h + 8);

    for (const d of G.deco) {
      if (d.x < v.x0 || d.x > v.x1 || d.y < v.y0 || d.y > v.y1) continue;
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      ctx.scale(d.s, d.s);
      if (d.kind === 'grass') {
        ctx.strokeStyle = '#3d5a3a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-4, 4); ctx.lineTo(-6, -5);
        ctx.moveTo(0, 4); ctx.lineTo(0, -7);
        ctx.moveTo(4, 4); ctx.lineTo(6, -4);
        ctx.stroke();
      } else if (d.kind === 'stone') {
        ctx.fillStyle = '#3a3644';
        ctx.beginPath();
        ctx.ellipse(0, 0, 9, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.kind === 'skull') {
        ctx.fillStyle = '#5a5560';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#26232c';
        ctx.fillRect(-3, -1, 2, 2);
        ctx.fillRect(1, -1, 2, 2);
      } else {
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-12, 0); ctx.lineTo(-3, 3); ctx.lineTo(4, -2); ctx.lineTo(13, 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawDecals() {
    for (const d of G.decals) {
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.r, d.r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawShadows() {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    for (const e of G.enemies) {
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + e.r * 0.8, e.r * 0.9, e.r * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const P = G.player;
    ctx.beginPath();
    ctx.ellipse(P.x, P.y + P.r * 0.9, P.r, P.r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPlayer(time) {
    const P = G.player, w = P.weapon;
    if (P.inv > 0 && P.dashT <= 0 && Math.floor(time * 20) % 2 === 0 && P.flash <= 0 && P.inv < 0.6) {
      ctx.globalAlpha = 0.5;
    }
    const bob = Math.sin(P.walk) * 1.5;
    ctx.save();
    ctx.translate(P.x, P.y + bob);

    const facingLeft = Math.cos(P.angle) < 0;
    // cape
    ctx.fillStyle = '#7a1f2b';
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.quadraticCurveTo(facingLeft ? 16 : -16, 10 + Math.sin(P.walk) * 3, 0, 16);
    ctx.quadraticCurveTo(facingLeft ? -16 : 16, 10, 10, -4);
    ctx.fill();
    // body
    ctx.fillStyle = P.flash > 0 ? '#ffffff' : '#3d6fd8';
    ctx.beginPath();
    ctx.arc(0, 2, P.r, 0, Math.PI * 2);
    ctx.fill();
    // head
    ctx.fillStyle = P.flash > 0 ? '#ffffff' : '#f2c9a0';
    ctx.beginPath();
    ctx.arc(0, -8, 8, 0, Math.PI * 2);
    ctx.fill();
    // crown
    ctx.fillStyle = '#ffd24a';
    ctx.beginPath();
    ctx.moveTo(-7, -13); ctx.lineTo(-7, -19); ctx.lineTo(-3.5, -15); ctx.lineTo(0, -20); ctx.lineTo(3.5, -15); ctx.lineTo(7, -19); ctx.lineTo(7, -13);
    ctx.closePath();
    ctx.fill();
    // eyes
    ctx.fillStyle = '#222';
    const ex = Math.cos(P.angle) * 2.5;
    ctx.fillRect(-3.5 + ex, -9, 2, 2.5);
    ctx.fillRect(1.5 + ex, -9, 2, 2.5);

    // weapon
    let wa = P.angle;
    if (w.type === 'swing' && P.swing > 0) {
      const arc = Math.min(w.arc, Math.PI * 1.2);
      wa = P.angle + P.swingDir * (arc / 2) * (P.swing * 2 - 1);
    }
    ctx.save();
    ctx.rotate(wa);
    let reachOff = 8;
    if (w.type === 'thrust' && P.swing > 0) reachOff += P.swing * 22;
    ctx.translate(reachOff, 2);
    V.drawWeapon(ctx, w, w.len * Math.min(P.mods.size, 1.6));
    ctx.restore();

    ctx.restore();
    ctx.globalAlpha = 1;

    if (P.inv > 0.6 || (P.mods.swapShield && P.inv > 0 && P.dashT <= 0 && P.flash <= 0)) {
      ctx.strokeStyle = 'rgba(160,220,255,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(P.x, P.y, P.r + 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawHitboxesUnder() {
    for (const hb of G.hitboxes) {
      if (hb.kind !== 'circle') continue;
      const k = 1 - hb.life / hb.max;
      if (!hb.done) {
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hb.x, hb.y, hb.radius, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.globalAlpha = Math.max(0, 1 - k) * 0.6;
        ctx.fillStyle = hb.color;
        ctx.beginPath();
        ctx.arc(hb.x, hb.y, hb.radius * (0.6 + k * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawHitboxesOver() {
    for (const hb of G.hitboxes) {
      const k = 1 - hb.life / hb.max;
      if (hb.kind === 'arc') {
        const start = hb.a - (hb.arc / 2) * hb.dir;
        const sweep = hb.arc * Math.min(1, k * 1.6) * hb.dir;
        ctx.globalAlpha = 0.55 * (1 - k * 0.6);
        ctx.fillStyle = hb.color;
        ctx.beginPath();
        ctx.moveTo(hb.x, hb.y);
        if (hb.dir > 0) ctx.arc(hb.x, hb.y, hb.range, start, start + sweep);
        else ctx.arc(hb.x, hb.y, hb.range, start + sweep, start);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 0.9 * (1 - k);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        if (hb.dir > 0) ctx.arc(hb.x, hb.y, hb.range, start, start + sweep);
        else ctx.arc(hb.x, hb.y, hb.range, start + sweep, start);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (hb.kind === 'line') {
        ctx.save();
        ctx.translate(hb.x, hb.y);
        ctx.rotate(hb.a);
        ctx.globalAlpha = 0.6 * (1 - k);
        ctx.fillStyle = hb.color;
        ctx.beginPath();
        ctx.moveTo(10, -hb.width / 2);
        ctx.lineTo(hb.len - 10, -hb.width / 4);
        ctx.lineTo(hb.len + 8, 0);
        ctx.lineTo(hb.len - 10, hb.width / 4);
        ctx.lineTo(10, hb.width / 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawProjs() {
    for (const p of G.projs) {
      ctx.save();
      if (p.lob) {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 8, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,120,80,0.4)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.tx, p.ty, p.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.translate(p.x, p.y - (p.h || 0));
        ctx.rotate(p.spin);
        V.drawWeapon(ctx, { shape: 'bomb', color: p.color, len: 24 }, 24);
        ctx.restore();
        continue;
      }
      ctx.translate(p.x, p.y);
      const a = Math.atan2(p.vy, p.vx);
      switch (p.kind) {
        case 'thrown':
          ctx.rotate(p.spin);
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 16;
          V.drawWeapon(ctx, p.w, p.r * 2.4);
          ctx.rotate(Math.PI);
          V.drawWeapon(ctx, p.w, p.r * 0.1);
          break;
        case 'boomer':
          ctx.rotate(p.spin);
          ctx.translate(-p.r * 0.7, 0);
          V.drawWeapon(ctx, p.w, p.r * 2);
          break;
        case 'arrow':
        case 'bolt':
          ctx.rotate(a);
          ctx.strokeStyle = p.kind === 'arrow' ? '#d8c49a' : '#9b7b55';
          ctx.lineWidth = p.kind === 'arrow' ? 2 : 3;
          ctx.beginPath();
          ctx.moveTo(-14, 0);
          ctx.lineTo(8, 0);
          ctx.stroke();
          ctx.fillStyle = '#e6e6e6';
          ctx.beginPath();
          ctx.moveTo(12, 0); ctx.lineTo(5, -4); ctx.lineTo(5, 4);
          ctx.fill();
          break;
        case 'knife':
          ctx.rotate(a);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(10, 0); ctx.lineTo(-4, -3); ctx.lineTo(-4, 3);
          ctx.fill();
          ctx.fillStyle = '#4a3020';
          ctx.fillRect(-10, -2, 6, 4);
          break;
        case 'star':
          ctx.rotate(p.spin);
          V.drawStar(ctx, 4, p.r * 1.6, p.r * 0.5, p.color);
          break;
        case 'rock':
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, p.r, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'wave':
          ctx.rotate(a);
          ctx.globalAlpha = Math.min(1, p.life / p.maxLife + 0.2);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 5;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(-p.r, 0, p.r * 1.5, -0.9, 0.9);
          ctx.stroke();
          break;
        default:
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(0, 0, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.beginPath();
          ctx.arc(0, 0, p.r * 0.45, 0, Math.PI * 2);
          ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawEProjs() {
    for (const p of G.eprojs) {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a0a14';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawParticles() {
    for (const p of G.particles) {
      const k = p.life / p.max;
      ctx.globalAlpha = k;
      ctx.fillStyle = p.color;
      if (p.kind === 'ghost') {
        ctx.globalAlpha = k * 0.35;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawTexts() {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of G.texts) {
      ctx.globalAlpha = Math.min(1, (t.life / t.max) * 2);
      ctx.font = `bold ${t.size}px system-ui, sans-serif`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.8)';
      ctx.strokeText(t.txt, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.txt, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawPickups(time) {
    for (const k of G.pickups) {
      const b = Math.sin(time * 5 + k.x) * 3;
      ctx.save();
      ctx.translate(k.x, k.y + b);
      if (k.t > 25 && Math.floor(time * 8) % 2) ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#ff4d6d';
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.bezierCurveTo(-10, -2, -6, -10, 0, -4);
      ctx.bezierCurveTo(6, -10, 10, -2, 0, 6);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawStatues(time) {
    for (const s of G.statues) {
      ctx.save();
      ctx.translate(s.x, s.y);
      // glow
      ctx.fillStyle = `hsla(${s.hue}, 80%, 60%, ${0.15 + Math.sin(time * 3) * 0.08})`;
      ctx.beginPath();
      ctx.arc(0, 0, s.r + 18, 0, Math.PI * 2);
      ctx.fill();
      // base
      ctx.fillStyle = s.flash > 0 ? '#fff' : '#5e5868';
      ctx.fillRect(-s.r, s.r * 0.3, s.r * 2, s.r * 0.7);
      // figure
      ctx.fillStyle = s.flash > 0 ? '#fff' : '#9a93a6';
      ctx.beginPath();
      ctx.moveTo(-s.r * 0.6, s.r * 0.3);
      ctx.lineTo(-s.r * 0.45, -s.r * 0.6);
      ctx.lineTo(s.r * 0.45, -s.r * 0.6);
      ctx.lineTo(s.r * 0.6, s.r * 0.3);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -s.r * 0.95, s.r * 0.4, 0, Math.PI * 2);
      ctx.fill();
      // sword held upright
      ctx.strokeStyle = s.flash > 0 ? '#fff' : '#c8c2d2';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s.r * 0.75, s.r * 0.2);
      ctx.lineTo(s.r * 0.75, -s.r * 1.4);
      ctx.moveTo(s.r * 0.5, -s.r * 0.3);
      ctx.lineTo(s.r, -s.r * 0.3);
      ctx.stroke();
      // gem
      ctx.fillStyle = `hsl(${s.hue}, 90%, 65%)`;
      ctx.beginPath();
      ctx.arc(0, -s.r * 0.2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (s.hp < s.maxHp) drawBar(s.x - s.r, s.y + s.r + 8, s.r * 2, 4, s.hp / s.maxHp, '#ffd95a');
    }
  }

  function drawBar(x, y, w, h, k, color) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * V.clamp(k, 0, 1), h);
  }

  function drawVignette() {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const P = G.player;
    const low = P.hp / P.maxHp < 0.3 ? 0.25 : 0;
    const a = Math.max(G.hurtFlash, low);
    if (a > 0) {
      const g2 = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
      g2.addColorStop(0, 'rgba(180,0,0,0)');
      g2.addColorStop(1, `rgba(180,0,0,${a})`);
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function toScreen(x, y) {
    return { x: (x - G.cam.x) * ZOOM + W / 2, y: (y - G.cam.y) * ZOOM + H / 2 };
  }

  function drawStatueArrows() {
    const targets = G.statues.map((s) => ({ x: s.x, y: s.y, color: '#ffd95a' }));
    if (G.boss && !G.boss.dead) targets.push({ x: G.boss.x, y: G.boss.y, color: '#ff4d4d' });
    for (const s of targets) {
      const p = toScreen(s.x, s.y);
      const m = 40;
      if (p.x > m && p.x < W - m && p.y > m && p.y < H - m) continue;
      const a = Math.atan2(p.y - H / 2, p.x - W / 2);
      const ax = V.clamp(p.x, m, W - m), ay = V.clamp(p.y, m, H - m);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(a);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.moveTo(14, 0); ctx.lineTo(-8, -9); ctx.lineTo(-4, 0); ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawHUD(time) {
    const P = G.player, w = P.weapon, m = P.mods;
    ctx.textBaseline = 'middle';

    // HP
    ctx.textAlign = 'left';
    drawPanel(16, 16, 260, 34);
    const hk = P.hp / P.maxHp;
    ctx.fillStyle = '#3a1a20';
    ctx.fillRect(24, 24, 244, 18);
    ctx.fillStyle = hk > 0.3 ? '#e8435a' : (Math.floor(time * 6) % 2 ? '#ff7a8a' : '#e8435a');
    ctx.fillRect(24, 24, 244 * V.clamp(hk, 0, 1), 18);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(`${Math.ceil(P.hp)} / ${P.maxHp}`, 30, 33);
    if (P.revive) { ctx.textAlign = 'right'; ctx.fillText('🔥', 264, 33); ctx.textAlign = 'left'; }

    // relics
    ctx.font = '18px system-ui, sans-serif';
    const counts = new Map();
    for (const r of G.relics) counts.set(r.id, (counts.get(r.id) || { r, n: 0 }));
    for (const r of G.relics) counts.get(r.id).n++;
    let rx = 18;
    for (const { r, n } of counts.values()) {
      ctx.fillText(r.icon, rx, 68);
      if (n > 1) { ctx.font = 'bold 11px system-ui, sans-serif'; ctx.fillStyle = '#ffd95a'; ctx.fillText('x' + n, rx + 18, 76); ctx.font = '18px system-ui, sans-serif'; ctx.fillStyle = '#fff'; }
      rx += n > 1 ? 40 : 28;
    }

    // timer / boss
    ctx.textAlign = 'center';
    if (!G.bossSpawned) {
      const left = RUN_LENGTH - G.t;
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.strokeText(V.fmtTime(left), W / 2, 36);
      ctx.fillStyle = left < 30 ? '#ff6b6b' : '#ffffff';
      ctx.fillText(V.fmtTime(left), W / 2, 36);
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillText('until the king awakens', W / 2, 62);
    } else if (G.boss) {
      const bw = Math.min(520, W - 80);
      drawPanel(W / 2 - bw / 2 - 8, 14, bw + 16, 44);
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillStyle = '#ffd95a';
      ctx.fillText(V.BOSS.name, W / 2, 26);
      drawBar(W / 2 - bw / 2, 38, bw, 12, G.boss.hp / G.boss.maxHp, G.boss.hp < G.boss.maxHp * 0.5 ? '#ff3b3b' : '#c9a227');
    }

    // stats
    ctx.textAlign = 'right';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(`☠ ${G.kills}`, W - 20, 30);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText(`${G.weaponsUsed} weapons wielded`, W - 20, 50);
    ctx.fillText(V.audio.muted ? 'M: sound off' : 'M: sound on', W - 20, 68);

    // weapon panel
    const pw = 340, ph = 84;
    const px = W / 2 - pw / 2, py = H - ph - 16;
    drawPanel(px, py, pw, ph);
    ctx.save();
    ctx.translate(px + 42, py + 42);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(-30, -30, 60, 60);
    ctx.strokeStyle = V.TIER_COLORS[w.tier];
    ctx.lineWidth = 2;
    ctx.strokeRect(-30, -30, 60, 60);
    ctx.rotate(-Math.PI / 4);
    ctx.translate(-24, 0);
    V.drawWeapon(ctx, w, 48);
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillStyle = V.TIER_COLORS[w.tier];
    ctx.fillText(w.name, px + 84, py + 20);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText(`${V.TIER_NAMES[w.tier]} · RMB throw for ${Math.round(w.throwDmg * m.throwMult * m.dmg)}`, px + 84, py + 38);
    const tk = P.weaponT / m.weaponTime;
    const low = P.weaponT < 3;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(px + 84, py + 50, pw - 100, 10);
    ctx.fillStyle = low ? (Math.floor(time * 8) % 2 ? '#ff6b6b' : '#ffb347') : '#7cc6ff';
    ctx.fillRect(px + 84, py + 50, (pw - 100) * V.clamp(tk, 0, 1), 10);
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'right';
    ctx.fillText(P.weaponT.toFixed(1) + 's', px + pw - 16, py + 72);
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('NEXT: ', px + 84, py + 72);
    ctx.fillStyle = V.TIER_COLORS[G.nextWeapon.tier];
    ctx.fillText(G.nextWeapon.name, px + 120, py + 72);

    // dash pip
    const dk = 1 - V.clamp(P.dashCd / m.dashCd, 0, 1);
    ctx.save();
    ctx.translate(px + pw + 30, py + ph / 2);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = dk >= 1 ? '#9fd3ff' : 'rgba(159,211,255,0.4)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * dk);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DASH', 0, 0);
    ctx.restore();

    if (G.t < 12) {
      ctx.textAlign = 'center';
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillStyle = `rgba(255,255,255,${Math.min(1, (12 - G.t) / 3) * 0.8})`;
      ctx.fillText('WASD move · Hold LMB attack · RMB throw weapon · Space dash · Tab pause', W / 2, py - 18);
    }
  }

  function drawPanel(x, y, w, h) {
    ctx.fillStyle = 'rgba(10, 8, 16, 0.72)';
    V.roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawBanner() {
    const b = G.banner;
    const a = Math.min(1, b.t / 0.5, (2.8 - b.t) / 0.3);
    ctx.globalAlpha = Math.max(0, a);
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.strokeText(b.title, W / 2, H * 0.28);
    ctx.fillStyle = '#ffd95a';
    ctx.fillText(b.title, W / 2, H * 0.28);
    ctx.font = 'italic 16px Georgia, serif';
    ctx.lineWidth = 4;
    ctx.strokeText(b.sub, W / 2, H * 0.28 + 34);
    ctx.fillStyle = '#eee';
    ctx.fillText(b.sub, W / 2, H * 0.28 + 34);
    ctx.globalAlpha = 1;
  }

  function dim(a) {
    ctx.fillStyle = `rgba(5,3,10,${a})`;
    ctx.fillRect(0, 0, W, H);
  }

  function drawPause() {
    dim(0.65);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd95a';
    ctx.font = 'bold 48px Georgia, serif';
    ctx.fillText('PAUSED', W / 2, H / 2 - 110);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#ddd';
    const lines = [
      'WASD / Arrows — move',
      'Hold Left Mouse — attack',
      'Right Mouse — throw your weapon (big damage, instantly get the next one)',
      'Space — dash (brief invulnerability)',
      'Break statues and slay elites to earn relics',
      'M — toggle sound',
    ];
    lines.forEach((l, i) => ctx.fillText(l, W / 2, H / 2 - 50 + i * 28));
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('Tab or click to resume', W / 2, H / 2 + 140);
    if (G.relics.length) {
      ctx.font = '22px system-ui, sans-serif';
      ctx.fillText(G.relics.map((r) => r.icon).join(' '), W / 2, H / 2 + 185);
    }
  }

  function drawRelicChoice(time) {
    dim(0.7);
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillStyle = '#ffd95a';
    ctx.fillText('Choose a Relic', W / 2, H / 2 - 170);
    const n = G.relicChoices.length;
    const cw = Math.min(220, (W - 80) / n - 20), ch = 260;
    const total = n * cw + (n - 1) * 24;
    G.cardRects = [];
    for (let i = 0; i < n; i++) {
      const r = G.relicChoices[i];
      const x = W / 2 - total / 2 + i * (cw + 24);
      const y = H / 2 - ch / 2 + 10;
      const hover = mouse.x >= x && mouse.x <= x + cw && mouse.y >= y && mouse.y <= y + ch;
      G.cardRects.push({ x, y, w: cw, h: ch });
      const lift = hover ? -6 : 0;
      ctx.fillStyle = hover ? 'rgba(60, 45, 90, 0.95)' : 'rgba(30, 22, 48, 0.95)';
      V.roundRect(ctx, x, y + lift, cw, ch, 12);
      ctx.fill();
      ctx.strokeStyle = r.unique ? '#ffb547' : hover ? '#ffd95a' : 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '54px system-ui, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(r.icon, x + cw / 2, y + lift + 70 + Math.sin(time * 3 + i) * 3);
      ctx.font = 'bold 17px Georgia, serif';
      ctx.fillStyle = '#ffd95a';
      ctx.fillText(r.name, x + cw / 2, y + lift + 135);
      ctx.font = '14px system-ui, sans-serif';
      ctx.fillStyle = '#ddd';
      wrapText(r.desc, x + cw / 2, y + lift + 170, cw - 28, 19);
      if (r.unique) {
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.fillStyle = '#ffb547';
        ctx.fillText('UNIQUE', x + cw / 2, y + lift + ch - 40);
      }
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillText(`[${i + 1}]`, x + cw / 2, y + lift + ch - 18);
    }
  }

  function wrapText(text, x, y, maxW, lh) {
    const words = text.split(' ');
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, y);
        line = w;
        y += lh;
      } else line = test;
    }
    if (line) ctx.fillText(line, x, y);
  }

  function drawEnd() {
    const k = Math.min(1, G.endT / 0.8);
    dim(0.75 * k);
    ctx.globalAlpha = k;
    ctx.textAlign = 'center';
    const won = G.state === 'win';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.fillStyle = won ? '#ffd95a' : '#ff5a5a';
    ctx.fillText(won ? 'VALOR PROVEN' : 'YOU HAVE FALLEN', W / 2, H / 2 - 120);
    ctx.font = 'italic 17px Georgia, serif';
    ctx.fillStyle = '#ddd';
    ctx.fillText(won ? 'The Hollow King is no more. Your ancestor\'s sword is yours.' : 'Your ancestors await a worthier heir... try again.', W / 2, H / 2 - 78);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    const stats = [
      `Survived: ${V.fmtTime(G.t)}`,
      `Enemies slain: ${G.kills}`,
      `Weapons wielded: ${G.weaponsUsed}   ·   Weapons thrown: ${G.throws}`,
      `Damage dealt: ${Math.round(G.damage).toLocaleString()}`,
      `Best: ${V.fmtTime(best.time)} · ${best.kills} kills · ${best.wins} wins`,
    ];
    stats.forEach((s, i) => ctx.fillText(s, W / 2, H / 2 - 20 + i * 30));
    if (G.relics.length) {
      ctx.font = '24px system-ui, sans-serif';
      ctx.fillText(G.relics.map((r) => r.icon).join(' '), W / 2, H / 2 + 140);
    }
    if (G.endT > 0.8) {
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillStyle = `rgba(255,217,90,${0.6 + Math.sin(G.endT * 4) * 0.4})`;
      ctx.fillText('Click or press Enter to try again', W / 2, H / 2 + 190);
    }
    ctx.globalAlpha = 1;
  }

  // title screen with a little parade of enemies
  const titleMobs = [];
  for (let i = 0; i < 14; i++) {
    const types = Object.keys(V.ENEMIES);
    const type = types[i % types.length];
    const d = V.ENEMIES[type];
    titleMobs.push({ type, r: d.r * 1.2, color: d.color, x: Math.random(), y: 0.72 + Math.random() * 0.2, phase: Math.random() * 10, speed: V.rand(0.02, 0.05), flash: 0, slowT: 0, aim: 0 });
  }
  const titleWeapons = V.shuffle(V.WEAPONS.slice()).slice(0, 7);

  function drawTitle(time) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1b1230');
    g.addColorStop(1, '#0a0810');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // fanned weapons behind title
    ctx.save();
    ctx.translate(W / 2, H * 0.3);
    titleWeapons.forEach((w, i) => {
      ctx.save();
      const a = -Math.PI / 2 + (i - (titleWeapons.length - 1) / 2) * 0.32 + Math.sin(time + i) * 0.03;
      ctx.rotate(a);
      ctx.globalAlpha = 0.55;
      V.drawWeapon(ctx, w, 150);
      ctx.restore();
    });
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${Math.min(84, W / 10)}px Georgia, serif`;
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#000';
    ctx.strokeText('VALOR', W / 2, H * 0.3);
    ctx.fillStyle = '#ffd95a';
    ctx.fillText('VALOR', W / 2, H * 0.3);
    ctx.font = `bold ${Math.min(28, W / 28)}px Georgia, serif`;
    ctx.fillStyle = '#e8e2cf';
    ctx.fillText('— R E M A K E —', W / 2, H * 0.3 + 58);

    ctx.font = 'italic 17px Georgia, serif';
    ctx.fillStyle = '#cfc6e0';
    ctx.fillText('Every weapon lasts ten seconds. Prove your worth to your ancestor\'s sword.', W / 2, H * 0.3 + 100);

    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('WASD move  ·  Hold LMB attack  ·  RMB throw  ·  Space dash  ·  Tab pause  ·  M mute', W / 2, H * 0.3 + 140);

    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = `rgba(255,217,90,${0.6 + Math.sin(time * 3) * 0.4})`;
    ctx.fillText('Click to begin', W / 2, H * 0.3 + 190);

    if (best.time > 0) {
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillText(`Best: ${V.fmtTime(best.time)} survived · ${best.kills} kills · ${best.wins} wins`, W / 2, H * 0.3 + 222);
    }

    for (const m of titleMobs) {
      m.x += m.speed * 0.016;
      if (m.x > 1.1) m.x = -0.1;
      ctx.save();
      ctx.translate(m.x * W, m.y * H + Math.sin(time * 4 + m.phase) * 4);
      V.drawEnemy(ctx, m, time);
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------- loop
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000);
    last = now;
    update(dt);
    draw(now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Hooks for automated testing (harmless in normal play)
  window.VALOR = {
    get G() { return G; },
    newRun,
    step(dt, n) { for (let i = 0; i < n; i++) update(dt); },
    mouse,
    keys,
    grantRelic,
    chooseRelic,
    throwWeapon,
  };
})();
