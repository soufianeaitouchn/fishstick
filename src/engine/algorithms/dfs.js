// Depth-Limited DFS bot. Owner: Sufian.
// Explores move sequences up to `depth`, returns the first move of the best-scoring leaf.
// Note: no Minimax alternation; it does not model the opponent's best reply.
import { createGame, toMoveObject } from "../chessGame";
import { evaluatePosition } from "../evaluation";

const now = () => globalThis.performance?.now() ?? Date.now();

/**
 * Depth-first search over move sequences, up to `depth` plies (half-moves).
 *
 * - Every line is followed to `depth` plies, or until the game ends earlier
 *   (checkmate, stalemate, draw). That last position is a leaf.
 * - Each leaf is scored with the shared evaluatePosition, from the bot's side
 *   (the side to move in `fen`).
 * - The bot plays the first move of the line that reached the best leaf score.
 *   Both sides' moves are treated the same way: there is no Minimax max/min
 *   alternation, so the bot assumes nothing about the opponent's best reply.
 * - One Chess instance is used with make/undo, so sibling lines never affect each other.
 *   It is built from `fen`; the live game is never touched.
 * - Ties keep the first line in chess.js move order, so results are repeatable.
 * - If `timeLimitMs` (> 0) runs out, the search stops and returns the best line so far.
 *   The first line is always explored to the end, so a legal move is always
 *   returned when one exists.
 * - `depth` below 1 is treated as 1.
 *
 * @param {{ fen: string, depth?: number, timeLimitMs?: number }} options
 * @returns {{ move: {from: string, to: string, promotion?: string} | null,
 *             score: number, positionsEvaluated: number, elapsedMs: number,
 *             depthReached: number, algorithm: "dfs" }}
 */
export function findDfsMove({ fen, depth = 2, timeLimitMs = 1000 }) {
  const start = now();
  const game = createGame(fen);
  const botColor = game.turn();
  const maxDepth = Math.max(1, Math.floor(Number(depth)) || 1);

  // No legal moves: checkmate or stalemate. Report the score of the current
  // position and let the UI ask chess.js which one it is.
  if (game.moves().length === 0) {
    return {
      move: null,
      score: evaluatePosition(game, botColor),
      positionsEvaluated: 1,
      elapsedMs: now() - start,
      depthReached: 0,
      algorithm: "dfs",
    };
  }

  let bestScore = -Infinity;
  let bestFirstMove = null;
  let positionsEvaluated = 0; // leaves scored
  let depthReached = 0; // deepest ply at which a leaf was scored
  let stopped = false;

  const timeIsUp = () =>
    timeLimitMs > 0 && positionsEvaluated > 0 && now() - start >= timeLimitMs;

  function scoreLeaf(ply, firstMove) {
    const score = evaluatePosition(game, botColor);
    positionsEvaluated += 1;
    if (ply > depthReached) {
      depthReached = ply;
    }
    if (score > bestScore) {
      bestScore = score;
      bestFirstMove = firstMove;
    }
  }

  // Draws that still have legal moves. Checkmate and stalemate are detected
  // from the move list (no legal moves), so moves are generated once per node.
  const isDrawWithMovesLeft = () =>
    game.isDrawByFiftyMoves() || game.isInsufficientMaterial() || game.isThreefoldRepetition();

  /**
   * @param {number} ply        plies played from the root so far (always >= 1 here)
   * @param {object} firstMove  the root move this line started with
   */
  function explore(ply, firstMove) {
    // Leaf: depth limit reached.
    if (ply === maxDepth) {
      scoreLeaf(ply, firstMove);
      return;
    }

    // SAN strings are much cheaper to generate in chess.js than verbose move objects.
    const moves = game.moves();

    // Leaf: the game ended inside the search (checkmate, stalemate or draw).
    if (moves.length === 0 || isDrawWithMovesLeft()) {
      scoreLeaf(ply, firstMove);
      return;
    }

    for (const san of moves) {
      if (stopped || timeIsUp()) {
        stopped = true;
        return;
      }
      game.move(san);
      explore(ply + 1, firstMove);
      game.undo();
    }
  }

  // The root is never a leaf: it has legal moves, so the bot must pick one.
  // Root moves are verbose because the result needs from / to / promotion.
  for (const move of game.moves({ verbose: true })) {
    if (stopped || timeIsUp()) {
      break;
    }
    game.move(move.san);
    explore(1, move);
    game.undo();
  }

  return {
    move: toMoveObject(bestFirstMove),
    score: bestScore,
    positionsEvaluated,
    elapsedMs: now() - start,
    depthReached,
    algorithm: "dfs",
  };
}
