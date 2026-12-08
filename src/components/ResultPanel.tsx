import { Award, Play, RotateCcw, Trophy } from 'lucide-react';
import type { FinishAttemptResponse, PlayerInfo } from '../types/game';
import { formatDuration } from '../utils/format';

interface ResultPanelProps {
  player: PlayerInfo;
  result: FinishAttemptResponse;
  isStarting: boolean;
  onPlayAgain: () => void;
  onOpenLeaderboard: () => void;
  onReset: () => void;
}

export function ResultPanel({
  player,
  result,
  isStarting,
  onPlayAgain,
  onOpenLeaderboard,
  onReset,
}: ResultPanelProps) {
  const canPlaySecondTurn = result.attemptsUsed < result.maxAttempts;

  return (
    <section className="mx-auto max-w-[640px] px-4 py-8 sm:px-6">
      <div className="brut-panel p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl sm:text-4xl">Hoàn thành lượt {result.attemptsUsed}/2</h1>
            <p className="mt-1 text-sm text-muted">
              {player.fullName} — {player.company}
            </p>
          </div>
          {result.rank !== null && (
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-lime px-4 py-1.5 text-sm font-bold tabular-nums">
              <Award className="h-4 w-4" />
              <span>Hạng #{result.rank}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="rounded-2xl border-2 border-ink bg-surface-warm p-4">
            <p className="text-xs font-medium text-muted">Thời gian lượt này</p>
            <p className="mt-1 text-2xl font-bold tabular-nums sm:text-3xl">
              {formatDuration(result.durationMs)}
            </p>
          </div>
          <div className="rounded-2xl border-2 border-ink bg-surface-warm p-4">
            <p className="text-xs font-medium text-muted">Số lần lật thẻ</p>
            <p className="mt-1 text-2xl font-bold tabular-nums sm:text-3xl">
              {result.flips}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border-2 border-ink bg-surface p-4 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold">Thành tích tốt nhất của bạn</span>
          <span className="text-base font-bold tabular-nums">
            {formatDuration(result.bestTimeMs)} ({result.bestFlips} lần lật)
          </span>
        </div>

        {!canPlaySecondTurn && (
          <div className="rounded-2xl border-2 border-ink bg-citrine px-4 py-3 text-sm font-semibold">
            Bạn đã hết lượt chơi. Cảm ơn bạn đã tham gia thử thách cùng Phồn Vinh Technology!
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          {canPlaySecondTurn && (
            <button
              type="button"
              onClick={onPlayAgain}
              disabled={isStarting}
              className="brut-btn-brand"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{isStarting ? 'Đang tạo lượt 2...' : 'Chơi lượt 2 để phá kỷ lục'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="brut-btn-dark"
          >
            <Trophy className="h-4 w-4" />
            <span>Xem bảng xếp hạng</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            className="brut-btn-outline"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Đổi người chơi</span>
          </button>
        </div>
      </div>
    </section>
  );
}
