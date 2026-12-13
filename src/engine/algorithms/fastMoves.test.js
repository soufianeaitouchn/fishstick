import { describe, expect, it } from "vitest";
import { hasFastMoves, legalMoves, playMove, squareName, toPlainMove, undoMove } from "./fastMoves";
import { createGame } from "../chessGame";

const POSITIONS = [
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", // castling, captures
  "8/P7/8/8/8/8/8/k6K w - - 0 1", // promotion
  "rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3", // en passant
];

const plainOf = (game) =>
  game
    .moves({ verbose: true })
    .map(toPlainMove)
    .map((m) => JSON.stringify(m))
    .sort();

describe("fast moves (chess.js internals)", () => {
  it("are available in the installed chess.js", () => {
    expect(hasFastMoves(createGame())).toBe(true);
  });

  it.each(POSITIONS)("list the same moves as the public API (%s)", (fen) => {
    const game = createGame(fen);
    const fast = legalMoves(game).map(toPlainMove).map((m) => JSON.stringify(m)).sort();
    expect(fast).toEqual(plainOf(game));
  });

  it.each(POSITIONS)("play and undo every move back to the same position (%s)", (fen) => {
    const game = createGame(fen);
    for (const move of legalMoves(game)) {
      playMove(game, move);
      const check = createGame(fen);
      check.move(toPlainMove(move));
      expect(game.fen()).toBe(check.fen());
      undoMove(game);
      expect(game.fen()).toBe(fen);
    }
  });

  it("mark captures and promotions", () => {
    const captures = legalMoves(createGame(POSITIONS[1])).filter((m) => m.captured);
    expect(captures.length).toBeGreaterThan(0);
    expect(legalMoves(createGame(POSITIONS[2])).some((m) => m.promotion === "q")).toBe(true);
  });

  it("fall back to the public API when the internals are missing", () => {
    const real = createGame();
    const publicOnly = {
      moves: (options) => real.moves(options),
      move: (move) => real.move(move),
      undo: () => real.undo(),
    };
    expect(hasFastMoves(publicOnly)).toBe(false);
    const moves = legalMoves(publicOnly);
    expect(moves).toHaveLength(20);
    playMove(publicOnly, moves[0]);
    expect(real.history()).toHaveLength(1);
    undoMove(publicOnly);
    expect(real.history()).toHaveLength(0);
  });

  it("name squares from both move styles", () => {
    expect(squareName("e4")).toBe("e4");
    expect(squareName(0)).toBe("a8");
    expect(squareName(0x77)).toBe("h1");
  });
});
