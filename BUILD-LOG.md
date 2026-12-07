# Build log — The Lighthouse Keeper's Last Candle

**Game name (use for `--title` at submit):** The Lighthouse Keeper's Last Candle
**Competition:** best-point-and-click-game-20261206-2000 ($100, top 50 paid, deadline 2026-12-08 04:00 CST)
**Entry directory:** `~/workspace/makefun/pnc-game-entry/`

## What the game is

A complete 2D canvas point-and-click adventure, original in idea, art, names and
dialogue, drawn entirely in code (no borrowed images, no network requests).

You are Wren, the new keeper of Emberwick Light. The great lamp is dark, and the
supply ship rounds the point at midnight. Three jobs stand between the dark and
the dawn — oil for the tank, a clean lens, a spark for the wick — while Marlow,
the clockwork gardener, remembers everything you have done and his lines change
after each solved step (five dialogue stages, from the first meeting to the
congratulation). The story clock runs from 11:20 pm; the win screen reports how
many minutes to spare, how long the work took, and how many clicks.

**The three puzzles (story-chained, not combine-everything):**
1. Take the brass oil can in the garden → fill it at the oil barrel → pour it
   into the lamp (the tank drinks, the "OIL" gauge changes).
2. Take Marlow's polishing cloth from the shed drawer → wet it in the rain
   barrel → wipe the salt-clouded lens (the glass visibly clears).
3. Talk to Marlow once oil and lens are done → he hands over his flint striker
   ("four thousand strikes, never once failed me") → light the wick → the beam
   sweeps and the ship turns toward the light.

**Two rooms:** the Lamp Room (the great Fresnel lens as focal point, Marlow,
oil barrel, stairs, round window on the moonlit sea and the distant ship) and
the Keeper's Garden (cottage, tool shed, rain barrel, marigolds, fireflies,
the lighthouse tower). Wrong combinations get a witty refusal line instead of
silence. A hint system (H key or the Hint button) answers to the exact job
still undone. Best lighting time is kept in localStorage.

## Controls

- Mouse: click a glowing ring to walk there and act; click a pocket to carry
  it, then click a hotspot to use it (right-click puts it away). The cursor
  turns to a pointer over hotspots and a label by the cursor promises the verb.
- H: hint. M: mute. Tab: cycle hotspots. Space / click: continue dialogue.
  R: play again after the win.

## Files

- `main.ts` — copies `game/` + `screenshots/` to `/output`, writes
  `/output/dossier.json` with `buildDossier` (kit pattern).
- `vendor/makefun-game.ts` — kit file, copied unchanged. `serve.ts` — kit file,
  copied unchanged (`node serve.ts --port 8081`, game on http://localhost:8081).
- `game/index.html` + `game/src/` — the game, split by job:
  `config.js` (tuning + palette), `random.js` (seeded RNG), `state.js` (rules,
  inventory, puzzles, Marlow's memory, hints), `dialogue.js` (items, speakers,
  text wrap), `scenes.js` (rooms, hotspots, seeded scenery), `input.js`
  (pointer + keyboard), `render.js` (all canvas painting), `sound.js`
  (WebAudio chimes, no audio files), `shots.js` (`?shot=` staging), `main.js`
  (boot + loop + click resolution).
- `screenshots/` — 3 real renders (see below). `shots.json` — the shot list.
- `README.md` (competition template), `LICENSE` (MIT), `.makefun/owner.json`
  (wallet 7DKE2rx5btotYXvhmzqifwHiFHKyXywd7rKg4RcQNJs8).

**Note for the parent:** the README's referral code is set to the account
handle `quick-wren-29-7083` (no referral code was on file) — check before
submit. The repo name in the README is `the-lighthouse-keepers-last-candle`
(owner `zxi557889-png`); adjust if the repo is named differently.

## Local verification (all done 2026-12-07)

1. **Deterministic build:** `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
   exits 0 and writes `out/dossier.json` + `out/game` + `out/screenshots`;
   run twice, `diff -r` identical. Dossier 366,989 bytes (cap 1.5 MiB), lists
   all 11 game source files and all 3 screenshots. `game/` is 96 KiB, 11 files.
   No `http:`/`https:` references anywhere in the game code.
2. **Screenshots are real renders**, captured in headless Chromium via CDP
   (`?shot=start|play|end&seed=1`, 1280×800, JPEG): `1-start.jpg` 71,289 B,
   `2-play.jpg` 85,923 B, `3-end.jpg` 62,295 B — each ≤ 256 KiB, long side
   1280, short side 800. Each was read back and visually confirmed: the title
   over the lamp room; mid-puzzle with all hotspot verb labels, Marlow's
   dialogue line, the three-job checklist and two inventory objects; the win
   with the lit lamp, sweeping beam and "THE LIGHT IS LIT" banner.
3. **Full playthrough by scripted real clicks** (CDP pointer events on the
   canvas, state read live through `window.__debugGame`): title → talk →
   stairs → oil can → drawer → wet cloth → door up → fill can → pour oil
   (oil=true) → wipe lens (lens=true) → Marlow gives striker → light lamp →
   **won=true**. Final frame shows the win screen from real play
   ("Lit with 36 minutes to spare · 5 minutes of work · 12 clicks").

## Environment notes (for the record)

- This sandbox's Chromium (`/opt/meta-chromium/chrome`) refuses to start
  without a WebGL domain policy: it needs
  `--hatch-webgl-allowed-domains-file=<file>` +
  `--hatch-webgl-allowed-domains-sha256=<hex>`; the file must start with the
  line `hatch-webgl-allowed-domains-v1` and list sorted registrable domains
  (`/tmp/webgl-policy.txt` holds `example.com` for this). Its `--screenshot`
  flag exits immediately without writing a file, and headed Chrome under Xvfb
  hangs — screenshots were taken over CDP (`--remote-debugging-port=9333`)
  with a small Node WebSocket script (`/tmp/pnc-shot.mjs`).
- The same build blocks `http://localhost` navigation with
  `ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS` (even with
  `--disable-features=LocalNetworkAccessChecks`); screenshots were therefore
  taken over `file://` with `--allow-file-access-from-files`. The game itself
  makes zero network requests and `serve.ts` serves every file with HTTP 200
  (verified with curl), so the HTTP path is the same code over the same
  relative paths — only this sandbox's browser policy forced the `file://`
  route for capture.
- Two real bugs found and fixed during playtesting: `scenes.js` imported the
  scene constants from the wrong module (a `SyntaxError` at load), and the HUD
  clock printed a float ("34.1875… minutes"). Both verified fixed by the
  passing full playthrough above.
