// Dawnline scenery: dawn sky, layered hills, pine shore, the lake
// cross-section with depth zones, dock, angler and weather.
// All painted with canvas paths; palette follows the day clock.

export const VIEW = { w: 1280, h: 720, waterY: 302 };

function lerp(a, b, t) { return a + (b - a) * t; }

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mixColor(c1, c2, t) {
  const a = hexRgb(c1);
  const b = hexRgb(c2);
  const r = Math.round(lerp(a[0], b[0], t));
  const g = Math.round(lerp(a[1], b[1], t));
  const bl = Math.round(lerp(a[2], b[2], t));
  return `rgb(${r},${g},${bl})`;
}

// Sky keyframes across the fishing day (hour -> palette).
const SKY_KEYS = [
  { h: 5.5, top: '#2c3e63', mid: '#7a6a9e', low: '#f2a65e', sun: '#ffb347', hill: '#3d4a6b', pine: '#22344a' },
  { h: 8, top: '#5d94c4', mid: '#a8cbe4', low: '#f7d9a8', sun: '#ffd97a', hill: '#5a7a8c', pine: '#2e4d3e' },
  { h: 13, top: '#4d9fd6', mid: '#9fd0ec', low: '#e8f4f8', sun: '#fff3b0', hill: '#6b97a3', pine: '#35604a' },
  { h: 17.5, top: '#5d84b8', mid: '#d9a06b', low: '#f7b267', sun: '#ff9e4f', hill: '#5a5a78', pine: '#2c3e42' },
  { h: 19.5, top: '#2e3358', mid: '#8a5a7d', low: '#e8764f', sun: '#ff7b47', hill: '#3a3a5c', pine: '#1e2c38' },
];

export function skyPalette(hour) {
  let a = SKY_KEYS[0];
  let b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (hour >= SKY_KEYS[i].h && hour <= SKY_KEYS[i + 1].h) {
      a = SKY_KEYS[i];
      b = SKY_KEYS[i + 1];
      break;
    }
  }
  const t = Math.max(0, Math.min(1, (hour - a.h) / Math.max(0.01, b.h - a.h)));
  const out = {};
  for (const k of ['top', 'mid', 'low', 'sun', 'hill', 'pine']) out[k] = mixColor(a[k], b[k], t);
  return out;
}

export function sunPosition(hour) {
  const t = (hour - 5.5) / 14; // 0 dawn -> 1 dusk
  return {
    x: lerp(980, 240, t),
    y: VIEW.waterY - 26 - Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) * 190,
    t,
  };
}

