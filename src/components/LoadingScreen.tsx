import { Loader2 } from 'lucide-react';

interface SplashLoaderProps {
  progress: number;
  exiting?: boolean;
}

export function SplashLoader({ progress, exiting = false }: SplashLoaderProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(progress)));

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Đang tải trò chơi"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-canvas px-6 transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="brut-panel w-full max-w-[360px] p-6 sm:p-7 text-center space-y-5">
        <div className="flex flex-col items-center gap-3">
          <img
            src="/logo.png"
            alt="Phồn Vinh Technology"
            className="h-10 w-auto object-contain"
          />
          <div>
            <h1 className="text-2xl leading-tight">Thử thách Lật Thẻ</h1>
            <p className="mt-1 text-xs font-medium text-muted">
              Đang chuẩn bị bàn chơi &amp; bộ thẻ hình...
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-ink bg-surface-warm p-0.5">
            <div
              className="h-full w-full origin-left rounded-full bg-accent transition-transform duration-200 ease-out"
              style={{ transform: `scaleX(${clamped / 100})` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs font-bold tabular-nums text-muted">
            <span>Tải tài nguyên</span>
            <span>{clamped}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}

interface GameLoadingOverlayProps {
  title: string;
  subtitle?: string;
}

export function GameLoadingOverlay({ title, subtitle }: GameLoadingOverlayProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-40 flex items-center justify-center bg-ink/50 px-4"
    >
      <div className="brut-panel w-full max-w-[340px] p-5 flex items-center gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-ink bg-accent text-ink">
          <Loader2 className="h-5 w-5 animate-spin" />
        </span>
        <div className="min-w-0">
          <p className="text-base font-bold leading-snug">{title}</p>
          {subtitle && (
            <p className="mt-0.5 text-xs text-muted leading-snug">{subtitle}</p>
          )}
        </div>
      </div>
    </div>
  );
}
