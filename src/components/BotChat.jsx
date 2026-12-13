// The bot's speech bubble: trash talk that reacts to the game.
import { useEffect, useRef, useState } from "react";
import { pickEvent, pickLine } from "../utils/trashTalk";

export default function BotChat({ enabled, isBotGame, isBotTurn, status, botColor, history, botResults }) {
  const [line, setLine] = useState(null);
  const lineRef = useRef(null);

  const lastMove = history.length > 0 ? history[history.length - 1] : null;
  const botResult = botResults.length > 0 ? botResults[botResults.length - 1] : null;
  const previousBotResult = botResults.length > 1 ? botResults[botResults.length - 2] : null;

  // A new line only when the game actually changes (a move, undo, new game or game over),
  // not on every render.
  const moment = `${history.length}|${status.result ?? ""}|${botResults.length}`;

  useEffect(() => {
    const event = pickEvent({ status, botColor, lastMove, botResult, previousBotResult });
    if (event) {
      const next = pickLine(event, Math.random, lineRef.current);
      lineRef.current = next;
      setLine(next);
    }
    // Only `moment` matters: the other values are read for that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moment]);

  if (!enabled || !isBotGame) {
    return null;
  }

  return (
    <section className="panel bot-chat" aria-live="polite">
      <div className="bot-avatar" aria-hidden="true">
        🐟
      </div>
      <div className="bubble">
        <span className="bot-name">Fishstick</span>
        <p>{isBotTurn ? <span className="typing">thinking of a comeback…</span> : line}</p>
      </div>
    </section>
  );
}
