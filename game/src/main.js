// Dawnline — a first-light fishing day.
// Cast into three spots, set your depth, strike on the dip, then
// read the fight: reel while the fish rests, give line on the
// surge. Sell the catch, upgrade tackle, fill the journal before
// last light. Keyboard + mouse, fully offline, all art and sound
// generated in code.

import { CAST_MINUTES, DAY_END, DAY_START, GEAR, SPOTS, SPECIES, WEATHERS, spotById, speciesById } from './data.js';
import { drawFish, fishLengthPx, makeSwimmer, swimmerY } from './fish.js';
import { VIEW, drawAngler, drawBoat, drawDock, drawRain, drawReedsAndLilies, drawSky, drawWater } from './scene.js';
import { drawCatchCard, drawDayEnd, drawFightBars, drawHud, drawLogShopPanel, drawPowerMeter, drawTitle, drawToast } from './ui.js';
import { ensureAudio, isMuted, sfx, startAmbient, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// ---- seeded rng (seed in the URL makes screenshots repeatable) ----
const params = new URLSearchParams(location.search);
let seedNum = 20261213;
const seedParam = params.get('seed');
if (seedParam) {
  seedNum = 0;
  for (const ch of seedParam) seedNum = (seedNum * 31 + ch.charCodeAt(0)) >>> 0;
}
let rngState = seedNum || 1;
function rng() {
  rngState ^= rngState << 13;
  rngState ^= rngState >>> 17;
  rngState ^= rngState << 5;
  rngState >>>= 0;
  return rngState / 4294967296;
}
const rand = (a, b) => a + rng() * (b - a);

// ---- game state ----
const state = {
  phase: 'title', // title idle charging casting waiting bite fight caught escaped dayend
  phaseTime: 0,
  day: 1,
  hour: DAY_START,
  weather: WEATHERS[0],
  weatherClock: 0,
  spot: SPOTS[0],
  coins: 40,
  dayWorth: 0,
  catchesToday: 0,
  streak: 0,
  log: [],
  journal: new Set(),
  gear: { rod: 0, line: 0, bait: 0, creel: 0 },
  panelOpen: false,
  buttons: [],
  power: 0,
  powerDir: 1,
  castSwing: 0,
  lure: null, // {x, y, depth, targetDepth, flight}
  biteTimer: 0,
  nibbleAt: 0,
  biteWindow: 0,
  hookedSpecies: null,
  fight: null,
  lastCatch: null,
  toast: '',
  toastTime: 0,
  swimmers: [],
  particles: [],
  ripples: [],
  time: 0,
  keys: new Set(),
  pointerDown: false,
  birdTimer: 4,
};

function toast(text) {
  state.toast = text;
  state.toastTime = 2.6;
}

function setPhase(phase) {
  state.phase = phase;
  state.phaseTime = 0;
}

function spotSpecies() {
  return SPECIES.filter((s) => s.spots.includes(state.spot.id));
}

function spawnSwimmers() {
  state.swimmers = [];
  const pool = spotSpecies();
  for (let i = 0; i < 9; i++) {
    // weight common species higher for the ambient school
    const weighted = [];
    for (const s of pool) {
      const w = [6, 4, 2.4, 1.2, 0.5][s.rarity];
      for (let k = 0; k < w * 2; k++) weighted.push(s);
    }
    const species = weighted[Math.floor(rng() * weighted.length)];
    state.swimmers.push(makeSwimmer(species, rng, VIEW));
  }
}

function pickBiteSpecies(depth) {
  const baitLvl = state.gear.bait;
  const candidates = spotSpecies().map((s) => {
    const inBand = depth >= s.depth[0] - 0.08 && depth <= s.depth[1] + 0.08;
    let w = [10, 6.5, 3.4, 1.5, 0.45][s.rarity];
    if (!inBand) w *= 0.12;
    if (s.rarity >= 2) w *= state.weather.rare * (1 + baitLvl * 0.14);
    if (state.hour < 7 || state.hour > 17.5) w *= s.rarity >= 2 ? 1.5 : 1; // dawn/dusk feed
    return { s, w };
  });
  const total = candidates.reduce((a, c) => a + c.w, 0);
  let roll = rng() * total;
  for (const c of candidates) {
    roll -= c.w;
    if (roll <= 0) return c.s;
  }
  return candidates[0].s;
}

function advanceClock(minutes) {
  state.hour += minutes / 60;
  state.weatherClock += minutes;
  if (state.weatherClock > 150) {
    state.weatherClock = 0;
    rollWeather();
  }
}

function rollWeather() {
  if (state.hour >= 17.5 && rng() < 0.65) {
    state.weather = WEATHERS[3]; // golden hour
  } else {
    const pool = [WEATHERS[0], WEATHERS[0], WEATHERS[1], WEATHERS[1], WEATHERS[2]];
    state.weather = pool[Math.floor(rng() * pool.length)];
  }
  toast(`Weather: ${state.weather.name}`);
}

// ---- cast / bite / fight flow ----
function startCharge() {
  if (state.phase !== 'idle') return;
  state.power = 0;
  state.powerDir = 1;
  setPhase('charging');
}

function releaseCast() {
  if (state.phase !== 'charging') return;
  const rodBoost = 1 + state.gear.rod * 0.05;
  const targetX = Math.min(1205, 440 + state.power * 730 * rodBoost);
  state.lure = {
    x: 470, y: 150, depth: 0, targetDepth: Math.min(0.35, state.spot.depthMax),
    flight: 0, fromX: 470, fromY: 150, toX: targetX,
  };
  state.castSwing = 1;
  setPhase('casting');
  sfx.cast();
  advanceClock(CAST_MINUTES);
}

function lureY() {
  return VIEW.waterY + 24 + state.lure.depth * (VIEW.h - VIEW.waterY - 84);
}

function scheduleBite() {
  const baitMul = 1 + state.gear.bait * 0.18;
  const wait = rand(2.6, 6.2) / (state.weather.bite * baitMul);
  state.biteTimer = wait;
  state.nibbleAt = wait * rand(0.45, 0.7);
}

function strike() {
  if (state.phase !== 'bite') return;
  const perfect = state.biteWindow > 0.55;
  const species = state.hookedSpecies;
  const kg = species.minKg + Math.pow(rng(), 1.5) * (species.maxKg - species.minKg);
  state.fight = {
    species,
    kg,
    x: state.lure.x,
    y: lureY(),
    distance: 0.45 + (state.lure.x - 440) / 765 * 0.5,
    tension: perfect ? 0.3 : 0.45,
    reeling: false,
    surging: false,
    surgeWarn: 0,
    surgeTimer: rand(1.6, 3.2),
    slackTime: 0,
    wag: 0,
    perfect,
  };
  setPhase('fight');
  sfx.hook();
  splash(state.lure.x, VIEW.waterY, 16);
  toast(perfect ? 'Perfect strike!' : 'Hooked!');
}

function endFight(caught) {
  const f = state.fight;
  state.fight = null;
  state.lure = null;
  advanceClock(6);
  if (caught) {
    const sizeT = (f.kg - f.species.minKg) / Math.max(0.01, f.species.maxKg - f.species.minKg);
    const streakBonus = 1 + Math.min(state.streak, 10) * 0.04;
    const value = Math.max(2, Math.round(
      f.species.baseValue * (0.55 + sizeT * 1.5) * (1 + state.gear.creel * 0.15) * streakBonus,
    ));
    const isNew = !state.journal.has(f.species.id);
    state.journal.add(f.species.id);
    const entry = {
      species: f.species, kg: f.kg, value,
      cm: Math.round(14 + Math.pow(f.kg, 0.42) * 26),
      isNew,
    };
    state.lastCatch = entry;
    state.log.push(entry);
    state.coins += value;
    state.dayWorth += value;
    state.catchesToday += 1;
    state.streak += 1;
    setPhase('caught');
    sfx.catchFish(f.species.rarity);
    setTimeout(() => sfx.coin(), 260);
    sparkle(300, VIEW.waterY - 90, 26);
  } else {
    state.streak = 0;
    setPhase('escaped');
  }
  spawnSwimmers();
}

function afterResolution() {
  if (state.hour >= DAY_END) {
    setPhase('dayend');
    sfx.dayEnd();
  } else {
    setPhase('idle');
  }
}

function nextDay() {
  state.day += 1;
  state.hour = DAY_START;
  state.dayWorth = 0;
  state.catchesToday = 0;
  state.log = [];
  state.streak = 0;
  state.weather = WEATHERS[0];
  state.weatherClock = 0;
  spawnSwimmers();
  setPhase('idle');
  toast(`Day ${state.day} — first light`);
}

// ---- particles ----
function splash(x, y, n) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x, y, vx: rand(-70, 70), vy: rand(-190, -60),
      life: rand(0.35, 0.7), maxLife: 0.7, r: rand(1.6, 3.6),
      color: 'rgba(220,245,255,', gravity: 520,
    });
  }
  state.ripples.push({ x, y: VIEW.waterY + 4, r: 6, alpha: 0.75 });
}

