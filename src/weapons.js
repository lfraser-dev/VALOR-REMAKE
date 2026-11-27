// Weapon definitions. Every weapon is held for a few seconds, then swapped.
// type:  swing | thrust | shoot | slam | lob | boomerang
// shape: how it is drawn (see V.drawWeapon)
// tier:  1 common, 2 rare, 3 epic (later in a run, higher tiers show up more)
V.WEAPONS = [
  // --- Blades ---
  { id: 'rusty', name: 'Rusty Sword', type: 'swing', shape: 'blade', color: '#b08d6a', dmg: 14, cd: 0.38, arc: 2.0, range: 72, len: 34, tier: 1 },
  { id: 'broad', name: 'Broadsword', type: 'swing', shape: 'blade', color: '#cfd6de', dmg: 22, cd: 0.45, arc: 2.2, range: 84, len: 40, tier: 1 },
  { id: 'katana', name: 'Katana', type: 'swing', shape: 'blade', color: '#e9eef5', dmg: 16, cd: 0.22, arc: 1.7, range: 80, len: 42, tier: 2 },
  { id: 'scimitar', name: 'Scimitar', type: 'swing', shape: 'blade', color: '#f0d28a', dmg: 19, cd: 0.3, arc: 2.4, range: 78, len: 38, tier: 2 },
  { id: 'great', name: 'Greatsword', type: 'swing', shape: 'blade', color: '#9fb0c4', dmg: 48, cd: 0.85, arc: 2.8, range: 112, len: 56, knock: 420, tier: 2 },
  { id: 'claymore', name: 'Claymore', type: 'swing', shape: 'blade', color: '#d9c27a', dmg: 38, cd: 0.62, arc: 2.5, range: 102, len: 52, knock: 350, tier: 3 },
  { id: 'ancestral', name: "Ancestor's Blade", type: 'swing', shape: 'blade', color: '#ffd95a', dmg: 36, cd: 0.38, arc: 2.6, range: 104, len: 50, wave: true, tier: 3 },
  { id: 'daggers', name: 'Twin Daggers', type: 'swing', shape: 'knife', color: '#c4ccd6', dmg: 9, cd: 0.11, arc: 1.3, range: 56, len: 22, knock: 60, tier: 1 },

  // --- Axes ---
  { id: 'handaxe', name: 'Hand Axe', type: 'swing', shape: 'axe', color: '#a7a9ad', dmg: 20, cd: 0.42, arc: 1.8, range: 70, len: 32, knock: 260, tier: 1 },
  { id: 'battleaxe', name: 'Battle Axe', type: 'swing', shape: 'axe', color: '#c9ccd1', dmg: 34, cd: 0.62, arc: 2.4, range: 94, len: 46, knock: 330, tier: 2 },
  { id: 'exec', name: "Executioner's Axe", type: 'swing', shape: 'axe', color: '#8b2d2d', dmg: 75, cd: 1.0, arc: 2.1, range: 108, len: 54, knock: 520, tier: 3 },

  // --- Polearms ---
  { id: 'spear', name: 'Spear', type: 'thrust', shape: 'spear', color: '#c8b58a', dmg: 20, cd: 0.32, range: 124, width: 22, len: 58, tier: 1 },
  { id: 'halberd', name: 'Halberd', type: 'thrust', shape: 'halberd', color: '#b9c2cc', dmg: 32, cd: 0.5, range: 142, width: 36, len: 64, knock: 300, tier: 2 },
  { id: 'trident', name: 'Trident', type: 'thrust', shape: 'trident', color: '#6fd3c8', dmg: 18, cd: 0.4, range: 128, width: 18, count: 3, spread: 0.24, len: 58, tier: 2 },
  { id: 'lance', name: 'Lance', type: 'thrust', shape: 'spear', color: '#e6e0d0', dmg: 46, cd: 0.7, range: 175, width: 30, len: 72, knock: 420, tier: 3 },

  // --- Blunt ---
  { id: 'club', name: 'Club', type: 'swing', shape: 'club', color: '#8a6440', dmg: 18, cd: 0.4, arc: 1.9, range: 68, len: 32, knock: 360, tier: 1 },
  { id: 'mace', name: 'Mace', type: 'swing', shape: 'mace', color: '#b8bcc4', dmg: 26, cd: 0.48, arc: 2.0, range: 76, len: 34, knock: 380, tier: 2 },
  { id: 'warhammer', name: 'Warhammer', type: 'slam', shape: 'hammer', color: '#9aa3ad', dmg: 55, cd: 0.8, radius: 88, reach: 90, delay: 0.1, len: 44, tier: 2 },
  { id: 'morningstar', name: 'Morning Star', type: 'slam', shape: 'mace', color: '#d0d4da', dmg: 38, cd: 0.6, radius: 72, reach: 115, delay: 0.08, len: 40, tier: 2 },
  { id: 'scythe', name: 'Reaper Scythe', type: 'swing', shape: 'scythe', color: '#9be7a8', dmg: 30, cd: 0.55, arc: Math.PI * 2, range: 98, len: 52, tier: 3 },

  // --- Whips ---
  { id: 'whip', name: 'Leather Whip', type: 'swing', shape: 'whip', color: '#a0703f', dmg: 16, cd: 0.35, arc: 0.9, range: 155, len: 40, knock: 120, tier: 1 },
  { id: 'chainwhip', name: 'Chain Whip', type: 'swing', shape: 'whip', color: '#c0c6cf', dmg: 25, cd: 0.45, arc: 1.4, range: 175, len: 44, knock: 160, tier: 2 },

  // --- Ranged ---
  { id: 'shortbow', name: 'Shortbow', type: 'shoot', shape: 'bow', proj: 'arrow', color: '#c79a5b', dmg: 14, cd: 0.3, speed: 720, size: 4, life: 0.9, tier: 1 },
  { id: 'longbow', name: 'Longbow', type: 'shoot', shape: 'bow', proj: 'arrow', color: '#e0b878', dmg: 30, cd: 0.55, speed: 950, size: 4, pierce: 3, life: 1.1, tier: 2 },
  { id: 'crossbow', name: 'Crossbow', type: 'shoot', shape: 'crossbow', proj: 'bolt', color: '#a88b6a', dmg: 42, cd: 0.7, speed: 1100, size: 5, pierce: 1, knock: 260, tier: 2 },
  { id: 'repeater', name: 'Repeater Crossbow', type: 'shoot', shape: 'crossbow', proj: 'bolt', color: '#d4b07c', dmg: 12, cd: 0.1, speed: 900, size: 4, life: 0.8, jitter: 0.08, tier: 3 },
  { id: 'sling', name: 'Sling', type: 'shoot', shape: 'sling', proj: 'rock', color: '#9a8f86', dmg: 16, cd: 0.35, speed: 650, size: 6, knock: 230, tier: 1 },
  { id: 'knives', name: 'Throwing Knives', type: 'shoot', shape: 'knife', proj: 'knife', color: '#d7dde5', dmg: 11, cd: 0.3, speed: 800, size: 4, count: 3, spread: 0.18, tier: 1 },
  { id: 'shuriken', name: 'Shuriken', type: 'shoot', shape: 'star', proj: 'star', color: '#b4bcc8', dmg: 10, cd: 0.16, speed: 760, size: 6, pierce: 2, tier: 2 },
  { id: 'firestaff', name: 'Fire Staff', type: 'shoot', shape: 'staff', proj: 'fire', color: '#ff6a2b', dmg: 24, cd: 0.5, speed: 520, size: 8, explode: 62, tier: 2 },
  { id: 'frostwand', name: 'Frost Wand', type: 'shoot', shape: 'wand', proj: 'frost', color: '#7fd8ff', dmg: 12, cd: 0.22, speed: 620, size: 6, slow: 1.6, pierce: 1, tier: 1 },
  { id: 'storm', name: 'Storm Rod', type: 'shoot', shape: 'staff', proj: 'spark', color: '#fff27a', dmg: 9, cd: 0.07, speed: 1300, size: 3, pierce: 4, jitter: 0.25, life: 0.45, tier: 3 },
  { id: 'arcane', name: 'Arcane Orb', type: 'shoot', shape: 'wand', proj: 'orb', color: '#c58cff', dmg: 20, cd: 0.38, speed: 430, size: 9, homing: 6, life: 2, pierce: 1, tier: 2 },
  { id: 'bombs', name: 'Bomb Bag', type: 'lob', shape: 'bomb', color: '#4a4a55', dmg: 45, cd: 0.7, radius: 82, reach: 330, flight: 0.45, tier: 2 },
  { id: 'boomerang', name: 'Boomerang', type: 'boomerang', shape: 'boomerang', color: '#c98b4a', dmg: 18, cd: 0.5, speed: 620, range: 300, size: 12, tier: 1 },
  { id: 'chakram', name: 'Chakram', type: 'boomerang', shape: 'ring', color: '#f2c94c', dmg: 26, cd: 0.6, speed: 720, range: 370, size: 15, tier: 3 },
];

