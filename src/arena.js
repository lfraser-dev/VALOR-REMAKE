// Arena: a 3x3 grid of floating stone platforms over the void.
V.PS = 340;           // platform size
V.GAP = 10;           // seam between platforms
V.STEP = V.PS + V.GAP;
V.ARENA = V.PS * 3 + V.GAP * 2;
V.FACE = 64;          // cliff face height
V.UNDER = 90;         // rocky underside below the face

function seeded(seed) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

// Pre-render the top surface of a platform
V.makePlatformTex = (index, kind) => {
  const PS = V.PS;
  const c = document.createElement('canvas');
  c.width = PS;
  c.height = PS;
  const x = c.getContext('2d');
  const rnd = seeded(index * 17 + (kind === 'shrine' ? 999 : 1));
  const marble = kind === 'shrine';

  x.fillStyle = marble ? '#8a8298' : '#26212f';
  x.fillRect(0, 0, PS, PS);

  // flagstones
  const N = 5, T = PS / N;
  for (let ty = 0; ty < N; ty++) {
    for (let tx = 0; tx < N; tx++) {
      const px = tx * T + 2, py = ty * T + 2, s = T - 4;
      const base = marble ? 190 + rnd() * 30 : 52 + rnd() * 16;
      const tint = marble ? [base, base - 6, base + 10] : [base, base - 5, base + 10];
      const g = x.createLinearGradient(px, py, px + s, py + s);
      g.addColorStop(0, `rgb(${tint[0] + 14},${tint[1] + 14},${tint[2] + 14})`);
      g.addColorStop(1, `rgb(${tint[0] - 10},${tint[1] - 10},${tint[2] - 6})`);
      x.fillStyle = g;
      V.roundRect(x, px, py, s, s, 4);
      x.fill();
      // bevel
      x.strokeStyle = marble ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.08)';
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(px + 3, py + s - 3);
      x.lineTo(px + 3, py + 3);
      x.lineTo(px + s - 3, py + 3);
      x.stroke();
      x.strokeStyle = 'rgba(0,0,0,0.35)';
      x.beginPath();
      x.moveTo(px + s - 2, py + 3);
      x.lineTo(px + s - 2, py + s - 2);
      x.lineTo(px + 3, py + s - 2);
      x.stroke();
      // speckle
      for (let i = 0; i < 26; i++) {
        x.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
        x.fillRect(px + rnd() * s, py + rnd() * s, 2, 2);
      }
      // marble veins
      if (marble && rnd() > 0.4) {
        x.strokeStyle = 'rgba(200,160,60,0.5)';
        x.lineWidth = 1;
        x.beginPath();
        let vx = px + rnd() * s, vy = py;
        x.moveTo(vx, vy);
        for (let k = 0; k < 4; k++) {
          vx += (rnd() - 0.5) * 30;
          vy += s / 4;
          x.lineTo(V.clamp(vx, px, px + s), vy);
        }
        x.stroke();
      }
      // cracks
      if (!marble && rnd() > 0.65) {
        x.strokeStyle = 'rgba(0,0,0,0.45)';
        x.lineWidth = 1.2;
        x.beginPath();
        let cx = px + rnd() * s, cy = py + rnd() * s;
        x.moveTo(cx, cy);
        for (let k = 0; k < 3; k++) {
          cx += (rnd() - 0.5) * 34;
          cy += (rnd() - 0.5) * 34;
          x.lineTo(cx, cy);
        }
        x.stroke();
      }
    }
  }

  // moss near edges
  if (!marble) {
    for (let i = 0; i < 9; i++) {
      const edge = Math.floor(rnd() * 4);
      const t = rnd() * PS;
      const mx = edge === 0 ? t : edge === 1 ? PS - 8 : edge === 2 ? t : 8;
      const my = edge === 0 ? 8 : edge === 1 ? t : edge === 2 ? PS - 8 : t;
      const r = 14 + rnd() * 26;
      const g = x.createRadialGradient(mx, my, 1, mx, my, r);
      g.addColorStop(0, 'rgba(70,110,60,0.45)');
      g.addColorStop(1, 'rgba(70,110,60,0)');
      x.fillStyle = g;
      x.fillRect(mx - r, my - r, r * 2, r * 2);
    }
  }

  // inner edge shadow
  const shadowW = 26;
  const edges = [
    [0, 0, PS, shadowW, 0, 0, 0, shadowW],
    [0, PS - shadowW, PS, shadowW, 0, PS, 0, PS - shadowW],
    [0, 0, shadowW, PS, 0, 0, shadowW, 0],
    [PS - shadowW, 0, shadowW, PS, PS, 0, PS - shadowW, 0],
  ];
  for (const [rx, ry, rw, rh, gx0, gy0, gx1, gy1] of edges) {
    const g = x.createLinearGradient(gx0, gy0, gx1, gy1);
    g.addColorStop(0, 'rgba(0,0,0,0.45)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(rx, ry, rw, rh);
  }

  // gold inlay border
  x.strokeStyle = V.goldGrad(x, 0, 0, PS, PS);
  x.globalAlpha = marble ? 0.95 : 0.55;
  x.lineWidth = 2.5;
  x.strokeRect(10, 10, PS - 20, PS - 20);
  x.lineWidth = 1;
  x.strokeRect(16, 16, PS - 32, PS - 32);
  x.globalAlpha = 1;
  for (const [cx, cy] of [[10, 10], [PS - 10, 10], [10, PS - 10], [PS - 10, PS - 10]]) {
    x.save();
    x.translate(cx, cy);
    x.rotate(Math.PI / 4);
    x.fillStyle = V.goldGrad(x, -7, -7, 7, 7);
    x.fillRect(-7, -7, 14, 14);
    x.fillStyle = '#1a1424';
    x.fillRect(-3, -3, 6, 6);
    x.restore();
  }

  // rune sigil in the centre
  const big = index === 4 || marble;
  x.save();
  x.translate(PS / 2, PS / 2);
  x.globalAlpha = marble ? 0.9 : big ? 0.5 : 0.28;
  x.strokeStyle = V.goldGrad(x, -80, -80, 80, 80);
  x.lineWidth = 2;
  const R = big ? 92 : 62;
  x.beginPath();
  x.arc(0, 0, R, 0, Math.PI * 2);
  x.stroke();
  x.lineWidth = 1;
  x.beginPath();
  x.arc(0, 0, R - 12, 0, Math.PI * 2);
  x.stroke();
  for (let i = 0; i < 12; i++) {
    x.save();
    x.rotate((i / 12) * Math.PI * 2);
    x.beginPath();
    x.moveTo(0, -R + 2);
    x.lineTo(0, -R + 10);
    if (i % 3 === 0) {
      x.moveTo(-3, -R + 4);
      x.lineTo(3, -R + 8);
    }
    x.stroke();
    x.restore();
  }
  if (big) {
    x.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * (R - 12), py = Math.sin(a) * (R - 12);
      if (i === 0) x.moveTo(px, py);
      else x.lineTo(px, py);
    }
    x.closePath();
    x.stroke();
    x.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2 + Math.PI / 6;
      const px = Math.cos(a) * (R - 12), py = Math.sin(a) * (R - 12);
      if (i === 0) x.moveTo(px, py);
      else x.lineTo(px, py);
    }
    x.closePath();
    x.stroke();
  }
  x.restore();
  return c;
};

