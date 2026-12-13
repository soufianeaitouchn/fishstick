# Minimax bot with alpha-beta pruning

**Owner:** Sufian · **Code:** `src/engine/algorithms/minimax.js` · **Tests:** `src/engine/algorithms/minimax.test.js`

Sufian's bot. It replaced the original Depth-Limited DFS bot (removed on 2026-12-13), which searched several moves ahead but kept the single best leaf, so it assumed the opponent would cooperate. Minimax shows what changes when the bot **models the opponent**. DFS results below are kept for comparison.

> **Status:** the project spec (section 1) says to confirm with the teacher before switching to an opponent-aware algorithm. Replacing DFS changes the original assignment, so the team and teacher should confirm.

## How it works

```js
findMinimaxMove({ fen, depth = 3, timeLimitMs = 1000 })
```

Same input, output shape and shared `evaluatePosition` as the other two bots (`algorithm: "minimax"`).

### 1. Minimax

The search alternates between the two players:

- on the **bot's** turns it picks the move with the **highest** score;
- on the **opponent's** turns it picks the move with the **lowest** score (the opponent's best reply).

So a line only scores well if it is good **whatever the opponent does**. This is the key difference from DFS, which keeps the single best leaf and so assumes the opponent cooperates.

```text
                bot (max)
          Qxd5            Kd2
     opponent (min)    opponent (min)
     exd5   Ke7          ...
      -1     +8           +7
   min = -1             min = +7      → bot plays Kd2 (+7), not Qxd5
```

The old DFS bot would see the +8 leaf and play Qxd5, losing the queen; Greedy plays it too, because it only sees the pawn. The test "does not grab a defended pawn (Greedy does)" checks exactly this position.

### 2. Alpha-beta pruning

While searching, it keeps two bounds:

- **alpha**: the best score the bot is already sure of;
- **beta**: the best score the opponent is already sure of.

As soon as a line is proven worse than an alternative already found (alpha ≥ beta), the rest of that branch is skipped. The result is **identical to plain Minimax**, but far fewer positions are scored.

### 3. Move ordering

Alpha-beta prunes most when good moves are searched first, so moves are tried in this order:

1. promotions;
2. captures, most valuable victim first and least valuable attacker first (MVV-LVA: PxQ before QxP);
3. checks;
4. quiet moves, in chess.js order.

### 4. Quiescence search

When the depth limit is reached in the middle of an exchange, a plain search scores the position as if it were quiet. That is the **horizon effect**: QxP looks good at the last ply even though PxQ comes next.

So at the depth limit the bot keeps searching until the position is quiet:

- **captures** are followed for up to 4 more plies;
- on the **first** extra ply, **checks** are tried too, so a mate in one just past the horizon is not missed;
- a side **in check** must answer it: it tries every legal move and cannot stop there.

Otherwise each side may stop capturing ("stand pat") if that is better for it. Thanks to this, Minimax rejects the defended pawn even at depth 1, and sees a back-rank mate threat even at depth 1.

### 5. Iterative deepening and the time limit

It searches depth 1, then 2, ... up to `depth`, and each new depth starts with the previous best move (more cut-offs). If `timeLimitMs` (> 0) runs out, it returns the result of the **last depth it finished**. Depth 1 always finishes, so a legal move is always returned. `depthReached` is the last finished depth.

### 6. Mate scores

A mate found after *n* plies scores `1000 − n` (or `−1000 + n` when the bot is mated), so the bot prefers the fastest mate and the slowest defeat. Once a forced mate is found, it stops deepening.

## Measurements

No time limit, same machine. First with the v1 evaluation (material only):

