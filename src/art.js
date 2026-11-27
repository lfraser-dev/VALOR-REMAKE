// Drawing helpers: metals, gold, gems, glows, frames.
V.FONT = 'Cinzel, Georgia, "Times New Roman", serif';

V.hexToRgb = (hex) => {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
V.rgba = (hex, a) => {
  const [r, g, b] = V.hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};
// amt -1..1 : darken / lighten
V.shade = (hex, amt) => {
  const [r, g, b] = V.hexToRgb(hex);
  const f = (c) => Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
};

V.metalGrad = (ctx, x0, y0, x1, y1, base) => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, V.shade(base, 0.75));
  g.addColorStop(0.3, V.shade(base, 0.25));
  g.addColorStop(0.55, base);
  g.addColorStop(0.8, V.shade(base, -0.35));
  g.addColorStop(1, V.shade(base, -0.6));
  return g;
};

V.goldGrad = (ctx, x0, y0, x1, y1) => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#fff6c4');
  g.addColorStop(0.35, '#f2c24e');
  g.addColorStop(0.7, '#b07a1c');
  g.addColorStop(1, '#6a4210');
  return g;
};

V.gem = (ctx, x, y, r, color) => {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.3, V.shade(color, 0.3));
  g.addColorStop(0.75, color);
  g.addColorStop(1, V.shade(color, -0.55));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,35,5,0.8)';
  ctx.lineWidth = Math.max(0.6, r * 0.25);
  ctx.stroke();
};

V.glow = (ctx, x, y, r, color, a = 0.5) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, V.rgba(color, a));
  g.addColorStop(1, V.rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};

V.roundRect = (ctx, x, y, w, h, r) => {
  r = Math.min(r, w / 2, h / 2);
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

// Ornate HUD frame: dark panel, gold border, corner studs
V.frame = (ctx, x, y, w, h, opts = {}) => {
  ctx.save();
  V.roundRect(ctx, x, y, w, h, opts.r || 10);
  const bg = ctx.createLinearGradient(x, y, x, y + h);
  bg.addColorStop(0, 'rgba(28,20,40,0.92)');
  bg.addColorStop(1, 'rgba(10,7,16,0.92)');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = V.goldGrad(ctx, x, y, x, y + h);
  ctx.stroke();
  V.roundRect(ctx, x + 4, y + 4, w - 8, h - 8, (opts.r || 10) - 3);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(242,194,78,0.25)';
  ctx.stroke();
  if (!opts.noStuds) {
    for (const [sx, sy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = V.goldGrad(ctx, -4, -4, 4, 4);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }
  }
  ctx.restore();
};

// Gold text with dark outline and optional glow
V.goldText = (ctx, text, x, y, size, opts = {}) => {
  ctx.save();
  ctx.font = `${opts.weight || 700} ${size}px ${V.FONT}`;
  ctx.textAlign = opts.align || 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (opts.glow) {
    ctx.shadowColor = opts.glow;
    ctx.shadowBlur = size * 0.6;
  }
  ctx.lineWidth = Math.max(3, size * 0.14);
  ctx.strokeStyle = 'rgba(15,8,2,0.9)';
  ctx.strokeText(text, x, y);
  ctx.shadowBlur = 0;
  ctx.fillStyle = opts.color || V.goldGrad(ctx, 0, y - size / 2, 0, y + size / 2);
  ctx.fillText(text, x, y);
  ctx.restore();
};

// Decorative divider: ——◆——
V.divider = (ctx, x, y, w) => {
  ctx.save();
  ctx.strokeStyle = V.goldGrad(ctx, x - w / 2, y, x + w / 2, y);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.lineTo(x - 10, y);
  ctx.moveTo(x + 10, y);
  ctx.lineTo(x + w / 2, y);
  ctx.stroke();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#f2c24e';
  ctx.fillRect(-4, -4, 8, 8);
  ctx.restore();
};

V.drawStar = (ctx, points, outer, inner) => {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
};

// Relic medallion (gold ring, dark centre, icon)
V.medallion = (ctx, x, y, r, icon, glowColor) => {
  ctx.save();
  if (glowColor) V.glow(ctx, x, y, r * 2.2, glowColor, 0.35);
  ctx.fillStyle = V.goldGrad(ctx, x - r, y - r, x + r, y + r);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(x, y - r * 0.3, 1, x, y, r * 0.82);
  g.addColorStop(0, '#3a2a55');
  g.addColorStop(1, '#120b1c');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = `${Math.round(r * 1.0)}px system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(icon, x, y + r * 0.06);
  ctx.restore();
};
