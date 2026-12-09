import type { CardItem, GameCard } from '../types/game';

export function createShuffledDeck(items: CardItem[]): GameCard[] {
  const doubled: GameCard[] = [];

  for (const item of items) {
    doubled.push({
      uid: `${item.id}-a-${Math.random().toString(36).slice(2, 7)}`,
      pairId: item.id,
      label: item.label,
      image: item.image,
      isFlipped: false,
      isMatched: false,
    });
    doubled.push({
      uid: `${item.id}-b-${Math.random().toString(36).slice(2, 7)}`,
      pairId: item.id,
      label: item.label,
      image: item.image,
      isFlipped: false,
      isMatched: false,
    });
  }

  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }

  return doubled;
}

export function preloadImages(
  urls: string[],
  onProgress?: (loaded: number, total: number) => void
): Promise<void> {
  const total = urls.length;
  if (total === 0) {
    onProgress?.(1, 1);
    return Promise.resolve();
  }

  let loaded = 0;
  return Promise.all(
    urls.map(
      (url) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          const done = () => {
            loaded += 1;
            onProgress?.(loaded, total);
            resolve();
          };
          img.onload = done;
          img.onerror = done;
          img.src = url;
        })
    )
  ).then(() => undefined);
}
