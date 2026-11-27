// Weapons lie on the platforms. Walk over one to pick it up; it lasts a few seconds.
// type:  swing | thrust | shoot | slam | lob | boomerang
// shape: how it is drawn (see V.drawWeapon)
// color: accent / energy colour (gems, glows, slashes). metal: blade colour.
// tier:  1 common, 2 rare, 3 legendary
V.BASE_WEAPON = {
  id: 'hilt', name: 'Ancestral Hilt', base: true, type: 'swing', shape: 'hilt', color: '#9fd3ff', metal: '#9aa3b5',
  dmg: 10, cd: 0.34, arc: 1.9, range: 70, len: 30, tier: 0,
};

V.WEAPONS = [
  // --- Blades ---
  { id: 'longsword', name: "Knight's Longsword", type: 'swing', shape: 'blade', color: '#5fb7ff', metal: '#d4dbe4', dmg: 20, cd: 0.4, arc: 2.2, range: 92, len: 44, tier: 1 },
  { id: 'katana', name: 'Moonlit Katana', type: 'swing', shape: 'katana', color: '#b9a6ff', metal: '#eef2f8', dmg: 17, cd: 0.22, arc: 1.8, range: 90, len: 48, tier: 2 },
  { id: 'scimitar', name: 'Sunforged Scimitar', type: 'swing', shape: 'scimitar', color: '#ffb547', metal: '#f3d9a0', dmg: 22, cd: 0.3, arc: 2.5, range: 86, len: 42, tier: 2 },
  { id: 'dawn', name: 'Dawnbreaker', type: 'swing', shape: 'greatsword', color: '#ffe066', metal: '#fff2c9', dmg: 40, cd: 0.42, arc: 2.6, range: 118, len: 60, wave: true, tier: 3 },
  { id: 'claymore', name: 'Crimson Claymore', type: 'swing', shape: 'greatsword', color: '#ff4d5e', metal: '#c9ced8', dmg: 52, cd: 0.7, arc: 2.8, range: 122, len: 62, knock: 420, tier: 3 },
  { id: 'fangs', name: 'Twin Fangs', type: 'swing', shape: 'daggers', color: '#7cffb2', metal: '#d7dde5', dmg: 10, cd: 0.11, arc: 1.4, range: 62, len: 26, knock: 60, tier: 1 },

  // --- Axes ---
  { id: 'bearded', name: 'Bearded Axe', type: 'swing', shape: 'axe', color: '#ff9a4d', metal: '#b8bec8', dmg: 24, cd: 0.44, arc: 1.9, range: 80, len: 38, knock: 260, tier: 1 },
  { id: 'twinmoon', name: 'Twinmoon Battleaxe', type: 'swing', shape: 'dblaxe', color: '#8fd4ff', metal: '#cfd6de', dmg: 38, cd: 0.62, arc: 2.5, range: 102, len: 50, knock: 340, tier: 2 },
  { id: 'headsman', name: "Headsman's Axe", type: 'swing', shape: 'axe', color: '#ff3b3b', metal: '#5d5f68', dmg: 80, cd: 1.0, arc: 2.1, range: 114, len: 58, knock: 520, tier: 3 },

  // --- Polearms ---
  { id: 'spear', name: 'Gilded Spear', type: 'thrust', shape: 'spear', color: '#ffd24a', metal: '#e0e4ea', dmg: 22, cd: 0.32, range: 134, width: 24, len: 64, tier: 1 },
  { id: 'halberd', name: 'Royal Halberd', type: 'thrust', shape: 'halberd', color: '#5fb7ff', metal: '#cfd6de', dmg: 34, cd: 0.5, range: 150, width: 38, len: 70, knock: 300, tier: 2 },
  { id: 'trident', name: 'Tidecaller Trident', type: 'thrust', shape: 'trident', color: '#4de2d0', metal: '#9fe8de', dmg: 20, cd: 0.4, range: 136, width: 18, count: 3, spread: 0.24, len: 64, tier: 2 },
  { id: 'lance', name: 'Sky Lance', type: 'thrust', shape: 'lance', color: '#9fe0ff', metal: '#f2f4f8', dmg: 50, cd: 0.7, range: 185, width: 32, len: 78, knock: 420, tier: 3 },

  // --- Blunt ---
  { id: 'mace', name: "Bishop's Mace", type: 'swing', shape: 'mace', color: '#ffe066', metal: '#c9ced8', dmg: 26, cd: 0.46, arc: 2.0, range: 80, len: 38, knock: 380, tier: 1 },
  { id: 'titan', name: 'Titan Hammer', type: 'slam', shape: 'hammer', color: '#6fc3ff', metal: '#9aa3ad', dmg: 60, cd: 0.8, radius: 92, reach: 95, delay: 0.1, len: 48, tier: 2 },
  { id: 'starfall', name: 'Starfall Flail', type: 'slam', shape: 'flail', color: '#c58cff', metal: '#d0d4da', dmg: 42, cd: 0.6, radius: 76, reach: 120, delay: 0.08, len: 44, tier: 2 },
  { id: 'reaper', name: "Reaper's Scythe", type: 'swing', shape: 'scythe', color: '#7dff9a', metal: '#c8d0c8', dmg: 32, cd: 0.55, arc: Math.PI * 2, range: 104, len: 58, tier: 3 },

  // --- Whips ---
  { id: 'serpent', name: 'Serpent Whip', type: 'swing', shape: 'whip', color: '#7dff9a', metal: '#6b8a4a', dmg: 17, cd: 0.34, arc: 0.95, range: 165, len: 44, knock: 120, tier: 1 },
  { id: 'thorned', name: 'Thorned Chain', type: 'swing', shape: 'chain', color: '#ff6b8a', metal: '#c0c6cf', dmg: 27, cd: 0.45, arc: 1.4, range: 185, len: 46, knock: 160, tier: 2 },

  // --- Ranged ---
  { id: 'shortbow', name: 'Elven Shortbow', type: 'shoot', shape: 'bow', proj: 'arrow', color: '#7dff9a', metal: '#8a5a32', dmg: 15, cd: 0.3, speed: 760, size: 4, life: 0.9, len: 40, tier: 1 },
  { id: 'longbow', name: 'Heartwood Longbow', type: 'shoot', shape: 'bow', proj: 'arrow', color: '#ffb547', metal: '#6b3e22', dmg: 32, cd: 0.55, speed: 980, size: 4, pierce: 3, life: 1.1, len: 48, tier: 2 },
  { id: 'arbalest', name: 'Arbalest', type: 'shoot', shape: 'crossbow', proj: 'bolt', color: '#ff9a4d', metal: '#7a5236', dmg: 46, cd: 0.7, speed: 1150, size: 5, pierce: 1, knock: 260, len: 44, tier: 2 },
  { id: 'repeater', name: 'Clockwork Repeater', type: 'shoot', shape: 'crossbow', proj: 'bolt', color: '#ffe066', metal: '#a8743a', dmg: 13, cd: 0.1, speed: 940, size: 4, life: 0.8, jitter: 0.08, len: 44, tier: 3 },
  { id: 'sling', name: "Hunter's Sling", type: 'shoot', shape: 'sling', proj: 'rock', color: '#d8c49a', metal: '#7a5a36', dmg: 17, cd: 0.34, speed: 680, size: 6, knock: 230, len: 34, tier: 1 },
  { id: 'knives', name: 'Silver Knives', type: 'shoot', shape: 'knives', proj: 'knife', color: '#bfe3ff', metal: '#e6ebf2', dmg: 12, cd: 0.3, speed: 820, size: 4, count: 3, spread: 0.18, len: 30, tier: 1 },
  { id: 'shuriken', name: 'Moon Shuriken', type: 'shoot', shape: 'shuriken', proj: 'star', color: '#b9a6ff', metal: '#cfd6e6', dmg: 11, cd: 0.16, speed: 780, size: 6, pierce: 2, len: 30, tier: 2 },
  { id: 'ember', name: 'Ember Staff', type: 'shoot', shape: 'staff', proj: 'fire', color: '#ff6a2b', metal: '#5b3a24', dmg: 26, cd: 0.5, speed: 540, size: 8, explode: 64, len: 56, tier: 2 },
  { id: 'rime', name: 'Rimefrost Wand', type: 'shoot', shape: 'wand', proj: 'frost', color: '#7fd8ff', metal: '#d8f2ff', dmg: 13, cd: 0.22, speed: 640, size: 6, slow: 1.6, pierce: 1, len: 40, tier: 1 },
  { id: 'tempest', name: 'Tempest Rod', type: 'shoot', shape: 'staff', proj: 'spark', color: '#fff27a', metal: '#3b3550', dmg: 10, cd: 0.07, speed: 1300, size: 3, pierce: 4, jitter: 0.25, life: 0.45, len: 56, tier: 3 },
  { id: 'astral', name: 'Astral Orb', type: 'shoot', shape: 'orbstaff', proj: 'orb', color: '#c58cff', metal: '#2d2440', dmg: 22, cd: 0.38, speed: 440, size: 9, homing: 6, life: 2, pierce: 1, len: 50, tier: 2 },
  { id: 'bombs', name: "Alchemist's Bombs", type: 'lob', shape: 'bomb', color: '#ff6a2b', metal: '#3a3442', dmg: 50, cd: 0.7, radius: 86, reach: 340, flight: 0.45, len: 30, tier: 2 },
  { id: 'boomerang', name: 'Carved Boomerang', type: 'boomerang', shape: 'boomerang', color: '#ffb547', metal: '#b27840', dmg: 20, cd: 0.5, speed: 640, range: 310, size: 13, len: 34, tier: 1 },
  { id: 'chakram', name: 'Solar Chakram', type: 'boomerang', shape: 'chakram', color: '#ffe066', metal: '#f2c24e', dmg: 30, cd: 0.6, speed: 740, range: 380, size: 16, len: 36, tier: 3 },
];

