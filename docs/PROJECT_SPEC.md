# ChessAI — Project Starter & Team Handoff

> **Purpose:** Shared project specification and independent task brief for the three team members.  
> **Status:** Starter template — fill in the TODOs as the team makes decisions.  
> **Repository:** https://github.com/soufianeaitouchn/fishstick


> **Update (2026-12-13):** this is the original spec. Sufian's Depth-Limited DFS bot has since been removed and replaced by a Minimax + alpha-beta bot (`src/engine/algorithms/minimax.js`, `algorithm: "minimax"`). Sections mentioning DFS describe the original plan. See `docs/decisions.md`.
>
> **Update (2026-12-13):** Abdelouafi added a third bot, **Monte Carlo Tree Search** (`src/engine/algorithms/mcts.js`, `algorithm: "mcts"`), on top of the React UI. Each team member now owns one algorithm. See `docs/mcts-notes.md`.
---

## 1. Project overview

Build a browser-based chess application with:

- Human vs Human mode.
- Human vs Bot mode.
- A choice between three bot strategies:
  - **Greedy Best-First Search** — implemented by **Nez**.
  - **Depth-Limited DFS** — implemented by **Sufian** (now **Minimax + alpha-beta**, see the update above).
  - **Monte Carlo Tree Search (MCTS)** — implemented by **Abdelouafi** (added 2026-12-13).
- A graphical chessboard and game controls — implemented by **Abdelouafi**.
- A small analysis panel showing the selected algorithm and basic performance measurements.

### Important scope note

Chess is an adversarial game: the opponent actively chooses moves to make us lose. Greedy Best-First Search and ordinary depth-limited DFS are search strategies, but **neither automatically models an optimal opponent**. This project should present them honestly as two educational search-based bots, not as equivalent to a strong chess engine.

For a fair and clearly explained comparison:

- Greedy evaluates each legal move from the current position and selects the move with the best immediate heuristic score (one-ply choice).
- Depth-Limited DFS explores move sequences up to a configurable depth and evaluates the reached positions. For this baseline, it selects the best leaf score for the bot's side; it does not perform Minimax's alternating max/min decision rule.
- Both bots must obey the same chess rules and use the same evaluation function so the comparison is meaningful.

**TODO — Team decision:** Confirm with the teacher that this interpretation of DFS and Greedy is acceptable. If the teacher expects an opponent-aware algorithm, ask whether Minimax is permitted before changing the project scope.

---

## 2. Team responsibilities

| Team member | Main responsibility | Deliverable |
|---|---|---|
| **Nez** | Greedy Best-First Search bot | `src/engine/algorithms/greedy.js` (or `.ts`) |
| **Sufian** | Depth-Limited DFS bot (now Minimax + alpha-beta) | `src/engine/algorithms/minimax.js` (was `dfs.js`) |
| **Abdelouafi** | React UI and game interaction + Monte Carlo Tree Search bot | `src/components/`, app screens and `src/engine/algorithms/mcts.js` |

### Shared responsibilities

Everyone must:

- Follow the shared function contracts in section 5.
- Avoid changing shared contracts without discussing it first.
- Add a short README to their own module explaining how it works.
- Test their module independently using the shared examples.
- Commit work on a separate feature branch and open a pull request.

---

## 3. Proposed repository structure

```text
fishstick/
├── README.md
├── package.json
├── .gitignore
├── docs/
│   ├── PROJECT_SPEC.md          # This document
│   ├── ALGORITHM_COMPARISON.md  # Results and observations
│   └── decisions.md             # Shared technical decisions
├── public/
│   └── ...
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── components/
    │   ├── ChessBoard.jsx
    │   ├── GameSetup.jsx
    │   ├── GameControls.jsx
    │   ├── MoveHistory.jsx
    │   └── AnalysisPanel.jsx
    ├── engine/
    │   ├── chessGame.js         # Shared chess.js wrapper
    │   ├── evaluation.js        # Shared position evaluation
    │   ├── algorithms/
    │   │   ├── greedy.js
    │   │   └── dfs.js
    │   └── index.js             # Common bot interface / dispatcher
    ├── hooks/
    │   └── useChessGame.js
    ├── utils/
    │   └── formatMetrics.js
    └── styles/
        └── ...
```

**TODO — Repository owner:** Adapt this tree to the repository if a React/Vite project already exists. Do not recreate or overwrite existing project files without checking them first.

---

## 4. Technology and architecture

### Proposed stack

