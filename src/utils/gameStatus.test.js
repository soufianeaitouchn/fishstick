import { describe, expect, it } from "vitest";
import { createGame } from "../engine/chessGame";
import { getGameStatus } from "./gameStatus";

describe("getGameStatus", () => {
  it("reports whose turn it is", () => {
    const game = createGame();
    expect(getGameStatus(game)).toMatchObject({ turn: "w", isGameOver: false, text: "White to move." });
    game.move("e4");
    expect(getGameStatus(game).text).toBe("Black to move.");
  });

  it("reports check", () => {
    const game = createGame("4k3/8/8/8/8/8/8/4K2R w K - 0 1");
    game.move("Rh8+");
    expect(getGameStatus(game)).toMatchObject({ isCheck: true, isGameOver: false, text: "Black to move. Check!" });
  });

  it("reports checkmate and the winner", () => {
    const game = createGame();
    for (const san of ["f3", "e5", "g4", "Qh4#"]) game.move(san);
    expect(getGameStatus(game)).toMatchObject({ result: "checkmate", isGameOver: true, text: "Checkmate. Black wins." });
  });

  it("reports stalemate", () => {
    const game = createGame("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
    expect(getGameStatus(game)).toMatchObject({ result: "stalemate", isGameOver: true });
  });

  it("reports a draw by insufficient material", () => {
    const game = createGame("4k3/8/8/8/8/8/8/3NK3 w - - 0 1");
    expect(getGameStatus(game)).toMatchObject({ result: "draw", text: "Draw by insufficient material." });
  });

  it("rejects illegal moves through chess.js", () => {
    const game = createGame();
    expect(() => game.move({ from: "e2", to: "e5" })).toThrow();
    expect(getGameStatus(game).turn).toBe("w");
  });
});
