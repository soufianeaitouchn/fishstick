// Owner: Abdelouafi.
// The first screen: who is playing, and every setting of the game.
import { useState } from "react";
import Emblem from "./Emblem";
import { Piece } from "./pieces";
import { ALGORITHMS } from "../engine/index";
import { BOTS } from "../utils/players";
import { colorName } from "../utils/gameStatus";

const DEPTHS = [1, 2, 3, 4];
const TIME_LIMITS = [1000, 3000, 5000, 10000];
const THINK_TIMES = [500, 1000, 2000, 3000];

const MODES = [
  { id: "human", title: "Human vs human", text: "Two people, one screen.", who: () => ["human", "human"] },
  { id: "bot", title: "Human vs bot", text: "You against Greedy, Minimax or MCTS.", who: (s) => ["human", s.bot.algorithm] },
  {
    id: "bots",
    title: "Bot vs bot",
    text: "Sit back and watch them think.",
    who: (s) => [s.bots.w.algorithm, s.bots.b.algorithm],
  },
];

function Segments({ legend, name, options, value, onChange }) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className="segments">
        {options.map((option) => (
          <label key={option.value}>
            <input type="radio" name={name} checked={value === option.value} onChange={() => onChange(option.value)} />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Picks one bot and, for Minimax, how far it looks ahead; for MCTS, how long it thinks. */
function BotPicker({ legend, name, bot, onChange }) {
  return (
    <div className="bot-picker">
      <fieldset>
        <legend>{legend}</legend>
        <div className="bot-options">
          {ALGORITHMS.map((algorithm) => (
            <label key={algorithm} className="bot-option">
              <input
                type="radio"
                name={name}
                checked={bot.algorithm === algorithm}
                onChange={() => onChange({ ...bot, algorithm })}
              />
              <Emblem who={algorithm} />
              <span>
                <strong>{BOTS[algorithm].name}</strong>
                {BOTS[algorithm].summary}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {BOTS[bot.algorithm].usesDepth && (
        <Segments
          legend="Moves it looks ahead (3 and 4 are slower)"
          name={`${name}-depth`}
          options={DEPTHS.map((depth) => ({ value: depth, label: depth }))}
          value={bot.depth}
          onChange={(depth) => onChange({ ...bot, depth })}
        />
      )}
      {BOTS[bot.algorithm].usesThinkTime && (
        <Segments
          legend="How long it thinks (longer plays better)"
          name={`${name}-think`}
          options={THINK_TIMES.map((ms) => ({ value: ms, label: `${ms / 1000} s` }))}
          value={bot.thinkMs ?? 1000}
          onChange={(thinkMs) => onChange({ ...bot, thinkMs })}
        />
      )}
    </div>
  );
}

function Switch({ checked, onChange, children }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{children}</span>
    </label>
  );
}

export default function StartMenu({ settings, onStart, onResume }) {
  const [draft, setDraft] = useState(settings);
  const change = (patch) => setDraft((current) => ({ ...current, ...patch }));

  return (
    <main className="menu">
      <div className="scene" aria-hidden="true">
        <div className="scene-ghost">
          <Piece type="wN" />
        </div>
        <div className="scene-piece">
          <Piece type="wN" />
        </div>
      </div>

      <form
        className="menu-form"
        onSubmit={(event) => {
          event.preventDefault();
          onStart(draft);
        }}
      >
        <div className="menu-left">
          <h1>Fishstick</h1>
          <p className="menu-intro">Chess against three bots that show you what they&rsquo;re thinking.</p>
          <fieldset className="modes">
            <legend className="sr-only">Who is playing?</legend>
            {MODES.map((mode) => (
              <label key={mode.id} className="mode">
                <input
                  type="radio"
                  name="mode"
                  checked={draft.mode === mode.id}
                  onChange={() => change({ mode: mode.id })}
                />
                <span className="mode-emblems">
                  {mode.who(draft).map((who, i) => (
                    <Emblem key={i} who={who} />
                  ))}
                </span>
                <span className="mode-text">
                  <strong>{mode.title}</strong>
                  {mode.text}
                </span>
              </label>
            ))}
          </fieldset>
        </div>

        <div className="menu-sheet">
          <div className="menu-settings">
            {draft.mode === "human" && (
              <div className="menu-plain">
                <h2>Ready when you are</h2>
                <p>White moves first. During the game, use Flip board to turn it around for Black.</p>
              </div>
            )}

            {draft.mode === "bot" && (
              <>
                <BotPicker legend="Your opponent" name="bot" bot={draft.bot} onChange={(bot) => change({ bot })} />
                <Segments
                  legend="You play"
                  name="color"
                  options={["w", "b"].map((color) => ({ value: color, label: colorName(color) }))}
                  value={draft.humanColor}
                  onChange={(humanColor) => change({ humanColor })}
                />
              </>
            )}

            {draft.mode === "bots" &&
              ["w", "b"].map((color) => (
                <BotPicker
                  key={color}
                  legend={colorName(color)}
                  name={`bot-${color}`}
                  bot={draft.bots[color]}
                  onChange={(bot) => change({ bots: { ...draft.bots, [color]: bot } })}
                />
              ))}

            {draft.mode !== "human" && (
              <>
                <Segments
                  legend="Time limit for each bot move"
                  name="time"
                  options={TIME_LIMITS.map((ms) => ({ value: ms, label: `${ms / 1000} s` }))}
                  value={draft.timeLimitMs}
                  onChange={(timeLimitMs) => change({ timeLimitMs })}
                />
                <div className="menu-switches">
                  <Switch checked={draft.openingBook} onChange={(openingBook) => change({ openingBook })}>
                    Random openings
                  </Switch>
                  <Switch checked={draft.trashTalk} onChange={(trashTalk) => change({ trashTalk })}>
                    Trash talk
                  </Switch>
                  {draft.openingBook && (
                    <p className="note">
                      Bots play their first few moves from memory, then start thinking. Turn this off to see them think
                      from move one.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="menu-actions">
            <button type="submit" className="primary">
              Start game
            </button>
            {onResume && (
              <button type="button" onClick={onResume}>
                Back to your game
              </button>
            )}
          </div>
        </div>
      </form>
    </main>
  );
}
