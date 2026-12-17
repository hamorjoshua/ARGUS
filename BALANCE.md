# ARGUS · Scenario generation and balance

[Current mechanics](DESIGN.md) · [Original five-game findings · v1](docs/Balance-Findings.md) · [Recorded results](docs/balance/)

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
npm run freeze
```

Run `npm run predict` for the one-move comparison. `npm run cards` refreshes the blinded cards and separate answer key.

The default balance run uses a bounded forward search. It keeps high-ranked states plus a sample of alternative first orders. It deduplicates positions at each depth and checks each surviving winning route by replay. It counts a single representative for identical last-step outcomes from a given prefix. It can miss wins. The same prefix can lead to several successes.

| Seed | Wins found | Positions at turn 4 on winning routes | Final states | First orders |
|---|---:|---:|---:|---:|
| 0 | 171 | 3 | 69 | 3 |
| 1 | 84 | 3 | 66 | 3 |
| 2 | 78 | 3 | 66 | 3 |
| 3 | 166 | 3 | 95 | 3 |
| 4 | 100 | 4 | 43 | 4 |

### What the cap changes

Use `npm run freeze` to compare the [two rules on the same layout](docs/balance/ARGUS-freeze.json). Both block the original period 5 reversal. Restricting just the released pledge allows a detour. Move a spare from P to R, then send the released pledge from Q to P. Repeating those two moves while keeping the period 6 boat wins 72–20–9. The **same-slate cap** blocks the first replacement from P. It applies through the period 8 count and to both steps of a rival projection. Only the cap is a playable rule. The unit variant remains in the test harness.

The first reference has 24 winning single edits in 474 attempts, including 276 edits that make a later order illegal. The second has 258 winners in 570 attempts. Its 18 final waits are a useful counterexample to the idea that every winning route demands continuous bargaining.

`npm run transfer` replays selected solutions unchanged. `npm run stress` improves one plan on the first 48 layouts and tests it on 144 unseen layouts. The retained plan wins 13/144 (9.0%), including 73 illegal runs in the denominator. This search can miss better reusable plans. Keep the six-action opening under review for long stretches of automatic play.

## Blind forecasts

Give the player the [forecast cards](FORECAST.md) and record predictions before revealing any action. Keep the [answer key](KEY.csv) separate. Use different cases for post-reply explanations. A one-move model gets 254 of 384 actions right. In 125 of the disagreements it still matches the immediate seats and allegiances. Ask what the second transfer threatens and which pledge cap could prevent it. Score the next threat separately from the map.

## Replay notation

Two site letters direct a boat. Two guild letters move an influence. Two dots wait. In the evidence, affiliations and seats use 0, 1, 2 and 3 for U, V, W and independent or vacant respectively.

## Scope

The model reproduces the rules required to test wins. It omits presentation, persistence and historical detail that cannot influence play. It validates player input through the replay path. Call `orders` to show legal actions. The step function rejects illegal transfers before changing a position. Keep the provisional rule examples in developer tests.
