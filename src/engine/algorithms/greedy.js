// Greedy Best-First Search bot. Owner: Nez.
// One-ply choice: evaluate each legal move, pick the best immediate score.
import { createGame, toMoveObject } from "../chessGame";
import { evaluatePosition } from "../evaluation";

/**
 * @param {{ fen: string, depth?: number, timeLimitMs?: number }} options
 * @returns {{ move: {from: string, to: string, promotion?: string} | null,
 *             score: number, positionsEvaluated: number, elapsedMs: number,
 *             depthReached: number, algorithm: "greedy" }}
 */
export function findGreedyMove({ fen, depth = 1, timeLimitMs = 1000 }) {
  // TODO (Nez): implement. See docs/PROJECT_SPEC.md, section 6.A.
  throw new Error("findGreedyMove is not implemented yet");
}
