// Owner: Abdelouafi.
// Game status (turn, check, checkmate, stalemate, draw) plus new-game and undo buttons.
import { colorName } from "../utils/gameStatus";

const ALGORITHM_NAMES = { greedy: "Greedy", dfs: "DFS", minimax: "Minimax" };

export default function GameControls({ status, settings, isBotTurn, onNewGame, onUndo, canUndo }) {
  const opponent =
    settings.mode === "bot"
      ? `You (${colorName(settings.humanColor)}) vs ${ALGORITHM_NAMES[settings.algorithm]} bot` +
        (settings.algorithm !== "greedy" ? `, depth ${settings.depth}` : "")
      : "Human vs Human";

  let statusClass = "status";
  if (status.isGameOver) statusClass += " status-over";
  else if (status.isCheck) statusClass += " status-check";

  return (
    <section className="panel">
      <h2>Game</h2>
      <p className="muted">{opponent}</p>
      <p className={statusClass} role="status">
        {isBotTurn ? "Bot is thinking…" : status.text}
      </p>
      <div className="buttons">
        <button type="button" onClick={onNewGame} disabled={isBotTurn}>
          Restart
        </button>
        <button type="button" onClick={onUndo} disabled={!canUndo}>
          Undo
        </button>
      </div>
    </section>
  );
}
