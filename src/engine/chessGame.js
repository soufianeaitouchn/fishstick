// Shared chess.js wrapper. Shared by everyone: discuss before changing.
import { Chess } from "chess.js";

export const START_FEN = new Chess().fen();

/** Creates an independent Chess instance. Bots must use this, never the live game. */
export function createGame(fen = START_FEN) {
  return new Chess(fen);
}

/** Converts a chess.js verbose move to the shared move shape { from, to, promotion? }. */
export function toMoveObject(move) {
  const result = { from: move.from, to: move.to };
  if (move.promotion) {
    result.promotion = move.promotion;
  }
  return result;
}
