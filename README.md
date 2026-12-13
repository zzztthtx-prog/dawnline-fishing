# Dawnline — a first-light fishing day

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/zzztthtx-prog/dawnline-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/zzztthtx-prog/dawnline-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Entered in the make.fun bounty **"Make the best fishing game"**:
https://make.fun/bounty/best-fishing-game-20261213-1200

One lake, one day, every fish has a price. You fish from a lantern-lit
dock from first light (05:30) to last light (19:30): pick a spot, cast
into the water you can see through, set your lure depth, strike when
the bobber dips — then read the fight. Reel while the fish rests, give
line when it surges, and land it before the tension snaps your line or
it runs to deep water. Every catch is weighed, priced and written in
the log; spend the coins on better tackle and fill the species journal
before the light goes.

## How to play

- **Spots matter:** `1` Reed Shallows, `2` Open Water, `3` Deep Channel.
  Each holds different species at different depths.
- **Cast:** hold Space or the mouse to charge, release to throw.
  Farther water, bigger fish — and a longer fight home.
- **Depth:** `W`/`S` or `↑`/`↓` sink or lift the lure while you wait.
  Fish bite in their own depth band; the zones are marked in the water.
- **Strike:** nibbles tease first — strike on the real dip for a
  perfect hook. Too slow and it spits the lure.
- **Fight:** hold to reel, release when it surges (it shakes first —
  that's your warning). Tension in the red snaps the line; too much
  slack lets it run.
- **Log & shop:** `Tab` opens the catch log (what the day was worth)
  and the tackle shop: rod, line, bait and creel upgrades.
- **Time and weather:** every cast costs clock. Breeze, rain and the
  golden hour change bite rates and rare-fish odds; dawn and dusk feed
  best. Streaks of landed fish raise prices.
- `M` mutes the synthesised sound. Ten original species, from the
  Glass Minnow to the legendary Old Ferryman in the deep channel.

## Run it

Static files, no build step, fully offline. Serve the game folder:

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser.

## Structure

- `game/index.html` + `game/style.css` — page shell
- `game/src/main.js` — game state, cast/bite/fight loop, input
- `game/src/scene.js` — dawn sky, hills, lake cross-section, dock, angler
- `game/src/fish.js` — procedural fish painter (shape + markings per species)
- `game/src/ui.js` — HUD, catch log, tackle shop, catch card
- `game/src/data.js` — species, spots, weather, gear
- `game/src/audio.js` — WebAudio-synthesised sound, no audio files
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to
  the output and writes `dossier.json` via `vendor/makefun-game.ts`

All art, names and sounds are original and generated in code; the game
loads nothing from the network.

## License

MIT — see `LICENSE`.
