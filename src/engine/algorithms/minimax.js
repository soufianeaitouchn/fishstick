// Minimax bot with alpha-beta pruning. Owner: Sufian.
// Unlike Greedy, it models the opponent: it assumes the opponent always
// plays the reply that is worst for the bot.
import { createGame, toMoveObject } from "../chessGame";
import { evaluatePosition, MATE_SCORE, PIECE_VALUES } from "../evaluation";

const now = () => globalThis.performance?.now() ?? Date.now();

/** Extra plies of captures searched past the depth limit (quiescence search). */
export const QUIESCENCE_MAX_PLIES = 4;

/** Thrown inside the search when the time limit runs out. */
const TIME_UP = Symbol("time up");

/**
 * Finds the best move for the side to move with Minimax and alpha-beta pruning.
 *
 * - Minimax: on the bot's turns it picks the highest score, on the opponent's
 *   turns the lowest, so it plans against the opponent's best reply.
 * - Alpha-beta pruning: skips lines that cannot change the final decision.
 *   Same result as plain Minimax, far fewer positions.
 * - Move ordering: promotions, then captures (most valuable victim first), then
 *   checks, then quiet moves, so alpha-beta prunes more.
 * - Quiescence search: at the depth limit, captures are followed for up to
 *   QUIESCENCE_MAX_PLIES more plies, so the search never stops in the middle
 *   of an exchange.
 * - Iterative deepening: searches depth 1, 2, ... up to `depth`. When
 *   `timeLimitMs` (> 0) runs out, it returns the result of the last depth it
 *   finished. Depth 1 always finishes, so a legal move is always returned.
 * - Mates are scored by distance: a faster win (or slower loss) scores higher.
 * - Uses the shared evaluatePosition, from the bot's side (the side to move in `fen`).
 * - Works on its own Chess instance built from `fen`; the live game is never touched.
 * - Ties keep the first move in the search order, so results are repeatable.
 * - With `trace: true` the result also lists every root move of the last finished
 *   depth with the line of play the bot expects after it, so the UI can replay the
 *   search. The search itself is the same either way.
 *
 * @param {{ fen: string, depth?: number, timeLimitMs?: number, trace?: boolean }} options
 * @returns {{ move: {from: string, to: string, promotion?: string} | null,
 *             score: number, positionsEvaluated: number, elapsedMs: number,
 *             depthReached: number, algorithm: "minimax",
 *             trace?: { depth: number, candidates: object[] } }}
 */
