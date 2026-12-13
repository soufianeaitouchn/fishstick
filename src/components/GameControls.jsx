// Owner: Abdelouafi.
// Everything you can do to the game itself. Settings live in the start menu.
export default function GameControls({ isGameOver, hasBot, isBotTurn, canUndo, paused, onPause, onUndo, onRestart, onFlip }) {
  return (
    <div className="controls">
      <button type="button" onClick={onFlip}>
        Flip board
      </button>
      {hasBot && !isGameOver && (
        <button type="button" onClick={() => onPause(!paused)} disabled={!paused && !isBotTurn}>
          {paused ? "Resume" : "Pause"}
        </button>
      )}
      {onUndo && (
        <button type="button" onClick={onUndo} disabled={!canUndo}>
          Undo
        </button>
      )}
      <button type="button" className={isGameOver ? "primary" : ""} onClick={onRestart}>
        {isGameOver ? "Play again" : "Restart"}
      </button>
    </div>
  );
}
