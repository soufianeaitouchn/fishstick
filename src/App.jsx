// Owner: Abdelouafi.
import { useEffect, useState } from "react";
import StartMenu from "./components/StartMenu";
import ChessBoard from "./components/ChessBoard";
import PlayerBar from "./components/PlayerBar";
import ThinkingPanel from "./components/ThinkingPanel";
import GameControls from "./components/GameControls";
import MoveHistory from "./components/MoveHistory";
import AnalysisPanel from "./components/AnalysisPanel";
import { useChessGame } from "./hooks/useChessGame";
import { getPlayer } from "./utils/players";

export default function App() {
  const [screen, setScreen] = useState("menu"); // "menu" | "game"
  const [orientation, setOrientation] = useState("white");
  const [showThinking, setShowThinking] = useState(true);
  const [speed, setSpeed] = useState("normal");
  const game = useChessGame({ active: screen === "game", showThinking, speed });
  const { settings, status, turn, isBotTurn } = game;

  useEffect(() => {
    window.scrollTo(0, 0); // no implicit return: newer browsers return a promise here
  }, [screen]);

  if (screen === "menu") {
    return (
      <StartMenu
        settings={settings}
        onStart={(next) => {
          game.newGame(next);
          setOrientation(next.mode === "bot" && next.humanColor === "b" ? "black" : "white");
          setScreen("game");
        }}
        onResume={game.hasGame && !status.isGameOver ? () => setScreen("game") : null}
      />
    );
  }

  const [top, bottom] = orientation === "white" ? ["b", "w"] : ["w", "b"];
  const players = { w: getPlayer(settings, "w"), b: getPlayer(settings, "b") };
  const bot = [players[status.turn], players.w, players.b].find((player) => player.type === "bot");
  const replay = turn?.phase === "replaying" && showThinking ? turn : null;

  const playerBar = (color) => (
    <PlayerBar
      key={color}
      player={players[color]}
      color={color}
      status={status}
      history={game.history}
      botResults={game.botResults}
      trashTalk={settings.trashTalk}
      isPaused={game.paused}
    />
  );

  return (
    <main className="game">
      <div className="table">
        {playerBar(top)}
        <ChessBoard
          fen={game.fen}
          onMove={game.makeMove}
          canMove={!status.isGameOver && !isBotTurn}
          sideToMove={status.turn}
          inCheck={status.isCheck}
          lastMove={game.lastMove}
          orientation={orientation}
          thought={replay && { storyboard: replay.storyboard, frame: replay.storyboard.frames[replay.index] }}
        />
        {playerBar(bottom)}
      </div>

      <aside className="sheet">
        <header className="sheet-header">
          <h1 className={status.isCheck && !status.isGameOver ? "is-check" : ""} role="status">
            {status.text}
          </h1>
          <button type="button" className="link" onClick={() => setScreen("menu")}>
            Menu
          </button>
        </header>

        {bot && (
          <ThinkingPanel
            turn={turn}
            lastThought={game.lastThought}
            algorithm={bot.algorithm}
            showThinking={showThinking}
            onShowThinking={setShowThinking}
            speed={speed}
            onSpeed={setSpeed}
            onSkip={game.skipReplay}
          />
        )}
        <MoveHistory history={game.history} />
        {bot && <AnalysisPanel settings={settings} botResults={game.botResults} />}
        <GameControls
          isGameOver={status.isGameOver}
          hasBot={Boolean(bot)}
          isBotTurn={isBotTurn}
          canUndo={game.canUndo}
          paused={game.paused}
          onPause={game.setPaused}
          onUndo={settings.mode === "bots" ? null : game.undo}
          onRestart={() => game.newGame()}
          onFlip={() => setOrientation(orientation === "white" ? "black" : "white")}
        />
      </aside>
    </main>
  );
}
