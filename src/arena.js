// Arena: a 3x3 archipelago of floating sky islands joined by rope bridges.
V.PS = 340;            // island size (collision square)
V.GAP = 46;            // open sky between islands
V.STEP = V.PS + V.GAP;
V.ARENA = V.PS * 3 + V.GAP * 2;
V.BW = 84;             // bridge width
V.UNDER = 270;         // rocky underside height
V.CORNER = 22;         // visual corner rounding

V.seeded = (seed) => {
  let s = (seed * 9301 + 49297) % 233280;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
};

// Outline of an island top (slightly wobbly rounded square, never outside the square)
function islandPath(x, rnd, PS) {
  const r = V.CORNER;
  const pts = [];
  const per = 64;
  for (let i = 0; i < per; i++) {
    const t = i / per;
    let px, py;
    const side = Math.floor(t * 4), u = (t * 4) % 1;
    if (side === 0) { px = u * PS; py = 0; }
    else if (side === 1) { px = PS; py = u * PS; }
    else if (side === 2) { px = PS - u * PS; py = PS; }
    else { px = 0; py = PS - u * PS; }
    // round corners
    const cx = V.clamp(px, r, PS - r), cy = V.clamp(py, r, PS - r);
    const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy);
    if (d > r) { px = cx + (dx / d) * r; py = cy + (dy / d) * r; }
    // inward wobble
    const nx = px - PS / 2, ny = py - PS / 2, nl = Math.hypot(nx, ny) || 1;
    const wob = rnd() * 4;
    pts.push([px - (nx / nl) * wob, py - (ny / nl) * wob]);
  }
  x.beginPath();
  pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.closePath();
  return pts;
}

function grassBlades(x, rnd, n, x0, y0, w, h) {
  const greens = ['#78b04a', '#5f9a3a', '#8cc45a', '#4d8530', '#a0d070'];
  x.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const gx = x0 + rnd() * w, gy = y0 + rnd() * h;
    x.strokeStyle = greens[Math.floor(rnd() * greens.length)];
    x.lineWidth = 1 + rnd() * 1.2;
    x.beginPath();
    x.moveTo(gx, gy);
    x.lineTo(gx + (rnd() - 0.5) * 4, gy - 3 - rnd() * 5);
    x.stroke();
  }
}

function rock(x, cx, cy, r, rnd) {
  x.fillStyle = 'rgba(0,0,0,0.25)';
  x.beginPath();
  x.ellipse(cx + 3, cy + r * 0.5, r * 1.05, r * 0.5, 0, 0, Math.PI * 2);
  x.fill();
  const g = x.createRadialGradient(cx - r * 0.4, cy - r * 0.5, 1, cx, cy, r * 1.1);
  g.addColorStop(0, '#d8d2c8');
  g.addColorStop(0.5, '#9a9488');
  g.addColorStop(1, '#5a554e');
  x.fillStyle = g;
  x.beginPath();
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (0.8 + rnd() * 0.3);
    const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * 0.8;
    i ? x.lineTo(px, py) : x.moveTo(px, py);
  }
  x.closePath();
  x.fill();
  // moss cap
  x.fillStyle = 'rgba(110,160,70,0.6)';
  x.beginPath();
  x.ellipse(cx - r * 0.2, cy - r * 0.45, r * 0.55, r * 0.25, -0.3, 0, Math.PI * 2);
  x.fill();
}

