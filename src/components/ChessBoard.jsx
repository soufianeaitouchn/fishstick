// Owner: Abdelouafi. Renders the board and turns piece drops into moves.
// chess.js (through onMove) decides whether a move is legal; this component does not.
import { Chessboard } from "react-chessboard";

const LAST_MOVE_STYLE = { background: "rgba(255, 213, 79, 0.45)" };
const CHECK_STYLE = { background: "radial-gradient(circle, rgba(229, 57, 53, 0.75) 30%, transparent 75%)" };

/** Finds the square of the king of `color` in a FEN, for the check highlight. */
function findKingSquare(fen, color) {
  const king = color === "w" ? "K" : "k";
  const rows = fen.split(" ")[0].split("/");
  for (let r = 0; r < 8; r += 1) {
    let file = 0;
    for (const ch of rows[r]) {
      if (/\d/.test(ch)) {
        file += Number(ch);
      } else {
        if (ch === king) {
          return `${"abcdefgh"[file]}${8 - r}`;
        }
        file += 1;
      }
    }
  }
  return null;
}

export default function ChessBoard({ fen, onMove, canMove, sideToMove, inCheck, lastMove, orientation }) {
  function handleDrop({ piece, sourceSquare, targetSquare }) {
    if (!targetSquare || targetSquare === sourceSquare) {
      return false;
    }
    // A pawn reaching the last rank always promotes to a queen.
    const isPawn = piece.pieceType[1] === "P";
    const lastRank = targetSquare[1] === "8" || targetSquare[1] === "1";
    return onMove({
      from: sourceSquare,
      to: targetSquare,
      promotion: isPawn && lastRank ? "q" : undefined,
    });
  }

  const squareStyles = {};
  if (lastMove) {
    squareStyles[lastMove.from] = LAST_MOVE_STYLE;
    squareStyles[lastMove.to] = LAST_MOVE_STYLE;
  }
  if (inCheck) {
    const kingSquare = findKingSquare(fen, sideToMove);
    if (kingSquare) {
      squareStyles[kingSquare] = CHECK_STYLE;
    }
  }

  return (
    <div className="board">
      <Chessboard
        options={{
          position: fen,
          boardOrientation: orientation,
          allowDragging: canMove,
          // Only the side to move can pick up its pieces.
          canDragPiece: ({ piece }) => canMove && piece.pieceType[0] === sideToMove,
          onPieceDrop: handleDrop,
          squareStyles,
        }}
      />
    </div>
  );
}
