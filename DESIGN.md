# ARGUS · Allegiance and irreversible movement

> Which crossing should you close while the guilds can still change sides?

ARGUS is a repository codename. Letters, rows, seats and influence are functional labels. Setting, political identities, title, illustration and writing remain open. This document specifies a proposed original single-player game.

## 1. The central relationship

**Core.** Population has a location and an affiliation. Political control follows a separate contest over the allegiance of each affiliation. Movement changes the first map permanently. A decision about allegiance can change the second map everywhere at once.

There are two distinct decisions in a period. The player can decide where the next movement happens, accepting the current distribution of influence. Alternatively the player can move influence and allow the population to follow a public movement rule. The same scarce opportunity buys either kind of control.

A district that loses its final connection keeps exactly the same population for the rest of the campaign. Who wins its seat can change many times. The player should have reasons to isolate a fragile majority, disrupt a rival's concentration or deliberately spread a group before trying to win it over.

**Baseline.** The board, movement amounts, rival preferences, timing and scoring below are a reproducible starting scenario. Values are provisional. Connections close permanently and allegiance changes apply across the map. Standard uses mixed crossings. The single-guild trial below tests deliberate concentration.

### Guild Assembly

The [browser game](assembly.html) uses `assembly-1`. Start from the rules 3 board, mixed crossings, pledge cap, targets and review schedule below. Two changes apply.

1. Each guild has a hall at its uniquely largest settlement. Ties leave the guild without a hall. A site can host several halls and still awards just one seat. At the final vote, at least one of U’s two or more seats in **each** row must host a hall. The local seat winner represents the hall regardless of which slate the guild endorses. This requirement applies at every target level.
2. From period 18 each rival evaluates its own utility minus the same utility calculated for its highest-scoring opponent. Choose the opponent using the latest cumulative scores, breaking ties in U, V, W order. Evaluate both steps against that opponent. Commit one reply.

Use [dealAssembly](tools/balance/assembly.mjs) with the [Assembly proofs](docs/balance/ARGUS-assembly.json) for this mode. It replays the requested seed before dealing. The shared dealer, teaching fixtures and worked campaign below use rules 3.

### Core scenario generation

Choose the original population or exchange the founding populations at A/E, B/G, C/I, D/L or F/J. Rotate the three rows as a block, then offset each row independently on the fixed grid. Preserve all twelve populations, global guild totals, straits, initial influence, review dates and the cap through the following vote.

The generator has 1,152 candidate configurations under rules version 3. The tables and worked decisions below use seed zero. Show the realized board and calendar at setup. Save them with the seed, rules version and objective. Keep earlier saves on their original board and objective.

**Provisional objectives, in points**

Lesson 60 · Standard 75 · Distinction 90

Standard is the default for balance tests. All other victory conditions apply at every level. Offer Distinction only when a replay on this board has earned it.

### Before building the interface

For a generated campaign use `deal(seed, proof)` from [the verified dealer](tools/balance/deal.mjs). Show the requested board only after a legal Standard win replays. On a search miss report the seed as unresolved. Never silently reroll. Keep the 12 [verified playtest boards](scenarios.json) as teaching fixtures. Each has [two winning lines](docs/balance/ARGUS-routes.json) with different opening orders and different positions at the first checkpoint. See [the audit](BALANCE.md) for coverage beyond those fixtures. Run `npm test`, `npm run balance` and the [scenario checks](BALANCE.md) after a rule change.

The older 12-board teaching set deliberately excludes known coasting wins. For the first endgame study include seed zero and unfiltered generated boards. Record wins that stop acting before period 18, alongside the routes that keep acting. Use [blind forecasts](FORECAST.md) to test whether the player can see a threat before the vote.

## 2. Two maps on one screen

The twelve sites form three rows of four, `ABCD / EFGH / IJKL`. Each site has one undirected connection to every horizontally or vertically adjacent site. All 17 connections begin open. Every site has one seat. Row membership stays fixed throughout the run.

There are four population groups, P, Q, R and S. A unit remains a member of its group for the whole campaign. Three interests, U, V and W, compete for their allegiance. The player controls U.

| Site | P | Q | R | S |
|---|---:|---:|---:|---:|
| A | 3 | 1 | 0 | 0 |
| B | 1 | 2 | 0 | 1 |
| C | 0 | 1 | 2 | 1 |
| D | 0 | 0 | 1 | 3 |
| E | 2 | 0 | 1 | 1 |
| F | 1 | 2 | 2 | 0 |
| G | 0 | 1 | 1 | 2 |
| H | 1 | 1 | 0 | 2 |
| I | 2 | 2 | 0 | 0 |
| J | 1 | 0 | 1 | 2 |
| K | 0 | 1 | 3 | 0 |
| L | 2 | 0 | 2 | 0 |
| **Total** | **13** | **11** | **13** | **12** |