function sparkle(x, y, n) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x: x + rand(-60, 60), y: y + rand(-40, 30),
      vx: rand(-26, 26), vy: rand(-70, -18),
      life: rand(0.5, 1.1), maxLife: 1.1, r: rand(1.8, 3.4),
      color: 'rgba(255,217,122,', gravity: -30,
    });
  }
}

function bubbles(x, y, n) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x: x + rand(-14, 14), y: y + rand(-6, 10),
      vx: rand(-8, 8), vy: rand(-46, -22),
      life: rand(0.6, 1.3), maxLife: 1.3, r: rand(1.4, 3),
      color: 'rgba(210,240,255,', gravity: -60,
    });
  }
}

// ---- update ----
function update(dt) {
  state.time += dt;
  state.phaseTime += dt;
  if (state.toastTime > 0) state.toastTime -= dt;
  state.castSwing *= Math.pow(0.02, dt); // ease back to rest
  if (Math.abs(state.castSwing) < 0.01) state.castSwing = 0;

  state.birdTimer -= dt;
  if (state.birdTimer <= 0) {
    state.birdTimer = rand(5, 13);
    if (state.phase !== 'title') sfx.bird();
  }

  updateSwimmers(dt);
  updateParticles(dt);

  if (state.phase === 'charging') {
    state.power += state.powerDir * dt / 1.15;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
    state.castSwing = -0.55 - state.power * 0.3;
  }

  if (state.phase === 'casting' && state.lure) {
    const l = state.lure;
    l.flight += dt / 0.95;
    const t = Math.min(1, l.flight);
    l.x = l.fromX + (l.toX - l.fromX) * t;
    const arc = Math.sin(t * Math.PI) * 190;
    l.y = l.fromY + (VIEW.waterY - l.fromY) * t - arc;
    if (t >= 1) {
      l.y = VIEW.waterY;
      setPhase('waiting');
      sfx.splash();
      splash(l.x, VIEW.waterY, 13);
      scheduleBite();
    }
  }

  if (state.phase === 'waiting' && state.lure) {
    const l = state.lure;
    if (state.keys.has('KeyW') || state.keys.has('ArrowUp')) l.targetDepth -= dt * 0.45;
    if (state.keys.has('KeyS') || state.keys.has('ArrowDown')) l.targetDepth += dt * 0.45;
    l.targetDepth = Math.max(0.02, Math.min(state.spot.depthMax, l.targetDepth));
    l.depth += (l.targetDepth - l.depth) * Math.min(1, dt * 2.4);
    state.biteTimer -= dt;
    if (state.biteTimer <= state.nibbleAt && state.nibbleAt > 0) {
      state.nibbleAt = -1;
      sfx.nibble();
      state.ripples.push({ x: l.x, y: VIEW.waterY + 4, r: 4, alpha: 0.6 });
      toast('A nibble… wait for the dip');
    }
    if (state.biteTimer <= 0) {
      state.hookedSpecies = pickBiteSpecies(l.depth);
      state.biteWindow = 0.9;
      setPhase('bite');
      sfx.bite();
      splash(l.x, VIEW.waterY, 10);
    }
  }

  if (state.phase === 'bite') {
    state.biteWindow -= dt;
    if (state.biteWindow <= 0) {
      // missed: fish spits the lure, wait again briefly
      toast('Too slow — it spat the lure');
      sfx.escape();
      state.streak = 0;
      setPhase('waiting');
      scheduleBite();
      state.biteTimer *= 0.6;
    }
  }

  if (state.phase === 'fight' && state.fight) updateFight(dt);
}

