# Five mobile strategy games · Balance findings

> Original study, rules version 1. ARGUS and THEMIS have since changed. See [this game’s current measurements](../BALANCE.md) for the revised rules, solutions and recorded runs.

**Keep the targets for now. Put scenario generation before interface work.** The most revealing result was how often an unchanged plan could win after the board changed. In DAEDALUS, a single edit to the documented solution worked on 99.1% of the proposed supply calendars. A change to demand timing gave the player a new problem to solve.

These results use the first version of the five rulesets and their proposed scenario generators. The experiments preserve the existing victory thresholds. See [BALANCE.md](../BALANCE.md) for the commands and results for this game.

## 1. Can the player reuse yesterday’s answer?

I selected one fixed plan per game using seeds 0–47. I then replayed it unchanged on every remaining layout. It never replanned, even after a different rival response. An unaffordable or unavailable order counted as failure. The final column includes the training seeds.

| Game | Unseen layouts won | Full catalog won |
|---|---:|---:|
| ATLAS | 1,163 / 1,248 | 1,208 / 1,296 · 93.2% |
| ARGUS | 57 / 144 | 81 / 192 · 42.2% |
| THEMIS | 20 / 24 | 60 / 72 · 83.3% |
| MIDAS | 623 / 1,744 | 640 / 1,792 · 35.7% |
| DAEDALUS | 4,914 / 4,957 | 4,962 / 5,005 · 99.1% |

The catalogs cover specific proposed variations. They are finite, structured sets. The percentages are observations about those sets and scripts. They cannot estimate a human win rate or establish the best possible fixed plan. A high transfer rate exposes a weakness. A low rate can just mean a prerecorded order became illegal.

### What to change in the generator

- **ATLAS** shuffled due dates within rows and reassigned the two extra workloads. Even rotating the opening queue left the same plan winning between 900 and 1,288 of 1,296 layouts, depending on the rotation. Next vary which scarce specialist is accessible from the frontier. A useful seed should change who gets recruited or sent home.
- **ARGUS** moved the original population rows and shifted the islands within them. One documented route with a directed crossing became illegal on 160 of 192 boards. A route using just influence remained legal everywhere and won 46 times. Compare those two families before deciding whether movement is strategically indispensable.
- **THEMIS** rotated the recipients of extra work. One script carried through 60 of 72 calendars. Change the inherited pair in a separate trial. The opening situation should affect what the player is willing to leave behind.
- **MIDAS** varied the rival schedule and the heights in district B at equal total cost. Of 1,744 unseen boards, 1,121 broke the tested script’s legality. It won all 623 on which it remained legal. The next test should let it repair the first illegal contribution. How often must the player rethink the district they intend to sacrifice?
- **DAEDALUS** kept day one and all eight high-supply dates fixed and chose six shortage dates among fifteen. Changing day 20 from feed 02 to 20 raised the reference script from 3,275 wins to 4,962. Delaying each town’s recurring post-growth demand dates by one period reduced that plan to **zero wins in 5,005**. A separate simulation reproduced the result. Search still found solutions on all five shifted seeds checked. This makes demand timing a promising generator input. The other shifted boards still need individual solvability checks.

## 2. How tight are the targets?

A bounded search expanded legal orders and kept up to 48 positions per step, with some space for different opening actions. MIDAS used four such passes, each allowing a different district to be sacrificed. The search had no reference solution as input. Every reported winning route was replayed. Each row describes the original scenario.

| Game | Winning routes found | Winning first orders found | One example from search |
|---|---:|---:|---|
| ATLAS | 1,734 | 11 | 191 credit, 8 confidence |
| ARGUS | 130 | 4 | 98 points, 2 / 3 / 3 seats by row |
| THEMIS | 265 | 9 | 72 coverage, 10 authority |
| MIDAS | 344 | 5 | 41 points against a target of 30 |
| DAEDALUS | 329 | 2 | 24 / 25 services, 12 funds |

These are lower bounds. The search discards many routes that reach identical positions and prunes others by preference. Different late choices can inflate a count. First orders can still lead to the same overall strategy. The raw counts cannot rank the games by difficulty. ATLAS groups free priority choices under the same structural opening.

**A useful failure.** The first MIDAS search returned zero wins at width 48 on the very board with two working reference solutions. Allowing for a deliberate failure at different deadlines found 344 winning routes. A solver can miss the central idea of a game. A missing solution should trigger a new search, never an automatic target reduction.