Start each interest with seven influence distributed as follows. This budget is conserved separately from population.

| Interest | P | Q | R | S |
|---|---:|---:|---:|---:|
| U | 3 | 2 | 1 | 1 |
| V | 1 | 3 | 2 | 1 |
| W | 1 | 1 | 3 | 2 |

P initially follows U, Q follows V, and R and S follow W. Start at period 1 with zero scores and no previous seat awards. There is no random draw.

### Resolving allegiance

Compare the three investments in each group. A unique high investment wins the group. In a tie at the top, the incumbent keeps it if among the leaders. Otherwise the group becomes independent until one interest obtains a unique lead. A column of zeroes is independent. Recompute after each complete transfer, never between the debit and credit.

### Resolving seats

For each site sum the local units of groups following U, V and W. Count all independent groups together as a fourth bloc. A unique largest bloc wins the seat if it is U, V or W. A tie, an independent majority or an empty site leaves it unawarded. There is no seat incumbency advantage. The only tie advantage belongs to the holder of a group.

At opening U holds A, V holds B and W holds C, D, G, H, J and K. E, F, I and L are tied. A forecast should be able to explain every one of those results using just the two tables.

## 3. One intervention per period

| Order | Condition | Effect |
|---|---|---|
| Direct movement | An open connection and a nonempty origin | Select an orientation. This replaces the automatic movement for this period. |
| Transfer influence | Two distinct groups, a positive source and room under any cap at the destination | After the automatic movement, shift one U influence from the first group to the second. |
| Wait | Always | Allow movement and the rival response to proceed. |

**Movement.** Take one unit from every group represented at the origin and move those units together to the destination. A group with a single unit sends it. Close the connection permanently in both directions. A movement can empty its origin. Any later arrival must use a different open connection. All four counts are read from the same pre-move position.

**Automatic choice.** Consider both orientations of every open connection. Maximize origin population minus destination population, then maximize origin population, then choose the alphabetically first ordered pair of site IDs. If every remaining endpoint is empty, close the alphabetically first remaining connection without moving anyone. With no connections left, skip movement.

This rule creates a readable default. Allowing one migration may reverse the direction of the next. Directing a movement spends a period of influence work even when the result happens to match the automatic choice. Disallow manual selection of an empty origin.

## 4. Autonomous interests

V responds in odd periods. W responds in even periods. Each can wait or transfer one of its own influence using the player's transfer rules. Its priorities are visible.

| Quantity | Definition at the position being evaluated |
|---|---|
| Seats | Number of seats presently held by this interest |
| Retained | Seats it holds now and held at the latest review, zero before the first review |
| Groups | Number of groups following it |
| Population | All units of groups following it, including those in seats held by other interests |

V values continuity. Its utility is `4 × seats + 2 × retained + groups`. W values allegiance at scale. Its utility is `population + seats`. They pursue these preferences even when a different action might hurt U more.

Each rival considers a follow-up transfer so that it can build toward overtaking an incumbent. Use this exact procedure.

1. Enumerate wait first, then legal transfers in ascending source and destination order using P, Q, R, S.
2. For each candidate, apply it on a copy and resolve allegiances and seats. Record immediate utility. Apply this interest’s current cap to both choices. The forecast holds time fixed, even on a review turn.
3. On that copy, enumerate the same interest's legal choices again, including wait. Take the greatest utility obtainable after that second choice. Keep population, review history and the other interests fixed during the calculation.
4. Maximize immediate plus follow-up utility. Break ties by higher immediate utility, then the first candidate enumerated.
5. Commit only the first choice. Discard the hypothetical follow-up. Recompute on the rival's next actual period.

For example, if U waits on the first period, V moves one influence from P to S. A second transfer, from Q to S, could win S while V retains Q on a tie. The player can interrupt that plan.

## 5. Period order, memory and ending

1. Validate the order against the opening position. Resolve one directed or automatic movement while a connection remains.
2. Apply the player's influence transfer if selected. Resolve group allegiance and seat ownership.
3. Apply the active rival's one response and recompute. Record movement, change of allegiance and changes of seat as separate causes.
4. On periods 4, 8, 12, 16, 20 and 24, award one point per held seat and one further point for holding the same seat as at the previous review. A vacancy breaks continuity. Save these awards as the new review history.
5. Once the vote is scored, release every expiring cap. At period 24 end here. Otherwise resolve **redistribution** in U, V, W order. For each interest with more than three influence in its strongest group, move one from that group to its weakest. Break ties in P, Q, R, S order. Recompute allegiance after each move and leave the scored snapshot intact.
6. Record the reduced amount as that interest’s **cap** in the source group through the next vote. Advance the period. Isolated sites still vote.

