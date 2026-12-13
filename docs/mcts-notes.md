# MCTS bot (Monte Carlo Tree Search)

**Owner:** Abdelouafi · **Code:** `src/engine/algorithms/mcts.js` · **Tests:** `src/engine/algorithms/mcts.test.js`

Abdelouafi's bot, the third algorithm next to Nez's Greedy and Sufian's Minimax. These notes are written so someone new to AI can follow them and present them.

## The idea in one sentence

Instead of calculating every possible line like Minimax, MCTS **plays lots of quick practice games in its head** and spends more and more of its time on the moves that keep winning them.

## An everyday comparison

Imagine you're choosing a restaurant in a new city with 30 options and one week.

- **Greedy** reads each menu once and goes to the one that looks best. It never checks whether the food is actually good.
- **Minimax** would try to imagine every dish at every restaurant, and every way it could go wrong. Very thorough, very slow.
- **MCTS** tries each restaurant once, then goes back more often to the ones that were good, while still trying a less-visited one now and then in case it was unlucky the first time. At the end of the week, it recommends the restaurant **it went to most often**.

That balance between **going back to what works** (exploitation) and **trying what you know little about** (exploration) is the heart of MCTS.

## The four steps

Every "practice game" (called a **simulation**) has four steps. The bot repeats them thousands of times until its thinking time runs out (1 s by default in the app, adjustable from 0.5 to 3 s).

```text
        1. Selection             2. Expansion          3. Simulation            4. Backpropagation
     follow the best-looking    add one new move      play a few quick moves    send the result back up
     moves down the tree        to the tree           and judge the position    to every move on the path

            (root)                  (root)                  (root)                   (root) +1 visit
            /    \                  /    \                  /    \                   /    \
          e4      d4              e4      d4              e4      d4              e4 +1    d4
         /  \                    /  \                    /  \                    /  \
       e5    c5                e5    c5                e5    c5                e5    c5 +1
              ↑                       \                       \                       \
          chosen here                 Nf3  (new)              Nf3                     Nf3 +1
                                                               ⋮ 4 quick moves
                                                               ⇒ "White wins 62%"
```

### 1. Selection

Start at the current position (the **root** of the tree). At each step, pick the move with the best **UCT score** and play it in your head, until you reach a position that still has moves nobody has tried yet.

**UCT** (Upper Confidence bound applied to Trees) is a simple formula:

```text
UCT = average result of this move  +  C × √( ln(visits of the parent) / visits of this move )
       ───────── exploitation ─────     ─────────────── exploration ───────────────────────
```

- The first part is high for moves that **did well** so far.
- The second part is high for moves that were **rarely tried**. Each time a move is tried, its bonus shrinks.
- **C** (`EXPLORATION = 0.7` in the code) sets the balance. Higher C = more curiosity.

### 2. Expansion

