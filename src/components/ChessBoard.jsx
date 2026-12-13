// Owner: Abdelouafi. Renders the board and turns drags and clicks into moves.
// chess.js decides whether a move is legal; this component does not.
import { useMemo, useState } from "react";
import { Chessboard } from "react-chessboard";
import { createGame } from "../engine/chessGame";
import GhostLayer from "./GhostLayer";
import { PIECES } from "./pieces";

const LIGHT = { backgroundColor: "#ebe0c6" };
const DARK = { backgroundColor: "#66876d" };
const LAST_MOVE = { background: "rgba(201, 160, 82, 0.46)" };
const SELECTED = { background: "rgba(201, 160, 82, 0.72)" };
const QUIET_TARGET = { background: "radial-gradient(circle, rgba(20, 42, 32, 0.38) 17%, transparent 19%)" };
const CAPTURE_TARGET = { background: "radial-gradient(circle, transparent 60%, rgba(20, 42, 32, 0.38) 62%)" };
const CHECK = { background: "radial-gradient(circle, rgba(158, 50, 38, 0.85) 25%, rgba(158, 50, 38, 0) 74%)" };

/** Finds the square of the king of `color`, for the check highlight. */
function findKingSquare(fen, color) {
  for (const row of createGame(fen).board()) {
    for (const piece of row) {
      if (piece?.type === "k" && piece.color === color) return piece.square;
    }
  }
  return null;
}

export default function ChessBoard({ fen, onMove, canMove, sideToMove, inCheck, lastMove, orientation, thought }) {
  const [selection, setSelection] = useState(null); // { fen, square }
  const selected = canMove && selection?.fen === fen ? selection.square : null;
  const targets = useMemo(
    () => (selected ? createGame(fen).moves({ square: selected, verbose: true }) : []),
    [fen, selected]
  );

  // A pawn reaching the last rank always promotes to a queen.
  function play(from, to, isPawn) {
    setSelection(null); // undo can bring this position back; it should come back with nothing selected
    return onMove({ from, to, promotion: isPawn && (to[1] === "8" || to[1] === "1") ? "q" : undefined });
  }

  function handleDrop({ piece, sourceSquare, targetSquare }) {
    if (!targetSquare || targetSquare === sourceSquare) {
      return false;
    }
    return play(sourceSquare, targetSquare, piece.pieceType[1] === "P");
  }

  function handleSquareClick({ square }) {
    if (!canMove) {
      return;
    }
    const target = targets.find((move) => move.to === square);
    if (target) {
      play(target.from, target.to, target.piece === "p");
    } else if (createGame(fen).get(square)?.color === sideToMove && square !== selected) {
      // Read from the FEN: the board library's own piece lags behind while a move is animating.
      setSelection({ fen, square });
    } else {
      setSelection(null);
    }
  }

  const squareStyles = {};
  if (lastMove) {
    squareStyles[lastMove.from] = LAST_MOVE;
    squareStyles[lastMove.to] = LAST_MOVE;
  }
  if (inCheck) {
    const kingSquare = findKingSquare(fen, sideToMove);
    if (kingSquare) squareStyles[kingSquare] = CHECK;
  }
  if (selected) squareStyles[selected] = SELECTED;
  for (const move of targets) {
    squareStyles[move.to] = move.captured ? CAPTURE_TARGET : QUIET_TARGET;
  }

  const files = orientation === "white" ? [..."abcdefgh"] : [..."hgfedcba"];
  const ranks = orientation === "white" ? [..."87654321"] : [..."12345678"];

  return (
    <div className="board-frame">
      <div className="board-ranks" aria-hidden="true">
        {ranks.map((rank) => (
          <span key={rank}>{rank}</span>
        ))}
      </div>
      <div className="board-surface">
        <Chessboard
          options={{
            id: "game",
            position: fen,
            pieces: PIECES,
            boardOrientation: orientation,
            lightSquareStyle: LIGHT,
            darkSquareStyle: DARK,
            dropSquareStyle: { boxShadow: "inset 0 0 0 4px #c9a052" },
            squareStyles,
            showNotation: false,
            animationDurationInMs: 220,
            allowDragging: canMove,
            // Only the side to move can pick up its pieces.
            canDragPiece: ({ piece }) => canMove && piece.pieceType[0] === sideToMove,
            onPieceDrop: handleDrop,
            onPieceDrag: ({ square }) => setSelection({ fen, square }),
            onSquareClick: handleSquareClick,
          }}
        />
        {thought && <GhostLayer fen={fen} orientation={orientation} {...thought} />}
      </div>
      <div className="board-files" aria-hidden="true">
        {files.map((file) => (
          <span key={file}>{file}</span>
        ))}
      </div>
    </div>
  );
}
