# Algorithm comparison

> **Note (2026-12-13):** the Depth-Limited DFS bot has since been removed and replaced by Minimax + alpha-beta, and the evaluation now includes piece-square tables. The results below are the original Greedy vs DFS measurements, kept as a record. Run `npm run compare` for current Greedy vs Minimax numbers.

Same machine, same test positions, same evaluation function (material only, mate ±1000, draw 0).

Measured on 2026-12-10 in a Linux cloud container with Node 22, one run each, using `npm run compare` (`scripts/compare.js`). Times on your own machine will differ, but the position counts and chosen moves will not, because both bots are deterministic.

## Fixed positions

Full searches (no time limit), so every leaf is counted.

| Test position | FEN | Algorithm | Depth | Positions evaluated | Time (ms) | Selected move | Score |
|---|---|---|---:|---:|---:|---|---:|
| Start position | `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1` | Greedy | 1 | 20 | 9 | a3 | 0 |
| Start position | same | DFS | 2 | 400 | 70 | a3 | 0 |
| Start position | same | DFS | 3 | 8,902 | 1,054 | d3 | 3 |
| Italian opening, Black to move | `r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3` | Greedy | 1 | 31 | 8 | Rb8 | 0 |
| Italian opening, Black to move | same | DFS | 2 | 1,016 | 172 | Rb8 | 0 |
| Italian opening, Black to move | same | DFS | 3 | 31,024 | 5,135 | Nd4 | 9 |
| White queen can grab f7 (Qxf7+ Kxf7 loses it) | `rnbqkbnr/ppp2ppp/8/3pp3/4P3/5Q2/PPPP1PPP/RNB1KBNR w KQkq - 0 3` | Greedy | 1 | 39 | 6 | exd5 | 1 |
| White queen can grab f7 | same | DFS | 2 | 1,398 | 253 | exd5 | 1 |
| White queen can grab f7 | same | DFS | 3 | 52,427 | 9,949 | Bc4 | 1000 |
| Mate in one (Ra8#) | `6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1` | Greedy | 1 | 17 | 1 | Ra8# | 1000 |
| Mate in one | same | DFS | 2 | 129 | 34 | Ra8# | 1000 |
| Mate in one | same | DFS | 3 | 2,314 | 599 | Ra2 | 1000 |

## Bot vs bot

Default app settings: 3,000 ms time limit per move, games stopped after 120 plies. Because both bots are deterministic, each pairing gives exactly one game per colour. "Cut off" counts moves where the search hit the time limit before finishing.

| White | Black | Result | Plies | Material at the end (White's view) | White avg ms/move | Black avg ms/move | White moves cut off | Black moves cut off |
|---|---|---|---:|---:|---:|---:|---:|---:|
| Greedy | DFS d2 | Checkmate, White wins | 37 | +5 | 4 | 94 | 0 | 0 |
| DFS d2 | Greedy | Checkmate, White wins | 37 | +5 | 85 | 4 | 0 | 0 |
| DFS d2 | DFS d3 | Checkmate, White wins | 21 | +7 | 175 | 2,860 | 0 | 9 |
| DFS d3 | DFS d2 | Draw by threefold repetition | 51 | −18 | 1,255 | 86 | 9 | 0 |

Game records:

- **Greedy vs DFS d2** and **DFS d2 vs Greedy** (the two games are move-for-move identical): 1. a3 Nc6 2. a4 Rb8 3. a5 Nxa5 4. Rxa5 Ra8 5. Rxa7 Rxa7 6. b3 Nh6 7. b4 Rg8 8. b5 Rh8 9. b6 cxb6 10. c3 Qc7 11. c4 Qxh2 12. Rxh2 Kd8 13. Rxh6 gxh6 14. c5 bxc5 15. d3 Ke8 16. Bxh6 Bxh6 17. d4 cxd4 18. Qxd4 Kf8 19. Qxh8#
- **DFS d2 vs DFS d3:** 1. a3 d6 2. a4 Bg4 3. a5 Nd7 4. a6 bxa6 5. Rxa6 Rb8 6. Rxa7 Rxb2 7. Bxb2 Qc8 8. Rxc7 Qxc7 9. Bxg7 Qxc2 10. Qxc2 Bxg7 11. Qc8#
- **DFS d3 vs DFS d2:** 1. d3 Nc6 2. Bg5 Rb8 3. Bxe7 Qxe7 4. d4 Nxd4 5. a3 Qxa3 6. bxa3 Bxa3 7. Rxa3 Nxe2 8. Rxa7 Nxg1 9. Rxb7 Rxb7 10. Qd6 cxd6 11. Rxg1 Rxb1+ 12. Kd2 Rxf1 13. c3 Rxg1 14. c4 Rxg2 15. c5 dxc5 16. Kc3 Rxh2 17. f3 Bb7 18. Kd3 Bxf3 19. Ke3 Kf8 20. Kxf3 Ke7 21. Kg4 Nh6+ 22. Kg5 Rg8 23. Kf4 Rh8 24. Kg5 Rg8 25. Kf4 Rh8 26. Kg5 (threefold repetition)

## Observations

**Speed and explored positions.** Greedy scores one position per legal move (17 to 39 here) and answers in under 10 ms. DFS grows by roughly the branching factor per extra ply: depth 2 costs 130 to 1,400 leaves (under 0.3 s), depth 3 costs 2,300 to 52,000 leaves (0.6 to 10 s). At about 5,000 leaves per second, a depth-3 search in a busy middlegame does not finish within the 3 s limit, and in the bot games 9 of the depth-3 bot's moves were cut off. A cut-off DFS has only looked at the first few root moves in chess.js order, so its choice is biased towards those moves. Depth 4 is not practical without pruning.

**Move quality: Greedy vs DFS depth 2.** In practice they played the same moves. The two games are identical move for move, so the result depended on which colour moved first, not on the algorithm. That follows from how this DFS works: it keeps the best leaf, so it assumes the opponent's reply will be the one that helps the bot most. A depth-2 line "my move, then the opponent's most helpful reply" almost always ranks moves the same way Greedy does.

**Move quality: deeper DFS was weaker.** DFS d3 lost to DFS d2 as Black and finished 18 points of material down as White (it only escaped through repetition). With an odd depth the bot plays two moves in every line it scores and the opponent only one, so it chases lines where the opponent blunders. Examples from the fixed positions:

- Italian opening: depth 3 plays Nd4 and expects +9, because one line has White blundering its queen.
- Queen on f3: depth 3 plays Bc4 and expects +1000, a Scholar's-mate line that needs Black to ignore Qxf7#.
- Mate in one: depth 3 plays Ra2 instead of Ra8#. Every mate scores exactly 1000, and Ra2 comes first in move order with a line where mate still follows on ply 3, so the tie goes to Ra2. Scoring mates as `1000 − ply` would make the bot prefer the quickest mate.

**Material-only evaluation.** Most quiet moves score 0, so ties are broken by chess.js move order. That is why both bots open with a3, push the a-pawn, and shuffle the rook to b8. Small bonuses for centre control or mobility would give the bots a reason to develop pieces.

**Both bots find a direct win.** Both take free material and play mate in one at depths 1 and 2. Neither of them looks at the opponent's best reply. In the queen-on-f3 position Greedy and DFS d2 rate Qxf7+ as +1, the same as exd5, and only avoid it because exd5 comes first in move order. A Minimax search would see Kxf7 and reject Qxf7+.

**Summary.** A deeper DFS is not automatically stronger: it does not model the opponent's best reply, and every extra ply makes it more optimistic as well as roughly 20 to 40 times slower. For playing against a human, DFS depth 2 is the most sensible default. Depth 3 is mainly useful to show this effect.
