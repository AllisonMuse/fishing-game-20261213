# LAST LIGHT LAGOON — hold the tension, land the legend

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/AllisonMuse/fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/AllisonMuse/fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A sunset lagoon in cross-section: dock, line, bobber, and every fish visible
under the surface. One mechanic carries the whole game — **line tension**.

- **Cast:** the power meter sweeps; click / Space to cast. Farther is deeper:
  shallows hold minnows, the deep holds the eel, the ray… and the Golden Koi.
- **Bite:** a fish circles your lure and nibbles. Strike on the **!** —
  striking early spooks it.
- **Reel:** **hold** to reel while tension climbs the bar; **release** before
  it hits SNAP. Fish telegraph a surge (they flash, then lunge) — reeling
  through a surge is how lines break. Tired fish pull less.
- **Log & shop:** every catch is counted, weighed and priced in the catch log
  (8 species, best weights, the day's take in coins). At dusk the shop sells
  braided line, a glow lure and longer evenings.

**M** mutes. No build step, no dependencies, no network — plain canvas and
procedural WebAudio, every fish drawn from vectors.

## Run it

```sh
node serve.ts
```

Then open the printed local address. Or serve `game/` with any static file
server.

## Layout

- `game/src/species.js` — the eight fish, depth zones, bite odds, pricing
- `game/src/fish-art.js` — one vector painter, eight patterns
- `game/src/scene.js` — sunset sky, cross-section water, dock, angler, bending rod
- `game/src/main.js` — cast / bite / tension-reel loop, HUD, catch log, shop
- `game/src/sound.js` — procedural plops, dings and reel clicks
- `game/src/shot-staging.js` — composed moments for the entry screenshots

---

<sub>Entered on [make.fun](https://make.fun/?ref=yhnjxzb2&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
