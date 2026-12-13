// One side of the table: emblem, name, and what the bot has to say.
import { useEffect, useRef, useState } from "react";
import Emblem from "./Emblem";
import { BOTS } from "../utils/players";
import { colorName } from "../utils/gameStatus";
import { pickEvent, pickLine } from "../utils/trashTalk";

/** The bot's latest trash talk. A new line only when the game changes, not on every render. */
function useTrashTalk({ status, color, history, results, enabled }) {
  const [line, setLine] = useState(null);
  const lineRef = useRef(null);
  const moment = `${history.length}|${status.result ?? ""}|${results.length}`;

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const event = pickEvent({
      status,
      botColor: color,
      lastMove: history.at(-1) ?? null,
      botResult: results.at(-1) ?? null,
      previousBotResult: results.at(-2) ?? null,
    });
    if (event) {
      lineRef.current = pickLine(event, Math.random, lineRef.current);
      setLine(lineRef.current);
    }
    // Only `moment` matters: the other values are read for that moment.
  }, [moment, enabled]);

  return enabled ? line : null;
}

export default function PlayerBar({ player, color, status, history, botResults, trashTalk, isPaused }) {
  const isBot = player.type === "bot";
  const line = useTrashTalk({
    status,
    color,
    history,
    results: botResults.filter((result) => result.color === color),
    enabled: isBot && trashTalk,
  });
  const isThinking = isBot && !isPaused && !status.isGameOver && status.turn === color;
  const isTurn = !status.isGameOver && status.turn === color;
  const depth = isBot && (BOTS[player.algorithm].usesDepth ? player.depth : 1);
  const detail = isBot ? `${colorName(color)} bot, looks ${depth} ahead` : player.name === "You" ? colorName(color) : null;

  return (
    <div className={`player${isTurn ? " is-turn" : ""}`}>
      <Emblem who={isBot ? player.algorithm : "human"} active={isThinking} />
      <div className="player-name">
        <strong>{player.name}</strong>
        {detail && <span>{detail}</span>}
      </div>
      {line && (
        <p className="speech" aria-live="polite">
          {line}
        </p>
      )}
      {isTurn && <span className="turn-marker">{isThinking ? "Calculating" : isBot ? "Paused" : "To move"}</span>}
    </div>
  );
}