function updateFight(dt) {
  const f = state.fight;
  f.wag += dt * (f.surging ? 17 : 10);
  if (state.stagedShot) return; // screenshot staging holds the moment
  f.reeling = state.pointerDown || state.keys.has('Space');

  // surge cycle: warn (shake) then surge
  f.surgeTimer -= dt;
  if (!f.surging && f.surgeWarn <= 0 && f.surgeTimer <= 0.45) f.surgeWarn = 0.45;
  if (f.surgeWarn > 0) {
    f.surgeWarn -= dt;
    if (f.surgeWarn <= 0) {
      f.surging = true;
      f.surgeTimer = rand(0.85, 1.35);
      sfx.surge();
      bubbles(f.x, f.y, 8);
    }
  } else if (f.surging && f.surgeTimer <= 0) {
    f.surging = false;
    f.surgeTimer = rand(1.9, 3.6) / f.species.fight;
  }

  const lineMul = 1 + state.gear.line * 0.22;
  if (f.reeling) {
    const reelRate = 0.105 * (1 + state.gear.rod * 0.1) / Math.sqrt(f.species.fight);
    f.distance -= reelRate * (f.surging ? 0.22 : 1) * dt;
    f.tension += ((f.surging ? 0.62 : 0.15) * f.species.fight / lineMul) * dt;
    if (Math.random() < dt * 14) sfx.reelTick();
  } else {
    f.tension -= 0.42 * dt;
    f.distance += (f.surging ? 0.045 : 0.011) * f.species.fight * dt;
  }
  f.tension = Math.max(0, f.tension);

  // fish position follows distance: dock at x=350, far water 1180
  const targetX = 352 + f.distance * 800;
  f.x += (targetX - f.x) * Math.min(1, dt * 3.2);
  const targetY = VIEW.waterY + 60 + (f.species.depth[0] + f.species.depth[1]) / 2 * 300
    + Math.sin(state.time * 2.1) * 16 - (1 - f.distance) * 60;
  f.y += (Math.min(VIEW.h - 90, targetY) - f.y) * Math.min(1, dt * 2.4);
  if (Math.random() < dt * (f.surging ? 9 : 3)) bubbles(f.x - 30, f.y, 1);
  if (f.y < VIEW.waterY + 70 && Math.random() < dt * 5) splash(f.x, VIEW.waterY, 4);

  if (f.tension >= 1) {
    toast('The line snapped!');
    sfx.snap();
    splash(f.x, VIEW.waterY, 18);
    endFight(false);
    return;
  }
  if (f.distance >= 1.08) {
    toast('It ran to deep water and shook free');
    sfx.escape();
    endFight(false);
    return;
  }
  if (f.distance <= 0.03) {
    splash(360, VIEW.waterY, 22);
    endFight(true);
  }
}

