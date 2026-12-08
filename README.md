# Fishstick

A browser chess app with two educational search bots:

- **Greedy Best-First Search**: picks the move with the best immediate score (one ply).
- **Depth-Limited DFS**: explores move sequences up to a set depth and plays toward the best-scoring line.

Play Human vs Human, or Human vs Bot with the algorithm of your choice, and compare how each bot searches in the analysis panel.

Neither bot models the opponent's best reply the way Minimax does, so they are learning tools, not strong engines.

## Team

| Member | Part | Files |
|---|---|---|
| Nez | Greedy Best-First Search | `src/engine/algorithms/greedy.js` |
| Sufian | Depth-Limited DFS | `src/engine/algorithms/dfs.js` |
| Abdelouafi | React interface | `src/components/`, `src/App.jsx`, `src/hooks/` |

The full spec and task briefs are in [docs/PROJECT_SPEC.md](docs/PROJECT_SPEC.md).

## Setup

Requires [Node.js](https://nodejs.org) 20.19 or newer.

```
npm install
npm run dev       # start the app at http://localhost:5173
npm test          # run the tests
npm run build     # production build
```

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
- Searches run on the main thread, so the page may pause while a bot thinks.
