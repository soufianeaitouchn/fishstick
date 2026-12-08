// Formats a bot result for the analysis panel.
export function formatMetrics(result) {
  if (!result) {
    return null;
  }
  const move = result.move
    ? `${result.move.from}-${result.move.to}${result.move.promotion ?? ""}`
    : "none";
  return {
    algorithm: result.algorithm,
    move,
    score: result.score,
    positionsEvaluated: result.positionsEvaluated.toLocaleString(),
    elapsed: `${result.elapsedMs.toFixed(1)} ms`,
    depth: result.depthReached,
  };
}