function updateSwimmers(dt) {
  for (const sw of state.swimmers) {
    sw.phase += dt * (3.2 + sw.speed * 0.06);
    sw.bobPhase += dt * 1.4;
    // curiosity: nearest fish drifts toward a waiting lure
    let attracted = false;
    if ((state.phase === 'waiting' || state.phase === 'bite') && state.lure) {
      const dx = state.lure.x - sw.x;
      const depthGap = Math.abs(sw.depth - state.lure.depth);
      if (Math.abs(dx) < 330 && depthGap < 0.3) {
        attracted = true;
        sw.dir = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) > 56) sw.x += Math.sign(dx) * dt * (26 + sw.speed * 0.5);
        sw.depth += (state.lure.depth - sw.depth) * dt * 0.7;
      }
    }
    if (!attracted) {
      sw.x += sw.dir * sw.speed * dt;
      if (sw.x > VIEW.w - 70) sw.dir = -1;
      if (sw.x < 372) sw.dir = 1;
    }
  }
}

function updateParticles(dt) {
  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const r of state.ripples) {
    r.r += dt * 46;
    r.alpha -= dt * 0.55;
  }
  state.ripples = state.ripples.filter((r) => r.alpha > 0);
  if (state.weather.id === 'rain' && Math.random() < dt * 7) {
    state.ripples.push({
      x: rand(360, VIEW.w - 30), y: VIEW.waterY + rand(2, 16), r: 3, alpha: 0.4,
    });
  }
}

