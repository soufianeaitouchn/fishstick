import { describe, expect, it } from "vitest";
import { findMinimaxMove } from "./minimax";
import { findGreedyMove } from "./greedy";
import { createGame, START_FEN } from "../chessGame";
import { MATE_SCORE } from "../evaluation";
import { getBotMove } from "../index";

// Uses the real shared evaluatePosition (material + piece-square tables,
// mate = ±1000, draw = 0), so scores are close to, not exactly, the material count.

const isLegal = (fen, move) =>
  createGame(fen)
    .moves({ verbose: true })
    .some((m) => m.from === move.from && m.to === move.to && m.promotion === move.promotion);

describe("findMinimaxMove: basics", () => {
  it("returns a legal move in the shared format from the start position", () => {
    const result = findMinimaxMove({ fen: START_FEN, depth: 2 });
    expect(isLegal(START_FEN, result.move)).toBe(true);
    expect(result).toMatchObject({ algorithm: "minimax", depthReached: 2 });
    expect(Math.abs(result.score)).toBeLessThan(1); // the start position is balanced
    expect(result.positionsEvaluated).toBeGreaterThan(0);
    expect(result.elapsedMs).toBeGreaterThanOrEqual(0);
    expect(Object.keys(result.move).sort()).toEqual(["from", "to"]);
  });

  it("is repeatable for the same position", () => {
    const a = findMinimaxMove({ fen: START_FEN, depth: 2 });
    const b = findMinimaxMove({ fen: START_FEN, depth: 2 });
    expect(b.move).toEqual(a.move);
    expect(b.score).toBe(a.score);
  });

  it("alpha-beta scores fewer positions than the 400 a full depth-2 search needs", () => {
    // From the start there are no captures, so a full depth-2 search scores 20 x 20 = 400 leaves.
    const result = findMinimaxMove({ fen: START_FEN, depth: 2, timeLimitMs: 0 });
    expect(result.positionsEvaluated).toBeLessThan(400);
  });

  it("treats depth below 1 as depth 1", () => {
    const result = findMinimaxMove({ fen: START_FEN, depth: 0 });
    expect(result.depthReached).toBe(1);
  });

  it("is reachable through the engine dispatcher", () => {
    const result = getBotMove("minimax", { fen: START_FEN, depth: 2, timeLimitMs: 1000 });
    expect(result.algorithm).toBe("minimax");
    expect(isLegal(START_FEN, result.move)).toBe(true);
  });
});

