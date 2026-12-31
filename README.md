# 💌 Happy New Year 2027 • Nguyễn Mỹ Phương 🩷🫶

> ❤️ 🩷 🧡 💛 💚 💙 🩵 💜 🤍 ❤️‍🔥 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 🫶 🫰 🤟 😍 😘 😻 💌

Trang web chúc mừng Năm Mới 2027 chủ đề **"Pháo Hoa Hồng 2027 × Bưu Thiếp Sến 2 Mặt"** dành tặng **Nguyễn Mỹ Phương**, dựng trên React + Vite + TypeScript + Tailwind CSS.

Bản khung mẫu chạy đẹp ngay cả khi chưa thêm ảnh thật hoặc file nhạc thật (có sẵn khung Polaroid hồng pastel & giai điệu piano Web Audio dự phòng).

---

## 📸 Vị trí thả ảnh kỷ niệm (`public/images/`)

Thả 5 tấm ảnh vào thư mục `public/images/` đúng tên file bên dưới (tỉ lệ dọc `4:5` hiển thị đẹp nhất):

| STT | Đường dẫn file | Tấm bưu thiếp |
| :-: | :--- | :--- |
| 01 | `public/images/ny-01.jpg` | Tấm 1 — Đêm Noel "Peak Nhất" 2026 |
| 02 | `public/images/ny-02.jpg` | Tấm 2 — 1 Tháng Trôi Nhanh & Thay Đổi Vì Bà |
| 03 | `public/images/ny-03.jpg` | Tấm 3 — Ước Mơ 2027: Đi Một Nơi Thật Xa |
| 04 | `public/images/ny-04.jpg` | Tấm 4 — Hồng Ân & Lời Chúa Ngày Đầu Năm 01/01 |
| 05 | `public/images/ny-05.jpg` | Tấm 5 — Chốt Kèo 2027 Nha Người Đẹp |

---

## 🎵 Vị trí thả nhạc nền (`public/music/`)

Thả file nhạc `.m4a` (hoặc `.mp3` cùng tên) vào thư mục `public/music/`. Nếu file nào chưa có, máy chọn nhạc sẽ tự động phát bản piano Web Audio nhẹ nhàng kèm nhãn `Bản demo • chờ thêm file nhạc`:

| STT | Đường dẫn file | Bài hát | Nhãn |
| :-: | :--- | :--- | :--- |
| 01 | `public/music/new-years-day.m4a` | New Year's Day — Taylor Swift | Âu Mỹ • Ấm áp đầu năm |
| 02 | `public/music/golden-hour.m4a` | Golden Hour — JVKE | Âu Mỹ • Hợp pháo hoa |
| 03 | `public/music/lover.m4a` | Lover — Taylor Swift | Âu Mỹ • Ngọt ngào tông hồng |
| 04 | `public/music/mot-nam-moi-binh-an.m4a` | Một Năm Mới Bình An (Piano) | Nhạc Việt • Bình an |
| 05 | `public/music/bat-tinh-yeu-len.m4a` | Bật Tình Yêu Lên — Tăng Duy Tân & Hòa Minzy | Nhạc Việt • Vui nhộn |
| 06 | `public/music/co-em.m4a` | Có Em — Madihu ft. Low G | Nhạc Việt • Chill nhẹ |

---

## 📌 Đồng bộ Bảng Lưu Bút giữa 2 thiết bị (tùy chọn)

Mặc định các tờ note của Phương được lưu ở `localStorage`, kèm nút **chép lời nhắn gửi Messenger/Zalo** và **tải ảnh PNG tờ note kỷ niệm**.  
Nếu muốn tự động đồng bộ sang máy khác (vd: Google Sheets qua Apps Script), đặt biến môi trường `VITE_NOTES_API_URL` (xem `.env.example` và `src/utils/notesSync.ts`).

---

## 🚀 Chạy local & Build

```bash
npm install
npm run dev
npm run build
```
