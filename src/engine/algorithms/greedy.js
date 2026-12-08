// Greedy Best-First Search bot. Owner: Nez.
// One-ply choice: evaluate each legal move, pick the best immediate score.
import { createGame, toMoveObject } from "../chessGame";
import { evaluatePosition } from "../evaluation";

const now = () => globalThis.performance?.now() ?? Date.now();

/**
 * Picks the legal move whose resulting position has the best score for the
 * side to move, according to the shared evaluatePosition function.
 *
 * - Looks one ply ahead only; `depth` is accepted for the shared contract but ignored.
 * - Works on its own Chess instance built from `fen`; the live game is never touched.
 * - Ties keep the first move in chess.js order, so the same FEN always gives the same move.
 * - If `timeLimitMs` (> 0) runs out, returns the best move found so far.
 *   At least one move is always evaluated, so a legal move is always returned when one exists.
 *
 * @param {{ fen: string, depth?: number, timeLimitMs?: number }} options
 * @returns {{ move: {from: string, to: string, promotion?: string} | null,
 *             score: number, positionsEvaluated: number, elapsedMs: number,
 *             depthReached: number, algorithm: "greedy" }}
 */
export function findGreedyMove({ fen, depth = 1, timeLimitMs = 1000 }) {
  const start = now();
  const game = createGame(fen);
  const botColor = game.turn();
  const legalMoves = game.moves({ verbose: true });

  // No legal moves: checkmate or stalemate. Report the score of the current
  // position and let the UI ask chess.js which one it is.
  if (legalMoves.length === 0) {
    return {
      move: null,
      score: evaluatePosition(game, botColor),
      positionsEvaluated: 1,
      elapsedMs: now() - start,
      depthReached: 0,
      algorithm: "greedy",
    };
  }

  let bestMove = null;
  let bestScore = -Infinity;
  let positionsEvaluated = 0;

  for (const move of legalMoves) {
    game.move({ from: move.from, to: move.to, promotion: move.promotion });
    const score = evaluatePosition(game, botColor);
    game.undo();
    positionsEvaluated += 1;

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }

    if (timeLimitMs > 0 && now() - start >= timeLimitMs) {
      break;
    }
  }

  return {
    move: toMoveObject(bestMove),
    score: bestScore,
    positionsEvaluated,
    elapsedMs: now() - start,
    depthReached: 1,
    algorithm: "greedy",
  };
}
