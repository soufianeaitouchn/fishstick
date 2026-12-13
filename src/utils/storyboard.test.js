import { describe, expect, it } from "vitest";
import { getBotMove } from "../engine/index";
import { START_FEN } from "../engine/chessGame";
import { buildStoryboard, diffPositions, frameDuration, MAX_LINE_LENGTH, playLine, SPEEDS } from "./storyboard";

// Qxd5 wins a pawn, but exd5 takes the queen.
const DEFENDED_PAWN = "4k3/8/4p3/3p4/8/8/8/3QK3 w - - 0 1";

const storyboard = (algorithm, fen, options = {}) => {
  const result = getBotMove(algorithm, { fen, depth: 2, timeLimitMs: 0, trace: true, ...options });
  return { result, board: buildStoryboard(fen, result) };
};

describe("Greedy storyboard", () => {
  const { result, board } = storyboard("greedy", DEFENDED_PAWN);

  it("tries every move once, then chooses", () => {
    expect(board.frames).toHaveLength(result.positionsEvaluated + 1);
    expect(board.frames.slice(0, -1).every((f) => f.kind === "try" && f.moves.length === 1)).toBe(true);
    expect(board.frames.at(-1).kind).toBe("choice");
  });

  it("the lead only ever improves and ends on the played move", () => {
    const scores = board.frames.map((f) => board.lines[f.lead].score);
    expect(scores).toEqual([...scores].sort((a, b) => a - b));
    expect(board.frames.at(-1).moves[0]).toMatchObject(result.move);
    expect(board.lines.filter((l) => l.chosen)).toHaveLength(1);
  });
});

describe("Minimax storyboard", () => {
  const { result, board } = storyboard("minimax", DEFENDED_PAWN);

  it("shows the tempting capture being refuted by the reply", () => {
    const first = board.lines[0];
    expect(first.moves.map((m) => m.san).slice(0, 2)).toEqual(["Qxd5", "exd5"]);
    expect(first.moves[0].color).toBe("w");
    expect(first.moves[1].color).toBe("b");
    expect(first.glance).toBeGreaterThan(first.score);
    expect(board.frames.some((f) => f.kind === "verdict" && f.caption.includes("Rejected"))).toBe(true);
  });

  it("ends with the played move", () => {
    const last = board.frames.at(-1);
    expect(last.kind).toBe("choice");
    expect(last.moves[0]).toMatchObject(result.move);
    expect(board.lines.at(-1).chosen).toBe(true);
  });

  it("keeps lines short", () => {
    expect(Math.max(...board.lines.map((l) => l.moves.length))).toBeLessThanOrEqual(MAX_LINE_LENGTH);
  });
});

describe("other cases", () => {
  it("shows a single frame for a book move", () => {
    const { board } = storyboard("minimax", START_FEN, { useOpeningBook: true, random: () => 0 });
    expect(board.kind).toBe("book");
    expect(board.frames).toHaveLength(1);
    expect(board.frames[0].caption).toContain("opening book");
  });

  it("handles a single legal move", () => {
    const { board } = storyboard("minimax", "7k/8/6K1/8/8/8/8/R7 b - - 0 1");
    expect(board.lines).toHaveLength(1);
    expect(board.frames.at(-1).kind).toBe("choice");
  });

  it("has a duration for every frame at every speed", () => {
    for (const algorithm of ["greedy", "minimax"]) {
      for (const frame of storyboard(algorithm, DEFENDED_PAWN).board.frames) {
        for (const speed of Object.keys(SPEEDS)) expect(frameDuration(frame, speed)).toBeGreaterThan(0);
      }
    }
  });
});

describe("diffPositions", () => {
  it("shows a capture as one ghost and fades both real pieces", () => {
    const [{ fen }] = playLine(DEFENDED_PAWN, ["Qxd5"]);
    const { ghosts, faded } = diffPositions(DEFENDED_PAWN, fen);
    expect(ghosts).toEqual([{ square: "d5", piece: "wQ" }]);
    expect(faded.sort()).toEqual(["d1", "d5"]);
  });

  it("moves both pieces when castling", () => {
    const before = "4k3/8/8/8/8/8/8/4K2R w K - 0 1";
    const [{ fen }] = playLine(before, ["O-O"]);
    const { ghosts } = diffPositions(before, fen);
    expect(ghosts).toContainEqual({ square: "g1", piece: "wK" });
    expect(ghosts).toContainEqual({ square: "f1", piece: "wR" });
  });
});

describe("MCTS storyboard", () => {
  const { result, board } = storyboard("mcts", DEFENDED_PAWN);

  it("shows the runners-up, then the most simulated move", () => {
    const chosen = board.lines.at(-1);
    expect(board.kind).toBe("mcts");
    expect(chosen.chosen).toBe(true);
    expect(chosen.moves[0]).toMatchObject(result.move);
    expect(board.lines.slice(0, -1).every((line) => line.visits <= chosen.visits)).toBe(true);
    expect(board.simulations).toBe(result.simulations);
  });

  it("ends on a choice frame that names the win chance", () => {
    const last = board.frames.at(-1);
    expect(last.kind).toBe("choice");
    expect(last.caption).toMatch(/won \d+%/);
    expect(board.frames.every((f) => f.moves.length <= MAX_LINE_LENGTH)).toBe(true);
  });
});
