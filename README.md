# Night City 🎆

Một đêm bên sông với những tòa nhà neon, đèn xe trên cầu và pháo hoa phản chiếu xuống nước. Chạm vào bầu trời để chọn điểm nổ hoặc bật chế độ tự động và ngắm màn trình diễn.

## Chạy trên trình duyệt

Tải mã nguồn, giữ các tệp trong cùng thư mục và mở `index.html`. Bản web dùng HTML Canvas và Web Audio, hoạt động ngoại tuyến trên máy tính và điện thoại. Âm thanh mặc định tắt.

## Chạy trong terminal

Dùng Python 3.9 trở lên trong terminal hỗ trợ màu ANSI. Không cần cài thêm thư viện.

```sh
python night_city.py
```

Thu nhỏ cỡ chữ trong terminal để thấy nhiều chi tiết hơn. Chạy `python night_city.py --frame` để in một khung hình tĩnh.

## Điều khiển

| Thao tác | Trình duyệt | Terminal |
| --- | --- | --- |
| Bắn một quả | Chạm, nhấp chuột hoặc Space | Space |
| Chọn ngẫu nhiên, tỏa tròn, vòng sáng, trái tim, liễu rủ | 1–5 | 1–5 |
| Bật hoặc tắt bắn tự động | A | A |
| Tạm dừng hoặc tiếp tục | P | P |
| Bật hoặc tắt tiếng | M | — |
| Toàn màn hình | F | — |
| Thoát | Đóng tab | Q |

## Chỉnh hiệu ứng

- `city.js` vẽ cảnh thành phố, cầu, mặt nước và các lớp đèn.
- `fireworks.js` điều khiển đường bay, hình dạng, độ sáng và thời gian tàn của pháo.
- `app.js` xử lý lịch bắn, âm thanh, chuột, cảm ứng và bàn phím.
- `night_city.py` dựng phiên bản ký tự chạy độc lập trong terminal.
