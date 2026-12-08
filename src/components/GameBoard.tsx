import type { GameCard } from '../types/game';
import { CardTile } from './CardTile';
import { GameHud } from './GameHud';

interface GameBoardProps {
  playerName: string;
  attemptNo: number;
  elapsedMs: number;
  flips: number;
  matchedPairs: number;
  totalPairs: number;
  cards: GameCard[];
  mismatchIds: string[];
  isSubmitting: boolean;
  onFlip: (uid: string) => void;
}

export function GameBoard({
  playerName,
  attemptNo,
  elapsedMs,
  flips,
  matchedPairs,
  totalPairs,
  cards,
  mismatchIds,
  isSubmitting,
  onFlip,
}: GameBoardProps) {
  return (
    <section className="mx-auto max-w-[960px] px-4 py-4 sm:px-6 sm:py-6">
      <GameHud
        playerName={playerName}
        attemptNo={attemptNo}
        elapsedMs={elapsedMs}
        flips={flips}
        matchedPairs={matchedPairs}
        totalPairs={totalPairs}
      />

      <div className="relative mx-auto max-w-[660px]">
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 sm:gap-3">
          {cards.map((card) => (
            <CardTile
              key={card.uid}
              card={card}
              isMismatch={mismatchIds.includes(card.uid)}
              onFlip={onFlip}
            />
          ))}
        </div>

        {isSubmitting && (
          <div className="mt-4 rounded-2xl border-2 border-ink bg-lime px-4 py-3 text-center text-sm font-semibold">
            Hoàn thành! Đang lưu kết quả lên hệ thống...
          </div>
        )}
      </div>
    </section>
  );
}
