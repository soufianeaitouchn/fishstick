// Fast move generation for MCTS. Owner: Abdelouafi.
//
// chess.js's public API is built for people, not for searching: moves() writes every
// move in chess notation (SAN), which means trying each move to see if it gives check,
// and undo() builds a full move description every time. MCTS plays thousands of quick
// moves per second and needs none of that.
//
// chess.js keeps its own fast versions internally (_moves, _makeMove, _undoMove), about
// 5 times faster. They are not part of the documented API, so they are only used here,
// behind three small functions, and fastMoves.test.js checks that they still agree with
// the public API. If a chess.js update removes them, these functions quietly fall back
// to the public (slower) API, so the bot keeps working.

/** True when the fast internal functions of this chess.js version are available. */
export const hasFastMoves = (game) =>
  typeof game._moves === "function" && typeof game._makeMove === "function" && typeof game._undoMove === "function";

/**
 * Legal moves of the side to move. Each move has at least `captured` (the taken piece
 * type, if any) and `promotion`; pass it back to playMove unchanged.
 */
export function legalMoves(game) {
  return hasFastMoves(game) ? game._moves() : game.moves({ verbose: true });
}

/** Plays a move from legalMoves. */
export function playMove(game, move) {
  if (hasFastMoves(game)) game._makeMove(move);
  else game.move(move);
}

/** Takes back the last move played with playMove. */
export function undoMove(game) {
  if (hasFastMoves(game)) game._undoMove();
  else game.undo();
}

/** "e4" style square name, from a public move's string or an internal 0x88 number. */
export function squareName(square) {
  if (typeof square === "string") return square;
  return "abcdefgh"[square & 15] + (8 - (square >> 4));
}

/** The shared { from, to, promotion? } shape, for any move from legalMoves. */
export function toPlainMove(move) {
  const plain = { from: squareName(move.from), to: squareName(move.to) };
  if (move.promotion) plain.promotion = move.promotion;
  return plain;
}
