# koral-kart-gp

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/mramdann/koral-kart-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/mramdann/koral-kart-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

A kart cup over three islands: Pulau Karang at noon, volcanic Pulau Bara at sunset and lantern-lit Pulau
Lampion by night. Three laps each, you against five rivals, with drifting and mini-turbos, five items that
grow stronger the further back you are, boost pads, a plank bridge and a signposted short cut on every
island. Win points in each race and take the Koral Cup. Every picture and sound is made in code on one
canvas, with no library and no network request.

![Drifting through Crater Chicane on Pulau Bara](screenshots/1-play.jpg)

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Pick the cup or a single island with Tab or the mouse.
W or Up to go, A and D to steer, Space to drift,
E to use an item, S to brake, P to pause, M to mute. With the mouse, hold left to drive toward the
pointer, hold right to drift, and turn the wheel to use an item.

## Check it

```sh
node tools/simulate.ts   # race the rivals without a browser
node tools/playtest.ts   # play with real key presses and clicks in Chrome
node tools/capture.ts    # take the four screenshots again
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