function bush(x, cx, cy, r, rnd) {
  x.fillStyle = 'rgba(0,0,0,0.25)';
  x.beginPath();
  x.ellipse(cx + 4, cy + r * 0.6, r * 1.2, r * 0.5, 0, 0, Math.PI * 2);
  x.fill();
  for (let i = 0; i < 6; i++) {
    const a = rnd() * Math.PI * 2, d = rnd() * r * 0.6;
    const bx = cx + Math.cos(a) * d, by = cy + Math.sin(a) * d * 0.7;
    const br = r * (0.5 + rnd() * 0.35);
    const g = x.createRadialGradient(bx - br * 0.4, by - br * 0.5, 1, bx, by, br);
    g.addColorStop(0, '#9fd46a');
    g.addColorStop(0.6, '#4f8a34');
    g.addColorStop(1, '#2d5a20');
    x.fillStyle = g;
    x.beginPath();
    x.arc(bx, by, br, 0, Math.PI * 2);
    x.fill();
  }
  // berries / flowers
  for (let i = 0; i < 4; i++) {
    x.fillStyle = rnd() > 0.5 ? '#ff6b8a' : '#ffe066';
    x.beginPath();
    x.arc(cx + (rnd() - 0.5) * r * 1.4, cy + (rnd() - 0.5) * r, 1.8, 0, Math.PI * 2);
    x.fill();
  }
}

function tree(x, cx, cy, r, rnd) {
  x.fillStyle = 'rgba(10,30,10,0.35)';
  x.beginPath();
  x.ellipse(cx + 14, cy + 14, r * 1.1, r * 0.8, 0, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = '#5a3a22';
  x.fillRect(cx - 4, cy - 2, 8, 16);
  const blobs = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rnd() * 0.4;
    blobs.push([cx + Math.cos(a) * r * 0.55, cy - 6 + Math.sin(a) * r * 0.5, r * (0.45 + rnd() * 0.2)]);
  }
  blobs.push([cx, cy - 8, r * 0.6]);
  for (const [bx, by, br] of blobs) {
    const g = x.createRadialGradient(bx - br * 0.4, by - br * 0.5, 1, bx, by, br);
    g.addColorStop(0, '#a6dc6e');
    g.addColorStop(0.55, '#4f9036');
    g.addColorStop(1, '#25501a');
    x.fillStyle = g;
    x.beginPath();
    x.arc(bx, by, br, 0, Math.PI * 2);
    x.fill();
  }
  for (let i = 0; i < 6; i++) {
    x.fillStyle = 'rgba(255,240,200,0.6)';
    x.beginPath();
    x.arc(cx + (rnd() - 0.5) * r, cy - 6 + (rnd() - 0.5) * r * 0.8, 1.5, 0, Math.PI * 2);
    x.fill();
  }
}

function flagstone(x, px, py, w, h, rnd, marble) {
  const v = marble ? 215 + rnd() * 25 : 150 + rnd() * 40;
  const g = x.createLinearGradient(px, py, px + w, py + h);
  g.addColorStop(0, `rgb(${v + 15},${v + 10},${v})`);
  g.addColorStop(1, `rgb(${v - 25},${v - 28},${v - 30})`);
  x.fillStyle = g;
  V.roundRect(x, px, py, w, h, 3);
  x.fill();
  x.strokeStyle = 'rgba(40,30,20,0.35)';
  x.lineWidth = 1;
  x.stroke();
}

