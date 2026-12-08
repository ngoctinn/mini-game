import { Clock, Layers, RotateCw } from 'lucide-react';
import { formatDuration } from '../utils/format';

interface GameHudProps {
  playerName: string;
  attemptNo: number;
  elapsedMs: number;
  flips: number;
  matchedPairs: number;
  totalPairs: number;
}

export function GameHud({
  playerName,
  attemptNo,
  elapsedMs,
  flips,
  matchedPairs,
  totalPairs,
}: GameHudProps) {
  return (
    <div className="mx-auto mb-4 max-w-[660px] rounded-2xl border-2 border-ink bg-surface px-3.5 py-2.5 shadow-[var(--shadow-hard-sm)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="truncate text-sm font-semibold max-w-[140px] sm:max-w-[200px]">
            {playerName}
          </span>
          <span className="inline-flex items-center rounded-full border-2 border-ink bg-citrine px-2 py-0.5 text-xs font-bold tabular-nums">
            Lượt {attemptNo}/2
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 text-sm font-semibold">
          <div className="flex items-center gap-1.5" title="Thời gian">
            <Clock className="h-4 w-4 text-muted" />
            <span className="tabular-nums">{formatDuration(elapsedMs)}</span>
          </div>

          <div className="flex items-center gap-1.5" title="Số lần lật">
            <RotateCw className="h-4 w-4 text-muted" />
            <span className="tabular-nums">{flips}</span>
          </div>

          <div className="flex items-center gap-1.5" title="Số cặp đã tìm">
            <Layers className="h-4 w-4 text-muted" />
            <span className="tabular-nums">
              {matchedPairs}/{totalPairs}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