### A four-period ceiling

The cap belongs to one interest in one group. The interest may move influence out and back up to that amount. No source can take it above the ceiling. Other interests can challenge the same group, subject to their own caps. Everyone keeps seven influence. A move from five to four sets a ceiling of four. If four remain through the next vote, the next redistribution brings four down to three and sets a fresh ceiling of three.

Keep the last awards and the live map visible separately. A change after the count can affect the next retention bonus only through a future vote.

**Campaign.** Periods 1–8 have many possible routes. Periods 9–17 determine the last movements and which districts can still influence one another physically. Periods 18–24 are entirely political. All preceding demographic decisions remain visible.

**Success.** At the final review U must lead both rivals strictly in cumulative points, earn at least 75 points on Standard and hold at least two seats in each row at that review. A tie with the highest rival fails the lead condition. Report all three conditions separately. An optional distinction at 90 points rewards efficient geographic intervention. No early elimination occurs.

## 6. Worked decisions and regression positions

### The first movement

F has five units and its neighbors have four. The first automatic movement is F to B by the alphabetical tie rule. F sends one P, one Q and one R. F becomes `0,1,1,0` and B becomes `2,3,1,1`. B still belongs to V. The B–F connection is gone. B's new population makes it the automatic origin on the next period.

An alternative is to direct F to G. G then contains `1,2,2,2`. With the opening allegiances W has four units to V's two and U's one. The player spent a chance to invest in a group to change where those units will remain.

### A reversal without movement

Take an isolated site with two P, one Q, three R and zero S. U holds P and V holds Q. U and W have three influence each in R, and W is its incumbent. W wins the seat. If U moves one influence from S into R, R changes sides. The site now backs U by five to one. Its population, edges and previous review remain unchanged. Repeat for all sites in a single allegiance update.

### The cost of concentrating

On seed 0 play `QR QR SR ..`. The fourth-period count awards U four points. Redistribution takes U from `3,0,4,0` to `3,1,3,0`. R stays loyal on a tie. Both `QR` and `PR` are illegal throughout periods 5–8 while R is at three. If U waits, V ties at three in period 5 and takes R with a fourth pledge in period 7. U holds just A and E at the period 8 count. U may raise R again from period 9.

### Whole-run check

Read two site letters as a crossing, two group letters as a transfer and `..` as wait. Score after each vote, before applying new caps.

| Periods | Orders | U | V | W |
|---|---|---:|---:|---:|
| 1–4 | EI QS QS HL | 8 | 0 | 2 |
| 5–8 | PS GF RS EA | 25 | 2 | 2 |
| 9–12 | SQ QS SP DC | 41 | 2 | 5 |
| 13–16 | QP PS DH PS | 57 | 2 | 12 |
| 17–20 | QP .. .. SP | 73 | 4 | 12 |
| 21–24 | QS PQ PQ .. | 91 | 4 | 13 |

U finishes with A, B, D, E, F, G, H, I, J and L. A second line, `KG EI IJ PQ HL QP` followed by 18 waits, finishes 64–11–21 with A, B, E, F, I and L. It wins the lesson and misses Standard by 11. A separate search forces waits after periods 6, 10, 14 and 17 to catch other early finishes. Waiting throughout yields 19–21–47.

## 7. Portrait interaction

Keep the 4 × 3 board visible with a thin path for each open connection. A sealed site has a closed outline. A site's large symbol gives its current seat owner. Four smaller marks give group composition, expanded into precise counts on tap. Make vacancies explicit.

The bottom panel has four group controls. Tap source then destination to transfer influence. Show incumbent, margin to flip and affected sites before committing. To direct movement, tap a site then a highlighted neighbor. Always offer a list of destinations as an alternative. A two-step preview separates immediate changes from the rival's reply.

At a review, allow switching between population, current seats and previous awards without moving the board. Preview the reduced ceiling and its last vote before a concentration order. Keep the capped destination inspectable. Show the owner, remaining room and earliest period for restoring the old level. Once every connection closes, collapse the movement controls and keep the same geography.

## 8. Implementation and evaluation

Save the period, 12 population vectors, open edge IDs, three influence vectors, each active cap (interest, group, limit and final vote period), group incumbents, previous awarded seats, scores and review history. Store each edge once with its lower ID first. Derive current seats and isolation. The incumbent vector is essential because tied influence counts alone cannot reconstruct allegiance.

