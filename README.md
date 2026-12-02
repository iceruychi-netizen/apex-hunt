# Apex Hunt — Trại Săn

Game hành động roguelike góc nhìn từ trên xuống, săn quái vật khổng lồ theo phong cách Monster Hunter. Toàn bộ game nằm trong một file HTML, tự viết bộ dựng hình WebGL2, âm thanh tổng hợp bằng Web Audio, không dùng thư viện ngoài.

## Chơi ngay

Mở `index.html` bằng Chrome, Edge hoặc Firefox bản mới. Không cần cài đặt hay máy chủ.

Muốn chơi qua mạng, bật **GitHub Pages** cho repo (Settings → Pages → Deploy from branch → `main` / root). Trang sẽ chạy `index.html` ở thư mục gốc.

## Cách chơi

- **Màn hình chính** → **Trại Săn**: đi lại tự do, tới gần trạm rồi bấm **F**.
  - **Lò Rèn**: cây nâng cấp dạng nhánh, gồm gốc Sơ Khai → Tinh Luyện, rồi tách 5 cành hệ (Mộc, Thổ, Băng, Hỏa, Thủy), mỗi cành 3 bậc. Áp dụng cho 4 vũ khí và giáp.
  - **Bếp Trại**: chọn món ăn trước chuyến săn, pha thêm bình thuốc.
  - **Kho Đồ**: xem nguyên liệu theo khu và độ hiếm.
  - **Bù nhìn**: đánh thử vũ khí, hiện số sát thương.
  - **Cổng Săn**: chọn Cấp nguy hiểm (I–V) rồi xuất chinh.
- **Một chuyến = 20 màn**
  - Màn 1–10: khu săn ngẫu nhiên thứ nhất, màn 10 là Mini-Boss.
  - Màn 11–20: khu săn ngẫu nhiên thứ hai (khác khu đầu), màn 20 là Đại Boss.
  - Talent ở màn 3, 6, 9, 10, 13, 16, 19. Rương bùa lợi xuất hiện ngẫu nhiên sau khi dọn màn.

### Điều khiển

| Phím | Tác dụng |
|---|---|
| WASD | Di chuyển |
| Chuột | Ngắm; bấm hoặc giữ để đánh và nạp đòn |
| Space / Shift / chuột phải | Lướt né |
| E | Kỹ năng vũ khí |
| Q | Uống thuốc |
| F | Tương tác (trạm, rương) |
| M | Bật/tắt âm thanh |
| H | Hiện hitbox |
| Esc | Tạm dừng / menu |

## Cấu trúc mã nguồn

Mã chia thành nhiều file nhỏ trong `src/`. `build.py` ghép chúng **theo thứ tự tên file** vào `template.html` để tạo `index.html`. File sau có thể bọc lại hàm của file trước (mẫu `const _f0 = f; f = function () { ... _f0() ... }`), nên thứ tự đánh số là quan trọng.

| File | Nội dung |
|---|---|
| `01_core.js` | Toán học, va chạm, camera 2.5D, input, vẽ cơ bản |
| `02_data.js` | Dữ liệu map, vũ khí, giáp, món ăn, talent, nguyên liệu |
| `03_combat.js` | Người chơi, vũ khí, hitbox, đạn, vùng, chướng ngại, quái thường |
| `04_boss.js` | Hệ thống boss: bộ phận, hitzone, phá bộ phận, Flinch/Topple/KO |
| `05_apex.js` | 5 Đại Boss và chiêu thức |
| `06_mini.js` | 5 Mini-Boss |
| `07_render.js` | Mặt đất, decal báo đòn, HUD |
| `08_game.js` | Vòng lặp game, lưu trữ, giao diện cơ bản |
| `09_visuals.js`, `09b_biomes.js` | Môi trường từng map và sàn đấu riêng từng boss |
| `10_hub.js` | Nội dung các bảng Bếp/Kho (bản gốc) |
| `11_gl.js` | Bộ dựng hình WebGL2 tự viết: loft, blob, plate, shader toon |
| `12_models.js` | Mô hình 3D 10 boss, cánh, chân IK |
| `13_mobs.js`, `21_mobs3d.js` | 20 loại quái nhỏ và mô hình 3D |
| `14_audio.js` | Âm thanh và nhạc nền tổng hợp |
| `15_boons.js` | Rương, bùa lợi, móc âm thanh |
| `17_hunter3d.js`, `17a_weapons.js` | Thợ săn 3D, giáp và vũ khí theo nhánh |
| `18_anim.js` | Hoạt ảnh boss |
| `19_gear.js` | Trang bị theo hệ, vòng khắc, dữ liệu cây rèn |
| `22_bossfx.js` | Hiệu ứng chiêu riêng từng boss |
| `23_flow.js` | Màn hình chính, trại săn đi lại được, Cổng Săn, chuyến 20 màn 2 khu |
| `24_forgetree.js` | Cây rèn vẽ dạng nhánh cây |
| `25_items.js` | Icon nguyên liệu, vật phẩm rơi, bình thuốc, rương, món ăn, icon vũ khí 3D |
| `99_boot.js` | Khởi động |

## Sửa và dựng lại

```bash
# sửa file trong src/ rồi:
python3 build.py              # tạo lại index.html và build/all.js
node --check build/all.js     # kiểm tra cú pháp (tùy chọn)
```

Kiểm thử tự động bằng bot đánh boss (tùy chọn, cần Playwright):

```bash
pip install playwright && python3 -m playwright install chromium
python3 tools/test_bot.py bosses        # đánh 5 Đại Boss + 5 Mini-Boss
python3 tools/test_bot.py rooms         # chạy các màn dọn quái
```

Ảnh chụp lưu vào `shots/`, lỗi console in ở dòng `ERRORS` cuối cùng.

## Ghi chú

- Dữ liệu lưu trong `localStorage` của trình duyệt (khóa `apex_hunt_proto_v1`).
- Trong menu Esc ở trại có mục **Thử nghiệm**: bất tử, sát thương ×3, mở mọi cấp nguy hiểm, thêm nguyên liệu, xóa dữ liệu.
- Font chữ tải từ Google Fonts. Khi không có mạng game vẫn chạy, chỉ đổi sang font hệ thống.
