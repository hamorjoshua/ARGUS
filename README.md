# ARGUS · The Winter Parliament

Serve the checkout with `python3 -m http.server 3000` and open [the game](http://localhost:3000/).

Play U on any verified seed from 0 to 1151. Tap two islands to direct a boat or two ropes to transfer a pledge. You can also drag between them. **Layouts → Last crossing** opens period 17 on seed 195. Try the automatic boat, then direct I to J. Select **Current** to compare the signed layout with the draft. Check the bottom row before confirming. Use **Undo** to revisit a signed choice. Progress lives in the tab.

Guild halls apply to every target. Both rivals evaluate one move throughout. The separate late challenge remains in the archive.

[Title screen](docs/title-screen.jpg) · [Portrait board](docs/portrait-board.png) · [Wide board](docs/wide-board.jpg) · The last crossing from Inch to Jetty

## Rules and checks

[Rules 4](DESIGN.md) · [Provisional balance](BALANCE.md) · [Interface](THEME_AND_UX.md)

Use Node.js 20 or newer. Run `npm test` for the rules and fixtures, then `npm run balance` for the three checks. No package installation is needed.

The Git tag `lab-2026-12-17` preserves the pre-cleanup main branch, including the archived studies, tools and route data. Inspect it with `git ls-tree -r --name-only lab-2026-12-17`.

## Board playback

Open the title screen to choose Normal, Half speed or Instant. Tap anywhere during a turn or press Escape to skip. The system’s reduced motion setting takes precedence. The games share the preference on the same origin. Each standalone checkout includes the shared step runner in `steps.mjs` and text-free artwork in `pieces/`.

Run `python tools/check_board.py` with Python Playwright and Chromium installed to check the board at phone and desktop widths, signing, interruptions and reduced motion. The check serves this checkout on a temporary loopback port and uses an isolated browser session.

## Tips and home-screen artwork

Tap the game title to turn tips on or off, or choose **Show every tip again**. Open **Rules · Tips** below the board to reread filed notes. The reading list and setting are saved per game on this device. The ordered conditions live in `hints.mjs`. The shared `tips.mjs` waits for dialogs and animations to finish and limits ordinary notes to one per turn.

The notes use the automatic crossing and the projected vote to identify a threatened seat or a pledge that can change a guild’s allegiance. Boats and pledges are available from the start.

Run `npm run build` for a Pages-ready `dist/` with relative manifest and icon links. The build adds startup links for 20 device profiles in both orientations. To refresh the checked-in artwork from `docs/icon-master.png`, run `node tools/icons.mjs` with ImageMagick’s `convert` installed. Normal builds use the exported PNGs directly.
