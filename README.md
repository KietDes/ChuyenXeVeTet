# Lời chúc Tết mang tên bạn · Chuyến xe về Tết LHU 2027

Trang tạo thiệp chúc Tết cá nhân hóa cho người LHU. Nhập tên và vị trí, nhận ngay một tấm thiệp mang tên mình để tải về, đăng hoặc gửi người thân.

> "LHU đưa đón, Tết trọn vẹn sum vầy"

## Có gì trong trang

- **100 lời chúc** chia theo 8 nhóm (lãnh đạo, giảng viên, chuyên viên, sinh viên, học viên, cựu sinh viên, bảo vệ, lao công) và một nhóm chung: `js/wishes.js`
- **100 mẫu thiệp** = 10 kiểu bố cục × 10 tông màu, vẽ bằng canvas, xuất PNG 1080×1350: `js/cards.js`
- Tải ảnh, chia sẻ (trên điện thoại), sao chép lời chúc
- Nhạc xuân phát qua trình phát YouTube, bật khi bấm "Mở thiệp và nghe nhạc xuân"
- Không lưu dữ liệu: thiệp được vẽ ngay trên máy người dùng

## Chạy thử trên máy

Mở bằng một máy chủ tĩnh bất kỳ (trình phát YouTube không chạy khi mở tệp trực tiếp kiểu `file://`):

```
python -m http.server 8765
```

rồi vào http://localhost:8765

## Đưa lên mạng

Trang chỉ gồm tệp tĩnh, chạy trên GitHub Pages: https://kietdes.github.io/ChuyenXeVeTet/

## Chỉnh sửa nhanh

| Muốn đổi | Sửa ở |
|---|---|
| Logo trường | Thay tệp `assets/logo-lhu.png` (nền trong) |
| Nhạc nền | Đặt tệp `assets/nhac-tet.mp3` (nên dưới 5 MB, là bản nhạc trường có quyền dùng): trang tự phát tệp này, không hiện khung YouTube. Chưa có tệp thì trang dùng danh sách YouTube `TRACKS` trong `js/app.js` |
| Lời chúc | `js/wishes.js` (`{x}` là cách xưng hô, `{X}` viết hoa đầu câu) |
| Màu, bố cục thiệp | `PALETTES` và `LAYOUTS` trong `js/cards.js` |

Ý tưởng gốc của chiến dịch: xem [Y-TUONG.md](Y-TUONG.md).

Thực hiện: Ngành Truyền thông Đa phương tiện, Trường Đại học Lạc Hồng.
