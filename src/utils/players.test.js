import { describe, expect, it } from "vitest";
import { getPlayer } from "./players";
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
