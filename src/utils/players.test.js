import { describe, expect, it } from "vitest";
import { botDetail, botTimeLimit, getPlayer } from "./players";
import { formatScore, formatTime } from "./formatMetrics";

const settings = {
  humanColor: "b",
  bot: { algorithm: "greedy", depth: 2 },
  bots: { w: { algorithm: "minimax", depth: 3 }, b: { algorithm: "greedy", depth: 2 } },
};

describe("getPlayer", () => {
  it("seats two humans", () => {
    expect(getPlayer({ ...settings, mode: "human" }, "w")).toEqual({ type: "human", name: "White" });
  });
  it("seats the human on the chosen side and the bot opposite", () => {
    expect(getPlayer({ ...settings, mode: "bot" }, "b")).toEqual({ type: "human", name: "You" });
    expect(getPlayer({ ...settings, mode: "bot" }, "w")).toMatchObject({ type: "bot", algorithm: "greedy" });
  });
  it("seats two bots with their own settings", () => {
    expect(getPlayer({ ...settings, mode: "bots" }, "w")).toMatchObject({ algorithm: "minimax", depth: 3 });
    expect(getPlayer({ ...settings, mode: "bots" }, "b")).toMatchObject({ algorithm: "greedy" });
  });
});

describe("formatting", () => {
  it("formats scores from the bot's side", () => {
    expect([0.95, -3, 0, 999, -998].map(formatScore)).toEqual(["+0.95", "−3", "0", "mate", "mated"]);
  });
  it("formats times", () => {
    expect([7.6, 1928].map(formatTime)).toEqual(["8 ms", "1.9 s"]);
  });
});

describe("botDetail", () => {
  it("describes how far each bot looks", () => {
    expect(botDetail("greedy", 3)).toBe("looks 1 ahead");
    expect(botDetail("minimax", 3)).toBe("looks 3 ahead");
    expect(botDetail("mcts", 2, 500)).toBe("plays practice games for 0.5 s");
  });
});

describe("botTimeLimit", () => {
  const settings = { timeLimitMs: 3000 };
  it("gives MCTS its own thinking time, capped by the game's time limit", () => {
    expect(botTimeLimit(settings, { algorithm: "mcts", thinkMs: 1000 })).toBe(1000);
    expect(botTimeLimit({ timeLimitMs: 1000 }, { algorithm: "mcts", thinkMs: 3000 })).toBe(1000);
  });
  it("leaves the other bots on the game's time limit", () => {
    expect(botTimeLimit(settings, { algorithm: "minimax", depth: 3 })).toBe(3000);
  });
});
