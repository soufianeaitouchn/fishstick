# Minimax bot with alpha-beta pruning

**Owner:** Sufian · **Code:** `src/engine/algorithms/minimax.js` · **Tests:** `src/engine/algorithms/minimax.test.js`

A third bot, added next to Greedy and DFS. Greedy and DFS stay unchanged as the baselines; Minimax shows what changes when the bot **models the opponent**.

> **Status:** the project spec (section 1) says to confirm with the teacher before adding an opponent-aware algorithm. Minimax is a separate bot, so the Greedy vs DFS comparison is unaffected either way.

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

DFS on the same tree would see the +8 leaf and play Qxd5, losing the queen. The test "does not grab a defended pawn (DFS does)" checks exactly this position.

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

So at the depth limit the bot keeps searching **captures only** (up to 4 more plies), until the position is quiet. Each side may also stop capturing ("stand pat") if that is better for it. Thanks to this, Minimax rejects the defended pawn even at depth 1.

### 5. Iterative deepening and the time limit

It searches depth 1, then 2, ... up to `depth`, and each new depth starts with the previous best move (more cut-offs). If `timeLimitMs` (> 0) runs out, it returns the result of the **last depth it finished**. Depth 1 always finishes, so a legal move is always returned. `depthReached` is the last finished depth.

### 6. Mate scores

A mate found after *n* plies scores `1000 − n` (or `−1000 + n` when the bot is mated), so the bot prefers the fastest mate and the slowest defeat. Once a forced mate is found, it stops deepening.

## Measurements

No time limit, same machine, shared material-only evaluation:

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

## Limitations

- **Only as good as the evaluation.** With material-only scoring, all quiet moves score 0 and the bot plays the first one in chess.js order (a3, Rb8...). It no longer gives away material, but it does not know what a good position looks like. Piece-square tables and mobility in the shared `evaluatePosition` would fix most of this, for all three bots.
- **Slow move generation.** chess.js is written for correctness, not speed, so depth 4 takes seconds in the middlegame. Depth 3 is a good default.
- **Quiescence stands pat even in check.** Simple, but it can misjudge some check sequences at the end of a line.
- **Runs on the main thread.** The page is frozen while the bot thinks, up to the time limit.

## Testing

`npm test`. These tests use the real shared `evaluatePosition`. They cover:

- the shared result shape, repeatability, depth below 1, the dispatcher
- alpha-beta scoring fewer than the 400 positions of a full depth-2 search
- rejecting a defended pawn that DFS grabs, at depth 2 and, thanks to quiescence, at depth 1
- taking a free piece as White and as Black, promotion
- mate in 1, and a forced mate in 2 checked against every Black defence
- stopping a mate threat instead of ignoring it
- checkmate and stalemate at the root (`move: null`), not modifying the live game
- the time limit returning the last finished depth with a legal move
