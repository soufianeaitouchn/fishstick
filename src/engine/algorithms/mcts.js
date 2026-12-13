// Monte Carlo Tree Search (MCTS) bot. Owner: Abdelouafi.
// Instead of checking every line like Minimax, it plays many short "practice games"
// (simulations) and spends more of them on the moves that keep doing well.
import { createGame } from "../chessGame";
import { evaluatePosition, MATE_SCORE, PIECE_VALUES } from "../evaluation";
import { legalMoves, playMove, toPlainMove, undoMove } from "./fastMoves";

const now = () => globalThis.performance?.now() ?? Date.now();

/** Most simulations in one search. The time limit usually stops it first. */
export const DEFAULT_SIMULATIONS = 20000;
/** Simulations when there is no time limit (timeLimitMs: 0), so tests stay quick and repeatable. */
export const UNTIMED_SIMULATIONS = 400;
/** Moves played in each playout before the evaluation judges the position. */
export const PLAYOUT_PLIES = 4;
/** UCT exploration constant: higher = tries less-visited moves more often. */
export const EXPLORATION = 0.7;
/** Chance that a playout move is a capture when one is available ("lightly guided" playouts). */
export const CAPTURE_BIAS = 0.7;

/**
 * Turns a score in pawns into a chance of winning between 0 and 1, with the
 * same curve as the Elo rating formula (1 pawn ≈ 100 Elo points):
 * 0 pawns → 0.5, +1 pawn → 0.64, +3 → 0.85, +9 → 0.99, mate → 1.
 */
export function scoreToWinChance(score) {
  if (score >= MATE_SCORE - 100) return 1;
  if (score <= -(MATE_SCORE - 100)) return 0;
  return 1 / (1 + 10 ** (-score / 4));
}

/** The opposite of scoreToWinChance, so results can be shown in pawns like the other bots. */
export function winChanceToScore(chance) {
  const p = Math.min(0.999, Math.max(0.001, chance));
  return Math.round(4 * Math.log10(p / (1 - p)) * 100) / 100 + 0;
}

/**
 * Small, fast random number generator with a fixed seed ("mulberry32").
 * A fixed seed makes the bot repeatable: the same position and settings give the same move.
 */