- React for the user interface.
- JavaScript (ES modules, `.js` / `.jsx`).
- `react-chessboard` for rendering and interacting with the chessboard.
- `chess.js` for legal moves, move validation, turn tracking, check/checkmate, draws, FEN and PGN.
- Vitest for unit tests.

### Does this need a server backend?

Not for the initial version. The chess rules and both search algorithms can run in the browser. In this project, `src/engine/` is the application logic layer; it does not need to be a separate backend server.

### High-level flow

```text
User selects game mode and bot algorithm
                 |
                 v
        React game interface
                 |
                 v
       Shared chessGame module
          (chess.js rules)
                 |
        Human move / Bot turn
                 |
                 v
         Bot dispatcher
           /         \
          v           v
       Greedy        DFS
          \           /
           v         v
          Selected legal move
                 |
                 v
       Update board and metrics
```

---

## 5. Shared interfaces — agree before implementation

These contracts let each person work independently. If using TypeScript, convert the examples into shared types. If using JavaScript, keep the same property names.

### 5.1 Board state

Use **FEN** as the portable representation of a chess position.

```js
// Example shape; the actual FEN is supplied by chess.js.
const position = {
  fen: "TODO: FEN string",
  turn: "w" // "w" or "b"
};
```

The algorithm receives a FEN string and creates its own temporary `Chess` instance. It must not mutate the live game instance used by React.

### 5.2 Common bot input

```js
{
  fen: "TODO: current FEN",
  depth: 2,                 // default depth; configurable
  timeLimitMs: 1000         // optional safety limit
}
```

### 5.3 Common bot output

Both algorithms must return the same shape:

```js
{
  move: {
    from: "e2",
    to: "e4",
    promotion: "q"          // optional; include only for promotion
  } || null,

  score: 0,                 // heuristic score; document the scale
  positionsEvaluated: 0,
  elapsedMs: 0,
  depthReached: 0,
  algorithm: "greedy"       // "greedy" or "dfs"
}
```

Return `move: null` if there are no legal moves. The UI should use chess.js to determine whether that means checkmate or stalemate.

### 5.4 Required exported functions

```js
// src/engine/algorithms/greedy.js
export function findGreedyMove({ fen, depth, timeLimitMs }) {
  // TODO: implement
}

// src/engine/algorithms/dfs.js
export function findDfsMove({ fen, depth, timeLimitMs }) {
  // TODO: implement
}
```

Both functions should be synchronous for the first version unless the team agrees to use Web Workers. If a search could freeze the interface, move it to a Web Worker in a later improvement.

### 5.5 Shared evaluation function

Both bots must call the same function:

```js
// src/engine/evaluation.js
export function evaluatePosition(chess, perspectiveColor) {
  // TODO: return a numeric score from perspectiveColor's point of view
}
```

Suggested initial evaluation features:

- Material balance: pawn 1, knight 3, bishop 3, rook 5, queen 9.
- Optional small bonuses for center control and mobility.
- A clear terminal score for checkmate.
- A documented score convention: positive is good for the bot's perspective; negative is bad.

Keep the first version simple. Do not let each algorithm invent a different evaluation function, otherwise the comparison will not be fair.

---

## 6. Individual task briefs

# A. Nez — Greedy Best-First Search

**Owns:** `src/engine/algorithms/greedy.js`

### Goal

Implement a bot that examines every legal move from the current position, evaluates the resulting position with `evaluatePosition`, and chooses the move with the best immediate score.

### Tasks

- [ ] Read the shared contracts in section 5.
- [ ] Create a temporary chess position from the input FEN.
- [ ] Generate all legal moves using chess.js.
- [ ] For each legal move, apply it to a temporary position.
- [ ] Evaluate the resulting position from the bot's color perspective.
- [ ] Select the move with the highest score.
- [ ] Return the agreed output object.
- [ ] Count evaluated positions and measure elapsed time.
- [ ] Handle no-legal-move positions.
- [ ] Add tests for a normal position, a capture, and a position with no legal moves.
- [ ] Add a short `docs/greedy-notes.md` explaining the algorithm and its limitations.

### Constraints

- Do not modify the live game state.
- Do not implement chess movement rules yourself; use chess.js.
- Keep the same evaluation function as the DFS bot.
- Explain that this is a one-ply greedy choice and may overlook an opponent's immediate threat.

### Completion criteria

The function returns a legal move in the shared format, produces repeatable results for the same position, and reports its evaluation count and time.

---

# B. Sufian — Depth-Limited Depth-First Search

**Owns:** `src/engine/algorithms/dfs.js`

