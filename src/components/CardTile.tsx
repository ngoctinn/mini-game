import { memo } from 'react';
import { Check, X } from 'lucide-react';
import { CARD_BACK_IMAGE } from '../data/cards';
import type { GameCard } from '../types/game';

interface CardTileProps {
  card: GameCard;
  isMismatch: boolean;
  onFlip: (uid: string) => void;
}

export const CardTile = memo(function CardTile({
  card,
  isMismatch,
  onFlip,
}: CardTileProps) {
  const flipped = card.isFlipped || card.isMatched;

  return (
    <button
      type="button"
      onClick={() => onFlip(card.uid)}
      disabled={flipped}
      aria-label={flipped ? card.label : 'Thẻ úp'}
      aria-pressed={flipped}
      className={`card-perspective aspect-square w-full h-full min-h-[44px] cursor-pointer disabled:cursor-default focus-visible:rounded-2xl ${
        isMismatch ? 'is-mismatch-shake' : ''
      }`}
    >
      <div className={`card-inner ${flipped ? 'is-flipped' : ''}`}>
        <div className="card-face card-face-back flex items-center justify-center bg-blue p-1.5">
          <img
            src={CARD_BACK_IMAGE}
            alt=""
            decoding="async"
            className="h-full w-full object-contain select-none pointer-events-none"
            draggable={false}
          />
        </div>

        <div
          className={`card-face card-face-front flex flex-col items-center justify-center p-1.5 ${
            card.isMatched ? 'is-matched' : ''
          } ${isMismatch ? 'is-mismatch' : ''}`}
        >
          <img
            src={card.image}
            alt={card.label}
            decoding="async"
            className="h-full w-full object-contain select-none pointer-events-none"
            draggable={false}
          />
          {card.isMatched && (
            <span
              aria-hidden="true"
              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full border border-ink bg-jade text-surface shadow-xs"
            >
              <Check className="h-3 w-3 stroke-[3]" />
            </span>
          )}
          {isMismatch && (
            <span
              aria-hidden="true"
              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full border border-ink bg-coral text-surface shadow-xs"
            >
              <X className="h-3 w-3 stroke-[3]" />
            </span>
          )}
        </div>
      </div>
    </button>
  );
});