// ---- drawing the line, lure and bobber ----
function drawLineAndLure(rodTip) {
  const l = state.lure;
  if (!l) return;
  ctx.lineCap = 'round';
  if (state.phase === 'casting') {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(rodTip.tipX, rodTip.tipY);
    ctx.quadraticCurveTo((rodTip.tipX + l.x) / 2, Math.min(rodTip.tipY, l.y) - 46, l.x, l.y);
    ctx.stroke();
    drawLure(l.x, l.y, state.time);
    return;
  }
  if (state.phase === 'waiting' || state.phase === 'bite') {
    const bobY = VIEW.waterY + Math.sin(state.time * 2.6) * 2.4
      + (state.phase === 'bite' ? 13 : 0)
      + (state.nibbleAt === -1 && state.biteTimer < 1.1 ? Math.sin(state.time * 14) * 2.6 : 0);
    // line: rod tip -> bobber (gentle sag), bobber -> lure (straight)
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(rodTip.tipX, rodTip.tipY);
    ctx.quadraticCurveTo((rodTip.tipX + l.x) / 2, Math.max(rodTip.tipY, bobY) + 34, l.x, bobY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(230,248,255,0.65)';
    ctx.beginPath();
    ctx.moveTo(l.x, bobY + 4);
    ctx.lineTo(l.x, lureY());
    ctx.stroke();
    drawBobber(l.x, bobY, state.phase === 'bite');
    drawLure(l.x, lureY(), state.time);
    if (state.phase === 'bite') {
      ctx.fillStyle = '#ff5a3c';
      ctx.font = '800 44px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      const bounce = Math.abs(Math.sin(state.time * 10)) * 8;
      ctx.fillText('!', l.x, bobY - 34 - bounce);
    }
    // depth marker
    ctx.fillStyle = 'rgba(235,248,255,0.75)';
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`lure ${(l.depth * 9).toFixed(1)} m`, l.x + 14, lureY() + 4);
  }
}

