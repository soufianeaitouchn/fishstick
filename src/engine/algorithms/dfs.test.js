import { beforeEach, describe, expect, it, vi } from "vitest";

// The shared evaluatePosition is still a team TODO, so these tests replace it
// with the same material-only evaluator as the Greedy tests
// (pawn 1, knight 3, bishop 3, rook 5, queen 9; mate = ±1000; draw = 0;
// positive = good for perspectiveColor). The tests check DFS's behaviour,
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

import { findDfsMove } from "./dfs";
import { findGreedyMove } from "./greedy";
import { evaluatePosition } from "../evaluation";
import { createGame, START_FEN } from "../chessGame";
import { getBotMove } from "../index";

const isLegal = (fen, move) =>
  createGame(fen)
    .moves({ verbose: true })
    .some((m) => m.from === move.from && m.to === move.to && m.promotion === move.promotion);

beforeEach(() => {
  vi.mocked(evaluatePosition).mockClear();
  vi.mocked(evaluatePosition).mockImplementation(materialEval);
});

describe("findDfsMove: depth limit", () => {
  it("depth 1 scores every legal move once, like Greedy", () => {
    const result = findDfsMove({ fen: START_FEN, depth: 1 });

    expect(isLegal(START_FEN, result.move)).toBe(true);
    expect(result).toMatchObject({
      algorithm: "dfs",
      depthReached: 1,
      positionsEvaluated: 20,
      score: 0,
    });
    expect(result.elapsedMs).toBeGreaterThanOrEqual(0);
    expect(Object.keys(result.move).sort()).toEqual(["from", "to"]);
  });

  it("depth 1 picks the same move as Greedy", () => {
    for (const fen of [
      START_FEN,
      "4k3/8/8/3r4/8/8/8/3QK3 w - - 0 1",
      "6k1/5ppp/8/3p4/8/8/8/R2Q2K1 w - - 0 1",
    ]) {
      const dfs = findDfsMove({ fen, depth: 1 });
      const greedy = findGreedyMove({ fen });
      expect(dfs.move).toEqual(greedy.move);
      expect(dfs.score).toBe(greedy.score);
    }
  });

  it("depth 2 explores every two-move sequence (20 x 20 = 400 leaves)", () => {
    const result = findDfsMove({ fen: START_FEN, depth: 2, timeLimitMs: 0 });
    expect(isLegal(START_FEN, result.move)).toBe(true);
    expect(result.positionsEvaluated).toBe(400);
    expect(result.depthReached).toBe(2);
  });

  it("depth 3 explores 8,902 leaves and never goes deeper", { timeout: 30_000 }, () => {
    let deepestPly = 0;
    vi.mocked(evaluatePosition).mockImplementation((chess, color) => {
      // From the start position (move 1, White to move), the ply count is
      // derived from the move number and side to move. Cheaper than history().
      const ply = (chess.moveNumber() - 1) * 2 + (chess.turn() === "b" ? 1 : 0);
      deepestPly = Math.max(deepestPly, ply);
      return materialEval(chess, color);
    });

    const result = findDfsMove({ fen: START_FEN, depth: 3, timeLimitMs: 0 });
    expect(result.positionsEvaluated).toBe(8902);
    expect(result.depthReached).toBe(3);
    expect(deepestPly).toBe(3);
  });

  it("treats depth below 1 as depth 1", () => {
    const result = findDfsMove({ fen: START_FEN, depth: 0 });
    expect(result.depthReached).toBe(1);
    expect(result.positionsEvaluated).toBe(20);
  });
});

