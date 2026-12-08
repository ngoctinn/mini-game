# Kế Hoạch Triển Khai Dự Án: Game Lật Thẻ (Memory Card Flip)

> **Tài liệu thiết kế & kỹ thuật** — Áp dụng chuẩn **Hallmark v2.0.0** (App Screen Scope) kết hợp ngôn ngữ thị giác **Warm Editorial Neo-Brutalism** tham chiếu từ `biios.in/about`.

---

## 1. Tổng quan dự án

### 1.1 Mục tiêu
Xây dựng ứng dụng web **Game Lật Thẻ (Memory Card Flip)** phục vụ sự kiện / chiến dịch tương tác người dùng trên cả **Desktop** và **Điện thoại (Mobile-first)**:
- Thu thập thông tin người chơi (`Họ tên`, `Số điện thoại`, `Đơn vị / Công ty`).
- Giới hạn chặt chẽ **tối đa 2 lượt chơi / số điện thoại**, chống gian lận khi tải lại trang (F5) hoặc mở lại link.
- Ghi nhận thành tích chính xác (thời gian hoàn thành, số lần lật thẻ) lên **Google Sheets** thông qua **Google Apps Script**.
- Hiển thị **Bảng xếp hạng** lấy thành tích tốt nhất trong 2 lượt, sắp xếp từ thời gian ngắn nhất đến dài nhất.

### 1.2 Ngăn xếp công nghệ (Tech Stack)
| Thành phần | Công nghệ sử dụng | Vai trò |
| :--- | :--- | :--- |
| **Frontend** | React + Vite + TypeScript | SPA tốc độ cao, quản lý state chặt chẽ |
| **Styling & Design** | Tailwind CSS v4 + Hallmark Tokens (`tokens.css`, `base.css`) | Hệ thống token `:root`, responsive, neo-brutalist UI |
| **Backend API** | Google Apps Script (`gas/Code.gs`) | Web App xử lý nghiệp vụ, khóa đồng thời (`LockService`) |
| **Database** | Google Sheets (2 tabs: `Players`, `Attempts`) | Lưu trữ thông tin người chơi, lượt chơi & xếp hạng |
| **Hosting** | Vercel | Deploy tự động từ GitHub, cấu hình biến môi trường |

---

## 2. Đặc tả nghiệp vụ & Xử lý kịch bản biên

### 2.1 Nhập liệu & Chuẩn hóa Số điện thoại
Người chơi bắt buộc nhập 3 trường trước khi chơi:
1. **Họ tên**: Không rỗng, tối thiểu 2 ký tự, tự động `trim()`.
2. **Số điện thoại**:
   - Chuẩn hóa đầu vào: xóa khoảng trắng, dấu gạch ngang (`-`), dấu chấm (`.`); chuyển tiền tố `+84` hoặc `84` thành `0`.
   - Kiểm tra định dạng Việt Nam 10 số: `/^0(3|5|7|8|9)\d{8}$/`.
   - Số điện thoại sau chuẩn hóa là **khóa định danh duy nhất** (`phone`) trên Google Sheets.
3. **Đơn vị / Công ty**: Không rỗng, tự động `trim()`.

### 2.2 Giới hạn 2 lượt chơi & Chống F5 / Vào lại link
- **Khi bấm "Bắt đầu"**:
  - Frontend gọi API `startAttempt`.
  - Backend dùng `LockService.getScriptLock()` để tránh race condition (bấm đúp hoặc mở nhiều tab).
  - Nếu `attempts_used >= 2` và không có lượt `IN_PROGRESS` hợp lệ → trả về lỗi `OUT_OF_TURNS` và hiển thị chính xác thông báo:
    > **"Bạn đã hết lượt chơi."**
  - Nếu hợp lệ → tạo ngay 1 dòng `IN_PROGRESS` trong tab `Attempts`, tăng `attempts_used` trong `Players`, trả về `attemptId`, `sessionToken` và `startedAt` (timestamp server).