function drawBobber(x, y, dipped) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(state.time * 2.6) * 0.14);
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath();
  ctx.arc(0, 2, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d84f35';
  ctx.beginPath();
  ctx.arc(0, 0, 8.5, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-1.6, -17, 3.2, 10);
  ctx.fillStyle = dipped ? '#ff5a3c' : '#ffd97a';
  ctx.beginPath();
  ctx.arc(0, -18, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLure(x, y, time) {
  const sway = Math.sin(time * 3.1) * 0.3;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 4.6, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d84f35';
  ctx.beginPath();
  ctx.arc(-4, -3, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8eef2';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(6, 5, 4.6, 0.4, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
  const glow = ctx.createRadialGradient(x, y, 1, x, y, 26);
  glow.addColorStop(0, 'rgba(255,220,140,0.4)');
  glow.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 26, y - 26, 52, 52);
}

function drawFightLine(rodTip) {
  const f = state.fight;
  if (!f) return;
  const mouthX = f.x - fishLengthPx(f.species, f.kg) * 1.34 * 0.52;
  const jitter = f.tension > 0.72 ? Math.sin(state.time * 46) * 2.2 : 0;
  ctx.strokeStyle = f.tension > 0.8 ? 'rgba(255,110,80,0.95)' : 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 1.8 + f.tension * 1.2;
  ctx.beginPath();
  ctx.moveTo(rodTip.tipX, rodTip.tipY);
  const sag = (1 - f.tension) * 52;
  ctx.quadraticCurveTo(
    (rodTip.tipX + mouthX) / 2, (rodTip.tipY + f.y) / 2 + sag + jitter,
    mouthX, f.y,
  );
  ctx.stroke();
  drawLure(mouthX, f.y, state.time);
}

// ---- render ----
function render() {
  state.buttons = [];
  drawSky(ctx, state.hour, state.weather.id, state.time);
  drawWater(ctx, state.spot, state.hour, state.weather.id, state.time);
  drawBoat(ctx, state.time);

  // free-swimming fish (behind reeds, in the water)
  for (const sw of state.swimmers) {
    const y = swimmerY(sw, VIEW);
    const size = fishLengthPx(sw.species, sw.kg) * 0.92;
    drawFish(ctx, sw.species, sw.x, y, size, sw.dir, sw.phase, { alpha: 0.94 });
  }

  // hooked fish, bigger and thrashing
  if (state.fight) {
    const f = state.fight;
    const shake = f.surgeWarn > 0 ? Math.sin(state.time * 40) * 3 : 0;
    drawFish(ctx, f.species, f.x + shake, f.y,
      fishLengthPx(f.species, f.kg) * 1.34, -1, f.wag, { hooked: true });
  }

  drawReedsAndLilies(ctx, state.spot, state.time);
  const deckY = drawDock(ctx, state.time);
  const rodBend = state.phase === 'fight' && state.fight
    ? 0.25 + state.fight.tension * 0.75
    : state.phase === 'charging' ? 0.3 : 0.08;
  const rodTip = drawAngler(ctx, deckY, rodBend, state.castSwing, state.time);

  drawLineAndLure(rodTip);
  drawFightLine(rodTip);

  // ripples + particles
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(235,250,255,${Math.max(0, r.alpha)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of state.particles) {
    ctx.fillStyle = `${p.color}${Math.max(0, p.life / p.maxLife)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (state.weather.id === 'rain') drawRain(ctx, state.time);

  if (state.phase !== 'title') drawHud(ctx, state);
  if (state.phase === 'charging') drawPowerMeter(ctx, state.power);
  if (state.phase === 'fight') drawFightBars(ctx, state);
  if (state.panelOpen && state.phase !== 'title') drawLogShopPanel(ctx, state, state.time);
  if (state.phase === 'caught') drawCatchCard(ctx, state, state.time);
  if (state.phase === 'title') drawTitle(ctx, state, state.time);
  if (state.phase === 'dayend') drawDayEnd(ctx, state);
  drawToast(ctx, state);
}

// ---- input ----
function pressAction() {
  ensureAudio();
  startAmbient();
  if (state.phase === 'title') {
    setPhase('idle');
    toast('Day 1 — first light. Hold to cast!');
    return;
  }
  if (state.phase === 'dayend') { nextDay(); return; }
  if (state.phase === 'caught' || state.phase === 'escaped') { afterResolution(); return; }
  if (state.phase === 'bite') { strike(); return; }
  if (state.phase === 'idle') startCharge();
}

function releaseAction() {
  if (state.phase === 'charging') releaseCast();
}

function buyGear(gearId) {
  const gear = GEAR.find((g) => g.id === gearId);
  const lvl = state.gear[gearId];
  if (!gear || lvl >= gear.max) return;
  const price = gear.prices[lvl + 1];
  if (state.coins < price) {
    sfx.denied();
    toast(`Need ${price} coins for ${gear.tiers[lvl + 1]}`);
    return;
  }
  state.coins -= price;
  state.gear[gearId] += 1;
  sfx.buy();
  toast(`${gear.name} upgraded: ${gear.tiers[lvl + 1]}`);
}

function changeSpot(spotId) {
  if (state.phase === 'fight' || state.phase === 'casting') return;
  if (state.spot.id === spotId) return;
  state.spot = spotById(spotId);
  state.lure = null;
  if (['waiting', 'bite', 'charging'].includes(state.phase)) setPhase('idle');
  spawnSwimmers();
  advanceClock(10);
  sfx.click();
  toast(`${state.spot.name} — ${state.spot.note}`);
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.w / rect.width),
    y: (event.clientY - rect.top) * (VIEW.h / rect.height),
  };
}

canvas.addEventListener('pointerdown', (event) => {
  const pos = canvasPos(event);
  for (const b of state.buttons) {
    if (pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h) {
      ensureAudio();
      if (b.id === 'panel') { state.panelOpen = !state.panelOpen; sfx.click(); }
      else if (b.id.startsWith('spot:')) changeSpot(b.id.slice(5));
      else if (b.id.startsWith('buy:')) buyGear(b.id.slice(4));
      return;
    }
  }
  state.pointerDown = true;
  pressAction();
});
window.addEventListener('pointerup', () => {
  if (state.pointerDown) releaseAction();
  state.pointerDown = false;
});

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
  if (event.repeat) return;
  state.keys.add(event.code);
  ensureAudio();
  if (event.code === 'Space') pressAction();
  if (event.code === 'Digit1') changeSpot('reeds');
  if (event.code === 'Digit2') changeSpot('open');
  if (event.code === 'Digit3') changeSpot('channel');
  if (event.code === 'Tab' || event.code === 'KeyB' || event.code === 'KeyL') {
    event.preventDefault();
    state.panelOpen = !state.panelOpen;
    sfx.click();
  }
  if (event.code === 'KeyM') toast(toggleMute() ? 'Sound off' : 'Sound on');
  if (event.code === 'Escape') state.panelOpen = false;
});
window.addEventListener('keyup', (event) => {
  state.keys.delete(event.code);
  if (event.code === 'Space') releaseAction();
});

// ---- screenshot staging (?shot=...) — real game states, populated ----
function stageShot(name) {
  state.hour = 6.4;
  state.weather = WEATHERS[1];
  state.coins = 186;
  state.dayWorth = 214;
  state.catchesToday = 5;
  state.streak = 3;
  state.gear = { rod: 1, line: 1, bait: 1, creel: 0 };
  const mk = (id, kg, value) => ({
    species: speciesById(id), kg, value,
    cm: Math.round(14 + Math.pow(kg, 0.42) * 26), isNew: false,
  });
  state.log = [
    mk('ember-perch', 1.24, 31), mk('silver-darter', 0.92, 24),
    mk('mossback-carp', 3.86, 52), mk('crown-trout', 2.41, 71),
    mk('reed-pike', 2.05, 36),
  ];
  state.journal = new Set(['ember-perch', 'silver-darter', 'mossback-carp', 'crown-trout', 'reed-pike', 'glass-minnow']);
  spawnSwimmers();

  if (name === 'cast') {
    state.spot = spotById('open');
    spawnSwimmers();
    setPhase('waiting');
    state.lure = { x: 858, y: VIEW.waterY, depth: 0.34, targetDepth: 0.34, flight: 1 };
    state.biteTimer = 3.2;
    state.nibbleAt = -1;
    toast('A nibble… wait for the dip');
  } else if (name === 'fight') {
    state.spot = spotById('channel');
    state.hour = 7.1;
    spawnSwimmers();
    const species = speciesById('lantern-eel');
    state.fight = {
      species, kg: 2.7, x: 772, y: 498, distance: 0.53, tension: 0.68,
      reeling: false, surging: true, surgeWarn: 0, surgeTimer: 1.1,
      slackTime: 0, wag: 2.2, perfect: true,
    };
    state.stagedShot = true;
    setPhase('fight');
  } else if (name === 'catch') {
    state.spot = spotById('open');
    spawnSwimmers();
    state.lastCatch = { ...mk('moon-koi', 4.18, 168), isNew: true };
    state.log.push(state.lastCatch);
    state.journal.add('moon-koi');
    state.catchesToday = 6;
    state.dayWorth = 382;
    state.coins = 354;
    setPhase('caught');
    state.phaseTime = 1;
  } else if (name === 'log') {
    state.spot = spotById('reeds');
    state.hour = 17.9;
    state.weather = WEATHERS[3];
    spawnSwimmers();
    state.panelOpen = true;
    setPhase('waiting');
    state.lure = { x: 640, y: VIEW.waterY, depth: 0.28, targetDepth: 0.28, flight: 1 };
    state.biteTimer = 4;
    state.nibbleAt = 2;
  } else if (name === 'title') {
    setPhase('title');
  }
}

// ---- boot ----
spawnSwimmers();
const shot = params.get('shot');
if (shot) stageShot(shot);

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// exposed for automated play-testing
window.__dawnline = { state, pressAction, releaseAction, buyGear, changeSpot, isMuted };
