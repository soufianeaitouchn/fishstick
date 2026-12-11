// Owner: Abdelouafi.
// Moves played so far, one row per move number.
export default function MoveHistory({ history }) {
  const rows = [];
  for (let i = 0; i < history.length; i += 2) {
    rows.push({ number: i / 2 + 1, white: history[i]?.san, black: history[i + 1]?.san });
  }

  return (
    <section className="panel">
      <h2>Moves</h2>
      {rows.length === 0 ? (
        <p className="muted">No moves yet.</p>
      ) : (
        <ol className="history">
          {rows.map((row) => (
            <li key={row.number}>
              <span className="move-number">{row.number}.</span>
              <span>{row.white}</span>
              <span>{row.black ?? ""}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
