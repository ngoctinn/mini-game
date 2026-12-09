import { AlertCircle, RefreshCw } from 'lucide-react';
import type { GameCard } from '../types/game';
import { CardTile } from './CardTile';
import { GameHud } from './GameHud';

interface GameBoardProps {
  playerName: string;
  attemptNo: number;
  startedAt: string | null;
  flips: number;
  matchedPairs: number;
  totalPairs: number;
  cards: GameCard[];
  mismatchIds: string[];
  isSubmitting: boolean;
  submitError: string | null;
  onFlip: (uid: string) => void;
  onRetrySubmit: () => void;
  onRequestExit: () => void;
}

export function GameBoard({
  playerName,
  attemptNo,
  startedAt,
  flips,
  matchedPairs,
  totalPairs,
  cards,
  mismatchIds,
  isSubmitting,
  submitError,
  onFlip,
  onRetrySubmit,
  onRequestExit,
}: GameBoardProps) {
  return (
    <section className="flex h-full w-full flex-col items-center justify-center gap-3 px-3 py-2 sm:px-5 sm:py-3 overflow-hidden">
      <GameHud
        playerName={playerName}
        attemptNo={attemptNo}
        startedAt={startedAt}
        isPaused={isSubmitting || Boolean(submitError)}
        flips={flips}
        matchedPairs={matchedPairs}
        totalPairs={totalPairs}
        onRequestExit={onRequestExit}
      />

      {submitError && (
        <div
          role="alert"
          className="w-full max-w-[680px] shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-ink bg-coral/15 px-4 py-2.5 text-sm font-semibold"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0 text-coral" />
            <span className="truncate">{submitError}</span>
          </div>
          <button
            type="button"
            onClick={onRetrySubmit}
            className="brut-btn-brand !min-h-[36px] !px-3.5 !py-1 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Gửi lại kết quả</span>
          </button>
        </div>
      )}

      {/* Khung lưới thẻ tự co giãn theo chiều cao viewport để không bao giờ bị cuộn dọc */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center">
        <div className="w-full max-w-[min(660px,calc((100dvh-116px)*1.25))] sm:max-w-[min(680px,calc((100dvh-124px)*1.25))]">
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 sm:gap-2.5">
            {cards.map((card) => (
              <CardTile
                key={card.uid}
                card={card}
                isMismatch={mismatchIds.includes(card.uid)}
                onFlip={onFlip}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