### Goal

Implement DFS over possible chess move sequences, stopping at a configured depth or terminal position, evaluating reached positions, and returning the best-scoring leaf move for the bot's side.

### Tasks

- [ ] Read the shared contracts in section 5.
- [ ] Create a temporary chess position from the input FEN.
- [ ] Generate legal moves using chess.js.
- [ ] Explore move sequences recursively using depth-first traversal.
- [ ] Stop a branch when the configured depth is reached or the game is over.
- [ ] Evaluate leaf positions using the shared `evaluatePosition` function.
- [ ] Keep track of the first move in the sequence that led to the best-scoring leaf.
- [ ] Return the agreed output object.
- [ ] Count evaluated leaf positions and measure elapsed time.
- [ ] Handle terminal positions and no-legal-move positions.
- [ ] Add tests for depth 1, depth 2, a capture sequence, and a terminal position.
- [ ] Add a short `docs/dfs-notes.md` explaining traversal, depth limits, and limitations.

### Constraints

- Use make/undo or cloned positions carefully so sibling branches do not affect each other.
- Never explore beyond the configured depth.
- Use the same evaluation function as the Greedy bot.
- This baseline DFS does not apply Minimax's alternating max/min rule. It searches deeper, but it does not assume the opponent always chooses the best counter-move. State this limitation in the report and presentation.

### Completion criteria

The function returns a legal first move from the best-scoring explored line, respects the depth limit, and reports its leaf evaluation count and time.

---

# C. Abdelouafi — React graphical interface

**Owns:** `src/components/`, `src/App.jsx`, and UI-related styles.

### Goal

Build the playable interface and connect it to the shared game and bot interfaces without implementing the search algorithms.

### Tasks

- [ ] Inspect the existing React project and preserve its setup.
- [ ] Add `react-chessboard` and `chess.js` if they are not already installed.
- [ ] Create the game setup screen.
- [ ] Add Human vs Human and Human vs Bot modes.
- [ ] In Human vs Bot mode, allow selection of Greedy or DFS.
- [ ] Render the chessboard and support legal user moves.
- [ ] Use chess.js to validate moves and update the game.
- [ ] Trigger the selected bot function after a human move.
- [ ] Prevent user interaction while the bot is calculating.
- [ ] Display whose turn it is, check, checkmate, stalemate and draw status.
- [ ] Add reset/new-game controls and move history.
- [ ] Add an analysis panel showing algorithm, selected move, positions evaluated, elapsed time and depth reached.
- [ ] Test both human-vs-human and human-vs-bot modes.

### Constraints

- Do not implement Greedy or DFS inside React components.
- Import bot functions through the agreed engine dispatcher.
- Do not duplicate chess rules that chess.js already provides.
- Keep board state and bot calculations separate.

### Completion criteria

A user can start either game mode, play legal moves, choose either bot, see the bot respond, and view basic performance metrics.

---

# D. Abdelouafi — Monte Carlo Tree Search (added 2026-12-13)

**Owns:** `src/engine/algorithms/mcts.js`, `src/engine/algorithms/mcts.test.js`, `docs/mcts-notes.md`

### Goal

Add a third bot that chooses moves by sampling instead of exhaustive search, so the team can compare three different ideas: one-ply greedy choice, exhaustive adversarial search (Minimax) and statistical sampling (MCTS).

### Tasks

- [x] Implement MCTS with the four steps: UCT selection, expansion, short playouts (4 plies, captures preferred) judged by the shared `evaluatePosition`, and backpropagation.
- [x] Play the most visited root move within the time limit; always try every root move at least once.
- [x] Use a seeded random generator so results are repeatable.
- [x] Return the shared result shape plus `simulations`, `nodes` and `winChance`; support `trace: true` for the ghost replay.
- [x] Add `mcts` to the dispatcher, the start menu (Human vs Bot and Bot vs Bot), the thinking panel, the analysis panel and `scripts/compare.js`.
- [x] Add tests (`mcts.test.js`, plus the shared trace and storyboard tests).
- [x] Document it for beginners in `docs/mcts-notes.md` and measure it in `docs/ALGORITHM_COMPARISON.md`.
- [x] Optimise it: fast internal chess.js moves (`fastMoves.js`), early stopping, own thinking time (default 1 s). About 5× more simulations per second; 1 s now plays as well as 3 s did.

### Constraints

- Use the same `evaluatePosition` as the other bots, so the comparison stays fair.
- Do not change Greedy or Minimax.

### Completion criteria

