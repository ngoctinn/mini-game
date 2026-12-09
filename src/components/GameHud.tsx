import { memo, useEffect, useState } from 'react';
import { Clock, Layers, LogOut, RotateCw } from 'lucide-react';
import { formatDuration } from '../utils/format';

interface GameTimerProps {
  startedAt: string | null;
  paused: boolean;
}

const GameTimer = memo(function GameTimer({ startedAt, paused }: GameTimerProps) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!startedAt) {
      setElapsedMs(0);
      return;
    }

    const startMs = new Date(startedAt).getTime();
    setElapsedMs(Math.max(0, Date.now() - startMs));

    if (paused) return;

    const interval = window.setInterval(() => {
      setElapsedMs(Math.max(0, Date.now() - startMs));
    }, 100);

    return () => window.clearInterval(interval);
  }, [startedAt, paused]);

  return (
    <div className="flex items-center gap-1.5" title="Thời gian">
      <Clock className="h-4 w-4 text-muted shrink-0" />
      <span className="tabular-nums min-w-[54px]">{formatDuration(elapsedMs)}</span>
    </div>
  );
});

interface GameHudProps {
  playerName: string;
  attemptNo: number;
  startedAt: string | null;
  isPaused: boolean;
  flips: number;
  matchedPairs: number;
  totalPairs: number;
  onRequestExit: () => void;
}

export const GameHud = memo(function GameHud({
  playerName,
  attemptNo,
  startedAt,
  isPaused,
  flips,
  matchedPairs,
  totalPairs,
  onRequestExit,
}: GameHudProps) {
  return (
    <div className="w-full max-w-[680px] mx-auto shrink-0 rounded-2xl border-2 border-ink bg-surface px-3 py-2 sm:px-4 sm:py-2.5 shadow-[var(--shadow-hard-sm)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src="/logo.png"
            alt="Phồn Vinh"
            className="hidden sm:block h-6 w-auto object-contain shrink-0"
          />
          <span className="truncate text-sm font-bold max-w-[110px] sm:max-w-[160px]">
            {playerName}
          </span>
          <span className="inline-flex items-center rounded-full border-2 border-ink bg-citrine px-2 py-0.5 text-xs font-bold tabular-nums shrink-0">
            Lượt {attemptNo}/2
          </span>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-4 text-xs sm:text-sm font-semibold">
          <GameTimer startedAt={startedAt} paused={isPaused} />

          <div className="flex items-center gap-1" title="Số lần lật">
            <RotateCw className="h-4 w-4 text-muted shrink-0" />
            <span className="tabular-nums">{flips}</span>
          </div>

          <div className="flex items-center gap-1" title="Số cặp đã tìm">
            <Layers className="h-4 w-4 text-muted shrink-0" />
            <span className="tabular-nums">
              {matchedPairs}/{totalPairs}
            </span>
          </div>

          <button
            type="button"
            onClick={onRequestExit}
            title="Thoát lượt chơi"
            className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-surface-warm px-2.5 py-1 text-xs font-bold hover:bg-coral hover:text-surface transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Thoát</span>
          </button>
        </div>
      </div>
    </div>
  );
});
