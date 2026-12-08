import { useState } from 'react';
import { EntryForm } from './components/EntryForm';
import { GameBoard } from './components/GameBoard';
import { Leaderboard } from './components/Leaderboard';
import { Navbar } from './components/Navbar';
import { ResultPanel } from './components/ResultPanel';
import { useMemoryGame } from './hooks/useMemoryGame';

export function App() {
  const [activeTab, setActiveTab] = useState<'game' | 'leaderboard'>('game');
  const game = useMemoryGame();

  const isPlaying = game.phase === 'playing' || game.phase === 'submitting';

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        isPlaying={isPlaying}
      />

      <main className="flex-1">
        {activeTab === 'leaderboard' && !isPlaying ? (
          <Leaderboard highlightPhone={game.player?.phone} />
        ) : game.phase === 'entry' ? (
          <EntryForm
            onStart={game.startNewGame}
            isStarting={game.isStarting}
            serverError={game.error}
            onOpenLeaderboard={() => setActiveTab('leaderboard')}
          />
        ) : game.phase === 'playing' || game.phase === 'submitting' ? (
          <GameBoard
            playerName={game.player?.fullName || ''}
            attemptNo={game.attemptNo}
            elapsedMs={game.elapsedMs}
            flips={game.flips}
            matchedPairs={game.matchedPairs}
            totalPairs={game.totalPairs}
            cards={game.cards}
            mismatchIds={game.mismatchIds}
            isSubmitting={game.phase === 'submitting'}
            onFlip={game.flipCard}
          />
        ) : game.result && game.player ? (
          <ResultPanel
            player={game.player}
            result={game.result}
            isStarting={game.isStarting}
            onPlayAgain={() => game.startNewGame(game.player!)}
            onOpenLeaderboard={() => setActiveTab('leaderboard')}
            onReset={game.resetToEntry}
          />
        ) : null}
      </main>

      <footer className="border-t-2 border-ink bg-surface py-4 text-center text-xs text-muted">
        Phồn Vinh Technology — Thử thách Lật Thẻ
      </footer>
    </div>
  );
}

export default App;
