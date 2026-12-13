// What the bot is considering right now, or what its last move was based on.
import { BOTS } from "../utils/players";
import { formatChance, formatScore } from "../utils/formatMetrics";
import { SPEEDS } from "../utils/storyboard";

const LEADERS_SHOWN = 3;

/** Greedy: the best moves found so far, best first. */
function Leaderboard({ storyboard, frame }) {
  const tried = frame.kind === "choice" ? storyboard.lines.length : frame.line + 1;
  const leaders = storyboard.lines
    .slice(0, tried)
    .sort((a, b) => b.score - a.score) // stable: ties keep the order they were tried in
    .slice(0, LEADERS_SHOWN);
  return (
    <>
      <ol className="lines">
        {leaders.map((line, i) => (
          <li key={line.moves[0].san} className={i === 0 ? "is-best" : ""}>
            <span className="line-moves">
              <span className="by-bot">{line.moves[0].san}</span>
            </span>
            <span className="line-score">{formatScore(line.score)}</span>
          </li>
        ))}
      </ol>
      <p className="note">
        {tried} of {storyboard.total} moves tried, each one move deep.
      </p>
    </>
  );
}

/** Minimax and MCTS: each line of play, growing move by move until it gets a verdict. */
function Lines({ storyboard, frame }) {
  const isMcts = storyboard.kind === "mcts";
  const label = (line) => (isMcts ? `${formatChance(line.winChance)} won` : formatScore(line.score));
  return (
    <>
      <ol className="lines">
        {storyboard.lines.slice(0, frame.line + 1).map((line, i) => {
          const isCurrent = i === frame.line;
          const moves = isCurrent ? frame.moves : line.moves;
          const isDone = !isCurrent || frame.kind !== "step";
          return (
            <li key={line.moves[0].san} className={isDone ? (line.chosen ? "is-best" : "is-rejected") : ""}>
              <span className="line-moves">
                {moves.map((move, step) => (
                  <span key={step} className={move.color === storyboard.botColor ? "by-bot" : "by-reply"}>
                    {move.san}
                  </span>
                ))}
              </span>
              <span className="line-score">{isDone ? label(line) : "…"}</span>
            </li>
          );
        })}
      </ol>
      <p className="note">
        {isMcts
          ? `${storyboard.simulations.toLocaleString("en-US")} practice games over ${storyboard.total} moves. Showing the ${storyboard.lines.length} it tried most.`
          : storyboard.total === storyboard.lines.length
            ? "Every legal move, with the replies it expects."
            : `Showing ${storyboard.lines.length} of the ${storyboard.total} moves it searched.`}
      </p>
    </>
  );
}

export default function ThinkingPanel(props) {
  const { turn, lastThought, algorithm, showThinking, onShowThinking, speed, onSpeed, onSkip } = props;
  const isReplaying = turn?.phase === "replaying" && showThinking;
  const thought = isReplaying ? turn : turn ? null : lastThought;
  const frame = thought?.storyboard.frames[thought.index];
  const who = BOTS[!turn && lastThought ? lastThought.algorithm : algorithm];

  let message = who.summary;
  if (turn?.phase === "failed") message = `The bot stopped: ${turn.message} Restart the game to try again.`;
  else if (turn) message = "Searching…";

  return (
    <section className="thinking">
      <header>
        <h2>{turn ? `${who.name} is calculating` : `How ${who.name} ${lastThought ? "decided" : "thinks"}`}</h2>
        {isReplaying && (
          <button type="button" className="link" onClick={onSkip}>
            Skip to the move
          </button>
        )}
      </header>

      <div className="thinking-body">
        <p className="caption">{frame ? frame.caption : message}</p>
        {frame && thought.storyboard.kind === "greedy" && <Leaderboard storyboard={thought.storyboard} frame={frame} />}
        {frame && (thought.storyboard.kind === "minimax" || thought.storyboard.kind === "mcts") && (
          <Lines storyboard={thought.storyboard} frame={frame} />
        )}
      </div>

      <div className="thinking-controls">
        <label className="switch">
          <input type="checkbox" checked={showThinking} onChange={(event) => onShowThinking(event.target.checked)} />
          <span>Ghost moves</span>
        </label>
        <fieldset disabled={!showThinking}>
          <legend className="sr-only">Ghost speed</legend>
          <div className="segments">
            {Object.entries(SPEEDS).map(([key, { label }]) => (
              <label key={key}>
                <input type="radio" name="speed" checked={speed === key} onChange={() => onSpeed(key)} />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </section>
  );
}
