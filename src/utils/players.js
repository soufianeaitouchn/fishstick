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
};

export const opposite = (color) => (color === "w" ? "b" : "w");

/**
 * @param {object} settings  see DEFAULT_SETTINGS in hooks/useChessGame.js
 * @param {"w" | "b"} color
 * @returns {{ type: "human", name: string }
 *         | { type: "bot", name: string, algorithm: string, depth: number }}
 */
export function getPlayer(settings, color) {
  if (settings.mode === "human") {
    return { type: "human", name: colorName(color) };
  }
  if (settings.mode === "bot" && settings.humanColor === color) {
    return { type: "human", name: "You" };
  }
  const bot = settings.mode === "bot" ? settings.bot : settings.bots[color];
  return { type: "bot", name: BOTS[bot.algorithm].name, algorithm: bot.algorithm, depth: bot.depth };
}
