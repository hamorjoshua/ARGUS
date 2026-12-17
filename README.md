# ARGUS

Play **Guild Assembly** in a browser. Serve this directory over HTTP with `python3 -m http.server 3000` and open [the Winter Parliament](http://localhost:3000/assembly.html). The game opens on the last crossing of seed 195. Compare the automatic boat with directing I to J. **New game** starts any seed from 0 to 1151 at period 1. **Undo** steps back one order. Progress lives in the current tab.

Each guild keeps a hall in its unique largest settlement. Win a hall seat in every row at the final vote. A tied guild loses its hall, and pledges can change who wins a seat after the boats stop.

Run `npm run assembly` to check every layout and the late rival comparison. Use `npm run winter -- assembly 195` for the command-line game.

[Assembly rules](DESIGN.md#guild-assembly) · [Catalogue results](docs/Balance-Findings.md#guild-assembly) · [Original rules 3 checks](BALANCE.md)

The forecast lists each row’s seat count and hall ownership after the rival replies. **Unheld** means the row has a hall you do not control. **No hall** can still change while boats remain. **Impossible** means the last crossing leaves this row without a hall. You can still play through to compare endings.

Run `npm run pledges` to search the 118 layouts where automatic boats leave a hall in every row. The [saved results](docs/balance/ARGUS-pledges.json) include 58 verified wins and 60 unresolved layouts. The original rules 3 campaign is unchanged.
