# Lab ảo EE3017

Web mô phỏng 4 bài thí nghiệm môn Đo lường và điều khiển bằng máy tính, kèm 6 đề thi thí nghiệm HK222. Trang tĩnh, không cần cài đặt hay build.

## Chạy thử trên máy

Mở `index.html` bằng Chrome hoặc Edge.

## Deploy lên Vercel

Add New > Project > chọn repo này > Framework Preset: **Other** > để trống Build Command và Output Directory > Deploy.

## Các file

| File | Nội dung |
|---|---|
| `index.html` | Bố cục và giao diện |
| `app.js` | Panel, dây cắm, 4 bài lab, 6 đề, phần chấm |
| `scl.js` | Trình chạy SCL rút gọn cho S7-1200 (Bài 1) |
| `stl.js` | Trình chạy STL S7-200 (Bài 2) |
| `models.js` | Mô hình băng tải, lò nhiệt, động cơ, các bộ điều khiển |
| `scl_mau.js`, `programs.js` | Chương trình SCL và STL mẫu |

## Giới hạn

- Tham số lò nhiệt và động cơ là giả định, không dùng làm số liệu báo cáo.
- Vị trí lỗ cắm được sắp xếp lại, không giống hệt kit thật.
- Chỉ hỗ trợ các lệnh SCL, STL thường dùng.
