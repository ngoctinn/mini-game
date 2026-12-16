import { useState, type FormEvent } from 'react';
import { Play, Trophy, AlertCircle, Check, ShieldCheck } from 'lucide-react';
import { CARD_BACK_IMAGE, CARD_DECK } from '../data/cards';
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
          <div>
            <h1 className="text-4xl leading-[1.02] sm:text-5xl">
              Thử thách Lật Thẻ
            </h1>
            <p className="mt-2.5 text-base text-muted leading-relaxed">
              Tìm đủ 10 cặp hình giống nhau nhanh nhất để ghi tên lên bảng xếp hạng.
            </p>
          </div>

          {/* Minh họa trực quan cơ chế lật thẻ */}
          <div
            aria-label="Minh họa cách lật tìm cặp thẻ giống nhau"
            className="flex items-center gap-2.5"
          >
            <div className="h-16 w-16 shrink-0 rounded-2xl border-2 border-ink bg-blue p-1.5 shadow-[var(--shadow-hard-sm)]">
              <img
                src={CARD_BACK_IMAGE}
                alt="Thẻ úp"
                className="h-full w-full object-contain"
              />
            </div>

            <span className="text-sm font-bold text-muted" aria-hidden="true">→</span>

            <div className="relative h-16 w-16 shrink-0 rounded-2xl border-2 border-ink bg-lime p-1.5 shadow-[var(--shadow-hard-sm)]">
              <img
                src={CARD_DECK[0].image}
                alt="Thẻ mở 1"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="relative h-16 w-16 shrink-0 rounded-2xl border-2 border-ink bg-lime p-1.5 shadow-[var(--shadow-hard-sm)]">
              <img
                src={CARD_DECK[0].image}
                alt="Thẻ mở 2 khớp cặp"
                className="h-full w-full object-contain"
              />
              <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink bg-jade text-surface">
                <Check className="h-3.5 w-3.5 stroke-[3]" />
              </span>
            </div>
          </div>

          {/* 3 bước chơi trực quan, gọn nhẹ */}
          <ol className="space-y-2.5">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-accent text-xs font-bold tabular-nums">
                1
              </span>
              <div className="text-sm leading-snug">
                <span className="font-bold">Điền thông tin</span>
                <p className="text-muted">Mỗi SĐT có tối đa 2 lượt chơi.</p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-citrine text-xs font-bold tabular-nums">
                2
              </span>
              <div className="text-sm leading-snug">
                <span className="font-bold">Lật tìm 10 cặp thẻ</span>
                <p className="text-muted">Không giới hạn thời gian, bấm Bắt đầu là tính giờ.</p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-lime text-xs font-bold tabular-nums">
                3
              </span>
              <div className="text-sm leading-snug">
                <span className="font-bold">Ghi danh bảng xếp hạng</span>
                <p className="text-muted">Lấy thời gian nhanh nhất trong 2 lượt.</p>
              </div>
            </li>
          </ol>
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
                  autoComplete="name"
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
                  autoComplete="tel"
                  maxLength={12}
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ví dụ: 0912345678 (nhập đúng SĐT để nhận quà)"
                  className="brut-input tabular-nums"
                  disabled={isStarting}
                />
                <p className="mt-1.5 text-xs font-medium text-muted">
                  Lưu ý: Nhập chính xác SĐT đang sử dụng để BTC liên hệ trao quà khi trúng giải.
                </p>
              </div>

              <div>
                <label htmlFor="company" className="mb-1.5 block text-sm font-semibold">
                  Đơn vị / Công ty
                </label>
                <input
                  id="company"
                  type="text"
                  autoComplete="organization"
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

              <div className="flex items-start gap-2.5 rounded-xl border border-ink/20 bg-surface-warm px-3.5 py-2.5 text-xs text-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-jade" />
                <p className="leading-relaxed">
                  Thông tin của bạn được bảo mật, chỉ dùng để xác minh và trao quà. Số điện thoại sẽ được ẩn bớt trên bảng xếp hạng (<span className="font-semibold text-ink tabular-nums">*******XXX</span>).
                </p>
              </div>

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
