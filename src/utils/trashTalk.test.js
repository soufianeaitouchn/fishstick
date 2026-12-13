import { describe, expect, it } from "vitest";
import { LINES, pickEvent, pickLine } from "./trashTalk";

const playing = { isGameOver: false, result: null, turn: "w" };
const botMove = (san) => ({ color: "b", san });
const ctx = (overrides) => ({
  status: playing,
  botColor: "b",
  lastMove: botMove("Nf6"),
  botResult: { score: 0 },
  previousBotResult: { score: 0 },
  ...overrides,
});

describe("pickEvent", () => {
  it("greets at the start of the game", () => {
    expect(pickEvent(ctx({ lastMove: null, botResult: null, previousBotResult: null }))).toBe("greeting");
  });

  it("stays quiet while the bot is thinking (the human just moved)", () => {
    expect(pickEvent(ctx({ lastMove: { color: "w", san: "e4" } }))).toBeNull();
  });

  it("brags about book moves", () => {
    expect(pickEvent(ctx({ botResult: { score: 0.3, fromBook: true } }))).toBe("book");
  });

  it("calls out a blunder when its score jumps", () => {
    expect(pickEvent(ctx({ botResult: { score: 3.2 }, previousBotResult: { score: 0.4 } }))).toBe("blunder");
  });

  it("does not count the first move after the book as a blunder", () => {
    const event = pickEvent(ctx({ botResult: { score: 3.2 }, previousBotResult: { score: 0, fromBook: true } }));
    expect(event).not.toBe("blunder");
  });

  it("comments on checks and captures", () => {
    expect(pickEvent(ctx({ lastMove: botMove("Qxf2+") }))).toBe("check");
    expect(pickEvent(ctx({ lastMove: botMove("Nxe4") }))).toBe("capture");
  });

  it("is smug when winning and makes excuses when losing", () => {
    expect(pickEvent(ctx({ botResult: { score: 5 }, previousBotResult: { score: 4.5 } }))).toBe("winning");
    expect(pickEvent(ctx({ botResult: { score: -4 }, previousBotResult: { score: -3.8 } }))).toBe("losing");
  });

  it("says something neutral otherwise", () => {
    expect(pickEvent(ctx({}))).toBe("quiet");
  });

  it("celebrates checkmating the human", () => {
    // Bot plays Black; White (the human) is to move and mated.
    const status = { isGameOver: true, result: "checkmate", turn: "w" };
    expect(pickEvent(ctx({ status, lastMove: botMove("Qh4#") }))).toBe("botWins");
  });

  it("is a sore loser when it gets checkmated", () => {
    const status = { isGameOver: true, result: "checkmate", turn: "b" };
    expect(pickEvent(ctx({ status, lastMove: { color: "w", san: "Qxf7#" } }))).toBe("botLoses");
  });

  it("comments on draws", () => {
    expect(pickEvent(ctx({ status: { isGameOver: true, result: "stalemate", turn: "w" } }))).toBe("draw");
    expect(pickEvent(ctx({ status: { isGameOver: true, result: "draw", turn: "w" } }))).toBe("draw");
  });
});

describe("pickLine", () => {
  it("has lines for every event", () => {
    for (const event of Object.keys(LINES)) {
      expect(LINES[event].length, event).toBeGreaterThan(0);
    }
  });

  it("picks with the random source", () => {
    expect(pickLine("capture", () => 0)).toBe(LINES.capture[0]);
    expect(pickLine("capture", () => 0.9999)).toBe(LINES.capture[LINES.capture.length - 1]);
  });

  it("does not repeat the previous line", () => {
    const previous = LINES.capture[0];
    for (const r of [0, 0.25, 0.5, 0.75, 0.9999]) {
      expect(pickLine("capture", () => r, previous)).not.toBe(previous);
    }
  });

  it("returns null for an unknown event", () => {
    expect(pickLine("nonsense", () => 0)).toBeNull();
  });
});
