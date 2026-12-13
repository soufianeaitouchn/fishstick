// Owner: Abdelouafi.
// Game mode (Human vs Human / Human vs Bot) and bot choice. Changes apply when a new game starts.
import { useState } from "react";
import { ALGORITHMS } from "../engine/index";

const ALGORITHM_LABELS = {
  greedy: "Greedy Best-First (1 ply)",
  minimax: "Minimax + alpha-beta",
};
const USES_DEPTH = ["minimax"];
const DEPTHS = [1, 2, 3, 4];
const TIME_LIMITS = [1000, 3000, 5000, 10000];

export default function GameSetup({ settings, onStart, disabled }) {
  const [draft, setDraft] = useState(settings);
  const update = (key) => (event) => {
    const { value } = event.target;
    const isNumber = key === "depth" || key === "timeLimitMs";
    setDraft((current) => ({ ...current, [key]: isNumber ? Number(value) : value }));
  };
  const isBot = draft.mode === "bot";

  return (
    <section className="panel setup">
      <h2>New game</h2>
      <form
        className="setup-form"
        onSubmit={(event) => {
          event.preventDefault();
          onStart(draft);
        }}
      >
        <label>
          Mode
          <select value={draft.mode} onChange={update("mode")}>
            <option value="bot">Human vs Bot</option>
            <option value="human">Human vs Human</option>
          </select>
        </label>

        <label>
          Bot
          <select value={draft.algorithm} onChange={update("algorithm")} disabled={!isBot}>
            {ALGORITHMS.map((name) => (
              <option key={name} value={name}>
                {ALGORITHM_LABELS[name] ?? name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Search depth
          <select value={draft.depth} onChange={update("depth")} disabled={!isBot || !USES_DEPTH.includes(draft.algorithm)}>
            {DEPTHS.map((d) => (
              <option key={d} value={d}>
                {d} {d === 1 ? "ply" : "plies"}
                {d === 2 ? " (default)" : ""}
                {d >= 3 ? " (slow)" : ""}
              </option>
            ))}
          </select>
        </label>

        <label>
          Time limit
          <select value={draft.timeLimitMs} onChange={update("timeLimitMs")} disabled={!isBot}>
            {TIME_LIMITS.map((ms) => (
              <option key={ms} value={ms}>
                {ms / 1000} s{ms === 3000 ? " (default)" : ""}
              </option>
            ))}
          </select>
        </label>

        <label>
          You play
          <select value={draft.humanColor} onChange={update("humanColor")} disabled={!isBot}>
            <option value="w">White</option>
            <option value="b">Black</option>
          </select>
        </label>

        <label className="checkbox">
          <input
            type="checkbox"
            checked={draft.openingBook}
            onChange={(event) => setDraft((current) => ({ ...current, openingBook: event.target.checked }))}
            disabled={!isBot}
          />
          Random openings
        </label>

        <label className="checkbox">
          <input
            type="checkbox"
            checked={draft.trashTalk}
            onChange={(event) => setDraft((current) => ({ ...current, trashTalk: event.target.checked }))}
            disabled={!isBot}
          />
          Trash talk
        </label>

        <button type="submit" disabled={disabled}>
          Start game
        </button>
      </form>
    </section>
  );
}
