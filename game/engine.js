// The fight engine: match state, movement, combat, hitstop, particles and
// rounds. It knows nothing about the keyboard or the canvas; main.js feeds
// it inputs and asks it to draw the stage and the fighters.

import { MOVE, makeFighter } from './fighters.js';
import { sfx } from './audio.js';

export const ARENA = { width: 1280, height: 720, floor: 620, left: 90, right: 1190 };
export const ROUND_TIME = 60;
const GRAVITY = 0.8;

export const SCREEN = {
  TITLE: 'title',
  FIGHT: 'fight',
  ROUND_END: 'roundEnd',
  MATCH_END: 'matchEnd',
};

export function newMatch(defA, defB) {
  return {
    screen: SCREEN.TITLE,
    p1: makeFighter(defA, 420, 1),
    p2: makeFighter(defB, 860, -1),
    round: 1,
    timer: ROUND_TIME,
    timerAcc: 0,
    hitstop: 0,
    shake: 0,
    sparks: [],
    waves: [],
    embers: [],
    message: '',
    messageTimer: 0,
    winner: null,
    time: 0,
  };
}

export function resetPositions(match) {
  match.p1.x = 420;
  match.p2.x = 860;
  for (const f of [match.p1, match.p2]) {
    f.y = 0;
    f.vx = 0;
    f.vy = 0;
    f.hp = f.def.hp;
    f.meter = Math.min(f.meter, 100);
    f.state = 'idle';
    f.timer = 0;
    f.attack = null;
    f.hasHit = false;
    f.blocking = false;
    f.flash = 0;
  }
  match.timer = ROUND_TIME;
  match.timerAcc = 0;
  match.hitstop = 0;
  match.sparks = [];
  match.waves = [];
  match.winner = null;
}

export function startRound(match) {
  resetPositions(match);
  match.screen = SCREEN.FIGHT;
  match.message = `ROUND ${match.round}`;
  match.messageTimer = 45;
  sfx.round();
}

function startAttack(f, kind) {
  f.attack = kind;
  f.state = kind;
  f.timer = 0;
  f.hasHit = false;
  f.waveSent = false;
  if (kind === 'special') {
    f.meter = Math.max(0, f.meter + MOVE.special.meter);
    sfx.special();
  }
}

function canAct(f) {
  return f.state === 'idle' || f.state === 'walk' || f.state === 'block';
}

function attackHits(att, def) {
  const m = MOVE[att.attack];
  const dx = (def.x - att.x) * att.facing;
  if (dx < -20 || dx > m.range + 40) return false;
  return true;
}

function applyHit(match, att, def) {
  const m = MOVE[att.attack];
  const blocked = def.state === 'block' && def.facing === -att.facing;
  let dmg = m.damage;
  if (blocked) {
    dmg = 1;
    def.hp = Math.max(0, def.hp - dmg);
    def.meter = Math.min(100, def.meter + 6);
    sfx.block();
  } else {
    def.hp = Math.max(0, def.hp - dmg);
    def.flash = 6;
    def.state = 'hit';
    def.timer = 0;
    if (att.attack === 'punch') sfx.punch();
    if (att.attack === 'kick') sfx.kick();
    if (att.attack === 'special') sfx.ko();
  }
  att.meter = Math.min(100, att.meter + m.meter);
  def.vx = att.facing * (blocked ? m.knockback * 0.4 : m.knockback);
  match.hitstop = m.hitstop;
  match.shake = blocked ? 3 : 6;
  spawnSparks(match, def.x + att.facing * 20, -70, att.def.accent, blocked ? 6 : 14);
}

export function spawnSparks(match, x, y, color, n) {
  for (let i = 0; i < n; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const sp = 2 + Math.random() * 5;
    match.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 12 + Math.random() * 10, color, size: 2 + Math.random() * 3 });
  }
}

