// Common bot interface. The UI only calls getBotMove.
import { findGreedyMove } from "./algorithms/greedy";
import { findDfsMove } from "./algorithms/dfs";

export const ALGORITHMS = ["greedy", "dfs"];

export function getBotMove(algorithm, options) {
  if (algorithm === "greedy") {
    return findGreedyMove(options);
  }

  if (algorithm === "dfs") {
    return findDfsMove(options);
  }

  throw new Error(`Unknown algorithm: ${algorithm}`);
}