// Throw damage: a big burst based on how strong the weapon is per second
for (const w of V.WEAPONS) {
  const dps = (w.dmg * (w.count || 1)) / w.cd;
  w.throwDmg = Math.round(40 + dps * 1.2);
  if (!w.len) w.len = 36;
}

V.TIER_COLORS = { 1: '#d8d8d8', 2: '#5fb7ff', 3: '#ffb547' };
V.TIER_NAMES = { 1: 'Common', 2: 'Rare', 3: 'Epic' };

// Draw a weapon pointing along +x from the origin. len = overall length in px.
V.drawWeapon = (ctx, w, len) => {
  const c = w.color;
  const s = len / (w.len || 36);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (w.shape) {
    case 'blade': {
      ctx.fillStyle = '#5a3b22';
      ctx.fillRect(-2, -2.5 * s, len * 0.2, 5 * s);
      ctx.fillStyle = '#c9a35a';
      ctx.fillRect(len * 0.18, -7 * s, 4 * s, 14 * s);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(len * 0.25, -4 * s);
      ctx.lineTo(len * 0.92, -3 * s);
      ctx.lineTo(len, 0);
      ctx.lineTo(len * 0.92, 3 * s);
      ctx.lineTo(len * 0.25, 4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(len * 0.28, -1 * s);
      ctx.lineTo(len * 0.9, -1 * s);
      ctx.stroke();
      break;
    }
    case 'knife': {
      for (const off of [-5, 5]) {
        ctx.save();
        ctx.translate(0, off * s * 0.6);
        ctx.fillStyle = '#4a3020';
        ctx.fillRect(0, -2, len * 0.35, 4);
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(len * 0.35, -3);
        ctx.lineTo(len, 0);
        ctx.lineTo(len * 0.35, 3);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'axe': {
      ctx.strokeStyle = '#6b4a2b';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(len * 0.7, -2);
      ctx.quadraticCurveTo(len * 0.62, -16 * s, len * 0.85, -18 * s);
      ctx.quadraticCurveTo(len * 1.05, -6 * s, len * 0.95, 4 * s);
      ctx.lineTo(len * 0.8, 3);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'spear':
    case 'halberd':
    case 'trident': {
      ctx.strokeStyle = '#7a5a36';
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len * 0.85, 0);
      ctx.stroke();
      ctx.fillStyle = c;
      if (w.shape === 'trident') {
        ctx.strokeStyle = c;
        ctx.lineWidth = 2.5 * s;
        ctx.beginPath();
        ctx.moveTo(len * 0.8, -7 * s);
        ctx.lineTo(len * 0.8, 7 * s);
        for (const off of [-7, 0, 7]) {
          ctx.moveTo(len * 0.8, off * s);
          ctx.lineTo(len, off * s);
        }
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(len * 0.8, -5 * s);
        ctx.lineTo(len, 0);
        ctx.lineTo(len * 0.8, 5 * s);
        ctx.closePath();
        ctx.fill();
        if (w.shape === 'halberd') {
          ctx.beginPath();
          ctx.moveTo(len * 0.72, 0);
          ctx.quadraticCurveTo(len * 0.7, -15 * s, len * 0.84, -14 * s);
          ctx.lineTo(len * 0.82, 0);
          ctx.fill();
        }
      }
      break;
    }
    case 'club': {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(0, -3 * s);
      ctx.lineTo(len * 0.95, -8 * s);
      ctx.quadraticCurveTo(len * 1.05, 0, len * 0.95, 8 * s);
      ctx.lineTo(0, 3 * s);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'mace':
    case 'hammer': {
      ctx.strokeStyle = '#6b4a2b';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len * 0.8, 0);
      ctx.stroke();
      ctx.fillStyle = c;
      if (w.shape === 'hammer') {
        ctx.fillRect(len * 0.72, -12 * s, len * 0.28, 24 * s);
      } else {
        ctx.beginPath();
        ctx.arc(len * 0.85, 0, 8 * s, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(len * 0.85 + Math.cos(a) * 7 * s, Math.sin(a) * 7 * s);
          ctx.lineTo(len * 0.85 + Math.cos(a) * 12 * s, Math.sin(a) * 12 * s);
          ctx.strokeStyle = c;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
      break;
    }
    case 'scythe': {
      ctx.strokeStyle = '#4b3a2a';
      ctx.lineWidth = 3.5 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(len, -1);
      ctx.quadraticCurveTo(len * 0.85, -26 * s, len * 0.4, -24 * s);
      ctx.quadraticCurveTo(len * 0.8, -16 * s, len * 0.94, 2);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'whip': {
      ctx.fillStyle = '#4a3020';
      ctx.fillRect(0, -2.5, 10, 5);
      ctx.strokeStyle = c;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.bezierCurveTo(len * 0.4, -10 * s, len * 0.7, 10 * s, len, -2 * s);
      ctx.stroke();
      break;
    }
    case 'bow': {
      ctx.strokeStyle = c;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(len * 0.2, 0, len * 0.55, -1.2, 1.2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(len * 0.2 + Math.cos(-1.2) * len * 0.55, Math.sin(-1.2) * len * 0.55);
      ctx.lineTo(len * 0.2 + Math.cos(1.2) * len * 0.55, Math.sin(1.2) * len * 0.55);
      ctx.stroke();
      break;
    }
    case 'crossbow': {
      ctx.fillStyle = '#6b4a2b';
      ctx.fillRect(0, -3, len * 0.8, 6);
      ctx.strokeStyle = c;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(len * 0.7, -14 * s);
      ctx.quadraticCurveTo(len * 0.9, 0, len * 0.7, 14 * s);
      ctx.stroke();
      ctx.strokeStyle = '#ddd';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(len * 0.7, -14 * s);
      ctx.lineTo(len * 0.45, 0);
      ctx.lineTo(len * 0.7, 14 * s);
      ctx.stroke();
      break;
    }
    case 'sling': {
      ctx.strokeStyle = '#7a5a36';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.5, -10, len * 0.8, 0);
      ctx.stroke();
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(len * 0.85, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'star': {
      ctx.translate(len * 0.6, 0);
      V.drawStar(ctx, 4, len * 0.35, len * 0.12, c);
      break;
    }
    case 'staff':
    case 'wand': {
      ctx.strokeStyle = w.shape === 'staff' ? '#5b4130' : '#3b2f4a';
      ctx.lineWidth = w.shape === 'staff' ? 4 : 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len * 0.85, 0);
      ctx.stroke();
      ctx.fillStyle = c;
      ctx.shadowColor = c;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(len * 0.9, 0, w.shape === 'staff' ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'bomb': {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(len * 0.6, 0, len * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9a35a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(len * 0.6, -len * 0.3);
      ctx.quadraticCurveTo(len * 0.7, -len * 0.5, len * 0.8, -len * 0.45);
      ctx.stroke();
      ctx.fillStyle = '#ffd24a';
      ctx.beginPath();
      ctx.arc(len * 0.8, -len * 0.45, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'boomerang': {
      ctx.strokeStyle = c;
      ctx.lineWidth = 5 * s;
      ctx.beginPath();
      ctx.moveTo(len * 0.2, -len * 0.4);
      ctx.lineTo(len * 0.7, 0);
      ctx.lineTo(len * 0.2, len * 0.4);
      ctx.stroke();
      break;
    }
    case 'ring': {
      ctx.strokeStyle = c;
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.arc(len * 0.55, 0, len * 0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
      break;
    }
    default: {
      ctx.fillStyle = c;
      ctx.fillRect(0, -3, len, 6);
    }
  }
  ctx.restore();
};

V.drawStar = (ctx, points, outer, inner, color) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
};
