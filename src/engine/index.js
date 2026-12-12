// Common bot interface. The UI only calls getBotMove.
import { findGreedyMove } from "./algorithms/greedy";
import { findDfsMove } from "./algorithms/dfs";
import { findMinimaxMove } from "./algorithms/minimax";

export const ALGORITHMS = ["greedy", "dfs", "minimax"];

export function getBotMove(algorithm, options) {
  if (algorithm === "greedy") {
    return findGreedyMove(options);
  }

  if (algorithm === "dfs") {
    return findDfsMove(options);
  }

  if (algorithm === "minimax") {
    return findMinimaxMove(options);
  }

  throw new Error(`Unknown algorithm: ${algorithm}`);
}
