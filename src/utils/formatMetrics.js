// Formats bot results for the UI.
import { MATE_SCORE } from "../engine/evaluation";

/** "+0.95", "−3", "0", or "mate" / "mated" when the score means a forced checkmate. */
export function formatScore(score) {
  if (score >= MATE_SCORE - 100) return "mate";
  if (score <= -(MATE_SCORE - 100)) return "mated";
  const size = String(Math.abs(Math.round(score * 100) / 100));
  if (size === "0") return "0";
  return score > 0 ? `+${size}` : `−${size}`;
}

/** MCTS win chance (0 to 1) as "64%". */
export function formatChance(chance) {
  return `${Math.round(chance * 100)}%`;
}

/** "8 ms", "1.9 s" */
export function formatTime(ms) {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
}

export function formatMetrics(result) {
  if (!result) {
    return null;
  }
  return {
    algorithm: result.algorithm,
    score: formatScore(result.score),
    positionsEvaluated: result.positionsEvaluated.toLocaleString("en-US"),
    elapsed: formatTime(result.elapsedMs),
    depth: result.depthReached,
    simulations: result.simulations?.toLocaleString("en-US"),
    nodes: result.nodes?.toLocaleString("en-US"),
  };
}
