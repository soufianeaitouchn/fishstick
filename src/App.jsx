// Owner: Abdelouafi.
import ChessBoard from "./components/ChessBoard";
import GameSetup from "./components/GameSetup";
import GameControls from "./components/GameControls";
import MoveHistory from "./components/MoveHistory";
import AnalysisPanel from "./components/AnalysisPanel";
import BotChat from "./components/BotChat";
import { useChessGame } from "./hooks/useChessGame";

export default function App() {
  const game = useChessGame();
  const { settings, status, isBotTurn } = game;
  const isBotGame = settings.mode === "bot";
  const humanCanMove = !status.isGameOver && !isBotTurn;

  return (
    <main className="app">
      <h1>Fishstick</h1>
      <GameSetup settings={settings} onStart={game.newGame} disabled={isBotTurn} />
      <div className="layout">
        <ChessBoard
          fen={game.fen}
          onMove={game.makeMove}
          canMove={humanCanMove}
          sideToMove={status.turn}
          inCheck={status.isCheck}
          lastMove={game.lastMove}
          orientation={isBotGame && settings.humanColor === "b" ? "black" : "white"}
        />
        <aside className="sidebar">
          <BotChat
            enabled={settings.trashTalk}
            isBotGame={isBotGame}
            isBotTurn={isBotTurn}
            status={status}
            botColor={game.botColor}
            history={game.history}
            botResults={game.botResults}
          />
          <GameControls
            status={status}
            settings={settings}
            isBotTurn={isBotTurn}
            onNewGame={() => game.newGame()}
            onUndo={game.undo}
            canUndo={game.canUndo}
          />
          <AnalysisPanel
            result={game.lastBotResult}
            results={game.botResults}
            timeLimitMs={settings.timeLimitMs}
            isBotGame={isBotGame}
          />
          <MoveHistory history={game.history} />
        </aside>
      </div>
    </main>
  );
}
