// Draws what a bot is imagining on top of the real board: see-through pieces, the path each
// one takes, and the score it found. Purely visual; it never touches the game.
import { Piece } from "./pieces";
import { diffPositions } from "../utils/storyboard";
import { formatChance, formatScore } from "../utils/formatMetrics";

/** Column and row (0-7) of a square as seen on screen. */
function place(square, orientation) {
  const file = "abcdefgh".indexOf(square[0]);
  const rank = Number(square[1]) - 1;
  return orientation === "white" ? { x: file, y: 7 - rank } : { x: 7 - file, y: rank };
}

const centre = ({ x, y }) => ({ x: x + 0.5, y: y + 0.5 });

function Trail({ move, orientation, side, number }) {
  const from = centre(place(move.from, orientation));
  const to = centre(place(move.to, orientation));
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  // Stop short of the target square's centre, so the piece standing there stays readable.
  const end = { x: to.x - ((to.x - from.x) / length) * 0.34, y: to.y - ((to.y - from.y) / length) * 0.34 };
  return (
    <g className={`trail trail-${side}`}>
      <line x1={from.x} y1={from.y} x2={end.x} y2={end.y} />
      <circle cx={from.x} cy={from.y} r="0.09" />
      {number && (
        <g transform={`translate(${to.x + 0.33} ${to.y + 0.33})`}>
          <circle className="trail-number-disc" r="0.15" />
          <text y="0.067">{number}</text>
        </g>
      )}
    </g>
  );
}

export default function GhostLayer({ fen, storyboard, frame, orientation }) {
  const { moves } = frame;
  const last = moves[moves.length - 1];
  const { ghosts, faded } = diffPositions(fen, last.fen);
  const isLine = storyboard.kind === "minimax" || storyboard.kind === "mcts";
  const line = storyboard.lines[frame.line];
  const lead = frame.kind === "try" && frame.lead !== frame.line ? storyboard.lines[frame.lead].moves[0] : null;
  const isScored = frame.kind !== "step" && storyboard.kind !== "book";
  const sideOf = (move) => (move.color === storyboard.botColor ? "bot" : "reply");

  const at = (square) => {
    const { x, y } = place(square, orientation);
    return { left: `${x * 12.5}%`, top: `${y * 12.5}%` };
  };
  const slideFrom = (move) => {
    const from = place(move.from, orientation);
    const to = place(move.to, orientation);
    return { "--from-x": `${(from.x - to.x) * 100}%`, "--from-y": `${(from.y - to.y) * 100}%` };
  };

  return (
    <div className={`ghosts ghosts-${frame.kind}`} aria-hidden="true">
      {/* The board library draws the real pieces; fade the ones that moved or were taken in this line. */}
      <style>
        {faded.map((square) => `.board-surface [data-square="${square}"] [data-piece]{opacity:.2}`).join("")}
      </style>

      {lead && <div className="ghost-lead" style={at(lead.to)} />}
      <div className={`ghost-target ghost-target-${sideOf(last)}`} style={at(last.to)} />

      {ghosts.map(({ square, piece }) => (
        <div
          key={`${frame.line}-${square}-${piece}`}
          className={`ghost-piece${square === last.to ? " is-moving" : ""}`}
          style={{ ...at(square), ...(square === last.to ? slideFrom(last) : {}) }}
        >
          <Piece type={piece} />
        </div>
      ))}

      <svg className="trails" viewBox="0 0 8 8">
        {moves.map((move, i) => (
          <Trail key={i} move={move} orientation={orientation} side={sideOf(move)} number={isLine ? i + 1 : null} />
        ))}
      </svg>

      {isScored && (
        <div className={`ghost-score${frame.kind === "verdict" ? " is-bad" : ""}`} style={at(moves[0].to)}>
          <span>{storyboard.kind === "mcts" ? formatChance(line.winChance) : formatScore(line.score)}</span>
        </div>
      )}
    </div>
  );
}
