package chess.engine;

import chess.board.Move;

import java.util.List;

/**
 * @param bestMove the move the engine recommends
 * @param score    centipawns, White's point of view
 * @param mainLine expected best sequence of moves, starting with bestMove
 * @param depth    depth reached by the search
 */
public record SearchResult(Move bestMove, int score, List<Move> mainLine, int depth) {
}