1. Build population movement and political resolution independently. Check all four global population totals after every action, seven influence per interest and exactly one fewer open edge in each of the first 17 periods.
2. Add rival evaluation and reviews. Test an independent bloc, a tie excluding the incumbent, an empty component, a transfer that surrenders one group to win another, and redistribution reversing a just-scored majority. Match all three replay outcomes. Reject a replacement pledge from every source at the ceiling, allow replacement up to the ceiling, and test consecutive caps, expiry after scoring and both rival projections.
3. Build the two map views, interaction previews and offline history. Reopen a save immediately after redistribution and reproduce the next reply.
4. Compare influence-only play, directed movement, dispersed investment and deliberate concentration. Record seats changed per transfer, changes after isolation, vacant seats and turns on which waiting is the best choice.

### Booking and the last week

Run `npm run winter -- single 0 FGQ` to send one Q delegate from F to G. A booking uses the whole period and seals the strait. The automatic crossing stays mixed. Append further orders to the command to continue. Use `mixed` for the normal campaign and omit the guild letter. In `double` and `challenge` bookings are single-guild. After period 17 the first variant executes the rival’s planned second move before the vote. The second variant evaluates both the rival’s position and the damage to its highest-scoring opponent, taking one action. Neither variant lifts the redistribution cap.

The [full comparison](docs/Balance-Findings.md) found more coasting with double replies. Standard retains mixed boats and one reply. Use `npm run winter -- assembly 195` for the hall mandate and late challenge together. In a separate [reading exercise](rival.html), V can challenge the leader from the start. Its motive stays fixed for the case.

### Longer campaign experiment

Use the distributions at period 24 as the opening of a second contest. Keep influence and incumbency. Carry all sealed geography forward. Introduce four new sites in a separate 2 × 2 block with four internal connections. Match the new sites in reading order to I, J, K and L. At each new site place one new unit of each group represented at its matching old site. Give each new site at least one unit by adding a single unit of the least numerous group on the old map if its source district was empty. Break ties in P, Q, R, S order. These are new units. The old districts lose nothing and stay closed. Influence over a group applies to both maps.

Compare against a second contest with a fresh population map. Track whether a player still tries to isolate a district early when its population will later shape a new frontier. Recalculate the number of reviews and geographic target for the larger map before using it as a scored campaign.

## 9. Mobile and engineering conventions

**Direction.** Keep the first playable version self-contained and inspectable. Use an abstract board with functional labels. Let the player recognize places by their position, understand an autonomous decision and inspect how an earlier order produced the current situation. Keep the worked solutions in development materials.

### From a draft to a saved turn

- Start paused. Step one period or run with automatic movement and no U transfer until the next review. Stop before sealing a site or losing a seat. Backgrounding pauses play. Resume at the last committed decision with a short report of pending effects. The baseline has no calendar or resource changes while away.
- Target a 390 × 844 portrait viewport with a compact layout at 360 × 740. Keep the current decision and its main consequence visible together. Allow details to scroll in a sheet. Provide 44 × 44 CSS pixel touch targets, keyboard equivalents, text labels for symbols and reduced motion. Every drag or long press needs a tap alternative.
- Make the draft reversible until confirmation. Show the cost and the first consequence that cannot be undone. A forecast runs the same rules as a commit on an isolated copy. Distinguish the exact next result from any longer projection that assumes additional choices.
- Write one versioned save after each complete decision. Include scenario and rules versions, the committed position, action history and pending effects. Retain the previous valid save if a write fails. A reload must never repeat a payment, automatic response or settlement. Offer backup export and validated restore before replacing a live run.

### First build and acceptance

Use a pure JavaScript rules module with operations for initialization, legal orders, simulation and result evaluation. Given the same state and order, simulation returns the same next state and ordered event list. Record causes with stable entity IDs so previews, history and tests can use the same explanation. Keep device time, presentation and storage outside the rules.

Package independently with Vite, a web app manifest, locally bundled assets, relative asset paths and a service worker scoped to this repository's URL. Use `argus` as the namespace for saves and caches. Apply updates between drafts and preserve the current run across compatible updates.

Provide `npm test` for the rule examples and replay checks, `npm run balance` for strategy comparisons, and `npm run build` followed by `npm run preview` for the installable version. On a phone, install from HTTPS, play through a tied allegiance immediately after a review, close, reopen offline and compare the next forecast with a continuous run. Test a second game under the same host for save and cache isolation. Build, installation and offline checks remain future work.
