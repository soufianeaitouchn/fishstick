# Algorithm comparison

Greedy (Nez), Minimax with alpha-beta (Sufian) and Monte Carlo Tree Search (Abdelouafi), measured on the same machine, the same positions and the same shared evaluation (material plus piece-square tables, mate ±1000, draw 0).

Measured on 2026-12-13 (after the MCTS optimisation) in a Linux cloud container with Node 22, one run each, using `npm run compare` (`scripts/compare.js`). Times on your own machine will differ. Greedy and Minimax are deterministic, so their position counts and moves will not change. MCTS uses a fixed random seed, but it runs for a fixed time (1 s, its default thinking time in the app), so a faster machine runs more simulations and can choose a different move.

## Fixed positions

Greedy and Minimax: full searches with no time limit, so every position is counted. MCTS has no depth, so it gets its default thinking time of 1 s per move; "Tree depth" is how deep its tree grew. For MCTS, "Positions evaluated" is the number of playouts (one evaluation each).

| Test position | FEN | Algorithm | Depth | Positions evaluated | Simulations | Tree depth | Time (ms) | Selected move | Score |
|---|---|---|---:|---:|---:|---:|---:|---|---:|
| Start position | `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1` | Greedy | 1 | 20 | – | – | 5 | Nc3 | 0.5 |
| Start position | `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1` | Minimax | 2 | 59 | – | – | 18 | Nc3 | 0 |
| Start position | `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1` | Minimax | 3 | 612 | – | – | 148 | Nc3 | 0.5 |
| Start position | `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1` | MCTS | – | 4,423 | 4,423 | 4 | 965 | d4 | 0.57 |
| Italian opening, Black to move | `r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3` | Greedy | 1 | 31 | – | – | 13 | Nf6 | 0.3 |
| Italian opening, Black to move | `r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3` | Minimax | 2 | 714 | – | – | 321 | Nf6 | -0.2 |
| Italian opening, Black to move | `r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3` | Minimax | 3 | 6,887 | – | – | 2544 | Nf6 | 0.2 |
| Italian opening, Black to move | `r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3` | MCTS | – | 3,568 | 3,568 | 4 | 1000 | Nge7 | 1.16 |
| Poisoned pawn: Qxf7+ is met by Kxf7 | `rnbqkbnr/ppp2ppp/8/3pp3/4P3/5Q2/PPPP1PPP/RNB1KBNR w KQkq - 0 3` | Greedy | 1 | 39 | – | – | 8 | exd5 | 0.95 |
| Poisoned pawn: Qxf7+ is met by Kxf7 | `rnbqkbnr/ppp2ppp/8/3pp3/4P3/5Q2/PPPP1PPP/RNB1KBNR w KQkq - 0 3` | Minimax | 2 | 459 | – | – | 194 | exd5 | 0.45 |
| Poisoned pawn: Qxf7+ is met by Kxf7 | `rnbqkbnr/ppp2ppp/8/3pp3/4P3/5Q2/PPPP1PPP/RNB1KBNR w KQkq - 0 3` | Minimax | 3 | 4,061 | – | – | 1886 | exd5 | 0.95 |
| Poisoned pawn: Qxf7+ is met by Kxf7 | `rnbqkbnr/ppp2ppp/8/3pp3/4P3/5Q2/PPPP1PPP/RNB1KBNR w KQkq - 0 3` | MCTS | – | 3,595 | 3,595 | 4 | 997 | Qe2 | 0.19 |
| Mate in one (Ra8#) | `6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1` | Greedy | 1 | 17 | – | – | 2 | Ra8# | 1000 |
| Mate in one (Ra8#) | `6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1` | Minimax | 2 | 17 | – | – | 10 | Ra8# | 999 |
| Mate in one (Ra8#) | `6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1` | Minimax | 3 | 17 | – | – | 9 | Ra8# | 999 |
| Mate in one (Ra8#) | `6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1` | MCTS | – | 17 | 17 | 1 | 6 | Ra8# | 999 |

## Bot vs bot

Default app settings: 3,000 ms time limit per move, MCTS thinking time 1,000 ms, no opening book, games stopped after 120 plies. MCTS receives the positions already played, so it avoids repetitions. "Cut off" counts moves where a Minimax search hit the time limit before finishing a depth. MCTS always uses its whole time budget, so the column does not apply to it.

| White | Black | Result | Plies | Material at the end (White's view) | White avg ms/move | Black avg ms/move | White moves cut off | Black moves cut off |
|---|---|---|---:|---:|---:|---:|---:|---:|
| Greedy | Minimax d2 | Checkmate. Black wins. | 26 | -3 | 9 | 465 | 0 | 0 |
| Minimax d2 | Greedy | Checkmate. White wins. | 71 | +14 | 226 | 4 | 0 | 0 |
| Minimax d2 | Minimax d3 | Checkmate. White wins. | 103 | +16 | 390 | 1550 | 0 | 13 |
| Minimax d3 | Minimax d2 | Checkmate. White wins. | 111 | +14 | 1443 | 327 | 13 | 0 |
| MCTS | Greedy | Checkmate. White wins. | 47 | +23 | 872 | 8 | – | 0 |
| Greedy | MCTS | Checkmate. Black wins. | 48 | -18 | 8 | 929 | 0 | – |
| MCTS | Minimax d2 | Checkmate. Black wins. | 46 | -2 | 825 | 432 | – | 0 |
| Minimax d2 | MCTS | Checkmate. White wins. | 55 | +21 | 462 | 889 | 0 | – |

Game records:

- **Greedy vs Minimax d2:** 1. Nc3 Nc6 2. Nf3 Nf6 3. d4 d5 4. Nxd5 Qxd5 5. e4 Nxe4 6. Be3 e6 7. Bd3 Bb4+ 8. Kf1 O-O 9. Bxe4 Qxe4 10. Kg1 Bd7 11. Ne5 Nxe5 12. dxe5 Bc6 13. Bxa7 Qxg2#
- **Minimax d2 vs Greedy:** 1. Nc3 Nc6 2. Nf3 Nf6 3. d4 Nxd4 4. Nxd4 d5 5. Bf4 e5 6. Bxe5 Be6 7. e3 Bd6 8. Bb5+ Kf8 9. Nxe6+ fxe6 10. Qd4 Bxe5 11. Qxe5 Kg8 12. Qxe6+ Kf8 13. O-O Qd6 14. Qxd6+ cxd6 15. Rad1 Kf7 16. Nxd5 Nxd5 17. Bc4 Ke6 18. Bxd5+ Ke5 19. f4+ Kf5 20. e4+ Kf6 21. Bxb7 d5 22. Bxa8 Rxa8 23. exd5 Kf5 24. Rde1 Rd8 25. Re5+ Kf6 26. Kf2 Rxd5 27. Rxd5 Ke6 28. Ra5 a6 29. Ke3 h6 30. Ke4 Kd6 31. Kd4 Ke6 32. f5+ Kd6 33. Rxa6+ Kc7 34. Ra7+ Kd6 35. Re1 h5 36. Re6#
- **Minimax d2 vs Minimax d3:** 1. Nc3 Nc6 2. Nf3 Nf6 3. d4 d5 4. e3 Be6 5. Bd3 Qd6 6. O-O O-O-O 7. Nb5 Qb4 8. Ne5 Kb8 9. Nxc6+ bxc6 10. a3 Qa5 11. Bd2 Qb6 12. Nc3 Qxb2 13. Rb1 Qxb1 14. Qxb1+ Ka8 15. Qb2 Rb8 16. Qc1 Bd7 17. Qd1 e6 18. a4 Bd6 19. Qf3 c5 20. a5 Rb2 21. Bc1 Rb4 22. Ba3 Rb7 23. Bxc5 Bxc5 24. a6 Rb2 25. dxc5 Kb8 26. Qg3 Rg8 27. Qe5 Rb4 28. Re1 Ng4 29. Qh5 Rf8 30. Qxh7 Re8 31. Qxg7 Bc6 32. f3 Nxe3 33. Rxe3 d4 34. Qg4 Rb1+ 35. Nxb1 dxe3 36. Qg5 e5 37. Qxe3 Bd5 38. Nc3 Bc6 39. Ne4 f5 40. Nf6 f4 41. Qe1 Re7 42. Ng4 Re8 43. Nxe5 Ka8 44. Qc3 Ba4 45. Qb2 Rb8 46. Be4+ c6 47. Qc1 Rf8 48. Qd2 Bb5 49. Qd7 Rb8 50. Bxc6+ Bxc6 51. Qxc6+ Rb7 52. Qxb7#
- **Minimax d3 vs Minimax d2:** 1. Nc3 Nc6 2. Nf3 Nf6 3. d4 d5 4. Qd3 Be6 5. Bf4 Qd7 6. Ne5 Nxe5 7. dxe5 Bf5 8. Qd4 Nh5 9. Be3 e6 10. O-O-O c5 11. Qh4 Bg6 12. Kb1 Be7 13. Bg5 Bxg5 14. Qxg5 Qe7 15. Qe3 d4 16. Qf3 dxc3 17. g4 cxb2 18. gxh5 Bf5 19. e4 Bxe4 20. Qxe4 O-O 21. Kxb2 Qg5 22. Be2 Rad8 23. Kb1 Rxd1+ 24. Rxd1 Re8 25. Bf3 Rb8 26. Re1 Qf5 27. Qxf5 exf5 28. Kb2 g6 29. hxg6 hxg6 30. Kc3 f4 31. Kc4 b6 32. Be4 Rd8 33. Bd5 g5 34. Rg1 b5+ 35. Kxc5 Rc8+ 36. Bc6 b4 37. Rxg5+ Kh7 38. Rf5 Kg6 39. Rxf4 Rh8 40. Rf6+ Kg7 41. Bd5 Rxh2 42. Rxf7+ Kg6 43. Kxb4 Rh7 44. Rxh7 Kxh7 45. Be4+ Kg8 46. e6 Kg7 47. Kc5 Kf6 48. Kd6 a6 49. e7 Kf7 50. Bc6 Kg6 51. e8=Q+ Kg5 52. Bb7 a5 53. Qe5+ Kg6 54. Be4+ Kf7 55. Bh7 Kf8 56. Qe7#
- **MCTS vs Greedy:** 1. d4 Nc6 2. a3 Nxd4 3. Nd2 Nxc2+ 4. Qxc2 Nf6 5. Qd1 d5 6. e4 Nxe4 7. h3 Nxd2 8. Bxd2 Bxh3 9. Nxh3 e5 10. Ke2 Bxa3 11. bxa3 O-O 12. f4 exf4 13. Kf3 Qf6 14. Ra2 Rad8 15. Be2 Rfe8 16. Bb5 Re2 17. Kxe2 f3+ 18. gxf3 Qxf3+ 19. Kxf3 d4 20. Bc4 d3 21. Nf4 Re8 22. Bxd3 Re2 23. Qxe2 a6 24. Qe8#
- **Greedy vs MCTS:** 1. Nc3 Nc6 2. Nf3 Nf6 3. d4 e5 4. Nxe5 Nxe5 5. dxe5 Ng4 6. Qxd7+ Bxd7 7. e4 f6 8. exf6 Nxf6 9. Be3 Bb4 10. Bxa7 Nxe4 11. Bd4 Qb8 12. Bxg7 Rg8 13. Bd3 Nxc3 14. Bxc3 Be6 15. Bxb4 Rg4 16. Bxh7 Rxb4 17. O-O Rb6 18. Be4 Rxb2 19. Bxb7 Rxb7 20. Rad1 Qc8 21. Rd7 Bxd7 22. Re1+ Kf8 23. Re7 Kxe7 24. a3 Rb1#
- **MCTS vs Minimax d2:** 1. d4 Nc6 2. Nc3 Nf6 3. Bg5 h6 4. Bxf6 exf6 5. e3 d5 6. Nxd5 Qxd5 7. c4 Bb4+ 8. Ke2 Qxc4+ 9. Kf3 Ne5+ 10. Kg3 Qd5 11. e4 Qxe4 12. f3 Qg6+ 13. Kf2 Nc6 14. Bd3 Bf5 15. Bxf5 Qxf5 16. g4 Qe6 17. Ne2 O-O 18. d5 Bc5+ 19. Kg2 Qe3 20. dxc6 Qf2+ 21. Kh3 Qxf3+ 22. Kh4 g5+ 23. Kh5 Qh3#
- **Minimax d2 vs MCTS:** 1. Nc3 Nc6 2. Nf3 Nf6 3. d4 e5 4. dxe5 Ng4 5. Bg5 Be7 6. Bxe7 Kxe7 7. Nd5+ Ke6 8. Ng5+ Qxg5 9. Nxc7+ Ke7 10. Qd6+ Kd8 11. Nxa8 f5 12. Nc7 Ngxe5 13. Ne6+ Ke8 14. Nxg5 Nf7 15. Nxf7 Kxf7 16. Qd5+ Kf6 17. e4 fxe4 18. Bc4 Na5 19. Qxa5 b6 20. Qxa7 b5 21. Qd4+ Kf5 22. Qxg7 bxc4 23. Qxh8 c3 24. Qxc8 cxb2 25. Rb1 Kg4 26. Qxd7+ Kh4 27. Qf5 h5 28. Qf4#

## Choosing the MCTS playout length

Before the optimisation, MCTS was tried with different playout lengths and exploration constants (C), at 1 s per move, against Greedy and Minimax depth 2 with each colour (one game each, stopped after 100 plies). "Win" and "loss" are from MCTS's side.

| Playout plies | C | vs Greedy (MCTS White) | vs Greedy (MCTS Black) | vs Minimax d2 (MCTS White) | vs Minimax d2 (MCTS Black) |
|---:|---:|---|---|---|---|
| 0 (evaluation only) | 0.5 | win | win | loss | loss |
| 2 | 0.5 | win | win | loss | loss |
| 4 | 0.4 | win | win | loss | loss |
| **4** | **0.7** | **win** | **win** | **loss** | **loss** |
| 6 | 0.4 | win | win | loss | loss |
| 6 | 0.7 | stopped at 100 plies, +9 material | stopped at 100 plies, +13 material | loss | loss |
| 10 | 1.0 | draw | win | loss | loss |

Every short-playout version beats Greedy and loses to Minimax. Longer playouts (10 plies) were the weakest: each playout costs more, so there are fewer simulations, and a long sequence of random moves says less about the position. **4 plies with C = 0.7** was chosen (recorded in `decisions.md`). One game per setting is a small sample, so this is a rough choice, not a precise tuning.

## Observations

**Speed and explored positions.** Greedy scores one position per legal move (17 to 39 here) and answers in under 10 ms. Minimax depth 2 needs 17 to 714 evaluations (under 0.3 s) thanks to alpha-beta pruning and move ordering; depth 3 needs 17 to 6,887 (up to 2.5 s), and in the bot games 13 of its moves hit the 3 s limit. MCTS is an *anytime* algorithm: it uses its thinking time (1 s) and runs about 3,500 to 4,400 simulations of 4 plies each. Its cost is set by its thinking time, not by the position. Before the optimisation it needed 3 s for 1,800 to 2,800 simulations (see "MCTS optimisation" below).

**Mate in one.** All three bots play Ra8#. MCTS tries every root move once, sees that Ra8# ends the game, and stops after 17 simulations (6 ms) instead of using its whole thinking time.

**Opening moves.** Greedy and Minimax play Nc3 from the start position; MCTS plays d4. In the Italian, Greedy and Minimax play Nf6, MCTS plays Nge7. All are reasonable developing moves.

**Poisoned pawn (Qxf7+ Kxf7).** None of the bots falls for Qxf7+. Greedy and Minimax play exd5. MCTS plays Qe2, a safe but passive queen move: it doesn't prove the capture is bad like Minimax does, it just sees that its practice games after Qxf7+ go badly.

**Scores.** Greedy and Minimax scores are evaluations of a position the bot expects. The MCTS score is an average of noisy practice games converted back to pawns, so it is less precise (for example +1.17 in the Italian, where the others say about 0).

**Greedy vs Minimax.** Minimax depth 2 wins both games. Greedy grabs material without checking the reply (4. Nxd5 Qxd5 loses a knight for a pawn).

**MCTS vs Greedy.** MCTS wins both games by checkmate in 47 and 48 plies, with +23 and +18 material, thinking under 1 s per move. Greedy's one-move horizon keeps giving away pieces (for example 6. Qxd7+ Bxd7, losing the queen for a pawn), and MCTS's playouts with recaptures notice those replies. Before the repetition fix, the same two games ended in draws by threefold repetition with MCTS far ahead.

**MCTS vs Minimax.** Minimax depth 2 wins both games (−2 and +21 material from White's view). MCTS only *samples* the opponent's replies, so in a tactical game like chess it sometimes misses the one reply that loses a piece (6. Nxd5 Qxd5 gives a knight for a pawn). Minimax checks *every* reply, which is exactly what chess tactics need. With so few simulations, MCTS's statistics are too rough to compete.

**Minimax depth 2 vs depth 3.** Each side won as White, so this pair is even here; 13 of depth 3's moves were cut short by the time limit, so it often played with a depth-2 result anyway.

**Summary.**

| | Greedy | Minimax (alpha-beta) | MCTS |
|---|---|---|---|
| Idea | best immediate score | every line to a fixed depth, opponent plays its best reply | many short random-ish practice games, focus on the moves that do well |
| Models the opponent | no | yes, exactly | yes, by sampling |
| Cost per move | tiny (one evaluation per move) | grows ~10× per extra ply | whatever time it is given (1 s by default) |
| Strength here | weakest | strongest | between the two |
| Best suited to | quick baseline | tactical games like chess | games with huge branching or no good evaluation (Go), especially with a learned evaluation (AlphaZero) |

## MCTS optimisation: before and after

The first MCTS took the full 3 s on every move. Changes (details in `mcts-notes.md`): chess.js's fast internal move functions instead of the public ones, early stopping when the most visited move can no longer change, its own thinking time (1 s by default), and avoiding positions already played.

| | Before | After |
|---|---:|---:|
| Simulations per second (start position) | about 920 | about 4,500 |
| Time per move in the app | 3 s | 1 s (a few ms for a mate in one or a forced move) |
| Simulations per move (fixed positions) | 1,851 to 2,752 | 3,568 to 4,423 |
| vs Greedy (2 games) | 2 wins, 77 and 96 plies | 2 wins, 47 and 48 plies |
| vs Minimax d2 (2 games) | 2 losses | 2 losses |

Head to head (separate test games, other processes running at the same time): **new MCTS at 1 s vs old MCTS at 3 s: 1 win each** (each won as Black), so the same strength at a third of the time. **New at 3 s vs old at 3 s:** the new one was far ahead in both games (+28 and +31 material) but drew one and the other was stopped at 120 plies, before the repetition fix.

## History: Depth-Limited DFS (removed)

The original plan had Sufian implement Depth-Limited DFS. Measured on 2026-12-10 with a material-only evaluation, it kept the best leaf for the bot and so assumed the opponent would cooperate: depth 2 played the same moves as Greedy, and depth 3 was *weaker* (it lost to depth 2 and chose Ra2 over Ra8# in a mate in one). That is why it was replaced by Minimax (see `decisions.md` and `minimax-notes.md`). The full DFS tables are in this file's git history.
