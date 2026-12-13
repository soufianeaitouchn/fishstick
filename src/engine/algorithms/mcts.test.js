import { describe, expect, it } from "vitest";
import {
  findMctsMove,
  scoreToWinChance,
  winChanceToScore,
  seededRandom,
  UNTIMED_SIMULATIONS,
} from "./mcts";
import { createGame, START_FEN } from "../chessGame";
import { MATE_SCORE } from "../evaluation";

const sanOf = (fen, move) => createGame(fen).move(move).san;

describe("win chance conversion", () => {
  it("maps an equal position to 50% and grows with the advantage", () => {
    expect(scoreToWinChance(0)).toBe(0.5);
    expect(scoreToWinChance(1)).toBeCloseTo(0.64, 2);
    expect(scoreToWinChance(9)).toBeGreaterThan(0.99);
    expect(scoreToWinChance(-3)).toBeCloseTo(1 - scoreToWinChance(3), 10);
  });

  it("treats mate as a sure win or loss", () => {
    expect(scoreToWinChance(MATE_SCORE)).toBe(1);
    expect(scoreToWinChance(-MATE_SCORE)).toBe(0);
  });

  it("converts back to pawns", () => {
    for (const score of [-5, -1, 0, 0.5, 2]) {
      expect(winChanceToScore(scoreToWinChance(score))).toBeCloseTo(score, 1);
    }
  });
});

describe("seeded random numbers", () => {
  it("repeat for the same seed and stay between 0 and 1", () => {
    const a = seededRandom(7);
    const b = seededRandom(7);
    const values = Array.from({ length: 100 }, () => a());
    expect(values).toEqual(Array.from({ length: 100 }, () => b()));
    expect(values.every((v) => v >= 0 && v < 1)).toBe(true);
  });
});

describe("findMctsMove", () => {
  it("returns a legal move in the shared result shape", () => {
    const result = findMctsMove({ fen: START_FEN, timeLimitMs: 0 });
    expect(createGame().moves({ verbose: true }).some((m) => m.from === result.move.from && m.to === result.move.to)).toBe(true);
    expect(result).toMatchObject({ algorithm: "mcts", simulations: UNTIMED_SIMULATIONS });
    expect(result.positionsEvaluated).toBe(result.simulations);
    expect(result.nodes).toBeGreaterThan(20);
    expect(result.depthReached).toBeGreaterThanOrEqual(1);
    expect(result.winChance).toBeGreaterThan(0);
    expect(result.winChance).toBeLessThan(1);
  });

  it("is repeatable: same position, same seed, same move", () => {
    const fen = "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3";
    const a = findMctsMove({ fen, timeLimitMs: 0 });
    const b = findMctsMove({ fen, timeLimitMs: 0 });
    expect(a.move).toEqual(b.move);
    expect(a.score).toBe(b.score);
  });

  it("can be given another random source", () => {
    const result = findMctsMove({ fen: START_FEN, timeLimitMs: 0, simulations: 60, random: seededRandom(99) });
    expect(result.simulations).toBe(60);
  });

  it("plays mate in one and reports it as mate", () => {
    const fen = "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1";
    const result = findMctsMove({ fen, timeLimitMs: 0 });
    expect(sanOf(fen, result.move)).toBe("Ra8#");
    expect(result.score).toBeGreaterThanOrEqual(MATE_SCORE - 100);
  });

  it("takes a free queen", () => {
    const fen = "4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1";
    expect(sanOf(fen, findMctsMove({ fen, timeLimitMs: 0 }).move)).toBe("Rxd5");
  });

  it("does not grab a defended pawn with its queen", () => {
    // Qxd5 wins a pawn, but exd5 takes the queen.
    const fen = "4k3/8/4p3/3p4/8/8/8/3QK3 w - - 0 1";
    expect(sanOf(fen, findMctsMove({ fen, timeLimitMs: 0 }).move)).not.toBe("Qxd5");
  });

  it("promotes a pawn that cannot be stopped", () => {
    const fen = "8/P7/8/8/8/8/8/k6K w - - 0 1";
    const result = findMctsMove({ fen, timeLimitMs: 0 });
    expect(result.move).toMatchObject({ from: "a7", to: "a8", promotion: "q" });
  });

  it("tries every root move at least once, even with a tiny time limit", () => {
    const result = findMctsMove({ fen: START_FEN, timeLimitMs: 1, trace: true });
    expect(result.trace.candidates).toHaveLength(20);
    expect(result.trace.candidates.every((c) => c.visits >= 1)).toBe(true);
  });

  it("stops at the time limit", () => {
    const result = findMctsMove({ fen: START_FEN, timeLimitMs: 150 });
    expect(result.elapsedMs).toBeLessThan(400);
    expect(result.simulations).toBeGreaterThanOrEqual(20);
  });

  it("returns no move when the game is over", () => {
    const mated = "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3";
    const result = findMctsMove({ fen: mated, timeLimitMs: 0 });
    expect(result.move).toBeNull();
    expect(result.score).toBe(-MATE_SCORE);
  });

  it("does not touch a game it is given as FEN", () => {
    const game = createGame();
    const before = game.fen();
    findMctsMove({ fen: before, timeLimitMs: 0, simulations: 50 });
    expect(game.fen()).toBe(before);
  });
});

describe("findMctsMove: stopping early", () => {
  it("plays a forced move at once", () => {
    // The black king on a8 can only go to b8.
    const fen = "k7/8/1K6/8/8/8/8/1R6 b - - 0 1";
    const result = findMctsMove({ fen, timeLimitMs: 3000 });
    expect(result.stoppedEarly).toBe(true);
    expect(result.elapsedMs).toBeLessThan(500);
  });

  it("stops at once on a mate in one", () => {
    const result = findMctsMove({ fen: "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1", timeLimitMs: 3000 });
    expect(result.stoppedEarly).toBe(true);
    expect(result.simulations).toBeLessThan(50);
  });

  it("stops when the runner-up can no longer catch up, without changing the move", () => {
    const fen = "4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1"; // Rxd5 wins the queen
    const full = findMctsMove({ fen, timeLimitMs: 0, simulations: 3000 });
    expect(full.stoppedEarly).toBe(true);
    expect(full.simulations).toBeLessThan(3000);
    expect(sanOf(fen, full.move)).toBe("Rxd5");
  });
});

describe("findMctsMove: repetitions", () => {
  it("avoids going back to an earlier position when it is winning", () => {
    // White is a queen up. First see which move it plays here without any history...
    const fen = "4k3/8/8/8/8/8/8/3QK3 w - - 0 1";
    const first = findMctsMove({ fen, timeLimitMs: 0 });
    const game = createGame(fen);
    game.move(first.move);
    // ...so pretend the game already passed through that position.
    const result = findMctsMove({ fen, timeLimitMs: 0, previousPositions: [game.fen()] });
    expect(result.move).not.toEqual(first.move);
  });
});
