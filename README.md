# Fishstick

A browser chess app with two search bots:

- **Greedy Best-First Search**: picks the move with the best immediate score (one ply).
- **Minimax + alpha-beta**: searches several moves ahead and assumes the opponent always plays its best reply, with pruning, quiescence search and iterative deepening.

Play Human vs Human, or Human vs Bot with the algorithm of your choice, and compare how each bot searches in the analysis panel.

With "Random openings" ticked, the bots open with a random line from a small opening book (`src/engine/openingBook.js`), so games don't all start the same way.

With "Trash talk" ticked, the bot comments on the game in a speech bubble: it brags about captures and checks, calls out your blunders and makes excuses when it's losing (`src/utils/trashTalk.js`).

Greedy doesn't model the opponent's reply; Minimax does. Comparing them shows why that matters. Both share one evaluation (material plus piece-square tables), so neither is a strong engine, but Minimax plays sensible chess.

## Team

| Member | Part | Files |
|---|---|---|
| Nez | Greedy Best-First Search | `src/engine/algorithms/greedy.js` |
| Sufian | Minimax + alpha-beta (replaced Depth-Limited DFS) | `src/engine/algorithms/minimax.js` |
| Abdelouafi | React interface | `src/components/`, `src/App.jsx`, `src/hooks/` |

The full spec and task briefs are in [docs/PROJECT_SPEC.md](docs/PROJECT_SPEC.md).

## Setup

Requires [Node.js](https://nodejs.org) 20.19 or newer.

```
npm install
npm run dev       # start the app at http://localhost:5173
npm test          # run the tests
npm run build     # production build
npm run compare   # benchmark the bots and play bot-vs-bot games (takes a few minutes)
```

## How to play

1. Under **New game**, pick the mode: **Human vs Bot** or **Human vs Human**.
2. For Human vs Bot, pick the bot (Greedy or Minimax), the search depth for Minimax (default 2; 3 plays better), the time limit per bot move (default 3 s), your colour and whether to use random openings, then press **Start game**. Settings apply when a new game starts.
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
    openingBook.js   opening lines for random openings
    algorithms/      greedy.js, minimax.js
    index.js         getBotMove(algorithm, options): the only entry point the UI uses
  utils/, styles/
docs/
  PROJECT_SPEC.md          spec and task briefs
  decisions.md             shared technical decisions
  ALGORITHM_COMPARISON.md  results
```

## Bot contract

```js
getBotMove("greedy" | "minimax", { fen, depth, timeLimitMs, useOpeningBook })
// -> { move: { from, to, promotion? } | null, score, positionsEvaluated,
//      elapsedMs, depthReached, algorithm, fromBook? }
```

## Workflow

- Work on your own feature branch (for example `feature/greedy-bot-nez`, `feature/minimax-bot-sufian`, `feature/react-ui-abdelouafi`).
- Don't change shared contracts (`chessGame.js`, `evaluation.js`, `index.js`, the result shape) without telling the team.
- Run `npm test` before opening a pull request, and ask a teammate to review it.

## Known limitations

- Greedy looks one move ahead and can miss the opponent's immediate threat.
- Minimax knows only material and piece placement: no pawn structure, king attacks or long-term plans.
- Searches run on the main thread, so the page may pause while a bot thinks. Minimax depth 3 can take a few seconds in busy positions.
- Details and measurements: [docs/minimax-notes.md](docs/minimax-notes.md) and [docs/ALGORITHM_COMPARISON.md](docs/ALGORITHM_COMPARISON.md).
