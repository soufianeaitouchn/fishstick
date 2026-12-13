# Shared technical decisions

Record every decision that affects more than one person here, with the date.

| Date | Decision | Why |
|---|---|---|
| 2026-12-08 | React + Vite, JavaScript (`.js` / `.jsx`) | Simple setup, runs fully in the browser |
| 2026-12-08 | `chess.js` for rules, `react-chessboard` for the board | Nobody re-implements chess rules |
| 2026-12-08 | Vitest for tests, npm as package manager | Works with Vite out of the box |
| 2026-12-10 | Evaluation for v1: material only (pawn 1, knight 3, bishop 3, rook 5, queen 9), checkmate ±1000, every draw 0 | Matches the evaluator both bots' tests were written against, and the spec asks for a simple first version. Centre and mobility bonuses are left as an optional improvement (see `ALGORITHM_COMPARISON.md` for why they would help). |
| 2026-12-10 | Default DFS depth: **2** plies (the UI offers 1 to 4) | A full depth-2 search costs 400 to 1,400 leaves and finishes in under 250 ms on our test positions. Depth 3 costs 9,000 to 52,000 leaves and 1 to 10 s, so it often hits the time limit and only searches the first few root moves. Measurements are in `ALGORITHM_COMPARISON.md`. |
| 2026-12-10 | Bot time limit in the app: **3,000 ms** per move (the UI offers 1, 3, 5 and 10 s) | Long enough that depth 2 is never cut short, short enough that the page is not frozen for long (searches run on the main thread). The bot functions keep their own default of 1,000 ms when called without `timeLimitMs`. |
| 2026-12-10 | The UI always promotes a pawn to a queen | Saves a promotion dialog; underpromotion is almost never better with a material-only evaluation. |
| 2026-12-10 | The UI waits 250 ms before starting a bot search | Gives React time to show "Bot is thinking…" before the search blocks the page. |
| 2026-12-12 | **Proposed (needs team OK):** evaluation v2 = material + piece-square tables (Michniewski's "Simplified Evaluation Function": centre pawns and knights, development, castled king, rook on the 7th, king to the centre in the endgame). Still in pawn units; `materialBalance` and `positionalBonus` are exported separately | With material only, every quiet move scored 0 and all bots played the first legal move (a3, Rb8...). With the tables they develop pieces, take the centre and castle. Same function for all bots, so the comparison stays fair. The numbers in `ALGORITHM_COMPARISON.md` were measured with v1 and need `npm run compare` again. |
| 2026-12-13 | **Depth-Limited DFS removed; Minimax + alpha-beta replaces it** as Sufian's bot. The app offers Greedy and Minimax; `dfs.js`, its tests and `dfs-notes.md` are deleted; the compare script now measures Greedy vs Minimax | DFS keeps the best leaf without modelling the opponent, so it plays for the opponent's blunders and deeper search made it weaker (see the old results in `ALGORITHM_COMPARISON.md`). Minimax answers the same question correctly. This changes the original assignment, so the team and teacher should confirm. |
| 2026-12-13 | New interface: start menu with every setting, Bot vs Bot mode, flip board, click-to-move, green and beige design (Young Serif and Hanken Grotesk, installed as npm packages so it works offline) | Settings no longer sit above the board during a game, and the two algorithms can be compared by playing each other. |
| 2026-12-13 | Optional `trace: true` on `getBotMove`: the result also lists the moves the bot considered. Off by default | Lets the UI replay the real search as ghost moves. Tests check that it never changes the chosen move, score or position count. |
| 2026-12-13 | Bots run in a Web Worker (`botClient.js`) instead of the main thread | The page froze for up to the whole time limit. `getBotMove` itself stays synchronous, so tests and `npm run compare` are unchanged. |
| 2026-12-13 | Opening book (`src/engine/openingBook.js`): 30 well-known lines (Italian, Ruy Lopez, Sicilian, French, Caro-Kann, Queen's Gambit, King's Indian, English, Réti...). With "Random openings" ticked (default in the app), any bot plays a random book move while the game is in the book, then searches normally | All bots are deterministic, so every game started the same way. The book is off unless `useOpeningBook: true` is passed, so tests and `npm run compare` stay repeatable. Book moves show `fromBook: true` and 0 positions evaluated. |
| 2026-12-12 | Minimax + alpha-beta added as a **third** bot (`minimax`), next to Greedy and DFS | Shows the effect of modelling the opponent. Greedy and DFS are unchanged, so their comparison still holds. Uses the same evaluation, result shape and UI depth setting. See `docs/minimax-notes.md`. |

## Still to decide

- **Teacher approval of replacing DFS with Minimax** (pending: someone needs to ask the teacher; see spec section 1).
- **Who prepares the final report and presentation** (pending: team decision).
