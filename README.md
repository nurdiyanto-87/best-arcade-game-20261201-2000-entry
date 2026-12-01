# best-arcade-game-20261201-2000-entry

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/nurdiyanto-87/best-arcade-game-20261201-2000-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/nurdiyanto-87/best-arcade-game-20261201-2000-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Lumen Drift — an original arcade game for the [make.fun best arcade game bounty](https://make.fun/c/best-arcade-game-20261201-2000): pilot a ship of light through the void, collect prisms, thread past void mines, and chase the near-miss combo. One rule to learn, a hundred waves to master.

## Run it

Serve `game/` with any static server and open `game/index.html` in desktop Chrome — no build step, no network requests, no third-party packages:

```sh
node serve.ts
# game/ is on http://localhost:8080
```

## Controls

- **← → ↑ ↓ / W A S D** — steer the ship
- **Mouse** — the ship drifts toward the pointer; **click** — dash
- **Space / Shift** — start, restart, dash
- **P / Esc** — pause

## The game

Each wave lasts 15 seconds and the void gets faster and denser up to wave 12. Prisms are worth points; grazing a void mine without touching it pays a near-miss bonus and feeds the combo multiplier (up to x8) — the riskier the line, the richer the run. A dash (1.2 s cooldown) gets you out of a trap or through a gap. Three lives; lose one on every mine hit, and the run ends on the third. The game-over screen shows the final score, the wave reached, and why the run ended.

Everything is original and procedural: the ship, prisms, mines and starfield are drawn in code, and the sounds and music are synthesised with WebAudio — no borrowed art, music or names.

## Layout

- `game/` — the game itself: `index.html` plus `src/` (config, seeded random, input, world, renderer, synthesised audio, screenshot staging, main loop)
- `screenshots/` — 3 real renders of the game in headless Chrome (`1-play.jpg` first, the cover)
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `shots.json` — the three screenshot scenes (`?shot=play|start|end&seed=7`)

## License

MIT — see [LICENSE](LICENSE).
