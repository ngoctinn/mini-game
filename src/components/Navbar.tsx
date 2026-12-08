import { Trophy, Gamepad2, LogOut } from 'lucide-react';
import { IS_DEMO_MODE } from '../services/api';

interface NavbarProps {
  activeTab: 'game' | 'leaderboard';
  onTabChange: (tab: 'game' | 'leaderboard') => void;
  onLogoClick: () => void;
  onRequestExit: () => void;
  isPlaying: boolean;
}

export function Navbar({
  activeTab,
  onTabChange,
  onLogoClick,
  onRequestExit,
  isPlaying,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink bg-canvas/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[960px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onLogoClick}
            aria-label="Về trang chủ Phồn Vinh Technology"
            className="flex items-center rounded-lg p-0.5 cursor-pointer"
          >
            <img
              src="/logo.png"
              alt="Phồn Vinh Technology"
              className="h-8 w-auto object-contain sm:h-9"
            />
          </button>
          {IS_DEMO_MODE && (
            <span className="hidden sm:inline-flex items-center rounded-full border-2 border-ink bg-citrine px-2.5 py-0.5 text-xs font-semibold text-ink">
              Chế độ Demo
            </span>
          )}
        </div>

        <nav aria-label="Điều hướng chính" className="flex items-center gap-2">
          {isPlaying ? (
            <button
              type="button"
              onClick={onRequestExit}
              className="brut-btn-outline text-sm"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Thoát lượt</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onTabChange('game')}
                className={
                  activeTab === 'game' ? 'brut-btn-brand text-sm' : 'brut-btn-outline text-sm'
                }
              >
                <Gamepad2 className="h-4 w-4 shrink-0" />
                <span>Chơi ngay</span>
              </button>

              <button
                type="button"
                onClick={() => onTabChange('leaderboard')}
                className={
                  activeTab === 'leaderboard' ? 'brut-btn-dark text-sm' : 'brut-btn-outline text-sm'
                }
              >
                <Trophy className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Bảng xếp hạng</span>
                <span className="sm:hidden">Xếp hạng</span>
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