describe("findDfsMove: move choice", () => {
  it("takes a free piece at depth 2", () => {
    const fen = "4k3/8/8/3r4/8/8/8/3QK3 w - - 0 1";
    const result = findDfsMove({ fen, depth: 2 });
    expect(result.move).toEqual({ from: "d1", to: "d5" });
    expect(result.score).toBe(9);
    expect(result.depthReached).toBe(2);
  });

  it("scores from the side to move (black to move)", () => {
    const fen = "3qk3/8/8/3R4/8/8/8/4K3 b - - 0 1";
    const result = findDfsMove({ fen, depth: 2 });
    expect(result.move).toEqual({ from: "d8", to: "d5" });
    expect(result.score).toBe(9);
  });

  it("sees a capture sequence at depth 3 that depth 1 cannot", { timeout: 30_000 }, () => {
    // Depth 1 sees one rook capture. Depth 3 sees lines worth more: taking
    // both rooks, or even a mate that needs Black's cooperation (the search
    // is optimistic, see the limitation test below).
    const fen = "7k/8/8/3r3r/8/8/8/3QK3 w - - 0 1";
    const shallow = findDfsMove({ fen, depth: 1 });
    const deep = findDfsMove({ fen, depth: 3, timeLimitMs: 0 });

    expect(shallow.score).toBe(4); // one rook: 9 - 5
    expect(deep.score).toBeGreaterThan(shallow.score);
    expect(deep.depthReached).toBe(3);
    expect(isLegal(fen, deep.move)).toBe(true);
  });

  it("stops a line when the game ends before the depth limit (mate in 1)", () => {
    // Ra8# ends the game at ply 1; that position is scored as a leaf.
    const fen = "6k1/5ppp/8/3p4/8/8/8/R2Q2K1 w - - 0 1";
    const result = findDfsMove({ fen, depth: 2 });
    expect(result.move).toEqual({ from: "a1", to: "a8" });
    expect(result.score).toBe(1000);
    expect(result.depthReached).toBe(2);
  });

  it("does not model the opponent: grabs a defended pawn (known limitation)", () => {
    // Qxd5 loses the queen to exd5, but some black replies leave White +1,
    // and DFS keeps the best leaf for the bot. Minimax would reject Qxd5.
    const fen = "4k3/8/4p3/3p4/8/8/8/3QK3 w - - 0 1";
    const result = findDfsMove({ fen, depth: 2 });
    expect(result.move).toEqual({ from: "d1", to: "d5" });
    expect(result.score).toBe(8);
  });

  it("includes promotion when the best line starts with a promotion", () => {
    const fen = "8/P7/8/8/8/8/8/k6K w - - 0 1";
    const result = findDfsMove({ fen, depth: 2 });
    expect(result.move).toEqual({ from: "a7", to: "a8", promotion: "q" });
  });

  it("is repeatable for the same position", () => {
    const a = findDfsMove({ fen: START_FEN, depth: 2 });
    const b = findDfsMove({ fen: START_FEN, depth: 2 });
    expect(b.move).toEqual(a.move);
    expect(b.score).toBe(a.score);
  });
});

describe("findDfsMove: terminal positions and safety", () => {
  it("returns move: null when checkmated", () => {
    const fen = "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3";
    const result = findDfsMove({ fen, depth: 2 });
    expect(result.move).toBeNull();
    expect(result.score).toBe(-1000);
    expect(result.depthReached).toBe(0);
    expect(result.positionsEvaluated).toBe(1);
  });

  it("returns move: null when stalemated", () => {
    const fen = "7k/5Q2/6K1/8/8/8/8/8 b - - 0 1";
    const result = findDfsMove({ fen, depth: 2 });
    expect(result.move).toBeNull();
    expect(result.score).toBe(0);
  });

  it("does not modify the live game", () => {
    const live = createGame();
    live.move("e4");
    const before = live.fen();
    findDfsMove({ fen: live.fen(), depth: 2 });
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

    const result = findDfsMove({ fen: START_FEN, depth: 3, timeLimitMs: 1 });
    expect(result.positionsEvaluated).toBe(1);
    expect(result.depthReached).toBe(3);
    expect(isLegal(START_FEN, result.move)).toBe(true);
  });

  it("is reachable through the engine dispatcher", () => {
    const result = getBotMove("dfs", { fen: START_FEN, depth: 2, timeLimitMs: 1000 });
    expect(result.algorithm).toBe("dfs");
    expect(isLegal(START_FEN, result.move)).toBe(true);
  });
});
