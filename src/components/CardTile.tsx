import { CARD_BACK_IMAGE } from '../data/cards';
import type { GameCard } from '../types/game';

interface CardTileProps {
  card: GameCard;
  isMismatch: boolean;
  onFlip: (uid: string) => void;
}

export function CardTile({ card, isMismatch, onFlip }: CardTileProps) {
  const flipped = card.isFlipped || card.isMatched;

  return (
    <button
      type="button"
      onClick={() => onFlip(card.uid)}
      disabled={flipped}
      aria-label={flipped ? card.label : 'Thẻ úp'}
      aria-pressed={flipped}
      className="card-perspective aspect-square w-full min-h-[44px] cursor-pointer disabled:cursor-default focus-visible:rounded-2xl"
    >
      <div className={`card-inner ${flipped ? 'is-flipped' : ''}`}>
        <div className="card-face card-face-back flex items-center justify-center bg-blue p-1.5">
          <img
            src={CARD_BACK_IMAGE}
            alt=""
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
            className="h-full w-full object-contain select-none pointer-events-none"
            draggable={false}
          />
        </div>
      </div>
    </button>
  );
}
