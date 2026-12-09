import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CARD_DECK, PAIR_COUNT } from '../data/cards';
import { finishAttempt, startAttempt } from '../services/api';
import type {
  ActiveSession,
  FinishAttemptResponse,
  GameCard,
  PlayerInfo,
} from '../types/game';
import { createShuffledDeck } from '../utils/shuffle';

const SESSION_KEY = 'pv_memory_active_session_v1';

export type GamePhase = 'entry' | 'playing' | 'submitting' | 'submit_error' | 'result';

function saveSession(session: ActiveSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(SESSION_KEY);
      return;
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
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
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [mismatchIds, setMismatchIds] = useState<string[]>([]);
  const [result, setResult] = useState<FinishAttemptResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  const sessionRef = useRef<ActiveSession | null>(null);
  const cardsRef = useRef<GameCard[]>([]);
  const flipsRef = useRef(0);
  const phaseRef = useRef<GamePhase>('entry');
  const selectedUidsRef = useRef<string[]>([]);
  const lockBoardRef = useRef(false);
  const mismatchTimerRef = useRef<number | null>(null);

  // Đồng bộ ref để callback flipCard giữ nguyên reference, tránh re-render 20 CardTile
  cardsRef.current = cards;
  flipsRef.current = flips;
  phaseRef.current = phase;

  const clearMismatchTimer = useCallback(() => {
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
  }, []);

  // Khôi phục phiên đang chơi nếu người chơi F5
  useEffect(() => {
    const saved = loadSession();
    if (saved && saved.cards.length === PAIR_COUNT * 2) {
      // Nếu có thẻ đang lật dở chưa khớp, úp lại để tránh kẹt trạng thái
      const sanitizedCards = saved.cards.map((c) =>
        c.isMatched ? c : { ...c, isFlipped: false }
      );
      const restoredSession = { ...saved, cards: sanitizedCards };
      sessionRef.current = restoredSession;
      setPlayer(restoredSession.player);
      setCards(sanitizedCards);
      setFlips(restoredSession.flips);
      setAttemptNo(restoredSession.attemptNo);
      setStartedAt(restoredSession.startedAt);
      setPhase('playing');
    }

    return () => {
      clearMismatchTimer();
    };
  }, [clearMismatchTimer]);

  const submitCurrentSession = useCallback(async (session: ActiveSession, finalFlips: number) => {
    setPhase('submitting');
    setError(null);

    try {
      const finishRes = await finishAttempt(
        session.attemptId,
        session.sessionToken,
        finalFlips
      );

      if (!finishRes.ok) {
        setError(finishRes.message || 'Không lưu được kết quả. Vui lòng thử gửi lại.');
        setPhase('submit_error');
        return;
      }

      saveSession(null);
      sessionRef.current = null;
      setResult(finishRes);
      setPhase('result');
    } catch {
      setError('Mất kết nối khi lưu kết quả. Bấm thử lại để lưu thành tích của bạn.');
      setPhase('submit_error');
    }
  }, []);

  const retrySubmit = useCallback(() => {
    if (!sessionRef.current) return;
    void submitCurrentSession(sessionRef.current, flipsRef.current);
  }, [submitCurrentSession]);

  const startNewGame = useCallback(async (info: PlayerInfo) => {
    clearMismatchTimer();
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
      setStartedAt(newSession.startedAt);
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
  }, [clearMismatchTimer]);

  const flipCard = useCallback(
    (uid: string) => {
      if (phaseRef.current !== 'playing' || lockBoardRef.current || !sessionRef.current) return;

      const currentCards = cardsRef.current;
      const target = currentCards.find((c) => c.uid === uid);
      if (!target || target.isFlipped || target.isMatched) return;

      const updatedCards = currentCards.map((c) =>
        c.uid === uid ? { ...c, isFlipped: true } : c
      );
      setCards(updatedCards);

      const nextSelected = [...selectedUidsRef.current, uid];
      selectedUidsRef.current = nextSelected;

      // Chưa đủ 2 thẻ: không cần ghi localStorage ngay để tránh lag I/O mỗi cú click
      if (nextSelected.length < 2) {
        return;
      }

      const nextFlips = flipsRef.current + 1;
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

        const updatedSession: ActiveSession = {
          ...sessionRef.current,
          cards: matchedCards,
          flips: nextFlips,
        };
        sessionRef.current = updatedSession;
        saveSession(updatedSession);

        const allMatched = matchedCards.every((c) => c.isMatched);
        if (allMatched) {
          void submitCurrentSession(updatedSession, nextFlips);
        }
      } else {
        setMismatchIds([firstUid, secondUid]);
        mismatchTimerRef.current = window.setTimeout(() => {
          mismatchTimerRef.current = null;
          setCards((prev) => {
            const resetCards = prev.map((c) =>
              c.uid === firstUid || c.uid === secondUid
                ? { ...c, isFlipped: false }
                : c
            );
            if (sessionRef.current) {
              const updatedSession: ActiveSession = {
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
        }, 620);
      }
    },
    [submitCurrentSession]
  );

  const resetToEntry = useCallback(() => {
    clearMismatchTimer();
    saveSession(null);
    sessionRef.current = null;
    selectedUidsRef.current = [];
    lockBoardRef.current = false;
    setStartedAt(null);
    setMismatchIds([]);
    setPhase('entry');
    setResult(null);
    setError(null);
  }, [clearMismatchTimer]);

  const matchedPairs = useMemo(
    () => cards.reduce((acc, c) => (c.isMatched ? acc + 1 : acc), 0) / 2,
    [cards]
  );

  return {
    phase,
    player,
    cards,
    flips,
    attemptNo,
    startedAt,
    matchedPairs,
    totalPairs: PAIR_COUNT,
    mismatchIds,
    result,
    error,
    isStarting,
    startNewGame,
    flipCard,
    retrySubmit,
    resetToEntry,
  };
}