Add **one** new move to the tree (one we've never tried from that position). Forcing moves (checks, captures, promotions) get added first, so the bot looks at them early.

### 3. Simulation (the "playout")

From that new position, play **4 quick moves** (`PLAYOUT_PLIES = 4`) for both sides, then ask the shared `evaluatePosition` how good the position is.

The moves are **lightly guided**, not purely random:

- 70% of the time play a random **capture** (if there is one);
- otherwise, play any random legal move.

The score from `evaluatePosition` is in pawns, so we turn it into a **chance of winning** between 0 and 1 with the Elo formula (`scoreToWinChance`):

| Score (pawns) | 0 | +1 | +3 | +9 | mate |
|---|---|---|---|---|---|
| Win chance | 50% | 64% | 85% | 99.5% | 100% |

### 4. Backpropagation

Go back up the path to the root. Every move on the way gets **+1 visit** and adds the result to its total. A result that is good for White is bad for Black, so each move stores it **from the point of view of the side that played it**.

### Choosing the move

When the time is up, the bot plays the **most visited** root move, not the one with the highest average. A move with a 90% average after 3 visits could just be lucky; a move with 60% after 800 visits is a reliable result.

## Example

In the position `4k3/8/4p3/3p4/8/8/8/3QK3 w` White's queen can take the pawn on d5, but the pawn on e6 takes the queen back.

- **Greedy** sees "I win a pawn" and plays Qxd5.
- **Minimax** sees exd5 and rejects Qxd5.
- **MCTS** tries Qxd5 a few times. In its practice games Black usually recaptures (captures are preferred in playouts), so Qxd5 wins only 55% of them, against about 80% for quiet queen and king moves. The UCT formula stops choosing it: with 400 simulations, Qxd5 gets 11 visits and its most common line is Qxd5 exd5. The most visited move, Qa1 (57 visits, 84%), is played. The bot doesn't "prove" Qxd5 is bad like Minimax does; it just notices that it keeps going badly.

## What the app shows

- **Ghost moves:** the two runner-up moves and the chosen move, each with the line its simulations followed most often, and the share of practice games it won.
- **Search table:** practice games (simulations), tree size (positions stored in the tree), depth the tree reached, time.
- **Player bar:** "plays practice games for 1 s" instead of "looks N ahead", because MCTS has no fixed depth: the tree grows deeper where the good moves are.
- **Start menu:** "How long it thinks" (0.5, 1, 2 or 3 s) when MCTS is picked, like the depth setting for Minimax.

## Settings and why

| Setting | Value | Why |
|---|---|---|
| `PLAYOUT_PLIES` | 4 | We tried 0, 2, 4, 6 and 10 (1 s per move, games against Greedy and Minimax depth 2). All short playouts beat Greedy; 10 plies drew one game against Greedy, because each playout costs more (fewer simulations) and long random sequences add noise. 4 was a good middle. See `ALGORITHM_COMPARISON.md`. |
| `EXPLORATION` (C) | 0.7 | Results lie between 0 and 1, so the textbook √2 ≈ 1.41 explores too much with only ~2,000 simulations. 0.4 and 0.7 played about the same. |
| `CAPTURE_BIAS` | 0.7 | Pure random playouts ignore hanging pieces; preferring captures makes playouts closer to real play. |
| Thinking time | 1 s by default (0.5 to 3 s in the menu) | MCTS is an **anytime** algorithm: it can stop whenever and still give an answer, so it uses its whole thinking time unless it stops early (see below). 1 s after the optimisation plays as well as 3 s before it. The game's time limit stays the upper bound. |
| `UNTIMED_SIMULATIONS` | 400 | With no time limit (tests), it stops after 400 simulations so tests are quick. |
| Random seed | fixed (`seededRandom(1)`) | "Random" moves come from a seeded generator, so the same position gives the same move. That makes tests and comparisons repeatable. |

## Strengths and weaknesses

**Strengths**

- Needs no depth setting and is an anytime algorithm: more time = better answer.
- Doesn't need a perfect evaluation: it averages many noisy results.
- It's the family of algorithms behind AlphaGo and AlphaZero (which replace random playouts with a neural network), so it shows a different way to think than Minimax.

**Weaknesses (honest, for the presentation)**

- **Chess is tactical.** One missed reply can lose a piece. Minimax checks every reply; MCTS only samples some. That's why MCTS beats Greedy but loses to Minimax depth 2 in our tests.
- **Few simulations.** Even after the optimisation below, the bot runs about 3,500 to 4,500 simulations per second. Real MCTS engines run millions.
- **Noisy scores.** The score shown is an average of random games turned back into pawns, so it can jump around between moves (this can also make the trash talk call a "blunder" that wasn't one).
- **Repeatability depends on time.** With a time limit, a faster computer runs more simulations and may choose another move. With `simulations` fixed and `timeLimitMs: 0`, it is fully repeatable.

## Optimisation: from slow to 3 times faster

The first version took the full 3 s on every move, which felt slow. Here is what was measured and changed (all measured on the same machine).

**1. Measure first.** A profile showed that about 80% of the time went into chess.js's *public* functions, not into MCTS itself. `moves()` writes every move in chess notation ("Nxe5+"), which means trying each move to see if it gives check, and `undo()` builds a full description of the move it takes back. MCTS never needs either.

**2. Faster moves (about 5× more simulations).** chess.js has fast internal versions (`_moves`, `_makeMove`, `_undoMove`). `fastMoves.js` uses them behind three small functions (`legalMoves`, `playMove`, `undoMove`):

| | Moves + play + undo per second (busy middlegame) | Simulations in 3 s (start position) |
|---|---:|---:|
| Before (public API) | about 3,500 | 2,752 |
| After (internal API) | about 18,000 | 13,370 |

Because these functions are not officially documented, `fastMoves.test.js` checks that they give exactly the same moves and positions as the public API (castling, en passant, promotion), and the code falls back to the public API if a future chess.js removes them.

**3. Stop early when the answer can't change.** MCTS plays the most visited move. Every 50 simulations (or each time, when it has a time limit) it estimates how many simulations are left. If the runner-up couldn't catch the leader even with all of them, it stops. It also plays at once when there is only one legal move or a mate in one. The result shows `stoppedEarly: true`. This never changes the chosen move. It just stops wasting time.

**4. Less time per move.** Since 1 s now gives more simulations (about 4,000) than 3 s did before (about 2,000 to 2,800), MCTS gets its own thinking time, 1 s by default, instead of the game's 3 s time limit.

**Did it get weaker?** No. In test games, the new MCTS at **1 s** against the old MCTS at **3 s** won one game each (each side won as Black). So it plays at the same level 3 times faster. Given the same 3 s, the new version is stronger: it was far ahead in both games (+28 and +31 in material), but it couldn't finish them. One ended in a draw and the other was stopped at 120 plies. Converting a won endgame needs a precise plan, which random practice games are bad at (step 5 helps with the repetitions).

**Ideas considered but not done:**
- *Stop when one move "clearly" leads (for example twice the visits of the next one).* Tested on 9 positions: the leader at that point was often not the final choice, so it would have made the bot worse.
- *Reuse the tree from the previous move.* The bot runs in a Web Worker that gets only the position (FEN) each time, so keeping the tree would mean changing the shared bot interface for everyone.

**5. Avoid draws by repetition.** Rerunning the comparison after steps 1 to 4 showed a new problem: MCTS was far ahead against Greedy (+8 and +20) but both games ended in a draw by threefold repetition. The bot only receives the current position, so it didn't know it was repeating itself. Now the app (and `npm run compare`) also sends the positions already played (`previousPositions`), and a move that goes back to one of them counts as a draw (50%) in the practice games. A winning bot then prefers any other move.

## Possible improvements

- Smarter playouts (e.g. play the best capture by value, not a random one).
- Stop playouts only when the position is quiet (no captures pending).
- Reuse the tree from the previous move (needs a change to the shared bot interface).
- Check repetitions deeper in the tree, not only for the bot's next move (see below).

## Glossary

- **Node:** a position stored in the search tree.
- **Root:** the current position, where the search starts.
- **Simulation / playout:** one quick practice game from a node.
- **Visit:** one simulation that passed through a node.
- **Exploitation / exploration:** using what worked so far / trying what we know little about.
- **UCT:** the formula that balances the two.
- **Anytime algorithm:** can be stopped at any time and still return its best answer so far.
