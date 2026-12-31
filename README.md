# 💌 Happy New Year 2027 • Nguyễn Mỹ Phương 🩷🫶

> ❤️ 🩷 🧡 💛 💚 💙 🩵 💜 🤍 ❤️‍🔥 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 🫶 🫰 🤟 😍 😘 😻 💌

Trang web chúc mừng Năm Mới 2027 dựng bằng **Pure Three.js + Custom GLSL Shaders + EffectComposer (`UnrealBloomPass`) + GSAP + React + Tailwind CSS**, tuân thủ chuẩn thiết kế tinh gọn `taste-skill`.

---

## ✨ Hệ thống đồ họa WebGL (`<WebGLStage />`)
- **GPU Pixel-to-Portrait Particle Engine (`ShaderMaterial`):** 90.000 hạt (Desktop) / 42.000 hạt (Mobile) morph mượt qua GSAP từ chữ **2027 & thiên hà xoáy** → **Trái Tim 3D phồng thể tích** → **Chân dung 3D nổi khối theo độ sáng** đọc từ `public/art/phuong-particle-portrait.png`, tương tác đẩy hạt xoáy 3D theo chuột/ngón tay & kéo xoay `±25°`.
- **Đàn bướm 3D phát sáng vỗ cánh (`InstancedMesh` + GLSL):** 48 chú bướm (36 trên mobile) bay xoáy thắp sáng `2027` và hội tụ xoay quanh chân dung ở Grand Finale.
- **Pháo bông 3D Volumetric trên GPU:** Chrysanthemum / Willow / Ring / Heart 3D phát quang rực rỡ qua `UnrealBloomPass`, chạm trời raycast bắn pháo bông đúng tọa độ 3D.
- **Cánh hoa anh đào & hoa hồng 3D (`InstancedMesh`) + Mặt hồ phản chiếu GLSL.**

---

## 🎨 Tài nguyên trong `public/`

### Nghệ thuật & Chân dung (`public/art/`)
| Đường dẫn | Trạng thái | Vai trò |
| :--- | :---: | :--- |
| `public/art/card-bg-roses.jpg` | ✅ Có sẵn | Nền hoa hồng mặt trước Thiệp Sến |
| `public/art/card-bg-fireworks.jpg` | ✅ Có sẵn | Dải hoa pháo hoa đầu thẻ Hồng Ân 2027 |
| `public/art/sticker-chihuahua.png` | ✅ Có sẵn | Sticker tách nền góc dưới phải thiệp |
| `public/art/sticker-kitten.png` | ✅ Có sẵn | Sticker tách nền góc dưới trái thiệp |
| `public/art/phuong-particle-portrait.png` | ⏳ Chờ thả ảnh | Chân dung 800×800 nền trong suốt cho Grand Finale 3D (có sẵn fallback cẩm tú cầu 3D khi chưa thêm) |

### Nhạc nền (`public/music/`)
- `public/music/golden-hour.m4a` — **golden hour — JVKE** (AAC 128k, 44.1kHz, stereo, `+faststart`, phát trực tiếp qua `<audio>` chuẩn iOS/Android).

### Ảnh Polaroid (`public/images/`)
- `public/images/ny-01.jpg` — Ảnh Polaroid kỷ niệm Noel 2026 ở mặt sau `POST CARD` (tự hiển thị khung chờ pastel khi chưa thêm ảnh).

---

## 🚀 Chạy local & Build

```bash
npm install
npm run dev
npm run build
```
