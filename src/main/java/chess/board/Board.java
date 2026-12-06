package chess.board;

import java.util.List;

/**
 * Board representation and game rules. Owner: Member 1.
 *
 * The internal representation (array, bitboards...) is up to Member 1,
 * but the public methods below are the contract used by the engine and the GUI.
 */
public class Board {

    public static final String START_FEN =
            "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

    /** Pieces as FEN letters ('P' white pawn, 'n' black knight...), '.' for empty. */
    private final char[] squares = new char[64];
    private boolean whiteToMove = true;
    private String castling = "KQkq";
    private int enPassant = -1;          // square index, or -1
    private int halfmoveClock = 0;
    private int fullmoveNumber = 1;

    public static Board fromFen(String fen) {
        throw new UnsupportedOperationException("TODO");
    }

    public static Board startPosition() {
        return fromFen(START_FEN);
    }

    public String toFen() {
        throw new UnsupportedOperationException("TODO");
    }

    /** Piece on a square as a FEN letter, or '.' if empty. */
    public char pieceAt(int square) {
        return squares[square];
    }

    public boolean isWhiteToMove() {
        return whiteToMove;
    }

    public List<Move> legalMoves() {
        throw new UnsupportedOperationException("TODO");
    }

    public void makeMove(Move move) {
        throw new UnsupportedOperationException("TODO");
    }

    public void undoMove() {
        throw new UnsupportedOperationException("TODO");
    }

    public boolean isCheck() {
        throw new UnsupportedOperationException("TODO");
    }

    public boolean isCheckmate() {
        throw new UnsupportedOperationException("TODO");
    }

    public boolean isStalemate() {
        throw new UnsupportedOperationException("TODO");
    }

    public boolean isGameOver() {
        throw new UnsupportedOperationException("TODO");
    }
}
