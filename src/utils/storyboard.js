// Turns a bot's recorded search (result.trace) into frames the UI can play in slow motion.
// Pure functions: no React and no timers, so they can be tested on their own.
import { createGame } from "../engine/chessGame";
import { evaluatePosition } from "../engine/evaluation";
import { colorName } from "./gameStatus";
import { formatChance, formatScore } from "./formatMetrics";

/** Minimax considers every move; replaying them all would take minutes, so show the tempting ones.
 *  MCTS: the runners-up by number of simulations. */
export const REJECTED_LINES_SHOWN = 2;
/** Longest line of play shown, in single moves. */
export const MAX_LINE_LENGTH = 5;

/** How long each kind of frame stays on screen, in ms. */
export const SPEEDS = {
  slow: { label: "Slow", try: 480, step: 1300, verdict: 2400, choice: 2400 },
  normal: { label: "Normal", try: 190, step: 750, verdict: 1500, choice: 1500 },
  fast: { label: "Fast", try: 65, step: 320, verdict: 650, choice: 650 },
};

export function frameDuration(frame, speed) {
  return SPEEDS[speed][frame.kind];
}

/** Plays SAN moves from `fen`; each entry has the move and the position after it. */
export function playLine(fen, sans) {
  const game = createGame(fen);
  return sans.map((san) => {
    const { from, to, color, piece, promotion } = game.move(san);
    return { san, from, to, color, piece: promotion ?? piece, fen: game.fen() };
  });
}

const isSameMove = (a, b) => a.from === b.from && a.to === b.to && a.promotion === b.promotion;

/**
 * @param {string} fen     position the bot was thinking about
 * @param {object} result  getBotMove(..., { trace: true })
 * @returns {{ kind: "book" | "greedy" | "minimax" | "mcts", botColor: "w" | "b", total: number,
 *             lines: object[], frames: object[] }}
 *   A frame: { kind: "try" | "step" | "verdict" | "choice",
 *              line: index into lines, moves: moves on the board so far, caption }
 *   "try" frames also carry `lead`, the index of the best line so far.
 */
export function buildStoryboard(fen, result) {
  const botColor = createGame(fen).turn();
  if (result.fromBook || !result.trace) {
    return bookStoryboard(fen, result, botColor);
  }
  const { candidates } = result.trace;
  const chosen = candidates.find((c) => isSameMove(c, result.move));
  if (result.algorithm === "greedy") return greedyStoryboard(fen, candidates, chosen, botColor);
  if (result.algorithm === "mcts") return mctsStoryboard(fen, result, candidates, chosen, botColor);
  return minimaxStoryboard(fen, candidates, chosen, botColor);
}

function bookStoryboard(fen, result, botColor) {
  const played = createGame(fen).move(result.move);
  const moves = playLine(fen, [played.san]);
  const caption = result.fromBook
    ? `Plays ${played.san} from its opening book, so there is nothing to calculate.`
    : `Plays ${played.san}.`;
  return {
    kind: "book",
    botColor,
    total: 0,
    lines: [{ moves, score: result.score, chosen: true }],
    frames: [{ kind: "choice", line: 0, moves, caption }],
  };
}

/** Greedy: every move once, in the order it tried them, keeping the best so far. */
function greedyStoryboard(fen, candidates, chosen, botColor) {
  const lines = candidates.map((c) => ({
    moves: playLine(fen, [c.san]),
    score: c.score,
    chosen: c === chosen,
  }));

  let lead = 0;
  const frames = lines.map((line, i) => {
    if (line.score > lines[lead].score) lead = i;
    const { san } = line.moves[0];
    const caption = lead === i ? `${san} scores ${formatScore(line.score)}, the best so far.` : `${san} scores ${formatScore(line.score)}.`;
    return { kind: "try", line: i, lead, moves: line.moves, caption };
  });

  const best = candidates.indexOf(chosen);
  frames.push({
    kind: "choice",
    line: best,
    lead: best,
    moves: lines[best].moves,
    caption: `Plays ${chosen.san} for ${formatScore(chosen.score)}. It never checked the reply.`,
  });
  return { kind: "greedy", botColor, total: candidates.length, lines, frames };
}

/**
 * Minimax: the moves that look best at first glance but fail to the opponent's
 * reply, then the chosen line to its expected end.
 */
