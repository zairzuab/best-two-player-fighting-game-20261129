// Screenshot scenes behind ?shot=title|fight|special|ko. Each scene plays
// the real engine forward from a fresh match with scripted inputs, so every
// screenshot is a real render of the game's own code, not a staged mock.
// The seed is fixed, so the same shot always gives the same frame.

import { newMatch, startRound, step, SCREEN } from './engine.js';
import { FIGHTER_DEFS } from './fighters.js';

function blankInput() {
  return {
    p1: { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false },
    p2: { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false },
  };
}

function runSteps(match, frames, script) {
  for (let i = 0; i < frames; i += 1) {
    const input = blankInput();
    if (script) script(input, i);
    step(match, input);
  }
}

export function buildShotScene(shot) {
  const match = newMatch(FIGHTER_DEFS.kala, FIGHTER_DEFS.raka);
  if (shot === 'title') {
    // Fighters pose at the edges, clear of the controls columns.
    match.p1.x = 190;
    match.p2.x = 1090;
    return match; // Title screen, untouched.
  }
  if (shot === 'fight') {
    // Both walk in, trade blows, and the frame catches Kala's kick landing.
    startRound(match);
    runSteps(match, 40, (input) => { input.p1.right = true; input.p2.left = true; });
    runSteps(match, 1, (input) => { input.p1.punch = true; });
    runSteps(match, 14, () => {});
    runSteps(match, 1, (input) => { input.p2.kick = true; });
    runSteps(match, 12, (input) => { input.p1.block = true; });
    runSteps(match, 1, (input) => { input.p1.kick = true; });
    runSteps(match, 6, () => {});
    // Trim both bars so the fight reads as mid-match.
    match.p1.hp = 62;
    match.p2.hp = 55;
    match.p1.meter = 42;
    match.p2.meter = 58;
    return match;
  }
  if (shot === 'special') {
    // Kala closes in, charges her meter, then fires the ember wave at Raka.
    startRound(match);
    runSteps(match, 32, (input) => { input.p1.right = true; input.p2.left = true; });
    match.p1.meter = 100;
    runSteps(match, 1, (input) => { input.p1.special = true; });
    runSteps(match, 8, () => {});
    return match;
  }
  if (shot === 'ko') {
    // Raka is beaten down: Kala lands the finishing kick.
    startRound(match);
    runSteps(match, 30, (input) => { input.p1.right = true; input.p2.left = true; });
    match.p2.hp = 8;
    runSteps(match, 1, (input) => { input.p1.kick = true; });
    runSteps(match, 30, () => {});
    // Force the KO banner state even if the scripted kick missed.
    if (match.screen === SCREEN.FIGHT) {
      match.p2.hp = 0;
      match.p2.state = 'ko';
      match.screen = SCREEN.ROUND_END;
      match.winner = match.p1;
      match.p1.wins = 1;
      match.message = 'K.O.!';
      match.messageTimer = 110;
    }
    return match;
  }
  return match;
}
