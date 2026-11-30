[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/zairzuab/best-two-player-fighting-game-20261129/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/zairzuab/best-two-player-fighting-game-20261129/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# EMBER CLASH

A two-player fighting game for the make.fun bounty
`best-two-player-fighting-game-20261129-1200`.

Kala the Ember Fox (orange, quick) fights Raka the Tide Heron (teal,
heavy) in a dusk arena under a volcano. Best of 3 rounds, 60 seconds a
round, first to 2 round wins takes the match.

## Controls — one keyboard, two players

| Player 1 — Kala | Player 2 — Raka |
|---|---|
| A / D — move | ← / → — move |
| W — jump | ↑ — jump |
| S — block | ↓ — block |
| F — punch | K — punch |
| G — kick | L — kick |
| H — special (needs 50 meter) | , — special (needs 50 meter) |

Click or press Enter to start; Enter to fight again after the match.
Punch is fast and short, kick is slower with longer reach, the special
fires a travelling ember/tide wave that costs 50 meter. Blocking cuts
damage to 1 chip point. Hits freeze the action for a few frames and
throw sparks.

## Play it

```sh
node serve.ts        # or any static server over game/
```

Then open http://localhost:8080 (or open `game/index.html` from a
static server — ES modules need http, not `file://`).

## Files

- `game/index.html` — the page, canvas only
- `game/style.css` — page chrome
- `game/main.js` — game loop, keyboard input, stage art, HUD, screens
- `game/engine.js` — match state, movement, combat, hitstop, rounds
- `game/fighters.js` — the two fighters: stats, moves, canvas-drawn sprites
- `game/audio.js` — all sound synthesized with WebAudio, no audio files
- `game/shots.js` — `?shot=title|fight|special|ko` scenes for screenshots
- `main.ts` — the make.fun hand-in program (copies `game/` and
  `screenshots/` to `/output`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Screenshots

`1-fight.png` (cover), `2-title.png`, `3-special.png`, `4-ko.png` — real
renders of the game's own code in headless Chrome.

Built for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).
