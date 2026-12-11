import { describe, expect, it } from "vitest";
import { evaluatePosition, MATE_SCORE } from "./evaluation";
import { createGame } from "./chessGame";
import { getBotMove } from "./index";

describe("evaluatePosition", () => {
  it("scores the start position as 0 for both sides", () => {
    const game = createGame();
    expect(evaluatePosition(game, "w")).toBe(0);
    expect(evaluatePosition(game, "b")).toBe(0);
  });

  it("counts material from the given side's perspective", () => {
    // White is up a queen (Black's queen removed).
    const game = createGame("rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
    expect(evaluatePosition(game, "w")).toBe(9);
    expect(evaluatePosition(game, "b")).toBe(-9);
  });

  it("uses the agreed piece values", () => {
    // White: K, R, B, N, P. Black: K only. 5 + 3 + 3 + 1 = 12.
    const game = createGame("4k3/8/8/8/8/8/P7/RBN1K3 w - - 0 1");
    expect(evaluatePosition(game, "w")).toBe(12);
  });

  it("scores checkmate as +MATE_SCORE for the winner and -MATE_SCORE for the loser", () => {
    // Fool's mate: White is mated.
    const game = createGame();
    for (const san of ["f3", "e5", "g4", "Qh4#"]) game.move(san);
    expect(game.isCheckmate()).toBe(true);
    expect(evaluatePosition(game, "b")).toBe(MATE_SCORE);
    expect(evaluatePosition(game, "w")).toBe(-MATE_SCORE);
  });

  it("scores stalemate as 0 even with a material imbalance", () => {
    // Black to move, stalemated; White has an extra queen.
    const game = createGame("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
    expect(game.isStalemate()).toBe(true);
    expect(evaluatePosition(game, "w")).toBe(0);
  });

  it("scores insufficient material as 0", () => {
    const game = createGame("4k3/8/8/8/8/8/8/3NK3 w - - 0 1");
    expect(game.isInsufficientMaterial()).toBe(true);
    expect(evaluatePosition(game, "w")).toBe(0);
  });

  it("does not modify the position", () => {
    const game = createGame();
    const before = game.fen();
    evaluatePosition(game, "w");
    expect(game.fen()).toBe(before);
  });
});

describe("bots with the real evaluation", () => {
  // White can take a free queen on d5.
  const fen = "rnb1kbnr/pppp1ppp/8/3q4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1";

  it("greedy takes the free queen", () => {
    const result = getBotMove("greedy", { fen, timeLimitMs: 0 });
    expect(result.move).toEqual({ from: "e4", to: "d5" });
    expect(result.score).toBe(10); // queen + the extra pawn White already had
  });

  it("dfs takes the free queen at depth 1", () => {
    const result = getBotMove("dfs", { fen, depth: 1, timeLimitMs: 0 });
    expect(result.move).toEqual({ from: "e4", to: "d5" });
  });

  it("both bots find a mate in one", () => {
    // Back-rank mate: Ra8#.
    const mateFen = "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1";
    for (const algorithm of ["greedy", "dfs"]) {
      const result = getBotMove(algorithm, { fen: mateFen, depth: 2, timeLimitMs: 0 });
      expect(result.move).toEqual({ from: "a1", to: "a8" });
      expect(result.score).toBe(MATE_SCORE);
    }
  });
});
