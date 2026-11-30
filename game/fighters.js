// The two fighters of EMBER CLASH: their stats, their moves, and how they
// are drawn. Every sprite is drawn from canvas shapes here, so the game
// loads no image files. Kala is the ember fox (warm orange, quick and
// light); Raka is the tide heron (cool teal, slower and heavier).

export const MOVE = {
  punch: { damage: 6, range: 62, startup: 3, active: 3, recovery: 9, hitstop: 4, meter: 8, knockback: 2 },
  kick: { damage: 10, range: 92, startup: 6, active: 4, recovery: 16, hitstop: 6, meter: 12, knockback: 5 },
  special: { damage: 18, range: 118, startup: 10, active: 5, recovery: 24, hitstop: 8, meter: -50, knockback: 9 },
};

export const FIGHTER_DEFS = {
  kala: {
    id: 'kala',
    name: 'KALA',
    title: 'the Ember Fox',
    body: '#e8641c',
    dark: '#a83c08',
    light: '#ffb347',
    accent: '#ffd23f',
    speed: 4.6,
    jump: 13.5,
    hp: 100,
  },
  raka: {
    id: 'raka',
    name: 'RAKA',
    title: 'the Tide Heron',
    body: '#1e8fa3',
    dark: '#0d5566',
    light: '#7fe3d0',
    accent: '#b8fff1',
    speed: 3.9,
    jump: 12.5,
    hp: 100,
  },
};

export function makeFighter(def, x, facing) {
  return {
    def,
    x,
    y: 0, // feet offset from the floor; 0 = standing on it
    vx: 0,
    vy: 0,
    facing,
    hp: def.hp,
    meter: 0,
    wins: 0,
    state: 'idle',
    timer: 0,
    attack: null,
    hasHit: false,
    waveSent: false,
    blocking: false,
    walkCycle: Math.random() * 6,
    flash: 0,
  };
}