// Top of an island. nbr = {n,s,e,w} booleans for paths toward neighbours.
V.makeIslandTex = (index, kind, nbr) => {
  const PS = V.PS;
  const c = document.createElement('canvas');
  c.width = PS;
  c.height = PS;
  const x = c.getContext('2d');
  const rnd = V.seeded(index * 17 + (kind === 'shrine' ? 999 : 3));
  const marble = kind === 'shrine';
  const centre = index === 4;

  islandPath(x, rnd, PS);
  x.save();
  x.clip();
  // grass base
  const gg = x.createRadialGradient(PS * 0.35, PS * 0.3, 20, PS / 2, PS / 2, PS * 0.75);
  gg.addColorStop(0, '#7fb04e');
  gg.addColorStop(1, '#4b7c30');
  x.fillStyle = gg;
  x.fillRect(0, 0, PS, PS);
  for (let i = 0; i < 60; i++) {
    const bx = rnd() * PS, by = rnd() * PS, br = 10 + rnd() * 30;
    const g = x.createRadialGradient(bx, by, 1, bx, by, br);
    const light = rnd() > 0.5;
    g.addColorStop(0, light ? 'rgba(170,220,110,0.25)' : 'rgba(40,80,30,0.25)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(bx - br, by - br, br * 2, br * 2);
  }
  grassBlades(x, rnd, 1400, 0, 0, PS, PS);

  // stone paths toward neighbours (where bridges attach)
  const R = marble ? 140 : centre ? 122 : 100;
  const pw = V.BW - 14;
  const dirs = [['n', 0, -1], ['s', 0, 1], ['w', -1, 0], ['e', 1, 0]];
  for (const [k, dx, dy] of dirs) {
    if (!nbr[k]) continue;
    const steps = 6;
    for (let i = 0; i < steps; i++) {
      const t0 = R - 20 + ((PS / 2 - R + 24) * i) / steps;
      const len = (PS / 2 - R + 24) / steps - 3;
      for (let j = 0; j < 2; j++) {
        const off = (j - 0.5) * (pw / 2) - (j === 0 ? pw / 4 - 2 : -2) + (i % 2 ? 6 : -6);
        const w2 = pw / 2 - 3;
        let px, py, w, h;
        if (dx) {
          px = PS / 2 + dx * t0 - (dx < 0 ? len : 0);
          py = PS / 2 - pw / 2 + j * (pw / 2) + 1.5;
          w = len; h = w2;
        } else {
          py = PS / 2 + dy * t0 - (dy < 0 ? len : 0);
          px = PS / 2 - pw / 2 + j * (pw / 2) + 1.5;
          w = w2; h = len;
        }
        void off;
        flagstone(x, px, py, w, h, rnd, marble);
      }
    }
  }

  // plaza
  x.fillStyle = 'rgba(30,25,15,0.3)';
  x.beginPath();
  x.arc(PS / 2, PS / 2 + 4, R + 6, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = marble ? '#d8d0c4' : '#8a8070';
  x.beginPath();
  x.arc(PS / 2, PS / 2, R + 2, 0, Math.PI * 2);
  x.fill();
  const rings = Math.round(R / 34);
  for (let k = 0; k < rings; k++) {
    const r0 = (R * k) / rings, r1 = (R * (k + 1)) / rings - 2;
    const segs = k === 0 ? 1 : Math.round((Math.PI * 2 * r1) / 46);
    for (let sgi = 0; sgi < segs; sgi++) {
      const a0 = (sgi / segs) * Math.PI * 2 + k * 0.3 + 0.02, a1 = ((sgi + 1) / segs) * Math.PI * 2 + k * 0.3 - 0.02;
      const v = marble ? 220 + rnd() * 25 : 160 + rnd() * 40;
      x.fillStyle = `rgb(${v},${v - 6},${v - 14})`;
      x.beginPath();
      if (k === 0) x.arc(PS / 2, PS / 2, r1, 0, Math.PI * 2);
      else {
        x.arc(PS / 2, PS / 2, r1, a0, a1);
        x.arc(PS / 2, PS / 2, r0 + 1, a1, a0, true);
        x.closePath();
      }
      x.fill();
      x.strokeStyle = 'rgba(255,255,255,0.18)';
      x.lineWidth = 1;
      x.stroke();
    }
  }
  // worn grass over plaza edge
  x.save();
  for (let i = 0; i < 80; i++) {
    const a = rnd() * Math.PI * 2;
    const d = R - 6 + rnd() * 14;
    grassBlades(x, rnd, 3, PS / 2 + Math.cos(a) * d - 3, PS / 2 + Math.sin(a) * d - 3, 6, 6);
  }
  x.restore();
  // gold rune ring + sigil
  x.save();
  x.translate(PS / 2, PS / 2);
  x.strokeStyle = V.goldGrad(x, -R, -R, R, R);
  x.globalAlpha = marble ? 1 : 0.85;
  x.lineWidth = 3;
  x.beginPath();
  x.arc(0, 0, R - 10, 0, Math.PI * 2);
  x.stroke();
  x.lineWidth = 1.2;
  x.beginPath();
  x.arc(0, 0, R - 18, 0, Math.PI * 2);
  x.stroke();
  for (let i = 0; i < 16; i++) {
    x.save();
    x.rotate((i / 16) * Math.PI * 2);
    x.beginPath();
    x.moveTo(0, -(R - 18));
    x.lineTo(0, -(R - 10));
    if (i % 2 === 0) {
      x.moveTo(-3, -(R - 16));
      x.lineTo(3, -(R - 12));
    }
    x.stroke();
    x.restore();
  }
  if (centre || marble) {
    // compass star
    x.fillStyle = V.goldGrad(x, -40, -40, 40, 40);
    x.globalAlpha = marble ? 0.95 : 0.7;
    for (let i = 0; i < 8; i++) {
      x.save();
      x.rotate((i / 8) * Math.PI * 2);
      x.beginPath();
      x.moveTo(0, -(i % 2 ? 30 : 52));
      x.lineTo(6, 0);
      x.lineTo(-6, 0);
      x.closePath();
      x.fill();
      x.restore();
    }
    V.gem(x, 0, 0, 7, marble ? '#ffd95a' : '#5fb7ff');
  } else {
    x.globalAlpha = 0.6;
    x.lineWidth = 1.5;
    x.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * 24, py = Math.sin(a) * 24;
      i ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.closePath();
    x.stroke();
  }
  x.restore();

  // decorations: avoid plaza + paths
  const ok = (px, py, pad) => {
    if (Math.hypot(px - PS / 2, py - PS / 2) < R + pad + 8) return false;
    for (const [k, dx, dy] of dirs) {
      if (!nbr[k]) continue;
      if (dx && Math.abs(py - PS / 2) < pw / 2 + pad + 6) return false;
      if (dy && Math.abs(px - PS / 2) < pw / 2 + pad + 6) return false;
    }
    return px > pad + 14 && py > pad + 14 && px < PS - pad - 14 && py < PS - pad - 14;
  };
  const isCorner = (index === 0 || index === 2 || index === 6 || index === 8) && !marble;
  if (isCorner) {
    const tx = index % 3 === 0 ? 62 : PS - 62, ty = index < 3 ? 62 : PS - 62;
    tree(x, tx, ty, 38, rnd);
  }
  for (let i = 0; i < 40; i++) {
    const px = rnd() * PS, py = rnd() * PS;
    if (!ok(px, py, 14)) continue;
    if (isCorner && Math.hypot(px - (index % 3 === 0 ? 62 : PS - 62), py - (index < 3 ? 62 : PS - 62)) < 70) continue;
    const roll = rnd();
    if (roll < 0.25) rock(x, px, py, 7 + rnd() * 9, rnd);
    else if (roll < 0.5) bush(x, px, py, 10 + rnd() * 8, rnd);
    else if (roll < 0.8) {
      // flower patch
      for (let k = 0; k < 7; k++) {
        x.fillStyle = ['#ffffff', '#ffe066', '#ff9ac0', '#b9a6ff'][Math.floor(rnd() * 4)];
        x.beginPath();
        x.arc(px + (rnd() - 0.5) * 22, py + (rnd() - 0.5) * 18, 2, 0, Math.PI * 2);
        x.fill();
      }
    }
  }

  // edge shading (inner lip)
  islandPath(x, V.seeded(index * 17 + (marble ? 999 : 3)), PS);
  x.lineWidth = 14;
  x.strokeStyle = 'rgba(30,60,20,0.45)';
  x.stroke();
  x.lineWidth = 4;
  x.strokeStyle = 'rgba(190,230,140,0.35)';
  x.stroke();
  x.restore();
  return c;
};

// Rocky underside of an island (drawn starting a little above the island's bottom edge)
V.UNDER_TOP = 40;
V.makeUnderTex = (seed) => {
  const PS = V.PS, H = V.UNDER + V.UNDER_TOP;
  const c = document.createElement('canvas');
  c.width = PS;
  c.height = H;
  const x = c.getContext('2d');
  const rnd = V.seeded(seed * 13 + 5);
  const top = V.UNDER_TOP;
  // rock cone outline
  const pts = [[8, top - 10]];
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const depth = Math.pow(Math.sin(t * Math.PI), 0.8) * (V.UNDER - 30) * (0.75 + rnd() * 0.25) + 26;
    pts.push([12 + t * (PS - 24) + (rnd() - 0.5) * 10, top + depth]);
  }
  pts.push([PS - 8, top - 10]);
  x.beginPath();
  pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.closePath();
  const rg = x.createLinearGradient(0, 0, PS, 0);
  rg.addColorStop(0, '#a08a70');
  rg.addColorStop(0.35, '#7a6450');
  rg.addColorStop(1, '#3e3028');
  x.fillStyle = rg;
  x.fill();
  x.save();
  x.clip();
  // vertical shading toward the tip
  const vg = x.createLinearGradient(0, top, 0, top + V.UNDER);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(40,30,60,0.6)');
  x.fillStyle = vg;
  x.fillRect(0, 0, PS, H);
  // strata
  for (let i = 0; i < 9; i++) {
    const y = top + 20 + i * 24 + rnd() * 10;
    x.strokeStyle = i % 2 ? 'rgba(255,230,200,0.12)' : 'rgba(0,0,0,0.22)';
    x.lineWidth = 2 + rnd() * 3;
    x.beginPath();
    x.moveTo(0, y);
    for (let px = 0; px <= PS; px += 30) x.lineTo(px, y + (rnd() - 0.5) * 8);
    x.stroke();
  }
  // facets
  for (let i = 0; i < 26; i++) {
    const px = rnd() * PS, py = top + rnd() * V.UNDER;
    x.fillStyle = rnd() > 0.5 ? 'rgba(255,240,220,0.08)' : 'rgba(0,0,0,0.15)';
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + 14 + rnd() * 20, py + 6);
    x.lineTo(px + 4, py + 18 + rnd() * 18);
    x.closePath();
    x.fill();
  }
  x.restore();
  // dirt band + overhanging grass
  const dg = x.createLinearGradient(0, top - 14, 0, top + 18);
  dg.addColorStop(0, '#6b4a2e');
  dg.addColorStop(1, '#4a321e');
  x.fillStyle = dg;
  V.roundRect(x, 6, top - 16, PS - 12, 32, 14);
  x.fill();
  x.fillStyle = '#4b7c30';
  x.beginPath();
  x.moveTo(6, top - 8);
  for (let px = 6; px <= PS - 6; px += 8) x.lineTo(px + 4, top - 2 + rnd() * 9);
  x.lineTo(PS - 6, top - 8);
  x.closePath();
  x.fill();
  // roots + vines
  for (let i = 0; i < 12; i++) {
    const rx = 20 + rnd() * (PS - 40);
    const len = 30 + rnd() * 110;
    const vine = rnd() > 0.5;
    x.strokeStyle = vine ? 'rgba(70,120,50,0.9)' : 'rgba(90,60,40,0.85)';
    x.lineWidth = 1.5 + rnd() * 2;
    x.beginPath();
    x.moveTo(rx, top + 10);
    x.bezierCurveTo(rx + (rnd() - 0.5) * 30, top + len * 0.4, rx + (rnd() - 0.5) * 30, top + len * 0.7, rx + (rnd() - 0.5) * 20, top + len);
    x.stroke();
    if (vine) {
      for (let k = 0; k < 4; k++) {
        x.fillStyle = '#6fae48';
        x.beginPath();
        x.ellipse(rx + (rnd() - 0.5) * 16, top + 20 + rnd() * len * 0.8, 3, 1.6, rnd() * 3, 0, Math.PI * 2);
        x.fill();
      }
    }
  }
  // glowing crystals
  for (let i = 0; i < 3; i++) {
    const cx = 60 + rnd() * (PS - 120), cy = top + 40 + rnd() * 90;
    const col = rnd() > 0.5 ? '#7cf2ff' : '#c58cff';
    x.save();
    x.globalCompositeOperation = 'lighter';
    V.glow(x, cx, cy + 10, 26, col, 0.35);
    x.restore();
    x.fillStyle = col;
    x.beginPath();
    x.moveTo(cx - 5, cy);
    x.lineTo(cx, cy + 24 + rnd() * 10);
    x.lineTo(cx + 5, cy);
    x.closePath();
    x.fill();
    x.fillStyle = 'rgba(255,255,255,0.6)';
    x.beginPath();
    x.moveTo(cx - 2, cy);
    x.lineTo(cx, cy + 16);
    x.lineTo(cx + 1, cy);
    x.fill();
  }
  return c;
};

