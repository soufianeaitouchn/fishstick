// Owner: Abdelouafi. Holds the live game state for the UI.
import { useState } from "react";
import { START_FEN } from "../engine/chessGame";

export function useChessGame() {
  const [fen] = useState(START_FEN);
  // TODO: live Chess instance, makeMove, reset, status, history, bot turn.
  return { fen };
}
