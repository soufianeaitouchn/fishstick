// Owner: Abdelouafi.
// The cost of each bot's search: its last move, and the average over the game.
import { formatMetrics, formatTime } from "../utils/formatMetrics";
import { getPlayer } from "../utils/players";

export default function AnalysisPanel({ settings, botResults }) {
  const columns = ["w", "b"]
    .map((color) => ({ color, player: getPlayer(settings, color) }))
    .filter(({ player }) => player.type === "bot")
    .map(({ color, player }) => {
      const results = botResults.filter((result) => result.color === color);
      const searched = results.filter((result) => !result.fromBook);
      const last = results.at(-1);
      return {
        key: color,
        name: player.name,
        algorithm: player.algorithm,
        last,
        metrics: formatMetrics(last),
        average: searched.length
          ? formatTime(searched.reduce((sum, result) => sum + result.elapsedMs, 0) / searched.length)
          : null,
        // MCTS always uses its time on purpose, so only the depth-based bots count as cut short.
        cutShort:
          player.algorithm !== "mcts" && Boolean(last) && settings.timeLimitMs > 0 && last.elapsedMs >= settings.timeLimitMs,
      };
    });

  const rows = [
    ["Last move", (c) => c.last?.san],
    ["Its score for that", (c) => c.metrics?.score],
    ["Positions checked", (c) => (c.last?.fromBook ? "from book" : c.metrics?.positionsEvaluated)],
    ["Depth reached", (c) => (c.last?.fromBook ? "from book" : c.metrics?.depth)],
    ["Search time", (c) => c.metrics?.elapsed],
    ["Average time", (c) => c.average],
  ];
  // MCTS counts its work differently: practice games played and positions kept in its tree.
  if (columns.some((c) => c.algorithm === "mcts")) {
    const mctsOnly = (read) => (c) => (c.algorithm !== "mcts" ? "–" : c.last?.fromBook ? "from book" : read(c));
    rows.splice(
      3,
      0,
      ["Practice games", mctsOnly((c) => c.metrics?.simulations)],
      ["Tree size", mctsOnly((c) => c.metrics?.nodes && `${c.metrics.nodes} positions`)]
    );
  }

  return (
    <section className="analysis">
      <table>
        <thead>
          <tr>
            <th scope="col">Search</th>
            {columns.map((c) => (
              <th scope="col" key={c.key}>
                {c.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, read]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {columns.map((c) => (
                <td key={c.key}>{read(c) ?? "–"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {columns.some((c) => c.cutShort) && (
        <p className="note">The last search hit the time limit, so it used the deepest level it finished.</p>
      )}
    </section>
  );
}
