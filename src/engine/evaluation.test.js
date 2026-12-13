import { describe, expect, it } from "vitest";
import { evaluatePosition, materialBalance, positionalBonus, MATE_SCORE } from "./evaluation";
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
    expect(materialBalance(game, "w")).toBe(9);
    expect(materialBalance(game, "b")).toBe(-9);
    // The full score adds a small positional bonus (well under one pawn here).
    expect(evaluatePosition(game, "w")).toBeCloseTo(9, 0);
    expect(evaluatePosition(game, "b")).toBe(-evaluatePosition(game, "w"));
  });

  it("uses the agreed piece values", () => {
    // White: K, R, B, N, P. Black: K only. 5 + 3 + 3 + 1 = 12.
    const game = createGame("4k3/8/8/8/8/8/P7/RBN1K3 w - - 0 1");
    expect(materialBalance(game, "w")).toBe(12);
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

describe("positional bonus (piece-square tables)", () => {
  const bonusAfter = (san) => {
    const game = createGame();
    game.move(san);
    return positionalBonus(game, "w");
  };

  it("is 0 in the start position (both sides mirror each other)", () => {
    expect(positionalBonus(createGame(), "w")).toBe(0);
  });

  it("prefers central pawn moves to edge pawn moves", () => {
    expect(bonusAfter("e4")).toBeGreaterThan(bonusAfter("a3"));
    expect(bonusAfter("d4")).toBeGreaterThan(bonusAfter("h4"));
  });

  it("prefers knights in the centre to knights on the rim", () => {
    expect(bonusAfter("Nf3")).toBeGreaterThan(bonusAfter("Nh3"));
    expect(bonusAfter("Nc3")).toBeGreaterThan(bonusAfter("Na3"));
  });

  it("rewards a castled king in the middlegame", () => {
    const castled = createGame("r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4");
    const uncastled = createGame("r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4");
    expect(positionalBonus(castled, "w")).toBeGreaterThan(positionalBonus(uncastled, "w"));
  });

  it("brings the king to the centre in the endgame", () => {
    const centre = createGame("8/8/8/4k3/8/3K4/8/8 w - - 0 1");
    const corner = createGame("8/8/8/4k3/8/8/8/K7 w - - 0 1");
    expect(positionalBonus(centre, "w")).toBeGreaterThan(positionalBonus(corner, "w"));
  });

  it("rewards pawns close to promotion", () => {
    const advanced = createGame("4k3/P7/8/8/8/8/8/4K3 w - - 0 1");
    const home = createGame("4k3/8/8/8/8/8/P7/4K3 w - - 0 1");
    expect(positionalBonus(advanced, "w")).toBeGreaterThan(positionalBonus(home, "w"));
  });

  it("is symmetric: the same bonus with colours swapped", () => {
    // White has developed a knight, Black has not: not symmetric.
    const game = createGame("rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2");
    expect(positionalBonus(game, "w")).toBeGreaterThan(0);
    expect(positionalBonus(game, "b")).toBeCloseTo(-positionalBonus(game, "w"), 10);
  });
});

describe("bots with the real evaluation", () => {
  // White can take a free queen on d5.
  const fen = "rnb1kbnr/pppp1ppp/8/3q4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1";

  it("greedy takes the free queen", () => {
    const result = getBotMove("greedy", { fen, timeLimitMs: 0 });
    expect(result.move).toEqual({ from: "e4", to: "d5" });
    expect(result.score).toBeCloseTo(10, 0); // queen + the extra pawn White already had, plus positional bonus
  });

  it("minimax takes the free queen", () => {
    const result = getBotMove("minimax", { fen, depth: 2, timeLimitMs: 0 });
    expect(result.move).toEqual({ from: "e4", to: "d5" });
  });

  it("both bots find a mate in one", () => {
    // Back-rank mate: Ra8#.
    const mateFen = "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1";
    for (const algorithm of ["greedy", "minimax"]) {
      const result = getBotMove(algorithm, { fen: mateFen, depth: 2, timeLimitMs: 0 });
      expect(result.move).toEqual({ from: "a1", to: "a8" });
      // Minimax scores mates by distance: mate in 1 ply = MATE_SCORE - 1.
      expect(result.score).toBeGreaterThanOrEqual(MATE_SCORE - 1);
    }
  });
});