export function findMinimaxMove({ fen, depth = 3, timeLimitMs = 1000, trace = false }) {
  const start = now();
  const game = createGame(fen);
  const botColor = game.turn();
  const maxDepth = Math.max(1, Math.floor(Number(depth)) || 1);

  let positionsEvaluated = 0;
  let completedDepth = 0;

  // Trace only: expected[ply] is the best line of play found from that ply onward (SAN).
  const expected = [];
  const startLine = (ply) => {
    if (trace) expected[ply] = [];
  };
  const keepLine = (ply, san) => {
    if (trace) expected[ply] = [san, ...expected[ply + 1]];
  };
  let candidates = []; // root moves of the last finished depth

  const evaluate = (ply) => {
    positionsEvaluated += 1;
    return adjustMateScore(evaluatePosition(game, botColor), ply);
  };

  const checkTime = () => {
    // Never stop before depth 1 is finished: that guarantees a legal move.
    if (completedDepth >= 1 && timeLimitMs > 0 && now() - start >= timeLimitMs) {
      throw TIME_UP;
    }
  };

  const isDrawWithMovesLeft = () =>
    game.isDrawByFiftyMoves() || game.isInsufficientMaterial() || game.isThreefoldRepetition();

  const rootMoves = game.moves({ verbose: true });

  // No legal moves: checkmate or stalemate. Report the score of the current
  // position and let the UI ask chess.js which one it is.
  if (rootMoves.length === 0) {
    return {
      move: null,
      score: evaluatePosition(game, botColor),
      positionsEvaluated: 1,
      elapsedMs: now() - start,
      depthReached: 0,
      algorithm: "minimax",
    };
  }

  /**
   * Quiescence search, from the depth limit onward, until the position is quiet:
   * - captures are followed (up to QUIESCENCE_MAX_PLIES plies);
   * - on its first ply it also tries checks, so a mate in one just past the
   *   horizon is not missed;
   * - a side in check must answer it: it tries every legal move and cannot
   *   "stand pat" (stop and keep the static score).
   * Otherwise the side to move may stand pat, so the static score is a lower
   * (or upper) bound.
   */
  function quiescence(ply, qPly, alpha, beta) {
    checkTime();
    startLine(ply);
    const maximizing = game.turn() === botColor;
    const allMoves = game.moves();
    const inCheck = game.inCheck();

    // Checkmate, stalemate or draw: score it, nothing to search.
    if (allMoves.length === 0 || isDrawWithMovesLeft()) {
      return evaluate(ply);
    }

    let best;
    let toTry;
    if (inCheck) {
      // Must answer the check: no stand pat, every legal move (there are few).
      best = maximizing ? -Infinity : Infinity;
      toTry = allMoves;
    } else {
      const standPat = evaluate(ply);
      if (maximizing) {
        if (standPat >= beta) return standPat;
        alpha = Math.max(alpha, standPat);
      } else {
        if (standPat <= alpha) return standPat;
        beta = Math.min(beta, standPat);
      }
      if (qPly >= QUIESCENCE_MAX_PLIES) {
        return standPat;
      }
      best = standPat;
      toTry = allMoves.filter((san) => isCapture(san) || (qPly === 0 && isCheck(san)));
    }

    for (const san of orderMoves(game, toTry)) {
      game.move(san);
      const score = quiescence(ply + 1, qPly + 1, alpha, beta);
      game.undo();
      if (maximizing ? score > best : score < best) keepLine(ply, san);
      if (maximizing) {
        best = Math.max(best, score);
        alpha = Math.max(alpha, score);
      } else {
        best = Math.min(best, score);
        beta = Math.min(beta, score);
      }
      if (alpha >= beta) break; // cut-off: the other side will avoid this line
    }
    return best;
  }

  /** Plain Minimax with alpha-beta. Scores are always from the bot's side. */
  function minimax(remaining, ply, alpha, beta) {
    checkTime();
    startLine(ply);
    const moves = game.moves();

    // Game over: checkmate, stalemate or draw.
    if (moves.length === 0 || isDrawWithMovesLeft()) {
      return evaluate(ply);
    }
    if (remaining === 0) {
      return quiescence(ply, 0, alpha, beta);
    }

    const maximizing = game.turn() === botColor;
    let best = maximizing ? -Infinity : Infinity;

    for (const san of orderMoves(game, moves)) {
      game.move(san);
      const score = minimax(remaining - 1, ply + 1, alpha, beta);
      game.undo();
      if (maximizing ? score > best : score < best) keepLine(ply, san);

      if (maximizing) {
        best = Math.max(best, score);
        alpha = Math.max(alpha, score);
      } else {
        best = Math.min(best, score);
        beta = Math.min(beta, score);
      }
      if (alpha >= beta) break; // cut-off: the other side will avoid this line
    }
    return best;
  }

  // Root: the bot is to move, so it maximizes. Root moves are verbose because
  // the result needs from / to / promotion.
  const sanOrder = orderMoves(game, rootMoves.map((m) => m.san));
  let ordered = sanOrder.map((san) => rootMoves.find((m) => m.san === san));
  let bestMove = ordered[0];
  let bestScore = -Infinity;

  for (let d = 1; d <= maxDepth; d += 1) {
    let iterationBest = null;
    let iterationScore = -Infinity;
    const iterationCandidates = [];
    try {
      for (const move of ordered) {
        const positionsBefore = positionsEvaluated;
        game.move(move.san);
        const score = minimax(d - 1, 1, iterationScore, Infinity);
        game.undo();
        if (trace) {
          iterationCandidates.push({
            ...toMoveObject(move),
            san: move.san,
            score,
            // Alpha-beta stops as soon as a move cannot beat the best one, so for the
            // others the score is only an upper limit: "at best this much".
            exact: score > iterationScore,
            line: [move.san, ...expected[1]],
            positions: positionsEvaluated - positionsBefore,
          });
        }
        if (score > iterationScore) {
          iterationScore = score;
          iterationBest = move;
        }
      }
    } catch (error) {
      if (error !== TIME_UP) throw error;
      break; // keep the result of the last finished depth
    }

    bestMove = iterationBest;
    bestScore = iterationScore;
    completedDepth = d;
    candidates = iterationCandidates;

    // Search the best move first at the next depth: more cut-offs.
    ordered = [bestMove, ...ordered.filter((m) => m !== bestMove)];

    // A forced mate was found: searching deeper cannot find anything better.
    if (bestScore >= MATE_SCORE - 100) break;
  }

  return {
    move: toMoveObject(bestMove),
    score: bestScore,
    positionsEvaluated,
    elapsedMs: now() - start,
    depthReached: completedDepth,
    algorithm: "minimax",
    ...(trace ? { trace: { depth: completedDepth, candidates } } : {}),
  };
}

/** Mate sooner is better for the winner; mate later is better for the loser. */
function adjustMateScore(score, ply) {
  if (score >= MATE_SCORE) return score - ply;
  if (score <= -MATE_SCORE) return score + ply;
  return score;
}

// Quiescence follows captures only. Following quiet promotions there would let the
// bot "promote later" in its head and wander with the king instead of promoting now.
function isCapture(san) {
  return san.includes("x");
}

function isCheck(san) {
  return san.includes("+") || san.includes("#");
}

const pieceValue = (type) => PIECE_VALUES[type] ?? 0;

/** Target square of a SAN move, e.g. "Nxe5+" -> "e5", "e8=Q#" -> "e8". */
function targetSquare(san) {
  return san.replace(/[+#]/g, "").replace(/=[QRBN]/, "").slice(-2);
}

/**
 * Orders SAN moves so the most promising come first:
 * promotions, captures (most valuable victim, least valuable attacker), checks, quiet moves.
 * Array.prototype.sort is stable, so equal moves keep chess.js order.
 */
function orderMoves(game, sans) {
  const priority = (san) => {
    let score = 0;
    const promotion = san.match(/=([QRBN])/);
    if (promotion) {
      score += 1000 + pieceValue(promotion[1].toLowerCase());
    }
    if (san.includes("x")) {
      const victim = game.get(targetSquare(san));
      const victimValue = victim ? pieceValue(victim.type) : pieceValue("p"); // empty = en passant
      const attacker = /^[KQRBN]/.test(san) ? san[0].toLowerCase() : "p";
      score += 100 + 10 * victimValue - pieceValue(attacker);
    }
    if (san.includes("+") || san.includes("#")) {
      score += 50;
    }
    return score;
  };
  return sans
    .map((san) => ({ san, score: priority(san) }))
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.san);
}
