# Phồn Vinh Technology — Thử thách Lật Thẻ (Memory Card Flip)

Ứng dụng mini-game lật thẻ phong cách Neo-Brutalist (tham chiếu `biios.in/about`, chuẩn **Hallmark v2.0.0**), tối ưu cho cả **Desktop** và **Điện thoại**.

## Tính năng chính
- **Thông tin người chơi**: Họ tên, Số điện thoại (chuẩn hóa SĐT Việt Nam), Đơn vị / Công ty.
- **Giới hạn 2 lượt / SĐT**: Bấm Bắt đầu sẽ tính 1 lượt ngay trên Google Sheets (`LockService` chống bấm đúp/mở nhiều tab). Đủ 2 lượt hiển thị: *"Bạn đã hết lượt chơi."*
- **Chống gian lận F5**: Tải lại trang giữa chừng sẽ khôi phục bàn chơi và giữ nguyên đồng hồ từ server, không cộng thêm lượt mới.
- **Bảng xếp hạng**: Lấy thành tích tốt nhất trong 2 lượt, sắp xếp từ thời gian ngắn nhất đến dài nhất (che SĐT dạng `0912***678`).

---

## 1. Cấu hình Google Sheets & Google Apps Script

1. Tạo một **Google Sheet** mới trên Google Drive.
2. Vào menu **Tiện ích mở rộng (Extensions)** → **Apps Script**.
3. Xóa code mặc định, dán toàn bộ nội dung file [`gas/Code.gs`](gas/Code.gs) vào và bấm **Lưu (Ctrl+S)**.
4. Bấm **Triển khai (Deploy)** → **Tùy chọn triển khai mới (New deployment)**:
   - Loại: **Ứng dụng web (Web app)**
   - Thực thi dưới dạng (Execute as): **Tôi (Me)**
   - Người có quyền truy cập (Who has access): **Bất kỳ ai (Anyone)**
5. Bấm **Triển khai**, cấp quyền truy cập Google Sheets và copy **URL ứng dụng web** (`https://script.google.com/macros/s/.../exec`).

> **Mẹo:** Khi chạy lần đầu, script sẽ tự động tạo 2 tab `Players` và `Attempts` kèm dòng tiêu đề.

---

## 2. Chạy dự án ở Local

1. Cài đặt Node.js LTS (nếu máy chưa có: `winget install --id OpenJS.NodeJS.LTS`).
2. Tạo file `.env` từ `.env.example` và dán URL Apps Script vào:
   ```env
   VITE_GAS_API_URL=https://script.google.com/macros/s/YOUR_ID/exec
   ```
   *(Nếu để trống `VITE_GAS_API_URL`, app sẽ tự chạy ở **Chế độ Demo** lưu dữ liệu trên `localStorage` để bạn test giao diện).*
3. Cài đặt thư viện và chạy:
   ```bash
   npm install
   npm run dev
   ```

---

## 3. Thay đổi hình ảnh thẻ bài
- 8 hình ảnh thẻ bài nằm trong `src/assets/cards/card-01.svg` đến `card-08.svg` (và `card-back.svg` cho mặt sau).
- Bạn có thể thay bằng ảnh `.png`/`.webp` thật của sản phẩm rồi cập nhật đường dẫn import trong `src/data/cards.ts`.

---

## 4. Deploy lên Vercel

1. Push code lên GitHub repository `mini-game`.
2. Truy cập [vercel.com](https://vercel.com) → **Add New Project** → chọn repo `mini-game`.
3. Trong mục **Environment Variables**, thêm:
   - Name: `VITE_GAS_API_URL`
   - Value: URL Web App Google Apps Script bạn đã copy ở Bước 1.
4. Bấm **Deploy**. File `vercel.json` đã cấu hình sẵn SPA rewrite.
