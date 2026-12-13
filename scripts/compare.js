// Measures the bots on the same positions and plays bot-vs-bot games.
// MCTS uses a fixed random seed, so its games are repeatable too (apart from where
// the time limit cuts a search, which depends on the machine).
// Run with:  npm run compare
// Results go in docs/ALGORITHM_COMPARISON.md. Numbers depend on the machine.
import { getBotMove } from "../src/engine/index";
import { createGame } from "../src/engine/chessGame";
import { PIECE_VALUES } from "../src/engine/evaluation";
import { getGameStatus } from "../src/utils/gameStatus";
import { DEFAULT_THINK_MS } from "../src/utils/players";

const POSITIONS = [
  { name: "Start position", fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1" },
  { name: "Italian opening, Black to move", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3" },
  { name: "Poisoned pawn: Qxf7+ is met by Kxf7", fen: "rnbqkbnr/ppp2ppp/8/3pp3/4P3/5Q2/PPPP1PPP/RNB1KBNR w KQkq - 0 3" },
  { name: "Mate in one (Ra8#)", fen: "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1" },
];

const CONFIGS = [
  { algorithm: "greedy", depth: 1 },
  { algorithm: "minimax", depth: 2 },
  { algorithm: "minimax", depth: 3 },
  { algorithm: "mcts", depth: 0 },
];
const [GREEDY, MINIMAX_2, MINIMAX_3, MCTS] = CONFIGS;

const DEFAULT_TIME_LIMIT_MS = 3000;
const MAX_PLIES = 120;

function san(fen, move) {
  if (!move) return "none";
  return createGame(fen).move(move).san;
}

function label({ algorithm, depth }) {
  if (algorithm === "greedy") return "Greedy";
  if (algorithm === "mcts") return "MCTS";
  return `Minimax d${depth}`;
}

// MCTS has no depth and needs a time budget: without a time limit it stops after a
// fixed number of simulations. Here it gets the app's default thinking time.
const MCTS_THINK_MS = DEFAULT_THINK_MS;
const fixedTimeLimit = ({ algorithm }) => (algorithm === "mcts" ? MCTS_THINK_MS : 0);
const gameTimeLimit = ({ algorithm }) => (algorithm === "mcts" ? MCTS_THINK_MS : DEFAULT_TIME_LIMIT_MS);
const depthText = ({ algorithm, depth }) => (algorithm === "mcts" ? "–" : depth);

console.log(`## Fixed positions (Greedy and Minimax: no time limit, full search; MCTS: ${MCTS_THINK_MS} ms)\n`);
console.log(
  "| Test position | FEN | Algorithm | Depth | Positions evaluated | Simulations | Tree depth | Time (ms) | Selected move | Score |"
);
console.log("|---|---|---|---:|---:|---:|---:|---:|---|---:|");
for (const { name, fen } of POSITIONS) {
  for (const config of CONFIGS) {
    const r = getBotMove(config.algorithm, { fen, depth: config.depth, timeLimitMs: fixedTimeLimit(config) });
    const isMcts = config.algorithm === "mcts";
    console.log(
      `| ${name} | \`${fen}\` | ${label(config).split(" ")[0]} | ${depthText(config)} | ` +
        `${r.positionsEvaluated.toLocaleString("en-US")} | ${isMcts ? r.simulations.toLocaleString("en-US") : "–"} | ` +
        `${isMcts ? r.depthReached : "–"} | ${r.elapsedMs.toFixed(0)} | ${san(fen, r.move)} | ${r.score} |`
    );
  }
}

/** Material balance from White's side (pawn 1 ... queen 9), ignoring mate and draw scores. */
function materialForWhite(game) {
  let sum = 0;
  for (const row of game.board()) {
    for (const sq of row) {
      if (sq) sum += (sq.color === "w" ? 1 : -1) * PIECE_VALUES[sq.type];
    }
  }
  return sum;
}

function movesText(game) {
  const sans = game.history();
  const parts = [];
  for (let i = 0; i < sans.length; i += 2) {
    parts.push(`${i / 2 + 1}. ${sans[i]}${sans[i + 1] ? ` ${sans[i + 1]}` : ""}`);
  }
  return parts.join(" ");
}

function playGame(white, black) {
  const game = createGame();
  const stats = { w: { ms: 0, positions: 0, moves: 0, cutOff: 0 }, b: { ms: 0, positions: 0, moves: 0, cutOff: 0 } };
  while (!game.isGameOver() && game.history().length < MAX_PLIES) {
    const side = game.turn();
    const config = side === "w" ? white : black;
    const r = getBotMove(config.algorithm, {
      fen: game.fen(),
      depth: config.depth,
      timeLimitMs: gameTimeLimit(config),
      previousPositions: game.history({ verbose: true }).map((move) => move.before), // used by MCTS only
    });
    game.move(r.move);
    const s = stats[side];
    s.ms += r.elapsedMs;
    s.positions += r.positionsEvaluated;
    s.moves += 1;
    if (r.elapsedMs >= DEFAULT_TIME_LIMIT_MS) s.cutOff += 1;
  }
  const status = getGameStatus(game);
  const result = status.isGameOver ? status.text : `Stopped after ${MAX_PLIES} plies.`;
  return { result, material: materialForWhite(game), plies: game.history().length, stats, moves: movesText(game) };
}

const MATCHES = [
  // Greedy against Minimax depth 2, both colours.
  [GREEDY, MINIMAX_2],
  [MINIMAX_2, GREEDY],
  // Minimax depth 2 against depth 3, both colours.
  [MINIMAX_2, MINIMAX_3],
  [MINIMAX_3, MINIMAX_2],
  // MCTS against Greedy and Minimax depth 2, both colours.
  [MCTS, GREEDY],
  [GREEDY, MCTS],
  [MCTS, MINIMAX_2],
  [MINIMAX_2, MCTS],
];

// MCTS always uses its whole time budget, so "cut off" means nothing for it.
const cutOffText = (config, stats) => (config.algorithm === "mcts" ? "–" : stats.cutOff);

console.log(
  `\n## Bot vs bot (time limit ${DEFAULT_TIME_LIMIT_MS} ms per move, MCTS thinks ${MCTS_THINK_MS} ms, at most ${MAX_PLIES} plies)\n`
);
console.log("| White | Black | Result | Plies | Material at the end (White's view) | White avg ms/move | Black avg ms/move | White moves cut off | Black moves cut off |");
console.log("|---|---|---|---:|---:|---:|---:|---:|---:|");
const pgns = [];
for (const [white, black] of MATCHES) {
  const g = playGame(white, black);
  const avg = (s) => (s.moves ? (s.ms / s.moves).toFixed(0) : "0");
  console.log(
    `| ${label(white)} | ${label(black)} | ${g.result} | ${g.plies} | ${g.material > 0 ? "+" : ""}${g.material} | ` +
      `${avg(g.stats.w)} | ${avg(g.stats.b)} | ${cutOffText(white, g.stats.w)} | ${cutOffText(black, g.stats.b)} |`
  );
  pgns.push(`**${label(white)} vs ${label(black)}:** ${g.moves}`);
}
console.log("\n## Game records\n");
for (const p of pgns) console.log(`- ${p}\n`);
