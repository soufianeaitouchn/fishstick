# Fishstick

A browser chess app with two search bots:

- **Greedy Best-First Search**: picks the move with the best immediate score (one ply).
- **Minimax + alpha-beta**: searches several moves ahead and assumes the opponent always plays its best reply, with pruning, quiescence search and iterative deepening.

Play Human vs Human, Human vs Bot or Bot vs Bot, and compare how each bot searches.

In **Bot vs Bot**, the two algorithms (or two copies of the same one) play each other while you watch.

**Ghost moves** replay each bot's real search in slow motion before it plays. Greedy flicks through every legal move once and keeps the best score. Minimax plays out whole lines, shows the reply that ruins a tempting move, then the line it expects. Everything shown is recorded from the search itself (`trace: true`).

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

1. In the start menu, pick **Human vs human**, **Human vs bot** or **Bot vs bot**, and the settings: which bots play, how far Minimax looks ahead (default 2; 3 plays better), the time limit per bot move (default 3 s), your colour, random openings and trash talk. Then press **Start game**.
2. Drag a piece, or click it and then one of the marked squares. Illegal moves snap back. Pawns always promote to a queen.
3. **Flip board** turns the board around, **Undo** takes back your last move (and the bot's reply), **Pause** stops the bots, and **Restart** starts over with the same settings. **Menu** keeps your game, so you can come back to it.
4. While a bot is calculating, the ghost pieces show what it is considering: brass for its own moves, red for the replies it expects. Change the speed, skip to the move, or turn **Ghost moves** off.
5. The **Search** table shows what each bot's last move cost: score, positions checked, depth, time and its average time.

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
    index.js         getBotMove(algorithm, options): the common bot interface
    botWorker.js, botClient.js   run getBotMove in a Web Worker, so the page never freezes
  utils/, styles/
docs/
  PROJECT_SPEC.md          spec and task briefs
  decisions.md             shared technical decisions
  ALGORITHM_COMPARISON.md  results
```

## Bot contract

```js
getBotMove("greedy" | "minimax", { fen, depth, timeLimitMs, useOpeningBook, trace })
// -> { move: { from, to, promotion? } | null, score, positionsEvaluated,
//      elapsedMs, depthReached, algorithm, fromBook?, trace? }
```

## Workflow

- Work on your own feature branch (for example `feature/greedy-bot-nez`, `feature/minimax-bot-sufian`, `feature/react-ui-abdelouafi`).
- Don't change shared contracts (`chessGame.js`, `evaluation.js`, `index.js`, the result shape) without telling the team.
- Run `npm test` before opening a pull request, and ask a teammate to review it.

## Known limitations

- Greedy looks one move ahead and can miss the opponent's immediate threat.
- Minimax knows only material and piece placement: no pawn structure, king attacks or long-term plans.
- Minimax depth 3 can take a few seconds in busy positions. Searches run in a Web Worker, so the page stays responsive.
- The ghost replay shows every Greedy move, but only Minimax's chosen line and the two most tempting moves it rejected.
- Details and measurements: [docs/minimax-notes.md](docs/minimax-notes.md) and [docs/ALGORITHM_COMPARISON.md](docs/ALGORITHM_COMPARISON.md).
