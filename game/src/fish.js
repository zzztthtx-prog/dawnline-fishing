// Dawnline fish: procedural painter. Each species in data.js
// names a body shape and markings; this file turns that into a
// swimming fish with a wagging tail, fins and an eye.

const SHAPE_PROFILES = {
  // length/height ratio, back curve, belly curve, tail size
  slim:  { ratio: 3.6, back: 0.42, belly: 0.5, tail: 0.34, head: 0.2 },
  perch: { ratio: 2.4, back: 0.62, belly: 0.58, tail: 0.36, head: 0.24 },
  round: { ratio: 2.1, back: 0.72, belly: 0.78, tail: 0.4, head: 0.22 },
  trout: { ratio: 3.0, back: 0.5, belly: 0.55, tail: 0.38, head: 0.22 },
  pike:  { ratio: 4.2, back: 0.36, belly: 0.42, tail: 0.3, head: 0.3 },
  cat:   { ratio: 2.9, back: 0.55, belly: 0.62, tail: 0.42, head: 0.3 },
  eel:   { ratio: 5.4, back: 0.3, belly: 0.34, tail: 0.2, head: 0.14 },
};

export function fishLengthPx(species, kg) {
  const t = (kg - species.minKg) / Math.max(0.01, species.maxKg - species.minKg);
  return 46 + Math.pow(Math.max(0, Math.min(1, t)), 0.6) * 96;
}