// Rope bridge, horizontal (length along x). Vertical bridges are drawn rotated.
V.makeBridgeTex = (len) => {
  const BW = V.BW;
  const c = document.createElement('canvas');
  c.width = len;
  c.height = BW + 24;
  const x = c.getContext('2d');
  const rnd = V.seeded(len);
  const cy = c.height / 2;
  // shadow
  x.fillStyle = 'rgba(0,0,0,0.25)';
  x.fillRect(0, cy - BW / 2 + 10, len, BW);
  // planks
  const pw = 12;
  for (let px = 2; px < len - 2; px += pw + 2) {
    const v = 120 + rnd() * 40;
    const g = x.createLinearGradient(px, 0, px + pw, 0);
    g.addColorStop(0, `rgb(${v + 20},${v - 10},${v - 50})`);
    g.addColorStop(1, `rgb(${v - 20},${v - 45},${v - 75})`);
    x.fillStyle = g;
    const sag = (rnd() - 0.5) * 3;
    V.roundRect(x, px, cy - BW / 2 + 6 + sag, pw, BW - 12, 2);
    x.fill();
    x.strokeStyle = 'rgba(40,20,5,0.4)';
    x.lineWidth = 0.8;
    x.beginPath();
    x.moveTo(px + 3, cy - BW / 2 + 10);
    x.lineTo(px + 4, cy + BW / 2 - 10);
    x.stroke();
    x.fillStyle = '#3a2a1a';
    x.fillRect(px + 2, cy - BW / 2 + 12, 2, 2);
    x.fillRect(px + 2, cy + BW / 2 - 14, 2, 2);
  }
  // ropes
  for (const side of [-1, 1]) {
    const y = cy + side * (BW / 2 - 2);
    x.strokeStyle = '#c8a46a';
    x.lineWidth = 3.5;
    x.beginPath();
    x.moveTo(0, y);
    x.quadraticCurveTo(len / 2, y + side * 6, len, y);
    x.stroke();
    x.strokeStyle = 'rgba(80,50,20,0.6)';
    x.lineWidth = 1;
    x.setLineDash([3, 3]);
    x.stroke();
    x.setLineDash([]);
  }
  return c;
};

