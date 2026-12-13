# Fishstick

A browser chess app with three search bots:

- **Greedy Best-First Search**: picks the move with the best immediate score (one ply).
- **Minimax + alpha-beta**: searches several moves ahead and assumes the opponent always plays its best reply, with pruning, quiescence search and iterative deepening.
- **Monte Carlo Tree Search (MCTS)**: plays thousands of short practice games in its head (UCT selection, expansion, short capture-guided playouts judged by the shared evaluation, backpropagation) and plays the move it tried most.

Play Human vs Human, Human vs Bot or Bot vs Bot, and compare how each bot searches.

In **Bot vs Bot**, the two algorithms (or two copies of the same one) play each other while you watch.

**Ghost moves** replay each bot's real search in slow motion before it plays. Greedy flicks through every legal move once and keeps the best score. Minimax plays out whole lines, shows the reply that ruins a tempting move, then the line it expects. MCTS shows its two runner-up moves and the chosen one, each with the line its practice games followed most often and the share of those games it won. Everything shown is recorded from the search itself (`trace: true`).

With "Random openings" ticked, the bots open with a random line from a small opening book (`src/engine/openingBook.js`), so games don't all start the same way.

With "Trash talk" ticked, the bot comments on the game in a speech bubble: it brags about captures and checks, calls out your blunders and makes excuses when it's losing (`src/utils/trashTalk.js`).

Greedy doesn't model the opponent's reply; Minimax does by checking every reply; MCTS does by sampling replies in practice games. Comparing them shows why that matters. All three share one evaluation (material plus piece-square tables), so none is a strong engine, but Minimax plays sensible chess, and MCTS beats Greedy but loses to Minimax (see [docs/ALGORITHM_COMPARISON.md](docs/ALGORITHM_COMPARISON.md)).

## Team

| Member | Part | Files |
|---|---|---|
| Nez | Greedy Best-First Search | `src/engine/algorithms/greedy.js` |
| Sufian | Minimax + alpha-beta (replaced Depth-Limited DFS) | `src/engine/algorithms/minimax.js` |
| Abdelouafi | React interface + Monte Carlo Tree Search | `src/components/`, `src/App.jsx`, `src/hooks/`, `src/engine/algorithms/mcts.js` |

The full spec and task briefs are in [docs/PROJECT_SPEC.md](docs/PROJECT_SPEC.md).

## Run with Docker (no Node.js needed)

This is the easiest way for teammates and the professor to run the project.

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and start it. On Windows, accept the WSL 2 option if the installer asks, then restart.
2. Open a terminal in the project folder. On Windows, open the `fishstick` folder in File Explorer, type `powershell` in the address bar and press Enter.
3. Run:

```
docker compose up --build -d
```

4. Open http://localhost:8080 in your browser.

Other commands, run from the same folder:

```
docker compose run --rm test       # run the tests (163 pass, 1 skipped on purpose)
docker compose run --rm compare    # benchmark the bots (takes a few minutes)
docker compose down                # stop the app
```

The first build downloads Node and nginx images and takes a few minutes. After you change the code, run `docker compose up --build -d` again. If port 8080 is already in use, change `"8080:80"` in `docker-compose.yml` to, for example, `"3000:80"` and open http://localhost:3000.

## Setup without Docker

Requires [Node.js](https://nodejs.org) 20.19 or newer.

```
npm install
npm run dev       # start the app at http://localhost:5173
npm test          # run the tests
npm run build     # production build
npm run compare   # benchmark the bots and play bot-vs-bot games (takes a few minutes)
```

## How to play

1. In the start menu, pick **Human vs human**, **Human vs bot** or **Bot vs bot**, and the settings: which bots play (Greedy, Minimax or MCTS), how far Minimax looks ahead (default 2; 3 plays better), how long MCTS thinks (default 1 s), the time limit per bot move (default 3 s), your colour, random openings and trash talk. Then press **Start game**.
2. Drag a piece, or click it and then one of the marked squares. Illegal moves snap back. Pawns always promote to a queen.
3. **Flip board** turns the board around, **Undo** takes back your last move (and the bot's reply), **Pause** stops the bots, and **Restart** starts over with the same settings. **Menu** keeps your game, so you can come back to it.
4. While a bot is calculating, the ghost pieces show what it is considering: brass for its own moves, red for the replies it expects. Change the speed, skip to the move, or turn **Ghost moves** off.
5. The **Search** table shows what each bot's last move cost: score, positions checked, depth, time and its average time. For MCTS it also shows the practice games played and the size of its tree.

## Structure

```
src/
  App.jsx, main.jsx
  components/        UI: board, setup, controls, history, analysis panel
  hooks/             useChessGame: live game state
  engine/
    chessGame.js     shared chess.js wrapper
    evaluation.js    shared evaluation function (every bot uses it)
    openingBook.js   opening lines for random openings
    algorithms/      greedy.js, minimax.js, mcts.js (+ fastMoves.js, MCTS's fast move helpers)
    index.js         getBotMove(algorithm, options): the common bot interface
    botWorker.js, botClient.js   run getBotMove in a Web Worker, so the page never freezes
  utils/, styles/
docs/
  PROJECT_SPEC.md          spec and task briefs
  decisions.md             shared technical decisions
  greedy-notes.md, minimax-notes.md, mcts-notes.md   how each bot works
  ALGORITHM_COMPARISON.md  results
```

## Bot contract

```js
getBotMove("greedy" | "minimax" | "mcts", { fen, depth, timeLimitMs, useOpeningBook, trace, previousPositions })
// -> { move: { from, to, promotion? } | null, score, positionsEvaluated,
//      elapsedMs, depthReached, algorithm, fromBook?, trace? }
// MCTS ignores depth, accepts { simulations, random }, and also returns
// { simulations, nodes, winChance, stoppedEarly }. depthReached is how deep its tree grew.
// In the app, MCTS gets its own thinking time (settings.bot.thinkMs, default 1 s).
```

## Workflow

- Work on your own feature branch (for example `feature/greedy-bot-nez`, `feature/minimax-bot-sufian`, `feature/react-ui-abdelouafi`).
- Don't change shared contracts (`chessGame.js`, `evaluation.js`, `index.js`, the result shape) without telling the team.
- Run `npm test` before opening a pull request, and ask a teammate to review it.

## Known limitations

- Greedy looks one move ahead and can miss the opponent's immediate threat.
- Minimax knows only material and piece placement: no pawn structure, king attacks or long-term plans.
- Minimax depth 3 can take a few seconds in busy positions. Searches run in a Web Worker, so the page stays responsive.
- MCTS only samples the opponent's replies, so it can still miss a tactic that Minimax would see. It runs about 3,500 to 4,500 simulations per second (it uses chess.js's fast internal move functions, see `src/engine/algorithms/fastMoves.js`), uses its whole thinking time unless the answer can no longer change, and its score is an average of practice games, so it moves around more than the others. It avoids going back to positions already played, but it only checks this for its own next move.
- The ghost replay shows every Greedy move, but only Minimax's chosen line and the two most tempting moves it rejected, and MCTS's chosen move and two runners-up.
- Details and measurements: [docs/minimax-notes.md](docs/minimax-notes.md), [docs/mcts-notes.md](docs/mcts-notes.md) and [docs/ALGORITHM_COMPARISON.md](docs/ALGORITHM_COMPARISON.md).
