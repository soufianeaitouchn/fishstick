// The trace records what a bot considered, so the UI can replay it.
// It must never change what the bot plays.
import { describe, expect, it } from "vitest";
import { ALGORITHMS, getBotMove } from "./index";
import { createGame, START_FEN } from "./chessGame";

const POSITIONS = {
  start: START_FEN,
  italian: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3",
  middlegame: "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1",
  endgame: "8/P7/8/8/8/8/8/k6K w - - 0 1",
};

const withoutTime = ({ elapsedMs, trace, ...rest }) => rest;

describe.each(ALGORITHMS)("%s trace", (algorithm) => {
  it.each(Object.entries(POSITIONS))("does not change the result (%s)", (_name, fen) => {
    const options = { fen, depth: 2, timeLimitMs: 0 };
    const plain = getBotMove(algorithm, options);
    const traced = getBotMove(algorithm, { ...options, trace: true });

    expect(plain.trace).toBeUndefined();
    expect(withoutTime(traced)).toEqual(withoutTime(plain));
  });

  it.each(Object.entries(POSITIONS))("lists every legal move once, with a playable line (%s)", (_name, fen) => {
    const { trace } = getBotMove(algorithm, { fen, depth: 2, timeLimitMs: 0, trace: true });

    expect(trace.candidates.map((c) => c.san).sort()).toEqual(createGame(fen).moves().sort());
    for (const candidate of trace.candidates) {
      expect(candidate.line[0]).toBe(candidate.san);
      const game = createGame(fen);
      for (const san of candidate.line) game.move(san); // throws on an illegal move
    }
  });

  // MCTS picks the most simulated move, not the best average, so it has its own test below.
  it.skipIf(algorithm === "mcts")("gives the chosen move the result's score, and no other move a better one", () => {
    const result = getBotMove(algorithm, { fen: POSITIONS.middlegame, depth: 2, timeLimitMs: 0, trace: true });
    const { from, to } = result.move;
    const chosen = result.trace.candidates.find((c) => c.from === from && c.to === to);

    expect(chosen).toMatchObject({ score: result.score, exact: true });
    expect(Math.max(...result.trace.candidates.map((c) => c.score))).toBe(result.score);
  });
});

describe("mcts trace", () => {
  it("gives the chosen move the result's score and the most simulations", () => {
    const result = getBotMove("mcts", { fen: POSITIONS.middlegame, timeLimitMs: 0, trace: true });
    const { from, to } = result.move;
    const chosen = result.trace.candidates.find((c) => c.from === from && c.to === to);

    expect(chosen.score).toBe(result.score);
    expect(chosen.visits).toBe(Math.max(...result.trace.candidates.map((c) => c.visits)));
    expect(result.trace.candidates.reduce((sum, c) => sum + c.visits, 0)).toBe(result.simulations);
  });
});

describe("what the traces show", () => {
  it("Greedy stops at its own move; Minimax sees the reply that refutes it", () => {
    // Qxd5 wins a pawn, but exd5 takes the queen.
    const fen = "4k3/8/4p3/3p4/8/8/8/3QK3 w - - 0 1";
    const find = (algorithm) =>
      getBotMove(algorithm, { fen, depth: 2, timeLimitMs: 0, trace: true }).trace.candidates.find(
        (c) => c.san === "Qxd5"
      );

    expect(find("greedy").line).toEqual(["Qxd5"]);
    expect(find("minimax").line.slice(0, 2)).toEqual(["Qxd5", "exd5"]);
    expect(find("minimax").score).toBeLessThan(find("greedy").score);
  });
});