### Exact counts for THEMIS

THEMIS can combine equivalent round-boundary positions while preserving the number of ways to reach each one. Counts include every legal order sequence that wins. The method drops paths only when authority is exhausted or the remaining rounds cannot meet the authority or coverage requirement. Order histories that achieve identical results still count separately.

| Seed | Winning sequences | Wins with 72 coverage points |
|---|---:|---:|
| 0 | 88,256,341 | 769,867 |
| 1 | 118,144,670 | 1,233,873 |
| 2 | 94,442,973 | 370,235 |
| 3 | 158,142,719 | 1,411,205 |
| 4 | 141,114,261 | 1,895,042 |

The original scenario admits wins beginning with every one of the nine possible opening orders. A player can still find it difficult to anticipate how the second and third chairs will use that opening.

### How fragile is the published route?

For each turn, change exactly one order, merge substitutions that immediately produce the same state, and try to follow the original suffix. The counts below cover the first documented winning line per game. They measure the rigidity of that script without recovery play.

| Game | Changed positions | Still won | Lost | Later order illegal |
|---|---:|---:|---:|---:|
| ATLAS | 1,738 | 983 | 280 | 475 |
| ARGUS | 449 | 213 | 139 | 97 |
| THEMIS | 89 | 20 | 66 | 3 |
| MIDAS | 543 | 152 | 251 | 140 |
| DAEDALUS | 178 | 77 | 90 | 11 |

For DAEDALUS, 77 of 178 alternatives still win with the original continuation. The reference margin alone was misleading. For THEMIS, the combination of millions of winners and a fragile reference line suggests that the player often needs to adapt after a change. A follow-up search from each damaged position would measure the room to recover.

## 3. Can players anticipate rivals?

I compared a reduced rule against the actual decision before each rival acted. Each game used one reproducible rollout per seed 5–20 with uniformly selected legal player orders. THEMIS campaigns can end early, so they contributed fewer replies. These are machine comparisons. Human forecasting remains unmeasured.

| Game | Simplified prediction | Exact reply matched | Immediate outcome matched |
|---|---|---:|---:|
| ARGUS | Maximize immediate utility | 240 / 384 | 381 / 384 |
| THEMIS | Home criteria, then scope and verb | 201 / 248 | 201 / 248 |

**ARGUS.** On 141 of the 144 disagreements, the current affiliations and seat map were identical under the two choices. The difference lay in the influence left for the next move. Ask which guild is one pledge away from switching and whether the player could interrupt that plan. A seat forecast alone would conceal the problem.

**THEMIS.** The simpler rule always matched the acting chair’s final home pressure sum. It still missed 47 actual orders, each with a different pressure distribution or reserve. Ask which order the next chair inherits and what reserve remains. A player may understand the chair’s motive and still misread their own next turn.

### Separate the human tests

The two forecast decks each contain twelve new cases with six per rival. Use the rules and the question sheets. Keep the keys and the reply previews hidden.

1. Before revealing a reply, record the exact action, immediate consequence, confidence and time. Also ask about the future threat or inheritance.
2. On a different set of positions, show the action and ask for an explanation. Rotate which set is used first across participants. Do not teach with a scored position and then reuse it.
3. Compare exact predictions, consequence predictions and explanations separately. A correct explanation after the reply gives no credit for anticipation. Study confident errors and decisions that would have changed the player’s own order.
4. If motives are understood but consequences remain obscure, test a conditional forecast with fresh positions. Consider changing the rival rule if the decision is still hard to anticipate.

## 4. Production order

I would start with **MIDAS**, then **ATLAS**, **ARGUS**, **THEMIS** and **DAEDALUS**. Run the rival tests in parallel with the first two games. MIDAS has a clear physical decision that can be tested on paper. ATLAS needs a generator with more varied recruitment incentives. ARGUS and THEMIS need evidence that the player can anticipate the opponent.

For DAEDALUS, ask a player to reduce the eastern feed and mark the earliest affected day, the western pump and the grades that arrive. Keep days one and two visibly unchanged. Build the interface last, after the player can follow the causal chain on paper.

**Release rule.** Preserve seed zero as the teaching and regression board. Generate before play, reveal the schedule and keep resolution deterministic. Require a legal winning replay for every shipped seed. Review materially different openings, recovery and strategy transfer before accepting a new scenario. Save the realized layout and generator version with the seed. The 25 original and generated scenarios searched all have winning witnesses. This does not certify the remainder of the catalogs.
