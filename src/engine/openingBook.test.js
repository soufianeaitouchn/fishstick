import { describe, expect, it } from "vitest";
import { OPENING_LINES, getBookMove, getBookMoves } from "./openingBook";
import { createGame, START_FEN } from "./chessGame";
import { getBotMove } from "./index";

const fenAfter = (sans) => {
  const game = createGame();
  for (const san of sans) game.move(san);
  return game.fen();
};

describe("opening book", () => {
  it("contains only legal lines (the book builds without throwing)", () => {
    for (const line of OPENING_LINES) {
      const game = createGame();
      for (const san of line.split(" ")) {
        expect(() => game.move(san), line).not.toThrow();
      }
    }
  });

  it("offers several different first moves", () => {
    const firstMoves = getBookMoves(START_FEN);
    expect(firstMoves).toEqual(expect.arrayContaining(["e4", "d4", "c4", "Nf3"]));
  });

  it("offers several replies to 1. e4", () => {
    expect(getBookMoves(fenAfter(["e4"]))).toEqual(
      expect.arrayContaining(["e5", "c5", "e6", "c6", "d5", "d6"])
    );
  });

  it("finds positions reached by a different move order (transpositions)", () => {
    // 1. Nf3 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. d4 is the King's Indian, also reached via 1. d4.
    const viaReti = fenAfter(["Nf3", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "d4"]);
    expect(getBookMoves(viaReti)).toContain("O-O");
  });

  it("returns null out of book", () => {
    expect(getBookMove(fenAfter(["a3", "h6"]))).toBeNull();
  });

  it("uses the random source to pick among book moves", () => {
    const moves = getBookMoves(START_FEN);
    const first = getBookMove(START_FEN, () => 0);
    const last = getBookMove(START_FEN, () => 0.999999);
    expect(first.san).toBe(moves[0]);
    expect(last.san).toBe(moves[moves.length - 1]);
    expect(first.san).not.toBe(last.san);
  });

  it("returns a legal move in the shared shape", () => {
    const move = getBookMove(START_FEN, () => 0.5);
    const legal = createGame()
      .moves({ verbose: true })
      .some((m) => m.from === move.from && m.to === move.to);
    expect(legal).toBe(true);
  });
});

describe("getBotMove with the opening book", () => {
  it("plays a book move without searching when enabled", () => {
    const result = getBotMove("minimax", {
      fen: START_FEN,
      depth: 3,
      useOpeningBook: true,
      random: () => 0,
    });
    expect(result).toMatchObject({ fromBook: true, positionsEvaluated: 0, algorithm: "minimax" });
    expect(getBookMoves(START_FEN)).toContain(createGame().move(result.move).san);
  });

  it("gives different openings for different random draws", () => {
    const seen = new Set();
    for (const r of [0, 0.3, 0.6, 0.99]) {
      const result = getBotMove("minimax", { fen: START_FEN, useOpeningBook: true, random: () => r });
      seen.add(`${result.move.from}${result.move.to}`);
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it("searches normally once out of book", () => {
    const fen = fenAfter(["a3", "h6"]);
    const result = getBotMove("minimax", { fen, depth: 2, useOpeningBook: true });
    expect(result.fromBook).toBeUndefined();
    expect(result.positionsEvaluated).toBeGreaterThan(0);
  });

  it("is off by default, so results stay repeatable", () => {
    const result = getBotMove("minimax", { fen: START_FEN, depth: 2 });
    expect(result.fromBook).toBeUndefined();
  });

  it("works for every algorithm", () => {
    for (const algorithm of ["greedy", "dfs", "minimax"]) {
      const result = getBotMove(algorithm, { fen: START_FEN, useOpeningBook: true, random: () => 0 });
      expect(result.fromBook).toBe(true);
      expect(result.algorithm).toBe(algorithm);
    }
  });
});