// Cliff face + rocky underside, shown where there's a drop
V.makeFaceTex = (seed) => {
  const PS = V.PS, H = V.FACE + V.UNDER;
  const c = document.createElement('canvas');
  c.width = PS;
  c.height = H;
  const x = c.getContext('2d');
  const rnd = seeded(seed + 7);
  // underside rock (tapers)
  const ug = x.createLinearGradient(0, V.FACE, 0, H);
  ug.addColorStop(0, '#1d1826');
  ug.addColorStop(1, 'rgba(10,8,16,0)');
  x.fillStyle = ug;
  x.beginPath();
  x.moveTo(0, V.FACE - 2);
  let px = 0;
  while (px < PS) {
    const nx = Math.min(PS, px + 20 + rnd() * 30);
    const depth = V.FACE + 20 + Math.sin((px / PS) * Math.PI) * V.UNDER * (0.6 + rnd() * 0.4);
    x.lineTo((px + nx) / 2, depth);
    x.lineTo(nx, V.FACE + 10 + rnd() * 20);
    px = nx;
  }
  x.lineTo(PS, V.FACE - 2);
  x.closePath();
  x.fill();
  // face bricks
  const fg = x.createLinearGradient(0, 0, 0, V.FACE);
  fg.addColorStop(0, '#3a3248');
  fg.addColorStop(1, '#17121f');
  x.fillStyle = fg;
  x.fillRect(0, 0, PS, V.FACE);
  x.strokeStyle = 'rgba(0,0,0,0.45)';
  x.lineWidth = 2;
  const rows = 3, rh = V.FACE / rows;
  for (let r = 0; r < rows; r++) {
    x.beginPath();
    x.moveTo(0, r * rh);
    x.lineTo(PS, r * rh);
    x.stroke();
    const off = r % 2 ? 0 : 28;
    for (let bx = off; bx < PS; bx += 56) {
      x.beginPath();
      x.moveTo(bx, r * rh);
      x.lineTo(bx, (r + 1) * rh);
      x.stroke();
    }
  }
  x.strokeStyle = 'rgba(255,255,255,0.06)';
  x.lineWidth = 1;
  for (let r = 0; r < rows; r++) {
    x.beginPath();
    x.moveTo(0, r * rh + 2);
    x.lineTo(PS, r * rh + 2);
    x.stroke();
  }
  // gold trim at top
  x.fillStyle = V.goldGrad(x, 0, 0, 0, 6);
  x.fillRect(0, 0, PS, 5);
  // hanging roots
  x.strokeStyle = 'rgba(40,60,35,0.8)';
  for (let i = 0; i < 7; i++) {
    const rx = rnd() * PS;
    const len = 30 + rnd() * 70;
    x.lineWidth = 1 + rnd() * 2;
    x.beginPath();
    x.moveTo(rx, V.FACE - 4);
    x.quadraticCurveTo(rx + (rnd() - 0.5) * 30, V.FACE + len * 0.5, rx + (rnd() - 0.5) * 20, V.FACE + len);
    x.stroke();
  }
  return c;
};

