import { beforeEach, describe, expect, it, vi } from "vitest";

// The shared evaluatePosition is still a team TODO, so these tests replace it
// with a material-only evaluator that follows the agreed convention
// (pawn 1, knight 3, bishop 3, rook 5, queen 9; mate = ±1000; draw = 0;
// positive = good for perspectiveColor). The tests check Greedy's behaviour,
// not the evaluation itself.
const { materialEval } = vi.hoisted(() => {
  const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const materialEval = (chess, color) => {
    if (chess.isCheckmate()) return chess.turn() === color ? -1000 : 1000;
    if (chess.isDraw() || chess.isStalemate()) return 0;
    let score = 0;
    for (const row of chess.board()) {
      for (const piece of row) {
        if (piece) score += (piece.color === color ? 1 : -1) * VALUES[piece.type];
      }
    }
    return score;
  };
  return { materialEval };
});

vi.mock("../evaluation", () => ({
  evaluatePosition: vi.fn(materialEval),
  PIECE_VALUES: { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 },
  MATE_SCORE: 1000,
}));

import { findGreedyMove } from "./greedy";
import { evaluatePosition } from "../evaluation";
import { createGame, START_FEN } from "../chessGame";
import { getBotMove } from "../index";

const isLegal = (fen, move) =>
  createGame(fen)
    .moves({ verbose: true })
    .some((m) => m.from === move.from && m.to === move.to && m.promotion === move.promotion);

beforeEach(() => {
  vi.mocked(evaluatePosition).mockImplementation(materialEval);
});

describe("findGreedyMove", () => {
  it("returns a legal move in the shared format from the start position", () => {
    const result = findGreedyMove({ fen: START_FEN });

    expect(isLegal(START_FEN, result.move)).toBe(true);
    expect(result).toMatchObject({
      algorithm: "greedy",
      depthReached: 1,
      positionsEvaluated: 20,
      score: 0,
    });
    expect(result.elapsedMs).toBeGreaterThanOrEqual(0);
    expect(Object.keys(result.move).sort()).toEqual(["from", "to"]);
  });

  it("is repeatable for the same position", () => {
    const a = findGreedyMove({ fen: START_FEN });
    const b = findGreedyMove({ fen: START_FEN });
    expect(b.move).toEqual(a.move);
    expect(b.score).toBe(a.score);
  });

  it("takes a free piece (white to move)", () => {
    const fen = "4k3/8/8/3r4/8/8/8/3QK3 w - - 0 1";
    const result = findGreedyMove({ fen });
    expect(result.move).toEqual({ from: "d1", to: "d5" });
    expect(result.score).toBe(9);
  });

  it("scores from the side to move (black to move)", () => {
    const fen = "3qk3/8/8/3R4/8/8/8/4K3 b - - 0 1";
    const result = findGreedyMove({ fen });
    expect(result.move).toEqual({ from: "d8", to: "d5" });
    expect(result.score).toBe(9);
  });

  it("prefers checkmate over winning material", () => {
    // Ra8# is back-rank mate; Qxd5 only wins a pawn.
    const fen = "6k1/5ppp/8/3p4/8/8/8/R2Q2K1 w - - 0 1";
    const result = findGreedyMove({ fen });
    expect(result.move).toEqual({ from: "a1", to: "a8" });
    expect(result.score).toBe(1000);
  });

  it("includes promotion when the best move promotes", () => {
    const fen = "8/P7/8/8/8/8/8/k6K w - - 0 1";
    const result = findGreedyMove({ fen });
    expect(result.move).toEqual({ from: "a7", to: "a8", promotion: "q" });
  });

  it("returns move: null when checkmated", () => {
    const fen = "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3";
    const result = findGreedyMove({ fen });
    expect(result.move).toBeNull();
    expect(result.score).toBe(-1000);
    expect(result.depthReached).toBe(0);
  });

  it("returns move: null when stalemated", () => {
    const fen = "7k/5Q2/6K1/8/8/8/8/8 b - - 0 1";
    const result = findGreedyMove({ fen });
    expect(result.move).toBeNull();
    expect(result.score).toBe(0);
  });

  it("does not modify the live game", () => {
    const live = createGame();
    live.move("e4");
    const before = live.fen();
    findGreedyMove({ fen: live.fen() });
    expect(live.fen()).toBe(before);
  });

  it("stops at the time limit but still returns a legal move", () => {
    vi.mocked(evaluatePosition).mockImplementation((chess, color) => {
      const until = performance.now() + 5;
      while (performance.now() < until) {
        // simulate a slow evaluation
      }
      return materialEval(chess, color);
    });

    const result = findGreedyMove({ fen: START_FEN, timeLimitMs: 1 });
    expect(result.positionsEvaluated).toBe(1);
    expect(isLegal(START_FEN, result.move)).toBe(true);
  });

  it("is reachable through the engine dispatcher", () => {
    const result = getBotMove("greedy", { fen: START_FEN, depth: 1, timeLimitMs: 1000 });
    expect(result.algorithm).toBe("greedy");
    expect(isLegal(START_FEN, result.move)).toBe(true);
  });
});