- **Xử lý khi F5 hoặc vào lại link**:
  - Hệ thống luôn kiểm tra `phone` với Google Sheets qua `checkPlayer`.
  - **Không bao giờ cộng thêm lượt mới khi F5.**
  - **Cơ chế khôi phục lượt đang chơi (Resume)**:
    - Nếu người chơi F5 giữa chừng trên cùng trình duyệt, `localStorage` lưu `attemptId`, `sessionToken` và trạng thái bàn thẻ (`cards`, `matchedIds`, `flips`). Hệ thống khôi phục lại bàn chơi và tính tiếp thời gian dựa trên `startedAt` từ server.
    - Nếu người chơi mở trên thiết bị khác / tab ẩn danh khi đang có lượt `IN_PROGRESS` chưa hoàn thành: hệ thống đánh dấu lượt cũ là `ABANDONED` (vẫn tính đã dùng 1 lượt) và chỉ cho phép bắt đầu lượt thứ 2 nếu `attempts_used < 2`.

### 2.3 Cơ chế Game Lật Thẻ
- **Quy mô mặc định**: 16 thẻ (8 cặp hình giống nhau), lưới `4×4` trên cả Desktop và Mobile (có thể cấu hình qua hằng số `PAIR_COUNT`).
- **Hình ảnh**: Lưu trực tiếp trong `src/assets/cards/`, được preload trước khi bắt đầu đếm giờ để tránh giật/trễ hình khi lật.
- **Thời gian**: Không giới hạn thời gian chơi. Đồng hồ hiển thị theo định dạng `mm:ss.d` (ví dụ `00:42.5`), dùng `font-variant-numeric: tabular-nums`.
- **Bộ đếm lật thẻ (`flips`)**: Tăng khi người chơi lật thẻ; khóa thao tác click trong ~`700ms` khi 2 thẻ không khớp để người chơi kịp ghi nhớ.
- **Kết thúc lượt**: Tự động kích hoạt ngay khi tìm đủ 8/8 cặp thẻ, gửi `finishAttempt` lên Google Apps Script để lưu `duration_ms` và `flips`.

### 2.4 Bảng xếp hạng (Leaderboard)
- Mỗi người chơi chỉ xuất hiện **1 lần** với **thành tích tốt nhất trong 2 lượt** (`best_time_ms`).
- **Thứ tự sắp xếp**:
  1. `best_time_ms` tăng dần (thời gian ngắn nhất lên đầu).
  2. Nếu bằng thời gian: `best_flips` tăng dần (ít lần lật hơn xếp trên).
  3. Nếu vẫn bằng: `completed_at` sớm hơn xếp trên.
- **Bảo mật thông tin**: Số điện thoại trên bảng xếp hạng công khai được che dạng `0912***678`.

---

## 3. Hệ thống thiết kế chuẩn Hallmark v2.0.0 × Phong cách `biios.in/about`

### 3.1 Hallmark Picks Block (App Screen Scope)
```text
Hallmark · v2.0.0
- Scope: App screen (interactive game app, sloplint --scope app)
- Direction: Custom / Reference-derived from biios.in/about (Warm Editorial Neo-Brutalism)
- Signature: Bàn lật thẻ 4×4 phong cách neo-brutalist viền mực 2px với bóng đổ cứng (4px 4px 0 #1e1e1e) và hiệu ứng lật 3D mượt trên nền giấy kem ấm (#fff9f4)
- Screens: 3 màn hình tập trung (1. Đăng ký & Kiểm tra lượt · 2. Bàn chơi & HUD · 3. Kết quả & Bảng xếp hạng)
```

### 3.2 Design Tokens (`:root` CSS Variables)
Toàn bộ màu sắc, font chữ, bóng đổ và bo góc được khai báo tập trung tại `src/styles/tokens.css`:

```css
:root {
  /* Bảng màu giấy kem ấm & mực đen (biios.in/about) */
  --color-canvas: #fff9f4;
  --color-surface: #ffffff;
  --color-surface-warm: #fff1e0;
  --color-ink: #1e1e1e;
  --color-muted: #6a655d;
  --color-line: #e3e3e0;

  /* Màu nhấn & trạng thái */
  --color-accent: #ff8800;     /* Cam chủ đạo: CTA, focus, active */
  --color-lime: #d5f170;       /* Xanh chanh: Thẻ đã khớp, Top 1 */
  --color-citrine: #f0d80b;    /* Vàng: Bộ đếm / huy hiệu */
  --color-blue: #3a6ea5;       /* Xanh dương: Mặt sau thẻ bài */
  --color-coral: #f74445;      /* Đỏ san hô: Lỗi / không khớp */
  --color-jade: #34ad6c;       /* Xanh ngọc: Thành công */

  /* Typography */
  --font-head: 'Familjen Grotesk', ui-sans-serif, system-ui, sans-serif;
  --font-body: 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;

  /* Bóng đổ cứng Neo-Brutalist (không dùng blur shadow) */
  --shadow-hard-sm: 3px 3px 0 var(--color-ink);
  --shadow-hard: 4px 4px 0 var(--color-ink);
  --shadow-hard-lg: 6px 6px 0 var(--color-ink);
  --shadow-hard-accent: 3px 3px 0 var(--color-accent);

  /* Bo góc */
  --radius-pill: 9999px;
  --radius-panel: 24px;
  --radius-card: 16px;
}
```

