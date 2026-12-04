# Apex Hunt — Trại Săn

Game săn quái roguelite 2.5D chạy trên trình duyệt. Code là JavaScript thuần, gồm canvas 2D và một bộ dựng WebGL2 tự viết. Game không dùng thư viện, ảnh hay file âm thanh ngoài: mô hình 3D, nhân vật pixel và âm thanh đều được tạo bằng code.

## Chơi ngay

Mở `index.html` bằng Chrome, Edge hoặc Firefox.

- Phông chữ tải từ Google Fonts. Khi không có mạng, game vẫn chạy nhưng dùng phông dự phòng.
- Tiến trình (đồ rèn, nguyên liệu, cài đặt) được lưu trong bộ nhớ của trình duyệt (localStorage).
- Bấm Esc trong trại để mở menu. Menu có các tuỳ chọn: âm thanh, đồ họa (3D hoặc 2D nhẹ), hoa văn hỗ trợ mù màu và xoá dữ liệu lưu. Nút xoá dữ liệu phải bấm 2 lần mới xoá.

## Điều khiển

| Phím | Tác dụng |
|---|---|
| WASD | Di chuyển |
| Chuột | Ngắm |
| Chuột trái | Đánh. Song Đao: bấm liên tục. Đại Kiếm, Búa: giữ để nạp lực. Nỏ: giữ để bắn liên tục |
| Space / Shift | Lướt né |
| Chuột phải bấm | Đu Dây: phóng đi, miễn mọi sát thương |
| Chuột phải giữ | Kỹ năng dây của vũ khí đang cầm |
| R | Đổi sang vũ khí phụ |
| E | Kỹ năng vũ khí (tốn năng lượng) |
| Q | Uống thuốc |
| F | Tương tác (trong trại) |
| Esc | Menu |

## Sửa code và build lại

1. Sửa các file trong `src/`.
2. Chạy `python build.py`. Cần Python 3, không phải cài thêm gì.
3. Mở lại `index.html`.

Khi build, `build.py` nối mọi file trong `src/` theo **thứ tự tên** thành một script duy nhất ở chế độ `'use strict'`. Script đó được chèn vào chỗ `/*__SCRIPT__*/` trong `template.html` và ghi ra `index.html`. File `template.html` chứa khung trang và CSS.

File sau thường bọc lại hàm của file trước bằng cách gán đè, ví dụ `loadStage = function (n) { ... }`. Vì vậy, khi thêm file mới, hãy đặt tiền tố số ở đầu tên sao cho file nằm sau những file nó bọc.

## Cấu trúc mã nguồn

| File | Nội dung |
|---|---|
| `01_core.js` | Lõi: toán học, va chạm, camera 2.5D, input, vẽ cơ bản |
| `02_data.js` | Dữ liệu: map, vũ khí, giáp, món ăn, quái thường |
| `03_combat.js` | Người chơi, đòn đánh, lướt, hitbox, đạn, vùng sát thương, quái |
| `04_boss.js` | Hệ thống boss: bộ phận, phá bộ phận, khựng/ngã/choáng, pha, cuồng nộ, AI |
| `05_apex.js` | 5 Đại Boss (màn 20) |
| `06_mini.js` | 5 Mini-Boss (màn 10) |
| `07_render.js` | Vẽ nền, vùng, báo đòn, thực thể, HUD cơ bản |
| `08_game.js` | Luồng màn chơi, lưu trữ, vòng lặp game |
| `09_visuals.js`, `09b_biomes.js` | Dựng cảnh 5 map và sàn đấu riêng của từng boss |
| `10_hub.js` | Trại săn (logic cũ) |
| `11_gl.js` | Bộ dựng WebGL2: điêu khắc hình khối, shader |
| `12_models.js` | Mô hình 3D của 10 boss |
| `13_mobs.js` | Quái nhỏ: 4 loại mỗi map, AI riêng |
| `14_audio.js` | Âm thanh tổng hợp bằng Web Audio |
| `15_boons.js` | Rương và Bùa Lợi |
| `17_hunter3d.js`, `17a_weapons.js` | Thợ săn và vũ khí 3D (vẫn dùng cho icon vũ khí) |
| `18_anim.js` | Hoạt ảnh tư thế của boss |
| `19_gear.js` | Trang bị theo hệ, vòng khắc hệ, công thức rèn |
| `21_mobs3d.js`, `30_detail.js` | Mô hình 3D và chi tiết thêm của quái nhỏ |
| `22_bossfx.js` | Hiệu ứng chiêu thức riêng từng boss |
| `23_flow.js` | Chuyến săn 20 màn, cấp nguy hiểm, kết quả |
| `24_forgetree.js` | Cây rèn |
| `25_items.js` | Vật phẩm, icon nguyên liệu, đồ rơi |
| `26_chibi.js`, `27_chibi_game.js` | Nhân vật pixel 2.5D và hiệu ứng pixel |
| `28_light.js` | Ánh sáng động, chỉnh màu theo map |
| `29_weather.js` | Khí quyển, thời tiết từng map |
| `31_ui.js`, `32_uicss.js` | Giao diện pixel: HUD trong trận và các bảng menu |
| `33_flowfx.js` | Thông báo nổi, chuyển cảnh |
| `34_terrain.js` | Địa hình 5 map |
| `35_props.js` | Đạo cụ 3D trên map: cây, đá, cột, tinh thể… |
| `36_bosslook.js` | Màu viền, độ bóng và nhịp phát sáng riêng của từng boss |
| `37_title.js` | Màn hình bắt đầu |
| `38_hub.js` | Trại săn (vẽ lại) |
| `39_wire.js` | Dây Tơ, đổi vũ khí, thanh đo Dây Tơ |
| `99_boot.js` | Khởi động game |