for (const w of V.WEAPONS.concat([V.BASE_WEAPON])) {
  const dps = (w.dmg * (w.count || 1)) / w.cd;
  w.throwDmg = Math.round(45 + dps * 1.3);
  if (!w.len) w.len = 40;
}

V.TIER_COLORS = { 0: '#a8b0c0', 1: '#e8e2d0', 2: '#5fb7ff', 3: '#ffb547' };
V.TIER_NAMES = { 0: 'Heirloom', 1: 'Common', 2: 'Rare', 3: 'Legendary' };

// ---------------------------------------------------------------- drawing parts
function grip(ctx, x0, x1, s, color) {
  const g = ctx.createLinearGradient(0, -2.5 * s, 0, 2.5 * s);
  g.addColorStop(0, '#6b4430');
  g.addColorStop(0.5, '#3a2418');
  g.addColorStop(1, '#1e120a');
  ctx.fillStyle = g;
  V.roundRect(ctx, x0, -2.4 * s, x1 - x0, 4.8 * s, 2 * s);
  ctx.fill();
  ctx.strokeStyle = V.goldGrad(ctx, 0, -3 * s, 0, 3 * s);
  ctx.lineWidth = 0.9 * s;
  const n = Math.max(2, Math.round((x1 - x0) / (4 * s)));
  for (let i = 1; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    ctx.beginPath();
    ctx.moveTo(x - 1.2 * s, -2.4 * s);
    ctx.lineTo(x + 1.2 * s, 2.4 * s);
    ctx.stroke();
  }
}

function pommel(ctx, x, s, color) {
  ctx.fillStyle = V.goldGrad(ctx, x - 4 * s, -4 * s, x + 4 * s, 4 * s);
  ctx.beginPath();
  ctx.moveTo(x + 2 * s, -3.5 * s);
  ctx.lineTo(x - 4.5 * s, 0);
  ctx.lineTo(x + 2 * s, 3.5 * s);
  ctx.closePath();
  ctx.fill();
  V.gem(ctx, x - 0.5 * s, 0, 2.6 * s, color);
}