### 3.3 Tuân thủ Hallmark Floor (16 quy tắc bắt buộc)
1. **Token tuyệt đối**: Mọi màu sắc và `font-family` đi qua biến `:root`, không dùng giá trị cứng (như `bg-[#fff]`) trong JSX/Tailwind.
2. **Chuyển động an toàn**: Không dùng `transition: all`; chỉ animate `transform`, `opacity`, `box-shadow`.
3. **Trục ngang sạch**: `overflow-x: clip` trên cả `html` và `body` (không dùng `100vw`).
4. **Focus rõ ràng**: Mọi nút bấm, ô nhập liệu và thẻ bài đều có `:focus-visible` xuất hiện tức thì.
5. **Hỗ trợ giảm chuyển động**: `@media (prefers-reduced-motion: reduce)` chuyển hiệu ứng lật 3D sang cross-fade nhẹ.
6. **Không dùng emoji làm icon**: Dùng icon SVG sắc nét (Lucide / custom SVG).
7. **Không nhồi thẻ trong thẻ (no card-inside-a-card)** và không dùng nhãn `uppercase` giãn chữ (`tracking-widest`) hay dấu chấm giữa (`·`) nối chuỗi metadata.
8. **Đủ 4 trạng thái dữ liệu bất đồng bộ**: Mọi vùng tải dữ liệu (Kiểm tra SĐT, Bảng xếp hạng) đều có đủ 4 trạng thái: `Loading` (skeleton), `Empty`, `Error` (kèm nút thử lại), `Full`.

### 3.4 Thiết kế Responsive (Desktop & Mobile)
- **Container**: Căn giữa, `max-w-[960px]`, padding ngang `16px` (mobile) / `24px` (desktop). Vùng chạm tối thiểu `44×44px`.
- **Mobile (`< 640px`)**:
  - Thanh HUD gọn (`56px`) ghim trên cùng hiển thị: Lượt (`1/2`), Thời gian (`00:42.5`), Số lần lật.
  - Bàn thẻ `4×4` (`aspect-square`, `gap-2.5`) nằm gọn trong 1 màn hình dọc mà không cần cuộn trang.
- **Desktop (`≥ 1024px`)**:
  - Không gian giấy kem thoáng đãng, bàn thẻ `4×4` kích thước `max-w-[540px]`, bảng xếp hạng hiển thị dạng bảng rõ ràng với số `tabular-nums`.

---

## 4. Kiến trúc hệ thống & Luồng dữ liệu

### 4.1 Kiến trúc tổng thể
```mermaid
flowchart LR
    A["Người chơi (Desktop / Mobile)"] --> B["React + Vite SPA (Vercel)"]
    B -- "localStorage (Session & Board Backup)" --> B
    B -- "POST text/plain (Tránh CORS Preflight)" --> C["Google Apps Script Web App (LockService)"]
    C -- "Đọc / Ghi" --> D["Google Sheets: Tab Players"]
    C -- "Đọc / Ghi" --> E["Google Sheets: Tab Attempts"]
```

