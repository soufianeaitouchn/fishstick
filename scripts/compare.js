// Measures the bots on the same positions and plays bot-vs-bot games.
// Run with:  npm run compare
// Results go in docs/ALGORITHM_COMPARISON.md. Numbers depend on the machine.
import { getBotMove } from "../src/engine/index";
import { createGame } from "../src/engine/chessGame";
import { PIECE_VALUES } from "../src/engine/evaluation";
import { getGameStatus } from "../src/utils/gameStatus";

const POSITIONS = [
  { name: "Start position", fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1" },
  { name: "Italian opening, Black to move", fen: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3" },
  { name: "Poisoned pawn: Qxf7+ is met by Kxf7", fen: "rnbqkbnr/ppp2ppp/8/3pp3/4P3/5Q2/PPPP1PPP/RNB1KBNR w KQkq - 0 3" },
  { name: "Mate in one (Ra8#)", fen: "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1" },
];

const CONFIGS = [
  { algorithm: "greedy", depth: 1 },
  { algorithm: "dfs", depth: 2 },
  { algorithm: "dfs", depth: 3 },
  { algorithm: "minimax", depth: 2 },
  { algorithm: "minimax", depth: 3 },
];

const DEFAULT_TIME_LIMIT_MS = 3000;
const MAX_PLIES = 120;

function san(fen, move) {
  if (!move) return "none";
  return createGame(fen).move(move).san;
}

function label({ algorithm, depth }) {
  const names = { greedy: "Greedy", dfs: "DFS", minimax: "Minimax" };
  return algorithm === "greedy" ? "Greedy" : `${names[algorithm]} d${depth}`;
}

console.log("## Fixed positions (no time limit, full search)\n");
console.log("| Test position | FEN | Algorithm | Depth | Positions evaluated | Time (ms) | Selected move | Score |");
console.log("|---|---|---|---:|---:|---:|---|---:|");
for (const { name, fen } of POSITIONS) {
  for (const config of CONFIGS) {
    const r = getBotMove(config.algorithm, { fen, depth: config.depth, timeLimitMs: 0 });
    console.log(
      `| ${name} | \`${fen}\` | ${label(config).split(" ")[0]} | ${config.depth} | ` +
        `${r.positionsEvaluated.toLocaleString("en-US")} | ${r.elapsedMs.toFixed(0)} | ${san(fen, r.move)} | ${r.score} |`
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
    const r = getBotMove(config.algorithm, { fen: game.fen(), depth: config.depth, timeLimitMs: DEFAULT_TIME_LIMIT_MS });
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
  [CONFIGS[0], CONFIGS[1]],
  [CONFIGS[1], CONFIGS[0]],
  [CONFIGS[1], CONFIGS[2]],
  [CONFIGS[2], CONFIGS[1]],
  // Minimax depth 2 against the two baselines.
  [CONFIGS[3], CONFIGS[0]],
  [CONFIGS[0], CONFIGS[3]],
  [CONFIGS[3], CONFIGS[1]],
  [CONFIGS[1], CONFIGS[3]],
];

console.log(`\n## Bot vs bot (time limit ${DEFAULT_TIME_LIMIT_MS} ms per move, at most ${MAX_PLIES} plies)\n`);
console.log("| White | Black | Result | Plies | Material at the end (White's view) | White avg ms/move | Black avg ms/move | White moves cut off | Black moves cut off |");
console.log("|---|---|---|---:|---:|---:|---:|---:|---:|");
const pgns = [];
for (const [white, black] of MATCHES) {
  const g = playGame(white, black);
  const avg = (s) => (s.moves ? (s.ms / s.moves).toFixed(0) : "0");
  console.log(
    `| ${label(white)} | ${label(black)} | ${g.result} | ${g.plies} | ${g.material > 0 ? "+" : ""}${g.material} | ` +
      `${avg(g.stats.w)} | ${avg(g.stats.b)} | ${g.stats.w.cutOff} | ${g.stats.b.cutOff} |`
  );
  pgns.push(`**${label(white)} vs ${label(black)}:** ${g.moves}`);
}
console.log("\n## Game records\n");
for (const p of pgns) console.log(`- ${p}\n`);
