// Owner: Abdelouafi. Holds the live game state for the UI.
// The live Chess instance lives here; bots only ever receive its FEN through requestBotMove.
//
// A bot turn has two phases:
//   "searching"  the bot runs in a Web Worker and picks its move
//   "replaying"  the UI plays back what it considered, then the move lands on the board
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createGame } from "../engine/chessGame";
import { requestBotMove } from "../engine/botClient";
import { getGameStatus } from "../utils/gameStatus";
import { botTimeLimit, getPlayer } from "../utils/players";
import { buildStoryboard, frameDuration } from "../utils/storyboard";

// Defaults recorded in docs/decisions.md.
export const DEFAULT_SETTINGS = {
  mode: "bot", // "human" = Human vs Human, "bot" = Human vs Bot, "bots" = Bot vs Bot
  humanColor: "w", // side the human plays in Human vs Bot
  bot: { algorithm: "greedy", depth: 2, thinkMs: 1000 }, // the opponent in Human vs Bot (thinkMs: MCTS only)
  bots: {
    // both sides in Bot vs Bot
    w: { algorithm: "greedy", depth: 2, thinkMs: 1000 },
    b: { algorithm: "minimax", depth: 2, thinkMs: 1000 },
  },
  timeLimitMs: 3000, // safety limit for one bot move
  openingBook: true, // bots play random book openings, so games differ
  trashTalk: true, // bots comment on the game
};

// Pause before a bot move lands when its thinking is not shown, so moves stay readable.
const PLAIN_MOVE_DELAY_MS = 650;

/**
 * @param {{ active: boolean, showThinking: boolean, speed: "slow" | "normal" | "fast" }} view
 *   active: false while the menu is open; bots wait until the board is back.
 */
export function useChessGame({ active, showThinking, speed }) {
  const gameRef = useRef(null);
  if (gameRef.current === null) {
    gameRef.current = createGame();
  }
  const game = gameRef.current;

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [fen, setFen] = useState(() => game.fen());
  const [gameId, setGameId] = useState(0); // 0 = no game started yet
  const [botResults, setBotResults] = useState([]); // one entry per bot move, in order
  const [turn, setTurn] = useState(null); // the bot turn in progress
  const [lastThought, setLastThought] = useState(null); // what the last bot move was based on
  const [paused, setPaused] = useState(false);

  // fen and gameId tell React the live game changed.
  const status = useMemo(() => getGameStatus(game), [game, fen, gameId]);
  const history = useMemo(() => game.history({ verbose: true }), [game, fen, gameId]);

  const player = getPlayer(settings, status.turn);
  const isBotTurn = gameId > 0 && !status.isGameOver && player.type === "bot";

  /** Plays a human move. Returns true if it was legal and played. */
  const makeMove = useCallback(
    ({ from, to, promotion }) => {
      if (status.isGameOver || isBotTurn) {
        return false;
      }
      try {
        // chess.js throws on an illegal move.
        game.move({ from, to, promotion });
      } catch {
        return false;
      }
      setFen(game.fen());
      return true;
    },
    [game, status.isGameOver, isBotTurn]
  );

  /** Starts a new game, optionally with new settings. */
  const newGame = useCallback(
    (nextSettings) => {
      game.reset();
      if (nextSettings) {
        setSettings(nextSettings);
      }
      setBotResults([]);
      setLastThought(null);
      setPaused(false);
      setFen(game.fen());
      setGameId((id) => id + 1);
    },
    [game]
  );

  // In Human vs Bot, undo also takes back the bot's reply, so it is the human's turn again.
  const humanMovesPlayed =
    settings.mode === "bot" ? history.filter((move) => move.color === settings.humanColor).length : history.length;
  const canUndo = settings.mode !== "bots" && humanMovesPlayed > 0;

  const undo = useCallback(() => {
    if (!canUndo) {
      return;
    }
    game.undo();
    if (settings.mode === "bot") {
      if (game.turn() !== settings.humanColor) {
        game.undo();
      }
      const botMovesLeft = game.history({ verbose: true }).filter((m) => m.color !== settings.humanColor).length;
      setBotResults((results) => results.slice(0, botMovesLeft));
      setLastThought(null);
    }
    setFen(game.fen());
  }, [canUndo, game, settings.mode, settings.humanColor]);

  // Phase 1: search. Leaving the board, undo and new games cancel it.
  useEffect(() => {
    if (!active || !isBotTurn) {
      return undefined;
    }
    const position = game.fen();
    const player = getPlayer(settings, game.turn());
    const { algorithm, depth } = player;
    setTurn({ phase: "searching" });
    const cancel = requestBotMove(
      algorithm,
      {
        fen: position,
        depth,
        timeLimitMs: botTimeLimit(settings, player),
        previousPositions: game.history({ verbose: true }).map((move) => move.before), // MCTS avoids repeats
        useOpeningBook: settings.openingBook,
        trace: true,
      },
      {
        onResult: (result) =>
          setTurn({ phase: "replaying", result, storyboard: buildStoryboard(position, result), index: 0 }),
        onError: (error) => setTurn({ phase: "failed", message: error.message }),
      }
    );
    return () => {
      cancel();
      setTurn(null);
    };
  }, [active, isBotTurn, fen, gameId, game, settings]);

  /** Phase 2 ends: the bot's move lands on the board. */
  const playBotMove = useCallback(
    ({ result, storyboard }) => {
      const { color, san } = game.move(result.move);
      const { trace, ...summary } = result; // the trace is large and already in the storyboard
      setBotResults((results) => [...results, { ...summary, color, san }]);
      setLastThought({ storyboard, index: storyboard.frames.length - 1, color, algorithm: result.algorithm });
      setTurn(null);
      setFen(game.fen());
    },
    [game]
  );

  // Phase 2: replay, one frame at a time.
  useEffect(() => {
    if (turn?.phase !== "replaying" || paused || !active) {
      return undefined;
    }
    const { frames } = turn.storyboard;
    const isLastFrame = turn.index >= frames.length - 1;
    const delay = showThinking ? frameDuration(frames[turn.index], speed) : PLAIN_MOVE_DELAY_MS;
    const timer = setTimeout(() => {
      if (!showThinking || isLastFrame) {
        playBotMove(turn);
      } else {
        setTurn({ ...turn, index: turn.index + 1 });
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [turn, paused, active, showThinking, speed, playBotMove]);

  /** Ends the replay now and plays the move. */
  const skipReplay = useCallback(() => {
    if (turn?.phase === "replaying") {
      playBotMove(turn);
    }
  }, [turn, playBotMove]);

  return {
    fen,
    status,
    history,
    lastMove: history.length > 0 ? history[history.length - 1] : null,
    settings,
    hasGame: gameId > 0,
    isBotTurn,
    turn,
    lastThought,
    botResults,
    paused,
    setPaused,
    makeMove,
    newGame,
    undo,
    canUndo,
    skipReplay,
  };
}