### 4.2 Luồng xử lý nghiệp vụ & Chống F5
```mermaid
sequenceDiagram
    actor U as Người chơi
    participant FE as React App (Vercel)
    participant GAS as Google Apps Script
    participant GS as Google Sheets

    U->>FE: Nhập Họ tên, SĐT, Đơn vị & bấm Kiểm tra
    FE->>GAS: POST action=checkPlayer (phone)
    GAS->>GS: Tìm phone trong Players & Attempts
    alt Đã đủ 2 lượt (attempts_used >= 2)
        GAS-->>FE: status: EXHAUSTED
        FE-->>U: Hiển thị "Bạn đã hết lượt chơi."
    else Còn lượt (attempts_used < 2)
        GAS-->>FE: status: ELIGIBLE (attempts_used)
        U->>FE: Bấm "Bắt đầu"
        FE->>GAS: POST action=startAttempt (LockService)
        GAS->>GS: Ghi dòng IN_PROGRESS & tăng attempts_used
        GAS-->>FE: attemptId, sessionToken, startedAt
        Note over FE: Nếu F5, đọc lại attemptId + board từ localStorage
        U->>FE: Lật đủ 8 cặp thẻ
        FE->>GAS: POST action=finishAttempt (attemptId, flips, durationMs)
        GAS->>GS: Cập nhật COMPLETED & best_time_ms nếu tốt hơn
        GAS-->>FE: Trả về kết quả & Bảng xếp hạng
    end
```

---

## 5. Thiết kế Cơ sở dữ liệu (Google Sheets) & API Contract

### 5.1 Cấu trúc Google Sheets
**Tab 1: `Players`**
| Cột | Kiểu dữ liệu | Mô tả |
| :--- | :--- | :--- |
| `phone` | String (PK) | SĐT đã chuẩn hóa (`09xxxxxxxx`) |
| `full_name` | String | Họ tên người chơi |
| `company` | String | Đơn vị / Công ty |
| `attempts_used` | Number | Số lượt đã dùng (`0`, `1`, `2`) |
| `best_time_ms` | Number | Thời gian hoàn thành ngắn nhất (ms) |
| `best_flips` | Number | Số lần lật ở lượt tốt nhất |
| `updated_at` | ISO String | Thời điểm cập nhật cuối |

**Tab 2: `Attempts`**
| Cột | Kiểu dữ liệu | Mô tả |
| :--- | :--- | :--- |
| `attempt_id` | String (PK) | UUID lượt chơi |
| `phone` | String (FK) | SĐT người chơi |
| `attempt_no` | Number | Lượt số `1` hoặc `2` |
| `status` | String | `IN_PROGRESS` \| `COMPLETED` \| `ABANDONED` |
| `started_at` | ISO String | Thời điểm bấm Bắt đầu (giờ server) |
| `completed_at` | ISO String | Thời điểm lật xong cặp cuối |
| `duration_ms` | Number | Thời gian hoàn thành (ms) |
| `flips` | Number | Tổng số lần lật thẻ |
| `session_token` | String | Token xác thực phiên chơi |

### 5.2 API Contract (`gas/Code.gs`)
Tất cả request từ React gửi lên GAS dùng `fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(...), redirect: 'follow' })` để tránh lỗi CORS preflight của Google Apps Script.

- `checkPlayer`: `{ action: "checkPlayer", phone }` → trả về `{ ok, eligible, attemptsUsed, maxAttempts: 2, message }`
- `startAttempt`: `{ action: "startAttempt", phone, fullName, company }` → khóa `LockService`, tạo `IN_PROGRESS`, trả về `{ ok, attemptId, attemptNo, sessionToken, startedAt }`
- `finishAttempt`: `{ action: "finishAttempt", attemptId, sessionToken, flips, clientDurationMs }` → cập nhật `COMPLETED`, tính `best_time_ms` trên `Players`, trả về `{ ok, durationMs, flips, bestTimeMs, rank }`
- `getLeaderboard`: `{ action: "getLeaderboard", limit: 50 }` → trả về danh sách `{ rank, fullName, company, maskedPhone, bestTimeMs, bestFlips, attemptsUsed }`

---

## 6. Cấu trúc thư mục dự án

