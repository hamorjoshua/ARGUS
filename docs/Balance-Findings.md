# ARGUS · How long must a slate keep playing?

## Guild Assembly

**At least 1,034 of 1,152 layouts require a directed crossing.** Automatic boats depend only on population and open straits. Any sequence of waits and transfers produces exactly the same geography as 17 waits. On 1,034 layouts that geography leaves at least one row without any guild’s unique largest settlement. Even perfect control of every seat cannot supply the missing hall. Of the remaining 118 layouts, [58 now have a verified pledge-only win](balance/ARGUS-pledges.json). The other 60 remain unresolved.

Run `npm run pledges` to rebuild this list. The original Assembly catalogue supplied 12 wins without a directed boat. For each eligible board, replay the Assembly and earlier automatic routes under Assembly rules, then search for a win using only transfers and waits at the recorded widths. Trying several widths matters because a wider beam can drop an earlier winning line. Every saved line passes a legal replay. A failed search leaves the board open.

Every layout has a [winning Standard route](balance/ARGUS-assembly.json) with all orders available. A separate bounded search supplied the candidate orders. Run `npm run assembly` to replay them with the game engine, recompute the geographic bound and repeat the late-game comparisons. The check uses the recorded witnesses. A different search may find other routes.

### The last crossing on seed 195

Open [the playtest](../assembly.html) or run the following command to reach period 17.

```sh
npm run winter -- assembly 195 HL QS QS DC RS CB PS HD SQ JK QP FB IE QS CG PS
```

Direct I to J and S keeps its hall at J with three members. Every other legal order sends the boat the other way, leaving F, J and L tied on two. The bottom row loses its only hall permanently. Finish with `PR SQ RP QS QP SP PQ` after either `IJ` or `..`. Both routes score 102–3–8 and award every seat identically. Only `IJ` wins.

### Can the player still coast?

All 167 recorded quiet wins from rules 3 fail the hall requirement with the original rival response. To test late pressure on the new boards, play the first 16 orders from each Assembly witness. Try **every** legal period 17 order and then wait through period 24. With ordinary replies, 17 layouts have a quiet win from that prefix. With the late challenge, five do. All five also have an ordinary quiet win.

These are matched last-week tests. The prefixes came from winners against the challenge. Searching other openings could reveal more quiet wins.

## Rules 3 baseline

**A higher target removes the familiar six-order win. Other quiet wins survive.** The lesson still ends 64–11–21. At Standard, the same board can finish 81–9–9 with no intervention after period 14. The cap remains in force throughout the following vote. The former detour still fails on period 5.

## The endgame test

First, give each opening its own search and replace periods 18–24 with waits in one winning line per successful opening. Three of 152 still win. That experiment samples lines chosen to play all 24 periods.

Next, look specifically for a winning prefix followed by mandatory waits after period 6, 10, 14 or 17. Use a width-48 search, a width-12 search opening with a wait, and the saved opening lines where available. Replaying each shortcut verified **14 wins on the first 26 boards**. Three were already safe after six periods. The first successful cutoff tested may be later than the earliest possible one.

Those 14 boards remain in the evidence and outside the 12-board trial. On each accepted board both recorded solutions need intervention after period 17. A more thorough search may still find a way to coast. Keep the final week under review. In a live test, ask what a player would lose by waiting at the last crossing, then play that alternative from the same position.

## How much choice is there at the start?

A pooled search collapsed to one winning opening per seed. Separate width-12 searches found the following lower bounds.

| Seed | Winning first orders out of 47 | Different positions at the first vote |
|---|---:|---:|
| 0 | 23 | 22 |
| 1 | 36 | 34 |
| 2 | 36 | 30 |
| 3 | 26 | 26 |
| 4 | 31 | 27 |

A narrow pooled search understated the options. Whether a person recognizes more than one attractive start is still open.

## A threat can be invisible

A rival using only immediate utility matched 242 of 384 replies on the current layouts. In 137 of 142 mistakes, the immediate affiliations and seats were identical. On [the blind cards](../FORECAST.md) score transfer, seats and possible follow-up separately. Give half the cases the [threat aid](../AID.md). Reverse the assignment for the next player. The possible follow-up holds the map and other bids still. It can change after intervention.

[Quiet wins](balance/ARGUS-quiet.json) · [Opening proofs](balance/ARGUS-openings.json) · [Cap and individual freeze](balance/ARGUS-freeze.json) · [Reply comparison](balance/ARGUS-predictions.json) · [How to reproduce](../BALANCE.md)

## Is it necessary to steer the map?

Already **1,028 of 1,152 layouts** have a verified Standard win using only pledge transfers and waits. [The extra search](balance/ARGUS-automatic.json) reuses known examples and searches the rest at width 48 without directed crossings. The remaining 124 are unresolved under this restriction. Every board has [an unrestricted win](balance/ARGUS-certified.json). Combined evidence also supplies 167 wins with a quiet finish after period 17 or earlier. These are minimum counts. The 12 curated lessons are never used as a denominator.

## Can single-guild bookings or extra rival moves fix it?

The [paired study](balance/ARGUS-straits.json) checks every layout at width 12. In each row the three late-game treatments start from the same retained paths through period 17. At each of periods 6, 10, 14 and 17 the player tries waiting to the end. All reported quiet routes replay. Numbers count boards with a quiet win, including any that also have an active win.

| Crossing rule | One move | Two moves | Challenge the leader |
|---|---:|---:|---:|
| Mixed booking | 119 | 141 | 84 |
| One specified guild | 200 | 228 | 165 |
| Automatic only | 10 | 17 | 3 |

Single-guild booking fixes the literal problem. On seed zero, FGQ sends one Q from F to G, leaving the P and R members behind. The public crossing still takes one of every guild present. The pledge cap survives every treatment.

With that booking, the double reply preserved 195 of 200 known coastable boards in the paired search, missed five and exposed 33 others. Challenging the highest-scoring opposing slate preserved 164 and exposed one. With mixed boats the challenge gave the smallest number of quiet wins among directed modes. It also reduced all found wins from 391 to 340. Some apparent improvement may be search difficulty.

The [width-48 comparison](balance/ARGUS-depth.json) found wins on 15 of the first 16 boards with automatic boats, 15 mixed, 14 booked, 10 booked with double moves and 11 booked with challenges. A narrower search can miss most wins. Compare arms at matching effort. Keep both proposals experimental. A player able to pick a guild still needs an electoral reason to care where it lands.

Try [two past decisions and a third forecast](../READING.md). The clues show the pledge ledger and what the next unanswered move threatens. V either builds its own seats or cares about its margin over the strongest opponent. Record the actual move predicted and which guild the player would defend.
