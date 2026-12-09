import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Trophy, AlertCircle } from 'lucide-react';
import { getCachedLeaderboard, getLeaderboard } from '../services/api';
import type { LeaderboardEntry } from '../types/game';
import { formatDuration } from '../utils/format';

interface LeaderboardProps {
  highlightPhone?: string;
}

export function Leaderboard({ highlightPhone }: LeaderboardProps) {
  const initialCached = getCachedLeaderboard();
  const [entries, setEntries] = useState<LeaderboardEntry[]>(initialCached ?? []);
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>(
    initialCached ? 'ready' : 'loading'
  );
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchBoard = useCallback(async (force = false) => {
    if (force) {
      setIsRefreshing(true);
    } else if (!getCachedLeaderboard()) {
      setStatus('loading');
    } else {
      setIsRefreshing(true);
    }

    try {
      const res = await getLeaderboard(50, { force });
      if (res.ok) {
        setEntries(res.entries || []);
        setStatus('ready');
      } else if (!getCachedLeaderboard()) {
        setStatus('error');
      }
    } catch {
      if (!getCachedLeaderboard()) {
        setStatus('error');
      }
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchBoard(false);
  }, [fetchBoard]);

  const formatLast3Phone = (raw: string) => {
    const last3 = raw.replace(/\D/g, '').slice(-3);
    return last3 ? `*******${last3}` : '***';
  };

  const highlightLast3 = highlightPhone ? formatLast3Phone(highlightPhone) : null;

  return (
    <section className="mx-auto flex h-full w-full max-w-[920px] flex-col px-4 py-3 sm:px-6 sm:py-4 overflow-hidden">
      <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl sm:text-3xl leading-tight">Bảng xếp hạng</h1>
          <p className="mt-0.5 text-xs sm:text-sm text-muted">
            Thành tích tốt nhất trong 2 lượt chơi, xếp theo thời gian ngắn nhất.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchBoard(true)}
          disabled={status === 'loading' || isRefreshing}
          className="brut-btn-outline !min-h-[38px] !px-3.5 text-xs sm:text-sm"
        >
          <RefreshCw
            className={`h-4 w-4 ${status === 'loading' || isRefreshing ? 'animate-spin' : ''}`}
          />
          <span>Làm mới</span>
        </button>
      </div>

      {status === 'loading' && (
        <div className="brut-panel flex-1 p-5 space-y-3 overflow-hidden" aria-busy="true">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-11 w-full rounded-xl border-2 border-line bg-surface-warm animate-pulse"
            />
          ))}
        </div>
      )}

      {status === 'error' && (
        <div className="brut-panel my-auto p-6 sm:p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-ink bg-coral/15">
            <AlertCircle className="h-6 w-6 text-coral" />
          </div>
          <div>
            <h2 className="text-xl">Không thể tải bảng xếp hạng</h2>
            <p className="mt-1 text-sm text-muted">
              Vui lòng kiểm tra kết nối mạng hoặc thử tải lại.
            </p>
          </div>
          <button type="button" onClick={() => void fetchBoard(true)} className="brut-btn-brand">
            Thử lại
          </button>
        </div>
      )}

      {status === 'ready' && entries.length === 0 && (
        <div className="brut-panel my-auto p-8 text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-ink bg-surface-warm">
            <Trophy className="h-6 w-6" />
          </div>
          <h2 className="text-xl">Chưa có thành tích nào</h2>
          <p className="text-sm text-muted">
            Hãy là người đầu tiên hoàn thành thử thách lật thẻ để ghi tên lên bảng xếp hạng.
          </p>
        </div>
      )}

      {status === 'ready' && entries.length > 0 && (
        <div className="brut-panel flex-1 min-h-0 overflow-hidden flex flex-col">
          <div className="flex-1 overflow-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="sticky top-0 z-10">
                <tr className="border-b-2 border-ink bg-surface-warm font-semibold">
                  <th className="px-4 py-2.5 w-16">Hạng</th>
                  <th className="px-4 py-2.5">Người chơi</th>
                  <th className="hidden sm:table-cell px-4 py-2.5">Đơn vị</th>
                  <th className="px-4 py-2.5 text-right">Thời gian</th>
                  <th className="px-4 py-2.5 text-right">Số lật</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const displayPhone = formatLast3Phone(entry.maskedPhone);
                  const isTop1 = entry.rank === 1;
                  const isMe = highlightLast3 && displayPhone === highlightLast3;
                  return (
                    <tr
                      key={`${entry.rank}-${entry.maskedPhone}`}
                      className={`border-b border-line last:border-b-0 ${
                        isTop1 ? 'bg-lime/55' : isMe ? 'bg-surface-warm' : 'bg-surface'
                      }`}
                    >
                      <td className="px-4 py-2.5 font-bold tabular-nums">#{entry.rank}</td>
                      <td className="px-4 py-2.5">
                        <div className="font-semibold">{entry.fullName}</div>
                        <div className="text-xs text-muted tabular-nums">
                          {displayPhone}
                          <span className="sm:hidden"> — {entry.company}</span>
                        </div>
                      </td>
                      <td className="hidden sm:table-cell px-4 py-2.5 text-muted">
                        {entry.company}
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold tabular-nums">
                        {formatDuration(entry.bestTimeMs)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-muted">
                        {entry.bestFlips}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
