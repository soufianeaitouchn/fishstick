# Fishstick

A browser chess app with three search bots:

- **Greedy Best-First Search**: picks the move with the best immediate score (one ply).
- **Depth-Limited DFS**: explores move sequences up to a set depth and plays toward the best-scoring line.
- **Minimax + alpha-beta**: searches like DFS but assumes the opponent always plays its best reply, with pruning, quiescence search and iterative deepening.

Play Human vs Human, or Human vs Bot with the algorithm of your choice, and compare how each bot searches in the analysis panel.

With "Random openings" ticked, the bots open with a random line from a small opening book (`src/engine/openingBook.js`), so games don't all start the same way.

Greedy and DFS don't model the opponent's best reply; Minimax does. Comparing them shows why that matters. All three share one simple material-only evaluation, so none of them is a strong engine.

## Team

| Member | Part | Files |
|---|---|---|
| Nez | Greedy Best-First Search | `src/engine/algorithms/greedy.js` |
| Sufian | Depth-Limited DFS, Minimax | `src/engine/algorithms/dfs.js`, `src/engine/algorithms/minimax.js` |
| Abdelouafi | React interface | `src/components/`, `src/App.jsx`, `src/hooks/` |

The full spec and task briefs are in [docs/PROJECT_SPEC.md](docs/PROJECT_SPEC.md).

## Setup

Requires [Node.js](https://nodejs.org) 20.19 or newer.

```
npm install
npm run dev       # start the app at http://localhost:5173
npm test          # run the tests
npm run build     # production build
npm run compare   # benchmark both bots and play bot-vs-bot games (takes a few minutes)
```

## How to play

1. Under **New game**, pick the mode: **Human vs Bot** or **Human vs Human**.
2. For Human vs Bot, pick the bot (Greedy or DFS), the DFS depth (default 2), the time limit per bot move (default 3 s) and your colour, then press **Start game**. Settings apply when a new game starts.
3. Drag a piece to move it. Illegal moves snap back. Pawns always promote to a queen.
4. The **Game** panel shows whose turn it is, check, checkmate, stalemate and draws. **Restart** starts over with the same settings, and **Undo** takes back your last move (and the bot's reply).
5. The **Bot analysis** panel shows the bot's last move: algorithm, move, score, positions evaluated, time and depth reached. It warns you when the search stopped at the time limit.

## Structure

```
src/
  App.jsx, main.jsx
  components/        UI: board, setup, controls, history, analysis panel
  hooks/             useChessGame: live game state
  engine/
    chessGame.js     shared chess.js wrapper
    evaluation.js    shared evaluation function (both bots use it)
    algorithms/      greedy.js, dfs.js
    index.js         getBotMove(algorithm, options): the only entry point the UI uses
  utils/, styles/
docs/
  PROJECT_SPEC.md          spec and task briefs
  decisions.md             shared technical decisions
  ALGORITHM_COMPARISON.md  results
```

## Bot contract

```js
getBotMove("greedy" | "dfs", { fen, depth, timeLimitMs })
// -> { move: { from, to, promotion? } | null, score, positionsEvaluated,
//      elapsedMs, depthReached, algorithm }
```

## Workflow

- Work on your branch: `feature/greedy-bot-nez`, `feature/dfs-bot-sufian`, `feature/react-ui-abdelouafi`.
- Don't change shared contracts (`chessGame.js`, `evaluation.js`, `index.js`, the result shape) without telling the team.
- Run `npm test` before opening a pull request, and ask a teammate to review it.

## Known limitations

- Greedy looks one move ahead and can miss the opponent's immediate threat.
- DFS searches deeper but assumes nothing about the opponent's best reply.
- Searches run on the main thread, so the page may pause while a bot thinks. DFS depth 3 or more can take several seconds.
- The evaluation counts material only, so quiet moves tie and the bots often shuffle pieces. Measurements and examples are in [docs/ALGORITHM_COMPARISON.md](docs/ALGORITHM_COMPARISON.md).
