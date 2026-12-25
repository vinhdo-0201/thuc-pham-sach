# TV siêu thị 3D

## Video dưới 100 MB qua GitHub Desktop

1. Sau khi gộp bản nâng cấp vào main, mở GitHub Desktop, chọn File → Clone repository → vinhdo-0201/thuc-pham-sach. Chọn main, Fetch origin rồi Pull nếu có.
2. Chọn Repository → Show in Explorer. Chép video vào `docs/media/tv/01-quang-cao.mp4`, nhạc vào `docs/media/music/01.mp3`. Dùng tên mới nếu muốn giữ tệp cũ. Chỉ đưa nội dung có thể công khai lên web.
3. Nên xuất MP4 H.264, yuv420p, AAC, 1920 × 1080, 30 fps, Fast Start. Giữ dưới 100 MB mỗi tệp. Trang kéo thả của GitHub giới hạn 25 MiB. Nếu cần nén, trong HandBrake chọn Average Bitrate, bật Multi-Pass và Web Optimized. Với âm thanh 128 kbps, lấy phần nguyên của 752000 chia số giây rồi trừ 128 để ước tính kbps video. Kiểm tra dung lượng sau xuất. Video dài nên dùng R2.
4. Chọn đúng các tệp vừa thêm, nhập Summary, Commit to main → Push origin. Nếu main được bảo vệ, tạo nhánh rồi mở pull request. Đợi Pages triển khai xong và tải lại web. TV và nhạc lặp độc lập. Chạm Phát nếu Safari chặn tự phát.
5. Kiểm tra ở https://vinhdo-0201.github.io/thuc-pham-sach/cho-3d/ và chọn góc TV. Nếu bị lỗi, kiểm tra URL trực tiếp của file bên dưới /thuc-pham-sach/media/tv/. Hạn chế quyền ghi kho cho quản trị viên.

## R2 cho tệp lớn hoặc video dài

Cần tài khoản Cloudflare đã bật R2, Node.js 22 trở lên và quyền triển khai Worker. Xem chi phí Cloudflare trước khi bật. Tại thư mục gốc của bản sao dự án chạy lần lượt

```sh
npx wrangler@4 login
npx wrangler@4 r2 bucket create ktp-media
npx wrangler@4 deploy --config r2/wrangler.toml
```

Trong Cloudflare Dashboard → R2 Object Storage → ktp-media, tạo thư mục tv và music. Upload MP4 H.264 vào tv và MP3 vào music. Không cần mở quyền công khai bucket. Worker cho mọi người đọc danh sách và phát công khai các tệp hợp lệ trong hai thư mục. Chỉ cấp quyền sửa bucket cho quản trị viên. Không đưa khóa API vào mã web.

Thay URL bên dưới bằng địa chỉ workers.dev thật từ lệnh deploy. Chạy tại thư mục gốc.

```sh
node r2/setup.mjs https://ktp-media.TEN-CUA-BAN.workers.dev
```

Kiểm tra danh sách in ra, commit và push hai tệp HTML trong docs cùng hai bản ui/r2Config3.js trong public và docs. Các lần sau chỉ cần upload vào R2 và tải lại web. Danh sách tự kiểm tra sau 5 phút khi trang đang mở. Kênh nào có tệp trên R2 sẽ ưu tiên danh sách R2. Kênh trống hoặc lỗi tải danh sách sẽ dùng GitHub. Để tắt R2, chạy `node r2/setup.mjs off` rồi commit và push các thay đổi.
