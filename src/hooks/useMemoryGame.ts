import { useCallback, useEffect, useRef, useState } from 'react';
import { CARD_BACK_IMAGE, CARD_DECK, PAIR_COUNT } from '../data/cards';
import { finishAttempt, startAttempt } from '../services/api';
import type {
  ActiveSession,
  FinishAttemptResponse,
  GameCard,
  PlayerInfo,
} from '../types/game';
import { createShuffledDeck, preloadImages } from '../utils/shuffle';

const SESSION_KEY = 'pv_memory_active_session_v1';

export type GamePhase = 'entry' | 'playing' | 'submitting' | 'result';

function saveSession(session: ActiveSession | null): void {
  if (!session) {
    localStorage.removeItem(SESSION_KEY);
    return;
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function loadSession(): ActiveSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ActiveSession;
  } catch {
    return null;
  }
}

export function useMemoryGame() {
  const [phase, setPhase] = useState<GamePhase>('entry');
  const [player, setPlayer] = useState<PlayerInfo | null>(null);
  const [cards, setCards] = useState<GameCard[]>([]);
  const [flips, setFlips] = useState(0);
  const [attemptNo, setAttemptNo] = useState(1);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [mismatchIds, setMismatchIds] = useState<string[]>([]);
  const [result, setResult] = useState<FinishAttemptResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  const sessionRef = useRef<ActiveSession | null>(null);
  const selectedUidsRef = useRef<string[]>([]);
  const lockBoardRef = useRef(false);

  // Preload toàn bộ ảnh thẻ ngay khi mở trang để không chờ khi bấm Bắt đầu
  useEffect(() => {
    preloadImages([CARD_BACK_IMAGE, ...CARD_DECK.map((c) => c.image)]);
  }, []);

  // Khôi phục phiên đang chơi nếu người chơi F5
  useEffect(() => {
    const saved = loadSession();
    if (saved && saved.cards.length === PAIR_COUNT * 2) {
      sessionRef.current = saved;
      setPlayer(saved.player);
      setCards(saved.cards);
      setFlips(saved.flips);
      setAttemptNo(saved.attemptNo);
      setElapsedMs(Math.max(0, Date.now() - new Date(saved.startedAt).getTime()));
      setPhase('playing');
    }
  }, []);

  // Đồng hồ đếm thời gian dựa trên startedAt từ server
  useEffect(() => {
    if (phase !== 'playing' || !sessionRef.current) return;
    const startedAtMs = new Date(sessionRef.current.startedAt).getTime();

    const interval = window.setInterval(() => {
      setElapsedMs(Math.max(0, Date.now() - startedAtMs));
    }, 100);

    return () => window.clearInterval(interval);
  }, [phase]);

  const startNewGame = useCallback(async (info: PlayerInfo) => {
    setError(null);
    setIsStarting(true);

    try {
      const res = await startAttempt(info.phone, info.fullName, info.company);

      if (!res.ok || !res.attemptId || !res.sessionToken || !res.startedAt) {
        const isOutOfTurns = res.error === 'OUT_OF_TURNS';
        if (!isOutOfTurns) {
          setError(res.message || 'Không thể bắt đầu lượt chơi.');
        }
        setIsStarting(false);
        return { ok: false, outOfTurns: isOutOfTurns };
      }

      const deck = createShuffledDeck(CARD_DECK);
      const newSession: ActiveSession = {
        attemptId: res.attemptId,
        attemptNo: res.attemptNo || 1,
        sessionToken: res.sessionToken,
        startedAt: res.startedAt,
        player: info,
        cards: deck,
        flips: 0,
      };

      sessionRef.current = newSession;
      selectedUidsRef.current = [];
      lockBoardRef.current = false;
      saveSession(newSession);

      setPlayer(info);
      setCards(deck);
      setFlips(0);
      setAttemptNo(newSession.attemptNo);
      setElapsedMs(0);
      setMismatchIds([]);
      setResult(null);
      setPhase('playing');
      setIsStarting(false);
      return { ok: true };
    } catch {
      setError('Lỗi kết nối máy chủ. Vui lòng thử lại.');
      setIsStarting(false);
      return { ok: false };
    }
  }, []);

  const flipCard = useCallback(
    (uid: string) => {
      if (phase !== 'playing' || lockBoardRef.current || !sessionRef.current) return;

      const target = cards.find((c) => c.uid === uid);
      if (!target || target.isFlipped || target.isMatched) return;

      const updatedCards = cards.map((c) =>
        c.uid === uid ? { ...c, isFlipped: true } : c
      );
      setCards(updatedCards);

      const nextSelected = [...selectedUidsRef.current, uid];
      selectedUidsRef.current = nextSelected;

      if (nextSelected.length < 2) {
        const updatedSession = { ...sessionRef.current, cards: updatedCards };
        sessionRef.current = updatedSession;
        saveSession(updatedSession);
        return;
      }

      // Đủ 2 thẻ: tăng số lần lật (1 cặp = 1 lần lật)
      const nextFlips = flips + 1;
      setFlips(nextFlips);
      lockBoardRef.current = true;

      const [firstUid, secondUid] = nextSelected;
      const firstCard = updatedCards.find((c) => c.uid === firstUid)!;
      const secondCard = updatedCards.find((c) => c.uid === secondUid)!;

      if (firstCard.pairId === secondCard.pairId) {
        const matchedCards = updatedCards.map((c) =>
          c.uid === firstUid || c.uid === secondUid ? { ...c, isMatched: true } : c
        );
        setCards(matchedCards);
        selectedUidsRef.current = [];
        lockBoardRef.current = false;

        const updatedSession = {
          ...sessionRef.current,
          cards: matchedCards,
          flips: nextFlips,
        };
        sessionRef.current = updatedSession;
        saveSession(updatedSession);

        // Kiểm tra hoàn thành toàn bộ cặp thẻ
        const allMatched = matchedCards.every((c) => c.isMatched);
        if (allMatched) {
          setPhase('submitting');
          finishAttempt(
            updatedSession.attemptId,
            updatedSession.sessionToken,
            nextFlips
          )
            .then((finishRes) => {
              saveSession(null);
              sessionRef.current = null;
              setResult(finishRes);
              setPhase('result');
            })
            .catch(() => {
              setError('Đã hoàn thành nhưng không lưu được kết quả. Vui lòng thử lại.');
              setPhase('result');
            });
        }
      } else {
        setMismatchIds([firstUid, secondUid]);
        window.setTimeout(() => {
          setCards((prev) => {
            const resetCards = prev.map((c) =>
              c.uid === firstUid || c.uid === secondUid
                ? { ...c, isFlipped: false }
                : c
            );
            if (sessionRef.current) {
              const updatedSession = {
                ...sessionRef.current,
                cards: resetCards,
                flips: nextFlips,
              };
              sessionRef.current = updatedSession;
              saveSession(updatedSession);
            }
            return resetCards;
          });
          setMismatchIds([]);
          selectedUidsRef.current = [];
          lockBoardRef.current = false;
        }, 680);
      }
    },
    [cards, flips, phase]
  );

  const resetToEntry = useCallback(() => {
    saveSession(null);
    sessionRef.current = null;
    selectedUidsRef.current = [];
    lockBoardRef.current = false;
    setPhase('entry');
    setResult(null);
    setError(null);
  }, []);

  const matchedPairs = cards.filter((c) => c.isMatched).length / 2;

  return {
    phase,
    player,
    cards,
    flips,
    attemptNo,
    elapsedMs,
    matchedPairs,
    totalPairs: PAIR_COUNT,
    mismatchIds,
    result,
    error,
    isStarting,
    startNewGame,
    flipCard,
    resetToEntry,
  };
}
