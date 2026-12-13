// Owner: Abdelouafi.
// The score sheet: one row per move number, newest always in view.
import { useEffect, useRef } from "react";

export default function MoveHistory({ history }) {
  const listRef = useRef(null);
  const rows = [];
  for (let i = 0; i < history.length; i += 2) {
    rows.push({ number: i / 2 + 1, white: history[i]?.san, black: history[i + 1]?.san });
  }

  useEffect(() => {
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [history.length]);

  return (
    <section className="moves">
      <h2>Moves</h2>
      <ol ref={listRef} tabIndex={0} aria-label="Moves played">
        {rows.map((row, i) => (
          <li key={row.number} className={i === rows.length - 1 ? "is-latest" : ""}>
            <span className="move-number">{row.number}</span>
            <span>{row.white}</span>
            <span>{row.black ?? ""}</span>
          </li>
        ))}
        {rows.length === 0 && <li className="moves-empty">The first move will appear here.</li>}
      </ol>
    </section>
  );
}