function crossguard(ctx, x, s, color, size = 1) {
  const h = 11 * s * size;
  ctx.fillStyle = V.goldGrad(ctx, x - 4 * s, -h, x + 4 * s, h);
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x - 2 * s, 0);
    ctx.lineTo(x - 2 * s, dir * h * 0.55);
    ctx.quadraticCurveTo(x - 2.5 * s, dir * h, x - 6.5 * s, dir * h * 0.92); // curl back
    ctx.quadraticCurveTo(x - 3 * s, dir * h * 0.88, x - 4 * s, dir * h * 0.7);
    ctx.quadraticCurveTo(x + 2.5 * s, dir * h * 0.85, x + 2.5 * s, dir * h * 0.4);
    ctx.lineTo(x + 2.5 * s, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(70,40,5,0.7)';
  ctx.lineWidth = 0.6 * s;
  ctx.stroke();
  V.gem(ctx, x, 0, 2.8 * s, color);
}

function haft(ctx, x0, x1, s, wood = '#6b4430', thick = 3.2) {
  const g = ctx.createLinearGradient(0, -thick * s, 0, thick * s);
  g.addColorStop(0, V.shade(wood, 0.35));
  g.addColorStop(0.5, wood);
  g.addColorStop(1, V.shade(wood, -0.55));
  ctx.fillStyle = g;
  V.roundRect(ctx, x0, -thick * 0.5 * s, x1 - x0, thick * s, thick * 0.4 * s);
  ctx.fill();
}

function goldBand(ctx, x, s, h = 3) {
  ctx.fillStyle = V.goldGrad(ctx, x, -h * s, x, h * s);
  V.roundRect(ctx, x - 1.6 * s, -h * s, 3.2 * s, h * 2 * s, 1 * s);
  ctx.fill();
}

function bladeShape(ctx, x0, x1, s, w0, w1, metal, curve = 0, glow = null) {
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(x0, -w0 * s);
    ctx.quadraticCurveTo((x0 + x1) / 2, (-w1 - curve) * s, x1 - 6 * s, (-w1 - curve * 0.6) * s);
    ctx.lineTo(x1, -curve * s * 0.8);
    ctx.quadraticCurveTo(x1 - 5 * s, (w1 - curve * 0.3) * s, (x0 + x1) / 2, (w1 - curve * 0.4) * s);
    ctx.lineTo(x0, w0 * s);
    ctx.closePath();
  };
  if (glow) {
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = 3 * s;
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = glow;
    path();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = V.metalGrad(ctx, 0, -w0 * s, 0, w0 * s, metal);
  path();
  ctx.fill();
  // two-tone facets: the lower bevel catches less light
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(10,15,30,0.22)';
  ctx.fillRect(x0, -curve * s * 0.5, x1 - x0, 20 * s);
  // ridge line
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 0.5 * s;
  ctx.beginPath();
  ctx.moveTo(x0 + 2 * s, -curve * s * 0.5);
  ctx.quadraticCurveTo((x0 + x1) / 2, -curve * s * 1.0, x1 - 1 * s, -curve * s * 0.8);
  ctx.stroke();
  // bright edge on the top bevel
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 0.7 * s;
  ctx.beginPath();
  ctx.moveTo(x0 + 1 * s, (-w0 + 0.5) * s);
  ctx.quadraticCurveTo((x0 + x1) / 2, (-w1 - curve + 0.5) * s, x1 - 6 * s, (-w1 - curve * 0.6 + 0.4) * s);
  ctx.stroke();
  ctx.restore();
  path();
  ctx.strokeStyle = glow ? V.rgba(glow, 0.9) : 'rgba(20,20,30,0.55)';
  ctx.lineWidth = (glow ? 0.9 : 0.6) * s;
  ctx.stroke();
}

// small gold filigree swirl
function filigree(ctx, x, y, s, dir = 1) {
  ctx.save();
  ctx.strokeStyle = V.goldGrad(ctx, x - 4 * s, y - 4 * s, x + 4 * s, y + 4 * s);
  ctx.lineWidth = 0.7 * s;
  ctx.beginPath();
  ctx.moveTo(x - 5 * s, y);
  ctx.bezierCurveTo(x - 2 * s, y - 3 * s * dir, x + 2 * s, y - 3 * s * dir, x + 2 * s, y);
  ctx.bezierCurveTo(x + 2 * s, y + 1.5 * s * dir, x, y + 1.5 * s * dir, x, y);
  ctx.stroke();
  ctx.restore();
}

function runes(ctx, x0, x1, s, color, n) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 6 * s;
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
    ctx.fillRect(x - 0.8 * s, -1.2 * s, 1.6 * s, 2.4 * s);
    ctx.fillRect(x - 1.6 * s, -0.3 * s, 3.2 * s, 0.6 * s);
  }
  ctx.restore();
}

