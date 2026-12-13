// Who is playing, at a glance: a piranha for Greedy, an octopus for Minimax,
// a school of fish for MCTS, a pawn for people.

/** Greedy: a piranha, jaws open for the nearest bite. */
function Piranha() {
  return (
    <>
      <path d="M19 32 L7 21 Q11 32 7 43 Z" />
      <path d="M26 19 Q33 8 41 14 L40 21 Z" />
      <path
        className="emblem-jaw"
        d="M15 32 C18 20 30 15 41 17 C49 18.5 55 23 57 28 L54 29 L52 33 L49 29.5 L46 34 L43 30.5 L40 35 L34 33 Z"
      />
      <path d="M15 32 L34 33 L38 39 L41 36 L44 41 L47 37.5 L50 41.5 L53 39 C49 46 41 49 34 48 C24 47 18 41 15 32 Z" />
      <circle className="emblem-eye" cx="42" cy="23.5" r="2.8" />
    </>
  );
}

/** Minimax: an octopus, one arm for each line it follows. */
function Octopus() {
  return (
    <>
      <g className="emblem-arms" fill="none" strokeWidth="4.6" strokeLinecap="round">
        <path d="M22 33 C18 40 11 37 9 43" />
        <path d="M25 36 C23 45 16 45 16 52" />
        <path d="M29 37 C29 46 26 49 27 56" />
        <path d="M35 37 C35 46 38 49 37 56" />
        <path d="M39 36 C41 45 48 45 48 52" />
        <path d="M42 33 C46 40 53 37 55 43" />
      </g>
      <path d="M32 8 C42 8 48 15 47 24 C46.5 30 45 33 44 37 L20 37 C19 33 17.5 30 17 24 C16 15 22 8 32 8 Z" />
      <circle className="emblem-eye" cx="26.5" cy="27" r="3" />
      <circle className="emblem-eye" cx="37.5" cy="27" r="3" />
    </>
  );
}

/** MCTS: a school of fish, many quick tries going different ways. */
function Fish({ x, y, size = 1 }) {
  return (
    <g className="emblem-fish" transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-11 0 C-6 -7 5 -8 11 0 C5 8 -6 7 -11 0 Z" />
      <path d="M-10 0 L-17 -6 L-15 0 L-17 6 Z" />
      <circle className="emblem-eye" cx="5.5" cy="-1" r="1.6" />
    </g>
  );
}

function School() {
  return (
    <>
      <Fish x={36} y={20} size={1.05} />
      <Fish x={23} y={34} size={0.95} />
      <Fish x={41} y={45} size={0.85} />
    </>
  );
}

function Person() {
  return (
    <path d="M32 12 C26.5 12 22.5 16 22.5 21 C22.5 23.5 23.5 25.8 25.2 27.4 L21 31 L26 33 C25.5 40 22 43 19 47 L17 53 L47 53 L45 47 C42 43 38.5 40 38 33 L43 31 L38.8 27.4 C40.5 25.8 41.5 23.5 41.5 21 C41.5 16 37.5 12 32 12 Z" />
  );
}

const FIGURES = { greedy: Piranha, minimax: Octopus, mcts: School, human: Person };

/** @param {{ who: "greedy" | "minimax" | "mcts" | "human", active?: boolean }} props */
export default function Emblem({ who, active = false }) {
  const Figure = FIGURES[who];
  return (
    <svg className={`emblem emblem-${who}${active ? " is-active" : ""}`} viewBox="0 0 64 64" aria-hidden="true">
      <circle className="emblem-disc" cx="32" cy="32" r="32" />
      <g className="emblem-figure" transform="translate(5.8 5.8) scale(0.82)">
        <Figure />
      </g>
    </svg>
  );
}
