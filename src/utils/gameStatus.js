// Describes a chess.js position for the UI: whose turn it is and how the game stands.
// It only reads chess.js; it never re-implements chess rules.

const COLOR_NAMES = { w: "White", b: "Black" };

export function colorName(color) {
  return COLOR_NAMES[color];
}

/**
 * @param {import("chess.js").Chess} chess
 * @returns {{ turn: "w" | "b", isCheck: boolean, isGameOver: boolean,
 *             result: "checkmate" | "stalemate" | "draw" | null, text: string }}
 */
export function getGameStatus(chess) {
  const turn = chess.turn();
  const mover = colorName(turn);

  if (chess.isCheckmate()) {
    const winner = colorName(turn === "w" ? "b" : "w");
    return { turn, isCheck: true, isGameOver: true, result: "checkmate", text: `Checkmate. ${winner} wins.` };
  }
  if (chess.isStalemate()) {
    return { turn, isCheck: false, isGameOver: true, result: "stalemate", text: `Stalemate. ${mover} has no legal moves. Draw.` };
  }
  if (chess.isDraw()) {
    let reason = "50-move rule";
    if (chess.isInsufficientMaterial()) reason = "insufficient material";
    else if (chess.isThreefoldRepetition()) reason = "threefold repetition";
    return { turn, isCheck: false, isGameOver: true, result: "draw", text: `Draw by ${reason}.` };
  }
  if (chess.isCheck()) {
    return { turn, isCheck: true, isGameOver: false, result: null, text: `${mover} to move. Check!` };
  }
  return { turn, isCheck: false, isGameOver: false, result: null, text: `${mover} to move.` };
}
