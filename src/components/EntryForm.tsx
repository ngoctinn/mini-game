import { useState, type FormEvent } from 'react';
import { Play, ShieldCheck, Timer, Trophy, AlertCircle } from 'lucide-react';
import type { PlayerInfo } from '../types/game';
import { normalizePhone, validateVietnamesePhone } from '../utils/phone';

interface EntryFormProps {
  onStart: (player: PlayerInfo) => Promise<{ ok: boolean; outOfTurns?: boolean }>;
  isStarting: boolean;
  serverError: string | null;
  onOpenLeaderboard: () => void;
}

export function EntryForm({
  onStart,
  isStarting,
  serverError,
  onOpenLeaderboard,
}: EntryFormProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isExhausted, setIsExhausted] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setIsExhausted(false);

    const cleanName = fullName.trim();
    const cleanCompany = company.trim();
    const cleanPhone = normalizePhone(phone);

    if (cleanName.length < 2) {
      setFormError('Vui lòng nhập họ và tên hợp lệ.');
      return;
    }
    if (!validateVietnamesePhone(cleanPhone)) {
      setFormError('Số điện thoại Việt Nam chưa đúng định dạng (10 số, bắt đầu bằng 03, 05, 07, 08, 09).');
      return;
    }
    if (cleanCompany.length < 2) {
      setFormError('Vui lòng nhập tên đơn vị hoặc công ty.');
      return;
    }

    const res = await onStart({
      fullName: cleanName,
      phone: cleanPhone,
      company: cleanCompany,
    });

    if (res.outOfTurns) {
      setIsExhausted(true);
    }
  }

  return (
    <section className="mx-auto max-w-[960px] px-4 py-6 sm:px-6 sm:py-10">
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-5 space-y-5">
          <h1 className="text-4xl leading-[1.02] sm:text-5xl">
            Thử thách Lật Thẻ
          </h1>

          <p className="text-base text-muted leading-relaxed">
            Tìm đủ 10 cặp hình giống nhau nhanh nhất để ghi tên lên bảng xếp hạng.
          </p>

          <ul className="space-y-3 pt-1">
            <li className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-surface-warm">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span className="text-sm font-semibold">Tối đa 2 lượt / SĐT</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-surface-warm">
                <Timer className="h-4 w-4" />
              </span>
              <span className="text-sm font-semibold">Không giới hạn thời gian</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-surface-warm">
                <Trophy className="h-4 w-4" />
              </span>
              <span className="text-sm font-semibold">Xếp hạng theo tốc độ</span>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-7">
          {isExhausted ? (
            <div className="brut-panel p-6 sm:p-8 bg-surface-warm space-y-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-coral text-surface">
                  <AlertCircle className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-2xl">Bạn đã hết lượt chơi.</h2>
                  <p className="mt-1 text-sm text-muted">
                    Số điện thoại này đã sử dụng đủ 2 lượt tham gia thử thách.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onOpenLeaderboard}
                  className="brut-btn-dark"
                >
                  <Trophy className="h-4 w-4" />
                  <span>Bảng xếp hạng</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsExhausted(false)}
                  className="brut-btn-outline"
                >
                  Nhập số khác
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="brut-panel p-6 sm:p-8 space-y-4" noValidate>
              <h2 className="text-2xl">Thông tin người chơi</h2>

              <div>
                <label htmlFor="fullName" className="mb-1.5 block text-sm font-semibold">
                  Họ và tên
                </label>
                <input
                  id="fullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Văn An"
                  className="brut-input"
                  disabled={isStarting}
                />
              </div>

              <div>
                <label htmlFor="phone" className="mb-1.5 block text-sm font-semibold">
                  Số điện thoại
                </label>
                <input
                  id="phone"
                  type="tel"
                  inputMode="numeric"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ví dụ: 0912345678"
                  className="brut-input tabular-nums"
                  disabled={isStarting}
                />
              </div>

              <div>
                <label htmlFor="company" className="mb-1.5 block text-sm font-semibold">
                  Đơn vị / Công ty
                </label>
                <input
                  id="company"
                  type="text"
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Ví dụ: Công ty TNHH Phồn Vinh"
                  className="brut-input"
                  disabled={isStarting}
                />
              </div>

              {(formError || serverError) && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border-2 border-ink bg-coral/15 px-3.5 py-2.5 text-sm font-medium text-ink"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-coral" />
                  <span>{formError || serverError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isStarting}
                className="brut-btn-brand w-full text-base"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{isStarting ? 'Đang vào bàn chơi...' : 'Bắt đầu chơi'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
