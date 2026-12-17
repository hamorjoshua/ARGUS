# ARGUS · Provisional balance

Lesson / Standard / Distinction require 60 / 72 / 90 points plus the seat and hall requirements. Standard uses a one-move bot. Distinction remains a stretch target with no per-board guarantee.

The bot evaluates every legal next order and its automatic consequences. It won **191/480 (39.8%)** on the calibration block and **188/480 (39.2%)** on the evaluation block. Both must fall between 30% and 50%.

## Three checks

1. **Winnable deals.** All twelve seed fixtures have replayed Standard wins. The browser verifies a legal winning line locally before dealing a requested layout. A search miss leaves the current game in place.
2. **Fixed orders.** The strongest of 43 tested scripts won 36 times. The cap is 120 of 480.
3. **Strategy concentration.** Automatic boats leave a hall in every row on just 45 of the 480 evaluation layouts. This bounds possible pledge-only wins. The bot won 45 times when required to wait after period 17. These are different checks and may involve different boards.

The bot values competitive bids, hall availability and control, seat spread and current points. U starts with two additional pledges, one each in R and S, because the previous opening rarely let this bot meet the row requirements even with a low score target. Rivals retain seven apiece.

Across all 1,152 layouts, automatic crossings leave a row without any hall on 1,034. The other 118 pass only the geography test. On the seed 195 regression, opposite final boats produce identical seats and 108–0–7 scores. Only I to J preserves the bottom hall. Removing the rival hall bonus changes V's tested reply on 171 and W's on 112.

Run `npm run balance`. Set aside seeds 0–47, shuffle the rest deterministically and use two disjoint blocks of 480. Test historical probes, winning development scripts and example fixture wins on the second block. The strategy alarm is above 60%. These checks cover sampled plans and policies. They do not rule out a stronger plan or measure human difficulty.