```text
mini-game/
├── gas/
│   └── Code.gs                  # Backend Google Apps Script
├── public/
│   └── favicon.svg
├── src/
│   ├── assets/
│   │   └── cards/               # 8 ảnh cặp thẻ + 1 ảnh mặt sau
│   ├── components/
│   │   ├── Navbar.tsx           # Thanh điều hướng tối giản chuẩn biios.in
│   │   ├── EntryForm.tsx        # Màn hình 1: Nhập Họ tên, SĐT, Đơn vị
│   │   ├── GameHud.tsx          # Thanh thông số: Lượt, Thời gian, Số lần lật
│   │   ├── GameBoard.tsx        # Màn hình 2: Bàn lật thẻ 4×4
│   │   ├── CardTile.tsx         # Thẻ bài 3D neo-brutalist (border 2px + hard shadow)
│   │   ├── ResultPanel.tsx      # Màn hình 3a: Kết quả lượt chơi
│   │   └── Leaderboard.tsx      # Màn hình 3b: Bảng xếp hạng (4 states)
│   ├── hooks/
│   │   ├── useMemoryGame.ts     # State machine game + timer + anti-F5 localStorage
│   │   └── useLeaderboard.ts    # Fetch & cache bảng xếp hạng
│   ├── services/
│   │   └── api.ts               # Giao tiếp Google Apps Script
│   ├── styles/
│   │   ├── tokens.css           # Biến :root chuẩn Hallmark × biios.in/about
│   │   └── base.css             # Reset, focus-visible, reduced-motion, utilities
│   ├── utils/
│   │   ├── phone.ts             # Chuẩn hóa & validate SĐT Việt Nam
│   │   ├── shuffle.ts           # Fisher-Yates shuffle
│   │   └── format.ts            # Format thời gian mm:ss.d & che SĐT
│   ├── App.tsx
│   └── main.tsx
├── index.html                   # Nạp Google Fonts (Familjen Grotesk, Plus Jakarta Sans, JetBrains Mono)
├── package.json
├── vercel.json                  # Cấu hình SPA rewrite
└── PROJECT_PLAN.md
```

---

## 7. Lộ trình triển khai chi tiết

| Giai đoạn | Nội dung công việc | Kết quả đầu ra |
| :--- | :--- | :--- |
| **Phase 1: Khởi tạo & Design System** | Khởi tạo React + Vite + TypeScript + Tailwind CSS v4; cài đặt `tokens.css` & `base.css` theo phong cách `biios.in/about` chuẩn Hallmark. | Project chạy local, có đủ font & tokens |
| **Phase 2: Backend Google Sheets & GAS** | Tạo Google Sheet 2 tab (`Players`, `Attempts`), viết `gas/Code.gs` với `LockService`, deploy Web App lấy `VITE_GAS_API_URL`. | API hoạt động, test được bằng `curl`/Postman |
| **Phase 3: Core Game Engine** | Viết logic trộn thẻ Fisher-Yates, máy trạng thái lật thẻ, đồng hồ `tabular-nums`, preload ảnh và cơ chế lưu/khôi phục phiên chống F5. | Hook `useMemoryGame` chạy mượt, không lỗi |
| **Phase 4: Giao diện 3 Màn hình** | Xây dựng `EntryForm`, `GameBoard` + `GameHud`, `ResultPanel` + `Leaderboard` với đủ 4 trạng thái async và 8 trạng thái nút bấm. | Giao diện hoàn chỉnh Desktop & Mobile |
| **Phase 5: Kiểm thử toàn diện** | Chạy `sloplint --scope app`, test kịch bản F5 giữa chừng, test giới hạn 2 lượt, test bấm đúp, kiểm tra responsive 375px / 768px / 1440px. | 0 lỗi Floor, nghiệp vụ chính xác 100% |
| **Phase 6: Deploy & Bàn giao** | Cấu hình biến môi trường trên Vercel, deploy production, push code lên GitHub repo `mini-game`. | Link web chạy thật ổn định |

---

## 8. Điểm cần chốt trước khi bắt đầu code

Để bắt đầu **Phase 1** ngay, bạn xác nhận giúp 4 điểm ngắn gọn sau:
1. **Số cặp thẻ**: Mặc định **8 cặp (16 thẻ, lưới 4×4)** có phù hợp với sự kiện của bạn không?
2. **Hình ảnh thẻ bài**: Bạn đã có sẵn 8 hình ảnh chưa, hay muốn tôi tạo bộ ảnh/SVG mẫu trước để bạn thay thế sau?
3. **Cách tính "Số lần lật thẻ"**: Tính mỗi lần lật **1 cặp (2 thẻ)** là 1 lần, hay mỗi lần chạm mở **1 thẻ** là 1 lần? (Đề xuất: 1 cặp = 1 lần lật để dễ hiểu trên bảng xếp hạng).
4. **Tên game / Thương hiệu**: Bạn muốn hiển thị tên gì trên thanh điều hướng góc trên (ví dụ: *Memory Challenge* hoặc tên công ty của bạn)?
