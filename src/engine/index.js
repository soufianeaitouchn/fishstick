// Common bot interface. The UI only calls getBotMove.
import { findGreedyMove } from "./algorithms/greedy";
import { findDfsMove } from "./algorithms/dfs";
import { findMinimaxMove } from "./algorithms/minimax";
import { getBookMove } from "./openingBook";
import { createGame } from "./chessGame";
import { evaluatePosition } from "./evaluation";

export const ALGORITHMS = ["greedy", "dfs", "minimax"];

const now = () => globalThis.performance?.now() ?? Date.now();

/**
 * @param {"greedy" | "dfs" | "minimax"} algorithm
 * @param {{ fen: string, depth?: number, timeLimitMs?: number,
 *           useOpeningBook?: boolean, random?: () => number }} options
 *   useOpeningBook: while the position is in the opening book, play a random
 *   book move instead of searching (off by default, so results stay repeatable).
 *   random: random number source for the book, injectable for tests.
 */
export function getBotMove(algorithm, options) {
  if (!ALGORITHMS.includes(algorithm)) {
    throw new Error(`Unknown algorithm: ${algorithm}`);
  }

  if (options.useOpeningBook) {
    const bookResult = playFromBook(algorithm, options);
    if (bookResult) {
      return bookResult;
    }
  }

  if (algorithm === "greedy") {
    return findGreedyMove(options);
  }
  if (algorithm === "dfs") {
    return findDfsMove(options);
  }
  return findMinimaxMove(options);
}

/** A random book move in the shared result shape, or null when out of book. */
function playFromBook(algorithm, { fen, random }) {
  const start = now();
  const bookMove = getBookMove(fen, random);
  if (!bookMove) {
    return null;
  }
  const game = createGame(fen);
  const botColor = game.turn();
  game.move(bookMove.san);
  const { from, to, promotion } = bookMove;
  return {
    move: promotion ? { from, to, promotion } : { from, to },
    score: evaluatePosition(game, botColor), // static score after the book move, for display
    positionsEvaluated: 0,
    elapsedMs: now() - start,
    depthReached: 0,
    algorithm,
    fromBook: true,
  };
}