| Position | Algorithm | Depth | Positions evaluated | Time (ms) | Move |
|---|---|---:|---:|---:|---|
| Start | DFS | 2 | 400 | 105 | a3 |
| Start | Minimax | 2 | 59 | 28 | a3 |
| Start | Minimax | 3 | 525 | 173 | a3 |
| Start | Minimax | 4 | 1,740 | 601 | a3 |
| Italian, Black to move | DFS | 2 | 1,016 | 256 | Rb8 |
| Italian, Black to move | Minimax | 2 | 325 | 151 | Rb8 |
| Italian, Black to move | Minimax | 4 | 8,106 | 4,147 | Rb8 |
| Middlegame (Kiwipete) | DFS | 2 | 2,039 | 699 | Qxf6 |
| Middlegame (Kiwipete) | Minimax | 2 | 770 | 372 | Bxa6 |
| Middlegame (Kiwipete) | Minimax | 3 | 4,432 | 2,502 | Bxa6 |
| Middlegame (Kiwipete) | Minimax | 4 | 21,628 | 10,498 | Bxa6 |

Positions evaluated include the quiescence positions. In the middlegame, DFS plays Qxf6 because it hopes Black won't recapture; Minimax sees the recapture and plays Bxa6 instead.

Then with the v2 evaluation (material + piece-square tables):

| Position | Algorithm | Depth | Positions evaluated | Time (ms) | Move |
|---|---|---:|---:|---:|---|
| Start | Greedy | 1 | 20 | 11 | Nc3 |
| Start | DFS | 2 | 400 | 90 | Nc3 |
| Start | Minimax | 3 | 612 | 174 | Nc3 |
| Italian, Black to move | Greedy | 1 | 31 | 10 | Nf6 |
| Italian, Black to move | DFS | 2 | 1,016 | 234 | Nf6 |
| Italian, Black to move | Minimax | 3 | 6,731 | 2,565 | Nf6 |
| Middlegame (Kiwipete) | Greedy | 1 | 48 | 30 | Qxf6 |
| Middlegame (Kiwipete) | DFS | 2 | 2,039 | 625 | Qxf6 |
| Middlegame (Kiwipete) | Minimax | 3 | 5,490 | 2,479 | Bxa6 |

The positional tables fix the quiet moves for all the bots (Nc3, Nf6 instead of a3, Rb8). Only Minimax also gets the tactics right: Greedy and DFS still play Qxf6 and lose the queen.

Minimax at depth 3 against itself (about 1.5 s per move):

```text
1. Nc3 Nc6 2. Nf3 Nf6 3. d4 d5 4. e3 e6 5. Bb5 Bd7 6. O-O Bd6 7. Bxc6 Bxc6
8. Ne5 O-O 9. Nxc6 bxc6 10. Qf3 Qe7 11. e4 e5 12. exd5 exd4
```

Both sides develop, castle and trade sensibly.

## Limitations

- **Only as good as the evaluation.** The piece-square tables give it basic opening sense, but it still knows nothing about pawn structure, mobility, king attacks or long-term plans. It plays like a careful beginner, not like Stockfish.
- **Slow move generation.** chess.js is written for correctness, not speed, so depth 4 takes seconds in the middlegame. Depth 3 is a good default.
- **Quiescence is limited:** captures (4 plies), plus checks on its first ply only. Quiet promotions are not followed there (that made the bot delay promoting). Deeper quiet threats still need more depth. Simple, but it can misjudge some check sequences at the end of a line.
- **Can take the full time limit.** In the app it runs in a Web Worker, so the page stays responsive while the bot thinks.

## Testing

`npm test`. These tests use the real shared `evaluatePosition`. They cover:

- the shared result shape, repeatability, depth below 1, the dispatcher
- alpha-beta scoring fewer than the 400 positions of a full depth-2 search
- rejecting a defended pawn that Greedy grabs, at depth 2 and, thanks to quiescence, at depth 1
- taking a free piece as White and as Black, promotion
- mate in 1, and a forced mate in 2 checked against every Black defence
- stopping a mate threat instead of ignoring it
- checkmate and stalemate at the root (`move: null`), not modifying the live game
- the time limit returning the last finished depth with a legal move
- a back-rank mate threat from a real game (Rd8 threatening Rd1#), seen at depths 1, 2 and 3