MCTS can be chosen in Human vs Bot and Bot vs Bot, always returns a legal move within the time limit, and its metrics appear in the analysis panel.

---

## 7. Integration contract

The UI should not need to know how either algorithm works internally.

Suggested dispatcher:

```js
// src/engine/index.js
import { findGreedyMove } from "./algorithms/greedy";
import { findDfsMove } from "./algorithms/dfs";

export function getBotMove(algorithm, options) {
  if (algorithm === "greedy") {
    return findGreedyMove(options);
  }

  if (algorithm === "dfs") {
    return findDfsMove(options);
  }

  throw new Error(`Unknown algorithm: ${algorithm}`);
}
```

**TODO:** Agree on file extensions and import paths before merging. If using TypeScript, add explicit types to the dispatcher and result object.

### Integration sequence

1. Agree on the contracts and evaluation score convention.
2. Abdelouafi builds the UI against a temporary mock bot response.
3. Nez and Sufian implement their modules independently against the same contracts.
4. Each member tests their module separately.
5. Merge the algorithm modules and connect the dispatcher.
6. Replace the mock response with the real bot functions.
7. Run the acceptance tests in section 9.

---

## 8. Performance comparison

For the same FEN positions, record:

| Test position | Algorithm | Depth | Positions evaluated | Time (ms) | Selected move |
|---|---|---:|---:|---:|---|
| TODO | Greedy | 1 | TODO | TODO | TODO |
| TODO | DFS | 2 | TODO | TODO | TODO |
| TODO | DFS | 3 | TODO | TODO | TODO |

Current measurements for Greedy, Minimax and MCTS are in `docs/ALGORITHM_COMPARISON.md`. MCTS has no depth: it is measured by simulations within the time limit.

Use the same machine, test positions and evaluation function when comparing results.

**Important:** A deeper DFS may take longer and may still choose a strategically poor move because it does not model the opponent's best response. The project should compare speed, explored positions and observed move quality rather than claiming that deeper search always means stronger play.

---

## 9. Acceptance criteria

- [ ] The application starts using the repository's documented command.
- [ ] Human vs Human works.
- [ ] Human vs Bot works with Greedy.
- [ ] Human vs Bot works with DFS.
- [ ] The user can switch between the two algorithms before starting a game.
- [ ] Illegal moves are rejected.
- [ ] Checkmate, stalemate and draw states are recognized.
- [ ] The bot never returns an illegal move.
- [ ] The UI remains usable during bot calculation, or clearly indicates that it is thinking.
- [ ] Metrics are displayed for both algorithms.
- [ ] The README explains setup, controls, algorithms and known limitations.

---

## 10. Git workflow

Suggested branches:

```text
main
feature/greedy-bot-nez
feature/dfs-bot-sufian
feature/react-ui-abdelouafi
```

Suggested commit style:

```text
feat(greedy): implement one-ply greedy move selection
feat(dfs): implement depth-limited search
feat(ui): add chessboard and game mode selection
test(engine): add shared bot tests
docs: document algorithm comparison
```

Before merging:

- Pull the latest `main`.
- Run the tests.
- Check that shared function contracts have not changed.
- Open a pull request and ask another teammate to review it.

---

## 11. Decisions to fill in together

- [x] Repository URL: `https://github.com/soufianeaitouchn/fishstick`
- [x] JavaScript or TypeScript: `JavaScript`
- [x] Existing framework/build setup: `React + Vite`
- [x] Package manager (npm / pnpm / yarn): `npm`
- [x] Test framework: `Vitest`
- [x] Default DFS depth: `2` (see decisions.md)
- [x] Bot calculation time limit: `3000 ms` in the app (see decisions.md)
- [x] Evaluation features beyond material: `none for v1` (see decisions.md)
- [ ] Teacher approval of the algorithm definitions (Greedy, Minimax instead of DFS, and the added MCTS): `TODO`
- [ ] Who will prepare the final report and presentation: `TODO`

---

## 12. Instructions for each member's AI coding agent

Copy this document and provide the agent with **only your own task section**, plus sections 4, 5, 7 and the existing repository context.

Ask the agent to:

1. Inspect the existing repository before changing anything.
2. Implement only the assigned responsibility.
3. Follow the shared interfaces exactly.
4. Avoid editing another member's files or changing shared contracts without approval.
5. Add focused tests and a short explanation of the implementation.
6. Report the files changed, commands run, test results and any remaining TODOs.

**Do not ask each agent to independently redesign the whole application.** The shared contracts are what allow the three pieces to integrate cleanly.