export function seededRandom(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One position in the search tree, reached by playing `move` from its parent. */
function createNode(parent, move, mover, untried) {
  return {
    parent,
    move, // the move that leads here, from legalMoves (null at the root)
    mover, // colour that played `move`
    children: [],
    untried, // legal moves not expanded yet; the last one is expanded next
    visits: 0,
    wins: 0, // sum of results, from the point of view of `mover`
    mate: false, // true when `move` gives checkmate
  };
}

const average = (node) => (node.visits ? node.wins / node.visits : 0);

/** UCT (Upper Confidence bound for Trees): average result + a bonus for rarely tried moves. */
function uct(child, parentVisits) {
  return average(child) + EXPLORATION * Math.sqrt(Math.log(parentVisits) / child.visits);
}

/** The child played most often. Ties: better average, then the earlier move. */
function mostVisited(node) {
  let best = null;
  for (const child of node.children) {
    if (!best || child.visits > best.visits || (child.visits === best.visits && average(child) > average(best))) {
      best = child;
    }
  }
  return best;
}

/** The two most visited children's visit counts: [first, second]. */
function topTwoVisits(node) {
  let first = 0;
  let second = 0;
  for (const { visits } of node.children) {
    if (visits > first) {
      second = first;
      first = visits;
    } else if (visits > second) {
      second = visits;
    }
  }
  return [first, second];
}

/**
 * Expansion order: quiet moves first in the list, captures and promotions last,
 * because `untried.pop()` takes the last one. So the forcing moves get their first
 * simulation sooner. Bigger captures come later still, so they are tried first.
 */
function orderForExpansion(moves) {
  const priority = (move) =>
    (move.promotion ? 20 + PIECE_VALUES[move.promotion] : 0) + (move.captured ? 10 + PIECE_VALUES[move.captured] : 0);
  return moves
    .map((move, index) => ({ move, index, score: priority(move) }))
    .sort((a, b) => a.score - b.score || b.index - a.index)
    .map((entry) => entry.move);
}

/** Follows the most visited children: the line of play the search currently expects (SAN). */
function expectedLine(fen, node, maxLength) {
  const game = createGame(fen);
  const line = [];
  let current = node;
  while (current && line.length < maxLength) {
    line.push(game.move(toPlainMove(current.move)).san);
    current = mostVisited(current);
  }
  return line;
}

/** A position without the move counters, to spot repetitions. */
const positionKey = (fen) => fen.split(" ").slice(0, 4).join(" ");

/** Draws that are cheap to detect. Threefold repetition is left to the evaluation. */
const isQuickDraw = (game) => game.isDrawByFiftyMoves() || game.isInsufficientMaterial();

/**
 * Finds a move with Monte Carlo Tree Search. Each simulation has four steps:
 *
 * 1. Selection: from the root, keep choosing the child with the best UCT value
 *    until a position that still has untried moves (or the game is over).
 * 2. Expansion: add one untried move to the tree.
 * 3. Simulation (playout): play up to PLAYOUT_PLIES quick moves from there.
 *    Playouts are lightly guided: often a capture, otherwise a random move. Then the shared evaluatePosition scores the position and the
 *    score becomes a win chance between 0 and 1.
 * 4. Backpropagation: add that result to every node on the way back to the root.
 *
 * It stops when `timeLimitMs` (> 0) runs out or after `simulations`, but never before
 * every root move has had one simulation, so a legal move is always returned.
 * It also stops early (`stoppedEarly: true`) when the answer can no longer change:
 * only one legal move, a mate in one, or a lead in visits that the runner-up cannot
 * catch up with the simulations left.
 * It plays the most visited root move (the most reliable one, not the luckiest).
 *
 * - `depth` is accepted for the shared contract but ignored: the tree grows
 *   wherever the simulations go. `depthReached` reports how deep it grew.
 * - Randomness comes from `random` (default: a fixed seed), so results are repeatable.
 * - Works on its own Chess instance built from `fen`; the live game is never touched.
 * - Uses chess.js's fast internal move functions (see fastMoves.js), about 5 times
 *   faster than the public ones.
 * - With `trace: true` the result also lists every root move with its visits, win
 *   chance and expected line, so the UI can replay the search.
 *
 * - `previousPositions` (FENs earlier in the game, optional): a root move that goes back
 *   to one of them scores as a draw, so a winning bot avoids repetitions.
 *
 * @param {{ fen: string, depth?: number, timeLimitMs?: number, trace?: boolean,
 *           simulations?: number, random?: () => number, previousPositions?: string[] }} options
 * @returns {{ move: {from: string, to: string, promotion?: string} | null,
 *             score: number, winChance: number, simulations: number,
 *             positionsEvaluated: number, nodes: number, elapsedMs: number,
 *             depthReached: number, algorithm: "mcts",
 *             trace?: { depth: number, simulations: number, candidates: object[] } }}
 */
export function findMctsMove({
  fen,
  timeLimitMs = 1000,
  trace = false,
  simulations,
  random = seededRandom(1),
  previousPositions = [],
}) {
  const start = now();
  const game = createGame(fen);
  const botColor = game.turn();
  const opponentColor = botColor === "w" ? "b" : "w";
  const rootMoves = legalMoves(game);
  // Positions already seen in the game. Going back to one counts as a draw, so a
  // winning bot doesn't shuffle back and forth into a threefold repetition.
  const seen = new Set(previousPositions.map(positionKey));
  const budget = Math.max(1, Math.floor(simulations ?? (timeLimitMs > 0 ? DEFAULT_SIMULATIONS : UNTIMED_SIMULATIONS)));

  // No legal moves: checkmate or stalemate. Report the score of the current
  // position and let the UI ask chess.js which one it is.
  if (rootMoves.length === 0) {
    const score = evaluatePosition(game, botColor);
    return {
      move: null,
      score,
      winChance: scoreToWinChance(score),
      simulations: 0,
      positionsEvaluated: 1,
      nodes: 1,
      elapsedMs: now() - start,
      depthReached: 0,
      algorithm: "mcts",
      stoppedEarly: false,
    };
  }

  // The root's mover is the opponent: they "played" the move that led to this position.
  const root = createNode(null, null, opponentColor, orderForExpansion(rootMoves));
  let nodes = 1;
  let positionsEvaluated = 0;
  let deepest = 0;
  let done = 0;
  let stoppedEarly = false;

  /**
   * Early stop: can the runner-up still catch the leader? Estimate how many simulations
   * are left (from the speed so far and the time left, or from the budget) and stop when
   * even giving all of them to the runner-up would not change the most visited move.
   */
  function decided() {
    if (rootMoves.length === 1) return true; // only one legal move: nothing to choose
    if (root.children.some((child) => child.mate)) return true; // mate in one cannot be beaten
    let left = budget - done;
    if (timeLimitMs > 0) {
      const elapsed = now() - start;
      if (elapsed >= timeLimitMs) return true;
      left = Math.min(left, Math.ceil((done / Math.max(elapsed, 1)) * (timeLimitMs - elapsed)));
    }
    const [first, second] = topTwoVisits(root);
    return first - second > left;
  }

  /** Step 3: a short, lightly guided playout. Returns the win chance for the bot. */
  function playout() {
    let played = 0;
    for (; played < PLAYOUT_PLIES; played += 1) {
      const moves = legalMoves(game);
      if (moves.length === 0 || isQuickDraw(game)) break;
      const captures = moves.filter((move) => move.captured);
      const pool = captures.length > 0 && random() < CAPTURE_BIAS ? captures : moves;
      playMove(game, pool[Math.floor(random() * pool.length)]);
    }
    positionsEvaluated += 1;
    const chance = scoreToWinChance(evaluatePosition(game, botColor));
    for (let i = 0; i < played; i += 1) undoMove(game);
    return chance;
  }

  while (done < budget) {
    // Keep going until every root move was tried once, then check whether to stop
    // (every 50 simulations: reading the clock and comparing visits costs a little too).
    if (root.untried.length === 0 && (done % 50 === 0 || timeLimitMs > 0) && decided()) {
      stoppedEarly = done < budget && !(timeLimitMs > 0 && now() - start >= timeLimitMs);
      break;
    }

    // 1. Selection
    let node = root;
    let ply = 0;
    while (node.untried.length === 0 && node.children.length > 0) {
      let best = null;
      let bestValue = -Infinity;
      for (const child of node.children) {
        const value = uct(child, node.visits);
        if (value > bestValue) {
          bestValue = value;
          best = child;
        }
      }
      node = best;
      playMove(game, node.move);
      ply += 1;
    }

    // 2. Expansion (unless the game is over here)
    if (node.untried.length > 0) {
      const move = node.untried.pop();
      const mover = game.turn();
      playMove(game, move);
      ply += 1;
      const repeats = node === root && seen.size > 0 && seen.has(positionKey(game.fen()));
      const moves = repeats || isQuickDraw(game) ? [] : legalMoves(game);
      const child = createNode(node, move, mover, orderForExpansion(moves));
      child.mate = !repeats && moves.length === 0 && game.inCheck();
      child.repeats = repeats;
      node.children.push(child);
      node = child;
      nodes += 1;
    }
    deepest = Math.max(deepest, ply);

    // 3. Simulation (a move that repeats an earlier position scores as a draw: 50%)
    const chance = node.repeats ? 0.5 : playout();

    // 4. Backpropagation: each node keeps the result from its mover's point of view.
    for (let n = node; n; n = n.parent) {
      n.visits += 1;
      n.wins += n.mover === botColor ? chance : 1 - chance;
    }
    for (let i = 0; i < ply; i += 1) undoMove(game);
    done += 1;
  }

  const bestChild = root.children.find((child) => child.mate) ?? mostVisited(root);
  // A move that mates right away is a sure win, whatever the average says.
  const scoreOf = (child) => (child.mate ? MATE_SCORE - 1 : winChanceToScore(average(child)));
  const score = scoreOf(bestChild);

  let candidates;
  if (trace) {
    const sans = game.moves(); // same order as legalMoves
    candidates = rootMoves.map((move, index) => {
      const child = root.children.find((c) => c.move === move);
      const visits = child?.visits ?? 0;
      return {
        ...toPlainMove(move),
        san: sans[index],
        visits,
        winChance: visits ? average(child) : null,
        score: visits ? scoreOf(child) : null,
        // MCTS scores are averages of samples, never exact values.
        exact: false,
        line: child ? expectedLine(fen, child, 8) : [sans[index]],
        positions: visits,
      };
    });
  }

  return {
    move: toPlainMove(bestChild.move),
    score,
    winChance: average(bestChild),
    simulations: done,
    positionsEvaluated,
    nodes,
    elapsedMs: now() - start,
    depthReached: deepest,
    algorithm: "mcts",
    stoppedEarly,
    ...(trace ? { trace: { depth: deepest, simulations: done, candidates } } : {}),
  };
}
