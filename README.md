# Lab đo lường EE3005

Web mô phỏng thí nghiệm Đo lường công nghiệp (bài 0 đến bài 5): cắm dây trên panel, đọc số kiểu LabVIEW, ghi điểm, tính hệ số calib, ráp sơ đồ khối và flow Node-RED, luyện nối dây tính giờ, tìm lỗi trong mạch, trả lời câu hỏi chuẩn bị.

Trang tĩnh, không cần cài gì, không cần build. Mở `index.html` bằng trình duyệt là chạy.

## Cấu trúc

| File | Nội dung |
|---|---|
| `index.html` | Khung trang |
| `style.css` | Giao diện |
| `app.js` | Panel, mạch điện, mô hình vật lý, VI, luyện tập, đồ thị calib, bài 5 |
| `wires.js` | Đi dây vuông góc, tránh đè lên chữ |
| `quiz.js` | Câu hỏi chuẩn bị của 6 bài |
| `img/` | Sơ đồ nguyên lý (SVG, ký hiệu IEC) |
| `sw.js`, `manifest.webmanifest` | Cài lên điện thoại, dùng được khi mất mạng |

## Đưa lên Vercel

1. Vercel > Add New > Project > Import repo này.
2. Framework Preset: **Other**. Để trống Build Command và Output Directory.
3. Deploy.

Sửa code rồi push lên nhánh chính là Vercel tự cập nhật.

## Muốn sửa gì thì tìm ở đâu trong `app.js`

- `L`: danh sách bài và khối cảm biến trên panel.
- `M`: dây mẫu, các bước, bảng số liệu của từng mục.
- `els()`: linh kiện trong mạch (điện trở, nguồn, độ lợi IA).
- `VI`: cách tính số hiển thị.
- `FIT`: cách tính hệ số.
- `LV`: sơ đồ khối LabVIEW mẫu.
- `CAL`: đồ thị calib của từng mục.
- `fault()`: các lỗi mạch trong phần Tìm lỗi.
- Câu hỏi: sửa thẳng trong `quiz.js`.

## Lưu ý

Số liệu là mô phỏng, không dùng làm số liệu báo cáo. Panel bài 3 và 4 theo hình trong báo cáo mẫu. Khối cảm biến của bài 0, 1, 2, phép đo cùng lúc 3 cảm biến và cách dùng Adjust offset là suy luận, cần đối chiếu với panel thật trước khi cấp nguồn.

Dây đã nối, số liệu và tiến độ lưu trong trình duyệt của từng máy. Nút Làm lại từ đầu ở cuối trang xóa hết.
