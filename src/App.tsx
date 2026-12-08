import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { EntryForm } from './components/EntryForm';
import { GameBoard } from './components/GameBoard';
import { Leaderboard } from './components/Leaderboard';
import { Navbar } from './components/Navbar';
import { ResultPanel } from './components/ResultPanel';
import { useMemoryGame } from './hooks/useMemoryGame';

export function App() {
  const [activeTab, setActiveTab] = useState<'game' | 'leaderboard'>('game');
  const [showExitModal, setShowExitModal] = useState(false);
  const game = useMemoryGame();

  const isPlaying = game.phase === 'playing' || game.phase === 'submitting';

  function handleLogoClick() {
    if (isPlaying) {
      setShowExitModal(true);
    } else {
      setActiveTab('game');
    }
  }

  function handleConfirmExit() {
    setShowExitModal(false);
    game.resetToEntry();
    setActiveTab('game');
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        onLogoClick={handleLogoClick}
        onRequestExit={() => setShowExitModal(true)}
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

      {showExitModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 px-4"
        >
          <div className="brut-panel w-full max-w-[420px] p-6 space-y-5">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-coral text-surface">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h2 id="exit-modal-title" className="text-xl">
                  Thoát lượt chơi hiện tại?
                </h2>
                <p className="mt-1 text-sm text-muted leading-relaxed">
                  Nếu thoát lúc này, bạn sẽ <strong>mất lượt chơi hiện tại</strong> và không thể hoàn tác.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowExitModal(false)}
                className="brut-btn-outline text-sm"
              >
                Tiếp tục chơi
              </button>
              <button
                type="button"
                onClick={handleConfirmExit}
                className="brut-btn-dark text-sm"
              >
                Xác nhận thoát
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="border-t-2 border-ink bg-surface py-4 text-center text-xs text-muted">
        Phồn Vinh Technology — Thử thách Lật Thẻ
      </footer>
    </div>
  );
}

export default App;
