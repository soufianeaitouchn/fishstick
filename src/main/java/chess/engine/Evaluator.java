package chess.engine;

import chess.board.Board;

/**
 * Position evaluation. Owner: Member 2.
 *
 * Score is in centipawns from White's point of view (positive = White is better).
 */
public class Evaluator {

    public static final int PAWN = 100;
    public static final int KNIGHT = 320;
    public static final int BISHOP = 330;
    public static final int ROOK = 500;
    public static final int QUEEN = 900;

    public int evaluate(Board board) {
        throw new UnsupportedOperationException("TODO");
    }
}