// Draw a weapon pointing along +x. Grip at origin, tip at x = len.
function paintWeapon(ctx, w, len) {
  const L = len;
  const s = L / (w.len || 40);
  const c = w.color;
  const m = w.metal || '#cfd6de';
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (w.shape) {
    case 'hilt': {
      pommel(ctx, 0, s, c);
      grip(ctx, 2 * s, L * 0.38, s);
      crossguard(ctx, L * 0.4, s, c, 0.8);
      // broken blade stub
      ctx.fillStyle = V.metalGrad(ctx, 0, -4 * s, 0, 4 * s, m);
      ctx.beginPath();
      ctx.moveTo(L * 0.44, -3.4 * s);
      ctx.lineTo(L * 0.82, -3 * s);
      ctx.lineTo(L * 0.9, -1 * s);
      ctx.lineTo(L * 0.78, 0.5 * s);
      ctx.lineTo(L * 0.96, 2.4 * s);
      ctx.lineTo(L * 0.44, 3.4 * s);
      ctx.closePath();
      ctx.fill();
      runes(ctx, L * 0.48, L * 0.75, s, V.rgba(c, 0.9), 2);
      break;
    }
    case 'blade':
    case 'greatsword': {
      const big = w.shape === 'greatsword';
      pommel(ctx, 0, s, c);
      grip(ctx, 2 * s, L * (big ? 0.24 : 0.2), s);
      const gx = L * (big ? 0.26 : 0.22);
      crossguard(ctx, gx, s, c, big ? 1.25 : 1);
      const bw = big ? 5.2 : 4;
      bladeShape(ctx, gx + 2.5 * s, L, s, bw, bw * 0.85, m, 0, w.tier >= 3 ? c : null);
      // ricasso gold
      ctx.fillStyle = V.goldGrad(ctx, 0, -bw * s, 0, bw * s);
      ctx.beginPath();
      ctx.moveTo(gx + 2.5 * s, -bw * s);
      ctx.lineTo(gx + 8 * s, -bw * 0.4 * s);
      ctx.lineTo(gx + 8 * s, bw * 0.4 * s);
      ctx.lineTo(gx + 2.5 * s, bw * s);
      ctx.closePath();
      ctx.fill();
      // fuller
      ctx.strokeStyle = V.rgba('#000000', 0.25);
      ctx.lineWidth = 1.3 * s;
      ctx.beginPath();
      ctx.moveTo(gx + 9 * s, 0);
      ctx.lineTo(L * 0.82, 0);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 0.7 * s;
      ctx.beginPath();
      ctx.moveTo(gx + 9 * s, -bw * 0.55 * s);
      ctx.lineTo(L * 0.86, -bw * 0.45 * s);
      ctx.stroke();
      if (w.tier >= 2) runes(ctx, gx + 10 * s, L * 0.8, s, c, big ? 5 : 3);
      filigree(ctx, gx + 6 * s, -bw * 0.45 * s, s * 0.8, 1);
      filigree(ctx, gx + 6 * s, bw * 0.45 * s, s * 0.8, -1);
      break;
    }
    case 'katana': {
      ctx.fillStyle = '#1a1420';
      V.roundRect(ctx, 0, -2.2 * s, L * 0.28, 4.4 * s, 2 * s);
      ctx.fill();
      ctx.strokeStyle = c;
      ctx.lineWidth = 0.9 * s;
      for (let i = 1; i < 6; i++) {
        const x = (L * 0.28 * i) / 6;
        ctx.beginPath();
        ctx.moveTo(x - 1 * s, -2.2 * s);
        ctx.lineTo(x + 1 * s, 2.2 * s);
        ctx.moveTo(x + 1 * s, -2.2 * s);
        ctx.lineTo(x - 1 * s, 2.2 * s);
        ctx.stroke();
      }
      // tsuba
      ctx.fillStyle = V.goldGrad(ctx, 0, -6 * s, 0, 6 * s);
      ctx.beginPath();
      ctx.ellipse(L * 0.3, 0, 2 * s, 6 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      bladeShape(ctx, L * 0.31, L, s, 2.6, 2.4, m, 3.5, w.tier >= 3 ? c : null);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 0.7 * s;
      ctx.beginPath();
      ctx.moveTo(L * 0.33, 1.2 * s);
      ctx.quadraticCurveTo(L * 0.65, 0, L * 0.95, -2.5 * s);
      ctx.stroke();
      runes(ctx, L * 0.4, L * 0.75, s, c, 3);
      break;
    }
    case 'scimitar': {
      pommel(ctx, 0, s, c);
      grip(ctx, 2 * s, L * 0.22, s);
      crossguard(ctx, L * 0.24, s, c, 0.85);
      ctx.fillStyle = V.metalGrad(ctx, 0, -8 * s, 0, 4 * s, m);
      ctx.beginPath();
      ctx.moveTo(L * 0.27, -3 * s);
      ctx.quadraticCurveTo(L * 0.7, -4 * s, L, -9 * s);
      ctx.quadraticCurveTo(L * 0.85, 2 * s, L * 0.6, 5 * s);
      ctx.quadraticCurveTo(L * 0.45, 4 * s, L * 0.27, 3 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = V.goldGrad(ctx, 0, -4 * s, 0, 4 * s);
      ctx.lineWidth = 0.9 * s;
      ctx.beginPath();
      ctx.moveTo(L * 0.3, -2.4 * s);
      ctx.quadraticCurveTo(L * 0.6, -3 * s, L * 0.85, -6 * s);
      ctx.stroke();
      runes(ctx, L * 0.35, L * 0.65, s, c, 2);
      break;
    }
    case 'daggers': {
      for (const off of [-5, 5]) {
        ctx.save();
        ctx.translate(0, off * s);
        ctx.rotate(off * 0.012);
        grip(ctx, 0, L * 0.36, s * 0.8);
        ctx.fillStyle = V.goldGrad(ctx, 0, -4 * s, 0, 4 * s);
        ctx.fillRect(L * 0.36, -3.5 * s, 2 * s, 7 * s);
        bladeShape(ctx, L * 0.42, L, s * 0.8, 3, 2.4, m, off > 0 ? -1.5 : 1.5);
        V.gem(ctx, L * 0.37, 0, 1.6 * s, c);
        ctx.restore();
      }
      break;
    }
    case 'axe':
    case 'dblaxe': {
      haft(ctx, 0, L * 0.98, s, '#5a3622', 3.6);
      goldBand(ctx, L * 0.2, s);
      goldBand(ctx, L * 0.5, s, 2.5);
      const hx = L * 0.8;
      const sides = w.shape === 'dblaxe' ? [-1, 1] : [-1];
      for (const d of sides) {
        ctx.fillStyle = V.metalGrad(ctx, hx - 10 * s, d * 18 * s, hx + 10 * s, 0, m);
        ctx.beginPath();
        ctx.moveTo(hx - 4 * s, d * 2 * s);
        ctx.quadraticCurveTo(hx - 13 * s, d * 10 * s, hx - 11 * s, d * 20 * s);
        ctx.quadraticCurveTo(hx + 1 * s, d * 15 * s, hx + 12 * s, d * 20 * s);
        ctx.quadraticCurveTo(hx + 9 * s, d * 9 * s, hx + 5 * s, d * 2 * s);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 0.8 * s;
        ctx.beginPath();
        ctx.moveTo(hx - 10.5 * s, d * 19 * s);
        ctx.quadraticCurveTo(hx + 1 * s, d * 14 * s, hx + 11.5 * s, d * 19 * s);
        ctx.stroke();
        // engraved swirl
        ctx.strokeStyle = V.goldGrad(ctx, hx - 5 * s, 0, hx + 5 * s, 0);
        ctx.lineWidth = 0.9 * s;
        ctx.beginPath();
        ctx.arc(hx, d * 9 * s, 3 * s, 0, Math.PI * 1.5);
        ctx.stroke();
      }
      ctx.fillStyle = V.goldGrad(ctx, hx - 5 * s, -5 * s, hx + 5 * s, 5 * s);
      V.roundRect(ctx, hx - 5 * s, -3.5 * s, 10 * s, 7 * s, 2 * s);
      ctx.fill();
      V.gem(ctx, hx, 0, 2.4 * s, c);
      // top spike
      ctx.fillStyle = V.metalGrad(ctx, 0, -2 * s, 0, 2 * s, m);
      ctx.beginPath();
      ctx.moveTo(hx + 5 * s, -2 * s);
      ctx.lineTo(L * 1.04, 0);
      ctx.lineTo(hx + 5 * s, 2 * s);
      ctx.fill();
      break;
    }
    case 'spear':
    case 'halberd':
    case 'lance':
    case 'trident': {
      const lance = w.shape === 'lance';
      haft(ctx, 0, L * 0.82, s, lance ? '#e8e0d0' : '#6b4430', lance ? 4 : 3);
      if (lance) {
        ctx.strokeStyle = V.goldGrad(ctx, 0, -2 * s, 0, 2 * s);
        ctx.lineWidth = 0.9 * s;
        for (let x = L * 0.08; x < L * 0.75; x += 6 * s) {
          ctx.beginPath();
          ctx.moveTo(x, -2 * s);
          ctx.lineTo(x + 3 * s, 2 * s);
          ctx.stroke();
        }
      }
      goldBand(ctx, L * 0.15, s, 2.4);
      goldBand(ctx, L * 0.74, s, 3);
      goldBand(ctx, L * 0.8, s, 2.4);
      // tassel
      ctx.strokeStyle = c;
      ctx.lineWidth = 1.2 * s;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(L * 0.77, 2 * s);
        ctx.quadraticCurveTo(L * 0.74 + i * s, 7 * s, L * 0.7 + i * 1.5 * s, 11 * s);
        ctx.stroke();
      }
      if (w.shape === 'trident') {
        ctx.fillStyle = V.metalGrad(ctx, 0, -10 * s, 0, 10 * s, m);
        ctx.beginPath();
        ctx.moveTo(L * 0.8, -1.5 * s);
        ctx.quadraticCurveTo(L * 0.82, -9 * s, L * 0.88, -9 * s);
        ctx.lineTo(L * 0.97, -8 * s);
        ctx.lineTo(L * 0.88, -7 * s);
        ctx.quadraticCurveTo(L * 0.85, -4 * s, L * 0.84, 0);
        ctx.quadraticCurveTo(L * 0.85, 4 * s, L * 0.88, 7 * s);
        ctx.lineTo(L * 0.97, 8 * s);
        ctx.lineTo(L * 0.88, 9 * s);
        ctx.quadraticCurveTo(L * 0.82, 9 * s, L * 0.8, 1.5 * s);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(L * 0.84, -1.6 * s);
        ctx.lineTo(L * 1.02, 0);
        ctx.lineTo(L * 0.84, 1.6 * s);
        ctx.fill();
        V.gem(ctx, L * 0.82, 0, 2 * s, c);
      } else {
        const tip = lance ? 1.0 : 1.0;
        ctx.fillStyle = V.metalGrad(ctx, 0, -6 * s, 0, 6 * s, m);
        ctx.beginPath();
        ctx.moveTo(L * 0.82, -3 * s);
        ctx.quadraticCurveTo(L * 0.9, -(lance ? 7 : 6) * s, L * tip, 0);
        ctx.quadraticCurveTo(L * 0.9, (lance ? 7 : 6) * s, L * 0.82, 3 * s);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 0.6 * s;
        ctx.beginPath();
        ctx.moveTo(L * 0.83, 0);
        ctx.lineTo(L * 0.98, 0);
        ctx.stroke();
        if (w.shape === 'halberd') {
          ctx.fillStyle = V.metalGrad(ctx, 0, -16 * s, 0, 0, m);
          ctx.beginPath();
          ctx.moveTo(L * 0.72, -2 * s);
          ctx.quadraticCurveTo(L * 0.66, -14 * s, L * 0.74, -17 * s);
          ctx.quadraticCurveTo(L * 0.8, -10 * s, L * 0.84, -2 * s);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(L * 0.76, 2 * s);
          ctx.lineTo(L * 0.72, 8 * s);
          ctx.lineTo(L * 0.8, 2 * s);
          ctx.fill();
        }
        V.gem(ctx, L * 0.77, 0, 1.9 * s, c);
      }
      break;
    }
    case 'mace':
    case 'flail': {
      haft(ctx, 0, L * 0.68, s, '#4b3a2a', 3.6);
      grip(ctx, 0, L * 0.25, s);
      goldBand(ctx, L * 0.66, s, 3);
      let hx = L * 0.84;
      if (w.shape === 'flail') {
        ctx.strokeStyle = '#9aa3ad';
        ctx.lineWidth = 1.2 * s;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.ellipse(L * 0.7 + i * 3 * s, (i % 2 ? 1 : -1) * s, 1.8 * s, 1.1 * s, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        hx = L * 0.88;
      }
      // spikes / flanges
      ctx.fillStyle = V.metalGrad(ctx, hx - 10 * s, -10 * s, hx + 10 * s, 10 * s, m);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(hx + Math.cos(a - 0.3) * 6 * s, Math.sin(a - 0.3) * 6 * s);
        ctx.lineTo(hx + Math.cos(a) * 12 * s, Math.sin(a) * 12 * s);
        ctx.lineTo(hx + Math.cos(a + 0.3) * 6 * s, Math.sin(a + 0.3) * 6 * s);
        ctx.fill();
      }
      const g = ctx.createRadialGradient(hx - 3 * s, -3 * s, 1, hx, 0, 8 * s);
      g.addColorStop(0, '#fff6c4');
      g.addColorStop(0.5, '#d9a63a');
      g.addColorStop(1, '#5a3a0a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(hx, 0, 7.5 * s, 0, Math.PI * 2);
      ctx.fill();
      V.gem(ctx, hx, 0, 2.8 * s, c);
      break;
    }
    case 'hammer': {
      haft(ctx, 0, L * 0.9, s, '#3e2c20', 4);
      grip(ctx, 0, L * 0.28, s);
      goldBand(ctx, L * 0.62, s, 3);
      const hx = L * 0.84;
      ctx.fillStyle = V.metalGrad(ctx, 0, -15 * s, 0, 15 * s, m);
      V.roundRect(ctx, hx - 8 * s, -15 * s, 16 * s, 30 * s, 3 * s);
      ctx.fill();
      ctx.fillStyle = V.goldGrad(ctx, 0, -15 * s, 0, 15 * s);
      ctx.fillRect(hx - 8 * s, -11 * s, 16 * s, 2.5 * s);
      ctx.fillRect(hx - 8 * s, 8.5 * s, 16 * s, 2.5 * s);
      // rune
      ctx.save();
      ctx.strokeStyle = c;
      ctx.shadowColor = c;
      ctx.shadowBlur = 8 * s;
      ctx.lineWidth = 1.3 * s;
      ctx.beginPath();
      ctx.moveTo(hx, -6 * s);
      ctx.lineTo(hx, 6 * s);
      ctx.moveTo(hx - 3.5 * s, -3 * s);
      ctx.lineTo(hx, 0);
      ctx.lineTo(hx + 3.5 * s, -3 * s);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'scythe': {
      haft(ctx, 0, L, s, '#2e2420', 3.4);
      goldBand(ctx, L * 0.3, s, 2.4);
      goldBand(ctx, L * 0.95, s, 3.2);
      ctx.fillStyle = V.metalGrad(ctx, 0, -30 * s, 0, 0, m);
      ctx.beginPath();
      ctx.moveTo(L * 0.98, -2 * s);
      ctx.quadraticCurveTo(L * 0.9, -30 * s, L * 0.3, -28 * s);
      ctx.quadraticCurveTo(L * 0.75, -20 * s, L * 0.9, -1 * s);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.strokeStyle = c;
      ctx.shadowColor = c;
      ctx.shadowBlur = 10 * s;
      ctx.lineWidth = 1.1 * s;
      ctx.beginPath();
      ctx.moveTo(L * 0.92, -5 * s);
      ctx.quadraticCurveTo(L * 0.82, -24 * s, L * 0.4, -26 * s);
      ctx.stroke();
      ctx.restore();
      V.gem(ctx, L * 0.95, 0, 2.6 * s, c);
      break;
    }
    case 'whip':
    case 'chain': {
      grip(ctx, 0, L * 0.25, s);
      pommel(ctx, 0, s, c);
      goldBand(ctx, L * 0.25, s, 3);
      if (w.shape === 'whip') {
        ctx.strokeStyle = m;
        ctx.lineWidth = 2.6 * s;
        ctx.beginPath();
        ctx.moveTo(L * 0.26, 0);
        ctx.bezierCurveTo(L * 0.5, -12 * s, L * 0.72, 12 * s, L, -3 * s);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.lineWidth = 0.8 * s;
        ctx.stroke();
      } else {
        for (let i = 0; i < 9; i++) {
          const t = i / 8;
          const x = L * (0.28 + t * 0.7);
          const y = Math.sin(t * Math.PI * 2) * 6 * s;
          ctx.strokeStyle = V.metalGrad(ctx, x - 2 * s, y - 2 * s, x + 2 * s, y + 2 * s, m);
          ctx.lineWidth = 1.3 * s;
          ctx.beginPath();
          ctx.ellipse(x, y, 2.6 * s, 1.6 * s, i % 2 ? 0 : Math.PI / 2, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = c;
        ctx.save();
        ctx.translate(L, Math.sin(Math.PI * 2) * 6 * s);
        V.drawStar(ctx, 5, 4.5 * s, 2 * s);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'bow': {
      const r = L * 0.55;
      ctx.strokeStyle = V.metalGrad(ctx, 0, -r, 0, r, m);
      ctx.lineWidth = 3.6 * s;
      ctx.beginPath();
      ctx.moveTo(L * 0.2 + Math.cos(-1.25) * r, Math.sin(-1.25) * r);
      ctx.quadraticCurveTo(L * 0.85, -r * 0.4, L * 0.75, 0);
      ctx.quadraticCurveTo(L * 0.85, r * 0.4, L * 0.2 + Math.cos(1.25) * r, Math.sin(1.25) * r);
      ctx.stroke();
      // gold tips + grip
      for (const d of [-1, 1]) {
        ctx.fillStyle = V.goldGrad(ctx, 0, -4 * s, 0, 4 * s);
        ctx.beginPath();
        ctx.arc(L * 0.2 + Math.cos(1.25) * r, d * Math.sin(1.25) * r, 2.4 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = V.goldGrad(ctx, 0, -5 * s, 0, 5 * s);
      V.roundRect(ctx, L * 0.7, -5 * s, 5 * s, 10 * s, 2 * s);
      ctx.fill();
      V.gem(ctx, L * 0.73, 0, 1.8 * s, c);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 0.7 * s;
      ctx.beginPath();
      ctx.moveTo(L * 0.2 + Math.cos(-1.25) * r, Math.sin(-1.25) * r);
      ctx.lineTo(L * 0.2 + Math.cos(1.25) * r, Math.sin(1.25) * r);
      ctx.stroke();
      break;
    }
    case 'crossbow': {
      ctx.fillStyle = V.metalGrad(ctx, 0, -4 * s, 0, 4 * s, m);
      V.roundRect(ctx, 0, -3.2 * s, L * 0.82, 6.4 * s, 2 * s);
      ctx.fill();
      goldBand(ctx, L * 0.3, s, 3.4);
      goldBand(ctx, L * 0.55, s, 3.4);
      ctx.strokeStyle = V.metalGrad(ctx, 0, -16 * s, 0, 16 * s, '#b8bec8');
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(L * 0.66, -17 * s);
      ctx.quadraticCurveTo(L * 0.9, 0, L * 0.66, 17 * s);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(240,240,240,0.8)';
      ctx.lineWidth = 0.7 * s;
      ctx.beginPath();
      ctx.moveTo(L * 0.66, -17 * s);
      ctx.lineTo(L * 0.42, 0);
      ctx.lineTo(L * 0.66, 17 * s);
      ctx.stroke();
      ctx.fillStyle = '#e8e8e8';
      ctx.fillRect(L * 0.42, -0.8 * s, L * 0.55, 1.6 * s);
      V.gem(ctx, L * 0.82, 0, 2.2 * s, c);
      break;
    }
    case 'sling': {
      ctx.strokeStyle = '#7a5a36';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(L * 0.5, -10 * s, L * 0.78, -2 * s);
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(L * 0.5, 8 * s, L * 0.78, 2 * s);
      ctx.stroke();
      ctx.fillStyle = '#5a3a22';
      ctx.beginPath();
      ctx.ellipse(L * 0.82, 0, 5 * s, 3.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      V.gem(ctx, L * 0.84, 0, 3 * s, '#9aa0a8');
      ctx.fillStyle = V.goldGrad(ctx, -3 * s, -3 * s, 3 * s, 3 * s);
      ctx.beginPath();
      ctx.arc(0, 0, 3 * s, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'knives': {
      for (const a of [-0.35, 0, 0.35]) {
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = '#2a1a12';
        ctx.fillRect(0, -1.6 * s, L * 0.3, 3.2 * s);
        V.gem(ctx, L * 0.02, 0, 1.4 * s, c);
        bladeShape(ctx, L * 0.32, L, s * 0.8, 2.6, 2, m);
        ctx.restore();
      }
      break;
    }
    case 'shuriken': {
      ctx.translate(L * 0.55, 0);
      ctx.fillStyle = V.metalGrad(ctx, -L * 0.4, -L * 0.4, L * 0.4, L * 0.4, m);
      V.drawStar(ctx, 4, L * 0.42, L * 0.12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30,30,40,0.6)';
      ctx.lineWidth = 0.8 * s;
      ctx.stroke();
      ctx.strokeStyle = V.goldGrad(ctx, -5 * s, -5 * s, 5 * s, 5 * s);
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.arc(0, 0, L * 0.13, 0, Math.PI * 2);
      ctx.stroke();
      V.gem(ctx, 0, 0, L * 0.07, c);
      break;
    }
    case 'staff':
    case 'orbstaff':
    case 'wand': {
      const wand = w.shape === 'wand';
      const end = wand ? L * 0.8 : L * 0.84;
      haft(ctx, 0, end, s, m, wand ? 2.6 : 3.6);
      // spiral gold wrap
      ctx.strokeStyle = V.goldGrad(ctx, 0, -3 * s, 0, 3 * s);
      ctx.lineWidth = 0.9 * s;
      for (let x = 4 * s; x < end - 4 * s; x += 7 * s) {
        ctx.beginPath();
        ctx.moveTo(x, -1.8 * s);
        ctx.lineTo(x + 3.5 * s, 1.8 * s);
        ctx.stroke();
      }
      // claw prongs holding the orb
      const ox = L * 0.9;
      const orR = (wand ? 4.4 : w.shape === 'orbstaff' ? 7 : 5.8) * s;
      ctx.strokeStyle = V.goldGrad(ctx, ox - orR, -orR, ox + orR, orR);
      ctx.lineWidth = 1.5 * s;
      for (const d of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(end - 1 * s, 0);
        ctx.quadraticCurveTo(ox - orR, d * orR * 1.6, ox + orR * 0.4, d * orR * 0.9);
        ctx.stroke();
      }
      ctx.save();
      ctx.shadowColor = c;
      ctx.shadowBlur = 14 * s;
      V.gem(ctx, ox, 0, orR, c);
      ctx.restore();
      break;
    }
    case 'bomb': {
      const cx = L * 0.55, r = L * 0.32;
      const g = ctx.createRadialGradient(cx - r * 0.3, -r * 0.3, r * 0.1, cx, 0, r);
      g.addColorStop(0, '#6a6478');
      g.addColorStop(1, '#141018');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = V.goldGrad(ctx, cx - r, -r, cx + r, r);
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.ellipse(cx, 0, r, r * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = V.goldGrad(ctx, cx - 3 * s, -r - 4 * s, cx + 3 * s, -r);
      ctx.fillRect(cx - 3 * s, -r - 3 * s, 6 * s, 4 * s);
      ctx.strokeStyle = '#c9a35a';
      ctx.lineWidth = 1.2 * s;
      ctx.beginPath();
      ctx.moveTo(cx, -r - 3 * s);
      ctx.quadraticCurveTo(cx + 5 * s, -r - 9 * s, cx + 8 * s, -r - 7 * s);
      ctx.stroke();
      V.glow(ctx, cx + 8 * s, -r - 7 * s, 6 * s, c, 0.9);
      V.gem(ctx, cx, 0, 2.4 * s, c);
      break;
    }
    case 'boomerang': {
      ctx.translate(L * 0.3, 0);
      ctx.fillStyle = V.metalGrad(ctx, 0, -L * 0.45, 0, L * 0.45, m);
      ctx.beginPath();
      ctx.moveTo(-2 * s, -L * 0.45);
      ctx.quadraticCurveTo(L * 0.35, -L * 0.1, L * 0.42, 0);
      ctx.quadraticCurveTo(L * 0.35, L * 0.1, -2 * s, L * 0.45);
      ctx.quadraticCurveTo(L * 0.18, L * 0.08, L * 0.22, 0);
      ctx.quadraticCurveTo(L * 0.18, -L * 0.08, -2 * s, -L * 0.45);
      ctx.fill();
      ctx.strokeStyle = V.goldGrad(ctx, 0, -L * 0.4, 0, L * 0.4);
      ctx.lineWidth = 1 * s;
      ctx.stroke();
      V.gem(ctx, L * 0.34, 0, 2.2 * s, c);
      break;
    }
    case 'chakram': {
      const cx = L * 0.55, r = L * 0.4;
      ctx.fillStyle = V.goldGrad(ctx, cx - r, -r, cx + r, r);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a - 0.25) * r, Math.sin(a - 0.25) * r);
        ctx.lineTo(cx + Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25);
        ctx.lineTo(cx + Math.cos(a + 0.2) * r, Math.sin(a + 0.2) * r);
        ctx.fill();
      }
      ctx.lineWidth = 4 * s;
      ctx.strokeStyle = V.goldGrad(ctx, cx - r, -r, cx + r, r);
      ctx.beginPath();
      ctx.arc(cx, 0, r * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1 * s;
      ctx.strokeStyle = '#fff6c4';
      ctx.beginPath();
      ctx.arc(cx, 0, r * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) V.gem(ctx, cx + Math.cos(i * Math.PI / 2) * r * 0.85, Math.sin(i * Math.PI / 2) * r * 0.85, 1.8 * s, c);
      break;
    }
    default: {
      ctx.fillStyle = m;
      ctx.fillRect(0, -3, L, 6);
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- sprite cache + shine
// Weapons are painted once at 3x resolution, then drawn as images (crisp + fast).
const SPR_K = 3;
const sprCache = new Map();
function spriteFor(w) {
  const key = w.id || [w.shape, w.color, w.metal, w.len].join('|');
  let sp = sprCache.get(key);
  if (sp) return sp;
  const Lb = (w.len || 40) * SPR_K;
  const pad = 16 * SPR_K;
  const c = document.createElement('canvas');
  c.width = Math.ceil(Lb * 1.15 + pad * 2);
  c.height = Math.ceil(Lb * 1.4 + pad * 2);
  const x = c.getContext('2d');
  x.translate(pad, c.height / 2);
  paintWeapon(x, w, Lb);
  sp = { c, ox: pad, oy: c.height / 2, Lb };
  sprCache.set(key, sp);
  return sp;
}

const shC = document.createElement('canvas');
const shX = shC.getContext('2d');
function shine(ctx, sp, k, w) {
  const t = performance.now() / 1000;
  const period = w.tier >= 3 ? 2.0 : w.tier === 2 ? 2.8 : 3.6;
  const seed = (w.id ? w.id.length * 0.37 : 0);
  const ph = ((t + seed) % period) / period;
  if (ph > 0.4) return;
  const u = ph / 0.4;
  if (shC.width < sp.c.width) shC.width = sp.c.width;
  if (shC.height < sp.c.height) shC.height = sp.c.height;
  shX.globalCompositeOperation = 'source-over';
  shX.clearRect(0, 0, shC.width, shC.height);
  shX.drawImage(sp.c, 0, 0);
  shX.globalCompositeOperation = 'source-in';
  const bx = sp.ox + (-0.2 + u * 1.4) * sp.Lb;
  const g = shX.createLinearGradient(bx - 30, sp.oy - 60, bx + 30, sp.oy + 60);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.5, w.tier >= 3 ? 'rgba(255,245,200,0.95)' : 'rgba(255,255,255,0.8)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  shX.fillStyle = g;
  shX.fillRect(0, 0, sp.c.width, sp.c.height);
  ctx.save();
  ctx.shadowBlur = 0;
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(shC, 0, 0, sp.c.width, sp.c.height, -sp.ox * k, -sp.oy * k, sp.c.width * k, sp.c.height * k);
  ctx.restore();
}

// Draw a weapon pointing along +x. Grip at origin, tip at x = len.
V.drawWeapon = (ctx, w, len, opts) => {
  const sp = spriteFor(w);
  const k = len / sp.Lb;
  ctx.drawImage(sp.c, -sp.ox * k, -sp.oy * k, sp.c.width * k, sp.c.height * k);
  if ((w.tier || 0) >= 1 && !(opts && opts.noShine)) shine(ctx, sp, k, w);
};

// Four-point twinkle star
V.twinkle = (ctx, x, y, r, color) => {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  V.glow(ctx, x, y, r * 2.5, color, 0.4);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.6);
  ctx.quadraticCurveTo(x, y, x + r * 1.6, y);
  ctx.quadraticCurveTo(x, y, x, y + r * 1.6);
  ctx.quadraticCurveTo(x, y, x - r * 1.6, y);
  ctx.quadraticCurveTo(x, y, x, y - r * 1.6);
  ctx.fill();
  ctx.restore();
};