function minimaxStoryboard(fen, candidates, chosen, botColor) {
  const opponent = colorName(botColor === "w" ? "b" : "w");
  const glance = (candidate) => {
    const game = createGame(fen);
    game.move(candidate.san);
    return evaluatePosition(game, botColor);
  };

  const rejected = candidates
    .filter((c) => c !== chosen)
    .map((c) => ({ ...c, glance: glance(c) }))
    .sort((a, b) => b.glance - a.glance)
    .slice(0, REJECTED_LINES_SHOWN);

  const lines = [...rejected, { ...chosen, glance: glance(chosen) }].map((c) => ({
    moves: playLine(fen, c.line.slice(0, MAX_LINE_LENGTH)),
    score: c.score,
    glance: c.glance,
    chosen: c.san === chosen.san,
  }));

  const frames = [];
  lines.forEach((line, i) => {
    line.moves.forEach((move, step) => {
      let caption = `Then ${move.san}.`;
      if (step === 0) caption = `What if ${move.san}? It looks like ${formatScore(line.glance)}.`;
      else if (step === 1) caption = `${opponent}'s best answer is ${move.san}.`;
      frames.push({ kind: "step", line: i, moves: line.moves.slice(0, step + 1), caption });
    });
    const { san } = line.moves[0];
    const verdict = line.score < chosen.score ? "Rejected." : "No better than another move.";
    frames.push({
      kind: line.chosen ? "choice" : "verdict",
      line: i,
      moves: line.moves,
      caption: line.chosen
        ? `Plays ${san}. Even after the best replies it expects ${formatScore(line.score)}.`
        : `${san} ends at ${formatScore(line.score)} at best. ${verdict}`,
    });
  });
  return { kind: "minimax", botColor, total: candidates.length, lines, frames };
}

/**
 * MCTS: the most simulated moves, runners-up first, each with the line its
 * simulations went down most often, then the chosen move (the most simulated one).
 */
function mctsStoryboard(fen, result, candidates, chosen, botColor) {
  const opponent = colorName(botColor === "w" ? "b" : "w");
  const simulations = result.trace.simulations;
  const runnersUp = candidates
    .filter((c) => c !== chosen && c.visits > 0)
    .sort((a, b) => b.visits - a.visits)
    .slice(0, REJECTED_LINES_SHOWN)
    .reverse(); // the closest rival last, right before the chosen move

  const lines = [...runnersUp, chosen].map((c) => ({
    moves: playLine(fen, c.line.slice(0, MAX_LINE_LENGTH)),
    score: c.score,
    winChance: c.winChance,
    visits: c.visits,
    chosen: c === chosen,
  }));

  const frames = [];
  lines.forEach((line, i) => {
    line.moves.forEach((move, step) => {
      let caption = `Then ${move.san}.`;
      if (step === 0) caption = `What about ${move.san}? It tried it in ${line.visits} of ${simulations} practice games.`;
      else if (step === 1) caption = `In those games ${opponent} answered ${move.san} most often.`;
      frames.push({ kind: "step", line: i, moves: line.moves.slice(0, step + 1), caption });
    });
    const { san } = line.moves[0];
    frames.push({
      kind: line.chosen ? "choice" : "verdict",
      line: i,
      moves: line.moves,
      caption: line.chosen
        ? `Plays ${san}: it got the most practice games (${line.visits}) and won ${formatChance(line.winChance)} of them.`
        : `${san} won ${formatChance(line.winChance)} of its ${line.visits} games, but another move was tried more often.`,
    });
  });
  return { kind: "mcts", botColor, total: candidates.length, simulations, lines, frames };
}

const squareName = (rank, file) => `${"abcdefgh"[file]}${8 - rank}`;

function piecesBySquare(fen) {
  const pieces = new Map();
  createGame(fen).board().forEach((row, rank) =>
    row.forEach((piece, file) => {
      if (piece) pieces.set(squareName(rank, file), piece.color + piece.type.toUpperCase());
    })
  );
  return pieces;
}

/**
 * What changes on the board between the real position and an imagined one.
 * @returns {{ ghosts: { square: string, piece: string }[], faded: string[] }}
 *   ghosts: pieces to draw see-through; faded: squares whose real piece would be gone.
 */
export function diffPositions(realFen, imaginedFen) {
  const real = piecesBySquare(realFen);
  const imagined = piecesBySquare(imaginedFen);
  const ghosts = [...imagined]
    .filter(([square, piece]) => real.get(square) !== piece)
    .map(([square, piece]) => ({ square, piece }));
  const faded = [...real].filter(([square, piece]) => imagined.get(square) !== piece).map(([square]) => square);
  return { ghosts, faded };
}
