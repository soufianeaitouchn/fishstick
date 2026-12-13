import { describe, expect, it } from "vitest";
import { getBotMove, ALGORITHMS } from "./index";
import { createGame, START_FEN, toMoveObject } from "./chessGame";

describe("engine setup", () => {
  it("lists all algorithms", () => {
    expect(ALGORITHMS).toEqual(["greedy", "minimax", "mcts"]);
  });

  it("rejects an unknown algorithm", () => {
    expect(() => getBotMove("random", { fen: START_FEN })).toThrow("Unknown algorithm");
  });

  it("creates independent games", () => {
    const a = createGame();
    const b = createGame();
    a.move("e4");
    expect(b.fen()).toBe(START_FEN);
  });

  it("converts moves to the shared shape", () => {
    const move = createGame().move("e4");
    expect(toMoveObject(move)).toEqual({ from: "e2", to: "e4" });
  });
});