// Draw a fish centred at (x, y), facing +x when dir=1.
// size is body length in px; wag is tail phase in radians.
export function drawFish(ctx, species, x, y, size, dir, wag, opts = {}) {
  const p = SHAPE_PROFILES[species.shape] || SHAPE_PROFILES.slim;
  const L = size;
  const H = L / p.ratio;
  const alpha = opts.alpha ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  if (opts.rotate) ctx.rotate(opts.rotate);

  const tailWag = Math.sin(wag) * H * 0.32;
  const bodyBend = Math.sin(wag - 0.7) * H * 0.1;

  // tail fin (forked, wagging)
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, bodyBend);
  ctx.quadraticCurveTo(-L * (0.42 + p.tail * 0.7), -H * 0.55 + tailWag,
    -L * (0.42 + p.tail), -H * 0.72 + tailWag);
  ctx.quadraticCurveTo(-L * (0.42 + p.tail * 0.55), tailWag * 0.7,
    -L * (0.42 + p.tail), H * 0.72 + tailWag);
  ctx.quadraticCurveTo(-L * (0.42 + p.tail * 0.7), H * 0.55 + tailWag,
    -L * 0.42, bodyBend);
  ctx.closePath();
  ctx.fill();

  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -H * p.back * 0.92);
  ctx.quadraticCurveTo(L * 0.02, -H * (p.back + 0.42), L * 0.22, -H * p.back * 0.9);
  ctx.quadraticCurveTo(L * 0.0, -H * p.back * 0.72, -L * 0.18, -H * p.back * 0.92);
  ctx.closePath();
  ctx.fill();

  // body: back curve, belly curve, blunt head
  const grad = ctx.createLinearGradient(0, -H * 0.7, 0, H * 0.7);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.46, bodyBend);
  ctx.quadraticCurveTo(-L * 0.1, -H * p.back * 1.25, L * (0.5 - p.head), -H * p.back * 0.86);
  ctx.quadraticCurveTo(L * 0.52, -H * 0.18, L * 0.52, 0);
  ctx.quadraticCurveTo(L * 0.52, H * 0.22, L * (0.5 - p.head), H * p.belly * 0.8);
  ctx.quadraticCurveTo(-L * 0.08, H * p.belly * 1.2, -L * 0.46, bodyBend);
  ctx.closePath();
  ctx.fill();

  // markings, clipped to the body
  ctx.save();
  ctx.clip();
  drawMarkings(ctx, species, L, H, wag);
  // soft top light
  const sheen = ctx.createLinearGradient(0, -H * 0.8, 0, H * 0.2);
  sheen.addColorStop(0, 'rgba(255,255,255,0.34)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-L * 0.55, -H * 0.85, L * 1.15, H * 1.05);
  ctx.restore();

  // pectoral fin, flapping
  const flap = Math.sin(wag * 1.6) * 0.35;
  ctx.fillStyle = species.fin;
  ctx.save();
  ctx.translate(L * 0.18, H * 0.28);
  ctx.rotate(0.7 + flap);
  ctx.beginPath();
  ctx.ellipse(-L * 0.09, 0, L * 0.11, H * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // gill curve
  ctx.strokeStyle = 'rgba(20,40,50,0.28)';
  ctx.lineWidth = Math.max(1, H * 0.045);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, H * 0.52, -1.05, 1.05);
  ctx.stroke();

  // catfish whiskers
  if (species.shape === 'cat') {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = Math.max(1.2, H * 0.05);
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.5, H * 0.08 * s);
      ctx.quadraticCurveTo(L * 0.72, H * 0.3 * s + Math.sin(wag) * 2,
        L * 0.86, H * 0.52 * s);
      ctx.stroke();
    }
  }

  // eye
  const eyeR = Math.max(2, H * 0.11);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(L * 0.38, -H * 0.16, eyeR * 1.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14242e';
  ctx.beginPath();
  ctx.arc(L * 0.39, -H * 0.16, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(L * 0.39 + eyeR * 0.35, -H * 0.16 - eyeR * 0.35, eyeR * 0.34, 0, Math.PI * 2);
  ctx.fill();

  // mouth
  ctx.strokeStyle = 'rgba(20,40,50,0.45)';
  ctx.lineWidth = Math.max(1, H * 0.04);
  ctx.beginPath();
  if (opts.hooked) {
    ctx.arc(L * 0.5, H * 0.05, H * 0.12, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(90,30,30,0.55)';
    ctx.fill();
  } else {
    ctx.arc(L * 0.47, H * 0.04, H * 0.14, 0.25, 1.5);
    ctx.stroke();
  }

  ctx.restore();
}

function drawMarkings(ctx, species, L, H, wag) {
  ctx.fillStyle = species.markColor;
  ctx.strokeStyle = species.markColor;
  if (species.mark === 'bars') {
    ctx.globalAlpha *= 0.75;
    for (let i = 0; i < 5; i++) {
      const bx = -L * 0.34 + i * L * 0.17;
      ctx.beginPath();
      ctx.moveTo(bx, -H * 0.85);
      ctx.quadraticCurveTo(bx + L * 0.05, 0, bx - L * 0.02, H * 0.85);
      ctx.lineTo(bx + L * 0.07, H * 0.85);
      ctx.quadraticCurveTo(bx + L * 0.12, 0, bx + L * 0.09, -H * 0.85);
      ctx.closePath();
      ctx.fill();
    }
  } else if (species.mark === 'stripe') {
    ctx.globalAlpha *= 0.8;
    ctx.beginPath();
    ctx.moveTo(-L * 0.5, -H * 0.05);
    ctx.quadraticCurveTo(0, -H * 0.22, L * 0.52, -H * 0.08);
    ctx.lineTo(L * 0.52, H * 0.12);
    ctx.quadraticCurveTo(0, H * 0.02, -L * 0.5, H * 0.16);
    ctx.closePath();
    ctx.fill();
  } else if (species.mark === 'spots') {
    ctx.globalAlpha *= 0.85;
    const spots = [
      [-0.32, -0.3], [-0.16, 0.08], [-0.02, -0.38], [0.08, 0.22], [0.2, -0.18],
      [-0.26, 0.34], [0.3, 0.3], [-0.4, 0.05], [0.14, -0.44], [-0.08, -0.05],
    ];
    for (const [sx, sy] of spots) {
      ctx.beginPath();
      ctx.arc(sx * L, sy * H, H * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.mark === 'scales') {
    ctx.globalAlpha *= 0.4;
    ctx.lineWidth = Math.max(1, H * 0.035);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        const cx = -L * 0.4 + col * L * 0.13 + (row % 2) * L * 0.06;
        const cy = -H * 0.45 + row * H * 0.3;
        ctx.beginPath();
        ctx.arc(cx, cy, H * 0.17, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (species.mark === 'patch') {
    ctx.globalAlpha *= 0.92;
    ctx.beginPath();
    ctx.ellipse(-L * 0.02, -H * 0.12, L * 0.17, H * 0.52, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(L * 0.34, -H * 0.3, L * 0.07, H * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (species.mark === 'glow') {
    const pulse = 0.72 + Math.sin(wag * 0.9) * 0.28;
    ctx.globalAlpha *= pulse;
    for (let i = 0; i < 7; i++) {
      const gx = -L * 0.4 + i * L * 0.13;
      const glow = ctx.createRadialGradient(gx, H * 0.18, 0, gx, H * 0.18, H * 0.34);
      glow.addColorStop(0, 'rgba(255,233,163,0.95)');
      glow.addColorStop(1, 'rgba(255,233,163,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(gx, H * 0.18, H * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// A free-swimming fish in the lake. Depth is 0..1 of the water column.
export function makeSwimmer(species, rng, view) {
  const depth = species.depth[0] + rng() * (species.depth[1] - species.depth[0]);
  const dir = rng() < 0.5 ? 1 : -1;
  return {
    species,
    kg: species.minKg + Math.pow(rng(), 1.6) * (species.maxKg - species.minKg),
    x: 380 + rng() * (view.w - 460),
    depth,
    dir,
    speed: 14 + rng() * 26,
    phase: rng() * Math.PI * 2,
    bobPhase: rng() * Math.PI * 2,
    state: 'cruise', // cruise | approach | nibble | hooked | flee
    interest: 0,
  };
}

export function swimmerY(sw, view) {
  return view.waterY + 26 + sw.depth * (view.h - view.waterY - 70)
    + Math.sin(sw.bobPhase) * 5;
}
