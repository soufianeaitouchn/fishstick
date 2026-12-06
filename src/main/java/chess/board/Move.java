package chess.board;

/**
 * A move from one square to another. Owner: Member 1.
 *
 * Squares are numbered 0..63: 0 = a1, 7 = h1, 56 = a8, 63 = h8.
 *
 * @param from      start square
 * @param to        target square
 * @param promotion 'q', 'r', 'b', 'n', or 0 if not a promotion
 */
public record Move(int from, int to, char promotion) {

    public Move(int from, int to) {
        this(from, to, (char) 0);
    }

    /** "e2e4" -> Move(12, 28), "e7e8q" -> Move(52, 60, 'q') */
    public static Move fromUci(String uci) {
        throw new UnsupportedOperationException("TODO");
    }

    /** Move(12, 28) -> "e2e4" */
    public String toUci() {
        throw new UnsupportedOperationException("TODO");
    }

    @Override
    public String toString() {
        return toUci();
    }
}
