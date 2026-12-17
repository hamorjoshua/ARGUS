# ARGUS · Scenario checks under rules 3

[Rules](DESIGN.md) · [What the results mean](docs/Balance-Findings.md) · [Recorded runs](docs/balance/)

## Provisional targets

Lesson 60 · Standard 75 · Distinction 90

All additional victory tests still apply. The [trial set](scenarios.json) uses 12 of 1,152 possible generator inputs. Each has two [verified routes](docs/balance/ARGUS-routes.json) with different opening orders and different positions at turn 4. In this set 5 boards have a recorded Distinction route. An unverified medal can still be possible.

## Generated campaigns

A legal Standard route was verified for **1,152 of 1,152** inputs. See [the full result](docs/balance/ARGUS-certified.json). The 12 training fixtures serve a different purpose. The full check includes every seed, even when a particular strategy makes it easy.

Use `npm run deal -- 0` with any seed in range. The dealer checks the exact board and withholds the solution. A verified Distinction is sufficient evidence to offer it. A missing medal is inconclusive. A failed check never replaces a requested seed. Run `npm run audit` for the full catalogue.

Use `npm run straits` for all nine treatments, `npm run straits -- --check` to replay, `npm run depth` for the first 16 boards and `npm run automatic` to look further for no-booking wins. Try `npm run winter -- single 0 FGQ` to book just one guild.

Try [reading a rival](rival.html) with a fresh player. Keep the [paper key](READING.md) aside. Use `npm run reading` to regenerate both cases. The two motives are an experiment. Published scores use the usual rivals.

## Reproduce the checks

Use Node 20 or later with npm. No dependency installation is needed. Run from this repository’s root.

```sh
npm test
npm run balance
npm run balance -- --start=0 --count=5 --width=48 --json=docs/balance/ARGUS.json
npm run --silent stress > docs/balance/ARGUS-stress.json
npm run --silent transfer > docs/balance/ARGUS-transfer.json
npm run --silent openings > docs/balance/ARGUS-openings.json
npm run --silent validation > docs/balance/ARGUS-validation.json
npm run catalog
npm run report
npm test
```

Run `npm run openings` before rebuilding the catalog. The catalog also checks forced waits after periods 6, 10, 14 and 17. `npm run quiet` repeats that full check. Use `npm run freeze` to compare a single frozen pledge with the adopted slate cap. The detour scores 72 under the individual freeze, enough for the lesson.

## Search results

| Seed | Search | Wins | Structural lines | First orders | Checkpoint positions | Final positions |
|---|---|---:|---:|---:|---:|---:|
| 0 | pooled | 152 | 152 | 1 | 1 | 50 |
| 1 | pooled | 4 | 4 | 1 | 1 | 4 |
| 2 | opening .. at 12 | 53 | 53 | 1 | 1 | 26 |
| 3 | pooled | 39 | 39 | 1 | 1 | 10 |
| 4 | pooled | 37 | 37 | 1 | 1 | 32 |

The pooled beam keeps up to 48 states per pass and reserves some space for different starts. It merges equivalent positions and counts one final outcome per retained prefix and final position. It replays every reported victory. Structural lines ignore priority suffixes. If a pooled search misses every win, the report shows the first successful opening-specific retry alone. All these counts are lower bounds. A search miss leaves the board unresolved.

## Can a plan travel?

Choose a script on seeds 0–47 from the reference and comparison pool and try up to four single-order improvements. The strict script on 480 other boards produced **12 wins**, 207 losses and 261 illegal continuations. The transfer command evaluates the whole comparison pool and all three targets. Looking for the best script after scoring that pool is exploratory.

Each run uses the same deterministic shuffle of the remaining seeds, skipping the first block of 480 and evaluating the next 480. These are held out from script selection. Generator tuning used repeated comparisons. This is a development benchmark. Pass `-- --full` to stress or transfer to include every seed outside training. Large catalogs can be expensive.

Independent searches verified wins on 24 of the first 24 evaluation boards. On those boards the selected script produced 0 wins, 11 losses and 13 illegal continuations. The [independent lines](docs/balance/ARGUS-validation.json) let a reviewer replay an alternative when a script fails. The full catalogue audit above checks existence separately.

## First play

Use `npm run predict` for the simpler rival comparison. Regenerate [the blind cards](FORECAST.md), [optional aid](AID.md) and facilitator key with `npm run cards`. Hide the key until all predictions are recorded.

## Reading the results

Two site letters direct a boat. Two guild letters transfer one pledge. Two dots wait. In the evidence, 0, 1, 2 and 3 mean U, V, W and independent or vacant.

These are machine trials. Keep the keys and winning routes away from participants. The archived five-game PDF predates these rules.

## Maintaining the tools

Each checkout runs offline. Tests check the shared modules against [their pinned hashes](tools/balance/kit-lock.json). The source for the common search and report code lives in MIDAS. ARGUS maintains the matched opening and rival probes. Local rules and findings remain game-specific.
