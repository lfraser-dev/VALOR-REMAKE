// Enemy archetypes. hp/dmg scale up over the run in main.js.
V.ENEMIES = {
  slime:    { name: 'Slime',    hp: 18,  speed: 75,  r: 12, dmg: 10, ai: 'chase',   color: '#5fd068', unlock: 0,   weight: 5 },
  bat:      { name: 'Bat',      hp: 10,  speed: 155, r: 9,  dmg: 8,  ai: 'weave',   color: '#9a6bd6', unlock: 18,  weight: 4 },
  skeleton: { name: 'Skeleton', hp: 26,  speed: 85,  r: 12, dmg: 10, ai: 'ranged',  color: '#e8e2cf', unlock: 50,  weight: 2.5, pref: 260 },
  bomber:   { name: 'Bomber',   hp: 14,  speed: 125, r: 11, dmg: 22, ai: 'bomber',  color: '#ff8a3d', unlock: 90,  weight: 2 },
  brute:    { name: 'Brute',    hp: 110, speed: 52,  r: 21, dmg: 20, ai: 'charger', color: '#b0533c', unlock: 125, weight: 1.4, heavy: true },
  knight:   { name: 'Knight',   hp: 65,  speed: 95,  r: 15, dmg: 15, ai: 'chase',   color: '#7d8fa8', unlock: 170, weight: 2.5 },
};

V.BOSS = { name: 'The Hollow King', hp: 3200, speed: 72, r: 44, dmg: 25, color: '#c9a227' };

