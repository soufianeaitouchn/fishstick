// Owner: Abdelouafi.
// Algorithm, selected move, positions evaluated, elapsed time and depth reached for the
// bot's last move, plus totals for the game.
import { formatMetrics } from "../utils/formatMetrics";

const ALGORITHM_NAMES = {
  greedy: "Greedy Best-First",
  dfs: "Depth-Limited DFS",
  minimax: "Minimax + alpha-beta",
};

export default function AnalysisPanel({ result, results, timeLimitMs, isBotGame }) {
  if (!isBotGame) {
    return (
      <section className="panel">
        <h2>Bot analysis</h2>
        <p className="muted">Start a Human vs Bot game to see how the bot searches.</p>
      </section>
    );
  }

  const metrics = formatMetrics(result);
  if (!metrics) {
    return (
      <section className="panel">
        <h2>Bot analysis</h2>
        <p className="muted">The bot hasn't moved yet.</p>
      </section>
    );
  }

  const hitTimeLimit = timeLimitMs > 0 && result.elapsedMs >= timeLimitMs;
  const totalPositions = results.reduce((sum, r) => sum + r.positionsEvaluated, 0);
  const totalMs = results.reduce((sum, r) => sum + r.elapsedMs, 0);

  return (
    <section className="panel">
      <h2>Bot analysis</h2>
      <dl className="metrics">
        <dt>Algorithm</dt>
        <dd>{ALGORITHM_NAMES[metrics.algorithm] ?? metrics.algorithm}</dd>
        <dt>Selected move</dt>
        <dd>
          {result.san} <span className="muted">({metrics.move})</span>
        </dd>
        <dt>Score</dt>
        <dd>{metrics.score}</dd>
        <dt>Positions evaluated</dt>
        <dd>{metrics.positionsEvaluated}</dd>
        <dt>Time</dt>
        <dd>{metrics.elapsed}</dd>
        <dt>Depth reached</dt>
        <dd>{metrics.depth}</dd>
      </dl>
      {result.fromBook && (
        <p className="muted">Opening book move: picked at random from known openings, no search.</p>
      )}
      {hitTimeLimit && (
        <p className="warning">Stopped at the time limit, so not every line was searched.</p>
      )}
      <p className="muted">
        This game: {results.length} bot moves, {totalPositions.toLocaleString()} positions,{" "}
        {(totalMs / 1000).toFixed(1)} s in total.
      </p>
    </section>
  );
}
