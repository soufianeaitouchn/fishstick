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
  // TODO (team decision): material balance, checkmate = ±MATE_SCORE,
  // stalemate/draw = 0, optional center control and mobility bonuses.
  throw new Error("evaluatePosition is not implemented yet");
}