// Draw an enemy at the current origin (already translated to its position)
V.drawEnemy = (ctx, e, time) => {
  const r = e.r;
  const flash = e.flash > 0;

  // elite glow
  if (e.elite) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 210, 80, ' + (0.5 + Math.sin(time * 6) * 0.3) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const body = flash ? '#ffffff' : (e.slowT > 0 ? V.tintFrost(e.color) : e.color);

  switch (e.type) {
    case 'slime': {
      const sq = Math.sin(time * 8 + e.phase) * 0.12;
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.15, r * (1 + sq), r * (0.85 - sq), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.35, -r * 0.2, r * 0.25, r * 0.15, -0.5, 0, Math.PI * 2);
      ctx.fill();
      V.drawEyes(ctx, e, r * 0.3, -r * 0.05, r * 0.16, '#123');
      break;
    }
    case 'bat': {
      const flap = Math.sin(time * 22 + e.phase);
      ctx.fillStyle = flash ? '#fff' : '#5b3d8a';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(side * r * 2.2, -r * (0.6 + flap * 0.8));
        ctx.lineTo(side * r * 1.4, r * 0.3);
        ctx.lineTo(side * r * 0.8, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      V.drawEyes(ctx, e, r * 0.35, -r * 0.1, r * 0.2, '#ff4d6d');
      break;
    }
    case 'skeleton': {
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(-r * 0.35, -r * 0.1, r * 0.24, 0, Math.PI * 2);
      ctx.arc(r * 0.35, -r * 0.1, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-r * 0.3, r * 0.4, r * 0.6, r * 0.15);
      // bow
      ctx.save();
      ctx.rotate(e.aim || 0);
      ctx.strokeStyle = '#8a6a44';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r * 0.6, 0, r * 0.9, -1.1, 1.1);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'bomber': {
      const fusing = e.fuse != null;
      const pulse = fusing ? 1 + Math.sin(time * 40) * 0.12 : 1;
      ctx.fillStyle = fusing && Math.sin(time * 40) > 0 ? '#fff' : body;
      ctx.beginPath();
      ctx.arc(0, 0, r * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6b3a1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(r * 0.5, -r * 1.6, r * 0.2, -r * 1.8);
      ctx.stroke();
      ctx.fillStyle = Math.random() > 0.5 ? '#ffe066' : '#ff6b35';
      ctx.beginPath();
      ctx.arc(r * 0.2, -r * 1.8, 3, 0, Math.PI * 2);
      ctx.fill();
      V.drawEyes(ctx, e, r * 0.3, 0, r * 0.18, '#301000');
      break;
    }
    case 'brute': {
      const shake = e.state === 'wind' ? (Math.random() - 0.5) * 4 : 0;
      ctx.translate(shake, 0);
      ctx.fillStyle = flash ? '#fff' : '#e8dcc0';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.5, -r * 0.7);
        ctx.lineTo(side * r * 0.95, -r * 1.35);
        ctx.lineTo(side * r * 0.8, -r * 0.55);
        ctx.fill();
      }
      ctx.fillStyle = e.state === 'wind' ? '#ff5a3d' : body;
      V.roundRect(ctx, -r, -r * 0.85, r * 2, r * 1.75, r * 0.45);
      ctx.fill();
      V.drawEyes(ctx, e, r * 0.35, -r * 0.2, r * 0.16, '#ffdd55');
      break;
    }
    case 'knight': {
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flash ? '#fff' : '#3c4656';
      ctx.fillRect(-r * 0.6, -r * 0.2, r * 1.2, r * 0.18);
      ctx.fillStyle = flash ? '#fff' : '#b23b3b';
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(r * 0.6, -r * 1.6, r * 0.1, -r * 1.7);
      ctx.lineTo(-r * 0.1, -r);
      ctx.fill();
      // shield toward player
      ctx.save();
      ctx.rotate(e.aim || 0);
      ctx.fillStyle = flash ? '#fff' : '#a8b4c4';
      V.roundRect(ctx, r * 0.6, -r * 0.7, r * 0.4, r * 1.4, 3);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'boss': {
      const p2 = e.hp < e.maxHp * 0.5;
      ctx.save();
      if (p2) {
        ctx.fillStyle = 'rgba(255, 50, 50, ' + (0.18 + Math.sin(time * 5) * 0.08) + ')';
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      const shake = e.state === 'wind' ? (Math.random() - 0.5) * 6 : 0;
      ctx.translate(shake, 0);
      // cloak
      ctx.fillStyle = flash ? '#fff' : '#2a1d3a';
      ctx.beginPath();
      ctx.moveTo(-r * 1.1, r);
      ctx.quadraticCurveTo(-r * 1.2, -r * 0.4, 0, -r * 0.7);
      ctx.quadraticCurveTo(r * 1.2, -r * 0.4, r * 1.1, r);
      ctx.closePath();
      ctx.fill();
      // head
      ctx.fillStyle = flash ? '#fff' : '#1a1424';
      ctx.beginPath();
      ctx.arc(0, -r * 0.35, r * 0.6, 0, Math.PI * 2);
      ctx.fill();
      // crown
      ctx.fillStyle = flash ? '#fff' : e.color;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.75);
      for (let i = 0; i <= 4; i++) {
        const x = -r * 0.55 + (i * r * 1.1) / 4;
        ctx.lineTo(x, i % 2 === 0 ? -r * 1.35 : -r * 0.95);
      }
      ctx.lineTo(r * 0.55, -r * 0.75);
      ctx.closePath();
      ctx.fill();
      // eyes
      ctx.fillStyle = p2 ? '#ff3b3b' : '#7cf2ff';
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(-r * 0.22, -r * 0.35, r * 0.1, 0, Math.PI * 2);
      ctx.arc(r * 0.22, -r * 0.35, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    default: {
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
};

V.drawEyes = (ctx, e, spread, y, size, color) => {
  const look = e.aim || 0;
  const lx = Math.cos(look) * size * 0.4;
  const ly = Math.sin(look) * size * 0.4;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-spread, y, size, 0, Math.PI * 2);
  ctx.arc(spread, y, size, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(-spread + lx, y + ly, size * 0.55, 0, Math.PI * 2);
  ctx.arc(spread + lx, y + ly, size * 0.55, 0, Math.PI * 2);
  ctx.fill();
};

V.tintFrost = () => '#a9e6ff';

V.roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};