export function drawSky(ctx, hour, weather, time) {
  const pal = skyPalette(hour);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.55, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.waterY + 2);

  // sun with halo
  const sun = sunPosition(hour);
  const halo = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 150);
  halo.addColorStop(0, 'rgba(255,214,140,0.85)');
  halo.addColorStop(0.25, 'rgba(255,190,110,0.35)');
  halo.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sun.x - 160, sun.y - 160, 320, 320);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.arc(sun.x - 8, sun.y - 9, 17, 0, Math.PI * 2);
  ctx.fill();

  // clouds: soft overlapping ellipses drifting slowly
  ctx.fillStyle = 'rgba(255,246,235,0.5)';
  const clouds = [[210, 74, 1], [560, 52, 0.7], [880, 96, 1.2], [1150, 60, 0.8], [420, 128, 0.55]];
  for (const [cx, cy, s] of clouds) {
    const x = ((cx + time * 4 * s) % (VIEW.w + 320)) - 160;
    for (const [ox, oy, r] of [[0, 0, 46], [42, 6, 34], [-44, 8, 32], [14, -14, 30]]) {
      ctx.beginPath();
      ctx.ellipse(x + ox * s, cy + oy * s, r * s, r * 0.42 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawHills(ctx, pal);
  drawPineShore(ctx, pal, time);
  drawBirds(ctx, time, pal);

  if (weather === 'rain') {
    ctx.fillStyle = 'rgba(70,90,115,0.28)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.waterY);
  }
  return pal;
}

function hillPath(ctx, baseY, amp, seedOff) {
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY + 2);
  for (let x = 0; x <= VIEW.w; x += 32) {
    const y = baseY
      - Math.abs(Math.sin(x * 0.004 + seedOff)) * amp
      - Math.sin(x * 0.011 + seedOff * 2) * amp * 0.28;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.w, VIEW.waterY + 2);
  ctx.closePath();
}

function drawHills(ctx, pal) {
  ctx.fillStyle = mixColor('#8aa3b8', '#5a6a8c', 0.4);
  ctx.globalAlpha = 0.55;
  hillPath(ctx, VIEW.waterY - 66, 92, 1.7);
  ctx.fill();
  ctx.globalAlpha = 0.8;
  ctx.fillStyle = pal.hill;
  hillPath(ctx, VIEW.waterY - 26, 62, 4.2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // snow-lit ridge sparkle on the far hills
  ctx.fillStyle = 'rgba(255,240,220,0.35)';
  hillPath(ctx, VIEW.waterY - 118, 40, 1.7);
  ctx.fill();
}

function drawPine(ctx, x, baseY, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, baseY - h * 0.16, 4, h * 0.16);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.34 - i * 0.08);
    const y = baseY - h * (0.14 + i * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x, y - h * 0.42);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPineShore(ctx, pal, time) {
  // far shore band
  ctx.fillStyle = pal.pine;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY + 2);
  for (let x = 0; x <= VIEW.w; x += 40) {
    ctx.lineTo(x, VIEW.waterY - 12 - Math.sin(x * 0.008 + 2) * 7);
  }
  ctx.lineTo(VIEW.w, VIEW.waterY + 2);
  ctx.closePath();
  ctx.fill();
  const pines = [
    [52, 88], [104, 64], [150, 96], [420, 58], [468, 80], [520, 52],
    [760, 70], [812, 54], [1064, 84], [1118, 62], [1176, 92], [1236, 66],
  ];
  for (const [x, h] of pines) {
    const sway = Math.sin(time * 0.7 + x) * 1.2;
    drawPine(ctx, x + sway, VIEW.waterY - 8, h, pal.pine);
  }
  // morning mist over the far shore
  const mist = ctx.createLinearGradient(0, VIEW.waterY - 46, 0, VIEW.waterY + 6);
  mist.addColorStop(0, 'rgba(255,244,228,0)');
  mist.addColorStop(1, 'rgba(255,244,228,0.4)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, VIEW.waterY - 46, VIEW.w, 52);
}

function drawBirds(ctx, time, pal) {
  ctx.strokeStyle = 'rgba(40,50,70,0.65)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const birds = [[300, 92, 0], [352, 112, 1.4], [690, 70, 2.6], [940, 128, 0.8]];
  for (const [bx, by, ph] of birds) {
    const x = ((bx + time * 11) % (VIEW.w + 120)) - 60;
    const flap = Math.sin(time * 6 + ph) * 5;
    ctx.beginPath();
    ctx.moveTo(x - 11, by + flap);
    ctx.quadraticCurveTo(x - 4, by - 4, x, by);
    ctx.quadraticCurveTo(x + 4, by - 4, x + 11, by + flap);
    ctx.stroke();
  }
}

// The lake cross-section: gradient water, depth zone bands,
// god rays, weed beds, rocks and the sandy floor.
export function drawWater(ctx, spot, hour, weather, time) {
  const { w, h, waterY } = VIEW;
  const grad = ctx.createLinearGradient(0, waterY, 0, h);
  grad.addColorStop(0, mixColor(spot.tint, '#9fd8e8', 0.45));
  grad.addColorStop(0.35, spot.tint);
  grad.addColorStop(1, '#0d2c44');
  ctx.fillStyle = grad;
  ctx.fillRect(0, waterY, w, h - waterY);

  // depth zone bands with labels on the right edge
  const zones = [
    { to: 0.34, label: 'SHALLOW', alpha: 0.05 },
    { to: 0.68, label: 'MID-WATER', alpha: 0.1 },
    { to: 1.0, label: 'DEEP', alpha: 0.17 },
  ];
  let from = 0;
  ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
  for (const zone of zones) {
    const y0 = waterY + from * (h - waterY);
    const y1 = waterY + zone.to * (h - waterY);
    ctx.fillStyle = `rgba(6,30,48,${zone.alpha})`;
    ctx.fillRect(0, y0, w, y1 - y0);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(0, y1);
    ctx.lineTo(w, y1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(235,248,255,0.55)';
    ctx.textAlign = 'right';
    ctx.fillText(zone.label, w - 14, y0 + 18);
    from = zone.to;
  }

  // sun rays slanting through the water
  const sun = sunPosition(hour);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, waterY, w, h - waterY);
  ctx.clip();
  for (let i = 0; i < 6; i++) {
    const rx = sun.x - 320 + i * 130 + Math.sin(time * 0.35 + i * 1.7) * 16;
    const rayGrad = ctx.createLinearGradient(rx, waterY, rx + 190, h);
    rayGrad.addColorStop(0, 'rgba(255,226,160,0.20)');
    rayGrad.addColorStop(1, 'rgba(255,226,160,0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(rx, waterY);
    ctx.lineTo(rx + 54, waterY);
    ctx.lineTo(rx + 250, h);
    ctx.lineTo(rx + 150, h);
    ctx.closePath();
    ctx.fill();
  }
  // drifting motes / plankton sparkle
  ctx.fillStyle = 'rgba(255,255,240,0.5)';
  for (let i = 0; i < 46; i++) {
    const mx = (i * 173 + Math.sin(time * 0.4 + i) * 22 + w) % w;
    const my = waterY + 24 + ((i * 97 + time * (3 + (i % 5))) % (h - waterY - 50));
    ctx.globalAlpha = 0.16 + (i % 4) * 0.09;
    ctx.beginPath();
    ctx.arc(mx, my, 1.4 + (i % 3) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  drawLakeFloor(ctx, spot, time);
  drawSurface(ctx, hour, weather, time);
}

function drawLakeFloor(ctx, spot, time) {
  const { w, h } = VIEW;
  // sandy floor
  ctx.fillStyle = '#8a7a58';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 40) {
    ctx.lineTo(x, h - 26 - Math.sin(x * 0.01 + 1) * 9 - Math.sin(x * 0.003) * 7);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(60,80,60,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 40) {
    ctx.lineTo(x, h - 14 - Math.sin(x * 0.013 + 4) * 6);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // rocks
  const rocks = [[470, 34], [700, 48], [930, 38], [1130, 56], [580, 26]];
  for (const [rx, rs] of rocks) {
    ctx.fillStyle = '#5d6a72';
    ctx.beginPath();
    ctx.ellipse(rx, h - 24, rs, rs * 0.55, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(rx - rs * 0.3, h - 24 - rs * 0.3, rs * 0.42, rs * 0.2, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // weed beds swaying
  const beds = spot.id === 'reeds'
    ? [390, 440, 520, 610, 700, 820, 900, 1010, 1120]
    : [430, 640, 880, 1080];
  for (const bx of beds) {
    for (let i = 0; i < 5; i++) {
      const x = bx + i * 9 - 18;
      const tall = 52 + ((bx + i * 37) % 46);
      const sway = Math.sin(time * 1.1 + x * 0.05) * 9;
      ctx.strokeStyle = i % 2 ? 'rgba(46,120,84,0.85)' : 'rgba(64,148,96,0.85)';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, h - 22);
      ctx.quadraticCurveTo(x + sway * 0.4, h - 22 - tall * 0.6, x + sway, h - 22 - tall);
      ctx.stroke();
    }
  }
}

function drawSurface(ctx, hour, weather, time) {
  const { w, waterY } = VIEW;
  // sun glitter path
  const sun = sunPosition(hour);
  for (let i = 0; i < 34; i++) {
    const gy = waterY + 4 + (i % 6) * 7;
    const spread = 26 + (i % 6) * 30;
    const gx = sun.x + Math.sin(i * 12.9898) * spread + Math.sin(time * 2.2 + i) * 7;
    ctx.strokeStyle = `rgba(255,222,150,${0.5 - (i % 6) * 0.07})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(gx - 13, gy);
    ctx.lineTo(gx + 13, gy);
    ctx.stroke();
  }
  // wavelets
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const wx = ((i * 211 + time * (weather === 'breeze' ? 46 : 22)) % (w + 80)) - 40;
    const wy = waterY + 3 + (i % 4) * 5;
    const len = 16 + (i % 3) * 9;
    ctx.globalAlpha = 0.22 + (i % 3) * 0.13;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + len / 2, wy - 3.4, wx + len, wy);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(0, waterY - 1, w, 2);
}

// Reeds and lily pads at the surface (foreground dressing).
export function drawReedsAndLilies(ctx, spot, time) {
  const { waterY } = VIEW;
  const reedXs = spot.id === 'reeds'
    ? [356, 382, 408, 1188, 1218, 1246]
    : [1206, 1238];
  for (const rx of reedXs) {
    for (let i = 0; i < 6; i++) {
      const x = rx + i * 7 - 16;
      const tall = 74 + ((rx + i * 29) % 52);
      const sway = Math.sin(time * 0.9 + x * 0.04) * 6;
      ctx.strokeStyle = i % 2 ? '#3e7d4e' : '#4f9a5f';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, waterY + 16);
      ctx.quadraticCurveTo(x + sway * 0.3, waterY - tall * 0.55, x + sway, waterY - tall);
      ctx.stroke();
      if (i % 3 === 0) { // cattail head
        ctx.fillStyle = '#7a4a26';
        ctx.beginPath();
        ctx.ellipse(x + sway, waterY - tall + 12, 4.4, 13, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const lilies = spot.id === 'reeds' ? [[520, 30], [640, 22], [1050, 27]] : [[700, 24], [1090, 20]];
  for (const [lx, lr] of lilies) {
    const bob = Math.sin(time * 1.3 + lx) * 2;
    ctx.fillStyle = '#3f8a56';
    ctx.beginPath();
    ctx.ellipse(lx, waterY + 6 + bob, lr, lr * 0.3, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(lx, waterY + 6 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2a7c3';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + time * 0.05;
      ctx.beginPath();
      ctx.ellipse(lx + Math.cos(a) * 6, waterY + 1 + bob + Math.sin(a) * 2.4, 6, 3.6, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(lx, waterY + 1 + bob, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Wooden dock on the left with posts into the water, a lantern,
// a bucket and the creel.
export function drawDock(ctx, time) {
  const deckY = VIEW.waterY - 34;
  // posts
  ctx.fillStyle = '#5d4230';
  for (const px of [36, 150, 262, 322]) {
    ctx.fillRect(px, deckY, 13, VIEW.h - deckY - 120);
    ctx.fillStyle = 'rgba(30,60,70,0.35)';
    ctx.fillRect(px, VIEW.waterY + 4, 13, VIEW.h - VIEW.waterY - 124);
    ctx.fillStyle = '#5d4230';
  }
  // deck planks
  for (let i = 0; i < 9; i++) {
    const x = 8 + i * 38;
    ctx.fillStyle = i % 2 ? '#8a6242' : '#966c48';
    ctx.fillRect(x, deckY, 36, 13);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(x, deckY + 11, 36, 2);
    ctx.fillStyle = 'rgba(255,230,200,0.22)';
    ctx.fillRect(x, deckY, 36, 2.5);
  }
  ctx.fillStyle = '#6e4e34';
  ctx.fillRect(4, deckY + 13, 344, 7);
  // lantern post with warm glow
  ctx.fillStyle = '#4c3626';
  ctx.fillRect(316, deckY - 86, 7, 86);
  ctx.fillRect(300, deckY - 92, 38, 7);
  const flicker = 0.85 + Math.sin(time * 9) * 0.08 + Math.sin(time * 23) * 0.05;
  const glow = ctx.createRadialGradient(319, deckY - 68, 2, 319, deckY - 68, 74);
  glow.addColorStop(0, `rgba(255,196,96,${0.55 * flicker})`);
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(240, deckY - 146, 160, 160);
  ctx.fillStyle = '#3a2a1e';
  ctx.fillRect(308, deckY - 84, 22, 30);
  ctx.fillStyle = `rgba(255,205,110,${flicker})`;
  ctx.fillRect(312, deckY - 80, 14, 22);
  // bucket + creel basket
  ctx.fillStyle = '#7d8a94';
  ctx.beginPath();
  ctx.moveTo(56, deckY - 26);
  ctx.lineTo(90, deckY - 26);
  ctx.lineTo(85, deckY);
  ctx.lineTo(61, deckY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5d6a72';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(73, deckY - 26, 17, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#a87c4c';
  ctx.beginPath();
  ctx.moveTo(104, deckY - 22);
  ctx.lineTo(146, deckY - 22);
  ctx.lineTo(140, deckY);
  ctx.lineTo(110, deckY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,30,0.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(106 + i * 3, deckY - 16 + i * 6);
    ctx.lineTo(144 - i * 3, deckY - 16 + i * 6);
    ctx.stroke();
  }
  return deckY;
}

// The angler: hat, coat, arms to the rod grip. rodBend 0..1,
// castSwing rotates the rod arm during a cast.
export function drawAngler(ctx, deckY, rodBend, castSwing, time) {
  const x = 238;
  const feetY = deckY;
  const bob = Math.sin(time * 1.6) * 1.4;
  const hipY = feetY - 52 + bob;
  const shoulderY = feetY - 96 + bob;
  // legs + boots
  ctx.strokeStyle = '#3d4a5c';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, hipY);
  ctx.lineTo(x - 13, feetY - 4);
  ctx.moveTo(x, hipY);
  ctx.lineTo(x + 17, feetY - 4);
  ctx.stroke();
  ctx.fillStyle = '#2e2a26';
  ctx.fillRect(x - 24, feetY - 7, 22, 7);
  ctx.fillRect(x + 9, feetY - 7, 23, 7);
  // coat
  const coatGrad = ctx.createLinearGradient(x, shoulderY, x, hipY + 14);
  coatGrad.addColorStop(0, '#c95f38');
  coatGrad.addColorStop(1, '#a34a2c');
  ctx.fillStyle = coatGrad;
  ctx.beginPath();
  ctx.moveTo(x - 17, hipY + 16);
  ctx.quadraticCurveTo(x - 20, shoulderY + 6, x - 11, shoulderY - 4);
  ctx.quadraticCurveTo(x + 4, shoulderY - 12, x + 15, shoulderY - 2);
  ctx.quadraticCurveTo(x + 20, hipY + 2, x + 17, hipY + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(x - 17, hipY + 8, 34, 5); // belt stripe
  // head + hat
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath();
  ctx.arc(x + 3, shoulderY - 24, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.ellipse(x + 3, shoulderY - 33, 21, 5.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 3, shoulderY - 34, 12.5, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c95f38';
  ctx.fillRect(x - 9.5, shoulderY - 37, 25, 4.5);
  // scarf tail fluttering
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 6, shoulderY - 12);
  ctx.quadraticCurveTo(x - 24, shoulderY - 6 + Math.sin(time * 3.2) * 4,
    x - 34, shoulderY + 6 + Math.sin(time * 3.2 + 1) * 5);
  ctx.stroke();

  // arms + rod: grip point swings with the cast, rod bends with tension
  const swing = castSwing; // -1 back, 0 rest, 1 forward
  const gripX = x + 34 + swing * 16;
  const gripY = shoulderY + 22 - Math.abs(swing) * 14;
  ctx.strokeStyle = '#b55636';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x + 10, shoulderY + 4);
  ctx.quadraticCurveTo(x + 28, shoulderY + 18, gripX, gripY);
  ctx.moveTo(x + 4, shoulderY + 8);
  ctx.quadraticCurveTo(x + 20, shoulderY + 30, gripX - 12, gripY + 9);
  ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ctx.beginPath();
  ctx.arc(gripX, gripY, 6, 0, Math.PI * 2);
  ctx.arc(gripX - 12, gripY + 9, 5.5, 0, Math.PI * 2);
  ctx.fill();

  const rodAngle = -0.62 + swing * 0.85 + rodBend * 0.34;
  const rodLen = 218;
  const tipX = gripX + Math.cos(rodAngle) * rodLen;
  const tipY = gripY + Math.sin(rodAngle) * rodLen;
  const midX = gripX + Math.cos(rodAngle) * rodLen * 0.55;
  const midY = gripY + Math.sin(rodAngle) * rodLen * 0.55 + rodBend * 26;
  ctx.strokeStyle = '#5d4230';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gripX - Math.cos(rodAngle) * 26, gripY - Math.sin(rodAngle) * 26);
  ctx.lineTo(gripX, gripY);
  ctx.stroke();
  ctx.strokeStyle = '#7a5a3a';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(gripX, gripY);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#c9a24e';
  ctx.beginPath();
  ctx.arc(gripX - 4, gripY + 11, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6f30';
  ctx.beginPath();
  ctx.arc(gripX - 4, gripY + 11, 3.6, 0, Math.PI * 2);
  ctx.fill();
  return { tipX, tipY, gripX, gripY };
}

// A small moored boat bobbing on the right.
export function drawBoat(ctx, time) {
  const x = 1010;
  const y = VIEW.waterY + Math.sin(time * 1.1) * 3;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 0.9) * 0.02);
  ctx.fillStyle = 'rgba(20,50,70,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 86, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a4a34';
  ctx.beginPath();
  ctx.moveTo(-88, -6);
  ctx.lineTo(88, -6);
  ctx.quadraticCurveTo(66, 20, 30, 24);
  ctx.lineTo(-40, 24);
  ctx.quadraticCurveTo(-72, 18, -88, -6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#96604a';
  ctx.fillRect(-88, -12, 176, 8);
  ctx.fillStyle = '#5d3a28';
  ctx.fillRect(-52, -4, 104, 5);
  // mast + furled sail + lantern
  ctx.fillStyle = '#5d4230';
  ctx.fillRect(-3, -92, 6, 84);
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(3, -88);
  ctx.quadraticCurveTo(38, -52, 6, -14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,205,110,0.95)';
  ctx.beginPath();
  ctx.arc(52, -26, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawRain(ctx, time) {
  ctx.strokeStyle = 'rgba(210,230,245,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const x = ((i * 149 + time * 260) % (VIEW.w + 60)) - 30;
    const y = ((i * 211 + time * 640) % VIEW.h);
    ctx.moveTo(x, y);
    ctx.lineTo(x - 5, y + 15);
  }
  ctx.stroke();
}