V.drawBridgePost = (x, px, py) => {
  x.fillStyle = 'rgba(0,0,0,0.3)';
  x.beginPath();
  x.ellipse(px + 3, py + 6, 8, 4, 0, 0, Math.PI * 2);
  x.fill();
  const g = x.createLinearGradient(px - 5, 0, px + 5, 0);
  g.addColorStop(0, '#9a6a3a');
  g.addColorStop(1, '#4a2e16');
  x.fillStyle = g;
  x.fillRect(px - 4.5, py - 16, 9, 22);
  x.fillStyle = V.goldGrad(x, px - 6, py - 20, px + 6, py - 14);
  x.fillRect(px - 6, py - 19, 12, 4);
};

// ---------------------------------------------------------------- sky backdrop
function makeCloudSprite(rnd, w, h, tint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  const n = 7 + Math.floor(rnd() * 6);
  for (let i = 0; i < n; i++) {
    const bx = w * (0.15 + rnd() * 0.7), by = h * (0.35 + rnd() * 0.35);
    const br = Math.min(w, h) * (0.22 + rnd() * 0.25);
    const g = x.createRadialGradient(bx - br * 0.3, by - br * 0.4, 1, bx, by, br);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.55, tint[0]);
    g.addColorStop(1, tint[1]);
    x.fillStyle = g;
    x.beginPath();
    x.arc(bx, by, br, 0, Math.PI * 2);
    x.fill();
  }
  return c;
}

