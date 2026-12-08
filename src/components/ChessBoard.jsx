// Owner: Abdelouafi. Renders the board; move handling still TODO.
import { Chessboard } from "react-chessboard";

export default function ChessBoard({ fen }) {
  // TODO: onPieceDrop -> validate with chess.js, update game, trigger bot.
  return (
    <div className="board">
      <Chessboard options={{ position: fen }} />
    </div>
  );
}
