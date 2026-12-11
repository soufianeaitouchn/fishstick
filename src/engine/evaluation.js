// Shared position evaluation. Both bots MUST use this function.
// Score convention: positive = good for perspectiveColor, negative = bad.

export const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const MATE_SCORE = 1000;

/**
 * @param {import("chess.js").Chess} chess  position to evaluate (not modified)
 * @param {"w" | "b"} perspectiveColor      side the score is computed for
 * @returns {number}
 */
export function evaluatePosition(chess, perspectiveColor) {
  // Terminal positions first. In checkmate the side to move is the side that is mated.
  if (chess.isCheckmate()) {
    return chess.turn() === perspectiveColor ? -MATE_SCORE : MATE_SCORE;
  }
  // Stalemate, insufficient material, threefold repetition, 50-move rule.
  if (chess.isDraw()) {
    return 0;
  }

  // Material balance: own pieces count positive, opponent pieces negative.
  // TODO (team decision): optional center control and mobility bonuses.
  let score = 0;
  for (const row of chess.board()) {
    for (const square of row) {
      if (square) {
        const value = PIECE_VALUES[square.type];
        score += square.color === perspectiveColor ? value : -value;
      }
    }
  }
  return score;
}
