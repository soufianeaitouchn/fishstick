// Common bot interface. The UI only calls getBotMove.
import { findGreedyMove } from "./algorithms/greedy";
import { findMinimaxMove } from "./algorithms/minimax";
import { findMctsMove } from "./algorithms/mcts";
import { getBookMove } from "./openingBook";
import { createGame } from "./chessGame";
import { evaluatePosition } from "./evaluation";

export const ALGORITHMS = ["greedy", "minimax", "mcts"];

const now = () => globalThis.performance?.now() ?? Date.now();

/**
 * @param {"greedy" | "minimax" | "mcts"} algorithm
 * @param {{ fen: string, depth?: number, timeLimitMs?: number,
 *           trace?: boolean, useOpeningBook?: boolean, random?: () => number,
 *           simulations?: number }} options
 *   trace: also return the moves the bot considered (result.trace), for the UI replay.
 *   useOpeningBook: while the position is in the opening book, play a random
 *   book move instead of searching (off by default, so results stay repeatable).
 *   random: random number source for the book (and MCTS playouts), injectable for tests.
 *   simulations: MCTS only, the most simulations to run (the time limit usually stops it first).
 *   previousPositions: MCTS only, FENs earlier in the game, so it can avoid repeating them.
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
  if (algorithm === "mcts") {
    return findMctsMove(options);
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
