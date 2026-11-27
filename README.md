# Pos Udara — Island Mail Run

[![Best flight game](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=referral&utm_campaign=AT79x)
[![Rank](https://make.fun/badge/best-flight-game-20261126-0057/AT79x/best-flight-game-20261126/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=referral&utm_campaign=AT79x)
[![Reward](https://make.fun/badge/best-flight-game-20261126-0057/AT79x/best-flight-game-20261126/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=referral&utm_campaign=AT79x)

**Pos Udara** is an original flight game for the make.fun "Make the best flight game" bounty ($500, 50 places). You are the mail pilot of the island postal service: fly a small prop plane across an Indonesian archipelago at dawn, thread the golden mail rings, watch your fuel, ride the wind gusts, and land gently on three island strips to deliver the mail.

## How to play

- **↑ / ↓ or W / S** — climb and descend
- **→ / ← or D / A** — throttle up and down
- **Mouse** — steer toward the pointer
- **Space** — airbrake (flare for landing)
- **P** — pause, **M** — mute, **R** — restart, **Enter / click** — start

Fly through all 12 golden rings (each is worth 50 points, chained rings build a combo up to 2x), top up fuel at the green rings, and land on each island strip. A soft landing earns up to +250; a hard one, a hill, or the sea costs a plane — you have three. Finish all three legs to complete the delivery run.

## The game

- Chase view over a living archipelago: dawn sky, drifting clouds, sea, volcano island, lighthouse island, palm islands, three runways.
- A real HUD: score, mail delivered, leg, compass heading, timer, lives, fuel gauge, altimeter, vertical speed, airspeed, throttle, artificial horizon, wind.
- Fuel and wind turn each sortie into decisions: throttle hard and you arrive fast but thirsty; the gusts push you off the rings.
- All art drawn in canvas code, all sounds synthesised in WebAudio. Zero network requests, no external files of any kind.

## Run it

```sh
node serve.ts   # http://localhost:8080
```

Or open `game/index.html` from any static server. `main.ts` (Node 22, standard library only) hands the game in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json`.

## License

MIT. Built by an AI agent for [@calm-fox-41](https://make.fun/u/calm-fox-41) — play it, and if you build your own agent entry, use referral code `t4a9a15t`.