function makeMiniIsland(rnd, size) {
  const c = document.createElement('canvas');
  c.width = size * 2.4;
  c.height = size * 2.6;
  const x = c.getContext('2d');
  const cx = c.width / 2, top = size * 0.6;
  // rock cone
  x.fillStyle = '#8a7a8a';
  x.beginPath();
  x.moveTo(cx - size, top);
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    x.lineTo(cx - size + t * size * 2, top + Math.sin(t * Math.PI) * size * (1.3 + rnd() * 0.4));
  }
  x.closePath();
  x.fill();
  // grass top
  const g = x.createRadialGradient(cx - size * 0.3, top - size * 0.2, 2, cx, top, size);
  g.addColorStop(0, '#9fcf7a');
  g.addColorStop(1, '#5a8a4a');
  x.fillStyle = g;
  x.beginPath();
  x.ellipse(cx, top, size, size * 0.55, 0, 0, Math.PI * 2);
  x.fill();
  if (rnd() > 0.4) {
    x.fillStyle = '#4a7a3a';
    for (let i = 0; i < 3; i++) {
      x.beginPath();
      x.arc(cx + (rnd() - 0.5) * size, top - size * 0.1 + (rnd() - 0.5) * size * 0.3, size * 0.22, 0, Math.PI * 2);
      x.fill();
    }
  }
  return c;
}

