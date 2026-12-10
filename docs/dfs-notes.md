# Depth-Limited DFS bot

**Owner:** Sufian · **Code:** `src/engine/algorithms/dfs.js` · **Tests:** `src/engine/algorithms/dfs.test.js`

## How it works

```js
findDfsMove({ fen, depth = 2, timeLimitMs = 1000 })
```

1. Build a private `Chess` instance from `fen`. The live React game is never touched.
2. The bot's colour is the side to move in that FEN.
3. Explore move sequences depth-first, recursively:
   - play a legal move, go one level deeper, then undo it before trying the next move (make/undo on one instance, so sibling lines never affect each other);
   - a line stops when it reaches `depth` plies, or earlier if the game ends (checkmate, stalemate or draw).
4. The position where a line stops is a **leaf**. Score it with the shared `evaluatePosition(chess, botColor)`.
5. Remember the best leaf score and the **first move** of the line that reached it. Play that move.

A ply is one half-move (one side moving). `depth: 2` means one bot move plus one opponent reply.

```js
{
  move: { from, to, promotion? } | null,
  score,               // best leaf score, from the bot's side
  positionsEvaluated,  // number of leaves scored
  elapsedMs,
  depthReached,        // deepest ply at which a leaf was scored; 0 when there were no legal moves
  algorithm: "dfs"
}
```

### Example: depth 2

```text
root (bot to move)
├── e4 ── e5   leaf → score
│     ├── d5   leaf → score
│     └── ...
├── d4 ── d5   leaf → score
│     └── ...
└── ...
```

The bot plays the first move (`e4`, `d4`, …) of the branch that holds the single best leaf.

### Details

- **Depth limit.** No line is ever explored past `depth` plies. `depth` below 1 is treated as 1.
- **Early game end.** If a line ends in checkmate, stalemate or a draw before the limit, that position is the leaf, so a mate in 1 is found at any depth.
- **Depth 1 = Greedy.** With `depth: 1` every leaf is one move away, and the bot picks the same move as Greedy. That is a useful check that both bots share the same evaluation and tie-breaking.
- **Repeatable.** Ties keep the first line in chess.js move order, so the same FEN and depth always give the same move.
- **Time limit.** If `timeLimitMs` (> 0) runs out, the search stops and returns the best line found so far. The first line is always explored to the end, so it never returns `null` while a legal move exists. Pass `timeLimitMs: 0` to disable the limit.
- **No legal moves.** Returns `move: null`, `depthReached: 0` and the score of the current position. The UI asks chess.js whether it is checkmate or stalemate.

## Cost

DFS scores every leaf, so the work grows exponentially with depth: about *b*<sup>*d*</sup> leaves for branching factor *b* (≈ 20 in the opening, ≈ 35 in a middlegame) and depth *d*.

From the starting position:

| Depth | Leaves scored |
|---:|---:|
| 1 | 20 |
| 2 | 400 |
| 3 | 8,902 |
| 4 | 197,281 |

Depth 2 or 3 is a sensible default in the browser. Depth 4 usually hits the time limit. Measured times go in `docs/ALGORITHM_COMPARISON.md`.

Memory stays small: DFS only keeps the current line (at most `depth` moves) on the stack.

## Limitations

- **It does not model the opponent.** The bot keeps the single best leaf, whoever made the moves along the way. In effect it assumes the opponent will cooperate. For example, it plays QxP even when the pawn is defended, because the line "QxP, then the opponent plays something else" scores +1. Minimax would instead assume the opponent always picks the reply that is worst for the bot (here, recapturing the queen) and reject QxP. The test "does not model the opponent" shows this case.
- **Deeper is not automatically stronger.** A deeper search finds more lines where the opponent blunders, so it can become *more* optimistic, not more careful. Compare move quality, not just depth, when writing up results.
- **Horizon effect.** A line is scored where it stops, even in the middle of a capture exchange. A capture on the last ply looks good even if the piece is lost on the next one.
- **It is only as good as the evaluation.** With material-only scoring, many quiet moves tie, and the bot plays the first one in chess.js order.
- **Runs on the main thread.** A deep search can freeze the page until it finishes or hits the time limit.

## Testing

`npm test`. The shared `evaluatePosition` is still a team TODO, so the tests mock it with the same material-only evaluator as the Greedy tests (pawn 1, knight 3, bishop 3, rook 5, queen 9, mate ±1000, draw 0, positive = good for the bot). They cover:

- depth 1: 20 leaves, and the same move as Greedy
- depth 2: 400 leaves; depth 3: 8,902 leaves and never deeper than 3 plies
- depth below 1 treated as 1
- taking a free piece as White and as Black
- a capture sequence that only depth 3 sees
- a line that ends early in checkmate (mate in 1)
- the "does not model the opponent" limitation
- promotion
- checkmate and stalemate at the root (`move: null`)
- not modifying the live game
- stopping at the time limit with a legal move
- calling the bot through `getBotMove("dfs", …)`
