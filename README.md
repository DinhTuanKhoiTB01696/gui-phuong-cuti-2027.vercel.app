# 💌 Happy New Year 2027 • Nguyễn Mỹ Phương 🩷🫶

> ❤️ 🩷 🧡 💛 💚 💙 🩵 💜 🤍 ❤️‍🔥 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 🫶 🫰 🤟 😍 😘 😻 💌

Trang web chúc mừng Năm Mới 2027 chủ đề **"Pháo Hoa Hồng 2027 × Bưu Thiếp Sến 2 Mặt"** dành tặng **Nguyễn Mỹ Phương**, dựng trên React + Vite + TypeScript + Tailwind CSS + Framer Motion.

---

## 🎨 Tài nguyên đã tích hợp sẵn

### Hoa lá & Sticker mặt trước (`public/art/`)
- `public/art/card-bg-roses.jpg` — Nền hoa hồng & lan tím (Tấm 1, 3, 5)
- `public/art/card-bg-fireworks.jpg` — Nền hoa anh đào & pháo hoa vàng (Tấm 2, 4)
- `public/art/sticker-chihuahua.png` — Sticker Chihuahua đội vương miện nơ hồng (tách nền)
- `public/art/sticker-kitten.png` — Sticker mèo trắng ôm hoa hồng (tách nền)

### Nhạc nền duy nhất (`public/music/`)
- `public/music/golden-hour.m4a` — **golden hour — JVKE** (đã tối ưu AAC 128k, 44.1kHz, stereo, `+faststart` để load tức thì trên iPhone/4G)

---

## 📸 Vị trí thả 5 ảnh kỷ niệm Polaroid (`public/images/`)

Thả 5 tấm ảnh vào `public/images/` đúng tên file bên dưới (tỉ lệ dọc `4:5` đẹp nhất). Khi chưa có ảnh, web tự hiển thị khung chờ Polaroid màu hồng pastel:

| STT | Đường dẫn file | Tấm bưu thiếp |
| :-: | :--- | :--- |
| 01 | `public/images/ny-01.jpg` | Tấm 1 — Đêm Noel "Peak Nhất" 2026 |
| 02 | `public/images/ny-02.jpg` | Tấm 2 — 1 Tháng Trôi Nhanh & Thay Đổi Vì Bà |
| 03 | `public/images/ny-03.jpg` | Tấm 3 — Ước Mơ 2027: Đi Một Nơi Thật Xa |
| 04 | `public/images/ny-04.jpg` | Tấm 4 — Hồng Ân & Lời Chúa Ngày Đầu Năm 01/01 |
| 05 | `public/images/ny-05.jpg` | Tấm 5 — Chốt Kèo 2027 Nha Người Đẹp |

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
