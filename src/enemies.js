// Enemy roster. They arrive on rising platforms. Stats scale with the wave.
// flying enemies ignore holes; ground enemies avoid edges but can be knocked off.
V.ENEMIES = {
  husk:     { name: 'Hollow Husk',      hp: 24,  speed: 72,  r: 14, dmg: 10, ai: 'lunger',  color: '#7d8a6a', eye: '#ffb547', wave: 1, weight: 5 },
  wisp:     { name: 'Grave Wisp',       hp: 14,  speed: 150, r: 11, dmg: 9,  ai: 'swooper', color: '#7f9cff', eye: '#ffffff', wave: 2, weight: 3, flying: true },
  hexer:    { name: 'Hexblade Cultist', hp: 28,  speed: 82,  r: 14, dmg: 11, ai: 'caster',  color: '#5a2a7a', eye: '#ff4dd8', wave: 3, weight: 2.4 },
  beetle:   { name: 'Cinder Scarab',    hp: 16,  speed: 112, r: 12, dmg: 22, ai: 'bomber',  color: '#3d6b4a', eye: '#ff6a2b', wave: 4, weight: 2 },
  sentinel: { name: 'Bastion Sentinel', hp: 60,  speed: 58,  r: 17, dmg: 15, ai: 'guard',   color: '#6b7a90', eye: '#7cf2ff', wave: 5, weight: 1.6 },
  ravager:  { name: 'Horned Ravager',   hp: 110, speed: 56,  r: 23, dmg: 22, ai: 'charger', color: '#7a2a24', eye: '#ffdd55', wave: 6, weight: 1.2, heavy: true },
};

V.BOSS = { name: 'The Hollow King', hp: 3400, speed: 66, r: 46, dmg: 24, color: '#f2c24e' };