// Pose helpers: how far a limb is extended, 0..1, from the attack progress.
export function limbReach(f) {
  if (!f.attack) return 0;
  const m = MOVE[f.attack];
  const t = f.timer;
  if (t < m.startup) return t / m.startup;
  if (t < m.startup + m.active) return 1;
  const r = 1 - (t - m.startup - m.active) / m.recovery;
  return Math.max(0, r);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function triangle(ctx, x1, y1, x2, y2, x3, y3, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fill();
}

// Draw Kala the ember fox. Origin at the feet, facing +x. Height ~96px.
export function drawKala(ctx, f, time) {
  const d = f.def;
  const reach = limbReach(f);
  const crouch = f.state === 'block' ? 8 : 0;
  const bob = f.state === 'idle' ? Math.sin(time * 0.004 + f.walkCycle) * 2 : 0;
  const airborne = f.y > 0;
  ctx.save();
  ctx.translate(f.x, -f.y);
  if (f.flash > 0) ctx.globalAlpha = 0.65;
  // Bushy tail, flame-tipped, swaying behind.
  const sway = Math.sin(time * 0.005 + 1) * 6;
  ctx.save();
  ctx.translate(-26, -46 + crouch);
  ctx.rotate(0.5 + sway * 0.01);
  ellipse(ctx, -14, 0, 22, 10, d.body);
  ellipse(ctx, -30, 2, 12, 7, d.light);
  ellipse(ctx, -38, 0, 7, 5, d.accent);
  ctx.restore();
  // Legs.
  const step = f.state === 'walk' ? Math.sin(f.walkCycle * 6) * 6 : 0;
  ctx.fillStyle = d.dark;
  ctx.fillRect(-14 + step, -26 + crouch, 9, 26 - crouch);
  ctx.fillRect(5 - step, -26 + crouch, 9, 26 - crouch);
  // Body.
  ellipse(ctx, 0, -48 + crouch + bob * 0.3, 20, 26, d.body);
  ellipse(ctx, 6, -44 + crouch + bob * 0.3, 12, 18, d.light);
  // Head with big ears.
  const hy = -84 + crouch + bob;
  triangle(ctx, -14, hy - 2, -20, hy - 26, -2, hy - 8, d.body);
  triangle(ctx, 2, hy - 8, 14, hy - 28, 20, hy - 2, d.body);
  triangle(ctx, -13, hy - 6, -17, hy - 20, -5, hy - 10, d.light);
  triangle(ctx, 5, hy - 10, 12, hy - 21, 17, hy - 6, d.light);
  ellipse(ctx, 0, hy + 6, 17, 14, d.body);
  // Snout, nose, eye.
  triangle(ctx, 12, hy + 4, 30, hy + 10, 12, hy + 14, d.light);
  ellipse(ctx, 29, hy + 9, 3, 3, '#1a0d06');
  ctx.fillStyle = '#1a0d06';
  ctx.beginPath();
  ctx.arc(7, hy + 2, 3.2, 0, Math.PI * 2);
  ctx.fill();
  // Arm: punch reaches forward, special charges both paws with ember glow.
  const armY = -56 + crouch + bob * 0.3;
  if (f.attack === 'special') {
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(30 + reach * 14, armY, 10 + reach * 6, 0, Math.PI * 2);
    ctx.fill();
    ellipse(ctx, 24 + reach * 12, armY, 14, 7, d.body);
  } else if (f.attack === 'kick') {
    ctx.fillStyle = d.dark;
    ctx.fillRect(8, -24 + crouch, 16 + reach * 34, 8);
    ellipse(ctx, 24 + reach * 34, -20 + crouch, 6, 5, d.light);
  } else {
    ellipse(ctx, 16 + reach * 30, armY, 15, 7, d.body);
    ellipse(ctx, 28 + reach * 30, armY, 6, 5, d.light);
  }
  // Block guard.
  if (f.state === 'block') {
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(30, -50, 16, -1.2, 1.2);
    ctx.stroke();
  }
  // KO: lying down is handled by the caller rotating the sprite.
  ctx.restore();
}

// Draw Raka the tide heron. Origin at the feet, facing +x. Height ~110px.
export function drawRaka(ctx, f, time) {
  const d = f.def;
  const reach = limbReach(f);
  const crouch = f.state === 'block' ? 10 : 0;
  const bob = f.state === 'idle' ? Math.sin(time * 0.003 + f.walkCycle) * 2 : 0;
  ctx.save();
  ctx.translate(f.x, -f.y);
  if (f.flash > 0) ctx.globalAlpha = 0.65;
  // Long legs.
  const step = f.state === 'walk' ? Math.sin(f.walkCycle * 6) * 7 : 0;
  ctx.strokeStyle = d.dark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-6, -34 + crouch);
  ctx.lineTo(-8 + step, 0);
  ctx.moveTo(8, -34 + crouch);
  ctx.lineTo(10 - step, 0);
  ctx.stroke();
  // Body, teal with a pale belly.
  ellipse(ctx, 0, -56 + crouch + bob * 0.3, 19, 26, d.body);
  ellipse(ctx, 7, -52 + crouch + bob * 0.3, 11, 18, d.light);
  // Wing: jab reaches forward, special sweeps with a tide glow.
  const wingY = -62 + crouch + bob * 0.3;
  if (f.attack === 'special') {
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(28 + reach * 16, wingY, 11 + reach * 6, 0, Math.PI * 2);
    ctx.fill();
    ellipse(ctx, 20 + reach * 14, wingY, 18, 9, d.body);
  } else if (f.attack === 'kick') {
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(6, -30 + crouch);
    ctx.lineTo(22 + reach * 36, -24 + crouch);
    ctx.stroke();
  } else {
    ctx.save();
    ctx.translate(4, wingY);
    ctx.rotate(-0.25 - reach * 0.55);
    ellipse(ctx, 16 + reach * 12, 0, 20, 8, d.dark);
    ctx.restore();
  }
  // Long neck and head.
  const ny = -96 + crouch + bob;
  ctx.strokeStyle = d.body;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(2, -76 + crouch);
  ctx.quadraticCurveTo(14, -88 + crouch, 16, ny + 6);
  ctx.stroke();
  ellipse(ctx, 18, ny, 13, 10, d.body);
  // Crest feathers.
  ctx.strokeStyle = d.accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(8, ny - 6);
  ctx.lineTo(-6, ny - 22);
  ctx.moveTo(12, ny - 8);
  ctx.lineTo(2, ny - 26);
  ctx.stroke();
  // Long beak and eye.
  triangle(ctx, 28, ny - 3, 52, ny + 2, 28, ny + 6, d.accent);
  ctx.fillStyle = '#06222b';
  ctx.beginPath();
  ctx.arc(22, ny - 2, 3.2, 0, Math.PI * 2);
  ctx.fill();
  // Block guard.
  if (f.state === 'block') {
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(32, -56, 17, -1.2, 1.2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFighter(ctx, f, time) {
  ctx.save();
  ctx.translate(f.x, 0);
  ctx.scale(f.facing, 1);
  ctx.translate(-f.x, 0);
  if (f.state === 'ko') {
    // Fallen: rotate the whole sprite onto its back.
    ctx.save();
    ctx.translate(f.x, -8);
    ctx.rotate(f.facing * -Math.PI * 0.48);
    ctx.translate(-f.x, 8);
  }
  if (f.def.id === 'kala') drawKala(ctx, f, time);
  else drawRaka(ctx, f, time);
  if (f.state === 'ko') ctx.restore();
  ctx.restore();
}
