// Depth-Limited DFS bot. Owner: Sufian.
// Explores move sequences up to `depth`, returns the first move of the best-scoring leaf.
// Note: no Minimax alternation; it does not model the opponent's best reply.
import { createGame, toMoveObject } from "../chessGame";
import { evaluatePosition } from "../evaluation";

/**
 * @param {{ fen: string, depth?: number, timeLimitMs?: number }} options
 * @returns {{ move: {from: string, to: string, promotion?: string} | null,
 *             score: number, positionsEvaluated: number, elapsedMs: number,
 *             depthReached: number, algorithm: "dfs" }}
 */
export function findDfsMove({ fen, depth = 2, timeLimitMs = 1000 }) {
  // TODO (Sufian): implement. See docs/PROJECT_SPEC.md, section 6.B.
  throw new Error("findDfsMove is not implemented yet");
}