// Draw an enemy centred at the origin. e.face = facing angle.
V.drawEnemy = (ctx, e, time) => {
  const r = e.r;
  const flash = e.flash > 0;
  const frost = e.slowT > 0;
  const face = e.face || 0;
  const fx = Math.cos(face) >= 0 ? 1 : -1;

  if (e.elite) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    V.glow(ctx, 0, 0, r * 2.4, '#ffb547', 0.35 + Math.sin(time * 5) * 0.1);
    ctx.restore();
  }

  ctx.save();
  switch (e.type) {
    case 'husk': {
      const lean = e.state === 'wind' ? -0.25 * fx : e.state === 'lunge' ? 0.3 * fx : Math.sin(time * 6 + e.phase) * 0.06;
      ctx.rotate(lean);
      const sw = Math.sin(time * 8 + e.phase) * 0.5;
      ctx.strokeStyle = flash ? '#fff' : '#3c4232';
      ctx.lineWidth = r * 0.28;
      ctx.lineCap = 'round';
      for (const d of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(d * r * 0.6, -r * 0.1);
        ctx.quadraticCurveTo(d * r * 1.15, r * 0.3 + sw * d * r * 0.3, d * r * 0.95, r * 0.85);
        ctx.stroke();
        ctx.fillStyle = flash ? '#fff' : '#d9d0b8';
        ctx.beginPath();
        ctx.moveTo(d * r * 0.85, r * 0.8);
        ctx.lineTo(d * r * 1.05, r * 1.15);
        ctx.lineTo(d * r * 1.1, r * 0.78);
        ctx.fill();
      }
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.4, 1, 0, 0, r * 1.1);
      g.addColorStop(0, flash ? '#fff' : frost ? '#bff0ff' : V.shade(e.color, 0.3));
      g.addColorStop(1, flash ? '#fff' : V.shade(e.color, -0.5));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.15, r * 0.85, r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flash ? '#fff' : '#241c22';
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -r * 0.1);
      ctx.quadraticCurveTo(-r * 0.7, -r * 1.25, 0, -r * 1.3);
      ctx.quadraticCurveTo(r * 0.7, -r * 1.25, r * 0.85, -r * 0.1);
      ctx.lineTo(r * 0.6, r * 0.25);
      ctx.lineTo(r * 0.35, 0);
      ctx.lineTo(r * 0.1, r * 0.3);
      ctx.lineTo(-r * 0.2, 0);
      ctx.lineTo(-r * 0.45, r * 0.28);
      ctx.lineTo(-r * 0.65, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#07040a';
      ctx.beginPath();
      ctx.ellipse(fx * r * 0.08, -r * 0.55, r * 0.48, r * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      eyes(ctx, fx * r * 0.08, -r * 0.55, r * 0.2, r * 0.09, e.state === 'wind' ? '#ff3b3b' : e.eye);
      break;
    }
    case 'wisp': {
      const bob = Math.sin(time * 4 + e.phase) * 3;
      ctx.translate(0, bob - 10);
      const dive = e.state === 'dive' || e.state === 'wind';
      const col = flash ? '#ffffff' : frost ? '#bff0ff' : dive ? '#ff7ad9' : e.color;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      V.glow(ctx, 0, 0, r * 2.6, col, 0.45);
      ctx.restore();
      const ta = Math.atan2(-(e.vy || 0), -(e.vx || 1));
      ctx.save();
      ctx.rotate(ta);
      const g = ctx.createLinearGradient(0, 0, r * 2.8, 0);
      g.addColorStop(0, V.rgba(col, 0.9));
      g.addColorStop(1, V.rgba(col, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.8);
      ctx.quadraticCurveTo(r * 1.6, -r * 0.6 + Math.sin(time * 12) * 3, r * 2.8, Math.sin(time * 9 + e.phase) * 4);
      ctx.quadraticCurveTo(r * 1.6, r * 0.6, 0, r * 0.8);
      ctx.fill();
      ctx.restore();
      const g2 = ctx.createRadialGradient(0, 0, 1, 0, 0, r);
      g2.addColorStop(0, '#ffffff');
      g2.addColorStop(0.45, V.shade(col, 0.4));
      g2.addColorStop(1, V.rgba(col, 0.6));
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1a1040';
      ctx.beginPath();
      ctx.ellipse(-r * 0.32, -r * 0.1, r * 0.17, r * 0.26, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.32, -r * 0.1, r * 0.17, r * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'hexer': {
      const casting = e.state === 'cast';
      const g = ctx.createLinearGradient(0, -r * 1.2, 0, r * 1.1);
      g.addColorStop(0, flash ? '#fff' : frost ? '#bff0ff' : V.shade(e.color, 0.25));
      g.addColorStop(1, flash ? '#fff' : V.shade(e.color, -0.6));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.35);
      ctx.quadraticCurveTo(r * 0.75, -r * 0.9, r * 1.0, r * 1.05);
      ctx.quadraticCurveTo(0, r * 1.25, -r * 1.0, r * 1.05);
      ctx.quadraticCurveTo(-r * 0.75, -r * 0.9, 0, -r * 1.35);
      ctx.fill();
      ctx.strokeStyle = V.goldGrad(ctx, 0, -r, 0, r);
      ctx.lineWidth = r * 0.12;
      ctx.beginPath();
      ctx.moveTo(-r * 0.95, r * 1.0);
      ctx.quadraticCurveTo(0, r * 1.2, r * 0.95, r * 1.0);
      ctx.moveTo(0, -r * 0.4);
      ctx.lineTo(0, r * 1.12);
      ctx.stroke();
      ctx.fillStyle = '#0a040e';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.6, r * 0.42, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      eyes(ctx, 0, -r * 0.6, r * 0.16, r * 0.08, e.eye);
      const ox = fx * r * 1.15, oy = -r * 0.1 + Math.sin(time * 3 + e.phase) * 3;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      V.glow(ctx, ox, oy, r * (casting ? 1.8 : 1), '#ff4dd8', casting ? 0.7 : 0.4);
      ctx.restore();
      V.gem(ctx, ox, oy, r * 0.28, '#ff4dd8');
      if (casting) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,77,216,0.8)';
        ctx.lineWidth = 1.5;
        ctx.rotate(time * 3);
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ff9aea';
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.fillRect(Math.cos(a) * r * 1.7 - 2, Math.sin(a) * r * 1.7 - 2, 4, 4);
        }
        ctx.restore();
      }
      break;
    }
    case 'beetle': {
      const fusing = e.fuse != null;
      const blink = fusing && Math.sin(time * 40) > 0;
      const pulse = fusing ? 1 + Math.sin(time * 40) * 0.08 : 1;
      ctx.rotate(face + Math.PI / 2);
      ctx.scale(pulse, pulse);
      ctx.strokeStyle = '#120c08';
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        const k = Math.sin(time * 18 + i + e.phase) * 2;
        for (const d of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(d * r * 0.5, i * r * 0.45);
          ctx.lineTo(d * r * 1.15, i * r * 0.55 + k);
          ctx.stroke();
        }
      }
      const g = ctx.createLinearGradient(-r, -r, r, r);
      if (flash || blink) {
        g.addColorStop(0, '#fff');
        g.addColorStop(1, '#ffb0a0');
      } else {
        g.addColorStop(0, '#8fe0a0');
        g.addColorStop(0.4, e.color);
        g.addColorStop(0.7, '#2a3a6a');
        g.addColorStop(1, '#0e1420');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.1, r * 0.85, r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = V.goldGrad(ctx, 0, -r, 0, r);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.7);
      ctx.lineTo(0, r * 1.05);
      ctx.stroke();
      ctx.fillStyle = '#1a120c';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.85, r * 0.45, r * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      V.glow(ctx, 0, r * 0.25, r * (fusing ? 1.4 : 0.7), '#ff6a2b', fusing ? 0.9 : 0.6);
      ctx.restore();
      break;
    }
    case 'sentinel': {
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.4, 1, 0, 0, r * 1.1);
      g.addColorStop(0, flash ? '#fff' : '#dfe6f0');
      g.addColorStop(0.5, flash ? '#fff' : frost ? '#bff0ff' : e.color);
      g.addColorStop(1, flash ? '#fff' : '#1e2430');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, r * 0.1, r * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flash ? '#fff' : V.metalGrad(ctx, -r, -r * 1.2, r, 0, '#9aa8bc');
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.2);
      ctx.quadraticCurveTo(-r * 0.6, -r * 1.2, 0, -r * 1.3);
      ctx.quadraticCurveTo(r * 0.6, -r * 1.2, r * 0.55, -r * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#07090e';
      ctx.fillRect(-r * 0.42, -r * 0.78, r * 0.84, r * 0.14);
      ctx.fillRect(-r * 0.07, -r * 0.78, r * 0.14, r * 0.5);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      V.glow(ctx, 0, -r * 0.71, r * 0.5, e.eye, 0.7);
      ctx.restore();
      ctx.fillStyle = flash ? '#fff' : '#b8323f';
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.25);
      ctx.quadraticCurveTo(-fx * r * 0.9, -r * 1.9, -fx * r * 1.3, -r * 1.0);
      ctx.quadraticCurveTo(-fx * r * 0.6, -r * 1.35, 0, -r * 1.05);
      ctx.fill();
      ctx.save();
      ctx.rotate(face);
      ctx.translate(r * 0.95, 0);
      const sg = ctx.createLinearGradient(0, -r * 1.2, 0, r * 1.2);
      sg.addColorStop(0, flash ? '#fff' : '#3d4a66');
      sg.addColorStop(1, flash ? '#fff' : '#141a28');
      ctx.fillStyle = sg;
      V.roundRect(ctx, -r * 0.22, -r * 1.15, r * 0.5, r * 2.3, r * 0.2);
      ctx.fill();
      ctx.strokeStyle = V.goldGrad(ctx, 0, -r, 0, r);
      ctx.lineWidth = 2;
      ctx.stroke();
      V.gem(ctx, r * 0.03, 0, r * 0.16, e.eye);
      if (e.blockT > 0) {
        ctx.globalCompositeOperation = 'lighter';
        V.glow(ctx, 0, 0, r * 1.4, '#7cf2ff', Math.min(1, e.blockT * 3));
      }
      ctx.restore();
      break;
    }
    case 'ravager': {
      const shake = e.state === 'wind' ? (Math.random() - 0.5) * 4 : 0;
      ctx.translate(shake, 0);
      ctx.fillStyle = flash ? '#fff' : '#2a1410';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * r * 0.3 - r * 0.12, -r * 0.6);
        ctx.lineTo(i * r * 0.3, -r * 1.05 + Math.abs(i) * r * 0.08);
        ctx.lineTo(i * r * 0.3 + r * 0.12, -r * 0.6);
        ctx.fill();
      }
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.4, 1, 0, 0, r * 1.2);
      g.addColorStop(0, flash ? '#fff' : e.state === 'wind' ? '#ff6a4a' : frost ? '#bff0ff' : V.shade(e.color, 0.35));
      g.addColorStop(1, flash ? '#fff' : V.shade(e.color, -0.6));
      ctx.fillStyle = g;
      V.roundRect(ctx, -r, -r * 0.75, r * 2, r * 1.6, r * 0.6);
      ctx.fill();
      for (const d of [-1, 1]) {
        ctx.strokeStyle = flash ? '#fff' : '#e8dcc0';
        ctx.lineWidth = r * 0.22;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(d * r * 0.55, -r * 0.55);
        ctx.quadraticCurveTo(d * r * 1.35, -r * 1.0, d * r * 1.15, -r * 0.2);
        ctx.quadraticCurveTo(d * r * 1.05, r * 0.1, d * r * 0.85, -r * 0.05);
        ctx.stroke();
      }
      ctx.fillStyle = flash ? '#fff' : '#3a1410';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.35, r * 0.45, r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8dcc0';
      ctx.fillRect(-r * 0.3, r * 0.55, r * 0.1, r * 0.2);
      ctx.fillRect(r * 0.2, r * 0.55, r * 0.1, r * 0.2);
      eyes(ctx, 0, -r * 0.15, r * 0.36, r * 0.11, e.state === 'wind' ? '#ffffff' : e.eye);
      break;
    }
    case 'boss':
      drawBoss(ctx, e, time, flash);
      break;
  }
  ctx.restore();

  if (e.elite) {
    ctx.save();
    ctx.translate(0, -r * 1.75 + Math.sin(time * 3) * 2);
    ctx.fillStyle = V.goldGrad(ctx, -8, -8, 8, 4);
    ctx.beginPath();
    ctx.moveTo(-8, 3);
    ctx.lineTo(-8, -5);
    ctx.lineTo(-4, -1);
    ctx.lineTo(0, -7);
    ctx.lineTo(4, -1);
    ctx.lineTo(8, -5);
    ctx.lineTo(8, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
};

function eyes(ctx, x, y, spread, size, color) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  V.glow(ctx, x - spread, y, size * 4, color, 0.5);
  V.glow(ctx, x + spread, y, size * 4, color, 0.5);
  ctx.restore();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x - spread, y, size, 0, Math.PI * 2);
  ctx.arc(x + spread, y, size, 0, Math.PI * 2);
  ctx.fill();
}