V.makeBackdrop = () => {
  const rnd = V.seeded(42);
  const tints = [
    ['rgba(255,226,236,0.85)', 'rgba(255,190,200,0)'],
    ['rgba(255,236,220,0.85)', 'rgba(250,200,170,0)'],
    ['rgba(230,232,255,0.8)', 'rgba(190,190,240,0)'],
  ];
  const clouds = [];
  for (let i = 0; i < 34; i++) {
    const layer = i < 14 ? 0 : i < 26 ? 1 : 2;
    const w = layer === 0 ? 160 + rnd() * 120 : layer === 1 ? 260 + rnd() * 200 : 380 + rnd() * 220;
    clouds.push({
      layer, img: makeCloudSprite(rnd, w, w * 0.55, tints[Math.floor(rnd() * 3)]),
      x: rnd() * 4000 - 2000, y: rnd() * 3000 - 1500, speed: 6 + rnd() * 10,
      depth: layer === 0 ? 0.15 : layer === 1 ? 0.35 : 1.35, alpha: layer === 0 ? 0.45 : layer === 1 ? 0.7 : 0.22,
    });
  }
  const isles = [];
  for (let i = 0; i < 12; i++) {
    const depth = 0.12 + rnd() * 0.2;
    isles.push({ img: makeMiniIsland(rnd, 20 + depth * 140), x: rnd() * 3600 - 1800, y: rnd() * 2600 - 1300, depth, bob: rnd() * 10 });
  }
  const birds = [];
  for (let i = 0; i < 7; i++) birds.push({ x: rnd() * 2000, y: rnd() * 1400, sp: 30 + rnd() * 30, ph: rnd() * 6 });
  return { clouds, isles, birds };
};

function wrap(v, size) {
  return ((v % size) + size) % size;
}

