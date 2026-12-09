import { useEffect, useState } from 'react';
import { AlertTriangle, Gamepad2, Trophy } from 'lucide-react';
import { EntryForm } from './components/EntryForm';
import { GameBoard } from './components/GameBoard';
import { Leaderboard } from './components/Leaderboard';
import { GameLoadingOverlay, SplashLoader } from './components/LoadingScreen';
import { ResultPanel } from './components/ResultPanel';
import { CARD_BACK_IMAGE, CARD_DECK } from './data/cards';
import { useMemoryGame } from './hooks/useMemoryGame';
import { IS_DEMO_MODE } from './services/api';
import { preloadImages } from './utils/shuffle';

export function App() {
  const [activeTab, setActiveTab] = useState<'game' | 'leaderboard'>('game');
  const [showExitModal, setShowExitModal] = useState(false);

  // Trạng thái màn hình Splash Loading lúc vào game
  const [bootProgress, setBootProgress] = useState(12);
  const [isBooting, setIsBooting] = useState(true);
  const [isSplashExiting, setIsSplashExiting] = useState(false);

  const game = useMemoryGame();

  useEffect(() => {
    let cancelled = false;
    const minDisplayMs = 420;
    const startedAt = performance.now();

    const imageUrls = ['/logo.png', CARD_BACK_IMAGE, ...CARD_DECK.map((c) => c.image)];
    const imagesReady = preloadImages(imageUrls, (loaded, total) => {
      if (cancelled) return;
      const pct = 15 + Math.round((loaded / total) * 75);
      setBootProgress(pct);
    });

    const fontsReady =
      typeof document !== 'undefined' && 'fonts' in document
        ? document.fonts.ready.catch(() => undefined)
        : Promise.resolve();

    Promise.all([imagesReady, fontsReady]).then(() => {
      if (cancelled) return;
      setBootProgress(100);
      const elapsed = performance.now() - startedAt;
      const remaining = Math.max(0, minDisplayMs - elapsed);

      window.setTimeout(() => {
        if (cancelled) return;
        setIsSplashExiting(true);
        window.setTimeout(() => {
          if (!cancelled) setIsBooting(false);
        }, 280);
      }, remaining);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const isInGameView =
    game.phase === 'playing' ||
    game.phase === 'submitting' ||
    game.phase === 'submit_error';

  function handleConfirmExit() {
    setShowExitModal(false);
    game.resetToEntry();
    setActiveTab('game');
  }

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-canvas">
      {isBooting && <SplashLoader progress={bootProgress} exiting={isSplashExiting} />}

      {/* Top bar gọn bên trong khung game, ẩn hoàn toàn khi đang chơi để dành 100% viewport cho bàn thẻ */}
      {!isInGameView && (
        <header className="shrink-0 w-full px-4 pt-3 pb-1 sm:px-6 sm:pt-4">
          <div className="mx-auto flex max-w-[920px] items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-surface px-3.5 py-2 shadow-[var(--shadow-hard-sm)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setActiveTab('game')}
                aria-label="Về màn hình chính Phồn Vinh Technology"
                className="flex items-center rounded-lg p-0.5 cursor-pointer"
              >
                <img
                  src="/logo.png"
                  alt="Phồn Vinh Technology"
                  className="h-7 w-auto object-contain sm:h-8"
                />
              </button>
              {IS_DEMO_MODE && (
                <span className="hidden sm:inline-flex items-center rounded-full border-2 border-ink bg-citrine px-2.5 py-0.5 text-xs font-bold text-ink">
                  Chế độ Demo
                </span>
              )}
            </div>

            <nav aria-label="Điều hướng chính" className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('game')}
                className={
                  activeTab === 'game'
                    ? 'brut-btn-brand !min-h-[38px] !px-3.5 text-xs sm:text-sm'
                    : 'brut-btn-outline !min-h-[38px] !px-3.5 text-xs sm:text-sm'
                }
              >
                <Gamepad2 className="h-4 w-4 shrink-0" />
                <span>Chơi ngay</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('leaderboard')}
                className={
                  activeTab === 'leaderboard'
                    ? 'brut-btn-dark !min-h-[38px] !px-3.5 text-xs sm:text-sm'
                    : 'brut-btn-outline !min-h-[38px] !px-3.5 text-xs sm:text-sm'
                }
              >
                <Trophy className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Bảng xếp hạng</span>
                <span className="sm:hidden">Xếp hạng</span>
              </button>
            </nav>
          </div>
        </header>
      )}

      <main className="flex-1 min-h-0 w-full overflow-hidden">
        {activeTab === 'leaderboard' && !isInGameView ? (
          <Leaderboard highlightPhone={game.player?.phone} />
        ) : game.phase === 'entry' ? (
          <div className="h-full w-full overflow-y-auto flex items-center justify-center">
            <EntryForm
              onStart={game.startNewGame}
              isStarting={game.isStarting}
              serverError={game.error}
              onOpenLeaderboard={() => setActiveTab('leaderboard')}
            />
          </div>
        ) : isInGameView ? (
          <GameBoard
            playerName={game.player?.fullName || ''}
            attemptNo={game.attemptNo}
            startedAt={game.startedAt}
            flips={game.flips}
            matchedPairs={game.matchedPairs}
            totalPairs={game.totalPairs}
            cards={game.cards}
            mismatchIds={game.mismatchIds}
            isSubmitting={game.phase === 'submitting'}
            submitError={game.phase === 'submit_error' ? game.error : null}
            onFlip={game.flipCard}
            onRetrySubmit={game.retrySubmit}
            onRequestExit={() => setShowExitModal(true)}
          />
        ) : game.result && game.player ? (
          <div className="h-full w-full overflow-y-auto flex items-center justify-center">
            <ResultPanel
              player={game.player}
              result={game.result}
              isStarting={game.isStarting}
              onPlayAgain={() => game.startNewGame(game.player!)}
              onOpenLeaderboard={() => setActiveTab('leaderboard')}
              onReset={game.resetToEntry}
            />
          </div>
        ) : null}
      </main>

      {/* Loading chuyển cảnh khi gọi API tạo lượt hoặc lưu kết quả */}
      {game.isStarting && (
        <GameLoadingOverlay
          title="Đang tạo bàn chơi..."
          subtitle="Hệ thống đang kiểm tra lượt và xáo trộn 20 thẻ hình."
        />
      )}

      {game.phase === 'submitting' && (
        <GameLoadingOverlay
          title="Hoàn thành xuất sắc!"
          subtitle="Đang lưu thành tích và tính thứ hạng của bạn..."
        />
      )}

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
    </div>
  );
}

export default App;
