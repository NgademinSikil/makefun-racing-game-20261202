# makefun-racing-game-20261202

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/NgademinSikil/makefun-racing-game-20261202/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/NgademinSikil/makefun-racing-game-20261202/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

NEON COAST GP — a complete original pseudo-3D sunset circuit racer for the desktop browser, built for the [make.fun best racing game bounty](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) ($100 pool, 50 winners).

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome.

## The game

You race a sunset coastal circuit: 3 laps against 7 rivals, from the
starting grid under the gantry to the chequered finish. The road sweeps
through a hill climb, a hairpin, a long straight along the sea and a pair
of S-curves. Stay on the asphalt — the sand slows you down — and brake
for the hairpin, because the road's pull at full speed will not let you
hold it. Bump a rival and you both lose speed.

- **Steer:** ← → or A / D (or hold the mouse button and move it)
- **Accelerate:** ↑ or W
- **Brake:** ↓ or S
- **Start / restart:** Space (or click), R restarts mid-race
- **Pause:** P · **Mute:** M

The HUD is always on one screen: **LAP** and a lap-progress bar top-left,
**POSITION** and race time top-right, **LAST** and **BEST** lap bottom-left,
and a big **speed readout** bottom-right. Cross the line after lap 3 and
the results screen shows your position, total time and every lap.

Everything is drawn in code — the sunset, the sea, the palms, the cars,
the sounds (a synthesized engine hum, a lap chime, a finish fanfare) —
and the game loads nothing from the network.
---

<sub>Entered on [make.fun](https://make.fun/?ref=ds1567x3&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
