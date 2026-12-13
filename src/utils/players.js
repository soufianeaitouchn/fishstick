// Who sits on each side of the board, and how the UI names them.
import { colorName } from "./gameStatus";

export const BOTS = {
  greedy: {
    name: "Greedy",
    method: "Greedy Best-First Search",
    summary: "Tries every move once and grabs the best score. Never asks what you'll do next.",
    usesDepth: false,
  },
  minimax: {
    name: "Minimax",
    method: "Minimax with alpha-beta pruning",
    summary: "Plays your best reply in its head before it moves, so traps rarely work.",
    usesDepth: true,
  },
  mcts: {
    name: "MCTS",
    method: "Monte Carlo Tree Search",
    summary: "Plays thousands of quick practice games in its head and picks the move that keeps winning them.",
    usesDepth: false,
    usesThinkTime: true, // MCTS has no depth: it gets better the longer it thinks
  },
};

/** Short description under a bot's name during a game. */
export function botDetail(algorithm, depth, thinkMs = 1000) {
  if (algorithm === "mcts") return `plays practice games for ${thinkMs / 1000} s`;
  return `looks ${BOTS[algorithm].usesDepth ? depth : 1} ahead`;
}

export const opposite = (color) => (color === "w" ? "b" : "w");

/**
 * @param {object} settings  see DEFAULT_SETTINGS in hooks/useChessGame.js
 * @param {"w" | "b"} color
 * @returns {{ type: "human", name: string }
 *         | { type: "bot", name: string, algorithm: string, depth: number, thinkMs: number }}
 */
export function getPlayer(settings, color) {
  if (settings.mode === "human") {
    return { type: "human", name: colorName(color) };
  }
  if (settings.mode === "bot" && settings.humanColor === color) {
    return { type: "human", name: "You" };
  }
  const bot = settings.mode === "bot" ? settings.bot : settings.bots[color];
  return {
    type: "bot",
    name: BOTS[bot.algorithm].name,
    algorithm: bot.algorithm,
    depth: bot.depth,
    thinkMs: bot.thinkMs ?? DEFAULT_THINK_MS,
  };
}

/** MCTS thinking time used when a bot has none set. */
export const DEFAULT_THINK_MS = 1000;

/**
 * Time limit for one move of this bot. MCTS always uses its whole budget, so it gets
 * its own (shorter) thinking time; the game's time limit stays the upper bound.
 */
export function botTimeLimit(settings, player) {
  if (!BOTS[player.algorithm].usesThinkTime) return settings.timeLimitMs;
  return Math.min(settings.timeLimitMs, player.thinkMs ?? DEFAULT_THINK_MS);
}
