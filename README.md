# TIDEBINDER — Duel of Currents

[![bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/arifegy/best-card-game-makefun/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/arifegy/best-card-game-makefun/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

Built for the make.fun bounty: https://make.fun/bounty/best-card-game-20261218-0000

A browser card duel. Bind four currents — 🌊 Tide, 🔥 Ember, 🌿 Verdant, 🌙 Umbral —
across three shores (the Reef, the Shore, the Canopy) and out-power **The Keeper**
lane by lane before the tide takes you.

## How to play

- You and the Keeper start at 24 ❤ (difficulty changes the Keeper's life: Calm 22,
  Storm 24, Tempest 27). Drop the Keeper to 0 before it drops you.
- Each round your ⚡ energy refills (3, +1 every 2 rounds, max 7, plus +1 for moving
  first into the Keeper's counterplay) and you draw a card. Both sides start with 4 🛡.
  Click a card in your hand, then click a lane to play it (max 3 allies per lane).
- **Affinity:** Tide allies get +2 power on the Reef, Ember on the Shore, Verdant on
  the Canopy. Umbral strikes anywhere.
- After you End Turn, the Keeper plays its cards one by one — its intent panel shows
  which lane it is eyeing and which suit it favours, so you can counter it in advance.
- **Clash:** each lane compares total power; the difference is damage to the loser.
  🛡 shield absorbs damage, unless a **Pierce** ally is in the winning lane.
  Allies that clash take 1 wear and retire at 0 power.
- **Keywords:** Guard (+4 shield), Surge (draw 1), Mend (heal 4), Pierce (ignores
  shield), Echo (+1 per same-suit ally), Bloom (+1 energy next round),
  Frost (foes in lane −2), Sigil (instant effect).
- **Current Chain:** play 2+ cards of the same suit in one round for +1 power.

Keyboard: `1–7` select card · `Q/W/E` play to lane · `Enter` end turn ·
`H` help · `M` mute · `R` restart. Sound is synthesized with WebAudio — no files.

## Run it

Static browser game, no dependencies, no network, no build step.

```sh
node serve.ts          # serve game/ at http://localhost:8080/
node serve.ts --port 9000
```

Package for make.fun (copies `game/` + `screenshots/` to `$MAKEFUN_OUTPUT_DIR`
or `/output` and writes `dossier.json`):

```sh
node main.ts
```

Deterministic screenshot staging: open `?shot=table|title|win|loss&seed=7`.

## Structure

- `game/index.html` — page shell
- `game/styles.css` — all presentation and animation
- `game/src/cards.js` — suits, lanes, the card pool, seeded deck building
- `game/src/engine.js` — pure game state (no DOM): turns, keywords, AI, clash
- `game/src/render.js` — DOM rendering: title, table, cards, overlays
- `game/src/audio.js` — WebAudio synth sound effects
- `game/src/main.js` — input, animated turn flow, screenshot staging
- `main.ts` — make.fun packaging + dossier
- `serve.ts` — tiny static server

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 Arif Egy Cahyono.