// Backdrop: void, nebulae, distant islands, drifting motes
V.makeBackdrop = () => {
  const rnd = seeded(42);
  const rocks = [];
  for (let i = 0; i < 18; i++) {
    const depth = i < 9 ? 0.18 : 0.35;
    const size = (depth < 0.2 ? 30 : 55) + rnd() * 60;
    const pts = [];
    const n = 9;
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      pts.push([(t - 0.5) * size * 2, -size * 0.15 + (rnd() - 0.5) * 6]);
    }
    for (let k = n; k >= 0; k--) {
      const t = k / n;
      const d = Math.sin(t * Math.PI) * size * (0.9 + rnd() * 0.5);
      pts.push([(t - 0.5) * size * 2 * (0.9 - Math.sin(t * Math.PI) * 0.2), d]);
    }
    rocks.push({ x: (rnd() - 0.5) * 3600, y: (rnd() - 0.5) * 2400, depth, pts, size, bob: rnd() * 10 });
  }
  const motes = [];
  for (let i = 0; i < 90; i++) motes.push({ x: rnd(), y: rnd(), s: 0.5 + rnd() * 2, sp: 0.01 + rnd() * 0.03, hue: rnd() > 0.7 ? '#ffb547' : '#9f8cff' });
  return { rocks, motes };
};

V.drawBackdrop = (ctx, W, H, cam, time, zoom, B) => {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#140b26');
  g.addColorStop(0.55, '#0b0716');
  g.addColorStop(1, '#040208');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const neb = [
    [0.2, 0.3, '#4a2280', 0.35],
    [0.85, 0.25, '#1d5a6a', 0.25],
    [0.6, 0.85, '#6a1d4a', 0.22],
  ];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [nx, ny, col, a] of neb) {
    const x = nx * W - cam.x * 0.05 * zoom + Math.sin(time * 0.1 + nx * 5) * 30;
    const y = ny * H - cam.y * 0.05 * zoom;
    V.glow(ctx, x, y, Math.max(W, H) * 0.5, col, a);
  }
  // motes
  for (const m of B.motes) {
    const y = (((m.y - time * m.sp) % 1) + 1) % 1;
    const x = (((m.x - cam.x * 0.0002 * zoom) % 1) + 1) % 1;
    ctx.fillStyle = V.rgba(m.hue, 0.35 + Math.sin(time * 2 + m.x * 20) * 0.25);
    ctx.fillRect(x * W, y * H, m.s, m.s);
  }
  ctx.restore();

  // distant islands
  for (const r of B.rocks) {
    const sx = W / 2 + (r.x - (cam.x - V.ARENA / 2) * r.depth) * zoom * (0.5 + r.depth);
    const sy = H / 2 + (r.y - (cam.y - V.ARENA / 2) * r.depth) * zoom * (0.5 + r.depth) + Math.sin(time * 0.5 + r.bob) * 6;
    const sc = zoom * (0.5 + r.depth);
    if (sx < -r.size * 3 || sx > W + r.size * 3 || sy < -r.size * 3 || sy > H + r.size * 3) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(sc, sc);
    ctx.fillStyle = r.depth < 0.2 ? '#120c1e' : '#191228';
    ctx.beginPath();
    r.pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = r.depth < 0.2 ? 'rgba(120,90,180,0.15)' : 'rgba(140,110,200,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 9; i++) {
      const [px, py] = r.pts[i];
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }
};