describe("findMinimaxMove: models the opponent", () => {
  it("does not grab a defended pawn (Greedy does)", () => {
    // Qxd5 loses the queen to exd5. Greedy only sees the pawn it wins and plays it;
    // Minimax assumes Black recaptures and rejects it.
    const fen = "4k3/8/4p3/3p4/8/8/8/3QK3 w - - 0 1";
    expect(findGreedyMove({ fen }).move).toEqual({ from: "d1", to: "d5" });

    const result = findMinimaxMove({ fen, depth: 2 });
    expect(result.move).not.toEqual({ from: "d1", to: "d5" });
    expect(result.score).toBeCloseTo(7, 0); // material stays 9 - 2
  });

  it("sees the recapture even at depth 1, thanks to quiescence search", () => {
    const fen = "4k3/8/4p3/3p4/8/8/8/3QK3 w - - 0 1";
    const result = findMinimaxMove({ fen, depth: 1 });
    expect(result.move).not.toEqual({ from: "d1", to: "d5" });
  });

  it("takes a free piece", () => {
    const fen = "4k3/8/8/3r4/8/8/8/3QK3 w - - 0 1";
    const result = findMinimaxMove({ fen, depth: 2 });
    expect(result.move).toEqual({ from: "d1", to: "d5" });
    expect(result.score).toBeCloseTo(9, 0);
  });

  it("scores from the side to move (black to move)", () => {
    const fen = "3qk3/8/8/3R4/8/8/8/4K3 b - - 0 1";
    const result = findMinimaxMove({ fen, depth: 2 });
    expect(result.move).toEqual({ from: "d8", to: "d5" });
    expect(result.score).toBeCloseTo(9, 0);
  });

  it("finds mate in 1", () => {
    const fen = "6k1/5ppp/8/3p4/8/8/8/R2Q2K1 w - - 0 1";
    const result = findMinimaxMove({ fen, depth: 2 });
    expect(result.move).toEqual({ from: "a1", to: "a8" });
    expect(result.score).toBe(MATE_SCORE - 1);
  });

  it("finds a forced mate in 2 against any defence", () => {
    // Two rooks: cut off the 7th rank, then mate on the 8th.
    const fen = "7k/8/8/8/8/8/R7/1R4K1 w - - 0 1";
    const result = findMinimaxMove({ fen, depth: 3, timeLimitMs: 0 });
    expect(result.score).toBe(MATE_SCORE - 3);

    // Play it out: whatever Black answers, White mates next move.
    const game = createGame(fen);
    game.move(result.move);
    for (const reply of game.moves()) {
      game.move(reply);
      const finish = findMinimaxMove({ fen: game.fen(), depth: 1 });
      game.move(finish.move);
      expect(game.isCheckmate()).toBe(true);
      game.undo();
      game.undo();
    }
  });

  it("defends against a mate threat instead of grabbing material", () => {
    // Black threatens Qxg2#: the queen on g5 is backed up by the bishop on b7.
    // Whatever White plays must stop that mate.
    const fen = "r5k1/pb3ppp/8/6q1/8/8/5PPP/Q4RK1 w - - 0 1";
    const result = findMinimaxMove({ fen, depth: 2, timeLimitMs: 0 });
    const game = createGame(fen);
    game.move(result.move);
    // After White's move, Black must not have a mate in 1.
    const blackMates = game.moves().some((san) => san.includes("#"));
    expect(blackMates).toBe(false);
  });

  it("sees a back-rank mate threat at every depth, even depth 1", () => {
    // Found in a real game: Black's Rd8 threatens Rd1#, and at depth 1 the bot
    // played Ra7-b7 because quiescence only followed captures. It now also
    // tries checks on its first ply.
    for (const fen of [
      "3r2k1/R4pp1/8/2p3p1/8/8/PPP2PPP/6K1 w - - 0 1",
      "3r2k1/Rp3pp1/8/2p3p1/8/8/PPP2PPP/6K1 w - - 0 1", // same, with a pawn to grab on b7
    ]) {
      for (const depth of [1, 2, 3]) {
        const result = findMinimaxMove({ fen, depth, timeLimitMs: 0 });
        const game = createGame(fen);
        game.move(result.move);
        const blackMates = game.moves().some((san) => san.includes("#"));
        expect(blackMates, `depth ${depth}, ${fen}`).toBe(false);
      }
    }
  });

  it("opens with a central pawn or a developing knight", () => {
    const result = findMinimaxMove({ fen: START_FEN, depth: 3, timeLimitMs: 0 });
    const san = createGame().move(result.move).san;
    expect(["e4", "d4", "Nf3", "Nc3", "c4", "e3", "d3"]).toContain(san);
  });

  it("includes promotion when the best move promotes", () => {
    const fen = "8/P7/8/8/8/8/8/k6K w - - 0 1";
    const result = findMinimaxMove({ fen, depth: 2 });
    expect(result.move).toEqual({ from: "a7", to: "a8", promotion: "q" });
  });
});

describe("findMinimaxMove: terminal positions and safety", () => {
  it("returns move: null when checkmated", () => {
    const fen = "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3";
    const result = findMinimaxMove({ fen, depth: 2 });
    expect(result.move).toBeNull();
    expect(result.score).toBe(-MATE_SCORE);
    expect(result.depthReached).toBe(0);
  });

  it("returns move: null when stalemated", () => {
    const fen = "7k/5Q2/6K1/8/8/8/8/8 b - - 0 1";
    const result = findMinimaxMove({ fen, depth: 2 });
    expect(result.move).toBeNull();
    expect(result.score).toBe(0);
  });

  it("does not modify the live game", () => {
    const live = createGame();
    live.move("e4");
    const before = live.fen();
    findMinimaxMove({ fen: live.fen(), depth: 2 });
    expect(live.fen()).toBe(before);
  });

  it("stops at the time limit with the last finished depth and a legal move", () => {
    const fen = "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1";
    const result = findMinimaxMove({ fen, depth: 6, timeLimitMs: 1 });
    expect(result.depthReached).toBeGreaterThanOrEqual(1);
    expect(result.depthReached).toBeLessThan(6);
    expect(isLegal(fen, result.move)).toBe(true);
  });
});
