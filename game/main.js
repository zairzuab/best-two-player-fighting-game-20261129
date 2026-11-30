// EMBER CLASH — main loop, keyboard input, stage art and the HUD.
// The canvas is 1280x720 and scales to the window; the HUD, the stage and
// the title/KO screens are all drawn here, the fighters in fighters.js and
// the rules in engine.js.

import { ARENA, ROUND_TIME, SCREEN, newMatch, startRound, step } from './engine.js';
import { FIGHTER_DEFS, drawFighter } from './fighters.js';
import { ensureAudio } from './audio.js';
import { buildShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
let match = shot ? buildShotScene(shot) : newMatch(FIGHTER_DEFS.kala, FIGHTER_DEFS.raka);

const keys = new Set();
let started = false;

const KEYMAP = {
  p1: { left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], block: ['KeyS'], punch: ['KeyF'], kick: ['KeyG'], special: ['KeyH'] },
  p2: { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], block: ['ArrowDown'], punch: ['KeyK'], kick: ['KeyL'], special: ['Comma'] },
};

function readInput() {
  const out = { p1: {}, p2: {} };
  for (const side of ['p1', 'p2']) {
    for (const [action, codes] of Object.entries(KEYMAP[side])) {
      out[side][action] = codes.some((c) => keys.has(c));
    }
  }
  return out;
}

// Punch/kick/special are edge-triggered: holding the key must not repeat
// the attack every frame, so main.js only passes a fresh press once.
const pressed = new Set();
function edgePressed(code) {
  return keys.has(code) && !pressed.has(code);
}
function consumeEdges() {
  for (const code of keys) pressed.add(code);
  for (const code of [...pressed]) if (!keys.has(code)) pressed.delete(code);
}

function startMatch() {
  ensureAudio();
  if (match.screen === SCREEN.TITLE || match.screen === SCREEN.MATCH_END) {
    const fresh = newMatch(FIGHTER_DEFS.kala, FIGHTER_DEFS.raka);
    match = fresh;
    startRound(match);
    started = true;
  }
}

window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  ensureAudio();
  if (e.code === 'Enter') {
    if (match.screen === SCREEN.TITLE || match.screen === SCREEN.MATCH_END) startMatch();
    return;
  }
  keys.add(e.code);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
canvas.addEventListener('mousedown', () => {
  ensureAudio();
  if (match.screen === SCREEN.TITLE || match.screen === SCREEN.MATCH_END) startMatch();
});

function drawStage(time) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.floor);
  sky.addColorStop(0, '#1c1033');
  sky.addColorStop(0.55, '#57244a');
  sky.addColorStop(1, '#a83c2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.floor);
  // Low sun and a smoking volcano on the horizon.
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(1040, 300, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f55';
  ctx.beginPath();
  ctx.arc(1040, 300, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1430';
  ctx.beginPath();
  ctx.moveTo(80, ARENA.floor);
  ctx.lineTo(260, 380);
  ctx.lineTo(440, ARENA.floor);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff7a2f';
  ctx.beginPath();
  ctx.moveTo(232, 408);
  ctx.lineTo(260, 380);
  ctx.lineTo(288, 408);
  ctx.lineTo(272, 404);
  ctx.lineTo(260, 418);
  ctx.lineTo(248, 404);
  ctx.closePath();
  ctx.fill();
  // Distant pines.
  ctx.fillStyle = '#1e2b26';
  for (let x = 520; x < 1240; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.floor);
    ctx.lineTo(x + 14, ARENA.floor - 70);
    ctx.lineTo(x + 28, ARENA.floor);
    ctx.closePath();
    ctx.fill();
  }
  // Stone floor with a centre emblem.
  const floor = ctx.createLinearGradient(0, ARENA.floor, 0, ARENA.height);
  floor.addColorStop(0, '#4a3a32');
  floor.addColorStop(1, '#241a16');
  ctx.fillStyle = floor;
  ctx.fillRect(0, ARENA.floor, ARENA.width, ARENA.height - ARENA.floor);
  ctx.strokeStyle = '#6b564a';
  ctx.lineWidth = 2;
  for (let x = 0; x < ARENA.width; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.floor);
    ctx.lineTo(x - 24, ARENA.height);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, ARENA.floor + 48);
  ctx.lineTo(ARENA.width, ARENA.floor + 48);
  ctx.stroke();
  ctx.strokeStyle = '#ffd23f88';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, ARENA.floor + 48, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd23f88';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦', 640, ARENA.floor + 55);
}

