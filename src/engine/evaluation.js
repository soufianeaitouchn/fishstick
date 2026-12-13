// Shared position evaluation. Both bots MUST use this function.
// Score convention: positive = good for perspectiveColor, negative = bad.
// Unit: pawns (pawn = 1). Positional bonuses are fractions of a pawn.

export const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const MATE_SCORE = 1000;

// Piece-square tables: a bonus (or penalty) for a piece standing on a square,
// in centipawns (1/100 of a pawn). From the "Simplified Evaluation Function"
// by Tomasz Michniewski (chessprogramming.org). Written from White's side,
// first row = rank 8, last row = rank 1, like chess.board(). Black uses them
// mirrored vertically.
// prettier-ignore
const PST = {
  // Pawns: push the centre pawns, advance toward promotion, keep the king's pawns home.
  p: [
      0,   0,   0,   0,   0,   0,   0,   0,
     50,  50,  50,  50,  50,  50,  50,  50,
     10,  10,  20,  30,  30,  20,  10,  10,
      5,   5,  10,  25,  25,  10,   5,   5,
      0,   0,   0,  20,  20,   0,   0,   0,
      5,  -5, -10,   0,   0, -10,  -5,   5,
      5,  10,  10, -20, -20,  10,  10,   5,
      0,   0,   0,   0,   0,   0,   0,   0,
  ],
  // Knights: strong in the centre, weak on the edge ("a knight on the rim is dim").
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20,   0,   0,   0,   0, -20, -40,
    -30,   0,  10,  15,  15,  10,   0, -30,
    -30,   5,  15,  20,  20,  15,   5, -30,
    -30,   0,  15,  20,  20,  15,   0, -30,
    -30,   5,  10,  15,  15,  10,   5, -30,
    -40, -20,   0,   5,   5,   0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  // Bishops: avoid corners and edges, like long diagonals.
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10,   0,   0,   0,   0,   0,   0, -10,
    -10,   0,   5,  10,  10,   5,   0, -10,
    -10,   5,   5,  10,  10,   5,   5, -10,
    -10,   0,  10,  10,  10,  10,   0, -10,
    -10,  10,  10,  10,  10,  10,  10, -10,
    -10,   5,   0,   0,   0,   0,   5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  // Rooks: the 7th rank, and central files after castling.
  r: [
      0,   0,   0,   0,   0,   0,   0,   0,
      5,  10,  10,  10,  10,  10,  10,   5,
     -5,   0,   0,   0,   0,   0,   0,  -5,
     -5,   0,   0,   0,   0,   0,   0,  -5,
     -5,   0,   0,   0,   0,   0,   0,  -5,
     -5,   0,   0,   0,   0,   0,   0,  -5,
     -5,   0,   0,   0,   0,   0,   0,  -5,
      0,   0,   0,   5,   5,   0,   0,   0,
  ],
  // Queen: slightly prefers the centre, avoids corners.
  q: [
    -20, -10, -10,  -5,  -5, -10, -10, -20,
    -10,   0,   0,   0,   0,   0,   0, -10,
    -10,   0,   5,   5,   5,   5,   0, -10,
     -5,   0,   5,   5,   5,   5,   0,  -5,
      0,   0,   5,   5,   5,   5,   0,  -5,
    -10,   5,   5,   5,   5,   5,   0, -10,
    -10,   0,   5,   0,   0,   0,   0, -10,
    -20, -10, -10,  -5,  -5, -10, -10, -20,
  ],
  // King, middlegame: stay behind the pawns, castled on the wing.
  k: [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
     20,  20,   0,   0,   0,   0,  20,  20,
     20,  30,  10,   0,   0,  10,  30,  20,
  ],
  // King, endgame: come to the centre and help.
  kEndgame: [
    -50, -40, -30, -20, -20, -30, -40, -50,
    -30, -20, -10,   0,   0, -10, -20, -30,
    -30, -10,  20,  30,  30,  20, -10, -30,
    -30, -10,  30,  40,  40,  30, -10, -30,
    -30, -10,  30,  40,  40,  30, -10, -30,
    -30, -10,  20,  30,  30,  20, -10, -30,
    -30, -30,   0,   0,   0,   0, -30, -30,
    -50, -30, -30, -30, -30, -30, -30, -50,
  ],
};

/**
 * Material balance only: own pieces count positive, opponent pieces negative.
 * @param {import("chess.js").Chess} chess
 * @param {"w" | "b"} perspectiveColor
 * @returns {number}
 */
export function materialBalance(chess, perspectiveColor) {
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

/**
 * Endgame when no side has a queen, or each side that has one has at most one
 * minor piece besides it (Michniewski's rule). Switches the king's table.
 */
function isEndgame(board) {
  const count = { w: { q: 0, minor: 0, r: 0 }, b: { q: 0, minor: 0, r: 0 } };
  for (const row of board) {
    for (const square of row) {
      if (!square) continue;
      if (square.type === "q") count[square.color].q += 1;
      else if (square.type === "r") count[square.color].r += 1;
      else if (square.type === "n" || square.type === "b") count[square.color].minor += 1;
    }
  }
  return ["w", "b"].every(
    (color) => count[color].q === 0 || (count[color].r === 0 && count[color].minor <= 1)
  );
}

/**
 * Positional bonus from the piece-square tables, in pawns.
 * @param {import("chess.js").Chess} chess
 * @param {"w" | "b"} perspectiveColor
 * @returns {number}
 */
export function positionalBonus(chess, perspectiveColor) {
  const board = chess.board();
  const endgame = isEndgame(board);
  let centipawns = 0;
  for (let rank = 0; rank < 8; rank += 1) {
    for (let file = 0; file < 8; file += 1) {
      const square = board[rank][file];
      if (!square) continue;
      const table = square.type === "k" && endgame ? PST.kEndgame : PST[square.type];
      // White reads the table as written; Black reads it upside down.
      const index = square.color === "w" ? rank * 8 + file : (7 - rank) * 8 + file;
      centipawns += square.color === perspectiveColor ? table[index] : -table[index];
    }
  }
  return centipawns / 100;
}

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

  // Material, plus a positional bonus for where the pieces stand.
  const score = materialBalance(chess, perspectiveColor) + positionalBonus(chess, perspectiveColor);
  // Round to 1/100 of a pawn to avoid floating-point noise such as 0.30000000000000004.
  // "+ 0" turns -0 into 0.
  return Math.round(score * 100) / 100 + 0;
}
