// Dawnline interface: HUD chips, spot tabs, the catch log and
// gear shop panel, catch card, title and day-end summary.
// Draw functions register clickable rectangles into state.buttons.

import { GEAR, RARITY_COLORS, RARITY_NAMES, SPOTS } from './data.js';
import { drawFish } from './fish.js';
import { VIEW } from './scene.js';

export const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill = 'rgba(16,34,48,0.88)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 5;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,226,170,0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function chip(ctx, x, y, text, opts = {}) {
  ctx.font = `700 ${opts.size || 16}px ${FONT}`;
  const w = ctx.measureText(text).width + (opts.pad ?? 26);
  roundRect(ctx, x, y, w, 34, 17);
  ctx.fillStyle = opts.fill || 'rgba(13,32,46,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,226,170,0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = opts.color || '#fdf3df';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 18);
  ctx.textBaseline = 'alphabetic';
  return w;
}

export function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function drawHud(ctx, state) {
  // title chip, top left
  ctx.textAlign = 'left';
  panel(ctx, 16, 14, 252, 64, 'rgba(13,32,46,0.8)');
  ctx.fillStyle = '#ffd97a';
  ctx.font = `800 25px ${FONT}`;
  ctx.fillText('DAWNLINE', 34, 44);
  ctx.fillStyle = '#cfe4ef';
  ctx.font = `600 13.5px ${FONT}`;
  ctx.fillText(`Day ${state.day}  ·  ${clockLabel(state.hour)}  ·  ${state.weather.name}`, 34, 66);
  // day progress sun-track
  const t = (state.hour - 5.5) / 14;
  roundRect(ctx, 34, 70, 216, 4, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fill();
  roundRect(ctx, 34, 70, 216 * Math.max(0, Math.min(1, t)), 4, 2);
  ctx.fillStyle = '#ffb347';
  ctx.fill();

  // right chips: coins, catches, streak
  let rx = VIEW.w - 16;
  const items = [
    [`${state.coins} coins`, '#ffd97a'],
    [`${state.catchesToday} caught`, '#bfe6ef'],
    [`Day worth ${state.dayWorth}`, '#a8e0c8'],
  ];
  if (state.streak >= 2) items.push([`Streak x${state.streak}`, '#f2a65e']);
  for (const [text, color] of items) {
    ctx.font = `700 16px ${FONT}`;
    const w = ctx.measureText(text).width + 30;
    rx -= w;
    chip(ctx, rx, 16, text, { color });
    rx -= 10;
  }

  drawSpotTabs(ctx, state);
  drawHintBar(ctx, state);
}

function drawSpotTabs(ctx, state) {
  const y = VIEW.h - 96;
  let x = 16;
  ctx.textAlign = 'left';
  for (const spot of SPOTS) {
    const active = state.spot.id === spot.id;
    const label = `${spot.key}  ${spot.name}`;
    ctx.font = `700 15px ${FONT}`;
    const w = ctx.measureText(label).width + 30;
    roundRect(ctx, x, y, w, 36, 12);
    ctx.fillStyle = active ? 'rgba(242,193,78,0.94)' : 'rgba(13,32,46,0.78)';
    ctx.fill();
    ctx.strokeStyle = active ? '#fff0c8' : 'rgba(255,226,170,0.35)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = active ? '#3a2a10' : '#fdf3df';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 15, y + 19);
    ctx.textBaseline = 'alphabetic';
    state.buttons.push({ id: `spot:${spot.id}`, x, y, w, h: 36 });
    x += w + 10;
  }
  // log / shop button
  const label = state.panelOpen ? 'Close log  (Tab)' : 'Catch log & shop  (Tab)';
  ctx.font = `700 15px ${FONT}`;
  const w = ctx.measureText(label).width + 30;
  roundRect(ctx, x, y, w, 36, 12);
  ctx.fillStyle = 'rgba(46,111,106,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,240,220,0.55)';
  ctx.stroke();
  ctx.fillStyle = '#eafff4';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 15, y + 19);
  ctx.textBaseline = 'alphabetic';
  state.buttons.push({ id: 'panel', x, y, w, h: 36 });
}

