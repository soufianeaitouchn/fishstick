// Owner: Abdelouafi. Holds the live game state for the UI.
// The live Chess instance lives here; bots only ever receive its FEN through getBotMove.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createGame } from "../engine/chessGame";
import { getBotMove } from "../engine/index";
import { getGameStatus } from "../utils/gameStatus";

// Defaults recorded in docs/decisions.md.
export const DEFAULT_SETTINGS = {
  mode: "bot", // "bot" = Human vs Bot, "human" = Human vs Human
  algorithm: "greedy", // "greedy" | "minimax"
  depth: 2, // Minimax search depth in plies; Greedy ignores it
  timeLimitMs: 3000, // safety limit for one bot move
  humanColor: "w", // side the human plays in Human vs Bot
  openingBook: true, // bot plays random book openings, so games differ
  trashTalk: true, // bot comments on the game in a speech bubble
};

// Short pause before the bot searches, so React can paint "Bot is thinking…" first.
// The search itself runs on the main thread and blocks the page until it returns.
const BOT_DELAY_MS = 250;

export function useChessGame() {
  const gameRef = useRef(null);
  if (gameRef.current === null) {
    gameRef.current = createGame();
  }
  const game = gameRef.current;

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [fen, setFen] = useState(() => game.fen());
  const [botResults, setBotResults] = useState([]); // one entry per bot move, in order
  // Bumped on every new game or undo, so a bot search scheduled before it is ignored.
  const gameIdRef = useRef(0);

  // fen is the dependency that tells React the live game changed.
  const status = useMemo(() => getGameStatus(game), [game, fen]);
  const history = useMemo(() => game.history({ verbose: true }), [game, fen]);

  const isBotGame = settings.mode === "bot";
  const botColor = settings.humanColor === "w" ? "b" : "w";
  const isBotTurn = isBotGame && !status.isGameOver && status.turn === botColor;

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
      gameIdRef.current += 1;
      game.reset();
      if (nextSettings) {
        setSettings({ ...DEFAULT_SETTINGS, ...nextSettings });
      }
      setBotResults([]);
      setFen(game.fen());
    },
    [game]
  );

  // In Human vs Bot, undo also takes back the bot's reply, so it is the human's turn again.
  const humanMovesPlayed = isBotGame
    ? history.filter((move) => move.color === settings.humanColor).length
    : history.length;
  const canUndo = !isBotTurn && humanMovesPlayed > 0;

  const undo = useCallback(() => {
    if (!canUndo) {
      return;
    }
    gameIdRef.current += 1;
    game.undo();
    if (isBotGame && game.turn() !== settings.humanColor) {
      game.undo();
    }
    const botMovesLeft = game.history({ verbose: true }).filter((m) => m.color === botColor).length;
    setBotResults((results) => results.slice(0, botMovesLeft));
    setFen(game.fen());
  }, [canUndo, game, isBotGame, settings.humanColor, botColor]);

  // Bot turn: search on the current FEN, then play the move it returns.
  useEffect(() => {
    if (!isBotTurn) {
      return undefined;
    }
    const gameId = gameIdRef.current;
    const timer = setTimeout(() => {
      const result = getBotMove(settings.algorithm, {
        fen: game.fen(),
        depth: settings.depth,
        timeLimitMs: settings.timeLimitMs,
        useOpeningBook: settings.openingBook,
      });
      if (gameId !== gameIdRef.current || !result.move) {
        return;
      }
      const played = game.move(result.move);
      setBotResults((results) => [...results, { ...result, san: played.san }]);
      setFen(game.fen());
    }, BOT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isBotTurn, fen, game, settings.algorithm, settings.depth, settings.timeLimitMs, settings.openingBook]);

  const lastMove = history.length > 0 ? history[history.length - 1] : null;

  return {
    fen,
    status,
    history,
    lastMove,
    settings,
    botColor,
    isBotTurn, // true while the bot is thinking
    botResults,
    lastBotResult: botResults.length > 0 ? botResults[botResults.length - 1] : null,
    makeMove,
    newGame,
    undo,
    canUndo,
  };
}
