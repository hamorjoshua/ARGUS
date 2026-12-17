# ARGUS · Scenario generation and balance

[Current mechanics](DESIGN.md) · [Five-game findings](docs/Balance-Findings.md) · [Recorded results](docs/balance/)

## What changes between runs

Rotate the three population rows and offset each row cyclically against the fixed straits. Preserve the twelve population vectors, guild totals, one-use crossings, initial bids and seat objectives.

The proposed first catalog has 192 distinct input configurations. Seed 0 is the original reference board. Keep the selected configuration, rules version and seed in the save. Show the whole schedule from turn one. Every action and reply thereafter is deterministic.

## Before committing to interface work

Run the prediction test before building the electoral map. Ask which guild the rival is preparing to win, even when the immediate map stays almost identical. Separately try a second crossing only if the late contest lacks meaning.

Keep the current thresholds for this comparison. An automatically found win demonstrates feasibility. For a release candidate, inspect two or more substantially different early decisions, assess recovery after a poor order, and look for a fixed script that trivializes many seeds. A failed search requires more investigation. The developer records include solutions and should stay outside the playable build.

## Run locally

Use Node 20 or newer with npm. No dependency installation is needed.

```sh
npm test
npm run balance -- --start=0 --count=5 --width=48 --json=sample.json
npm run transfer
npm run stress
```

Run `npm run predict` for the one-move comparison. `npm run cards` refreshes the blinded cards and separate answer key.

The default balance run uses a bounded forward search. It keeps high-ranked states plus a sample of alternative first orders. It deduplicates positions at each depth and checks each surviving winning route by replay. It counts a single representative for identical last-step outcomes from a given prefix. It can miss wins. The same prefix can lead to several successes.

| Seed | Wins found | Positions at turn 4 on winning routes | Final states | First orders |
|---|---:|---:|---:|---:|
| 0 | 130 | 4 | 66 | 4 |
| 1 | 203 | 5 | 109 | 5 |
| 2 | 96 | 3 | 62 | 3 |
| 3 | 166 | 4 | 131 | 4 |
| 4 | 289 | 2 | 104 | 2 |

`npm run transfer` tests the reference scripts and selected examples across the entire catalog. `npm run stress` searches for a single reusable script. That script won 57/144 (39.6%) on layouts outside its first 48 training seeds. Failed and illegal scripts stay in the denominator. These statistics describe this generator and this search.

## Blind forecasts

Give the player the [forecast cards](FORECAST.md) and record predictions before revealing any action. Keep the [answer key](KEY.csv) separate. Use different cases for post-reply explanations.

## Replay notation

Two site letters direct a boat. Two guild letters move an influence. Two dots wait. In the evidence, affiliations and seats use 0, 1, 2 and 3 for U, V, W and independent or vacant respectively.

## Scope

The model reproduces the rules required to test wins. It omits presentation, persistence and historical detail that cannot influence play. It validates player input through the replay path. Use `orders` before calling the lower-level `step` directly. Keep the provisional rule examples in developer tests.