function drawHintBar(ctx, state) {
  const hints = {
    title: 'Click or press Space to start the day',
    idle: 'Hold Space / mouse to charge the cast — release to throw  ·  1/2/3 change spot',
    charging: 'Release to cast! Longer charge = farther water',
    casting: 'The lure is flying…',
    waiting: 'W/S or ↑/↓ set lure depth  ·  watch the bobber — strike on the dip!',
    bite: 'STRIKE! Press Space or click NOW!',
    fight: 'HOLD to reel, RELEASE when it surges — keep tension out of the red!',
    caught: 'Click or press Space to keep fishing',
    escaped: 'It got away… click or press Space to cast again',
    dayend: 'The light is gone. Click or press Space for tomorrow',
  };
  const text = hints[state.phase] || '';
  ctx.font = `600 16px ${FONT}`;
  const w = ctx.measureText(text).width + 44;
  const x = (VIEW.w - w) / 2;
  const y = VIEW.h - 48;
  roundRect(ctx, x, y, w, 36, 18);
  ctx.fillStyle = state.phase === 'bite' ? 'rgba(216,79,53,0.94)' : 'rgba(13,32,46,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,226,170,0.4)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#fff8ea';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW.w / 2, y + 19);
  ctx.textBaseline = 'alphabetic';
}

// Cast power arc meter while charging.
export function drawPowerMeter(ctx, power) {
  const x = 330;
  const y = VIEW.h - 150;
  const w = 300;
  panel(ctx, x - 14, y - 34, w + 28, 62, 'rgba(13,32,46,0.85)');
  ctx.fillStyle = '#fdf3df';
  ctx.font = `700 14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('CAST POWER', x, y - 12);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fc97f');
  grad.addColorStop(0.6, '#f2c14e');
  grad.addColorStop(1, '#e8764f');
  roundRect(ctx, x, y, w, 16, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  roundRect(ctx, x, y, Math.max(10, w * power), 16, 8);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.fillStyle = '#3a2a10';
  ctx.font = `800 13px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(power * 100)}%`, x + w - 6, y + 13);
}

// Tension + distance bars during the fight.
export function drawFightBars(ctx, state) {
  const f = state.fight;
  const w = 460;
  const x = (VIEW.w - w) / 2;
  const y = 96;
  panel(ctx, x - 18, y - 40, w + 36, 104, 'rgba(13,32,46,0.86)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd97a';
  ctx.font = `800 17px ${FONT}`;
  ctx.fillText(f.species.name, x, y - 14);
  ctx.fillStyle = '#cfe4ef';
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(f.surging ? 'IT SURGES — LET GO!' : (f.reeling ? 'Reeling…' : 'Hold to reel'), x + w, y - 14);

  // tension bar with green sweet zone and red danger
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fdf3df';
  ctx.font = `700 12.5px ${FONT}`;
  ctx.fillText('LINE TENSION', x, y + 8);
  const ty = y + 14;
  roundRect(ctx, x, ty, w, 18, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  const zones = [[0, 0.55, '#5aa96b'], [0.55, 0.8, '#f2c14e'], [0.8, 1, '#d84f35']];
  for (const [a, b, color] of zones) {
    ctx.save();
    roundRect(ctx, x, ty, w, 18, 9);
    ctx.clip();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.5;
    ctx.fillRect(x + w * a, ty, w * (b - a), 18);
    ctx.restore();
  }
  const tw = Math.max(12, w * Math.min(1, f.tension));
  roundRect(ctx, x, ty, tw, 18, 9);
  ctx.fillStyle = f.tension > 0.8 ? '#ff5a3c' : f.tension > 0.55 ? '#ffc14e' : '#8fe08a';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // distance-to-dock bar
  ctx.fillStyle = '#fdf3df';
  ctx.font = `700 12.5px ${FONT}`;
  ctx.fillText('DISTANCE TO DOCK', x, y + 52);
  const dy = y + 58;
  roundRect(ctx, x, dy, w, 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  roundRect(ctx, x, dy, Math.max(8, w * (1 - f.distance)), 12, 6);
  ctx.fillStyle = '#5aa7e8';
  ctx.fill();
  ctx.fillStyle = '#cfe4ef';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.max(0, Math.round(f.distance * 42))} m`, x + w, y + 52);
}