// One fixed step (60/s). `input` is { p1: {left,right,jump,block,punch,kick,special}, p2: {...} }.
export function step(match, input) {
  match.time += 1;
  if (match.messageTimer > 0) match.messageTimer -= 1;
  if (match.shake > 0) match.shake -= 0.5;
  // Ambient embers drifting up over the stage.
  if (match.time % 6 === 0 && match.embers.length < 40) {
    match.embers.push({ x: Math.random() * ARENA.width, y: ARENA.floor, vy: -(0.4 + Math.random() * 0.8), life: 200 + Math.random() * 100, size: 1 + Math.random() * 2 });
  }
  for (const e of match.embers) { e.y += e.vy; e.life -= 1; }
  match.embers = match.embers.filter((e) => e.life > 0 && e.y > 0);

  if (match.screen !== SCREEN.FIGHT) {
    updateParticles(match);
    return;
  }
  if (match.hitstop > 0) {
    match.hitstop -= 1;
    updateParticles(match);
    return;
  }

  // Round timer.
  match.timerAcc += 1;
  if (match.timerAcc >= 60) {
    match.timerAcc = 0;
    match.timer -= 1;
    if (match.timer <= 0) {
      endRound(match, match.p1.hp === match.p2.hp ? null : (match.p1.hp > match.p2.hp ? match.p1 : match.p2), 'TIME UP');
      return;
    }
  }

  const fighters = [match.p1, match.p2];
  for (let i = 0; i < 2; i += 1) {
    const f = fighters[i];
    const other = fighters[1 - i];
    const inp = i === 0 ? input.p1 : input.p2;
    f.facing = other.x >= f.x ? 1 : -1;
    if (f.flash > 0) f.flash -= 1;

    if (f.state === 'hit') {
      f.timer += 1;
      if (f.timer > 10) { f.state = 'idle'; f.timer = 0; }
    } else if (f.attack) {
      f.timer += 1;
      const m = MOVE[f.attack];
      const total = m.startup + m.active + m.recovery;
      // The special fires a wave at the end of its startup: a real
      // projectile that travels and hurts on contact, so it is useful
      // even when the fighters are not already touching.
      if (f.attack === 'special' && !f.waveSent && f.timer >= m.startup) {
        f.waveSent = true;
        match.waves.push({ x: f.x + f.facing * 40, y: -60, vx: f.facing * 7, color: f.def.accent, life: 40 });
      }
      if (f.attack !== 'special' && !f.hasHit && f.timer >= m.startup && f.timer < m.startup + m.active && attackHits(f, other)) {
        f.hasHit = true;
        applyHit(match, f, other);
      }
      if (f.timer >= total) { f.attack = null; f.state = 'idle'; f.timer = 0; }
    } else if (f.state === 'ko') {
      // Stays down.
    } else {
      // Movement and new actions.
      f.blocking = !!inp.block && f.y === 0;
      f.state = f.blocking ? 'block' : 'idle';
      let move = 0;
      if (inp.left) move -= 1;
      if (inp.right) move += 1;
      if (move !== 0 && !f.blocking) {
        f.x += move * f.def.speed;
        f.state = 'walk';
        f.walkCycle += 0.12;
      }
      if (inp.jump && f.y === 0 && !f.blocking) {
        f.vy = f.def.jump;
        f.y = 1;
        sfx.jump();
      }
      if (inp.punch) startAttack(f, 'punch');
      else if (inp.kick) startAttack(f, 'kick');
      else if (inp.special && f.meter >= 50) startAttack(f, 'special');
    }

    // Gravity and floor.
    if (f.y > 0 || f.vy > 0) {
      f.vy -= GRAVITY;
      f.y += f.vy;
      if (f.y <= 0) { f.y = 0; f.vy = 0; }
    }
    f.x += f.vx;
    f.vx *= 0.8;
    if (Math.abs(f.vx) < 0.1) f.vx = 0;
    f.x = Math.max(ARENA.left, Math.min(ARENA.right, f.x));

    // Fighters never pass through each other.
    const gap = Math.abs(f.x - other.x);
    if (gap < 56 && f.y < 80 && other.y < 80) {
      const push = (56 - gap) / 2;
      if (f.x < other.x) { f.x -= push; other.x += push; }
      else { f.x += push; other.x -= push; }
    }
  }

  // Special waves travel and hit.
  for (const w of match.waves) {
    w.x += w.vx;
    w.life -= 1;
    const target = w.vx > 0 ? match.p2 : match.p1;
    if (Math.abs(w.x - target.x) < 34 && target.state !== 'ko') {
      const blocked = target.state === 'block';
      if (blocked) {
        target.hp = Math.max(0, target.hp - 1);
        target.meter = Math.min(100, target.meter + 6);
        sfx.block();
      } else {
        target.hp = Math.max(0, target.hp - MOVE.special.damage);
        target.flash = 6;
        target.state = 'hit';
        target.timer = 0;
        target.vx = Math.sign(w.vx) * MOVE.special.knockback;
        sfx.kick();
        match.hitstop = 6;
        match.shake = 5;
      }
      spawnSparks(match, w.x, w.y, w.color, 10);
      w.life = 0;
    }
  }
  match.waves = match.waves.filter((w) => w.life > 0 && w.x > 0 && w.x < ARENA.width);

  // KO check.
  if (match.p1.hp <= 0 || match.p2.hp <= 0) {
    const winner = match.p1.hp > 0 ? match.p1 : match.p2;
    const loser = match.p1.hp > 0 ? match.p2 : match.p1;
    loser.state = 'ko';
    loser.timer = 0;
    endRound(match, winner, 'K.O.!');
  }
  updateParticles(match);
}

function updateParticles(match) {
  for (const s of match.sparks) {
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.25;
    s.life -= 1;
  }
  match.sparks = match.sparks.filter((s) => s.life > 0);
}

export function endRound(match, winner, reason) {
  match.screen = SCREEN.ROUND_END;
  match.winner = winner;
  match.message = reason;
  match.messageTimer = 110;
  if (winner) {
    winner.wins += 1;
    if (reason === 'K.O.!') sfx.ko();
  }
  if (!winner || winner.wins >= 2) {
    // Match over (or a drawn round with no winner): settle after the banner.
    setTimeout(() => {
      if (match.screen === SCREEN.ROUND_END) {
        if (winner && winner.wins >= 2) {
          match.screen = SCREEN.MATCH_END;
          sfx.win();
        } else if (!winner) {
          match.round += 1;
          startRound(match);
        } else {
          match.round += 1;
          startRound(match);
        }
      }
    }, 1900);
  } else {
    setTimeout(() => {
      if (match.screen === SCREEN.ROUND_END) {
        match.round += 1;
        startRound(match);
      }
    }, 1900);
  }
}
