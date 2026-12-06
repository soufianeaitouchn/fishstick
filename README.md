# Chess Solver

A chess engine written in Java that analyzes a position and shows the best move, with a graphical interface.
School project (EMSI), group of 3.

## Project structure

```
src/main/java/chess/
  Main.java     Entry point
  board/        Member 1: board representation, FEN, move generation, game rules
  engine/       Member 2: evaluation and search (minimax, alpha-beta, ...)
  gui/          Member 3: graphical interface (Swing)
src/main/resources/pieces/   Piece images
src/test/java/chess/         JUnit tests (perft, search, puzzles)
docs/                        Report and notes
pom.xml                      Maven build file
```

## Shared interfaces

Agreed by the whole team. Do not change them without telling the others.

```java
// chess.board
Board board = Board.fromFen(fen);       // or Board.startPosition()
List<Move> moves = board.legalMoves();
board.makeMove(move);
board.undoMove();
board.isCheck(); board.isCheckmate(); board.isStalemate(); board.isGameOver();
board.pieceAt(square);                  // 'P', 'n', ... or '.' if empty
board.toFen();

// chess.engine
SearchResult result = new Search().bestMove(board, 2000);   // time limit in ms
result.bestMove(); result.score(); result.mainLine(); result.depth();
```

- Squares are numbered `0..63`: `0 = a1`, `7 = h1`, `56 = a8`, `63 = h8`.
- Moves convert to and from UCI text: `e2e4`, `e7e8q` (promotion).
- Scores are in centipawns from White's point of view (positive = White is better).

## Requirements

- JDK 21 or newer
- An IDE: IntelliJ IDEA (recommended) or VS Code with the Java extension pack.
  Both include Maven, so it does not need a separate install.

## Run

In IntelliJ: open the project folder (it detects `pom.xml`), then run `chess.Main`.

From the command line (needs Maven installed):

```
mvn compile exec:java     # run the app
mvn test                  # run the tests
```

## Team

| Member | Part |
|---|---|
| Member 1 | Board and move generation |
| Member 2 | Evaluation and search |
| Member 3 | GUI, integration, testing |

## Workflow

- Never push directly to `main`: work on a branch (`board/movegen`, `engine/alphabeta`, `gui/board-view`...) and open a pull request.
- Run the tests before pushing.