// The big catch card: fish portrait, weight, value, rarity.
export function drawCatchCard(ctx, state, time) {
  const c = state.lastCatch;
  if (!c) return;
  const w = 520;
  const h = 330;
  const x = (VIEW.w - w) / 2;
  const y = 150;
  const pop = Math.min(1, state.phaseTime * 3.2);
  const scale = 0.86 + 0.14 * (1 - Math.pow(1 - pop, 3));
  ctx.save();
  ctx.translate(VIEW.w / 2, y + h / 2);
  ctx.scale(scale, scale);
  ctx.translate(-VIEW.w / 2, -(y + h / 2));
  panel(ctx, x, y, w, h, 'rgba(18,38,54,0.94)');
  // rarity ribbon
  const rc = RARITY_COLORS[c.species.rarity];
  roundRect(ctx, x + 22, y + 18, 150, 30, 15);
  ctx.fillStyle = rc;
  ctx.fill();
  ctx.fillStyle = '#22303c';
  ctx.font = `800 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(RARITY_NAMES[c.species.rarity].toUpperCase(), x + 97, y + 39);
  if (c.isNew) {
    ctx.fillStyle = '#ffd97a';
    ctx.font = `800 16px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('★ NEW SPECIES!', x + w - 24, y + 40);
  }
  ctx.fillStyle = '#fff8ea';
  ctx.font = `800 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(c.species.name, VIEW.w / 2, y + 88);
  // portrait water disc
  const cy = y + 176;
  const disc = ctx.createRadialGradient(VIEW.w / 2, cy, 8, VIEW.w / 2, cy, 150);
  disc.addColorStop(0, 'rgba(120,200,230,0.5)');
  disc.addColorStop(1, 'rgba(40,100,140,0.08)');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.ellipse(VIEW.w / 2, cy, 215, 66, 0, 0, Math.PI * 2);
  ctx.fill();
  drawFish(ctx, c.species, VIEW.w / 2, cy, 198, 1, time * 5, {});
  // stats row
  const stats = [
    [`${c.kg.toFixed(2)} kg`, 'weight'],
    [`${c.cm} cm`, 'length'],
    [`+${c.value} coins`, 'sold for'],
  ];
  stats.forEach(([big, small], i) => {
    const sx = x + w * (0.22 + i * 0.28);
    ctx.fillStyle = i === 2 ? '#ffd97a' : '#fff8ea';
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText(big, sx, y + 272);
    ctx.fillStyle = '#9fc4d8';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(small, sx, y + 292);
  });
  ctx.fillStyle = '#cfe4ef';
  ctx.font = `italic 600 15px ${FONT}`;
  ctx.fillText(c.species.blurb, VIEW.w / 2, y + 318);
  ctx.restore();
}

// Right-side panel: catch log (what the day was worth) + gear shop.
export function drawLogShopPanel(ctx, state, time) {
  const w = 430;
  const x = VIEW.w - w - 16;
  const y = 92;
  const h = VIEW.h - 92 - 108;
  panel(ctx, x, y, w, h, 'rgba(14,32,46,0.93)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd97a';
  ctx.font = `800 21px ${FONT}`;
  ctx.fillText('Catch Log', x + 22, y + 36);
  ctx.fillStyle = '#a8e0c8';
  ctx.font = `700 15px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`Day ${state.day} worth: ${state.dayWorth} coins`, x + w - 22, y + 36);
  ctx.textAlign = 'left';

  const logTop = y + 50;
  const rowH = 31;
  const maxRows = 5;
  const entries = state.log.slice(-maxRows).reverse();
  if (entries.length === 0) {
    ctx.fillStyle = '#9fc4d8';
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('Nothing caught yet today — cast a line!', x + 22, logTop + 26);
  }
  entries.forEach((entry, i) => {
    const ry = logTop + i * rowH;
    if (i % 2 === 0) {
      roundRect(ctx, x + 12, ry, w - 24, rowH - 4, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.055)';
      ctx.fill();
    }
    drawFish(ctx, entry.species, x + 52, ry + 14, 52, 1, time * 4 + i, {});
    ctx.fillStyle = '#fff8ea';
    ctx.font = `700 15.5px ${FONT}`;
    ctx.fillText(entry.species.name, x + 92, ry + 14);
    ctx.fillStyle = RARITY_COLORS[entry.species.rarity];
    ctx.font = `700 11.5px ${FONT}`;
    ctx.fillText(RARITY_NAMES[entry.species.rarity].toUpperCase(), x + 92, ry + 27);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#cfe4ef';
    ctx.font = `600 14.5px ${FONT}`;
    ctx.fillText(`${entry.kg.toFixed(2)} kg`, x + w - 104, ry + 19);
    ctx.fillStyle = '#ffd97a';
    ctx.font = `800 15.5px ${FONT}`;
    ctx.fillText(`+${entry.value}`, x + w - 24, ry + 19);
    ctx.textAlign = 'left';
  });

  // journal progress
  const jy = logTop + maxRows * rowH + 14;
  ctx.fillStyle = '#9fc4d8';
  ctx.font = `700 13.5px ${FONT}`;
  ctx.fillText(`Journal: ${state.journal.size} / 10 species discovered`, x + 22, jy);
  roundRect(ctx, x + 22, jy + 8, w - 44, 7, 3.5);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fill();
  roundRect(ctx, x + 22, jy + 8, (w - 44) * (state.journal.size / 10), 7, 3.5);
  ctx.fillStyle = '#f2c14e';
  ctx.fill();

  // shop
  const sy = jy + 30;
  ctx.fillStyle = '#ffd97a';
  ctx.font = `800 21px ${FONT}`;
  ctx.fillText('Tackle Shop', x + 22, sy + 12);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd97a';
  ctx.font = `800 16px ${FONT}`;
  ctx.fillText(`${state.coins} coins`, x + w - 22, sy + 12);
  ctx.textAlign = 'left';
  GEAR.forEach((gear, i) => {
    const gy = sy + 24 + i * 57;
    const lvl = state.gear[gear.id];
    const maxed = lvl >= gear.max;
    const price = maxed ? null : gear.prices[lvl + 1];
    roundRect(ctx, x + 14, gy, w - 28, 51, 11);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,226,170,0.22)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    drawGearIcon(ctx, gear.icon, x + 42, gy + 27);
    ctx.fillStyle = '#fff8ea';
    ctx.font = `700 15.5px ${FONT}`;
    ctx.fillText(`${gear.name}: ${gear.tiers[lvl]}`, x + 70, gy + 22);
    // level pips
    for (let p = 0; p < gear.max; p++) {
      ctx.beginPath();
      ctx.arc(x + 76 + p * 15, gy + 38, 4.6, 0, Math.PI * 2);
      ctx.fillStyle = p < lvl ? '#f2c14e' : 'rgba(255,255,255,0.22)';
      ctx.fill();
    }
    ctx.fillStyle = '#9fc4d8';
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText(maxed ? gear.effect(lvl) : `Next: ${gear.effect(lvl + 1)}`, x + 136, gy + 42);
    // buy button
    const bw = 92;
    const bx = x + w - 14 - bw - 8;
    const by = gy + 10;
    const afford = !maxed && state.coins >= price;
    roundRect(ctx, bx, by, bw, 34, 10);
    ctx.fillStyle = maxed ? 'rgba(255,255,255,0.14)' : afford ? '#f2c14e' : 'rgba(160,90,60,0.55)';
    ctx.fill();
    ctx.fillStyle = maxed ? '#cfe4ef' : afford ? '#3a2a10' : '#f0d8c8';
    ctx.font = `800 14.5px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(maxed ? 'MAX' : `Buy ${price}`, bx + bw / 2, by + 22);
    ctx.textAlign = 'left';
    if (!maxed) state.buttons.push({ id: `buy:${gear.id}`, x: bx, y: by, w: bw, h: 34 });
  });
}

function drawGearIcon(ctx, icon, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  if (icon === 'rod') {
    ctx.strokeStyle = '#c9a24e';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(-13, 13);
    ctx.quadraticCurveTo(2, -4, 15, -14);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(15, -14);
    ctx.quadraticCurveTo(17, 0, 12, 9);
    ctx.stroke();
    ctx.fillStyle = '#d84f35';
    ctx.beginPath();
    ctx.arc(12, 11, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'line') {
    ctx.strokeStyle = '#bfe6ef';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      ctx.ellipse(0, -6 + i * 7, 12 - i * 2, 4.6, 0, 0, Math.PI * 2);
    }
    ctx.stroke();
  } else if (icon === 'bait') {
    ctx.fillStyle = '#e8764f';
    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 8, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(-6, -3, 4, 0, Math.PI * 2);
    ctx.arc(4, 5, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a4a2c';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(10, -4);
    ctx.quadraticCurveTo(16, -12, 11, -15);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#a87c4c';
    ctx.beginPath();
    ctx.moveTo(-15, -8);
    ctx.lineTo(15, -8);
    ctx.lineTo(11, 13);
    ctx.lineTo(-11, 13);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,30,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-14 + i, -2 + i * 6);
      ctx.lineTo(14 - i, -2 + i * 6);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawTitle(ctx, state, time) {
  ctx.fillStyle = 'rgba(10,26,40,0.42)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 640;
  const x = (VIEW.w - w) / 2;
  const y = 118;
  panel(ctx, x, y, w, 400, 'rgba(14,32,46,0.9)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText('DAWNLINE', VIEW.w / 2, y + 88);
  ctx.fillStyle = '#f2a65e';
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText('one lake · one day · every fish has a price', VIEW.w / 2, y + 122);
  ctx.fillStyle = '#e8f2f8';
  ctx.font = `600 17px ${FONT}`;
  const lines = [
    'Pick a spot (1/2/3) — reeds, open water, or the deep channel.',
    'Hold and release to cast. Set your lure depth with W/S.',
    'Strike when the bobber dips, then read the fight:',
    'reel while it rests, give line when it surges.',
    'Sell the catch, upgrade your tackle, fill the journal —',
    'and mind the light: the day ends at 19:30.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.w / 2, y + 168 + i * 29));
  const pulse = 0.75 + Math.sin(time * 3.4) * 0.25;
  ctx.fillStyle = `rgba(255,217,122,${pulse})`;
  ctx.font = `800 21px ${FONT}`;
  ctx.fillText('Click or press Space to start Day 1', VIEW.w / 2, y + 368);
}

export function drawDayEnd(ctx, state) {
  ctx.fillStyle = 'rgba(10,22,38,0.5)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 560;
  const x = (VIEW.w - w) / 2;
  const y = 132;
  panel(ctx, x, y, w, 380, 'rgba(14,32,46,0.93)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.font = `800 40px ${FONT}`;
  ctx.fillText(`Day ${state.day} — last light`, VIEW.w / 2, y + 64);
  const best = state.log.reduce((a, b) => (!a || b.value > a.value ? b : a), null);
  ctx.fillStyle = '#e8f2f8';
  ctx.font = `600 19px ${FONT}`;
  const rows = [
    `Fish caught: ${state.catchesToday}`,
    `The day was worth: ${state.dayWorth} coins`,
    best ? `Best catch: ${best.species.name} (${best.kg.toFixed(2)} kg, +${best.value})` : 'Best catch: the one that got away',
    `Journal: ${state.journal.size} / 10 species`,
    `Coins in pocket: ${state.coins}`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, VIEW.w / 2, y + 122 + i * 38));
  ctx.fillStyle = '#ffd97a';
  ctx.font = `800 20px ${FONT}`;
  ctx.fillText(`Click or press Space to start Day ${state.day + 1}`, VIEW.w / 2, y + 338);
}

export function drawToast(ctx, state) {
  if (!state.toast || state.toastTime <= 0) return;
  const alpha = Math.min(1, state.toastTime * 2);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `800 20px ${FONT}`;
  const w = ctx.measureText(state.toast).width + 48;
  const x = (VIEW.w - w) / 2;
  roundRect(ctx, x, 150, w, 44, 22);
  ctx.fillStyle = 'rgba(13,32,46,0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.7)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#ffd97a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.toast, VIEW.w / 2, 173);
  ctx.restore();
  ctx.textBaseline = 'alphabetic';
}
