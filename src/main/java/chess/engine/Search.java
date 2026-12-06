package chess.engine;

import chess.board.Board;

/** Search: minimax with alpha-beta pruning. Owner: Member 2. */
public class Search {

    private final Evaluator evaluator = new Evaluator();

    /** Finds the best move for the side to move, within the time limit. */
    public SearchResult bestMove(Board board, long timeLimitMillis) {
        throw new UnsupportedOperationException("TODO");
    }
}