function bar(x, y, w, h, frac, color, flip) {
  ctx.fillStyle = '#120d0bcc';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a2c24';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = color;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  // Low-health pulse.
  if (frac < 0.3) {
    ctx.fillStyle = `rgba(255,60,40,${0.25 + 0.2 * Math.sin(match.time * 0.2)})`;
    ctx.fillRect(x, y, w, h);
  }
}

function drawHud() {
  const m = match;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Names.
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('P1 · KALA', 60, 52);
  ctx.fillStyle = '#7fe3d0';
  ctx.textAlign = 'right';
  ctx.fillText('RAKA · P2', 1220, 52);
  ctx.textAlign = 'left';
  // Health bars.
  bar(60, 62, 480, 26, m.p1.hp / 100, '#ff5a1f', false);
  bar(740, 62, 480, 26, m.p2.hp / 100, '#2fc4d8', true);
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < m.p1.wins ? '#ffd23f' : '#3a2c24';
    ctx.beginPath();
    ctx.arc(72 + i * 26, 106, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < m.p2.wins ? '#ffd23f' : '#3a2c24';
    ctx.beginPath();
    ctx.arc(1208 - i * 26, 106, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  // Meter bars.
  bar(60, 100, 220, 10, m.p1.meter / 100, '#ffd23f', false);
  bar(1000, 100, 220, 10, m.p2.meter / 100, '#ffd23f', true);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#e8dcc8';
  ctx.fillText('METER — H / , for special', 60, 130);
  ctx.textAlign = 'right';
  ctx.fillText('METER — H / , for special', 1220, 130);
  ctx.textAlign = 'left';
  // Timer.
  ctx.fillStyle = '#120d0bcc';
  ctx.beginPath();
  ctx.arc(640, 76, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, m.timer)), 640, 88);
  ctx.textAlign = 'left';
  // Round label.
  ctx.fillStyle = '#e8dcc8';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${m.round} — FIRST TO 2`, 640, 132);
  ctx.textAlign = 'left';
}

function drawParticles() {
  for (const s of match.sparks) {
    ctx.globalAlpha = Math.max(0, s.life / 16);
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
  }
  ctx.globalAlpha = 1;
  for (const w of match.waves) {
    ctx.globalAlpha = Math.max(0.25, w.life / 26);
    ctx.fillStyle = w.color;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, 26, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffffcc';
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const e of match.embers) {
    ctx.globalAlpha = Math.min(0.8, e.life / 120);
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(e.x, e.y, e.size, e.size);
  }
  ctx.globalAlpha = 1;
}

function drawCenterMessage() {
  if (match.messageTimer <= 0 || !match.message) return;
  const big = match.message === 'K.O.!' || match.message === 'TIME UP';
  ctx.textAlign = 'center';
  ctx.font = `bold ${big ? 92 : 54}px sans-serif`;
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1a0d06';
  ctx.strokeText(match.message, 640, 300);
  ctx.fillStyle = match.message === 'K.O.!' ? '#ff3b1f' : '#ffd23f';
  ctx.fillText(match.message, 640, 300);
  ctx.textAlign = 'left';
}

function drawTitle() {
  ctx.fillStyle = 'rgba(12,6,20,0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.font = 'bold 110px sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#1a0d06';
  ctx.strokeText('EMBER CLASH', 640, 210);
  const grad = ctx.createLinearGradient(0, 120, 0, 220);
  grad.addColorStop(0, '#ffd23f');
  grad.addColorStop(1, '#ff5a1f');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 640, 210);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#e8dcc8';
  ctx.fillText('KALA the Ember Fox  ✦  vs  ✦  RAKA the Tide Heron', 640, 262);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('Best of 3 rounds · 60 seconds a round · first to 2 wins', 640, 306);
  // Controls.
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#7fe3d0';
  ctx.fillText('PLAYER 1 — KALA', 400, 380);
  ctx.fillStyle = '#ffb347';
  ctx.fillText('PLAYER 2 — RAKA', 880, 380);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#f4ead8';
  const p1 = ['A / D — move', 'W — jump', 'S — block', 'F — punch', 'G — kick', 'H — special'];
  const p2 = ['← / → — move', '↑ — jump', '↓ — block', 'K — punch', 'L — kick', ', — special'];
  p1.forEach((line, i) => ctx.fillText(line, 400, 412 + i * 28));
  p2.forEach((line, i) => ctx.fillText(line, 880, 412 + i * 28));
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#ffffff';
  const blink = Math.floor(match.time / 30) % 2 === 0;
  if (blink) ctx.fillText('Click or press ENTER to fight', 640, 640);
  ctx.textAlign = 'left';
}

function drawMatchEnd() {
  ctx.fillStyle = 'rgba(12,6,20,0.6)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  const w = match.winner;
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1a0d06';
  ctx.strokeText(`${w ? w.def.name : 'DRAW'} WINS!`, 640, 280);
  ctx.fillStyle = w ? w.def.accent : '#e8dcc8';
  ctx.fillText(`${w ? w.def.name : 'DRAW'} WINS!`, 640, 280);
  ctx.font = '24px sans-serif';
  ctx.fillStyle = '#e8dcc8';
  ctx.fillText(w ? `${w.def.name} ${w.def.title} takes the match ${w.wins}–${w.wins === 2 ? 0 : 1}.` : 'Nobody takes the match.', 640, 330);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#ffffff';
  const blink = Math.floor(match.time / 30) % 2 === 0;
  if (blink) ctx.fillText('Press ENTER to fight again', 640, 420);
  ctx.textAlign = 'left';
}

function render(time) {
  ctx.save();
  if (match.shake > 0) ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  drawStage(time);
  // Fighters stand on the floor line.
  ctx.save();
  ctx.translate(0, ARENA.floor);
  drawFighter(ctx, match.p1, time);
  drawFighter(ctx, match.p2, time);
  ctx.restore();
  drawParticles();
  if (match.screen !== SCREEN.TITLE) drawHud();
  drawCenterMessage();
  if (match.screen === SCREEN.TITLE) drawTitle();
  if (match.screen === SCREEN.MATCH_END) drawMatchEnd();
  ctx.restore();
}

function frame(time) {
  // Edge-triggered attacks: only a fresh key press starts one.
  const input = readInput();
  for (const side of ['p1', 'p2']) {
    for (const action of ['punch', 'kick', 'special']) {
      const codes = KEYMAP[side][action];
      input[side][action] = codes.some((c) => edgePressed(c));
    }
  }
  if (match.screen === SCREEN.FIGHT) step(match, input);
  else {
    // Keep the world alive behind the title and end screens.
    match.time += 1;
    if (match.messageTimer > 0) match.messageTimer -= 1;
    if (match.time % 6 === 0 && match.embers.length < 40) {
      match.embers.push({ x: Math.random() * ARENA.width, y: ARENA.floor, vy: -(0.4 + Math.random() * 0.8), life: 200, size: 2 });
    }
    for (const e of match.embers) { e.y += e.vy; e.life -= 1; }
    match.embers = match.embers.filter((e) => e.life > 0 && e.y > 0);
  }
  consumeEdges();
  render(time);
  statusEl.textContent = `Ember Clash: ${match.screen}, round ${match.round}, Kala ${match.p1.hp} HP, Raka ${match.p2.hp} HP.`;
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
