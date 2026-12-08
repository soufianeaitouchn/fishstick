// Owner: Abdelouafi.
import ChessBoard from "./components/ChessBoard";
import GameSetup from "./components/GameSetup";
import GameControls from "./components/GameControls";
import MoveHistory from "./components/MoveHistory";
import AnalysisPanel from "./components/AnalysisPanel";
import { useChessGame } from "./hooks/useChessGame";

export default function App() {
  const game = useChessGame();

  return (
    <main className="app">
      <h1>Fishstick</h1>
      <GameSetup />
      <div className="layout">
        <ChessBoard fen={game.fen} />
        <aside className="sidebar">
          <GameControls />
          <MoveHistory />
          <AnalysisPanel />
        </aside>
      </div>
    </main>
  );
}
