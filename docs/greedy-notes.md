# Greedy Best-First Search bot

**Owner:** Nez · **Code:** `src/engine/algorithms/greedy.js` · **Tests:** `src/engine/algorithms/greedy.test.js`

## How it works

```js
findGreedyMove({ fen, depth, timeLimitMs })
```

1. Build a private `Chess` instance from `fen` (the live React game is never touched).
2. The bot's colour is the side to move in that FEN.
3. Ask chess.js for every legal move.
4. For each move: play it, score the new position with the shared `evaluatePosition(chess, botColor)`, undo it.
5. Keep the move with the highest score and return it in the shared result shape.

```js
{
  move: { from, to, promotion? } | null,
  score,               // evaluatePosition score after the chosen move, from the bot's side
  positionsEvaluated,  // number of moves scored (= legal moves, unless the time limit hit)
  elapsedMs,
  depthReached: 1,     // 0 when there were no legal moves
  algorithm: "greedy"
}
```

### Details

- **One ply only.** `depth` is accepted so both bots share one signature, but Greedy ignores it.
- **Repeatable.** Ties keep the first move in chess.js's move order, so the same FEN always gives the same move.
- **Time limit.** If `timeLimitMs` (> 0) runs out, the bot stops and returns the best move found so far. It always scores at least one move, so it never returns `null` while a legal move exists.
- **No legal moves.** Returns `move: null`, `depthReached: 0` and the score of the current position. The UI asks chess.js whether it is checkmate or stalemate.
- **Promotions.** The `promotion` key appears only on promotion moves. All four promotion pieces are scored, so the evaluation decides (with material scoring, a queen).

## Cost

One evaluation per legal move: about 20–40 in a normal middlegame position. It is the cheapest possible baseline; its run time is almost entirely the cost of `evaluatePosition`.

## Limitations

- **It does not look at the opponent's reply.** Greedy happily plays QxP even when the queen is then lost to a pawn, because it only sees the position right after its own move. It can also miss the opponent's immediate threats, including mate in one.
- **It is only as good as the evaluation.** With material-only scoring, most quiet opening moves score 0, so the bot just plays the first move in chess.js order (it tends to shuffle the same pieces). Centre and mobility bonuses in `evaluatePosition` would make its quiet moves more sensible.
- **Not "best-first search" over a tree.** Classic Greedy Best-First Search expands the most promising node using a heuristic. Here there is a single expansion: the current position's children, ranked by the heuristic, and the top one is played. That is the one-ply interpretation agreed in the project spec (section 1).

## Testing

`npm test`. The shared `evaluatePosition` is still a team TODO, so the tests mock it with a material-only evaluator that follows the agreed convention (pawn 1, knight 3, bishop 3, rook 5, queen 9, mate ±1000, draw 0, positive = good for the bot). They cover:

- the start position (legal move, shared shape, 20 positions evaluated, repeatable)
- taking a free piece as White and as Black
- preferring mate over winning material
- promotion
- checkmate and stalemate (`move: null`)
- not modifying the live game
- stopping at the time limit with a legal move
- calling the bot through `getBotMove("greedy", …)`