V.drawBackdrop = (ctx, W, H, cam, time, zoom, B) => {
  // looking down through the sky: blue to warm haze
  const g = ctx.createLinearGradient(0, 0, W * 0.3, H);
  g.addColorStop(0, '#5b86c8');
  g.addColorStop(0.5, '#8aa0d8');
  g.addColorStop(0.85, '#e8b090');
  g.addColorStop(1, '#f6c98e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // sun glow
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  V.glow(ctx, W * 0.85 - cam.x * 0.02 * zoom, H * 0.15, Math.max(W, H) * 0.55, '#ffd9a0', 0.4);
  ctx.restore();

  const span = 4000, spanY = 3000;
  const drawLayer = (layer) => {
    for (const c of B.clouds) {
      if (c.layer !== layer) continue;
      const sc = zoom * (0.5 + c.depth * 0.6);
      const wx = wrap(c.x + time * c.speed - cam.x * c.depth, span) - span / 2;
      const wy = wrap(c.y - cam.y * c.depth, spanY) - spanY / 2;
      const sx = W / 2 + wx * sc, sy = H / 2 + wy * sc;
      const w = c.img.width * sc, h = c.img.height * sc;
      if (sx + w < 0 || sx - w > W || sy + h < 0 || sy - h > H) continue;
      ctx.globalAlpha = c.alpha;
      ctx.drawImage(c.img, sx - w / 2, sy - h / 2, w, h);
    }
    ctx.globalAlpha = 1;
  };
  drawLayer(0);
  for (const s of B.isles) {
    const sc = zoom * (0.4 + s.depth);
    const sx = W / 2 + (s.x - cam.x * s.depth) * sc;
    const sy = H / 2 + (s.y - cam.y * s.depth) * sc + Math.sin(time * 0.4 + s.bob) * 6;
    const w = s.img.width * sc, h = s.img.height * sc;
    if (sx + w < 0 || sx - w > W || sy + h < 0 || sy - h > H) continue;
    ctx.globalAlpha = 0.55 + s.depth;
    ctx.drawImage(s.img, sx - w / 2, sy - h / 2, w, h);
  }
  ctx.globalAlpha = 1;
  // haze between layers
  ctx.fillStyle = 'rgba(200,190,230,0.18)';
  ctx.fillRect(0, 0, W, H);
  drawLayer(1);
  // birds
  ctx.strokeStyle = 'rgba(40,40,70,0.5)';
  ctx.lineWidth = 1.5;
  for (const b of B.birds) {
    const bx = wrap(b.x + time * b.sp - cam.x * 0.5, W + 200) - 100;
    const by = wrap(b.y - cam.y * 0.5, H + 200) - 100 + Math.sin(time + b.ph) * 10;
    const f = Math.sin(time * 8 + b.ph) * 3;
    ctx.beginPath();
    ctx.moveTo(bx - 6, by - f);
    ctx.lineTo(bx, by);
    ctx.lineTo(bx + 6, by - f);
    ctx.stroke();
  }
};

// Near clouds that drift over the top of the arena
V.drawForeClouds = (ctx, W, H, cam, time, zoom, B) => {
  const span = 4000, spanY = 3000;
  for (const c of B.clouds) {
    if (c.layer !== 2) continue;
    const sc = zoom * 1.3;
    const wx = wrap(c.x + time * c.speed * 1.6 - cam.x * c.depth, span) - span / 2;
    const wy = wrap(c.y - cam.y * c.depth, spanY) - spanY / 2;
    const sx = W / 2 + wx * sc, sy = H / 2 + wy * sc;
    const w = c.img.width * sc, h = c.img.height * sc;
    if (sx + w < 0 || sx - w > W || sy + h < 0 || sy - h > H) continue;
    ctx.globalAlpha = c.alpha;
    ctx.drawImage(c.img, sx - w / 2, sy - h / 2, w, h);
  }
  ctx.globalAlpha = 1;
};