function drawBoss(ctx, e, time, flash) {
  const r = e.r;
  const p2 = e.hp < e.maxHp * 0.5;
  ctx.translate(0, Math.sin(time * 2) * 5 - 14);
  if (e.state === 'wind') ctx.translate((Math.random() - 0.5) * 6, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  V.glow(ctx, 0, 0, r * 2.6, p2 ? '#ff3b3b' : '#7f6cff', 0.35 + Math.sin(time * 4) * 0.08);
  ctx.restore();
  const g = ctx.createLinearGradient(0, -r, 0, r * 1.4);
  g.addColorStop(0, flash ? '#fff' : '#3a2a55');
  g.addColorStop(1, flash ? '#fff' : 'rgba(10,6,18,0.2)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, -r * 0.6);
  ctx.quadraticCurveTo(-r * 1.5, r * 0.2, -r * 1.2, r * 1.3);
  for (let i = 0; i <= 6; i++) {
    const x = -r * 1.2 + (i * r * 2.4) / 6;
    ctx.lineTo(x, r * (1.3 + (i % 2 ? 0.25 : 0) + Math.sin(time * 5 + i) * 0.08));
  }
  ctx.quadraticCurveTo(r * 1.5, r * 0.2, r * 0.5, -r * 0.6);
  ctx.closePath();
  ctx.fill();
  for (const d of [-1, 1]) {
    ctx.fillStyle = flash ? '#fff' : V.goldGrad(ctx, d * r, -r * 0.8, d * r * 0.3, -r * 0.2);
    ctx.beginPath();
    ctx.ellipse(d * r * 0.62, -r * 0.45, r * 0.42, r * 0.26, d * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const d of [-1, 1]) {
    const hy = r * 0.35 + Math.sin(time * 3 + d) * 5;
    ctx.fillStyle = flash ? '#fff' : '#cfc6e0';
    ctx.beginPath();
    ctx.arc(d * r * 1.25, hy, r * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    V.glow(ctx, d * r * 1.25, hy, r * 0.5, p2 ? '#ff3b3b' : '#7cf2ff', 0.6);
    ctx.restore();
  }
  ctx.fillStyle = flash ? '#fff' : '#120a1c';
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.55, r * 0.55, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash ? '#fff' : '#d8d0e8';
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.5, r * 0.32, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  eyes(ctx, 0, -r * 0.55, r * 0.13, r * 0.08, p2 ? '#ff3b3b' : '#7cf2ff');
  ctx.fillStyle = '#120a1c';
  ctx.fillRect(-r * 0.15, -r * 0.32, r * 0.3, r * 0.06);
  ctx.fillStyle = flash ? '#fff' : V.goldGrad(ctx, 0, -r * 1.5, 0, -r * 0.85);
  ctx.beginPath();
  ctx.moveTo(-r * 0.6, -r * 0.88);
  const pts = 7;
  for (let i = 0; i <= pts; i++) {
    const x = -r * 0.6 + (i * r * 1.2) / pts;
    ctx.lineTo(x, i % 2 === 0 ? -r * 1.55 : -r * 1.1);
  }
  ctx.lineTo(r * 0.6, -r * 0.88);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i <= pts; i += 2) {
    const x = -r * 0.6 + (i * r * 1.2) / pts;
    V.gem(ctx, x, -r * 1.55, r * 0.07, i === 4 ? '#ff3b3b' : '#7cf2ff');
  }
}
